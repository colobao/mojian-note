// 引用块背景色（0.17.0）。Markdown 的 blockquote 没有颜色属性，写微数据又会污染
// 正文，所以在引用块里加一个「标记段」：单独一段 `::: note` / `::: tip` /
// `::: important` / `::: warning` / `::: caution`。（不用 `[!TIP]` 那种方括号写法
// ——remark 存盘时会给 `[` 补转义，文件里变成 `\[!TIP]`，既难看又难读。）
//
//   > ::: tip
//   >
//   > 这段话会有浅青底 + 左侧色条
//
// 标记自成一整段（不靠硬换行），所以 Markdown 干净、也没有行尾空格；编辑器里
// 这一整段被 ProseMirror 装饰隐藏，只留配色。不想要颜色时选「默认」删掉标记段。
import { Plugin, PluginKey } from '@milkdown/prose/state'
import { Decoration, DecorationSet } from '@milkdown/prose/view'

export const QUOTE_COLORS = [
  ['note', '备注'],
  ['tip', '提示'],
  ['important', '重要'],
  ['warning', '警告'],
  ['caution', '危险']
]

const markerText = (kind) => `::: ${kind}`

const MARK_RE = /^:::\s*(note|tip|important|warning|caution)\s*$/i

// 引用块里的标记段：{ kind, index, node } —— 只认「整段就是标记」的段落。
const markerOf = (node) => {
  if (!node || node.type.name !== 'blockquote') return null
  let found = null
  node.forEach((child, offset, index) => {
    if (found || index > 0) return
    if (!child.isTextblock) return
    const text = child.textBetween(0, child.content.size, ' ').trim()
    const m = MARK_RE.exec(text)
    if (m) found = { kind: m[1].toLowerCase(), index, offset, node: child }
  })
  return found
}

export function createQuoteColorPlugin() {
  return new Plugin({
    key: new PluginKey('hm-quote-colors'),
    props: {
      decorations(state) {
        const decos = []
        state.doc.descendants((node, pos) => {
          if (node.type.name !== 'blockquote') return true
          const mark = markerOf(node)
          if (!mark) return false
          decos.push(Decoration.node(pos, pos + node.nodeSize, { class: `hm-quote hm-quote-${mark.kind}` }))
          // 标记段本身（blockquote 内容从 pos+1 开始）整段隐藏。
          const from = pos + 1 + mark.offset
          decos.push(Decoration.node(from, from + mark.node.nodeSize, { class: 'hm-quote-mark' }))
          return false
        })
        return decos.length ? DecorationSet.create(state.doc, decos) : DecorationSet.empty
      }
    }
  })
}

// 右键落在引用块里时返回 { pos, kind }，否则 null。
export function quoteMenuContext(target, view) {
  const quote = target?.closest?.('blockquote')
  if (!quote) return null
  // 多标签下按引用块所在 DOM 反查 view。
  view = quote.closest('.ProseMirror')?.__hmView || view
  if (!view) return null
  const rect = quote.getBoundingClientRect()
  if (rect.width < 1 || rect.height < 1) return null
  const at = view.posAtCoords({ left: rect.left + 6, top: rect.top + rect.height / 2 })
  if (!at) return null
  const $pos = view.state.doc.resolve(at.pos)
  let pos = null
  for (let d = $pos.depth; d >= 1; d -= 1) {
    if ($pos.node(d).type.name === 'blockquote') { pos = $pos.before(d); break }
  }
  if (pos == null) return null
  const node = view.state.doc.nodeAt(pos)
  if (!node || node.type.name !== 'blockquote') return null
  const mark = markerOf(node)
  return { view, pos, kind: mark?.kind || null }
}

// kind === null 表示恢复默认（删掉标记段）。
export function applyQuoteColor(view, context, kind) {
  view = context?.view || view
  if (!view || !context) return false
  const { state } = view
  const node = state.doc.nodeAt(context.pos)
  if (!node || node.type.name !== 'blockquote') return false
  const mark = markerOf(node)
  const tr = state.tr
  try {
    if (mark) {
      const from = context.pos + 1 + mark.offset
      const to = from + mark.node.nodeSize
      if (!kind) {
        // 只剩标记段（引用块本来就没内容）时留一个空段，免得引用块变成空壳。
        if (node.childCount > 1) tr.delete(from, to)
        else tr.delete(from + 1, to - 1)
      } else {
        const para = mark.node.type.create(mark.node.attrs, state.schema.text(markerText(kind)))
        tr.replaceWith(from, to, para)
      }
    } else if (kind) {
      const paragraph = state.schema.nodes.paragraph
      if (!paragraph) return false
      tr.insert(context.pos + 1, paragraph.create(null, state.schema.text(markerText(kind))))
    } else {
      return false
    }
    view.dispatch(tr.scrollIntoView())
    try {
      view.dom?.__hmMarkUserEdit?.(6000)
    } catch { /* 标记失败不影响编辑 */ }
    return true
  } catch (err) {
    console.warn('[quote-colors] 设置失败', err)
    return false
  }
}

