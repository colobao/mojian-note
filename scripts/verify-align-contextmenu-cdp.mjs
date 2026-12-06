// Focused end-to-end probe for the right-click table column alignment path.
// Drives a REAL left-click into a header cell (place caret), then a real
// right-click (open the context menu), then clicks "alignCenter". Asserts the
// live DOM centers the target column, saves via Mod+S, reads the on-disk
// Markdown for a center delimiter (`:-:` / `:---:`), then cold-reopens and
// checks the round-trip.
//
// Env:
//   HORSEMD_APP_PATH  -> run against the packaged exe; otherwise the dev
//                        build out/main/index.cjs (launchBuiltElectron default).
// Output: .probe-tmp/align-ctx/ (profile/, shots/, probe-report.json)
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey } from './lib/human-input.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const outDir = join(projectRoot, '.probe-tmp', 'align-ctx')
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HORSEMD_APP_PATH || ''

const report = { steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }) }
const shot = async (app, name) => {
  const res = await app.send('Page.captureScreenshot', { format: 'png' })
  const file = join(shotsDir, `${name}.png`)
  const { writeFile: wf } = await import('node:fs/promises')
  await wf(file, Buffer.from(res.result.data, 'base64'))
  report.screenshots.push(file)
  return file
}

const visibleEditor = () => `(() => [...document.querySelectorAll('.ProseMirror')].find((n) => n.offsetParent))()`
const waitFor = async (check, message, attempts = 150) => {
  for (let i = 0; i < attempts; i += 1) {
    const v = await check()
    if (v) return v
    await sleep(100)
  }
  throw new Error(message)
}

const mouseClick = async (app, point, button) => {
  await app.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
  await sleep(60)
  await app.send('Input.dispatchMouseEvent', {
    type: 'mousePressed', button, buttons: button === 'left' ? 1 : 2, clickCount: 1, ...point
  })
  await sleep(60)
  await app.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', button, buttons: 0, clickCount: 1, ...point
  })
}

const cellRect = async (app, selector = 'table th, table td', index = 0) => app.evaluate(`(() => {
  const editor = ${visibleEditor()}
  const cell = [...(editor?.querySelectorAll('${selector}') || [])][${index}]
  if (!cell) return null
  const r = cell.getBoundingClientRect()
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
})()`)

const columnAlignments = (app, index = 0) => app.evaluate(`(() => {
  const editor = ${visibleEditor()}
  return [...(editor?.querySelectorAll('table tr') || [])].map((row) => {
    const cell = row.querySelectorAll('th,td')[${index}]
    return cell?.getAttribute('data-alignment') || cell?.dataset?.alignment ||
      cell?.style?.textAlign || getComputedStyle(cell).textAlign || null
  })
})()`)

const probeSelection = (app) => app.evaluate(`(() => {
  const view = globalThis.__hmProbeView
  if (!view) return { viewExposed: false }
  const sel = view.state.selection
  let headNode = null
  try { headNode = sel.$head.parent?.type?.name || null } catch {}
  let inTable = false
  try {
    for (let d = sel.$head.depth; d > 0; d--) { if (sel.$head.node(d).type.name === 'table') inTable = true }
  } catch {}
  return { viewExposed: true, type: sel.constructor.name, headNode, inTable,
    anchor: sel.anchor, head: sel.head }
})()`)

const fixtureLines = [
  '# align context menu round trip',
  '',
  '| A | B | C |',
  '| :--- | :--- | :--- |',
  '| 1 | 2 | 3 |',
  ''
]

async function reopenOnly() {
  try {
    const prev = JSON.parse(await readFile(join(outDir, 'probe-report.json'), 'utf8'))
    report.steps = prev.steps || []
    report.screenshots = prev.screenshots || []
  } catch {}
  const app = await launchBuiltElectron({
    profileDir: join(profileDir + '-reopen'),
    port: Number(process.env.CDP_PORT2 || 13162),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitFor(() => app.evaluate(`Boolean(${visibleEditor()})`), 'reopened editor did not mount')
    await sleep(600)
    const alignments = await columnAlignments(app, 0)
    record('dom-alignment-reopen', JSON.stringify(alignments))
    await shot(app, '04-after-reopen')
    const reopened = await readFile(fixture, 'utf8').catch(() => '')
    record('disk-after-reopen', reopened)
    if (!alignments.every((v) => v === 'center')) throw new Error(`reopen DOM not centered: ${JSON.stringify(alignments)}`)
    if (!/:-+:/.test(reopened)) throw new Error('center alignment delimiter lost after cold reopen')
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }
  await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('REOPEN PASS ' + outDir)
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13161),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitFor(() => app.evaluate(`Boolean(${visibleEditor()})`), 'editor did not mount')
    await sleep(600)

    // Real left-click into the first header cell to place the caret.
    const pt = await cellRect(app)
    if (!pt) throw new Error('table header cell not found')
    await mouseClick(app, pt, 'left')
    await sleep(220)

    // Real right-click to open the context menu.
    await mouseClick(app, pt, 'right')
    await sleep(320)

    const menuOpen = await app.evaluate(`!!document.querySelector('[data-table-action="alignCenter"]')`)
    record('table-context-menu', `alignCenter visible=${menuOpen}`)
    await shot(app, '01-ctx-menu')
    if (!menuOpen) throw new Error('table alignment context item not visible')

    const selBefore = await probeSelection(app)
    record('selection-before-action', JSON.stringify(selBefore))

    await app.evaluate(`document.querySelector('[data-table-action="alignCenter"]')?.click()`)
    await sleep(450)

    const alignments = await columnAlignments(app, 0)
    record('dom-alignment-after', JSON.stringify(alignments))
    await shot(app, '02-after-align')
    if (!alignments.every((v) => v === 'center')) throw new Error(`DOM not centered: ${JSON.stringify(alignments)}`)

    // Save via keyboard (does not depend on the autosave FAB).
    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
    await sleep(900)

    const onDisk = await readFile(fixture, 'utf8').catch(() => '')
    record('disk-after-save', onDisk)
    await shot(app, '03-after-save')
    if (!/:-+:/.test(onDisk)) throw new Error('center alignment delimiter not found in saved source')
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }

  await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('EDIT PASS ' + outDir)
}

const run = process.env.HM_REOPEN === '1' ? reopenOnly : main
run().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8') } catch {}
  process.exit(1)
})
