import { useCallback, useEffect, useRef, useState } from 'react'
import AdjustGroup from '../ui/AdjustGroup.jsx'
import FontPicker from './FontPicker.jsx'
import {
  PAGE_WIDTH_PRESETS, PAGE_WIDTH_MIN, PAGE_WIDTH_MAX,
  PAGE_MARGIN_PRESETS, PAGE_MARGIN_MIN, PAGE_MARGIN_MAX,
  PAGE_BACKGROUND_PRESETS, PAGE_SIZES,
  FONT_SIZE_PRESETS, FONT_SIZE_MIN, FONT_SIZE_MAX,
  LINE_HEIGHT_PRESETS, LINE_HEIGHT_MIN, LINE_HEIGHT_MAX,
  PARA_SPACING_PRESETS, PARA_SPACING_MIN, PARA_SPACING_MAX,
  HEADING_SPACING_PRESETS, HEADING_SPACING_MIN, HEADING_SPACING_MAX
} from '../../settings.js'
// The settings window also sends a slider's live value to the documents.
import {
  liveApplyFontSize, liveApplyHeadingSpacing, liveApplyLineHeight, liveApplyParagraphSpacing, liveApplyPageWidth,
  liveApplyPageMargin, liveApplyPageBackground
} from '../../lib/settings-window-channel.js'

const round1 = (n) => Math.round(n * 10) / 10
const round10 = (n) => Math.round(n / 10) * 10
const previewPageWidth = (pageWidth) => {
  if (pageWidth === 'full') return '100%'
  const normalized = Math.min(1, Math.max(0, (Number(pageWidth) - PAGE_WIDTH_MIN) / (PAGE_WIDTH_MAX - PAGE_WIDTH_MIN)))
  return `${Math.round(440 + normalized * 240)}px`
}

export default function TypographyControls({ settings, onUpdateSettings, onHoverFont, t }) {
  const { fontSize, lineHeight, paragraphSpacing, headingSpacing, pageWidth, pageSize, pageMargin, pageBackground, pageBackgroundCustom } = settings
  const fontIdx = FONT_SIZE_PRESETS.findIndex((p) => p.size === fontSize)
  const lhIdx = LINE_HEIGHT_PRESETS.findIndex((p) => p.value === lineHeight)
  const psIdx = PARA_SPACING_PRESETS.findIndex((p) => p.value === paragraphSpacing)
  const hsIdx = HEADING_SPACING_PRESETS.findIndex((p) => p.value === headingSpacing)
  const isFull = pageWidth === 'full'
  const widthIdx = PAGE_WIDTH_PRESETS.findIndex((p) =>
    p.width === 'full' ? isFull : !isFull && pageWidth === p.width
  )
  const marginIdx = PAGE_MARGIN_PRESETS.findIndex((p) => p.margin === pageMargin)
  const bgIdx = PAGE_BACKGROUND_PRESETS.findIndex((p) => p.id === pageBackground)
  const sizeIdx = PAGE_SIZES.findIndex((s) => s.id === pageSize)
  const paperPinned = pageSize !== 'auto'
  // 纸色被自动淡化过（对比度不足），提示一句，免得用户以为取色没生效。
  const [paperFaded, setPaperFaded] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => {
      setPaperFaded(document.documentElement.dataset.paperFaded === '1')
    }, 120)
    return () => window.clearTimeout(id)
  }, [pageBackground, pageBackgroundCustom])
  const canPickFonts = window.api?.capabilities?.localFonts !== false
  const canSetPageWidth = window.api?.capabilities?.pageWidth !== false
  const fontsLoadedRef = useRef(false)
  const previewRef = useRef(null)
  const [fontFamilies, setFontFamilies] = useState(null)
  const applyPageWidthPreview = useCallback((width) => {
    liveApplyPageWidth(width)
    previewRef.current?.style.setProperty('--settings-preview-page-width', previewPageWidth(width))
  }, [])
  const ensureFonts = useCallback(async () => {
    if (fontsLoadedRef.current || typeof window.queryLocalFonts !== 'function') return
    fontsLoadedRef.current = true
    try {
      if (window.api.allowLocalFonts && !await window.api.allowLocalFonts()) {
        throw new Error('Local font access was not authorized')
      }
      const all = await window.queryLocalFonts()
      setFontFamilies([...new Set(all.map((f) => f.family))].sort((a, b) => a.localeCompare(b)))
    } catch {
      fontsLoadedRef.current = false
    }
  }, [])

  return (
    <div className="settings-typo">
      <div className="settings-typo-controls">
        {canPickFonts && <>
        <div className="settings-typo-row settings-typo-fonts">
          <FontPicker
            label={t('settings.fontWrite')}
            value={settings.fontWrite || ''}
            placeholder={t('settings.fontWritePlaceholder')}
            fonts={fontFamilies}
            onLoadFonts={ensureFonts}
            onChange={(fontWrite) => onUpdateSettings({ fontWrite })}
            onHover={(f) => onHoverFont((h) => ({ ...h, write: f }))}
            footer={
              <button type="button" className="settings-font-footer-link" onClick={() => window.api.openExternal('https://www.foundertype.com/')}>
                {t('settings.browseMoreFonts')} →
              </button>
            }
            t={t}
          />
          <FontPicker
            label={t('settings.fontWriteLatin')}
            value={settings.fontWriteLatin || ''}
            placeholder={t('settings.fontWritePlaceholder')}
            fonts={fontFamilies}
            onLoadFonts={ensureFonts}
            onChange={(fontWriteLatin) => onUpdateSettings({ fontWriteLatin })}
            onHover={(f) => onHoverFont((h) => ({ ...h, latin: f }))}
            t={t}
          />
          <FontPicker
            label={t('settings.fontMono')}
            value={settings.fontMono || ''}
            placeholder={t('settings.fontMonoPlaceholder')}
            fonts={fontFamilies}
            onLoadFonts={ensureFonts}
            onChange={(fontMono) => onUpdateSettings({ fontMono })}
            onHover={(f) => onHoverFont((h) => ({ ...h, mono: f }))}
            footer={
              <button type="button" className="settings-font-footer-link" onClick={() => window.api.openExternal('https://www.nerdfonts.com/font-downloads')}>
                {t('settings.browseMoreCodeFonts')} →
              </button>
            }
            t={t}
          />
        </div>
        <p className="settings-font-hint">{t('settings.fontHint')}</p>
        </>}
        <div className="settings-typo-row">
          <AdjustGroup
            title={t('settings.fontSize')} valueLabel={fontSize + ' px'}
            presets={FONT_SIZE_PRESETS.map((p) => ({ ...p, label: t('settings.font.' + p.id) }))}
            activeIndex={fontIdx} onPick={(p) => onUpdateSettings({ fontSize: p.size })}
            value={fontSize} min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} round={Math.round}
            onSet={(s) => onUpdateSettings({ fontSize: s })} liveApply={liveApplyFontSize}
          />
          <AdjustGroup
            title={t('settings.lineHeight')} valueLabel={round1(lineHeight).toFixed(1)}
            presets={LINE_HEIGHT_PRESETS.map((p) => ({ ...p, label: t('settings.lineHeightPreset.' + p.id) }))}
            activeIndex={lhIdx} onPick={(p) => onUpdateSettings({ lineHeight: p.value })}
            value={lineHeight} min={LINE_HEIGHT_MIN} max={LINE_HEIGHT_MAX} round={round1}
            onSet={(v) => onUpdateSettings({ lineHeight: v })} liveApply={liveApplyLineHeight}
          />
        </div>
        <div className="settings-typo-row">
          <AdjustGroup
            title={t('settings.paragraphSpacing')} valueLabel={round1(paragraphSpacing).toFixed(1) + ' em'}
            presets={PARA_SPACING_PRESETS.map((p) => ({ ...p, label: t('settings.paraSpacingPreset.' + p.id) }))}
            activeIndex={psIdx} onPick={(p) => onUpdateSettings({ paragraphSpacing: p.value })}
            value={paragraphSpacing} min={PARA_SPACING_MIN} max={PARA_SPACING_MAX} round={round1}
            onSet={(v) => onUpdateSettings({ paragraphSpacing: v })} liveApply={liveApplyParagraphSpacing}
          />
          {canSetPageWidth && <AdjustGroup
            title={t('settings.pageWidth')} valueLabel={paperPinned ? t('settings.pageSizeFollows') : (isFull ? t('settings.width.full') : pageWidth + ' px')}
            presets={PAGE_WIDTH_PRESETS.map((p) => ({ ...p, label: t('settings.width.' + p.id) }))}
            activeIndex={paperPinned ? -1 : widthIdx} onPick={(p) => onUpdateSettings({ pageWidth: p.width })}
            value={isFull ? PAGE_WIDTH_MAX : pageWidth} min={PAGE_WIDTH_MIN} max={PAGE_WIDTH_MAX} round={round10}
            onSet={(w) => onUpdateSettings({ pageWidth: w })} liveApply={applyPageWidthPreview}
            disabled={paperPinned}
          />}
        </div>
        <div className="settings-typo-row settings-typo-row-single">
          {/* 纸张尺寸：选一个真尺寸后，编辑区宽度 = 该纸在 96dpi 下的物理宽度，
              屏幕与打印同宽；「自动」则交回编辑区宽度。 */}
          <div className="hm-adjust-group">
            <div className="hm-pop-head">
              <span className="hm-pop-title">{t('settings.pageSize')}</span>
              <span className="hm-pop-value">
                {pageSize === 'auto' ? t('settings.pageSize.auto') : t('settings.pageSize.' + pageSize)}
              </span>
            </div>
            <div className="hm-seg" style={{ '--seg-count': PAGE_SIZES.length, '--seg-index': sizeIdx }}>
              {sizeIdx >= 0 && <span className="hm-seg-pill" aria-hidden="true" />}
              {PAGE_SIZES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={`hm-seg-item${i === sizeIdx ? ' active' : ''}`}
                  onClick={() => onUpdateSettings({ pageSize: s.id })}
                >{t('settings.pageSize.' + s.id)}</button>
              ))}
            </div>
            {paperPinned && <small className="settings-page-size-hint">{t('settings.pageSizeHint')}</small>}
          </div>
        </div>
        <div className="settings-typo-row">
          <AdjustGroup
            title={t('settings.headingSpacing')} valueLabel={round1(headingSpacing).toFixed(1) + ' em'}
            presets={HEADING_SPACING_PRESETS.map((p) => ({ ...p, label: t('settings.headingSpacingPreset.' + p.id) }))}
            activeIndex={hsIdx} onPick={(p) => onUpdateSettings({ headingSpacing: p.value })}
            value={headingSpacing} min={HEADING_SPACING_MIN} max={HEADING_SPACING_MAX} round={round1}
            onSet={(v) => onUpdateSettings({ headingSpacing: v })} liveApply={liveApplyHeadingSpacing}
          />
          <AdjustGroup
            title={t('settings.pageMargin')} valueLabel={pageMargin + ' px'}
            presets={PAGE_MARGIN_PRESETS.map((p) => ({ ...p, label: t('settings.margin.' + p.id) }))}
            activeIndex={marginIdx} onPick={(p) => onUpdateSettings({ pageMargin: p.margin })}
            value={pageMargin} min={PAGE_MARGIN_MIN} max={PAGE_MARGIN_MAX} round={(n) => Math.round(n / 4) * 4}
            onSet={(v) => onUpdateSettings({ pageMargin: v })} liveApply={liveApplyPageMargin}
          />
        </div>
        <div className="settings-typo-row settings-typo-row-single">
          {/* Paper tint: a chip group (reuses the segmented control's styles).
              The options are alpha overlays over the active theme background. */}
          <div className="hm-adjust-group">
            <div className="hm-pop-head">
              <span className="hm-pop-title">{t('settings.pageBackground')}</span>
              <span className="hm-pop-value">{t('settings.pageBg.' + (pageBackground || 'theme'))}</span>
            </div>
            <div className="hm-seg" style={{ '--seg-count': PAGE_BACKGROUND_PRESETS.length, '--seg-index': bgIdx }}>
              {bgIdx >= 0 && <span className="hm-seg-pill" aria-hidden="true" />}
              {PAGE_BACKGROUND_PRESETS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={`hm-seg-item${i === bgIdx ? ' active' : ''}`}
                  onClick={() => onUpdateSettings({ pageBackground: p.id })}
                  onMouseEnter={() => liveApplyPageBackground(p.id, pageBackgroundCustom)}
                  onMouseLeave={() => liveApplyPageBackground(pageBackground, pageBackgroundCustom)}
                >{t('settings.pageBg.' + p.id)}</button>
              ))}
            </div>
            {/* 自定义纸色：取色即选中「自定义」并实时预览。 */}
            <div className="settings-page-color">
              <input
                type="color"
                aria-label={t('settings.pageBg.custom')}
                value={pageBackgroundCustom || '#f6ecd8'}
                onChange={(event) => onUpdateSettings({
                  pageBackground: 'custom',
                  pageBackgroundCustom: event.target.value
                })}
              />
              <span>{(pageBackgroundCustom || '').toUpperCase()}</span>
            </div>
            {paperFaded && <small className="settings-page-size-hint">{t('settings.pageBgFaded')}</small>}
          </div>
        </div>
      </div>
      <div className="settings-typo-preview">
        <div className="settings-preview-shell">
          <div className="settings-preview-toolbar" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div
            className="settings-preview milkdown"
            ref={previewRef}
            style={{ '--settings-preview-page-width': previewPageWidth(pageWidth) }}
          >
            <article className="ProseMirror markdown-body" contentEditable={false}>
              <h1>HorseMD</h1>
              <p>{t('settings.previewIntro')}</p>
              <hr />
              <h2>{t('settings.previewSection')}</h2>
              <p>{t('settings.previewParagraph')}</p>
              <p className="settings-preview-inline-sample">
                <strong>{t('settings.previewStrong')}</strong>{' · '}
                <em>{t('settings.previewEmphasis')}</em>{' · '}
                <del>{t('settings.previewDeleted')}</del>{' · '}
                <a href="#settings-preview-link" onClick={(event) => event.preventDefault()}>{t('settings.previewLink')}</a>{' · '}
                <code>{t('settings.previewInlineCode')}</code>{' · '}
                <kbd>Ctrl</kbd>{'+'}<kbd>Shift</kbd>{'+'}<kbd>P</kbd>
              </p>
              <blockquote>{t('settings.previewQuote')}</blockquote>
              <ul>
                <li>{t('settings.previewFeature1')}</li>
                <li>{t('settings.previewFeature2')}</li>
              </ul>
              <ol>
                <li>{t('settings.previewOrdered1')}</li>
                <li>{t('settings.previewOrdered2')}</li>
              </ol>
              <ul className="contains-task-list">
                <li className="task-list-item"><input type="checkbox" checked readOnly tabIndex={-1} /><label>{t('settings.previewTaskDone')}</label></li>
                <li className="task-list-item"><input type="checkbox" readOnly tabIndex={-1} /><label>{t('settings.previewTaskTodo')}</label></li>
              </ul>
              <h3>{t('settings.previewTableTitle')}</h3>
              <table>
                <thead><tr><th>{t('settings.previewTableStyle')}</th><th>{t('settings.previewTableValue')}</th></tr></thead>
                <tbody><tr><td>{t('settings.previewTableBody')}</td><td><code>16 px</code></td></tr></tbody>
              </table>
              <pre><code>{t('settings.previewCode')}</code></pre>
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}
