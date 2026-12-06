// Batch 2 · typewriter mode (F9). The caret block stays vertically centred in
// the editor scroll view. View-only; saving must not rewrite source bytes.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey } from './lib/human-input.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `typewriter-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const fixtureLines = [
  '# 打字机测试',
  ...Array.from({ length: 14 }, (_, i) => `第 ${i + 1} 行正文，用于撑开滚动视图。`),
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
    if (await evaluateRace(app, `Boolean(document.querySelector('.palette input'))`) === true) break
    await sleep(100)
  }
  return evaluateRace(app, `[...document.querySelectorAll('.palette-item .pi-title')].map((n) => n.textContent)`)
}

async function paletteChoose(app, label) {
  await evaluateRace(app, `(() => { const item = [...document.querySelectorAll('.palette-item')].find((n) => n.querySelector('.pi-title')?.textContent.trim() === ${JSON.stringify(label)}); item?.click(); return Boolean(item) })()`)
  await sleep(300)
}

async function clickLastParagraph(app) {
  const point = await evaluateRace(app, `(() => {
    const ed = ${visibleEditor()}
    const paras = [...ed.querySelectorAll('p')]
    const last = paras[paras.length - 1]
    last.scrollIntoView({ block: 'center' })
    const r = last.getBoundingClientRect()
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
  })()`)
  if (!point || typeof point.x !== 'number') throw new Error('could not locate last paragraph')
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await app.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', buttons: 1, clickCount: 1 })
  }
  await sleep(400)
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13302),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(800)

    const items = await paletteItems(app)
    record('palette-items', JSON.stringify(items))
    if (!items.includes('打字机模式')) throw new Error('typewriter command missing from palette')
    await paletteChoose(app, '打字机模式')
    await sleep(500)

    await clickLastParagraph(app)

    const measure = await evaluateRace(app, `(() => {
      const ed = ${visibleEditor()}
      const scroller = ed.closest('.editor-scroll')
      if (!scroller) return { error: 'no .editor-scroll' }
      const paras = [...ed.querySelectorAll('p')]
      const last = paras[paras.length - 1]
      const r = last.getBoundingClientRect()
      const s = scroller.getBoundingClientRect()
      const caretCenter = r.top + r.height / 2
      const scrollerCenter = s.top + s.height / 2
      return { caretCenter, scrollerCenter, diff: Math.abs(caretCenter - scrollerCenter) }
    })()`)
    record('centering', JSON.stringify(measure))
    if (measure.error) throw new Error(measure.error)
    if (!(measure.diff < 120)) throw new Error(`caret block not centred: ${JSON.stringify(measure)}`)

    await shotRace(app, join(shotsDir, '01-typewriter-on.png'))
    report.screenshots.push(join(shotsDir, '01-typewriter-on.png'))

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
  console.log('TYPEWRITER PASS ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
