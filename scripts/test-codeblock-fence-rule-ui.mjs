// Regression for the hand-typed fenced code-block input rule (Typora parity,
// batch 1). Mirrors scripts/test-middle-codeblock-source-ui.mjs: real Electron
// over CDP, one committed character at a time, then source view + save/reopen.
//
// Covered:
//  A. Empty paragraph: type ```python then Enter -> a code_block preset to
//     `python` appears; the saved source round-trips a ```python fence.
//  B. Fidelity guard: a mid-paragraph triple-backtick run and a four-backtick
//     escape must NOT become a code block; literal backticks are preserved.
import assert from 'node:assert/strict'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey, typeTextLikeUser } from './lib/human-input.mjs'

const root = `/tmp/horsemd-fence-rule-${process.pid}`
const basePort = Number(process.env.CDP_PORT || 13020 + (process.pid % 30))
const packagedAppPath = process.env.HORSEMD_APP_PATH || ''

const visibleEditor = () => `(() => [...document.querySelectorAll('.ProseMirror')]
  .find((node) => node.offsetParent))()`

const waitFor = async (check, message, attempts = 180) => {
  for (let index = 0; index < attempts; index += 1) {
    const value = await check()
    if (value) return value
    await sleep(100)
  }
  throw new Error(message)
}

const openApp = async ({ file, profile, port }) => {
  const app = await launchBuiltElectron({
    profileDir: join(root, profile),
    port,
    appArgs: [file, '--horsemd-input-trace'],
    executable: packagedAppPath || undefined,
    entrypoint: packagedAppPath ? null : undefined
  })
  await waitFor(
    () => app.evaluate(`Boolean(${visibleEditor()})`),
    `editor did not mount for ${profile}`
  )
  await sleep(500)
  return app
}

const focusEditorEnd = async (app) => {
  await app.evaluate(`(() => {
    const editor = ${visibleEditor()}
    editor.focus()
    const selection = getSelection()
    const range = document.createRange()
    range.selectNodeContents(editor)
    range.collapse(false)
    selection.removeAllRanges()
    selection.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
    return true
  })()`)
  await pressKey(app.send, { key: 'End', code: 'End', delayMs: 40 })
  await sleep(120)
}

// Place the caret in the last plain paragraph, adding an empty one after any
// heading, so the fence is typed in an empty paragraph (the real scenario),
// never appended to the heading text.
const focusFreshParagraph = async (app) => {
  await app.evaluate(`(() => {
    const editor = ${visibleEditor()}
    editor.focus()
    const blocks = [...editor.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
    let target = blocks.filter((n) => n.tagName === 'P').pop()
    if (!target) {
      // Heading-only document: append an empty paragraph via the caret.
      blocks.at(-1)?.focus()
      const range = document.createRange()
      range.selectNodeContents(blocks.at(-1))
      range.collapse(false)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      document.dispatchEvent(new Event('selectionchange'))
      return 'need-enter'
    }
    const range = document.createRange()
    range.selectNodeContents(target)
    range.collapse(false)
    const selection = getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
    return 'ok'
  })()`)
  await sleep(120)
}

const snapshot = (app) => app.evaluate(`(() => {
  const editor = ${visibleEditor()}
  const blocks = [...(editor?.querySelectorAll('.milkdown-code-block') || [])]
  return {
    codeBlockCount: blocks.length,
    codeTexts: blocks.map((node) =>
      (node.querySelector('.cm-content')?.textContent || '').replace(/\\u200B/g, '')
    ),
    badgeTexts: blocks.map((node) =>
      [...node.querySelectorAll('.cm-language, [class*="language"], select')].map((n) => n.textContent || '').join(' ')
    ),
    documentText: editor?.innerText || ''
  }
})()`)

const toggleSource = (app) => app.evaluate(`(() => {
  const button = [...document.querySelectorAll('.status-btn')]
    .find((node) => node.offsetParent && /源码|Source|Ctrl\\+\\/|⌘\\//.test(node.title || node.textContent || ''))
  button?.click()
  return Boolean(button)
})()`)

const visibleSource = (app) => app.evaluate(`(
  [...document.querySelectorAll('textarea.source-editor')]
    .find((node) => node.offsetParent)?.value ?? null
)`)

const save = async (app, label) => {
  let fab = false
  for (let i = 0; i < 40 && !fab; i += 1) {
    fab = await app.evaluate(`!!document.querySelector('.hm-save-fab')`)
    if (!fab) await sleep(100)
  }
  if (fab) {
    await app.evaluate(`document.querySelector('.hm-save-fab')?.click()`)
  } else {
    // Fallback: save via the Mod+S command when the dirty fab has not surfaced.
    await pressKey(app.send, { key: 's', code: 'KeyS', modifiers: 2, delayMs: 40 })
  }
  await waitFor(() => app.evaluate(`!document.querySelector('.hm-save-fab')`), `${label} save did not finish`)
}

async function scenarioCreateFence(port, delimiter) {
  const file = join(root, `create-${delimiter}.md`)
  // Empty document: the model loads one empty paragraph — the real scenario.
  await writeFile(file, '', 'utf8')
  let app = await openApp({ file, profile: `create-${delimiter}`, port })
  try {
    await focusEditorEnd(app)
    // Type ```python one committed character at a time, then the delimiter.
    await typeTextLikeUser(app.send, '```python', { delayMs: 18 })
    if (delimiter === 'space') {
      await typeTextLikeUser(app.send, ' ', { delayMs: 18 })
    } else {
      await pressKey(app.send, { key: 'Enter', code: 'Enter', delayMs: 40 })
    }
    await sleep(600)

    const state = await snapshot(app)
    assert.equal(state.codeBlockCount, 1, `fence rule (${delimiter}) did not create a code block: ${JSON.stringify(state)}`)
    assert.equal(state.codeTexts[0]?.includes('python'), false, `code block editable content should not hold the language name: ${JSON.stringify(state)}`)

    assert.equal(await toggleSource(app), true, 'could not open source view')
    const source = await waitFor(() => visibleSource(app), 'source view did not open')
    assert.match(source, /```python/, `saved source lacks the python fence (${delimiter}): ${JSON.stringify(source)}`)
    assert.equal(await toggleSource(app), true, 'could not return to rich mode')

    await save(app, `create-${delimiter}`)
    const onDisk = await readFile(file, 'utf8')
    assert.match(onDisk, /```python/, `on-disk source lacks the python fence (${delimiter}): ${JSON.stringify(onDisk)}`)
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
    app = null
  }

  // Cold reopen: the fence must survive a full reload.
  app = await openApp({ file, profile: `create-${delimiter}-reopen`, port: port + 1 })
  try {
    const state = await snapshot(app)
    assert.equal(state.codeBlockCount, 1, 'cold reopen changed code-block count')
    await toggleSource(app)
    const source = await waitFor(() => visibleSource(app), 'cold-reopened source did not open')
    assert.match(source, /```python/, `cold-reopened source lacks the python fence: ${JSON.stringify(source)}`)
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }
}

async function scenarioFidelity(port) {
  const file = join(root, 'fidelity.md')
  await writeFile(file, '', 'utf8')
  const app = await openApp({ file, profile: 'fidelity', port })
  try {
    await focusEditorEnd(app)
    // A mid-paragraph inline triple backtick must stay literal; the rule only
    // fires for a whole-paragraph fence prefix.
    await typeTextLikeUser(app.send, '前缀文字', { delayMs: 18 })
    await typeTextLikeUser(app.send, '```', { delayMs: 18 })
    await typeTextLikeUser(app.send, '后缀文字', { delayMs: 18 })
    await pressKey(app.send, { key: 'Enter', code: 'Enter', delayMs: 40 })
    await sleep(500)

    const state = await snapshot(app)
    assert.equal(state.codeBlockCount, 0, `literal triple backtick wrongly became a code block: ${JSON.stringify(state)}`)
    assert.match(state.documentText, /```/, 'literal backtick run was lost from the rich document')

    // A four-backtick escape (fidelity layer) must also not trigger a fence.
    await focusFreshParagraph(app)
    await typeTextLikeUser(app.send, '````', { delayMs: 18 })
    await pressKey(app.send, { key: 'Enter', code: 'Enter', delayMs: 40 })
    await sleep(400)
    const afterFour = await snapshot(app)
    assert.equal(afterFour.codeBlockCount, 0, `four-backtick escape wrongly became a code block: ${JSON.stringify(afterFour)}`)
  } finally {
    await stopBuiltElectron(app, { removeProfile: true })
  }
}

let completed = false
try {
  await rm(root, { recursive: true, force: true })
  await mkdir(root, { recursive: true })
  await scenarioCreateFence(basePort, 'enter')
  await scenarioCreateFence(basePort + 2, 'space')
  await scenarioFidelity(basePort + 10)
  completed = true
  console.log('PASS code-block fence rule UI: ```python Enter/Space creates a python code block and round-trips; inline and four backticks stay literal')
} finally {
  if (completed) await rm(root, { recursive: true, force: true })
}
