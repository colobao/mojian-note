import {
  DEFAULT_PDF_OPTIONS,
  normalizePdfOptions
} from '../pdf-options.js'
import { buildPdfPrintStyles } from './pdf-print-styles.js'
import { withoutFrontmatter } from './frontmatter.js'

const PAGE_DIMENSIONS_MM = Object.freeze({
  A4: [210, 297],
  A3: [297, 420],
  Letter: [215.9, 279.4]
})

export { DEFAULT_PDF_OPTIONS, normalizePdfOptions }

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

export function resolvePdfPage(options = {}) {
  const normalized = normalizePdfOptions(options)
  let [width, height] = normalized.pageSize === 'Custom'
    ? [normalized.customWidth, normalized.customHeight]
    : PAGE_DIMENSIONS_MM[normalized.pageSize]
  if (normalized.orientation === 'landscape') [width, height] = [height, width]
  return {
    ...normalized,
    width,
    height,
    printPageSize: {
      // Electron printToPDF custom Size values are inches.
      width: Number((width / 25.4).toFixed(4)),
      height: Number((height / 25.4).toFixed(4))
    }
  }
}

export function buildPdfCss(options = {}) {
  const page = resolvePdfPage(options)
  return buildPdfPrintStyles(page)
}

const normalizeHeadings = (headings, depth) => (Array.isArray(headings) ? headings : [])
  .map((heading, index) => ({
    id: String(heading?.id || `hm-pdf-heading-${index + 1}`),
    level: Math.min(6, Math.max(1, Number(heading?.level) || 1)),
    text: String(heading?.text || '').trim()
  }))
  .filter((heading) => heading.text && heading.level <= depth)

export function buildPdfToc(headings, options = {}) {
  const page = normalizePdfOptions(options)
  if (!page.includeToc) return ''
  const items = normalizeHeadings(headings, page.tocDepth)
  if (!items.length) return ''
  const root = { level: 0, children: [] }
  const stack = [root]
  for (const heading of items) {
    while (stack.length > 1 && stack.at(-1).level >= heading.level) stack.pop()
    const node = { ...heading, children: [] }
    stack.at(-1).children.push(node)
    stack.push(node)
  }
  const render = (nodes) => `<ol>${nodes.map((node) => (
    `<li><a href="#${escapeHtml(node.id)}">${escapeHtml(node.text)}</a>${node.children.length ? render(node.children) : ''}</li>`
  )).join('')}</ol>`
  return `<nav class="pdf-toc${page.tocPageBreak ? ' break-after' : ''}"><h1>${escapeHtml(page.tocTitle)}</h1>${render(root.children)}</nav>`
}

export function buildPdfDocument(source, options = {}) {
  const payload = typeof source === 'string' ? { html: source, headings: [], title: '' } : source || {}
  const page = normalizePdfOptions(options)
  const title = page.documentTitle || payload.title || 'HorseMD'
  const css = buildPdfCss(page)
  const toc = buildPdfToc(payload.headings, page)
  const csp = "default-src 'none'; img-src data: file: https: http:; style-src 'unsafe-inline'; font-src data: file:;"
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>${escapeHtml(title)}</title><style>${css}</style></head><body>${toc}<main class="doc">${page.includeFrontmatter ? payload.html || '' : withoutFrontmatter(payload.html)}</main></body></html>`
}

const templateStyle = 'font-size:9px;color:#777;width:100%;padding:0 2mm;font-family:-apple-system,BlinkMacSystemFont,"Times New Roman",Segoe UI,sans-serif;'
// Chromium 的页眉页脚渲染器不吃 flex，只有最基础的块级/表格布局可靠，
// 所以左中右三格用一张 100% 宽的表格来摆，和打印出来的一致。
const slotStyle = 'width:33.33%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:9px;color:#777;'

// 槽位文本里的字段 → Chromium 的页眉页脚占位元素。
// {page}/{total} 用 Chromium 的 span，打印时才替换成真实页码；
// {date} 同理；{title} 由我们自己填。
function renderSlot(text, page) {
  const source = String(text || '')
  if (!source.trim()) return ''
  let html = ''
  let index = 0
  const re = /\{(title|date|page|total)\}/gi
  let match
  while ((match = re.exec(source))) {
    html += escapeHtml(source.slice(index, match.index))
    const token = match[1].toLowerCase()
    if (token === 'title') html += escapeHtml(page.documentTitle || '')
    else if (token === 'date') html += '<span class="date"></span>'
    else if (token === 'page') html += '<span class="pageNumber"></span>'
    else html += '<span class="totalPages"></span>'
    index = match.index + match[0].length
  }
  html += escapeHtml(source.slice(index))
  return html
}

// 页码格式 → 槽位文本的规则住在 pdf-options.js（设置面板也要用）。
export { pageNumberText } from '../pdf-options.js'

export function buildPdfHeaderFooter(options = {}) {
  const page = normalizePdfOptions(options)
  const cells = (left, center, right) => {
    const aligns = ['left', 'center', 'right']
    const tds = [left, center, right].map((text, i) => (
      `<td style="${slotStyle}text-align:${aligns[i]}">${renderSlot(text, page)}</td>`
    )).join('')
    return `<table style="width:100%;border-collapse:collapse;"><tr>${tds}</tr></table>`
  }
  const headerTemplate = page.headerEnabled
    ? `<div style="${templateStyle}">${cells(page.headerLeft, page.headerCenter, page.headerRight)}</div>`
    : '<span></span>'
  const footerTemplate = page.footerEnabled
    ? `<div style="${templateStyle}">${cells(page.footerLeft, page.footerCenter, page.footerRight)}</div>`
    : '<span></span>'
  return {
    displayHeaderFooter: page.headerEnabled || page.footerEnabled,
    headerTemplate,
    footerTemplate
  }
}
