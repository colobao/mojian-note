// Top bar: mobile menu button, the text menus (文件/编辑/段落/视图/大纲/帮助,
// left-aligned — user 2026-12-05), and the Windows window controls. The tab
// strip moved out to the writing column's own header (.editor-tabstrip).
import { Icon } from '../icons.jsx'
import WindowControls from '../WindowControls.jsx'
import { labelWithShortcut } from '../../lib/commands/shortcut-labels.js'

export default function Topbar({
  isMobile,
  readOnly,
  docActive = true,
  t,
  tabs,
  activeId,
  splitId,
  focusedPane,
  split,
  effectiveKeybindings,
  onActivate,
  onClose,
  onNew,
  onCloseOthers,
  onOpenRight,
  onRename,
  onDuplicate,
  onDelete,
  onExportPdf,
  onExportHtml,
  onExportPandoc,
  onShowHistory,
  onReorder,
  onToggleSidebar,
  onToggleReadOnly,
  onToggleImmersive,
  onToggleSplit,
  onOpenPalette,
  // Visible insert entries (table / math / code). Typora exposes these as
  // commands only; here they stay on the bar so the feature is discoverable
  // in an empty document, where no selection toolbar can appear.
  onInsertTable,
  onInsertMath,
  onInsertCode,
  // Source | preview side-by-side. Previously reachable only from the block
  // context menu, which nobody finds; kept on the bar while a document is open.
  onToggleSourceRichSplit,
  sourceRichSplit = false,
  // Multi-window (tab tear-off), see Tabs.jsx.
  onBuildTransfer,
  onTransferred,
  onMoveToNewWindow,
  onMoveToMain,
  // 窗口置顶: this window's state and its toggle (tab menu + the top-bar
  // pin; desktop windows that support it only).
  alwaysOnTop = false,
  onToggleAlwaysOnTop,
  isSecondary = false,
  // Text menus (文件/编辑/段落/视图/大纲/帮助), left-aligned at the very start
  // of the bar. The work area then sits directly under this single row.
  menubar = null,
  // 「页面」按钮：纸张 / 页边距 / 背景 / 页眉 / 页脚 / 页码（0.18.2）。
  onOpenPageSetup
}) {
  return (
    <div className="topbar">
      {isMobile && !isSecondary && (
        <button
          className="icon-btn drag-no hm-menu-btn"
          title={t('cmd.files')}
          onClick={onToggleSidebar}
        >
          <Icon name="menu" size={20} />
        </button>
      )}
      {menubar}
      {!isMobile && !isSecondary && onOpenPageSetup && (
        <button
          className="topbar-page-btn drag-no"
          title="页面属性：纸张、页边距、页面背景、页眉页脚、页码"
          onClick={onOpenPageSetup}
        >页面</button>
      )}
      <div className="topbar-spacer" />
      {/* 0.15.2: the bar keeps only the tabs and the window buttons. Everything
          else lives in the text menus below it (insert table/math/code, pin,
          source+preview, immersive, command palette, split). Fewer loose icons,
          one place to look. */}
      {isMobile && docActive && (
        <button
          className={`icon-btn drag-no hm-readonly-btn${readOnly ? ' active' : ''}`}
          title={readOnly ? t('mobile.readOnlyOff') : t('mobile.readOnlyOn')}
          aria-pressed={readOnly}
          onClick={onToggleReadOnly}
        >
          <Icon name={readOnly ? 'lock' : 'unlock'} size={18} />
        </button>
      )}
      {(window.api.platform === 'win32' || window.api.platform === 'linux') && <WindowControls t={t} />}
    </div>
  )
}
