// Brand strings, in one place. The product is 墨笺 (Mojian): a local Markdown
// notebook. The internal executable/app name stays LocalNotePro so an update
// keeps the user's settings, recents and window state (Electron keys userData
// off the app name).
export const BRAND = {
  zh: '墨笺',
  en: 'Mojian'
}
export const BRAND_NAME = BRAND.zh
export const BRAND_TAGLINE_ZH = '墨落成笺 —— 笔记就是硬盘上的 Markdown 文件，一个都不上传。'
export const BRAND_TAGLINE_EN = 'Ink on paper — every note is a plain Markdown file on your own disk.'

export const brandName = (lang) => (lang === 'en' ? BRAND.en : BRAND.zh)
export const brandTagline = (lang) => (lang === 'en' ? BRAND_TAGLINE_EN : BRAND_TAGLINE_ZH)
