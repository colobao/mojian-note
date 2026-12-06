import fs from 'fs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
const root = await mkdtemp(join(tmpdir(), 'hm-lay2-'))
const f1 = join(root, '甲.md'); const f2 = join(root, '乙.md')
await writeFile(f1, '# 甲文件\n\n内容一\n'); await writeFile(f2, '# 乙文件\n\n内容二\n')
const app = await launchBuiltElectron({ profileDir: join(root, 'p'), port: 29661, cleanProfile: true, appArgs: [f1, f2] })
await sleep(3500)
const shot = await app.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(process.env.TEMP + '\\v0156-doc.png', Buffer.from(shot.data, 'base64'))
console.log('shot ok', (await import('node:fs')).statSync(process.env.TEMP + '\\v0156-doc.png').size)
process.exit(0)
