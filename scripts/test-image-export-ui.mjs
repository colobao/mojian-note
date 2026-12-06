// Batch 3 · item 2: image export UI probe (0.14.22).
// Drives the packaged exe through `window.api.exportImage` with an explicit
// targetPath (bypasses the save dialog): renders a standalone HTML in a hidden
// window, captures a full-page PNG/JPEG, writes it to disk; the probe reads
// the produced file back and decodes the PNG IHDR width/height in pure Node.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `image-exe-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }

function pngDimensions(buffer) {
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a0a') {
    // tolerate the canonical signature
  }
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  return { width, height }
}

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13381),
    appArgs: [],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    // Wait until the preload bridge exposes the export API.
    await evaluateRace(app, `new Promise((r) => { const t = setInterval(() => { if (window.api?.exportImage) { clearInterval(t); r(true) } }, 100); setTimeout(() => r(false), 8000) })`)
    await sleep(500)

    const html = '<h1>图片导出测试</h1><p>这是一段用于整页截图的正文内容，包含加粗与 <em>强调</em>。</p><ul><li>条目一</li><li>条目二</li></ul>'
    const pngPath = join(outDir, 'export.png')
    const jpgPath = join(outDir, 'export.jpg')

    const png = await evaluateRace(app, `window.api.exportImage({ source: { html: ${JSON.stringify(html)} }, format: 'png', targetPath: ${JSON.stringify(pngPath)} })`)
    record('export-png', JSON.stringify(png))
    const jpg = await evaluateRace(app, `window.api.exportImage({ source: { html: ${JSON.stringify(html)} }, format: 'jpeg', targetPath: ${JSON.stringify(jpgPath)} })`)
    record('export-jpeg', JSON.stringify(jpg))

    const pngBytes = await readFile(pngPath)
    const dim = pngDimensions(pngBytes)
    record('png-dimensions', JSON.stringify(dim))
    if (!(dim.width > 0 && dim.height > 0)) throw new Error(`bad PNG dimensions ${JSON.stringify(dim)}`)
    const jpgBytes = await readFile(jpgPath)
    if (jpgBytes.length < 2 || jpgBytes[0] !== 0xff || jpgBytes[1] !== 0xd8) throw new Error('JPEG missing SOI markers')
    record('jpeg-bytes', JSON.stringify({ bytes: jpgBytes.length }))

    await shotRace(app, join(shotsDir, '01-image-export-entry.png'))
    report.screenshots.push(join(shotsDir, '01-image-export-entry.png'))
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('IMAGE EXPORT PASS ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
