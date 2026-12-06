import { useEffect, useMemo, useState } from 'react'
import { createPdfOptions, normalizePdfOptions } from '../../../../shared/pdf-options.js'
import { usePdfPreview } from '../../hooks/usePdfPreview.js'
import {
  loadSettings, saveSettings, resolvePageTint, flattenPageTint, PAGE_MARGIN_PRESETS, pageSizeOf
} from '../../settings.js'
import { Icon } from '../icons.jsx'
import PdfPreview from './PdfPreview.jsx'
import PdfSettings from './PdfSettings.jsx'
import ExportPhoneTabs, { isExportPhone } from '../export/ExportPhoneTabs.jsx'
import './pdf-export.css'

// Carry the editor's page setup into the export's defaults: the screen gutter
// (px) is what the writer tuned, so the printed margin should match it rather
// than reset to a preset they never chose. 1px = 25.4/96 mm.
const PX_TO_MM = 25.4 / 96
// The editor and the PDF panel name their presets differently; map across so
// "宽" on screen exports as a wide printed margin, not a silent reset.
const PDF_MARGIN_FOR_EDITOR_PRESET = { tight: 'narrow', normal: 'normal', loose: 'wide' }
function seedFromSettings() {
  const settings = loadSettings()
  const margin = settings.pageMargin
  const preset = PAGE_MARGIN_PRESETS.find((p) => Math.abs(p.margin - margin) <= 2)
  const seed = {
    densityPreset: settings.lastPdfDensityPreset || 'standard',
    // 页眉 / 页脚 / 页码：以「页面属性」里设的为准（文件 › 页面属性…）。
    headerEnabled: settings.pageHeaderOn === true,
    headerLeft: settings.pageHeaderLeft || '',
    headerCenter: settings.pageHeaderCenter || '',
    headerRight: settings.pageHeaderRight || '',
    footerEnabled: settings.pageFooterOn !== false,
    footerLeft: settings.pageFooterLeft || '',
    footerCenter: settings.pageFooterCenter || '',
    footerRight: settings.pageFooterRight || '',
    pageNumberPlace: settings.pageNumberPlace || 'footer',
    pageNumberAlign: settings.pageNumberAlign || 'right',
    pageNumberFormat: settings.pageNumberFormat || 'n-of-total'
  }
  if (preset) {
    seed.marginPreset = PDF_MARGIN_FOR_EDITOR_PRESET[preset.id] || 'normal'
  } else {
    const mm = Math.round(margin * PX_TO_MM)
    seed.marginPreset = 'custom'
    seed.margins = { top: 20, right: mm, bottom: 20, left: mm }
  }
  const tint = flattenPageTint(resolvePageTint(settings.pageBackground, settings.pageBackgroundCustom))
  if (tint) {
    seed.paperTint = true
    seed.paperTintColor = tint
  }
  // 纸张尺寸：A4 / Letter 直接对上导出里的同名选项，A5 / B5 走自定义毫米。
  const size = pageSizeOf(settings.pageSize)
  if (size.id !== 'auto' && size.mm) {
    if (size.id === 'A4' || size.id === 'Letter') {
      seed.pageSize = size.id
    } else {
      seed.pageSize = 'Custom'
      seed.customWidth = size.mm[0]
      seed.customHeight = size.mm[1]
    }
  }
  return seed
}

export default function PdfExportStudio({ request, saving, saveError, onCancel, onSave, t }) {
  const [options, setOptions] = useState(() => ({
    ...createPdfOptions(request.source?.title || '', t('pdf.tocTitle')),
    ...seedFromSettings()
  }))
  // Phones (capabilities.pdfOptions) draw no header / footer text and no
  // bookmarks: the request says so too. Desktop has no pdfOptions.
  const pdfCaps = window.api.capabilities?.pdfOptions
  const normalized = useMemo(() => {
    try {
      let next = normalizePdfOptions(options)
      if (pdfCaps?.headerFooterText === false) next = { ...next, headerEnabled: false, footerText: '' }
      if (pdfCaps?.outline === false) next = { ...next, generateOutline: false }
      return { options: next, error: null }
    } catch {
      return { options: null, error: 'invalid-page-range' }
    }
  }, [options, pdfCaps])
  const phone = isExportPhone()
  const [phoneView, setPhoneView] = useState('preview')
  const preview = usePdfPreview({ request: normalized.options ? request : null, options: normalized.options })
  const [pageCount, setPageCount] = useState(null)
  // 'estimating' while a new preview is generating, else the last known total.
  const pageEstimate = preview.status === 'previewing' ? 'estimating' : pageCount

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel, saving])

  // Persist only the density preset (not the whole options bag — header/footer
  // text, page ranges, document title are per-export and must NOT leak across
  // documents).
  useEffect(() => {
    const current = loadSettings()
    if (current.lastPdfDensityPreset === options.densityPreset) return
    saveSettings({ ...current, lastPdfDensityPreset: options.densityPreset })
  }, [options.densityPreset])

  const canSave = preview.status === 'ready' && !!preview.token && !normalized.error && !saving

  return (
    <div className={`hm-pdf-studio${phone ? ` hm-export-phone hm-export-phone-${phoneView}` : ''}`} role="dialog" aria-modal="true" aria-labelledby="hm-pdf-studio-title" aria-busy={saving || preview.status === 'previewing'} data-source-headings={request.source?.headings?.length || 0}>
      <header className="hm-pdf-studio-header">
        <div>
          <Icon name="file" size={18} />
          <h2 id="hm-pdf-studio-title">{t('pdf.title')}</h2>
        </div>
        <button type="button" className="hm-pdf-close" title={t(phone ? 'common.cancel' : 'edit.cancel')} disabled={saving} onClick={onCancel}><Icon name="close" size={18} /></button>
      </header>
      {phone && <ExportPhoneTabs value={phoneView} onChange={setPhoneView} t={t} />}
      <div className="hm-pdf-studio-body">
        <PdfSettings options={options} setOptions={setOptions} rangeError={normalized.error} t={t} pageEstimate={pageEstimate}
          onUseEditorPage={() => setOptions((previous) => ({ ...previous, ...seedFromSettings() }))} />
        <PdfPreview {...preview} t={t} onPageCount={setPageCount} fitWidth={phone} />
      </div>
      <footer className="hm-pdf-studio-footer">
        <div className="hm-pdf-export-message" role={saveError ? 'alert' : 'status'}>
          {saveError ? t('pdf.error', { msg: saveError }) : t(phone ? 'pdf.phoneShareHint' : 'pdf.previewHint')}
        </div>
        <button type="button" disabled={saving} onClick={onCancel}>{t(phone ? 'common.cancel' : 'edit.cancel')}</button>
        <button type="button" className="primary" disabled={!canSave} onClick={() => onSave(preview.token)}>
          {saving ? t('pdf.saving') : t(phone ? 'pdf.exportShare' : 'pdf.export')}
        </button>
      </footer>
    </div>
  )
}
