import { PDF_DENSITY_PRESETS, PDF_MARGIN_PRESETS, PDF_PAGE_NUMBER_ALIGNS, PDF_PAGE_NUMBER_FORMATS, PDF_PAGE_NUMBER_PLACES, PDF_PAGE_SIZES, PDF_PAGINATION, pageNumberText } from '../../../../shared/pdf-options.js'
import ExportSwitch from '../export/ExportSwitch.jsx'

const slotKey = (options, side) => `${side}${options.pageNumberAlign.charAt(0).toUpperCase()}${options.pageNumberAlign.slice(1)}`
// 「插入页码」：把选中的格式写进「位置 + 对齐」指向的那一格，并自动打开页眉/页脚。
const insertPageNumber = (options, set) => {
  const side = options.pageNumberPlace === 'header' ? 'header' : 'footer'
  set(slotKey(options, side), pageNumberText(options.pageNumberFormat))
  set(`${side}Enabled`, true)
}
const clearPageNumber = (options, set) => {
  const side = options.pageNumberPlace === 'header' ? 'header' : 'footer'
  set(slotKey(options, side), '')
}

export default function PdfSettings({ options, setOptions, rangeError, t, pageEstimate, onUseEditorPage }) {
  const set = (key, value) => setOptions((previous) => ({ ...previous, [key]: value }))
  // Phones (capabilities.pdfOptions): no header / footer text, no bookmarks;
  // page numbers are one switch. Desktop has no pdfOptions → all shown.
  const pdfCaps = window.api.capabilities?.pdfOptions
  const headerFooterText = pdfCaps?.headerFooterText !== false
  const outline = pdfCaps?.outline !== false
  const pageNumbers = options.footerEnabled && options.includePageNumbers
  const setPageNumbers = (value) => setOptions((previous) => (value
    ? { ...previous, footerEnabled: true, includePageNumbers: true }
    : { ...previous, footerEnabled: false }))
  const commitFontSize = (value) => {
    const parsed = Number(value)
    set('fontSizePt', Number.isFinite(parsed) && value !== ''
      ? Math.min(24, Math.max(8, parsed))
      : 11)
  }
  const setMargin = (key, value) => setOptions((previous) => ({
    ...previous,
    margins: { ...previous.margins, [key]: value }
  }))

  return (
    <aside className="hm-pdf-settings">
      <section>
        <h3>{t('pdf.section.page')}</h3>
        {onUseEditorPage && (
          <button type="button" className="hm-pdf-use-editor" onClick={onUseEditorPage}>
            {t('pdf.useEditorPage')}
          </button>
        )}
        <div className="hm-pdf-field">
          <span>{t('pdf.density')}</span>
          <div className="hm-pdf-segmented hm-pdf-density">
            {PDF_DENSITY_PRESETS.map((value) => (
              <button key={value} type="button" className={options.densityPreset === value ? 'active' : ''} onClick={() => set('densityPreset', value)}>{t(`pdf.density.${value}`)}</button>
            ))}
          </div>
          <small className="hm-pdf-field-help">
            {pageEstimate === 'estimating'
              ? t('pdf.estimatingPages')
              : (Number.isFinite(pageEstimate) ? t('pdf.estimatedPages', { n: pageEstimate }) : t('pdf.densityHelp'))}
          </small>
        </div>
        <label className="hm-pdf-field">
          <span>{t('pdf.pageSize')}</span>
          <select value={options.pageSize} onChange={(event) => set('pageSize', event.target.value)}>
            {PDF_PAGE_SIZES.map((value) => <option key={value} value={value}>{t(`pdf.size.${value}`)}</option>)}
          </select>
        </label>
        {options.pageSize === 'Custom' && (
          <div className="hm-pdf-dimension-grid">
            <label><span>{t('pdf.width')}</span><input type="number" min="50" max="1000" value={options.customWidth} onChange={(event) => set('customWidth', event.target.value)} /><small>mm</small></label>
            <label><span>{t('pdf.height')}</span><input type="number" min="50" max="1000" value={options.customHeight} onChange={(event) => set('customHeight', event.target.value)} /><small>mm</small></label>
          </div>
        )}
        <div className="hm-pdf-field">
          <span>{t('pdf.orientation')}</span>
          <div className="hm-pdf-segmented">
            {['portrait', 'landscape'].map((value) => (
              <button key={value} type="button" className={options.orientation === value ? 'active' : ''} onClick={() => set('orientation', value)}>{t(`pdf.${value}`)}</button>
            ))}
          </div>
        </div>
        <label className="hm-pdf-field">
          <span>{t('pdf.margins')}</span>
          <select value={options.marginPreset} onChange={(event) => set('marginPreset', event.target.value)}>
            {PDF_MARGIN_PRESETS.map((value) => <option key={value} value={value}>{t(`pdf.margin.${value}`)}</option>)}
          </select>
          {/* 打印机物理不可打印区：边距太小会被裁掉，提前说一句。 */}
          {Math.min(options.margins.top, options.margins.right, options.margins.bottom, options.margins.left) < 10 && (
            <small className="hm-pdf-field-warn">{t('pdf.marginSafeHint', { n: 10 })}</small>
          )}
        </label>
        {options.marginPreset === 'custom' && (
          <div className="hm-pdf-margin-grid">
            {['top', 'right', 'bottom', 'left'].map((key) => (
              <label key={key}><span>{t(`pdf.margin.${key}`)}</span><input type="number" min="0" max="100" value={options.margins[key]} onChange={(event) => setMargin(key, event.target.value)} /><small>mm</small></label>
            ))}
          </div>
        )}
        <label className="hm-pdf-field">
          <span>{t('pdf.fontSize')}</span>
          <div className="hm-pdf-unit-field">
            <input
              type="number"
              min="8"
              max="24"
              step="0.5"
              value={options.fontSizePt}
              data-pdf-font-size
              onChange={(event) => set('fontSizePt', event.target.value)}
              onBlur={(event) => commitFontSize(event.target.value)}
            />
            <small>pt</small>
          </div>
          <small className="hm-pdf-field-help">{t('pdf.fontSizeHelp')}</small>
        </label>
        <label className="hm-pdf-field hm-pdf-scale">
          <span>{t('pdf.scale')}</span>
          <div><input type="range" min="50" max="200" step="5" value={options.scale} onChange={(event) => set('scale', Number(event.target.value))} /><output>{options.scale}%</output></div>
        </label>
        <ExportSwitch
          checked={options.paperTint === true}
          onChange={(value) => set('paperTint', value)}
          label={t('pdf.paperTint')}
          description={t('pdf.paperTintHelp')}
          t={t}
        />
        {options.paperTint && (
          <label className="hm-pdf-field hm-pdf-paper-color">
            <span>{options.paperTintColor.toUpperCase()}</span>
            <input type="color" value={options.paperTintColor} onChange={(event) => set('paperTintColor', event.target.value)} />
          </label>
        )}
      </section>

      <section>
        <h3>{t('pdf.section.structure')}</h3>
        <label className="hm-pdf-field">
          <span>{t('pdf.pagination')}</span>
          <select value={options.pagination} onChange={(event) => set('pagination', event.target.value)}>
            {PDF_PAGINATION.map((value) => <option key={value} value={value}>{t(`pdf.pagination.${value}`)}</option>)}
          </select>
        </label>
        <ExportSwitch checked={options.includeFrontmatter} onChange={(value) => set('includeFrontmatter', value)} label={t('pdf.includeFrontmatter')} description={t('pdf.includeFrontmatterHelp')} t={t} />
        <ExportSwitch checked={options.includeToc} onChange={(value) => set('includeToc', value)} label={t('pdf.includeToc')} description={t('pdf.includeTocHelp')} t={t} />
        {options.includeToc && (
          <div className="hm-pdf-nested-settings">
            <label className="hm-pdf-field"><span>{t('pdf.tocDepth')}</span><select value={options.tocDepth} onChange={(event) => set('tocDepth', Number(event.target.value))}>{[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={level}>H1–H{level}</option>)}</select></label>
            <ExportSwitch checked={options.tocPageBreak} onChange={(value) => set('tocPageBreak', value)} label={t('pdf.tocPageBreak')} t={t} />
          </div>
        )}
        {outline && <ExportSwitch checked={options.generateOutline} onChange={(value) => set('generateOutline', value)} label={t('pdf.generateOutline')} description={t('pdf.generateOutlineHelp')} t={t} />}
      </section>

      {headerFooterText && <section>
        <h3>{t('pdf.section.headerFooter')}</h3>
        <label className="hm-pdf-field"><span>{t('pdf.documentTitle')}</span><input type="text" value={options.documentTitle} onChange={(event) => set('documentTitle', event.target.value)} /></label>

        <ExportSwitch checked={options.headerEnabled} onChange={(value) => set('headerEnabled', value)} label={t('pdf.header')} t={t} />
        {options.headerEnabled && (
          <div className="hm-pdf-nested-settings">
            <div className="hm-pdf-triple">
              {['left', 'center', 'right'].map((pos) => (
                <label key={pos}>
                  <span>{t(`pdf.pos.${pos}`)}</span>
                  <input
                    type="text"
                    value={options[`header${pos.charAt(0).toUpperCase()}${pos.slice(1)}`]}
                    placeholder={t('pdf.optional')}
                    onChange={(event) => set(`header${pos.charAt(0).toUpperCase()}${pos.slice(1)}`, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <ExportSwitch checked={options.footerEnabled} onChange={(value) => set('footerEnabled', value)} label={t('pdf.footer')} t={t} />
        {options.footerEnabled && (
          <div className="hm-pdf-nested-settings">
            <div className="hm-pdf-triple">
              {['left', 'center', 'right'].map((pos) => (
                <label key={pos}>
                  <span>{t(`pdf.pos.${pos}`)}</span>
                  <input
                    type="text"
                    value={options[`footer${pos.charAt(0).toUpperCase()}${pos.slice(1)}`]}
                    placeholder={t('pdf.optional')}
                    onChange={(event) => set(`footer${pos.charAt(0).toUpperCase()}${pos.slice(1)}`, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <small className="hm-pdf-field-help">{t('pdf.tokensHelp')}</small>

        {/* 页码快捷设置：位置 + 对齐 + 格式，一点就写进对应槽位。 */}
        <div className="hm-pdf-field hm-pdf-pagenum">
          <span>{t('pdf.pageNumbers')}</span>
          <div className="hm-pdf-pagenum-row">
            <div className="hm-pdf-segmented">
              {PDF_PAGE_NUMBER_PLACES.map((value) => (
                <button key={value} type="button" className={options.pageNumberPlace === value ? 'active' : ''} onClick={() => set('pageNumberPlace', value)}>{t(`pdf.place.${value}`)}</button>
              ))}
            </div>
            <div className="hm-pdf-segmented hm-pdf-segmented-3">
              {PDF_PAGE_NUMBER_ALIGNS.map((value) => (
                <button key={value} type="button" className={options.pageNumberAlign === value ? 'active' : ''} onClick={() => set('pageNumberAlign', value)}>{t(`pdf.pos.${value}`)}</button>
              ))}
            </div>
          </div>
          <div className="hm-pdf-pagenum-row">
            <select value={options.pageNumberFormat} onChange={(event) => set('pageNumberFormat', event.target.value)}>
              {PDF_PAGE_NUMBER_FORMATS.map((value) => <option key={value} value={value}>{t(`pdf.pagenumFormat.${value}`)}</option>)}
            </select>
            <button type="button" className="hm-pdf-insert-pagenum" onClick={() => insertPageNumber(options, set)}>{t('pdf.insertPageNumber')}</button>
            <button type="button" className="hm-pdf-clear-pagenum" onClick={() => clearPageNumber(options, set)}>{t('pdf.clearPageNumber')}</button>
          </div>
        </div>
      </section>}

      <section>
        <h3>{t('pdf.section.range')}</h3>
        {!headerFooterText && (
          <ExportSwitch checked={pageNumbers} onChange={setPageNumbers} label={t('pdf.pageNumbers')} description={t('pdf.pageNumbersHelp')} t={t} />
        )}
        <label className={`hm-pdf-field${rangeError ? ' invalid' : ''}`}>
          <span>{t('pdf.pageRanges')}</span>
          <input type="text" value={options.pageRanges} placeholder={t('pdf.pageRangesPlaceholder')} onChange={(event) => set('pageRanges', event.target.value)} />
          {rangeError && <small role="alert">{t('pdf.pageRangesInvalid')}</small>}
        </label>
      </section>
    </aside>
  )
}
