import fs from 'fs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
const root = await mkdtemp(join(tmpdir(), 'hm-lay-'))
const f1 = join(root, '甲.md'); const f2 = join(root, '乙.md')
await writeFile(f1, '# 甲文件\n\n内容一\n'); await writeFile(f2, '# 乙文件\n\n内容二\n')
const app = await launchBuiltElectron({ profileDir: join(root, 'p'), port: 29660, cleanProfile: true, appArgs: [f1, f2] })
const ev = (x) => app.evaluate(x)
await sleep(3000)
console.log(await ev(`JSON.stringify((() => {
  const rr = e => e ? (({left,right,top,width,height})=>({l:Math.round(left),r:Math.round(right),t:Math.round(top),w:Math.round(width),h:Math.round(height)}))(e.getBoundingClientRect()) : null
  const tb = document.querySelector('.topbar'), mb = document.querySelector('.menubar')
  const body = document.querySelector('.body'), pl = document.querySelector('.pane-left'), pc = document.querySelector('.pane-center')
  const strip = document.querySelector('.editor-tabstrip'), tabs = document.querySelector('.editor-tabstrip .tabs')
  return { topbar: rr(tb), menubar: rr(mb), body: rr(body), paneLeft: rr(pl), paneCenter: rr(pc), strip: rr(strip), tabs: rr(tabs),
    tabCount: document.querySelectorAll('.tab').length, menuCount: document.querySelectorAll('.menubar-title').length }
})())`))
const shot = await app.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(process.env.TEMP + '\\v0156-doc.png', Buffer.from(shot.data, 'base64'))
console.log('shot ok')
await stopBuiltElectron(app)
