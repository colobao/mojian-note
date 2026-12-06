// Batch 3 · item 3: pure-JS docx/epub fallback UI probe (0.14.25).
// Drives the packaged exe through the direct purejs bridges with an explicit
// targetPath (bypasses the save dialog), writes a sample .docx and .epub, then
// the probe reads the archives back in plain Node and validates the structure.
// Boundary: structure-level only; not opened in Word / an EPUB reader.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import JSZip from 'jszip'
import { XMLParser } from 'fast-xml-parser'
import { launchBuiltElectron, stopBuiltElectron } from './lib/electron-test-app.mjs'
import { sleep } from './lib/cdp.mjs'
import { evaluateRace, shotRace, saveReport, cleanupProcessTree } from './lib/probe-resilient.mjs'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))
const runId = process.env.HM_RUN_ID || `purejs-exe-${Date.now().toString(36)}`
const outDir = join(projectRoot, '.probe-tmp', runId)
const shotsDir = join(outDir, 'shots')
const profileDir = join(outDir, 'profile')
const exePath = process.env.HM_TEST_APP_EXE || ''

const report = { runId, steps: [], screenshots: [], exePath: exePath || 'dev out/main', ok: true }
const record = (step, detail) => { report.steps.push({ step, detail }); saveReport(report, outDir) }
const parser = new XMLParser()

async function main() {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })

  const app = await launchBuiltElectron({
    profileDir,
    port: Number(process.env.CDP_PORT || 13391),
    appArgs: [],
    executable: exePath || undefined,
    entrypoint: exePath ? null : undefined
  })
  try {
    await evaluateRace(app, `new Promise((r) => { const t = setInterval(() => { if (window.api?.purejsDocx && window.api?.purejsEpub) { clearInterval(t); r(true) } }, 100); setTimeout(() => r(false), 8000) })`)
    await sleep(500)

    const html = '<h1>标题</h1><p>正文，<strong>加粗</strong> 与 <em>强调</em>。</p><ul><li>条目一</li></ul>'
    const docxPath = join(outDir, 'export.docx')
    const epubPath = join(outDir, 'export.epub')

    const docx = await evaluateRace(app, `window.api.purejsDocx({ source: null, html: ${JSON.stringify(html)}, title: '探针文档', targetPath: ${JSON.stringify(docxPath)} })`)
    record('export-docx', JSON.stringify(docx))
    const epub = await evaluateRace(app, `window.api.purejsEpub({ source: null, html: ${JSON.stringify(html)}, title: '探针 EPUB', targetPath: ${JSON.stringify(epubPath)} })`)
    record('export-epub', JSON.stringify(epub))

    // Read back and validate structure in plain Node.
    const docxZip = await JSZip.loadAsync(await readFile(docxPath))
    const docxEntries = Object.keys(docxZip.files)
    if (!docxEntries.includes('word/document.xml')) throw new Error('docx missing word/document.xml')
    parser.parse(await docxZip.file('word/document.xml').async('string'))
    record('docx-structure', JSON.stringify({ entries: docxEntries.length }))

    const epubZip = await JSZip.loadAsync(await readFile(epubPath))
    const epubEntries = Object.keys(epubZip.files)
    if (epubEntries[0] !== 'mimetype') throw new Error('epub mimetype not first')
    if ((await epubZip.file('mimetype').async('string')) !== 'application/epub+zip') throw new Error('bad mimetype')
    for (const required of ['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/chapter.xhtml']) {
      if (!epubEntries.includes(required)) throw new Error(`epub missing ${required}`)
    }
    parser.parse(await epubZip.file('META-INF/container.xml').async('string'))
    parser.parse(await epubZip.file('OEBPS/content.opf').async('string'))
    record('epub-structure', JSON.stringify({ entries: epubEntries.length }))

    await shotRace(app, join(shotsDir, '01-purejs-export-entry.png'))
    report.screenshots.push(join(shotsDir, '01-purejs-export-entry.png'))
  } finally {
    await stopBuiltElectron(app, { removeProfile: false }).catch(() => {})
    cleanupProcessTree(profileDir)
  }
  await saveReport(report, outDir)
  console.log('PUREJS EXPORT PASS ' + outDir)
}

main().catch(async (error) => {
  report.ok = false
  report.error = String(error?.message || error)
  console.error('PROBE_FAIL', report.error)
  try { await saveReport(report, outDir) } catch {}
  cleanupProcessTree(profileDir)
  process.exit(1)
})
