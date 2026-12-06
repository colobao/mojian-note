// 页面属性（0.18.1）：把原先只存在于「导出 PDF」弹窗里的页眉 / 页脚 / 页码
// 搬到编辑器里，一张纸的属性集中在一处：纸张尺寸、页边距、页面背景、页眉、
// 页脚、页码。写进设置后，导出 PDF 会带同一套默认值（PdfExportStudio 的
// seedFromSettings 读这里）。
//
// 槽位文本里的字段：{title} 标题、{date} 日期、{page} 页码、{total} 总页数。
import { useEffect } from 'react'
import {
  PAGE_SIZES, PAGE_MARGIN_PRESETS, PAGE_MARGIN_MIN, PAGE_MARGIN_MAX,
  PAGE_BACKGROUND_PRESETS
} from '../settings.js'

const POSITIONS = ['left', 'center', 'right']
const POS_LABEL = { left: '左', center: '中', right: '右' }
const PAGE_NUMBER_FORMATS = [
  ['n', '1'],
  ['n-of-total', '1 / N'],
  ['page-n', '第 1 页'],
  ['page-n-of-total', '第 1 页 共 N 页'],
  ['dash-n', '- 1 -']
]
const pageNumberText = (format) => {
  if (format === 'n') return '{page}'
  if (format === 'page-n') return '第 {page} 页'
  if (format === 'page-n-of-total') return '第 {page} 页 共 {total} 页'
  if (format === 'dash-n') return '- {page} -'
  return '{page} / {total}'
}

function Switch({ on, onChange, label }) {
  return (
    <button type="button" className="hm-page-switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="hm-page-switch-track" aria-hidden="true" />
      <b>{label}</b>
      <em>{on ? '开' : '关'}</em>
    </button>
  )
}

function Slots({ side, settings, onUpdate }) {
  const key = (pos) => `page${side}${pos.charAt(0).toUpperCase()}${pos.slice(1)}`
  return (
    <div className="hm-page-slots">
      {POSITIONS.map((pos) => (
        <label key={pos}>
          <span>{POS_LABEL[pos]}</span>
          <input
            type="text"
            value={settings[key(pos)] || ''}
            placeholder="可选"
            onChange={(e) => onUpdate({ [key(pos)]: e.target.value })}
          />
        </label>
      ))}
    </div>
  )
}

export default function PageSetupDialog({ open, settings, onUpdate, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const sizeIdx = PAGE_SIZES.findIndex((s) => s.id === settings.pageSize)
  const marginIdx = PAGE_MARGIN_PRESETS.findIndex((p) => p.margin === settings.pageMargin)
  const bgIdx = PAGE_BACKGROUND_PRESETS.findIndex((p) => p.id === settings.pageBackground)

  const insertPageNumber = () => {
    const side = settings.pageNumberPlace === 'header' ? 'Header' : 'Footer'
    const pos = settings.pageNumberAlign.charAt(0).toUpperCase() + settings.pageNumberAlign.slice(1)
    onUpdate({
      [`page${side}${pos}`]: pageNumberText(settings.pageNumberFormat),
      [`page${side}On`]: true
    })
  }
  const clearPageNumber = () => {
    const side = settings.pageNumberPlace === 'header' ? 'Header' : 'Footer'
    const pos = settings.pageNumberAlign.charAt(0).toUpperCase() + settings.pageNumberAlign.slice(1)
    onUpdate({ [`page${side}${pos}`]: '' })
  }

  return (
    <div className="hm-page-modal" role="dialog" aria-modal="true" aria-label="页面属性" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="hm-page-card">
        <header>
          <h2>页面属性</h2>
          <button type="button" className="hm-page-close" title="关闭" onClick={onClose}>×</button>
        </header>
        <div className="hm-page-body">
          <section>
            <h3>纸张</h3>
            <div className="hm-page-seg" style={{ '--seg-count': PAGE_SIZES.length }}>
              {PAGE_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={settings.pageSize === s.id ? 'active' : ''}
                  onClick={() => onUpdate({ pageSize: s.id })}
                >{s.id === 'auto' ? '自动' : s.id}</button>
              ))}
            </div>
            <div className="hm-page-row">
              <span className="hm-page-label">页边距</span>
              <div className="hm-page-chiprow">
                {PAGE_MARGIN_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={settings.pageMargin === p.margin ? 'active' : ''}
                    onClick={() => onUpdate({ pageMargin: p.margin })}
                  >{{ tight: '窄', normal: '普通', loose: '宽' }[p.id] || p.margin}</button>
                ))}
                <input
                  type="number"
                  className="hm-page-num"
                  min={PAGE_MARGIN_MIN}
                  max={PAGE_MARGIN_MAX}
                  value={settings.pageMargin}
                  onChange={(e) => onUpdate({ pageMargin: Math.min(PAGE_MARGIN_MAX, Math.max(PAGE_MARGIN_MIN, Number(e.target.value) || PAGE_MARGIN_MIN)) })}
                />
                <small>px</small>
              </div>
            </div>
            <div className="hm-page-row">
              <span className="hm-page-label">页面背景</span>
              <div className="hm-page-chiprow">
                {PAGE_BACKGROUND_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`hm-page-bg${settings.pageBackground === p.id ? ' active' : ''}`}
                    title={p.id}
                    onClick={() => onUpdate({ pageBackground: p.id })}
                  >{{ theme: '跟随主题', ivory: '米黄', snow: '雪白', mist: '雾蓝', night: '夜' }[p.id] || '自定义'}</button>
                ))}
                <input
                  type="color"
                  className="hm-page-color"
                  value={settings.pageBackgroundCustom || '#f6ecd8'}
                  onChange={(e) => onUpdate({ pageBackground: 'custom', pageBackgroundCustom: e.target.value })}
                />
              </div>
            </div>
          </section>

          <section>
            <h3>页眉与页脚</h3>
            <div className="hm-page-switchrow">
              <Switch on={settings.pageHeaderOn} onChange={(v) => onUpdate({ pageHeaderOn: v })} label="页眉" />
            </div>
            {settings.pageHeaderOn && <Slots side="Header" settings={settings} onUpdate={onUpdate} />}
            <div className="hm-page-switchrow">
              <Switch on={settings.pageFooterOn} onChange={(v) => onUpdate({ pageFooterOn: v })} label="页脚" />
            </div>
            {settings.pageFooterOn && <Slots side="Footer" settings={settings} onUpdate={onUpdate} />}
            <p className="hm-page-hint">{'可用字段：{title} 标题、{date} 日期、{page} 页码、{total} 总页数'}</p>
          </section>

          <section>
            <h3>页码</h3>
            <div className="hm-page-row">
              <span className="hm-page-label">位置</span>
              <div className="hm-page-chiprow">
                {['header', 'footer'].map((v) => (
                  <button key={v} type="button" className={settings.pageNumberPlace === v ? 'active' : ''} onClick={() => onUpdate({ pageNumberPlace: v })}>{v === 'header' ? '页眉' : '页脚'}</button>
                ))}
              </div>
            </div>
            <div className="hm-page-row">
              <span className="hm-page-label">对齐</span>
              <div className="hm-page-chiprow">
                {POSITIONS.map((v) => (
                  <button key={v} type="button" className={settings.pageNumberAlign === v ? 'active' : ''} onClick={() => onUpdate({ pageNumberAlign: v })}>{POS_LABEL[v]}</button>
                ))}
              </div>
            </div>
            <div className="hm-page-row">
              <span className="hm-page-label">格式</span>
              <div className="hm-page-chiprow">
                <select value={settings.pageNumberFormat} onChange={(e) => onUpdate({ pageNumberFormat: e.target.value })}>
                  {PAGE_NUMBER_FORMATS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <button type="button" className="hm-page-insert" onClick={insertPageNumber}>插入页码</button>
                <button type="button" className="hm-page-clear" onClick={clearPageNumber}>清除</button>
              </div>
            </div>
            <p className="hm-page-hint">编辑器是一张连续的长纸，页码在导出 PDF / 打印时按真实分页逐页生成。</p>
          </section>
        </div>
        <footer>
          <button type="button" className="primary" onClick={onClose}>完成</button>
        </footer>
      </div>
    </div>
  )
}
