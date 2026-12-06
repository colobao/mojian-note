// 段落 / 标题的块属性（0.17.1）：字体、字号、行距、底色。
//
// Markdown 的 heading / paragraph 没有属性位，又不能把整段换成 HTML（会失去块内
// 编辑）。所以把属性存成一个**隐藏的样式标签块**，紧挨在目标块的上一行：
//
//   <div data-hm-style="font=serif;size=20px;line=1.8;bg=f3ece0"></div>
//   这是段落
//
// 注意存盘再打开后，remark 会把这一行解析成「段落 + 行内 html 节点」，所以两种
// 形态都要认：顶层的 html 节点，或者只含一个 html 子节点的段落。
//
// 编辑器里这行标签完全不显示（CSS display:none），ProseMirror 装饰把属性落到下面
// 那个块上。删掉所有属性时整行标签一起删掉，Markdown 回到干净状态。
import { Plugin, PluginKey } from '@milkdown/prose/state'
import { Decoration, DecorationSet } from '@milkdown/prose/view'

// 字体下拉：常用中文字体，西文（拉丁字母、数字）统一走 Times New Roman。
// 浏览器按字符逐个回退，所以把 'Times New Roman' 放在最前面，中文缺字时自动
// 落到后面的中文字体栈——就是 WPS 里「中文字体 / 西文字体」分开设的效果。
const WESTERN = "'Times New Roman', Times, serif"
export const BLOCK_FONTS = [
  ['default', '默认（跟随正文）'],
  ['songti', '宋体'],
  ['fangsong', '仿宋'],
  ['kaiti', '楷体'],
  ['heiti', '黑体'],
  ['yahei', '微软雅黑'],
  ['dengxian', '等线'],
  ['source-serif', '思源宋体'],
  ['source-sans', '思源黑体'],
  ['pingfang', '苹方'],
  ['times', 'Times New Roman（纯西文）'],
  ['mono', '等宽（代码）']
]
// 兼容旧文档里存过的字体键。
export const BLOCK_FONT_ALIAS = { serif: 'songti', sans: 'heiti', kai: 'kaiti' }

// WPS 的号数体系（pt）换算成 px（1pt = 4/3px），value 仍存 px，旧文档不受影响。
const pt = (value) => `${Number((value * 4 / 3).toFixed(2))}px`
export const BLOCK_SIZES = [
  ['初号', pt(42)],
  ['小初', pt(36)],
  ['一号', pt(26)],
  ['小一', pt(24)],
  ['二号', pt(22)],
  ['小二', pt(18)],
  ['三号', pt(16)],
  ['小三', pt(15)],
  ['四号', pt(14)],
  ['小四', pt(12)],
  ['五号', pt(10.5)],
  ['小五', pt(9)],
  ['六号', pt(7.5)]
]
export const BLOCK_LINES = [['1.5', '1.5'], ['1.7', '1.7'], ['2.0', '2.0'], ['2.4', '2.4']]
export const BLOCK_BACKGROUNDS = [
  ['', '无'],
  ['f3ece0', '米'],
  ['e8eef5', '蓝'],
  ['e7f1ea', '绿'],
  ['f6e8e6', '粉'],
  ['efe9f5', '紫']
]
// 文字颜色：默认、墨黑、灰、红、橙、绿、蓝、紫
export const BLOCK_COLORS = [
  ['', '默认'],
  ['1f2328', '墨黑'],
  ['6b7280', '灰'],
  ['b4423a', '红'],
  ['b26a2c', '橙'],
  ['3f7d52', '绿'],
  ['2f6db5', '蓝'],
  ['6b4fa0', '紫']
]
// 段前 / 段后间距（px）
export const BLOCK_SPACING = [['', '默认'], ['0', '0'], ['4', '4'], ['8', '8'], ['12', '12'], ['16', '16'], ['24', '24']]
// 面板里那一行放不下 7 个按钮，只留常用的，其余用右侧数字框自定义。
export const BLOCK_SPACING_PANEL = [['', '默认'], ['0', '0'], ['8', '8'], ['16', '16']]

const FONT_CSS = {
  songti: `${WESTERN}, 'Songti SC', 'SimSun', 'Source Han Serif SC', serif`,
  fangsong: `${WESTERN}, 'FangSong', 'STFangsong', 'Fangsong SC', serif`,
  kaiti: `${WESTERN}, 'Kaiti SC', 'KaiTi', 'STKaiti', serif`,
  heiti: `${WESTERN}, 'SimHei', 'Heiti SC', 'Source Han Sans SC', sans-serif`,
  yahei: `${WESTERN}, 'Microsoft YaHei', 'PingFang SC', 'Source Han Sans SC', sans-serif`,
  dengxian: `${WESTERN}, 'DengXian', 'PingFang SC', 'Microsoft YaHei', sans-serif`,
  'source-serif': `${WESTERN}, 'Source Han Serif SC', 'Noto Serif CJK SC', 'Songti SC', serif`,
  'source-sans': `${WESTERN}, 'Source Han Sans SC', 'Noto Sans CJK SC', 'PingFang SC', sans-serif`,
  pingfang: `${WESTERN}, 'PingFang SC', 'Microsoft YaHei', sans-serif`,
  times: `${WESTERN}, 'Songti SC', 'SimSun', serif`,
  mono: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace"
}

export function normalizeBlockFont(key) {
  if (!key) return ''
  return BLOCK_FONT_ALIAS[key] || key
}

const TAG_RE = /^\s*<div\s+data-hm-style="([^"]*)"\s*>\s*<\/div>\s*$/i

export function parseStyleTag(value) {
  const m = TAG_RE.exec(value || '')
  if (!m) return null
  const out = {}
  for (const pair of m[1].split(';')) {
    const [k, v] = pair.split('=')
    if (!k || !v) continue
    out[k.trim()] = v.trim()
  }
  return out
}

export function buildStyleTag(style) {
  const parts = []
  if (style.font && style.font !== 'default') parts.push(`font=${style.font}`)
  if (style.size) parts.push(`size=${style.size}`)
  if (style.line) parts.push(`line=${style.line}`)
  if (style.bg) parts.push(`bg=${style.bg}`)
  if (style.color) parts.push(`color=${style.color}`)
  if (style.mt) parts.push(`mt=${style.mt}`)
  if (style.mb) parts.push(`mb=${style.mb}`)
  if (!parts.length) return null
  return `<div data-hm-style="${parts.join(';')}"></div>`
}

// Crepe 的主题样式对 p/h 有更具体的选择器，这里统一加 !important 才能盖住。
const imp = (decl) => decl.split(';').filter(Boolean).map((d) => `${d}!important`).join(';')

const cssOf = (style) => {
  const css = []
  if (style.font && FONT_CSS[normalizeBlockFont(style.font)]) css.push(`font-family:${FONT_CSS[normalizeBlockFont(style.font)]}`)
  if (style.size) css.push(`font-size:${style.size}`)
  if (style.line) css.push(`line-height:${style.line}`)
  if (style.bg) css.push(`background:#${style.bg};border-radius:6px;padding:2px 8px`)
  // 有底色但没单独指定字色：底色都是浅色块，深色主题下正文是浅字，会撞成看不清。
  // 这里隐式补一个墨黑字色（用户自己选了字色就用他的）。
  const ink = style.color || (style.bg ? '1f2328' : '')
  if (ink) css.push(`color:#${ink}`)
  if (style.mt) css.push(`margin-top:${style.mt}px`)
  if (style.mb) css.push(`margin-bottom:${style.mb}px`)
  return imp(css.join(';'))
}

// ProseMirror 的节点装饰只认 class 一类的属性，`style` 不会落到 DOM 上，
// 所以按 CSS 文本生成一个 class，把规则写进一张独立的样式表。
const sheet = { el: null, rules: new Map() }

function classFor(css) {
  if (!css) return null
  const hit = sheet.rules.get(css)
  if (hit) return hit
  const name = `hm-bs-${sheet.rules.size}`
  sheet.rules.set(css, name)
  if (typeof document === 'undefined') return name
  if (!sheet.el) {
    sheet.el = document.createElement('style')
    sheet.el.id = 'hm-block-style-rules'
    document.head.appendChild(sheet.el)
  }
  const el = sheet.el
  if (el.sheet) {
    try {
      el.sheet.insertRule(`.${name}{${css}}`, el.sheet.cssRules.length)
    } catch { /* 规则非法就跳过，不影响正文 */ }
  } else {
    el.appendChild(document.createTextNode(`.${name}{${css}}`))
  }
  return name
}

// 一个子块是不是样式标签块：顶层 html，或「只含一个 html 子节点」的段落。
function styleTagValue(child) {
  if (!child) return null
  if (child.type.name === 'html') return child.attrs?.value || ''
  if (child.type.name === 'paragraph' && child.childCount === 1) {
    const only = child.firstChild
    if (only.type.name === 'html') return only.attrs?.value || ''
  }
  return null
}

function tagNode(schema, tag) {
  const htmlType = schema.nodes.html
  if (!htmlType) return null
  const html = htmlType.create({ value: tag })
  const paragraph = schema.nodes.paragraph
  // 用「段落里套 html」的形态：和存盘后重新解析出来的结构一致，
  // 这样第二次改属性时能直接认出旧标签。
  return paragraph ? paragraph.create(null, html) : html
}

// 一个容器节点（doc / blockquote / list_item）的子块挨个过一遍：
// 样式标签 → 记住属性；紧接着的段落/标题 → 上装饰。
function decorateChildren(parent, parentPos, decos) {
  let pending = null
  let offset = 0
  // doc 自己没有起始标记，子块位置就是 content 偏移；其它容器的内容从 pos+1 开始。
  const base = parent.type.name === 'doc' ? parentPos : parentPos + 1
  parent.forEach((child) => {
    const childPos = base + offset
    offset += child.nodeSize
    const raw = styleTagValue(child)
    if (raw != null) {
      const parsed = parseStyleTag(raw)
      if (parsed) {
        pending = parsed
        decos.push(Decoration.node(childPos, childPos + child.nodeSize, { class: 'hm-block-style-tag' }))
        return
      }
    }
    if (!pending) return
    if (child.type.name === 'paragraph' || /^heading/.test(child.type.name)) {
      const cls = classFor(cssOf(pending))
      if (cls) decos.push(Decoration.node(childPos, childPos + child.nodeSize, { class: `hm-block-styled ${cls}` }))
    }
    pending = null
  })
}

export function createBlockStylePlugin() {
  return new Plugin({
    key: new PluginKey('hm-block-style'),
    props: {
      decorations(state) {
        const decos = []
        // 顶层子块要单独处理：Node.descendants 只遍历子孙，不含 doc 本身。
        decorateChildren(state.doc, 0, decos)
        state.doc.descendants((node, pos) => {
          if (node.type.name === 'blockquote' || node.type.name === 'list_item' || node.type.name === 'table_cell') {
            decorateChildren(node, pos, decos)
          }
          return true
        })
        return decos.length ? DecorationSet.create(state.doc, decos) : DecorationSet.empty
      }
    }
  })
}

const TARGETS = new Set(['paragraph', 'heading', 'code_block'])

// 右侧属性面板：不给右键用，直接看「光标所在块」——面板自己跟着光标走。
export function blockStyleContextFromSelection(view) {
  if (!view) return null
  const { state } = view
  const $from = state.selection.$from
  let pos = null
  for (let d = $from.depth; d >= 1; d -= 1) {
    const n = $from.node(d)
    if (n && TARGETS.has(n.type.name)) { pos = $from.before(d); break }
  }
  if (pos == null) return null
  let dom = null
  try {
    dom = view.nodeDOM(pos)
  } catch { dom = null }
  if (!(dom instanceof HTMLElement)) return null
  if (dom.classList.contains('hm-block-style-tag') || dom.closest('blockquote')) return null
  return blockStyleContextAt(view, dom)
}

// 右键落在普通段落/标题上时返回 { pos, prevPos, kind, style }。
export function blockStyleContext(target, view) {
  if (!target?.closest) return null
  const dom = target.closest(
    '.ProseMirror p, .ProseMirror h1, .ProseMirror h2, .ProseMirror h3, .ProseMirror h4, .ProseMirror h5, .ProseMirror h6'
  )
  if (!dom) return null
  // 引用块有自己的配色菜单，不再叠一层段落属性；样式标签块本身也不挂。
  if (dom.closest('blockquote') || dom.classList.contains('hm-block-style-tag')) return null
  // 多标签下按块所在 DOM 反查 view。
  view = dom.closest('.ProseMirror')?.__hmView || view
  return blockStyleContextAt(view, dom)
}

// 右侧属性面板用：块 DOM 已知，位置每次重新算（插了/删了标签块会移动）。
export function blockStyleContextAt(view, dom) {
  if (!view || !dom) return null
  const rect = dom.getBoundingClientRect()
  if (rect.width < 1 || rect.height < 1) return null
  const at = view.posAtCoords({ left: rect.left + 6, top: rect.top + rect.height / 2 })
  if (!at) return null
  const $pos = view.state.doc.resolve(at.pos)
  let pos = null
  let node = null
  for (let d = $pos.depth; d >= 1; d -= 1) {
    const n = $pos.node(d)
    if (n && TARGETS.has(n.type.name)) {
      pos = $pos.before(d)
      node = n
      break
    }
  }
  if (pos == null || !node) return null
  const $block = view.state.doc.resolve(pos)
  const parent = $block.parent
  const contentStart = $block.start($block.depth)
  let prev = null
  let prevPos = -1
  let offset = 0
  parent.forEach((child) => {
    const childPos = contentStart + offset
    if (childPos + child.nodeSize === pos) { prev = child; prevPos = childPos }
    offset += child.nodeSize
  })
  const prevRaw = prev ? styleTagValue(prev) : null
  const parsed = prevRaw != null ? parseStyleTag(prevRaw) : null
  return {
    view,
    dom,
    pos,
    prevPos: parsed ? prevPos : null,
    kind: /^heading/.test(node.type.name) ? 'heading' : 'text',
    style: parsed || {}
  }
}

// patch 里值为 '' 表示清空该项。
export function applyBlockStyle(view, context, patch) {
  view = context?.view || view
  if (!view || !context) return false
  const { state } = view
  if (!state.doc.nodeAt(context.pos)) return false
  const style = { ...(context.style || {}), ...patch }
  const tag = buildStyleTag(style)
  const tr = state.tr
  try {
    if (tag == null) {
      if (context.prevPos == null) return false
      const prev = state.doc.nodeAt(context.prevPos)
      if (!prev) return false
      tr.delete(context.prevPos, context.prevPos + prev.nodeSize)
    } else {
      const next = tagNode(state.schema, tag)
      if (!next) return false
      if (context.prevPos != null) {
        const prev = state.doc.nodeAt(context.prevPos)
        if (!prev) return false
        tr.replaceWith(context.prevPos, context.prevPos + prev.nodeSize, next)
      } else {
        tr.insert(context.pos, next)
      }
    }
    view.dispatch(tr.scrollIntoView())
    // 标签块的改动必须登记为用户编辑，否则源同步不会重排 Markdown，
    // 紧接着按 Ctrl+S 会把旧内容写回文件（属性看着在、落盘丢失）。
    try {
      view.dom?.__hmMarkUserEdit?.(6000)
    } catch { /* 标记失败不影响编辑 */ }
    return true
  } catch (err) {
    console.warn('[block-style] 设置失败', err)
    return false
  }
}
