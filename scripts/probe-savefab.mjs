import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { pressKey, typeTextLikeUser } from './lib/human-input.mjs'
const root = await mkdtemp(join(tmpdir(), 'hm-dbg-'))
const file = join(root, 'd.md')
await writeFile(file, '# 测试文档\n\n第一段正文。\n\n最后一段。\n')
const app = await launchBuiltElectron({ profileDir: join(root, 'p'), port: 29680, cleanProfile: true, appArgs: [file] })
const ev = (x) => app.evaluate(x)
await sleep(3000)
console.log('editor?', await ev(`Boolean([...document.querySelectorAll('.ProseMirror')].find(n=>n.offsetParent))`))
const pt = await ev(`(() => { const ed=[...document.querySelectorAll('.ProseMirror')].find(n=>n.offsetParent); const p=[...ed.querySelectorAll('p')].find(n=>n.textContent==='第一段正文。'); if(!p) return null; const r=p.getBoundingClientRect(); return {x:Math.max(r.left+5,r.right-3), y:r.top+Math.min(16,r.height/2)} })()`)
console.log('point', pt)
if (pt) {
  await app.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...pt, button: 'left', clickCount: 1 })
  await app.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...pt, button: 'left', clickCount: 1 })
  await pressKey(app.send, { key: 'End', code: 'End', delayMs: 30 })
  await typeTextLikeUser(app.send, '新增内容', { delayMs: 60 })
  await sleep(800)
}
console.log(await ev(`({fab: !!document.querySelector('.hm-save-fab'), dirty: !!document.querySelector('.tab.active .tab-close.dirty'), tabs: [...document.querySelectorAll('.tab')].map(n=>n.className), text: [...document.querySelectorAll('.ProseMirror')].find(n=>n.offsetParent)?.textContent?.slice(0,80)})`))
process.exit(0)
