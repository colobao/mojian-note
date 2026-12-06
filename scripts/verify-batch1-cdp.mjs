// Batch-1 CDP verification against the rebuilt packaged exe (Typora alignment:
// table / math / code-block entries, fence rule, math delimiters, table align).
// Temporary profile lives under .probe-tmp; the user's real notebook library is
// not touched. Writes screenshots and a JSON probe report under .probe-tmp/batch1.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey, typeTextLikeUser } from './lib/human-input.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const outDir = join(projectRoot, '.probe-tmp', 'batch1')
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const fixture = join(outDir, 'probe.md')
const exePath = process.env.HORSEMD_APP_PATH || ''

const report = { steps: [], screenshots: [], exePath, ok: true }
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

const focusEditorEnd = async (app) => {
  await app.evaluate(`(() => {
    const editor = ${visibleEditor()}
    editor.focus()
    const selection = getSelection()
    const range = document.createRange()
    range.selectNodeContents(editor)
    range.collapse(false)
    selection.removeAllRanges(); selection.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  })()`)
  await pressKey(app.send, { key: 'End', code: 'End', delayMs: 40 })
  await sleep(120)
}

const stats = (app) => app.evaluate(`(() => {
  const editor = ${visibleEditor()}
  return {
    tables: editor?.querySelectorAll('.milkdown-table, table').length || 0,
    codeBlocks: editor?.querySelectorAll('.milkdown-code-block').length || 0,
    katex: editor?.querySelectorAll('.katex').length || 0,
    text: editor?.innerText || ''
  }
})()`).then((v) => v || { tables: 0, codeBlocks: 0, katex: 0, text: '' })

const clearDoc = async (app) => {
  const devClear = await app.evaluate(`(() => {
    const h = globalThis.__horsemd
    if (h && typeof h.clear === 'function') { h.clear(); return true }
    return false
  })()`)
  await sleep(120)
  if (!devClear) {
    await app.evaluate(`(() => {
      const editor = ${visibleEditor()}
      editor.focus()
      const selection = getSelection()
      const range = document.createRange()
      range.selectNodeContents(editor)
      selection.removeAllRanges(); selection.addRange(range)
    })()`)
    await pressKey(app.send, { key: 'Backspace', code: 'Backspace', delayMs: 40 })
    await sleep(160)
  }
  await focusEditorEnd(app)
  await sleep(120)
}

const launchProbe = async (port) => launchBuiltElectron({
  profileDir,
  port,
  appArgs: [fixture, '--horsemd-input-trace'],
  executable: exePath || undefined,
  entrypoint: exePath ? null : undefined
})

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await writeFile(fixture, '', 'utf8')

  const app = await launchProbe(Number(process.env.CDP_PORT || 13151))
  try {
    await waitFor(() => app.evaluate(`Boolean(${visibleEditor()})`), 'editor did not mount')
    await sleep(600)

    // 1) Fence rule: empty doc, type ```python + Enter -> highlighted code block.
    await focusEditorEnd(app)
    await typeTextLikeUser(app.send, '```python', { delayMs: 18 })
    await pressKey(app.send, { key: 'Enter', code: 'Enter', delayMs: 40 })
    await sleep(600)
    let s = await stats(app)
    record('fence-rule', `codeBlocks=${s.codeBlocks}`)
    await shot(app, '01-fence-codeblock')
    if (s.codeBlocks < 1) throw new Error('fence rule did not create a code block')

    // 2) Palette lists the three new commands.
    await app.evaluate(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => /命令面板|Command Palette/i.test(b.title || ''))
      btn?.click()
    })()`)
    await sleep(300)
    const overlayOpen = await app.evaluate(`!!document.querySelector('.palette-overlay')`)
    const paletteTitles = await app.evaluate(`[...document.querySelectorAll('.palette-item .pi-title')].map((n) => n.textContent)`)
    record('palette', `overlay=${overlayOpen} titles=${JSON.stringify(paletteTitles)}`)
    await shot(app, '02-command-palette')
    const joined = (paletteTitles || []).join('|')
    for (const [zh, en] of [['表格', 'Table'], ['公式', 'Math'], ['代码块', 'Code Block']]) {
      if (!joined.includes(zh) && !joined.includes(en)) throw new Error(`palette missing command matching "${zh}"/"${en}"`)
    }
    await pressKey(app.send, { key: 'Escape', code: 'Escape', delayMs: 40 })
    await sleep(150)

    // 3) Shortcuts: Ctrl+T table; Ctrl+Shift+K code block; Ctrl+Shift+M math block.
    await clearDoc(app)
    await pressKey(app.send, { key: 't', code: 'KeyT', modifiers: 2, delayMs: 40 })
    await sleep(500)
    s = await stats(app)
    record('shortcut-table', `tables=${s.tables}`)
    await shot(app, '03-shortcut-table')
    if (s.tables < 1) throw new Error('Ctrl+T did not insert a table')

    await clearDoc(app)
    await pressKey(app.send, { key: 'k', code: 'KeyK', modifiers: 2 | 8, delayMs: 40 })
    await sleep(500)
    s = await stats(app)
    record('shortcut-codeblock', `codeBlocks=${s.codeBlocks}`)
    if (s.codeBlocks < 1) throw new Error('Ctrl+Shift+K did not insert a code block')

    await clearDoc(app)
    await pressKey(app.send, { key: 'm', code: 'KeyM', modifiers: 2 | 8, delayMs: 40 })
    await sleep(500)
    s = await stats(app)
    record('shortcut-math', `codeBlocks=${s.codeBlocks}`)
    if (s.codeBlocks < 1) throw new Error('Ctrl+Shift+M did not insert a math block')

    // 4) Math rendering: $$ display, $ inline, \( \) delimiters active by default.
    await clearDoc(app)
    await typeTextLikeUser(app.send, '$$E=mc^2$$ ', { delayMs: 18 })
    await typeTextLikeUser(app.send, '$a+b$ ', { delayMs: 18 })
    await typeTextLikeUser(app.send, '\\(x=y\\)', { delayMs: 18 })
    await sleep(800)
    s = await stats(app)
    record('math-render', `katex=${s.katex}`)
    await shot(app, '04-math-render')
    if (s.katex < 1) throw new Error('no KaTeX nodes rendered')

    // 5) Table alignment: insert a table, right-click its header cell, apply
    //    center alignment, save via Mod+S, read the on-disk Markdown for :---:.
    await clearDoc(app)
    await pressKey(app.send, { key: 't', code: 'KeyT', modifiers: 2, delayMs: 40 })
    await sleep(500)
    const headerCell = await app.evaluate(`(() => {
      const cell = ${visibleEditor()}?.querySelector('table th, table td')
      if (!cell) return null
      const r = cell.getBoundingClientRect()
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
    })()`)
    if (!headerCell) throw new Error('table header cell not found')
    for (const type of ['mousePressed', 'mouseReleased']) {
      await app.send('Input.dispatchMouseEvent', { type, x: headerCell.x, y: headerCell.y, button: 'right', clickCount: 1 })
    }
    await sleep(300)
    const menuOpen = await app.evaluate(`!!document.querySelector('[data-table-action="alignCenter"]')`)
    record('table-context-menu', `alignCenter visible=${menuOpen}`)
    await shot(app, '05-table-align-menu')
    if (!menuOpen) throw new Error('table alignment submenu item not visible')
    await app.evaluate(`document.querySelector('[data-table-action="alignCenter"]')?.click()`)
    await sleep(300)

    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
    await sleep(800)
    const onDisk = await readFile(fixture, 'utf8').catch(() => '')
    record('table-align-source', onDisk)
    await shot(app, '06-after-save')
    if (!/:-+:/.test(onDisk)) throw new Error('center alignment delimiter not found in saved source')
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }

  // 6) Cold reopen: relaunch the same fixture, source must still carry :---:.
  const app2 = await launchProbe(Number(process.env.CDP_PORT2 || 13152))
  try {
    await waitFor(() => app2.evaluate(`Boolean(${visibleEditor()})`), 'reopened editor did not mount')
    await sleep(600)
    const reopened = await readFile(fixture, 'utf8').catch(() => '')
    record('table-align-reopen', reopened)
    await shot(app2, '07-after-reopen')
    if (!/:-+:/.test(reopened)) throw new Error('center alignment delimiter lost after cold reopen')
  } finally {
    await stopBuiltElectron(app2, { removeProfile: true })
  }

  await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('PROBE_DIR ' + outDir)
  console.log('SCREENSHOTS ' + report.screenshots.join(' | '))
  console.log('REPORT ' + join(outDir, 'probe-report.json'))
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try {
    await writeFile(join(outDir, 'probe-report.json'), JSON.stringify(report, null, 2), 'utf8')
  } catch {}
  process.exit(1)
})
