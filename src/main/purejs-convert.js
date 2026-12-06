// Pure converters for the offline docx/epub fallback (0.14.25).
// This module has NO Electron dependency so the regression harness can build
// and validate the artifacts headlessly in plain Node. The Electron service in
// purejs-export.js is a thin save-dialog wrapper around these builders.
import { randomUUID } from 'node:crypto'
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx'
import JSZip from 'jszip'

// ---------------------------------------------------------------------------
// Minimal HTML → docx paragraph children. Only the structure needed for a
// readable fallback document is modelled: h1–h6, paragraphs, list items, and
// bold/italic inline runs. Richer inline constructs fall back to plain text.
// ---------------------------------------------------------------------------
export function inlineRuns(html) {
  const runs = []
  const parts = html.split(/(<\/?(?:strong|b|em|i|br)\b[^>]*>)/gi)
  let bold = false
  let italic = false
  for (const part of parts) {
    const tag = part.match(/^<\/?([a-z]+)/i)?.[1]?.toLowerCase()
    if (part.startsWith('<')) {
      if (tag === 'strong' || tag === 'b') bold = !part.startsWith('</')
      else if (tag === 'em' || tag === 'i') italic = !part.startsWith('</')
      else if (tag === 'br') runs.push(new TextRun({ break: 1 }))
      continue
    }
    const text = part.replace(/&nbsp;/g, ' ').trim()
    if (text) runs.push(new TextRun({ text, bold, italics: italic }))
  }
  return runs
}

export function htmlToDocxChildren(html) {
  const container = String(html || '').replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
  const children = []
  const blockRe = /<(h[1-6]|p|li|ul|ol|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let match
  while ((match = blockRe.exec(container))) {
    const tag = match[1].toLowerCase()
    const inner = match[2]
    const runs = inlineRuns(inner)
    if (tag.startsWith('h')) {
      const level = Number(tag[1])
      children.push(new Paragraph({ heading: HeadingLevel[`HEADING_${level}`], children: runs }))
    } else if (tag === 'li') {
      children.push(new Paragraph({ bullet: { level: 0 }, children: runs }))
    } else {
      children.push(new Paragraph({ children: runs }))
    }
  }
  if (!children.length) {
    children.push(new Paragraph({
      children: [new TextRun({ text: container.replace(/<[^>]+>/g, '').trim() })]
    }))
  }
  return children
}

export async function buildDocxBuffer({ html, title } = {}) {
  const doc = new Document({
    title: title || 'Document',
    sections: [{ children: htmlToDocxChildren(html) }]
  })
  return Packer.toBuffer(doc)
}

export const CONTAINER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`

export const NAV_XHTML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="zh-CN">
  <head><title>Navigation</title></head>
  <body><nav epub:type="toc"><ol><li><a href="chapter.xhtml">Chapter</a></li></ol></nav></body>
</html>`

function xmlEscape(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function buildOpf({ title, identifier }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">${xmlEscape(identifier)}</dc:identifier>
    <dc:title>${xmlEscape(title)}</dc:title>
    <dc:language>zh-CN</dc:language>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`
}

export function chapterXhtml(html, title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="zh-CN">
  <head><title>${xmlEscape(title)}</title></head>
  <body>${html || ''}</body>
</html>`
}

export async function buildEpubBuffer({ html, title } = {}) {
  const identifier = `urn:uuid:${randomUUID()}`
  const zip = new JSZip()
  // mimetype MUST be stored uncompressed and be the first archive entry.
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.folder('META-INF').file('container.xml', CONTAINER_XML)
  zip.folder('OEBPS').file('content.opf', buildOpf({ title: title || 'Document', identifier }))
  zip.folder('OEBPS').file('nav.xhtml', NAV_XHTML)
  zip.folder('OEBPS').file('chapter.xhtml', chapterXhtml(html, title || 'Document'))
  return zip.generateAsync({ type: 'nodebuffer' })
}
