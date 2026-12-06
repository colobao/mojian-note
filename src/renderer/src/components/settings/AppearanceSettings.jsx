import { THEMES } from '../../themes.js'
import { QUOTE_BG_PRESETS } from '../../settings.js'
import Toggle from '../ui/Toggle.jsx'
import DocumentAppearanceSettings from './DocumentAppearanceSettings.jsx'

export default function AppearanceSettings({
  settings,
  onUpdateSettings,
  theme,
  setTheme,
  customThemes,
  customTheme,
  onPickCustom,
  onOpenThemesFolder,
  onGetMoreThemes,
  followsSystemTheme,
  onHoverFont,
  activeCssSnippetId,
  onActiveCssSnippetIdChange,
  lang,
  t
}) {
  const themeLabel = (item) => (lang === 'zh' ? item.zh : item.en)

  return (
    <>
      <section className="settings-block" data-settings-group="themes">
        <h2 className="settings-block-title">{t('settings.appearance')}</h2>
        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{t('settings.followSystemTheme')}</div>
            <div className="settings-row-desc">
              {t('settings.followSystemThemeDesc')}
            </div>
          </div>
          <Toggle
            checked={followsSystemTheme}
            onChange={(enabled) => onUpdateSettings({ themeMode: enabled ? 'system' : 'manual' })}
            label={t('settings.followSystemTheme')}
          />
        </div>
        {followsSystemTheme && (
          <div className="settings-system-theme">
            <label className="settings-system-theme-field">
              <span>{t('settings.systemLightTheme')}</span>
              <select
                aria-label={t('settings.systemLightTheme')}
                value={settings.systemLightTheme}
                onChange={(event) => onUpdateSettings({ systemLightTheme: event.target.value })}
              >
                {THEMES.filter((item) => !item.dark).map((item) => (
                  <option key={item.id} value={item.id}>{themeLabel(item)}</option>
                ))}
              </select>
            </label>
            <label className="settings-system-theme-field">
              <span>{t('settings.systemDarkTheme')}</span>
              <select
                aria-label={t('settings.systemDarkTheme')}
                value={settings.systemDarkTheme}
                onChange={(event) => onUpdateSettings({ systemDarkTheme: event.target.value })}
              >
                {THEMES.filter((item) => item.dark).map((item) => (
                  <option key={item.id} value={item.id}>{themeLabel(item)}</option>
                ))}
              </select>
            </label>
            <p className="settings-system-theme-note">
              {t('settings.systemThemeCssHint')}
            </p>
          </div>
        )}
        <div className="settings-swatches">
          {THEMES.map((th) => (
            <button
              key={th.id}
              className={`settings-swatch${!customTheme && th.id === theme ? ' active' : ''}`}
              // Dark themes show their dark page with the accent in a corner:
              // a plain accent made 暖夜 look like a second orange 暖光.
              style={{ background: th.dark ? `radial-gradient(circle at 82% 22%, ${th.swatch} 0 13px, transparent 14px), #2b2724` : th.swatch }}
              title={followsSystemTheme ? t('settings.manualThemeHint') : themeLabel(th)}
              onClick={() => setTheme(th.id)}
            >
              <span className="settings-swatch-name">{themeLabel(th)}</span>
            </button>
          ))}
          {customThemes.map((c) => (
            <button
              key={c.file}
              className={`settings-swatch settings-swatch-custom${customTheme === c.file ? ' active' : ''}`}
              style={{ background: c.swatch || 'var(--accent-soft)' }}
              title={c.name}
              onClick={() => onPickCustom && onPickCustom(c.file)}
            >
              <span className="settings-swatch-name">{c.name}</span>
            </button>
          ))}
        </div>
        {/* Theme files live in a folder the phone has no way to open (#175). */}
        {window.api.capabilities?.customThemes !== false && <div className="settings-row settings-row-actions">
          <button className="settings-link-btn" onClick={() => onOpenThemesFolder && onOpenThemesFolder()}>{t('settings.openThemesFolder')}</button>
          <button className="settings-link-btn" onClick={() => onGetMoreThemes && onGetMoreThemes()}>{t('settings.getMoreThemes')}</button>
        </div>}
      </section>
      <section className="settings-block" data-settings-group="quote">
        <h2 className="settings-block-title">{lang === 'zh' ? '引用块' : 'Blockquote'}</h2>
        <div className="settings-row">
          <div className="settings-row-text">
            <div className="settings-row-label">{lang === 'zh' ? '引用块背景色' : 'Blockquote background'}</div>
            <div className="settings-row-desc">
              {lang === 'zh'
                ? '浅色底、左侧竖线的那一块（Markdown 里以 “> ” 开头的引用）。选「跟随主题」就用当前主题的强调色淡染。'
                : 'The tinted box with the coloured left bar (Markdown lines starting with “> ”). “Theme” follows the current theme’s accent tint.'}
            </div>
          </div>
          <div className="settings-quote-swatches">
            {QUOTE_BG_PRESETS.map((preset) => {
              const value = preset.id === 'auto' ? 'auto' : (preset.color || 'transparent')
              const current = settings.quoteBg || 'auto'
              const active = current === value || (preset.id === 'none' && current === 'transparent')
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`settings-quote-swatch${active ? ' active' : ''}`}
                  style={{
                    background: preset.id === 'auto'
                      ? 'linear-gradient(135deg, var(--accent-soft), var(--bg-editor))'
                      : (preset.color || '#ffffff')
                  }}
                  title={preset.id === 'auto'
                    ? (lang === 'zh' ? '跟随主题' : 'Theme')
                    : (preset.id === 'none' ? (lang === 'zh' ? '无底色' : 'None') : preset.color)}
                  aria-label={preset.id}
                  onClick={() => onUpdateSettings({ quoteBg: value })}
                />
              )
            })}
            <label className="settings-quote-custom" title={lang === 'zh' ? '自定义颜色' : 'Custom colour'}>
              <input
                type="color"
                aria-label={lang === 'zh' ? '自定义引用块背景色' : 'Custom blockquote background'}
                value={/^#[0-9a-f]{6}$/i.test(settings.quoteBg || '') ? settings.quoteBg : '#fdf4e6'}
                onChange={(event) => onUpdateSettings({ quoteBg: event.target.value })}
              />
              <span>{lang === 'zh' ? '自定义' : 'Custom'}</span>
            </label>
          </div>
        </div>
      </section>
      <DocumentAppearanceSettings
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onHoverFont={onHoverFont}
        activeCssSnippetId={activeCssSnippetId}
        onActiveCssSnippetIdChange={onActiveCssSnippetIdChange}
        t={t}
      />
    </>
  )
}
