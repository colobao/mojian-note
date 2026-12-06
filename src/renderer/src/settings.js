// User preferences persisted to localStorage, separate from the session state
// (open tabs, workspace…) in paths.js. Currently holds the editor page width and
// the image-host upload command. Kept small and self-contained so the Settings
// modal and App can share one source of truth.

import { IMAGE_SAVE_MODES } from './lib/image-folder.js'

export const SETTINGS_KEY = 'horsemd.settings.v1'

// Page-width slider bounds (px). 'full' (a preset, not a slider value) fills the
// pane instead.
export const PAGE_WIDTH_MIN = 600
export const PAGE_WIDTH_MAX = 1400
// Typora-parity default writing width (~860px; baseline reference §1.3).
export const DEFAULT_PAGE_WIDTH = 860

// Quick presets shown as chips above the slider. 'full' = fill the editor pane.
export const PAGE_WIDTH_PRESETS = [
  { id: 'narrow', width: 700 },
  { id: 'medium', width: 860 },
  { id: 'wide', width: 1000 },
  { id: 'full', width: 'full' }
]

// Side gutter of the writing column (px). Wider = more empty paper on either
// side of the text; it is the "页边距" users expect from a page-based editor.
export const PAGE_MARGIN_MIN = 24
export const PAGE_MARGIN_MAX = 160
export const DEFAULT_PAGE_MARGIN = 60
export const PAGE_MARGIN_PRESETS = [
  { id: 'tight', margin: 32 },
  { id: 'normal', margin: 60 },
  { id: 'loose', margin: 96 }
]

// Writing-area paper tint. An alpha overlay over the theme's own editor
// background, so one preset reads correctly on light and dark themes alike (a
// fixed hex would fight both). 'theme' = no overlay.
export const PAGE_BACKGROUND_PRESETS = [
  { id: 'theme', overlay: 'transparent' },
  { id: 'ivory', overlay: 'rgba(247, 233, 205, 0.45)' },
  { id: 'snow', overlay: 'rgba(255, 255, 255, 0.35)' },
  { id: 'mist', overlay: 'rgba(198, 214, 230, 0.30)' },
  { id: 'night', overlay: 'rgba(16, 20, 26, 0.45)' },
  // Picked by the user (pageBackgroundCustom). Keeps the same alpha-overlay
  // model so the theme's own background still reads through the paper.
  { id: 'custom', overlay: '' }
]
export const DEFAULT_PAGE_BACKGROUND = 'theme'
export const DEFAULT_PAGE_BACKGROUND_CUSTOM = '#f6ecd8'

// 纸张尺寸 (Settings › 外观 › 纸张尺寸). 'auto' keeps 编辑区宽度 in charge; a
// real size pins the writing column to the sheet's physical width at 96 dpi, so
// what is on screen is as wide as what prints. `mm` is what the export uses.
export const PAGE_SIZES = [
  { id: 'auto', width: null, mm: null },
  { id: 'A4', width: 794, mm: [210, 297] },
  { id: 'A5', width: 559, mm: [148, 210] },
  { id: 'B5', width: 665, mm: [176, 250] },
  { id: 'Letter', width: 816, mm: [216, 279] }
]
export const DEFAULT_PAGE_SIZE = 'auto'
export const pageSizeOf = (id) => PAGE_SIZES.find((size) => size.id === id) || PAGE_SIZES[0]
// Custom paper colours are painted at this opacity, matching the built-in
// presets' 0.30–0.45 band so text contrast survives both light and dark themes.
const CUSTOM_PAGE_TINT_ALPHA = 0.45

// Auto-save inactivity delays offered in Settings › Files (seconds; 0 = off).
export const AUTO_SAVE_DELAYS = [0, 3, 10, 60]

// Automatic cloud sync: the fallback check interval offered in Settings ›
// Sync (minutes). Saves, start-up and window focus trigger syncs on their own.
export const SYNC_AUTO_MINUTES = [5, 15, 30, 60]
export const DEFAULT_SYNC_AUTO_MINUTES = 5
// Auto-save delay used while automatic sync is on and the user's own is off.
export const SYNC_AUTO_SAVE_DELAY = 3

// How long local version history is kept (days), Settings › Files.
export const HISTORY_RETENTION_DAYS = [30, 90, 365]
export const DEFAULT_HISTORY_RETENTION_DAYS = 30

// How new versions reach the user (#170), Settings › 关于 › 更新方式:
// 'notify' = prompt at start-up (default), 'auto' = download quietly and
// install when HorseMD quits, 'manual' = only 「检查更新」.
export const UPDATE_MODES = ['notify', 'auto', 'manual']

// Outline tiers expanded when a document is first shown (#122; 0 = all).
export const OUTLINE_DEFAULT_LEVELS = [1, 2, 3, 4, 0]
export const DEFAULT_OUTLINE_LEVEL = 2

// Editor body font size (px). Applies only to the document content, not the app
// chrome (tabs / sidebar / status bar).
export const FONT_SIZE_MIN = 12
export const FONT_SIZE_MAX = 24
export const DEFAULT_FONT_SIZE = 16

// Quick presets shown as a segmented control above the fine-tune slider.
export const FONT_SIZE_PRESETS = [
  { id: 'small', size: 14 },
  { id: 'medium', size: 16 },
  { id: 'large', size: 18 },
  { id: 'xlarge', size: 20 }
]

// Source-mode font size OFFSET (px) relative to the editor body font size
// (issue #78). Source mode shows raw Markdown in a monospace textarea; its size
// tracks the rich editor font. Default 0 = the SAME size as the document body
// (there's no reason source should differ). The offset is kept as an optional
// knob: a low-vision reader can push source larger, or someone can shrink it to
// fit more raw Markdown on screen.
export const SOURCE_FONT_OFFSET_MIN = -4
export const SOURCE_FONT_OFFSET_MAX = 8
export const DEFAULT_SOURCE_FONT_OFFSET = 0

// Editor body line-height (unitless). Default matches the built-in stylesheet.
export const LINE_HEIGHT_MIN = 1.4
export const LINE_HEIGHT_MAX = 2.4
// Typora parity: a comfortable 1.7 body line-height.
export const DEFAULT_LINE_HEIGHT = 1.7
export const LINE_HEIGHT_PRESETS = [
  { id: 'compact', value: 1.6 },
  { id: 'standard', value: 1.85 },
  { id: 'relaxed', value: 2.0 },
  { id: 'loose', value: 2.2 }
]

// Space between paragraphs (em). 0 = paragraphs sit flush.
export const PARA_SPACING_MIN = 0
export const PARA_SPACING_MAX = 2
// Typora parity: a slightly relaxed 0.6em between body paragraphs.
export const DEFAULT_PARA_SPACING = 0.6
export const PARA_SPACING_PRESETS = [
  { id: 'tight', value: 0.4 },
  { id: 'standard', value: 0.8 },
  { id: 'relaxed', value: 1.2 },
  { id: 'loose', value: 1.6 }
]

// Space before headings (em). The stylesheet derives the smaller after-heading
// gap from this value so one control changes density without flattening the
// visual hierarchy.
export const HEADING_SPACING_MIN = 0.6
export const HEADING_SPACING_MAX = 2.4
export const DEFAULT_HEADING_SPACING = 1.8
export const HEADING_SPACING_PRESETS = [
  { id: 'tight', value: 0.8 },
  { id: 'compact', value: 1.2 },
  { id: 'standard', value: 1.8 },
  { id: 'loose', value: 2.2 }
]

const round1 = (n) => Math.round(n * 10) / 10

// Default font stacks (app.css defines the same names on body.light/dark). A
// user-set font (issue #38) is PREPENDED to these so an unknown glyph still
// falls back gracefully.
export const DEFAULT_FONT_WRITE =
  "'Helvetica Neue', Helvetica, Arial, 'PingFang SC', 'Hiragino Sans GB', 'Source Han Sans SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif"
// Latin part of DEFAULT_FONT_WRITE: what letters use when only the Chinese
// font is customised.
export const DEFAULT_FONT_LATIN = "'Helvetica Neue', Helvetica, Arial"
export const DEFAULT_FONT_MONO =
  "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Consolas, 'Courier New', monospace"

// CSS snippets follow Obsidian's useful model: several small, named overrides
// can be enabled independently and compose in list order. Keep the old string
// key below for backwards compatibility with versions that predate snippets.
export const DEFAULT_USER_CSS_SNIPPETS = [
  { id: 'default', name: '', enabled: true, css: '' }
]

export function normalizeUserCssSnippets(raw, legacyCss = '') {
  const usedIds = new Set()
  const snippets = Array.isArray(raw)
    ? raw.slice(0, 40).reduce((items, value, index) => {
      if (!value || typeof value !== 'object' || typeof value.css !== 'string') return items
      let id = typeof value.id === 'string' ? value.id.trim().slice(0, 80) : ''
      if (!id || usedIds.has(id)) id = `snippet-${index + 1}`
      usedIds.add(id)
      items.push({
        id,
        name: typeof value.name === 'string' ? value.name.trim().slice(0, 80) : '',
        enabled: value.enabled !== false,
        css: value.css
      })
      return items
    }, [])
    : []

  if (snippets.length) return snippets
  if (typeof legacyCss === 'string' && legacyCss) {
    return [{ id: 'legacy', name: '', enabled: true, css: legacyCss }]
  }
  return DEFAULT_USER_CSS_SNIPPETS.map((snippet) => ({ ...snippet }))
}

// Build a font-family stack with the user's font first (quoted — names can have
// spaces, e.g. "Fira Code Nerd Font"). Empty name → null (don't override the
// default stack, and on Windows let the .app.is-win Consolas rule still apply).
export const fontStack = (name, base) => {
  const n = (name || '').trim().replace(/'/g, '')
  return n ? `'${n}', ${base}` : null
}

// Document font with separate English and Chinese fonts: English first, so
// letters, digits and Latin punctuation use it, while CJK characters (which
// an English font does not contain) fall through to the Chinese font. An
// unset English font keeps the default Latin fonts in front, so the Chinese
// font's own Latin glyphs are not used unless chosen as the English font too.
export const writeFontStack = (latin, cjk) => {
  const clean = (name) => (name || '').trim().replace(/'/g, '')
  const l = clean(latin)
  const c = clean(cjk)
  if (!l && !c) return null
  return [l ? `'${l}'` : DEFAULT_FONT_LATIN, c ? `'${c}'` : null, DEFAULT_FONT_WRITE]
    .filter(Boolean)
    .join(', ')
}

export const DEFAULT_SETTINGS = {
  // Manual keeps the selected built-in/imported theme unchanged. System chooses
  // one of the saved built-in day/night themes when the OS appearance changes.
  themeMode: 'manual',
  systemLightTheme: 'light',
  systemDarkTheme: 'dark',
  pageWidth: DEFAULT_PAGE_WIDTH,
  pageSize: DEFAULT_PAGE_SIZE,
  pageMargin: DEFAULT_PAGE_MARGIN,
  pageBackground: DEFAULT_PAGE_BACKGROUND,
  pageBackgroundCustom: DEFAULT_PAGE_BACKGROUND_CUSTOM,
  fontSize: DEFAULT_FONT_SIZE,
  // Blockquote background tint (the light box with the coloured left bar).
  // 'auto' follows the theme's accent tint; any '#rrggbb' (or 'transparent')
  // overrides it. Applied as --quote-bg on <html>; app.css reads it.
  quoteBg: 'auto',
  // Source-mode font size offset relative to fontSize (issue #78).
  sourceFontOffset: DEFAULT_SOURCE_FONT_OFFSET,
  lineHeight: DEFAULT_LINE_HEIGHT,
  paragraphSpacing: DEFAULT_PARA_SPACING,
  headingSpacing: DEFAULT_HEADING_SPACING,
  // Document (writing) + code font overrides (issue #38). Empty = use the
  // default stack; otherwise the name leads the stack (e.g. a Nerd Font).
  // Document fonts: `fontWrite` is the Chinese (CJK) font, `fontWriteLatin`
  // the English one. Before they were split, `fontWrite` applied to all
  // text; such settings load with fontWriteLatin = fontWrite (same look).
  fontWrite: '',
  fontWriteLatin: '',
  fontMono: '',
  // Empty = no image host: pasted/uploaded images keep the default behavior
  // (a local object URL). When set, it's run like Typora's "custom command":
  // the image file path is appended as an argument and the command prints the
  // resulting URL to stdout.
  imageUploadCommand: '',
  // Where pasted / dropped / inserted images and attached files are copied
  // (Typora: Preferences › Image › When Insert…; lib/image-folder.js):
  // 'assets' (./assets, default), 'filename-assets' (./${filename}.assets),
  // 'same' (the document's folder) or 'custom' (imageSaveFolder: relative to
  // the document, or absolute; `${filename}` allowed). A document's own
  // `typora-copy-images-to` front matter wins.
  imageSaveMode: 'assets',
  imageSaveFolder: '',
  // English spell-check (red wavy underline) in the rich editor. Default OFF
  // (cleaner for Chinese-first writing). Editor.jsx applies it as the `spellcheck`
  // attribute on the Crepe `.ProseMirror` contenteditable; other surfaces (the
  // source textarea, inputs) always opt out via spellCheck={false}.
  spellcheck: false,
  // Typora's subscript `H~2~O` / superscript `x^2^` syntax. OFF by default,
  // like Typora: Chinese prose writes ranges as `1~2天，100~200元`, and with
  // the syntax on that pairs the two tildes into a subscript (user report
  // 2026-12-05). The toolbar / menu 上下标 buttons still work — they write
  // <sub> / <sup> HTML while the syntax is off. Read live when parsing.
  markdownSubscript: false,
  markdownSuperscript: false,
  // LaTeX math delimiters `\( x \)` / `\[ … \]` (#124). Default ON for this
  // build (Typora alignment batch 1); an explicit saved `false` still wins.
  markdownLatexDelimiters: true,
  // Last-chosen PDF export density preset (comfort/standard/compact). Persisted
  // so the user's "compact format" choice survives across exports.
  lastPdfDensityPreset: 'standard',
  // Inline LaTeX deletion mode. "protect" prevents accidental whole-formula
  // deletion by selecting the formula on the first Backspace/Delete and only
  // deleting it on the second press. "fast" keeps the previous one-key delete.
  inlineMathDeleteMode: 'protect',
  // Desktop rich editor: no floating toolbar on a selection for new installs
  // (user decision 2026-11-19); formatting, review and conversion are in the
  // right-click menu. Installs from before keep the toolbar
  // (`selectionToolbarFor`).
  selectionToolbar: false,
  // Selection toolbar size (user report 2026-11-27: the far buttons were a
  // long reach). medium: 28 px buttons (Notion / Feishu); large: Crepe's 44.
  selectionToolbarSize: 'medium',
  // Desktop: Settings open in their own window (Obsidian 1.13, user feedback
  // 2026-11-28: change themes / fonts / CSS with the documents in view);
  // off = the Settings tab. Phones always use the tab.
  settingsInNewWindow: true,
  // Keep ordinary source newlines visible in rich mode without changing their
  // Markdown meaning or serializing them as explicit hard breaks.
  preserveSoftBreaks: true,
  // Reopen saved files and unsaved scratch tabs from the previous session.
  // Disabling this affects startup only; files explicitly passed by the OS or
  // command line still open normally.
  restoreSession: true,
  // Auto-save (#136): seconds of editing inactivity before a dirty, already
  // saved-to-disk document is written in place (also flushed when the window
  // loses focus). 0 = off. Untitled tabs, external-change conflicts and
  // unmappable rich edits are never auto-saved — see hooks/useAutoSave.js.
  autoSaveDelay: 3,
  // Automatic sync (无感同步) of every folder bound to a cloud connection:
  // after saves, at start-up, on window focus, and every `syncAutoMinutes`
  // as a fallback — see hooks/useAutoSync.js. While on, auto-save is at
  // least SYNC_AUTO_SAVE_DELAY seconds (App.jsx).
  syncAuto: false,
  syncAutoMinutes: DEFAULT_SYNC_AUTO_MINUTES,
  // Local version history (main/history): days a version is kept. Pinned
  // versions never expire.
  historyRetentionDays: DEFAULT_HISTORY_RETENTION_DAYS,
  // Outline default expansion (#122): how many heading tiers the outline shows
  // for a document seen for the first time this session. 0 = everything.
  outlineDefaultLevel: DEFAULT_OUTLINE_LEVEL,
  // Desktop: closing the window hides it to the system tray instead of quitting,
  // so the app keeps running in the background (tray icon / Alt+M restore it).
  // Default off — "close quits" stays the long-standing behavior; the tray is
  // opt-in from Settings › General.
  closeToTray: false,
  updateMode: 'manual',
  // Show dotfiles/dotdirs (.claude, .cursor, .github, etc.) in the file tree.
  // Default off. .git/node_modules/out/dist are always hidden (IGNORED_DIRS).
  showHiddenFiles: false,
  // Legacy single CSS snippet. Retained so users can safely move between
  // versions; new UI writes userCssSnippets instead.
  userCss: '',
  userCssSnippets: DEFAULT_USER_CSS_SNIPPETS,
  // Mobile-only reading lock. Desktop intentionally never consumes this value.
  mobileReadOnly: false,
  // Desktop reading mode (#163): every document is shown read-only (select,
  // copy, find, outline, export still work). Kept apart from mobileReadOnly so
  // the two platforms never inherit each other's lock.
  readingMode: false,
  // Focus mode (F8): dim every block except the one holding the caret.
  // Typewriter mode (F9): keep the caret line vertically centred in the view.
  // Both are view-only, off by default, toggled from the palette/shortcut.
  focusMode: false,
  typewriterMode: false,
  // Wide tables scroll by default. Readers who prefer a print-like layout can
  // opt into wrapping every column into the current writing width instead.
  tableAutoWrap: false,
  // 页面属性（0.18.1）：页眉 / 页脚三段内容与页码，编辑器和导出 PDF 共用一套。
  // 槽位文本支持字段 {title} {date} {page} {total}，导出时替换成真实内容。
  pageHeaderOn: false,
  pageHeaderLeft: '',
  pageHeaderCenter: '{title}',
  pageHeaderRight: '{date}',
  pageFooterOn: true,
  pageFooterLeft: '',
  pageFooterCenter: '',
  pageFooterRight: '{page} / {total}',
  pageNumberPlace: 'footer',
  pageNumberAlign: 'right',
  pageNumberFormat: 'n-of-total'
}

function normalizePageMargin(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return DEFAULT_PAGE_MARGIN
  return Math.min(PAGE_MARGIN_MAX, Math.max(PAGE_MARGIN_MIN, Math.round(n)))
}

function normalizePageBackground(value) {
  return PAGE_BACKGROUND_PRESETS.some((preset) => preset.id === value) ? value : DEFAULT_PAGE_BACKGROUND
}

export function normalizePageBackgroundCustom(value) {
  const input = String(value || '').trim()
  return /^#[0-9a-fA-F]{6}$/.test(input) ? input.toLowerCase() : DEFAULT_PAGE_BACKGROUND_CUSTOM
}

export function normalizePageSize(value) {
  return PAGE_SIZES.some((size) => size.id === value) ? value : DEFAULT_PAGE_SIZE
}

// 页眉 / 页脚槽位文本：字符串、去换行、限长。
const slotText = (value, fallback = '') => (typeof value === 'string'
  ? value.replace(/[\r\n]+/g, ' ').slice(0, 120)
  : fallback)

const hexToRgba = (hex, alpha) => {
  const n = normalizePageBackgroundCustom(hex).slice(1)
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// The CSS colour `applyPageBackground` paints for a given setting. Exported so
// the PDF export can reproduce the same paper tint on the printed page.
export function resolvePageTint(id, custom) {
  const preset = PAGE_BACKGROUND_PRESETS.find((p) => p.id === normalizePageBackground(id))
  if (preset?.id === 'custom') return hexToRgba(custom, CUSTOM_PAGE_TINT_ALPHA)
  return preset?.overlay || 'transparent'
}

// Flatten a tint (rgba or #rrggbb) onto white — what the tint looks like on
// paper, i.e. the solid colour a PDF has to paint.
export function flattenPageTint(color) {
  const input = String(color || '').trim()
  if (!input || input === 'transparent') return ''
  const rgba = input.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i)
  if (rgba) {
    const alpha = rgba[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(rgba[4])))
    const channel = (value) => Math.round(Number(value) * alpha + 255 * (1 - alpha))
    const hex = (value) => channel(value).toString(16).padStart(2, '0')
    return `#${hex(rgba[1])}${hex(rgba[2])}${hex(rgba[3])}`
  }
  return normalizePageBackgroundCustom(input)
}

function normalizeWidth(w) {
  if (w === 'full') return 'full'
  const n = Number(w)
  if (!Number.isFinite(n)) return DEFAULT_PAGE_WIDTH
  return Math.min(PAGE_WIDTH_MAX, Math.max(PAGE_WIDTH_MIN, Math.round(n)))
}

function normalizeThemeId(value, fallback) {
  return typeof value === 'string' && ['light', 'dark', 'morandi', 'morandi-rose', 'morandi-blue', 'morandi-dark'].includes(value)
    ? value
    : fallback
}

function normalizeFontSize(s) {
  const n = Number(s)
  if (!Number.isFinite(n)) return DEFAULT_FONT_SIZE
  return Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, Math.round(n)))
}

function normalizeSourceFontOffset(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return DEFAULT_SOURCE_FONT_OFFSET
  return Math.min(SOURCE_FONT_OFFSET_MAX, Math.max(SOURCE_FONT_OFFSET_MIN, Math.round(n)))
}

function normalizeInRange(v, min, max, def) {
  const n = Number(v)
  if (!Number.isFinite(n)) return def
  return Math.min(max, Math.max(min, round1(n)))
}

// A stored choice wins. Without one, an install that already ran (saved
// settings, a session, onboarding) had the toolbar on by default and keeps
// it; a new install starts without it. The answer is stored at once, so the
// new install's own session does not make it "an install that already ran"
// on the next launch.
const EXISTING_INSTALL_KEYS = ['minimd.session.v1', 'horsemd.onboarded.v1']
export const SELECTION_TOOLBAR_SIZES = ['small', 'medium', 'large']

function selectionToolbarFor(raw) {
  if (typeof raw.selectionToolbar === 'boolean') return raw.selectionToolbar
  let value = false
  try {
    value = localStorage.getItem(SETTINGS_KEY) != null || EXISTING_INSTALL_KEYS.some((key) => localStorage.getItem(key) != null)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...raw, selectionToolbar: value }))
  } catch {}
  return value
}

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    return {
      themeMode: raw.themeMode === 'system' ? 'system' : 'manual',
      systemLightTheme: normalizeThemeId(raw.systemLightTheme, 'light'),
      systemDarkTheme: normalizeThemeId(raw.systemDarkTheme, 'dark'),
      pageWidth: normalizeWidth(raw.pageWidth ?? DEFAULT_PAGE_WIDTH),
      pageSize: normalizePageSize(raw.pageSize ?? DEFAULT_PAGE_SIZE),
      pageMargin: normalizePageMargin(raw.pageMargin ?? DEFAULT_PAGE_MARGIN),
      pageBackground: normalizePageBackground(raw.pageBackground ?? DEFAULT_PAGE_BACKGROUND),
      pageBackgroundCustom: normalizePageBackgroundCustom(raw.pageBackgroundCustom ?? DEFAULT_PAGE_BACKGROUND_CUSTOM),
      fontSize: normalizeFontSize(raw.fontSize ?? DEFAULT_FONT_SIZE),
      // Blockquote background tint: 'auto' (theme accent) or '#rrggbb'.
      quoteBg: typeof raw.quoteBg === 'string' && raw.quoteBg.trim() ? raw.quoteBg.trim() : 'auto',
      sourceFontOffset: normalizeSourceFontOffset(raw.sourceFontOffset),
      lineHeight: normalizeInRange(raw.lineHeight, LINE_HEIGHT_MIN, LINE_HEIGHT_MAX, DEFAULT_LINE_HEIGHT),
      paragraphSpacing: normalizeInRange(
        raw.paragraphSpacing,
        PARA_SPACING_MIN,
        PARA_SPACING_MAX,
        DEFAULT_PARA_SPACING
      ),
      headingSpacing: normalizeInRange(
        raw.headingSpacing,
        HEADING_SPACING_MIN,
        HEADING_SPACING_MAX,
        DEFAULT_HEADING_SPACING
      ),
      imageUploadCommand:
        typeof raw.imageUploadCommand === 'string' ? raw.imageUploadCommand : '',
      imageSaveMode: IMAGE_SAVE_MODES.includes(raw.imageSaveMode) ? raw.imageSaveMode : 'assets',
      imageSaveFolder: typeof raw.imageSaveFolder === 'string' ? raw.imageSaveFolder : '',
      spellcheck: raw.spellcheck === true,
      markdownSubscript: raw.markdownSubscript === true,
      markdownSuperscript: raw.markdownSuperscript === true,
      markdownLatexDelimiters: raw.markdownLatexDelimiters !== false,
      inlineMathDeleteMode: raw.inlineMathDeleteMode === 'fast' ? 'fast' : 'protect',
      selectionToolbar: selectionToolbarFor(raw),
      selectionToolbarSize: SELECTION_TOOLBAR_SIZES.includes(raw.selectionToolbarSize) ? raw.selectionToolbarSize : 'medium',
      settingsInNewWindow: raw.settingsInNewWindow !== false,
      preserveSoftBreaks: raw.preserveSoftBreaks !== false,
      restoreSession: raw.restoreSession !== false,
      autoSaveDelay: AUTO_SAVE_DELAYS.includes(raw.autoSaveDelay) ? raw.autoSaveDelay : 3,
      syncAuto: raw.syncAuto === true,
      // 0 was "off" before syncAuto existed → the default interval.
      syncAutoMinutes: SYNC_AUTO_MINUTES.includes(raw.syncAutoMinutes) ? raw.syncAutoMinutes : DEFAULT_SYNC_AUTO_MINUTES,
      historyRetentionDays: HISTORY_RETENTION_DAYS.includes(raw.historyRetentionDays)
        ? raw.historyRetentionDays
        : DEFAULT_HISTORY_RETENTION_DAYS,
      outlineDefaultLevel: OUTLINE_DEFAULT_LEVELS.includes(raw.outlineDefaultLevel)
        ? raw.outlineDefaultLevel
        : DEFAULT_OUTLINE_LEVEL,
      closeToTray: raw.closeToTray === true,
      updateMode: 'manual',
      showHiddenFiles: raw.showHiddenFiles === true,
      fontWrite: typeof raw.fontWrite === 'string' ? raw.fontWrite : '',
      fontWriteLatin: typeof raw.fontWriteLatin === 'string'
        ? raw.fontWriteLatin
        : typeof raw.fontWrite === 'string' ? raw.fontWrite : '',
      fontMono: typeof raw.fontMono === 'string' ? raw.fontMono : '',
      userCss: typeof raw.userCss === 'string' ? raw.userCss : '',
      userCssSnippets: normalizeUserCssSnippets(raw.userCssSnippets, raw.userCss),
      mobileReadOnly: raw.mobileReadOnly === true,
      readingMode: raw.readingMode === true,
      focusMode: raw.focusMode === true,
      typewriterMode: raw.typewriterMode === true,
      tableAutoWrap: raw.tableAutoWrap === true,
      // 页面属性：页眉 / 页脚 / 页码。字段文本截断到 120 字，枚举值做白名单校验。
      pageHeaderOn: raw.pageHeaderOn === true,
      pageHeaderLeft: slotText(raw.pageHeaderLeft, DEFAULT_SETTINGS.pageHeaderLeft),
      pageHeaderCenter: slotText(raw.pageHeaderCenter, DEFAULT_SETTINGS.pageHeaderCenter),
      pageHeaderRight: slotText(raw.pageHeaderRight, DEFAULT_SETTINGS.pageHeaderRight),
      pageFooterOn: raw.pageFooterOn !== false,
      pageFooterLeft: slotText(raw.pageFooterLeft, DEFAULT_SETTINGS.pageFooterLeft),
      pageFooterCenter: slotText(raw.pageFooterCenter, DEFAULT_SETTINGS.pageFooterCenter),
      pageFooterRight: slotText(raw.pageFooterRight, DEFAULT_SETTINGS.pageFooterRight),
      pageNumberPlace: ['header', 'footer'].includes(raw.pageNumberPlace) ? raw.pageNumberPlace : 'footer',
      pageNumberAlign: ['left', 'center', 'right'].includes(raw.pageNumberAlign) ? raw.pageNumberAlign : 'right',
      pageNumberFormat: ['n', 'n-of-total', 'page-n', 'page-n-of-total', 'dash-n'].includes(raw.pageNumberFormat)
        ? raw.pageNumberFormat
        : 'n-of-total',
      lastPdfDensityPreset: ['comfort', 'standard', 'compact'].includes(raw.lastPdfDensityPreset)
        ? raw.lastPdfDensityPreset
        : 'standard'
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

// Written to disk soon after a change (main flushes the storage): Chromium
// alone may keep it in memory for minutes, and a crash or forced quit lost it.
let flushTimer = null
export function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch {
    /* quota / serialization failure — skip */
    return
  }
  if (typeof window === 'undefined' || !window.api?.flushStorage) return
  clearTimeout(flushTimer)
  flushTimer = setTimeout(() => { try { window.api.flushStorage() } catch { /* ignore */ } }, 400)
}

// Apply the page width to the document. The width is a CSS variable read by the
// editor column; the full-width case needs a body class because the source
// editor centers via a calc() that can't collapse to "no max-width" through the
// variable alone.
export function applyPageWidth(width) {
  const root = document.documentElement
  if (width === 'full') {
    document.body.classList.add('hm-full-width')
  } else {
    document.body.classList.remove('hm-full-width')
    root.style.setProperty('--editor-max-width', (width || DEFAULT_PAGE_WIDTH) + 'px')
  }
}

// ---- paper tint contrast guard ---------------------------------------------
const parseColor = (value) => {
  const input = String(value || '').trim()
  const rgb = input.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i)
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(rgb[4])))
    }
  }
  if (/^#[0-9a-fA-F]{6}$/.test(input)) {
    return {
      r: parseInt(input.slice(1, 3), 16),
      g: parseInt(input.slice(3, 5), 16),
      b: parseInt(input.slice(5, 7), 16),
      a: 1
    }
  }
  return null
}
const blend = (top, bottom, alpha) => ({
  r: top.r * alpha + bottom.r * (1 - alpha),
  g: top.g * alpha + bottom.g * (1 - alpha),
  b: top.b * alpha + bottom.b * (1 - alpha)
})
const luminance = ({ r, g, b }) => {
  const channel = (value) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}
const contrastRatio = (a, b) => {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// A dark paper on a light theme (or the reverse) can leave the body text at
// 1.5:1 — unreadable. Rather than block the colour, fade the overlay toward the
// theme's own background until the text keeps 4.5:1 (WCAG AA). Returns the CSS
// colour to paint plus whether it had to be faded (the settings page says so).
export function readablePageTint(tint) {
  const parsed = parseColor(tint)
  if (!parsed || parsed.a === 0) return { color: tint || 'transparent', faded: false }
  const body = getComputedStyle(document.body)
  const background = parseColor(body.backgroundColor) || { r: 255, g: 255, b: 255, a: 1 }
  const text = parseColor(body.color) || { r: 32, g: 32, b: 32, a: 1 }
  for (let alpha = parsed.a; alpha >= 0.06; alpha -= 0.04) {
    const paper = blend(parsed, background, alpha)
    if (contrastRatio(paper, text) >= 4.5) {
      return {
        color: `rgba(${Math.round(parsed.r)}, ${Math.round(parsed.g)}, ${Math.round(parsed.b)}, ${Number(alpha.toFixed(2))})`,
        faded: alpha < parsed.a - 0.001
      }
    }
  }
  return { color: 'transparent', faded: true }
}

// Apply the writing column's side gutter (Settings › 外观 › 页边距). The rich
// editor, the source textarea and the loading skeleton all read this variable,
// so the three stay aligned.
export function applyPageMargin(margin) {
  const px = normalizePageMargin(margin)
  document.documentElement.style.setProperty('--hm-page-gutter', px + 'px')
}

// Apply the writing-area paper tint as an overlay variable: `.pane-center`
// paints it with a gradient over its own theme background, so the tint never
// has to know whether the active theme is light or dark.
export function applyPageBackground(id, custom) {
  const { color, faded } = readablePageTint(resolvePageTint(id, custom))
  document.documentElement.style.setProperty('--hm-page-tint', color)
  // Read by the settings page to show 「已自动淡化，保证正文对比度」.
  document.documentElement.dataset.paperFaded = faded ? '1' : '0'
}

// Apply the editor body font size as a CSS variable the content column reads.
// Headings, code, etc. scale relative to this via `em`, so the whole document
// grows/shrinks together; the app chrome keeps its own fixed sizes.
export function applyFontSize(size) {
  document.documentElement.style.setProperty(
    '--editor-font-size',
    normalizeFontSize(size) + 'px'
  )
}

// Blockquote background presets offered in Settings › Appearance.
export const QUOTE_BG_PRESETS = [
  { id: 'auto', color: '' },
  { id: 'cream', color: '#fdf4e6' },
  { id: 'grey', color: '#f1f3f5' },
  { id: 'blue', color: '#eaf2fb' },
  { id: 'green', color: '#ecf6ee' },
  { id: 'none', color: 'transparent' }
]

// Apply the blockquote background. 'auto' removes the variable so the stylesheet
// falls back to the theme's accent tint.
export function applyQuoteBackground(value) {
  const root = document.documentElement
  const color = String(value || '').trim()
  if (!color || color === 'auto') root.style.removeProperty('--quote-bg')
  else root.style.setProperty('--quote-bg', color)
}

// Apply the source-mode font offset (issue #78). `.source-editor` computes its
// font size as calc(--editor-font-size + --source-font-offset), so the source
// font tracks the body font but can be independently nudged.
export function applySourceFontOffset(offset) {
  document.documentElement.style.setProperty(
    '--source-font-offset',
    normalizeSourceFontOffset(offset) + 'px'
  )
}

// Body line-height (unitless) and paragraph top/bottom spacing (em), exposed as
// CSS variables the editor content reads.
export function applyLineHeight(value) {
  document.documentElement.style.setProperty(
    '--editor-line-height',
    String(normalizeInRange(value, LINE_HEIGHT_MIN, LINE_HEIGHT_MAX, DEFAULT_LINE_HEIGHT))
  )
}

export function applyParagraphSpacing(value) {
  document.documentElement.style.setProperty(
    '--editor-para-spacing',
    normalizeInRange(value, PARA_SPACING_MIN, PARA_SPACING_MAX, DEFAULT_PARA_SPACING) + 'em'
  )
}

export function applyHeadingSpacing(value) {
  document.documentElement.style.setProperty(
    '--editor-heading-spacing',
    normalizeInRange(
      value,
      HEADING_SPACING_MIN,
      HEADING_SPACING_MAX,
      DEFAULT_HEADING_SPACING
    ) + 'em'
  )
}

// Keep the alternate wide-table layout scoped to a body class. This preserves
// the normal per-table scrolling and column-resize behavior until a user opts
// into fitting every column into the writing area.
export function applyTableAutoWrap(enabled) {
  document.body.classList.toggle('hm-table-auto-wrap', enabled === true)
}

// Milkdown preserves an ordinary Markdown newline as an inline hardbreak node
// whose DOM contains a space. This class changes only that node's visual
// presentation; parsing, serialization, source offsets, and explicit <br>
// hardbreaks remain untouched.
export function applySoftBreakDisplay(enabled) {
  document.body.classList.toggle('hm-preserve-soft-breaks', enabled !== false)
}
