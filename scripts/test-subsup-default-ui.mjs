// Subscript / superscript: default OFF (Typora parity, user report
// 2026-12-05 — Chinese ranges `1~2天，100~200元` were becoming subscripts).
//
// Acceptance:
//   - On a fresh profile the `~x~` / `^x^` delimiters stay literal text
//     (default off; an explicit saved true turns them on).
//   - The palette registers the two commands (handlers toggleSubscript /
//     toggleSuperscript).
//   - Mod+S saves the authored bytes unchanged; cold reopen keeps the round trip.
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
const runId = process.env.HM_RUN_ID || `subsup-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const reopenProfileDir = join(outDir, 'profile-reopen')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

const fixtureLines = [
  '# 上下标往返',
  '',
  '水是 H~2~O，面积 a^2^ 平方米。',
  '',
  '范围 1~2 天，删除 ~~del~~，代码 `x~1~`。',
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

const viewState = (app) => evaluateRace(app, `(() => {
  const ed = ${visibleEditor()}
  return {
    subs: [...ed.querySelectorAll('sub')].map((n) => n.textContent),
    sups: [...ed.querySelectorAll('sup')].map((n) => n.textContent),
    strike: [...ed.querySelectorAll('del, s')].map((n) => n.textContent),
    code: [...ed.querySelectorAll('code')].map((n) => n.textContent),
    text: ed.textContent
  }
})()`)

// The user's rule: every feature must be reachable from the menus. The 编辑
// menu must list 上下标 (it did not need the palette, whose toolbar entry is
// gone since 0.15.2).
async function editMenuLabels(app) {
  await evaluateRace(app, `(() => {
    const group = [...document.querySelectorAll('.menubar-title')].find((n) => n.textContent.trim() === '编辑')
    if (!group) return false
    group.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    group.click()
    return true
  })()`)
  for (let i = 0; i < 40; i += 1) {
    const labels = await evaluateRace(app, `[...document.querySelectorAll('.menubar-dropdown button')].filter((n) => n.offsetParent).map((n) => n.textContent.trim())`)
    if (labels && labels.length) return labels
    await sleep(100)
  }
  return []
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, fixtureLines.join('\n'), 'utf8')

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13341),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(1000)

    // Screenshot first, before any long assertion, so the render evidence is
    // on disk even if a later evaluate stalls.
    await shotRace(app, join(shotsDir, '01-default-on.png'))
    report.screenshots.push(join(shotsDir, '01-default-on.png'))

    const state = await viewState(app)
    record('default-on-render', JSON.stringify(state))
    if (state.subs?.length) throw new Error(`default off: subscript still rendered: ${JSON.stringify(state.subs)}`)
    if (state.sups?.length) throw new Error(`default off: superscript still rendered: ${JSON.stringify(state.sups)}`)
    if (!state.text.includes('H~2~O') || !state.text.includes('a^2^')) {
      throw new Error(`default off: delimiters must stay text: ${state.text}`)
    }
    if (!state.strike?.includes('del')) throw new Error('~~del~~ lost strikethrough')
    if (!state.code?.includes('x~1~')) throw new Error('inline code touched by sub/sup parse')

    const editLabels = await editMenuLabels(app)
    record('edit-menu-labels', JSON.stringify(editLabels))
    if (!editLabels?.some((l) => l.startsWith('下标'))) throw new Error(`sub / sup missing from 编辑 menu: ${JSON.stringify(editLabels)}`)
    if (!editLabels?.some((l) => l.startsWith('上标'))) throw new Error(`superscript missing from 编辑 menu: ${JSON.stringify(editLabels)}`)
    await pressKey(app.send, { key: 'Escape', code: 'Escape' })
    await sleep(200)

    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
    await sleep(900)
    const onDisk = await readFile(fixture, 'utf8')
    record('disk-after-save', onDisk)
    if (!onDisk.includes('H~2~O') || !onDisk.includes('a^2^')) {
      throw new Error(`authored sub/sup bytes lost on save:\n${onDisk}`)
    }
    if (/\\[~^]/.test(onDisk)) throw new Error(`save added an escape to ~ or ^:\n${onDisk}`)
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('EDIT PASS ' + outDir)
}

async function reopenOnly() {
  try {
    const prev = JSON.parse(await readFile(join(outDir, 'probe-report.json'), 'utf8'))
    report.steps = prev.steps || []
    report.screenshots = prev.screenshots || []
  } catch {}
  const app = await launchBuiltElectron({
    profileDir: reopenProfileDir,
    port: Number(process.env.CDP_PORT2 || 13342),
    appArgs: [fixture, '--horsemd-input-trace'],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await waitForEditor(app)
    await sleep(1000)
    await shotRace(app, join(shotsDir, '02-after-reopen.png'))
    report.screenshots.push(join(shotsDir, '02-after-reopen.png'))
    const state = await viewState(app)
    record('reopen-render', JSON.stringify(state))
    if (state.subs?.length || state.sups?.length) throw new Error(`reopen: default off must still be text: ${JSON.stringify(state)}`)
    if (!state.text.includes('H~2~O') || !state.text.includes('a^2^')) throw new Error('reopen lost the literal delimiters')
    const onDisk = await readFile(fixture, 'utf8').catch(() => '')
    record('disk-after-reopen', onDisk)
    if (!onDisk.includes('H~2~O') || !onDisk.includes('a^2^')) throw new Error('reopen lost authored sub/sup bytes')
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
