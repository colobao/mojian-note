import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey, typeTextLikeUser } from './lib/human-input.mjs'

const root = await mkdtemp(join(tmpdir(), 'horsemd-supsub-menu-'))
const file = join(root, 'menusupsub.md')
await writeFile(file, 'start\n')

const editor = "[...document.querySelectorAll('.ProseMirror')].find(e => e.offsetParent)"
const waitFor = async (fn, label, attempts = 150) => {
  for (let i = 0; i < attempts; i++) { const v = await fn(); if (v) return v; await sleep(100) }
  throw new Error(label)
}
const clickMenu = async (app, group, item) => {
  const ok = await app.evaluate(`(() => {
    const t = [...document.querySelectorAll('.menubar-title')].find(n => n.textContent.trim() === ${JSON.stringify(group)})
    if (!t) return 'no-group'
    t.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    t.click()
    return 'ok'
  })()`)
  assert.equal(ok, 'ok')
  await sleep(400)
  const clicked = await app.evaluate(`(() => {
    const item = [...document.querySelectorAll('.menubar-dropdown button, .menubar-dropdown [role=menuitem]')]
      .find(n => n.offsetParent && n.textContent.trim().startsWith(${JSON.stringify(item)}))
    if (!item) return [...document.querySelectorAll('.menubar-dropdown')].map(n => n.innerText).join(' | ')
    item.click(); return 'ok'
  })()`)
  assert.equal(clicked, 'ok')
  await sleep(600)
}

const port = 29600 + process.pid % 40
let app = await launchBuiltElectron({ profileDir: join(root, 'profile'), port, cleanProfile: true, appArgs: [file] })
try {
  await waitFor(() => app.evaluate(`(${editor})?.textContent.includes('start')`), 'fixture did not open')
  await sleep(600)
  // New paragraph with plain "水是 H2O。"
  const p = await app.evaluate(`(() => {
    const ed = ${editor}
    const t = [...ed.querySelectorAll('p')].find(n => n.textContent.includes('start'))
    const r = document.createRange(); r.selectNodeContents(t)
    const rects = r.getClientRects(); const last = rects[rects.length - 1]
    return { x: last.right - 1, y: last.top + last.height / 2 }
  })()`)
  for (const type of ['mousePressed', 'mouseReleased']) await app.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 })
  await sleep(300)
  await pressKey(app.send, { key: 'Enter', code: 'Enter' })
  await sleep(300)
  await typeTextLikeUser(app.send, '水是 H2O。', { delayMs: 70 })
  await sleep(700)
  // Select just the "2"
  for (let i = 0; i < 2; i++) await pressKey(app.send, { key: 'ArrowLeft', code: 'ArrowLeft' })
  await pressKey(app.send, { key: 'ArrowLeft', code: 'ArrowLeft', modifiers: 8 })
  await sleep(300)
  const sel = await app.evaluate(`(() => { const ed = ${editor}; const s = window.getSelection(); return { text: s.toString(), focus: document.activeElement === ed } })()`)
  assert.equal(sel.text, '2', `selection: ${JSON.stringify(sel)}`)

  await clickMenu(app, '编辑', '上标')
  await sleep(900)
  const sup = await app.evaluate(`[...(${editor}).querySelectorAll('sup')].map(n => n.textContent)`)
  assert.deepEqual(sup, ['2'], 'editor shows <sup>2</sup>')

  await app.evaluate(`document.querySelector('.hm-save-fab')?.click()`)
  await waitFor(async () => (await readFile(file, 'utf8')).includes('<sup>2</sup>'), 'save did not write <sup>2</sup>')
  const saved = await readFile(file, 'utf8')
  assert.ok(!saved.includes('^2^'), `syntax off must not write ^2^:\n${saved}`)
  console.log('PASS menu 上标 with syntax off -> HTML:', JSON.stringify(saved))
} finally {
  await stopBuiltElectron(app)
}
