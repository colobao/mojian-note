// Batch 3 · item 1: cross-file replace UI probe (0.14.21).
// Drives the packaged exe over a temp fixture library:
//   - open the global search pane, type the query, wait for results;
//   - fill the replace field, run preview (counts only), screenshot the panel;
//   - commit the replace, read disk back: matched files rewritten, zero-hit
//     files byte-identical.
// Resilient harness: fresh port + fresh profile per run; evaluate/shot race a
// 15s timeout; report flushes after each step; cleanup kills only processes
// whose CommandLine matches this run's profile path (never by image name).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `replace-exe-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixtureRoot = join(outDir, 'notes')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const A = '苹果 苹果\n保留行\n'
const B = '只有一个苹果。\n'
const MISS = '香蕉和橙子，没有目标词。\n'

async function waitFor(check, message, attempts = 120) {
  for (let i = 0; i < attempts; i += 1) {
    const value = await check()
    if (value) return value
    await sleep(100)
  }
  throw new Error(message)
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await mkdir(join(fixtureRoot, 'sub'), { recursive: true })
  await writeFile(join(fixtureRoot, 'a.md'), A, 'utf8')
  await writeFile(join(fixtureRoot, 'sub', 'b.md'), B, 'utf8')
  await writeFile(join(fixtureRoot, 'miss.md'), MISS, 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13371),
    appArgs: [fixtureRoot],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitFor(() => evaluateRace(app, `Boolean(document.querySelector('.sidebar') || document.querySelector('.tree-row'))`), 'sidebar did not mount')

    // Open the global search pane.
    const button = await waitFor(() =>
      evaluateRace(app, `(() => {
        const b = [...document.querySelectorAll('.activity-item')].find((n) => /全局搜索|Global Search/.test(n.title || ''))
        if (!b || !b.offsetParent) return null
        const r = b.getBoundingClientRect()
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      })()`), 'global search activity button not found')
    await evaluateRace(app, `(() => {
      const b = [...document.querySelectorAll('.activity-item')].find((n) => /全局搜索|Global Search/.test(n.title || ''))
      b?.click(); return Boolean(b)
    })()`)
    await waitFor(() => evaluateRace(app, `Boolean(document.querySelector('.gsearch-input'))`), 'search panel did not open')
    await sleep(300)

    // Type the query.
    await evaluateRace(app, `(() => {
      const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      const el = document.querySelectorAll('.gsearch-input')[0]
      set.call(el, '苹果'); el.dispatchEvent(new Event('input', { bubbles: true }))
      return el.value
    })()`)
    await waitFor(async () => {
      const names = await evaluateRace(app, `[...document.querySelectorAll('.gsearch-file-head .gsearch-fname')].map((n) => n.textContent)`)
      return Array.isArray(names) && names.length === 2 ? names : null
    }, 'search returned no matched files')

    // Fill replace field and preview.
    await evaluateRace(app, `(() => {
      const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      const el = document.querySelectorAll('.gsearch-input')[1]
      set.call(el, '橙子'); el.dispatchEvent(new Event('input', { bubbles: true }))
      return el.value
    })()`)
    await evaluateRace(app, `(() => { const b = [...document.querySelectorAll('.gsearch-replace-actions button')][0]; b?.click(); return Boolean(b) })()`)
    await sleep(400)
    const preview = await evaluateRace(app, `(() => {
      const status = [...document.querySelectorAll('.gsearch-status')].map((n) => n.textContent)
      return { statuses: status }
    })()`)
    record('replace-preview', JSON.stringify(preview))
    await shotRace(app, join(shotsDir, '01-replace-panel.png'))
    report.screenshots.push(join(shotsDir, '01-replace-panel.png'))

    // Commit.
    await evaluateRace(app, `(() => { const b = [...document.querySelectorAll('.gsearch-replace-actions button')][1]; b?.click(); return Boolean(b) })()`)
    await sleep(700)

    const aBack = await readFile(join(fixtureRoot, 'a.md'), 'utf8')
    const bBack = await readFile(join(fixtureRoot, 'sub', 'b.md'), 'utf8')
    const missBack = await readFile(join(fixtureRoot, 'miss.md'), 'utf8')
    record('disk-after-apply', JSON.stringify({ aBack, bBack, missBack }))
    if (!aBack.includes('橙子 橙子')) throw new Error('a.md not replaced')
    if (!bBack.includes('只有一个橙子。')) throw new Error('b.md not replaced')
    if (missBack !== MISS) throw new Error('miss.md changed unexpectedly')

    const shot2 = await shotRace(app, join(shotsDir, '02-after-apply.png'))
    if (!shot2?.ok) {
      await sleep(400)
      const retry = await shotRace(app, join(shotsDir, '02-after-apply.png'))
      if (retry?.ok) report.screenshots.push(join(shotsDir, '02-after-apply.png'))
    } else {
      report.screenshots.push(join(shotsDir, '02-after-apply.png'))
    }
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('REPLACE UI PASS ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
