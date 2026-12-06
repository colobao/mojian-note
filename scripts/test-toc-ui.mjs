// Batch 2 · item 4: `[TOC]` outline panel. The pipeline already renders the
// `[TOC]` marker as an outline list; this probe verifies the view-only
// enhancement (editor-toc.js):
//   - TOC entry count equals the heading count, texts match in order;
//   - clicking an entry jumps to its heading;
//   - Mod+S writes the literal `[TOC]` back to disk unchanged;
//   - cold reopen keeps the render and the source round trip.
//
// Resilient harness: fresh port + fresh profile per run; every evaluate /
// screenshot races a timeout; the report flushes after each step; screenshots
// precede long assertions; cleanup kills only processes whose CommandLine
// matches this run's profile path (never by image name).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey } from './lib/human-input.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `toc-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const reopenProfileDir = join(outDir, 'profile-reopen')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const fixtureLines = [
  '# 第一章 概述',
  '正文一。',
  '## 1.1 背景',
  '正文二。',
  '## 1.2 目标',
  '正文三。',
  '# 第二章 方法',
  '正文四。',
  '# 第三章 结论',
  '正文五。',
  ...Array.from({ length: 16 }, () => '占位段落，用于撑开滚动视图，便于验证目录点击跳转。'),
  '',
  '[TOC]',
  '',
  'end line'
]

const visibleEditor = () => `[...document.querySelectorAll('.ProseMirror')].find((n) => n.textContent.includes('end line'))`

async function waitForEditor(app) {
  for (let i = 0; i < 120; i += 1) {
    const ok = await evaluateRace(app, `Boolean(${visibleEditor()}?.textContent.includes('end line'))`)
    if (ok === true) return
    await sleep(100)
  }
  throw new Error('fixture editor did not mount')
}

const tocMeasure = (app) => evaluateRace(app, `(() => {
  const ed = ${visibleEditor()}
  const headings = [...ed.querySelectorAll('h1,h2,h3,h4,h5,h6')]
  const toc = ed.querySelector('.hm-toc-list') || ed.querySelector('.hm-toc-block')
  const items = [...ed.querySelectorAll('.hm-toc-item')].map((li) => li.textContent.trim())
  const scroller = ed.closest('.editor-scroll')
  const last = headings[headings.length - 1]
  const hRect = last?.getBoundingClientRect()
  const sRect = scroller?.getBoundingClientRect()
  return {
    headingTexts: headings.map((h) => h.textContent.trim()),
    itemTexts: items,
    hasToc: Boolean(toc),
    headingCount: headings.length,
    itemCount: items.length,
    lastTop: hRect && sRect ? Math.round(hRect.top - sRect.top) : null,
    canScroll: scroller ? scroller.scrollHeight > scroller.clientHeight + 20 : false,
    tocDebug: globalThis.__hmTocDebug || null,
    tocErr: globalThis.__hmTocErr || null
  }
})()`)

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13361),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(1000)

    await shotRace(app, join(shotsDir, '01-toc-panel.png'))
    report.screenshots.push(join(shotsDir, '01-toc-panel.png'))

    const before = await tocMeasure(app)
    record('panel-before-jump', JSON.stringify(before))
    if (!before.hasToc) throw new Error('TOC list not enhanced (no .hm-toc-list/.hm-toc-item)')
    if (before.itemCount !== before.headingCount) {
      throw new Error(`TOC entries ${before.itemCount} != headings ${before.headingCount}`)
    }
    const orderOk = before.itemTexts.every((t, i) => t === before.headingTexts[i])
    if (!orderOk) throw new Error(`TOC order/text mismatch: ${JSON.stringify(before.itemTexts)}`)

    // Click the last TOC entry; its heading should rise toward the scroller top.
    await evaluateRace(app, `(() => { const ed = ${visibleEditor()}; const item = [...ed.querySelectorAll('.hm-toc-item')].at(-1); item?.click(); return Boolean(item) })()`)
    await sleep(450)
    const after = await tocMeasure(app)
    record('panel-after-jump', JSON.stringify(after))
    if (before.canScroll && after.lastTop != null && after.lastTop > 120) {
      throw new Error(`last heading did not scroll to top after TOC click: before=${before.lastTop} after=${after.lastTop}`)
    }

    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
    await sleep(900)
    const onDisk = await readFile(fixture, 'utf8')
    record('disk-after-save', onDisk)
    if (!onDisk.includes('[TOC]')) throw new Error('literal `[TOC]` lost on save')
    if (onDisk.includes('\\[')) throw new Error('`[TOC]` got escaped on save')
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('TOC PASS ' + outDir)
}

async function reopenOnly() {
  try {
    const prev = JSON.parse(await readFile(join(outDir, 'probe-report.json'), 'utf8'))
    report.steps = prev.steps || []
    report.screenshots = prev.screenshots || []
  } catch {}
  const app = await launchBuiltElectron({
    profileDir: reopenProfileDir,
    port: Number(process.env.CDP_PORT2 || 13362),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(1000)
    await shotRace(app, join(shotsDir, '02-after-reopen.png'))
    report.screenshots.push(join(shotsDir, '02-after-reopen.png'))
    const state = await tocMeasure(app)
    record('reopen-panel', JSON.stringify(state))
    if (!state.hasToc) throw new Error('TOC list missing after reopen')
    if (state.itemCount !== state.headingCount) throw new Error(`reopen TOC entries ${state.itemCount} != headings ${state.headingCount}`)
    const onDisk = await readFile(fixture, 'utf8').catch(() => '')
    record('disk-after-reopen', onDisk)
    if (!onDisk.includes('[TOC]')) throw new Error('reopen lost literal `[TOC]`')
  } finally {
    await stopBuiltElectron(app, { removeProfile: true }).catch(() => {})
    cleanupProcessTree(reopenProfileDir)
  }
  await saveReport(report, outDir)
  console.log('REOPEN PASS ' + outDir)
}

const run = process.env.HM_REOPEN === '1' ? reopenOnly : main
run().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
