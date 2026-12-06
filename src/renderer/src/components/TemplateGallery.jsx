import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from './icons.jsx'
import { fireToast } from '../ui.js'

// 模板库 (0.15.0). One dialog, one source of truth: every template is an
// ordinary .md file under <笔记库>/模板. 使用 = copy it into the library as a new
// note; 编辑 = open the .md itself; 新建模板 = write a skeleton and open it.
export default function TemplateGallery({ open, initialCreating = false, onClose, onOpenPath }) {
  const [state, setState] = useState({ loading: true, dir: '', templates: [], error: '' })
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const inputRef = useRef(null)
  const rootRef = useRef(null)

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      const res = await window.api?.templates?.list?.()
      if (!res || res.ok === false) throw new Error(res?.error || '无法读取模板')
      setState({ loading: false, dir: res.dir || '', templates: res.templates || [], error: '' })
    } catch (error) {
      setState({ loading: false, dir: '', templates: [], error: String(error?.message || error) })
    }
  }, [])

  useEffect(() => {
    if (open) {
      load()
      setCreating(!!initialCreating)
      setName('')
      setNote(null)
      setTimeout(() => rootRef.current?.focus(), 0)
    }
  }, [open, initialCreating, load])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      if (creating) { setCreating(false); return }
      onClose?.()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, creating, onClose])

  useEffect(() => { if (creating) inputRef.current?.focus() }, [creating])

  if (!open) return null

  const use = async (tpl) => {
    if (busy) return
    setBusy(true)
    setNote(null)
    try {
      const res = await window.api?.templates?.use?.(tpl.id)
      if (!res || res.ok === false) throw new Error(res?.error || '新建失败')
      fireToast(`已用「${tpl.name}」新建笔记`)
      onClose?.()
    } catch (error) {
      setNote({ text: String(error?.message || error), error: true })
    } finally {
      setBusy(false)
    }
  }

  const create = async () => {
    const clean = name.trim()
    if (!clean || busy) return
    setBusy(true)
    setNote(null)
    try {
      const res = await window.api?.templates?.create?.(clean)
      if (!res || res.ok === false) throw new Error(res?.error || '新建模板失败')
      setCreating(false)
      setName('')
      await load()
      fireToast('模板已创建，写完保存即可')
      if (res.file) onOpenPath?.(res.file)
      onClose?.()
    } catch (error) {
      setNote({ text: String(error?.message || error), error: true })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (tpl) => {
    if (busy) return
    if (!window.confirm(`把「${tpl.name}」移到回收站？`)) return
    setBusy(true)
    try {
      const res = await window.api?.templates?.remove?.(tpl.id)
      if (!res || res.ok === false) throw new Error(res?.error || '删除失败')
      await load()
    } catch (error) {
      setNote({ text: String(error?.message || error), error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="hm-history-backdrop" onMouseDown={onClose} />
      <div className="hm-tpl" role="dialog" aria-modal="true" aria-label="模板" tabIndex={-1} ref={rootRef}>
        <div className="hm-tpl-head">
          <div>
            <div className="hm-tpl-title">模板</div>
            <div className="hm-tpl-sub">
              {state.dir ? <span title={state.dir}>存放在 {state.dir}</span> : '每个模板都是一个普通的 Markdown 文件'}
            </div>
          </div>
          <div className="hm-tpl-head-actions">
            <button type="button" className="hm-tpl-btn" onClick={() => window.api?.templates?.reveal?.()}>
              <Icon name="folder-open" size={14} /> 打开模板文件夹
            </button>
            <button type="button" className="hm-tpl-btn primary" onClick={() => setCreating((v) => !v)}>
              <Icon name="plus" size={14} /> 新建模板
            </button>
            <button type="button" className="hm-tpl-x" onClick={onClose} aria-label="关闭">
              <Icon name="close" size={14} />
            </button>
          </div>
        </div>

        {creating && (
          <div className="hm-tpl-create">
            <input
              ref={inputRef}
              value={name}
              placeholder="模板名，例如「周报」「论文笔记」"
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); create() }
                if (e.key === 'Escape') { e.preventDefault(); setCreating(false) }
              }}
            />
            <button type="button" className="hm-tpl-btn primary" disabled={!name.trim() || busy} onClick={create}>
              创建并编辑
            </button>
          </div>
        )}

        {note && <div className={`hm-tpl-note${note.error ? ' error' : ''}`}>{note.text}</div>}

        {state.loading && <div className="hm-tpl-empty">载入模板…</div>}
        {!state.loading && state.error && <div className="hm-tpl-empty error">{state.error}</div>}
        {!state.loading && !state.error && !state.templates.length && (
          <div className="hm-tpl-empty">模板目录是空的。点右上角「新建模板」写一份。</div>
        )}

        <div className="hm-tpl-grid">
          {state.templates.map((tpl) => (
            <div className="hm-tpl-card" key={tpl.id}>
              <button type="button" className="hm-tpl-card-main" onClick={() => use(tpl)} title="用这个模板新建笔记">
                <span className="hm-tpl-card-name">
                  {tpl.title}
                  {tpl.builtin && <span className="hm-tpl-badge">内置</span>}
                </span>
                <span className="hm-tpl-card-desc">{tpl.description}</span>
                <span className="hm-tpl-card-file">{tpl.name}.md</span>
              </button>
              <div className="hm-tpl-card-foot">
                <span className="hm-tpl-use">使用</span>
                <button type="button" className="hm-tpl-mini" title="在编辑器里打开这个模板" onClick={() => { onOpenPath?.(tpl.file); onClose?.() }}>
                  <Icon name="pencil" size={12} /> 编辑
                </button>
                <button type="button" className="hm-tpl-mini danger" title="移到回收站" onClick={() => remove(tpl)}>
                  <Icon name="trash" size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
