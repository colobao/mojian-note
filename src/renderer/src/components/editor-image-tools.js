// 图片的尺寸/对齐（0.17.1）：统一走右键菜单（Typora 也是右键改图片）。
//
// Markdown 图片是 Crepe 的块级节点 `image-block`，schema 里只有 src/alt/caption，
// 没有尺寸和对齐；HTML 图片则是一行 `<img … style="…">`。两种都接到同一套菜单：
//   · `image-block` 第一次改属性时，整块换成一行 HTML `<img>`（Typora resize 的存法）
//   · 之后（或本来就是 HTML 图片）只改这一行里的 style
// 位置一旦确定就是稳定的：两种节点 nodeSize 都是 1，替换不会移动后续内容。
//
// 注：曾经做过"悬停出现的小工具条"，它会往 Crepe 的 Vue 节点视图里插 DOM，和
// 块装饰插件叠加后互相触发重渲染（整页白屏），已移除。
import { fireToast } from '../ui.js'

// 这里的改动是程序化事务（不在输入路径上），必须登记成用户编辑，
// 否则源同步不会重排 Markdown，Ctrl+S 会把旧内容写回文件。
const markRichEdit = (view) => {
  try {
    view?.dom?.__hmMarkUserEdit?.(6000)
  } catch { /* 标记失败不影响编辑 */ }
}

const IMG_ONLY_RE = /^\s*<img\b[^>]*>\s*$/i

export function isHtmlImage(value) {
  return IMG_ONLY_RE.test(value || '')
}

function styleOf(value) {
  const m = /style\s*=\s*"([^"]*)"/i.exec(value || '')
  return m ? m[1] : ''
}

export function imageStyleState(value) {
  const css = styleOf(value)
  const w = /(?:^|;)\s*width\s*:\s*([^;"]+)/i.exec(css)
  const ml = /(?:^|;)\s*margin-left\s*:\s*([^;"]+)/i.exec(css)
  const mr = /(?:^|;)\s*margin-right\s*:\s*([^;"]+)/i.exec(css)
  let align = 'left'
  if (/auto/i.test(ml?.[1] || '') && /auto/i.test(mr?.[1] || '')) align = 'center'
  else if (/auto/i.test(ml?.[1] || '')) align = 'right'
  return { width: w ? w[1].trim() : '', align }
}

const alignCss = (align) => {
  if (align === 'center') return 'margin-left:auto;margin-right:auto;'
  if (align === 'right') return 'margin-left:auto;margin-right:0;'
  return 'margin-left:0;margin-right:auto;'
}

const escapeAttr = (s) => String(s || '').replace(/"/g, '&quot;')

// <img> 一行里写回 width / 对齐，其它属性原样保留。
export function withImageStyle(value, { width, align }) {
  const state = imageStyleState(value)
  const nextWidth = width ?? state.width ?? ''
  const nextAlign = align ?? state.align ?? 'left'
  const cssParts = []
  if (nextWidth) cssParts.push(`width:${nextWidth}`)
  cssParts.push('display:block', ...alignCss(nextAlign).split(';').filter(Boolean))
  const style = cssParts.join(';') + ';'
  return /style\s*=\s*"/i.test(value)
    ? value.replace(/style\s*=\s*"[^"]*"/i, `style="${style}"`)
    : value.replace(/^(\s*<img\b)/i, `$1 style="${style}"`)
}

export function imageMarkdownToHtml(node, { width, align }) {
  const src = escapeAttr(node.attrs?.src)
  const alt = escapeAttr(node.attrs?.alt || node.attrs?.caption || '')
  const title = node.attrs?.title ? ` title="${escapeAttr(node.attrs.title)}"` : ''
  const w = width || '100%'
  return `<img src="${src}" alt="${alt}"${title} style="width:${w};display:block;${alignCss(align || 'left')}">`
}

// —— 右键菜单里的图片尺寸/对齐 ——
export const IMAGE_WIDTH_CHOICES = [['100%', '100%'], ['75%', '75%'], ['50%', '50%'], ['25%', '25%'], ['auto', '原始']]
export const IMAGE_ALIGN_CHOICES = [['left', '左'], ['center', '中'], ['right', '右']]

export function imageStyleContext(target, view) {
  if (!target?.closest) return null
  const img = target.closest('img')
  if (!img) return null
  // 多标签下每个标签页都有自己的 view，按图片所在 DOM 反查，别用全局 viewRef。
  view = img.closest('.ProseMirror')?.__hmView || view
  if (!view || !view.dom?.contains(img)) return null
  const htmlBlock = img.closest('[data-type="html"]')
  const mdBlock = img.closest('.milkdown-image-block')
  if (!htmlBlock && !mdBlock) return null
  const pos = htmlBlock ? htmlStylePos(view, htmlBlock) : imagePos(view, img)
  if (pos == null) return null
  const node = view.state.doc.nodeAt(pos)
  if (!node) return null
  const state = node.type.name === 'html' ? imageStyleState(node.attrs?.value || '') : { width: '', align: 'left' }
  return {
    view,
    pos,
    kind: node.type.name === 'image-block' ? 'md' : 'html',
    width: state.width || '',
    align: state.align || 'left'
  }
}

// 按位置改属性：节点被替换后位置不变，所以可以连续点宽度和对齐。
export function applyImageStyle(view, context, patch) {
  view = context?.view || view
  if (!view || !context || typeof context.pos !== 'number') return false
  const { state } = view
  const node = state.doc.nodeAt(context.pos)
  if (!node) return false
  const style = { width: context.width || '100%', align: context.align || 'left', ...patch }
  try {
    if (node.type.name === 'image-block') {
      const htmlType = state.schema.nodes.html
      if (!htmlType) return false
      const html = htmlType.create({ value: imageMarkdownToHtml(node, style) })
      view.dispatch(state.tr.replaceWith(context.pos, context.pos + node.nodeSize, html))
      markRichEdit(view)
      fireToast('已改为可调尺寸的图片（Markdown 里是一行 HTML）')
      return true
    }
    if (node.type.name === 'html') {
      const next = withImageStyle(String(node.attrs?.value || ''), patch)
      view.dispatch(state.tr.setNodeMarkup(context.pos, undefined, { ...node.attrs, value: next }))
      markRichEdit(view)
      return true
    }
  } catch (err) {
    console.warn('[image-tools] 设置失败', err)
  }
  return false
}

function imagePos(view, img) {
  const doc = view?.state?.doc
  if (!doc) return null
  const isImg = (p) => p >= 0 && doc.nodeAt(p)?.type.name === 'image-block'
  try {
    const r = img.getBoundingClientRect()
    const at = view.posAtCoords({ left: r.left + Math.min(8, r.width / 2), top: r.top + Math.min(8, r.height / 2) })
    if (at) {
      if (isImg(at.pos)) return at.pos
      for (const p of [at.pos - 1, at.pos + 1]) if (isImg(p)) return p
    }
  } catch { /* 落到下面 */ }
  const name = decodeURIComponent((img.currentSrc || img.src || '').split('/').pop() || '')
  let hit = null
  if (name) {
    doc.descendants((node, pos) => {
      if (hit != null) return false
      if (node.type.name !== 'image-block') return true
      const src = String(node.attrs?.src || '')
      if (src === name || src.split('/').pop() === name) { hit = pos; return false }
      return true
    })
  }
  return hit
}

function htmlStylePos(view, block) {
  try {
    const base = view.posAtDOM(block, 0)
    for (const p of [base, base - 1, base + 1]) {
      if (view.state.doc.nodeAt(p)?.type.name === 'html') return p
    }
  } catch { /* 不在本文档里 */ }
  const value = block.getAttribute('data-value')
  let hit = null
  view.state.doc.descendants((node, pos) => {
    if (hit != null) return false
    if (node.type.name === 'html' && node.attrs?.value === value) { hit = pos; return false }
    return true
  })
  return hit
}
