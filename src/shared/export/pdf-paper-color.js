// Paints the paper colour of an exported PDF.
//
// Chromium only paints `html`/`body` inside the page's *content* box, so a CSS
// background stops at the @page margins and the sheet looks "cut": colour
// everywhere except the four margins. A filled rectangle drawn into the PDF
// itself covers the whole MediaBox, margins included, so the sheet is one
// colour edge to edge.
//
// The rectangle has to sit *behind* the text, and pdf-lib appends drawing ops
// to the end of a page's content stream (i.e. on top). So the fill is written
// as its own content stream and prepended to the page's /Contents array.
import { PDFArray, PDFDocument, PDFName } from 'pdf-lib'

const hexToRgb = (hex) => {
  const clean = String(hex || '').replace('#', '')
  const channel = (offset) => parseInt(clean.slice(offset, offset + 2), 16) / 255
  return { r: channel(0), g: channel(2), b: channel(4) }
}

/**
 * @param {Uint8Array|ArrayBuffer} bytes  the rendered PDF
 * @param {string} color                  '#rrggbb' (anything else = no-op)
 * @returns {Promise<Uint8Array>}
 */
export async function applyPdfPaperColor(bytes, color) {
  if (!/^#[0-9a-fA-F]{6}$/.test(String(color || ''))) {
    return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  }
  const { r, g, b } = hexToRgb(color)
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const contentsKey = PDFName.of('Contents')
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize()
    const ops = `q\n${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)} rg\n0 0 ${width} ${height} re f\nQ\n`
    const fillRef = doc.context.register(doc.context.flateStream(ops))
    const existing = page.node.get(contentsKey)
    if (!existing) {
      page.node.set(contentsKey, fillRef)
      continue
    }
    // /Contents is either a single stream ref or an array of them.
    const refs = existing instanceof PDFArray
      ? existing.asArray().slice()
      : [existing]
    page.node.set(contentsKey, doc.context.obj([fillRef, ...refs]))
  }
  return doc.save()
}
