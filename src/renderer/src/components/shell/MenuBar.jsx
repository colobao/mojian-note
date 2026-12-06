// Typora-style menu bar: text menus with dropdowns, every entry driven by the
// real command registry (same objects the palette uses), so nothing can drift.
// Entry kinds:
//   'cmd:file.save'  → look up the palette command and run it
//   'block:h1'       → convert the current block via the editor api (setBlock)
//   { label, items } → a submenu (0.16.2: 文件 → 导出 ▸ has 10 entries; a flat
//                      drop-down of 30 rows was the "菜单有点乱" the user saw)
//   null             → separator
import { useEffect, useRef, useState } from 'react'

const MENUS = [
  {
    key: 'file',
    label: '文件',
    items: [
      {
        label: '新建',
        items: ['cmd:file.new', 'cmd:file.newFromTemplate', 'cmd:file.newTemplate']
      },
      'cmd:file.open', 'cmd:workspace.openFolder', null,
      'cmd:file.save', 'cmd:file.saveAs', 'cmd:file.rename', null,
      {
        label: '导出',
        items: [
          'cmd:file.exportPdf', 'cmd:file.exportHtml', null,
          'cmd:file.exportImagePng', 'cmd:file.exportImageJpeg', null,
          'cmd:file.exportPandocDocx', 'cmd:file.exportPandocEpub',
          'cmd:file.exportPandocLatex', 'cmd:file.exportPandocOdt',
          'cmd:file.exportPandocRtf', 'cmd:file.exportPandocTxt'
        ]
      },
      null,
      'pageSetup',
      null,
      'cmd:file.history', 'cmd:file.deleted', 'cmd:file.attach', null,
      'cmd:tab.close', 'cmd:app.settings'
    ]
  },
  {
    key: 'edit',
    label: '编辑',
    items: [
      'cmd:editor.find', 'cmd:editor.replace', null,
      {
        label: '格式',
        items: [
          'cmd:editor.bold', 'cmd:editor.italic', 'cmd:editor.format.strike',
          'cmd:editor.format.inlineCode', 'cmd:editor.highlight',
          'cmd:editor.insert.link', null,
          'cmd:editor.insert.superscript', 'cmd:editor.insert.subscript'
        ]
      },
      {
        label: '审阅（修改标记）',
        items: [
          'cmd:review.add', 'cmd:review.delete', 'cmd:review.substitute',
          'cmd:review.highlight', 'cmd:review.copyPrompt', null,
          'cmd:review.acceptAll', 'cmd:review.rejectAll'
        ]
      }
    ]
  },
  {
    key: 'para',
    label: '段落',
    items: [
      {
        label: '标题',
        items: ['block:h1', 'block:h2', 'block:h3', 'block:h4', 'block:h5', 'block:h6', null, 'block:paragraph']
      },
      {
        label: '插入',
        items: [
          'cmd:editor.insert.image', 'cmd:editor.insert.audio', 'cmd:editor.insert.video', null,
          'cmd:editor.insert.quote', 'cmd:editor.insert.divider', null,
          'cmd:editor.insert.bulletList', 'cmd:editor.insert.orderedList', 'cmd:editor.insert.taskList', null,
          'cmd:editor.insert.table', 'cmd:editor.insert.math', 'cmd:editor.insert.codeBlock'
        ]
      },
      {
        label: '折叠',
        items: ['cmd:editor.fold.toggle', 'cmd:editor.fold.all', 'cmd:editor.fold.none']
      }
    ]
  },
  {
    key: 'view',
    label: '视图',
    items: [
      'cmd:view.commandPalette',
      {
        label: '面板',
        items: ['cmd:view.toggleSidebar', 'cmd:view.showFiles', 'cmd:view.showOutline', 'panel:blockProps']
      },
      {
        label: '分栏',
        items: ['split:toggle', 'split:source', 'cmd:view.toggleSource']
      },
      {
        label: '写作模式',
        items: [
          'cmd:view.focusMode', 'cmd:view.typewriterMode',
          'cmd:view.readingMode', 'cmd:view.immersive'
        ]
      },
      { label: '标签页', items: ['cmd:tab.next', 'cmd:tab.previous'] },
      null,
      'cmd:view.globalSearch', 'cmd:view.cycleTheme', 'cmd:window.alwaysOnTop'
    ]
  },
  {
    key: 'outline',
    label: '大纲',
    items: ['cmd:outline.expandAll', 'cmd:outline.collapseAll']
  },
  {
    key: 'help',
    label: '帮助',
    items: ['cmd:view.commandPalette', null, 'cmd:app.settings']
  }
]

const BLOCK_LABELS = {
  h1: '一级标题',
  h2: '二级标题',
  h3: '三级标题',
  h4: '四级标题',
  h5: '五级标题',
  h6: '六级标题',
  paragraph: '段落'
}
const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || '')
const MOD = isMac ? '⌘' : 'Ctrl'
const BLOCK_KEYS = {
  h1: `${MOD}+1`, h2: `${MOD}+2`, h3: `${MOD}+3`,
  h4: `${MOD}+4`, h5: `${MOD}+5`, h6: `${MOD}+6`,
  paragraph: `${MOD}+0`
}
// 命令 id → 用来打勾的开关键（见 App 传进来的 modeStates）。
const MODE_STATE_KEYS = {
  'view.focusMode': 'focusMode',
  'view.typewriterMode': 'typewriterMode',
  'view.readingMode': 'readingMode',
  'view.immersive': 'immersive'
}

export default function MenuBar({ commands, onRunBlock, onToggleSourceRichSplit, sourceRichSplit, split = false, onToggleSplit, modeStates = {} }) {
  const [openKey, setOpenKey] = useState(null)
  const [openSub, setOpenSub] = useState(null)
  const rootRef = useRef(null)

  const byId = useRef(new Map())
  useEffect(() => {
    const map = new Map()
    for (const c of commands || []) map.set(c.commandId, c)
    byId.current = map
  }, [commands])

  useEffect(() => {
    if (!openKey) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) { setOpenKey(null); setOpenSub(null) }
    }
    const onKey = (e) => { if (e.key === 'Escape') { setOpenKey(null); setOpenSub(null) } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openKey])

  const resolve = (spec) => {
    if (spec === null) return null
    if (spec.startsWith('cmd:')) {
      const c = byId.current.get(spec.slice(4))
      if (!c) return null
      // 写作模式四项（专注 / 打字机 / 阅读 / 全屏）要在菜单里看到当前状态，
      // 否则点完菜单就收起来，用户完全不知道进没进去。
      const modeKey = MODE_STATE_KEYS[spec.slice(4)]
      return { label: c.title, hint: c.hint, run: c.run, checked: modeKey ? !!modeStates?.[modeKey] : false }
    }
    if (spec.startsWith('block:')) {
      const id = spec.slice(6)
      return {
        label: BLOCK_LABELS[id] || id,
        hint: BLOCK_KEYS[id] || '',
        // Block ids go through setBlock unchanged ('h1', 'paragraph'). Passing
        // the registry command id ('editor.block.h1') here was why every
        // 段落 › 标题 entry silently did nothing.
        run: () => onRunBlock?.(id)
      }
    }
    // 页面属性：纸张 / 页边距 / 页面背景 / 页眉 / 页脚 / 页码，一个入口。
    // hint 取自命令表（同一份快捷键），改键后菜单里跟着变。
    if (spec === 'pageSetup') {
      const cmd = commands?.find((c) => c.commandId === 'view.pageSetup')
      return {
        label: '页面属性…',
        hint: cmd?.hint || '',
        run: () => window.dispatchEvent(new Event('hm:open-page-setup'))
      }
    }
    if (spec === 'panel:blockProps') {      return {
        label: '属性面板（段落 / 标题）',
        hint: '',
        checked: typeof document !== 'undefined' && document.body.classList.contains('hm-block-panel-open'),
        run: () => window.dispatchEvent(new Event('hm:toggle-block-props'))
      }
    }
    if (spec === 'split:toggle') {
      return {
        label: split ? '关闭左右分栏' : '左右分栏（并排两个文件）',
        hint: '',
        run: () => onToggleSplit?.(),
        checked: !!split
      }
    }
    if (spec === 'split:source') {
      return {
        label: '源码 + 预览（左右分栏）',
        hint: '',
        run: () => onToggleSourceRichSplit?.(),
        checked: !!sourceRichSplit
      }
    }
    return null
  }

  const renderEntry = (spec, index, menuKey) => {
    if (spec === null) return <div className="menubar-sep" key={`sep-${menuKey}-${index}`} />

    // Submenu: a row with a chevron that opens to the right on hover.
    if (spec && typeof spec === 'object') {
      const subKey = `${menuKey}:${index}`
      const open = openSub === subKey
      return (
        <div
          className="menubar-subwrap"
          key={subKey}
          onMouseEnter={() => setOpenSub(subKey)}
        >
          <button
            type="button"
            className={`menubar-entry menubar-sub${open ? ' open' : ''}`}
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={open}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpenSub(open ? null : subKey)}
          >
            <span className="menubar-check" />
            <span className="menubar-entry-label">{spec.label}</span>
            <span className="menubar-sub-arrow">›</span>
          </button>
          {open && (
            <div className="menubar-dropdown menubar-submenu" role="menu">
              {spec.items.map((child, j) => renderEntry(child, j, subKey))}
            </div>
          )}
        </div>
      )
    }

    const entry = resolve(spec)
    if (!entry) return null
    return (
      <button
        type="button"
        className="menubar-entry"
        role="menuitem"
        key={spec}
        // Keep the editor's selection: a normal click would move DOM
        // focus to the menu and the editor command would then have
        // no target block.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => { setOpenKey(null); setOpenSub(null); entry.run() }}
      >
        <span className="menubar-check">{entry.checked ? '✓' : ''}</span>
        <span className="menubar-entry-label">{entry.label}</span>
        {entry.hint && <span className="menubar-shortcut">{entry.hint}</span>}
      </button>
    )
  }

  return (
    <div className="menubar" ref={rootRef} role="menubar">
      {MENUS.map((menu) => {
        const open = openKey === menu.key
        return (
          <div className="menubar-slot" key={menu.key}>
            <button
              type="button"
              className={`menubar-title${open ? ' open' : ''}`}
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => { setOpenKey(open ? null : menu.key); setOpenSub(null) }}
              onMouseEnter={() => { if (openKey) { setOpenKey(menu.key); setOpenSub(null) } }}
            >
              {menu.label}
            </button>
            {open && (
              <div className="menubar-dropdown" role="menu">
                {menu.items.map((spec, i) => renderEntry(spec, i, menu.key))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
