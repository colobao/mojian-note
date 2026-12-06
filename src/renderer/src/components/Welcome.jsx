import { useEffect, useState } from 'react'
import { Icon } from './icons.jsx'
import logoUrl from '../assets/logo.png'
import { brandName, brandTagline } from '../brand.js'
import { getCommandShortcut } from '../lib/commands/shortcut-labels.js'
import { displayPath } from '../paths.js'

// App version, injected at build time from package.json (see electron.vite.config).
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : ''

function relTime(ts, lang, t) {
  if (!ts) return ''
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return t('time.justNow')
  if (min < 60) return t('time.minutesAgo', { n: min })
  const hr = Math.floor(min / 60)
  if (hr < 24) return t('time.hoursAgo', { n: hr })
  const days = Math.floor(hr / 24)
  if (days === 1) return t('time.yesterday')
  try {
    return new Date(ts).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return ''
  }
}

function ShortcutHint({ commandId, label, effectiveKeybindings }) {
  const shortcut = getCommandShortcut(commandId, effectiveKeybindings)
  if (!shortcut) return null
  return <span><kbd>{shortcut}</kbd> {label}</span>
}

// Greeting by the hour: the home page should feel like a desk, not a launcher.
function greeting(lang) {
  const h = new Date().getHours()
  if (lang !== 'zh') return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : h < 23 ? '晚上好' : '夜深了'
}

// Home / empty state: brand block, one primary action, the template shelf (the
// only place templates live now), then recent files.
export default function Welcome({
  t,
  lang,
  recents,
  onNew,
  onOpen,
  onOpenFolder,
  onOpenRecent,
  onRemoveRecent,
  onUseTemplate,
  onOpenTemplates,
  onCreateTemplate,
  effectiveKeybindings
}) {
  const [templates, setTemplates] = useState(null)
  useEffect(() => {
    let alive = true
    Promise.resolve(window.api?.templates?.list?.())
      .then((res) => {
        if (!alive) return
        setTemplates(res?.ok ? res.templates || [] : [])
      })
      .catch(() => alive && setTemplates([]))
    return () => { alive = false }
  }, [])

  const shelf = (templates || []).slice(0, 5)

  return (
    <div className="welcome">
      <div className="home">
        <header className="home-hero">
          <img className="home-logo" src={logoUrl} alt={brandName(lang)} />
          <div className="home-hero-text">
            <h1>
              {brandName(lang)}
              {APP_VERSION && <span className="home-version">v{APP_VERSION}</span>}
            </h1>
            <p className="home-tagline">{brandTagline(lang)}</p>
            <p className="home-greet">
              {greeting(lang)}
              {lang === 'zh' ? '，今天写点什么？' : ' — what will you write today?'}
            </p>
          </div>
        </header>

        <div className="home-actions">
          <button type="button" className="btn-primary" onClick={onNew}>
            <Icon name="file-plus" size={16} /> {t('welcome.newFile')}
          </button>
          <button type="button" onClick={onOpen}>
            <Icon name="file" size={16} /> {t('welcome.openFile')}
          </button>
          <button type="button" onClick={onOpenFolder}>
            <Icon name="folder" size={16} />{' '}
            {window.api?.platform === 'ios' || window.api?.platform === 'android'
              ? 'workspace.addFolder'
              : t('welcome.openFolder')}
          </button>
        </div>

        <section className="home-section">
          <div className="home-section-head">
            <span className="home-section-title">从模板开始</span>
            <button type="button" className="home-link" onClick={onOpenTemplates}>
              全部模板 <Icon name="chevron-right" size={12} />
            </button>
          </div>
          <div className="home-tpl-row">
            {shelf.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="home-tpl"
                title={`用「${tpl.name}」新建笔记`}
                onClick={() => onUseTemplate?.(tpl.id)}
              >
                <span className="home-tpl-name">{tpl.title}</span>
                <span className="home-tpl-desc">{tpl.description}</span>
              </button>
            ))}
            {templates === null && <span className="home-tpl-loading">载入模板…</span>}
            <button type="button" className="home-tpl home-tpl-new" onClick={onCreateTemplate}>
              <Icon name="plus" size={14} />
              <span className="home-tpl-name">新建模板</span>
              <span className="home-tpl-desc">写一份自己的骨架</span>
            </button>
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-head">
            <span className="home-section-title">{t('welcome.recent')}</span>
          </div>
          {recents && recents.length > 0 ? (
            <div className="welcome-recents welcome-recents-home">
              <div className="welcome-recents-list">
                {recents.map((r) => (
                  <div key={r.path} className="recent-item" onClick={() => onOpenRecent(r.path)} title={displayPath(r.path)}>
                    <Icon name="file" size={16} className="recent-icon" />
                    <span className="recent-main">
                      <span className="recent-name">{r.name}</span>
                      <span className="recent-path">{displayPath(r.dir)}</span>
                    </span>
                    <span className="recent-time">{relTime(r.openedAt, lang, t)}</span>
                    {onRemoveRecent && (
                      <button
                        className="recent-remove"
                        title={t('welcome.removeRecent')}
                        aria-label={t('welcome.removeRecent')}
                        onClick={(e) => { e.stopPropagation(); onRemoveRecent(r.path) }}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <Icon name="close" size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="home-empty">还没有打开过文件。新建一篇，或把一份 .md 拖进窗口。</p>
          )}
        </section>

        <div className="welcome-hints">
          <ShortcutHint commandId="view.commandPalette" label={t('hint.palette')} effectiveKeybindings={effectiveKeybindings} />
          <ShortcutHint commandId="view.toggleSidebar" label={t('hint.sidebar')} effectiveKeybindings={effectiveKeybindings} />
          <ShortcutHint commandId="file.save" label={t('hint.save')} effectiveKeybindings={effectiveKeybindings} />
        </div>
      </div>
    </div>
  )
}
