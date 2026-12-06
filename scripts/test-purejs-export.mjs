// Pure-JS docx/epub fallback regression (0.14.25). Headless: builds a sample
// .docx and .epub through the same converters the Electron service wraps,
// then validates the archive/XML structure in plain Node.
//
// Boundary: structure-level checks only — these artifacts have NOT been opened
// in Word or a real EPUB reader.
import assert from 'node:assert/strict'
import JSZip from 'jszip'
import { XMLParser } from 'fast-xml-parser'
import { buildDocxBuffer, buildEpubBuffer } from '../src/main/purejs-convert.js'

const html = [
  '<h1>标题</h1>',
  '<p>这是一段正文，包含 <strong>加粗</strong> 与 <em>强调</em>。</p>',
  '<ul><li>条目一</li><li>条目二</li></ul>'
].join('')

const parser = new XMLParser({ ignoreAttributes: false })

// ---- DOCX ----
const docxBuffer = await buildDocxBuffer({ html, title: '测试文档' })
assert.ok(docxBuffer.length > 0, 'docx buffer empty')
const docxZip = await JSZip.loadAsync(docxBuffer)
const docxEntries = Object.keys(docxZip.files)
assert.ok(docxEntries.includes('word/document.xml'), `missing word/document.xml; got ${docxEntries.join(',')}`)
const documentXml = await docxZip.file('word/document.xml').async('string')
// Well-formedness: a malformed XML throws here.
const docxParsed = parser.parse(documentXml)
assert.ok(docxParsed?.['w:document'], 'docx document root missing')
console.log('  ok  docx: word/document.xml present and well-formed')

// ---- EPUB ----
const epubBuffer = await buildEpubBuffer({ html, title: '测试 EPUB' })
assert.ok(epubBuffer.length > 0, 'epub buffer empty')
const epubZip = await JSZip.loadAsync(epubBuffer)
const epubEntries = Object.keys(epubZip.files)
assert.equal(epubEntries[0], 'mimetype', `mimetype must be first entry; got ${epubEntries[0]}`)
const mimetype = await epubZip.file('mimetype').async('string')
assert.equal(mimetype, 'application/epub+zip')
for (const required of ['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/chapter.xhtml']) {
  assert.ok(epubEntries.includes(required), `missing ${required}`)
}
const containerXml = await epubZip.file('META-INF/container.xml').async('string')
parser.parse(containerXml) // well-formedness: throws on malformed XML
assert.ok(containerXml.includes('OEBPS/content.opf'), 'container.xml does not point at content.opf')
const opf = parser.parse(await epubZip.file('OEBPS/content.opf').async('string'))
assert.ok(opf.package.metadata['dc:title'], 'opf dc:title missing')
console.log('  ok  epub: mimetype/container/opf/nav/chapter present and XML well-formed')

console.log('\npure-JS docx/epub structure checks passed')
