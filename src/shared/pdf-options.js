export const PDF_PAGE_SIZES = ['A4', 'A3', 'Letter', 'Custom']
export const PDF_PAGINATION = ['none', 'h1', 'h2', 'h3', 'hr']
export const PDF_MARGIN_PRESETS = ['normal', 'narrow', 'wide', 'custom']
export const PDF_DENSITY_PRESETS = ['comfort', 'standard', 'compact']
// 页码落点：页眉 / 页脚；对齐：左 / 中 / 右；格式：几套常用写法。
export const PDF_PAGE_NUMBER_PLACES = ['header', 'footer']
export const PDF_PAGE_NUMBER_ALIGNS = ['left', 'center', 'right']
export const PDF_PAGE_NUMBER_FORMATS = ['n', 'n-of-total', 'page-n', 'page-n-of-total', 'dash-n']

// 页码格式 → 页眉页脚槽位里的文本。字段 {page}/{total} 由打印时替换成真实页码。
// 编辑器侧（设置面板的「插入页码」）和导出侧（模板生成）用的是同一套写法。
export function pageNumberText(format = 'n-of-total') {
  if (format === 'n') return '{page}'
  if (format === 'page-n') return '第 {page} 页'
  if (format === 'page-n-of-total') return '第 {page} 页 共 {total} 页'
  if (format === 'dash-n') return '- {page} -'
  return '{page} / {total}'
}

// Per-density spacing values (em, except lineHeight which is unitless). Each
// becomes a --hm-pdf-* CSS variable in the print stylesheet. `standard` mirrors
// the verbatim literals that were previously hardcoded in pdf-print-styles.js,
// so the default export renders identically to before this option existed.
// Heading line-height (1.3), code (1.6) and table-cell (1.4) line-heights stay
// hardcoded — they are NOT density levers (protects table measurement + heading
// hierarchy).
export const PDF_DENSITY_VALUES = Object.freeze({
  comfort: Object.freeze({ lineHeight: 1.9, para: 1.1, headingTop: 1.9, headingBottom: 0.7, list: 1.0, li: 0.4, blockquote: 1.2, blockquoteP: 0.4, pre: 1.2, figure: 1.3, img: 1.2, math: 1.3, hr: 2.2 }),
  standard: Object.freeze({ lineHeight: 1.75, para: 0.85, headingTop: 1.6, headingBottom: 0.6, list: 0.8, li: 0.32, blockquote: 1.0, blockquoteP: 0.3, pre: 1.0, figure: 1.1, img: 1.0, math: 1.1, hr: 1.8 }),
  compact: Object.freeze({ lineHeight: 1.4, para: 0.45, headingTop: 1.1, headingBottom: 0.4, list: 0.5, li: 0.18, blockquote: 0.7, blockquoteP: 0.2, pre: 0.7, figure: 0.7, img: 0.6, math: 0.8, hr: 1.0 })
})

export const DEFAULT_PDF_OPTIONS = Object.freeze({
  pageSize: 'A4',
  orientation: 'portrait',
  // Paper colour printed under the text (the editor's 页面背景 flattened onto
  // white). `paperTint` is the on/off switch, `paperTintColor` the resolved
  // solid #rrggbb. Off by default: an export is white paper unless asked.
  paperTint: false,
  paperTintColor: '#fbf5e8',
  marginPreset: 'normal',
  margins: Object.freeze({ top: 20, right: 18, bottom: 20, left: 18 }),
  customWidth: 210,
  customHeight: 297,
  fontSizePt: 11,
  scale: 100,
  densityPreset: 'standard',
  pagination: 'none',
  includeFrontmatter: true,
  includeToc: false,
  tocTitle: 'Contents',
  tocDepth: 3,
  tocPageBreak: true,
  generateOutline: true,
  pageRanges: '',
  documentTitle: '',
  headerEnabled: false,
  headerText: '',
  // 页眉 / 页脚三段式内容（左中右），支持字段：
  //   {title} 标题 · {file} 文件名 · {date} 日期 · {page} 当前页 · {total} 总页数
  headerLeft: '',
  headerCenter: '{title}',
  headerRight: '{date}',
  includeTitle: true,
  includeDate: true,
  footerEnabled: true,
  footerLeft: '',
  footerCenter: '',
  footerRight: '{page} / {total}',
  // 页码快捷设置的落点（「插入页码」按钮用），真正生效的是槽位文本。
  pageNumberPlace: 'footer',
  pageNumberAlign: 'right',
  pageNumberFormat: 'n-of-total',
  includePageNumbers: true
})

const clamp = (value, min, max, fallback) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

const marginForPreset = (preset) => {
  if (preset === 'narrow') return { top: 10, right: 10, bottom: 10, left: 10 }
  if (preset === 'wide') return { top: 25, right: 30, bottom: 25, left: 30 }
  return { top: 20, right: 18, bottom: 20, left: 18 }
}

export function normalizePageRanges(value = '') {
  const input = String(value || '').trim()
  if (!input) return ''
  const ranges = input.split(',').map((part) => part.trim()).filter(Boolean)
  if (!ranges.length) return ''
  const normalized = ranges.map((part) => {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) throw new Error('invalid-page-range')
    const from = Number(match[1])
    const to = Number(match[2] || match[1])
    if (from < 1 || to < from) throw new Error('invalid-page-range')
    return from === to ? String(from) : `${from}-${to}`
  })
  return normalized.join(', ')
}

export function normalizePdfOptions(options = {}) {
  const pageSize = PDF_PAGE_SIZES.includes(options.pageSize) ? options.pageSize : DEFAULT_PDF_OPTIONS.pageSize
  const marginPreset = PDF_MARGIN_PRESETS.includes(options.marginPreset)
    ? options.marginPreset
    : DEFAULT_PDF_OPTIONS.marginPreset
  const presetMargins = marginForPreset(marginPreset)
  const suppliedMargins = marginPreset === 'custom' ? options.margins || {} : presetMargins
  return {
    pageSize,
    orientation: options.orientation === 'landscape' ? 'landscape' : 'portrait',
    paperTint: options.paperTint === true,
    paperTintColor: /^#[0-9a-fA-F]{6}$/.test(String(options.paperTintColor || ''))
      ? String(options.paperTintColor).toLowerCase()
      : DEFAULT_PDF_OPTIONS.paperTintColor,
    marginPreset,
    margins: {
      top: clamp(suppliedMargins.top, 0, 100, presetMargins.top),
      right: clamp(suppliedMargins.right, 0, 100, presetMargins.right),
      bottom: clamp(suppliedMargins.bottom, 0, 100, presetMargins.bottom),
      left: clamp(suppliedMargins.left, 0, 100, presetMargins.left)
    },
    customWidth: clamp(options.customWidth, 50, 1000, DEFAULT_PDF_OPTIONS.customWidth),
    customHeight: clamp(options.customHeight, 50, 1000, DEFAULT_PDF_OPTIONS.customHeight),
    fontSizePt: clamp(options.fontSizePt, 8, 24, DEFAULT_PDF_OPTIONS.fontSizePt),
    scale: clamp(options.scale, 50, 200, DEFAULT_PDF_OPTIONS.scale),
    densityPreset: PDF_DENSITY_PRESETS.includes(options.densityPreset) ? options.densityPreset : DEFAULT_PDF_OPTIONS.densityPreset,
    pagination: PDF_PAGINATION.includes(options.pagination) ? options.pagination : DEFAULT_PDF_OPTIONS.pagination,
    includeFrontmatter: options.includeFrontmatter !== false,
    includeToc: options.includeToc === true,
    tocTitle: String(options.tocTitle || DEFAULT_PDF_OPTIONS.tocTitle).slice(0, 100),
    tocDepth: Math.round(clamp(options.tocDepth, 1, 6, DEFAULT_PDF_OPTIONS.tocDepth)),
    tocPageBreak: options.tocPageBreak !== false,
    generateOutline: options.generateOutline !== false,
    pageRanges: normalizePageRanges(options.pageRanges),
    documentTitle: String(options.documentTitle || '').slice(0, 300),
    headerEnabled: options.headerEnabled === true,
    headerText: String(options.headerText || '').slice(0, 300),
    headerLeft: String(options.headerLeft || '').slice(0, 160),
    headerCenter: String(options.headerCenter || '').slice(0, 160),
    headerRight: String(options.headerRight || '').slice(0, 160),
    includeTitle: options.includeTitle !== false,
    includeDate: options.includeDate === true,
    footerEnabled: options.footerEnabled !== false,
    footerText: String(options.footerText || '').slice(0, 300),
    footerLeft: String(options.footerLeft || '').slice(0, 160),
    footerCenter: String(options.footerCenter || '').slice(0, 160),
    footerRight: String(options.footerRight || '').slice(0, 160),
    pageNumberPlace: PDF_PAGE_NUMBER_PLACES.includes(options.pageNumberPlace) ? options.pageNumberPlace : DEFAULT_PDF_OPTIONS.pageNumberPlace,
    pageNumberAlign: PDF_PAGE_NUMBER_ALIGNS.includes(options.pageNumberAlign) ? options.pageNumberAlign : DEFAULT_PDF_OPTIONS.pageNumberAlign,
    pageNumberFormat: PDF_PAGE_NUMBER_FORMATS.includes(options.pageNumberFormat) ? options.pageNumberFormat : DEFAULT_PDF_OPTIONS.pageNumberFormat,
    includePageNumbers: options.includePageNumbers !== false
  }
}

export function createPdfOptions(title = '', tocTitle = DEFAULT_PDF_OPTIONS.tocTitle) {
  return normalizePdfOptions({ ...DEFAULT_PDF_OPTIONS, documentTitle: title, tocTitle })
}
