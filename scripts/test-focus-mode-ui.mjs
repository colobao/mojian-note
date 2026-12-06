// Batch 2 · focus mode (F8). View-only: every block except the caret's is dimmed.
//
// Resilient harness: fresh port + fresh profile per run; every evaluate /
// screenshot races a timeout; the report flushes after each step; cleanup kills
// only processes whose CommandLine matches this run's profile path.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey } from './lib/human-input.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `focus-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const fixtureLines = [
  '# 标题一',
  '第一段正文内容，用于专注模式对照。',
  '第二段正文内容，位于标题一之下。',
  '## 标题二',
  '第三段正文内容。',
  '第四段正文内容。',
  'end line'
]

const visibleEditor = () => `[...document.querySelectorAll('.ProseMirror')].find((n) => n.offsetParent)`

async function waitForEditor(app) {
  for (let i = 0; i < 120; i += 1) {
    const ok = await evaluateRace(app, `Boolean(${visibleEditor()}?.textContent.includes('end line'))`)
    if (ok === true) return
    await sleep(100)
  }
  throw new Error('fixture editor did not mount')
}

async function paletteItems(app) {
  await evaluateRace(app, `[...document.querySelectorAll('button')].find((n) => /command palette|命令面板/i.test(n.title || n.getAttribute('aria-label') || ''))?.click()`)
  for (let i = 0; i < 60; i += 1) {
    const open = await evaluateRace(app, `Boolean(document.querySelector('.palette input'))`)
    if (open === true) break
    await sleep(100)
  }
  return evaluateRace(app, `[...document.querySelectorAll('.palette-item .pi-title')].map((n) => n.textContent)`)
}

async function paletteChoose(app, label) {
  await evaluateRace(app, `(() => { const item = [...document.querySelectorAll('.palette-item')].find((n) => n.querySelector('.pi-title')?.textContent.trim() === ${JSON.stringify(label)}); item?.click(); return Boolean(item) })()`)
  await sleep(300)
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13301),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(800)

    const before = await evaluateRace(app, `(() => { const ed = ${visibleEditor()}; return { dim: ed.querySelectorAll('.hm-focus-dim').length, active: ed.querySelectorAll('.hm-focus-active').length } })()`)
    record('default-off', JSON.stringify(before))
    if (before.dim !== 0 || before.active !== 0) throw new Error(`focus mode on by default: ${JSON.stringify(before)}`)

    const items = await paletteItems(app)
    record('palette-items', JSON.stringify(items))
    if (!items.includes('专注模式')) throw new Error('focus mode command missing from palette')
    await paletteChoose(app, '专注模式')
    await sleep(500)

    const dbg = await evaluateRace(app, `(() => {
      let focusMode = null
      try { focusMode = JSON.parse(localStorage.getItem('horsemd.settings.v1') || '{}').focusMode } catch (e) {}
      const ed = ${visibleEditor()}
      return { focusMode, dim: ed.querySelectorAll('.hm-focus-dim').length, active: ed.querySelectorAll('.hm-focus-active').length }
    })()`)
    record('debug-after-toggle', JSON.stringify(dbg))

    const on = await evaluateRace(app, `(() => { const ed = ${visibleEditor()}; return { dim: ed.querySelectorAll('.hm-focus-dim').length, active: ed.querySelectorAll('.hm-focus-active').length } })()`)
    record('focus-on', JSON.stringify(on))
    if (!(on.dim >= 1)) throw new Error(`other blocks not dimmed: ${JSON.stringify(on)}`)
    if (on.active !== 1) throw new Error(`active block count !== 1: ${JSON.stringify(on)}`)

    await shotRace(app, join(shotsDir, '01-focus-on.png'))
    report.screenshots.push(join(shotsDir, '01-focus-on.png'))

    // Toggle back off through the palette; decorations must clear.
    await paletteItems(app)
    await paletteChoose(app, '专注模式')
    await sleep(400)
    const off = await evaluateRace(app, `(() => { const ed = ${visibleEditor()}; return { dim: ed.querySelectorAll('.hm-focus-dim').length, active: ed.querySelectorAll('.hm-focus-active').length } })()`)
    record('focus-off', JSON.stringify(off))
    if (off.dim !== 0 || off.active !== 0) throw new Error(`focus mode decorations did not clear: ${JSON.stringify(off)}`)

    // View-only: saving must not rewrite the authored bytes.
    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
    await sleep(800)
    const onDisk = await readFile(fixture, 'utf8')
    record('disk-after-save', onDisk)
    if (!onDisk.includes('end line')) throw new Error('source lost on save')
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('FOCUS PASS ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
