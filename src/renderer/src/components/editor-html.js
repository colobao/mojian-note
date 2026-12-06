// Raw-HTML rendering for Milkdown's `html` node + block-type conversion.
import { loadKatex } from '../lib/katex-lazy.js'
import { convertHtmlSpans } from './editor-html-span.js'
import { parseStyleTag } from './editor-block-style.js'

// Tags we render as real DOM instead of escaped source. Split into block vs
// inline so the node view returns the right wrapper element (a block <div> or an
// inline <span>) — Milkdown's `html` node is an inline atom, so an inline
// fragment must render inline to sit inside a paragraph (issue #14).
const BLOCK_TAGS =
  'table|thead|tbody|tfoot|tr|td|th|div|details|summary|figure|figcaption|section|article|dl|center|blockquote|pre|hr|ul|ol|li|h1|h2|h3|h4|h5|h6|p|form|fieldset|nav|header|footer|main|aside|video|audio|iframe'
// Safe inline tags (formatting/semantic). Anything not here (object/embed,
// unknown tags, …) falls back to escaped-text so it can't run or break layout.
const INLINE_TAGS =
  'img|span|mark|sub|sup|kbd|u|ins|del|abbr|small|font|cite|q|samp|var|time|b|i|strong|em|a|bdo|bdi|ruby|rt|rp|label|dfn|big|tt|s|strike'

const BLOCK_RE = new RegExp(`^\\s*<(${BLOCK_TAGS})[\\s/>]`, 'i')
const INLINE_RE = new RegExp(`^\\s*<(${INLINE_TAGS})[\\s/>]`, 'i')

// A lone <img> stands as its own block (Typora-style resize writes exactly this
// line), so it gets a block wrapper. The wrapper plus the surrounding paragraph
// must not contribute a line box, otherwise the picture leaves a blank strip
// below it (handled in app.css).
const isStandaloneImage = (value) => /^\s*<img\b[^>]*>\s*$/i.test(value || '')

// `$$…$$` first (display), then single-line `$…$`. Currency-like prose ("花了他
// $5 和 $6") only matches when BOTH dollars sit on the same line with no `$`
// between — the same heuristic the GFM math inline node lives with.
const MATH_TEXT_RE = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g

// Replace every math run in a text node with a rendered KaTeX span. KaTeX's
// default HTML+MathML output matches what the GFM math inline node view uses,
// so table-cell formulas look identical to paragraph math. Render failures
// (unknown macros) leave the literal text in place rather than erroring.
const renderMathTextNodes = (root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.nodeValue && node.nodeValue.includes('$')
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP
  })
  const targets = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) targets.push(node)
  targets.forEach((textNode) => {
    const text = textNode.nodeValue
    MATH_TEXT_RE.lastIndex = 0
    if (!MATH_TEXT_RE.test(text)) return
    MATH_TEXT_RE.lastIndex = 0
    const matches = []
    let match
    while ((match = MATH_TEXT_RE.exec(text))) {
      const display = match[1] != null
      const latex = (display ? match[1] : match[2] || '').trim()
      if (latex) matches.push({ index: match.index, end: match.index + match[0].length, latex, display })
    }
    if (!matches.length) return
    // KaTeX is lazy-loaded (P8). The raw `$…$` text stays visible until the
    // chunk resolves, then each run is materialized in one pass. The node view
    // reports ignoreMutation, so filling after it returned is safe; a detached
    // text node (view rebuilt meanwhile) is skipped.
    loadKatex().then((katex) => {
      if (!textNode.isConnected) return
      const fragment = document.createDocumentFragment()
      let cursor = 0
      for (const m of matches) {
        let span = null
        try {
          span = document.createElement('span')
          span.className = 'hm-html-block-math'
          span.innerHTML = katex.renderToString(m.latex, {
            throwOnError: false,
            displayMode: m.display
          })
        } catch {
          span = null
        }
        if (!span) continue
        if (m.index > cursor) fragment.appendChild(document.createTextNode(text.slice(cursor, m.index)))
        fragment.appendChild(span)
        cursor = m.end
      }
      if (cursor > 0) {
        if (cursor < text.length) fragment.appendChild(document.createTextNode(text.slice(cursor)))
        textNode.replaceWith(fragment)
      }
    }).catch(() => {
      /* KaTeX unavailable — the literal $…$ text remains, which round-trips fine */
    })
  })
}

const renderMathInHtmlBlock = (dom) => {
  dom.querySelectorAll('td, th, p, li, figcaption, summary').forEach((cell) => {
    renderMathTextNodes(cell)
  })
}

// Strip <script>/<style> and inline event handlers so rendering local HTML can't
// run code. Tables/fragments parse correctly inside a <template>.
//
// Memoized by the raw HTML string: an html node's attrs.value is immutable (it
// round-trips unchanged on save), but the node view is reconstructed whenever
// ProseMirror re-renders it (decoration/selection changes). Re-parsing +
// sweeping every attribute each time is wasteful on a doc with many raw-HTML
// tables — the cache returns the sanitized string instantly. Capped (FIFO) so a
// pathological variety of fragments can't grow it without bound.
const SANITIZE_CACHE = new Map()
const SANITIZE_CACHE_MAX = 256
function sanitizeHtml(html) {
  const cached = SANITIZE_CACHE.get(html)
  if (cached !== undefined) return cached
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  tpl.content.querySelectorAll('script, style').forEach((el) => el.remove())
  sanitizeMedia(tpl.content)
  tpl.content.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name)
      else if (/^(href|src)$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name)
      }
    }
  })
  const out = tpl.innerHTML
  if (SANITIZE_CACHE.size >= SANITIZE_CACHE_MAX) {
    SANITIZE_CACHE.delete(SANITIZE_CACHE.keys().next().value)
  }
  SANITIZE_CACHE.set(html, out)
  return out
}

// Video / audio / iframe embeds (Typora-style `<video src="a.mp4">`). Display
// only — the saved Markdown keeps the authored HTML.
// - <video>/<audio> always get native controls (otherwise there is no way to
//   start playback inside the editor) and load metadata only, never autoplay.
// - <iframe> is kept only for an https:// src and is always sandboxed, so an
//   embedded player (Bilibili, YouTube…) can run its own scripts but cannot
//   reach the app or navigate the window.
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-presentation allow-popups'
function sanitizeMedia(root) {
  root.querySelectorAll('video, audio').forEach((el) => {
    // 0.16.3 — 播放器工具条可以关掉控件：作者显式写 controls="false" 时尊重它，
    // 其余情况仍然强制加控件（否则编辑器里根本没法起播）。
    if (String(el.getAttribute('controls')).toLowerCase() === 'false') el.removeAttribute('controls')
    else el.setAttribute('controls', '')
    el.removeAttribute('autoplay')
    if (!el.hasAttribute('preload')) el.setAttribute('preload', 'metadata')
  })
  root.querySelectorAll('iframe').forEach((el) => {
    let src = (el.getAttribute('src') || '').trim()
    if (src.startsWith('//')) src = `https:${src}`
    if (!/^https:\/\//i.test(src)) {
      el.remove()
      return
    }
    el.setAttribute('src', src)
    el.removeAttribute('srcdoc')
    el.setAttribute('sandbox', IFRAME_SANDBOX)
    el.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
    el.setAttribute('allow', 'fullscreen; picture-in-picture; encrypted-media')
    el.setAttribute('allowfullscreen', '')
  })
}

const MEDIA_RE = /<(video|audio|iframe)\b/i
// Clicks on a player's controls belong to the player, not ProseMirror (which
// would turn the mousedown into a node selection and swallow the click).
const MEDIA_TARGET = 'video, audio, iframe'

// ProseMirror node view for Milkdown's `html` node. Renders recognized HTML as
// real DOM (block tags → a block <div>, inline tags → an inline <span>); leaves
// unsafe/unknown html nodes to the default escaped-text rendering. The node is
// an atom (no editable content), so we ignore inner DOM mutations — the original
// HTML round-trips through attrs.value when saving.
export function renderHtmlNodeView(node, view, getPos) {
  const value = node.attrs?.value || ''
  // 0.17.1 — 块属性标签：<div data-hm-style="…"></div> 只存属性，不渲染任何东西。
  if (parseStyleTag(value)) {
    const tag = document.createElement('div')
    tag.className = 'hm-block-style-tag'
    tag.setAttribute('data-type', 'html')
    tag.setAttribute('data-value', value)
    tag.contentEditable = 'false'
    return { dom: tag, ignoreMutation: () => true }
  }
  const svg = SVG_RE.test(value) ? svgImageSrc(value) : null
  if (svg) return renderSvgNodeView(value, svg, view, getPos)
  const isBlock = BLOCK_RE.test(value) || isStandaloneImage(value)
  const isInline = !isBlock && INLINE_RE.test(value)
  if (!isBlock && !isInline) {
    // Not something we render — mimic the default: escaped text in a span.
    const span = document.createElement('span')
    span.setAttribute('data-type', 'html')
    // Milkdown's parseDOM rule reads the value back from `data-value` when
    // ProseMirror re-reads this DOM (IME, a selection typed over): without
    // it the node came back as an empty html node, which has no Markdown.
    span.setAttribute('data-value', value)
    span.textContent = value
    return { dom: span, ignoreMutation: () => true }
  }
  const dom = document.createElement(isBlock ? 'div' : 'span')
  const hasTable = isBlock && /<table\b/i.test(value)
  dom.className = isBlock
    ? `hm-html-block${hasTable ? ' hm-html-table-block' : ''}`
    : 'hm-html-inline'
  dom.setAttribute('data-type', 'html')
  dom.setAttribute('data-value', value)
  dom.contentEditable = 'false'
  dom.innerHTML = sanitizeHtml(value)
  // Raw-HTML table blocks carry formulas as literal `$x_1$` text — most MD
  // editors render math inside HTML tables, so materialize each `$…$` /
  // `$$…$$` run into KaTeX HTML at node-view build time. Render-only: the
  // node still round-trips the original bytes through attrs.value, so the
  // saved Markdown is untouched.
  if (isBlock && hasTable) renderMathInHtmlBlock(dom)
  if (isBlock && MEDIA_RE.test(value)) {
    dom.classList.add('hm-html-media-block')
    mountMediaPlayer(dom, value)
    mountMediaTools(dom, value, view, getPos)
    return {
      dom,
      ignoreMutation: () => true,
      stopEvent: (event) =>
        Boolean(event.target?.closest?.(MEDIA_TARGET)) ||
        Boolean(event.target?.closest?.('.hm-media-tools')) ||
        Boolean(event.target?.closest?.('.hm-media-controls'))
    }
  }
  return { dom, ignoreMutation: () => true, stopEvent: () => false }
}

// 0.16.3 — 自绘播放条。Chromium 的原生 <video> 控件在深色/圆角版式里像一块
// 系统件（灰底胶囊、按钮位置随系统变），所以编辑器里关掉原生控件、画一条和
// 应用一致的：播放/暂停、进度、时间、音量、全屏。Markdown 里仍然保留
// `controls`，导出/别的编辑器打开还是原生控件，不影响保存内容。
const ICON_PLAY = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6c0 .6.7 1 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5C8.7 4.2 8 4.6 8 5.2Z"/></svg>'
const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M7.5 4.5h3.2v15H7.5zM13.3 4.5h3.2v15h-3.2z"/></svg>'
const ICON_VOL = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 9.5h3.4L12 5.4v13.2L7.4 14.5H4zM15.2 8.6a4.6 4.6 0 0 1 0 6.8l-1-1a3.2 3.2 0 0 0 0-4.8zM17.4 6.2a7.8 7.8 0 0 1 0 11.6l-1-1a6.4 6.4 0 0 0 0-9.6z"/></svg>'
const ICON_MUTE = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 9.5h3.4L12 5.4v13.2L7.4 14.5H4zM15.4 9.6l4.2 4.2 1.2-1.2-4.2-4.2zM14.2 12.6l4.2 4.2 1.2-1.2-4.2-4.2z"/></svg>'
const ICON_FULL = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/></svg>'

const fmtTime = (s) => {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const total = Math.floor(s)
  const m = Math.floor(total / 60)
  const sec = total % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

function mountMediaPlayer(dom, value) {
  const media = dom.querySelector('video, audio')
  if (!media) return
  const kind = media.tagName.toLowerCase()
  // 音频继续用原生控件：自绘那一条在浅色排版里反而不如系统件（0.16.4）。
  if (kind !== 'video') return
  // Markdown keeps `controls`; only the editor's rendering swaps in ours.
  media.controls = false
  media.classList.add('hm-media-native')
  if (/\scontrols\s*=\s*"false"/i.test(value)) {
    dom.classList.add('hm-media-controls-off')
    return
  }
  dom.classList.add('hm-media-video-block')

  // 播放条和大播放键要贴在“画面”上，而不是整块上：视频可能只占 75%/50%，
  // 原来绝对定位到块会让控件跑到画面右边的空白里。把宽度挪到一个 frame 上，
  // video 自己吃满 frame，控件就永远和画面对齐（Markdown 里的 width 不动）。
  const styleAttr = media.getAttribute('style') || ''
  const widthMatch = /(?:^|;)\s*width\s*:\s*([^;]+)/i.exec(styleAttr)
  let frame = dom.querySelector(':scope > .hm-media-frame')
  if (!frame) {
    frame = document.createElement('div')
    frame.className = 'hm-media-frame'
    dom.insertBefore(frame, media)
    frame.appendChild(media)
  }
  frame.style.width = widthMatch ? widthMatch[1].trim() : '100%'
  media.style.width = '100%'

  const bar = document.createElement('div')
  bar.className = `hm-media-controls hm-media-controls-${kind}`

  // 暂停时画面正中一个大播放按钮——视频的主体是画面，不是那排小图标。
  const bigPlay = document.createElement('button')
  bigPlay.type = 'button'
  bigPlay.className = 'hm-media-bigplay'
  bigPlay.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6c0 .6.7 1 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5C8.7 4.2 8 4.6 8 5.2Z"/></svg>'
  bigPlay.addEventListener('mousedown', (e) => e.preventDefault())
  bigPlay.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (media.paused) media.play?.().catch(() => {})
    else media.pause?.()
  })
  frame.appendChild(bigPlay)

  const play = document.createElement('button')
  play.type = 'button'
  play.className = 'hm-media-btn hm-media-play'
  play.title = '播放 / 暂停'
  play.innerHTML = ICON_PLAY

  const cur = document.createElement('span')
  cur.className = 'hm-media-time'
  cur.textContent = '0:00'

  const seek = document.createElement('input')
  seek.type = 'range'
  seek.className = 'hm-media-seek'
  seek.min = '0'
  seek.max = '1000'
  seek.step = '1'
  seek.value = '0'
  seek.setAttribute('aria-label', '进度')

  const dur = document.createElement('span')
  dur.className = 'hm-media-time hm-media-dur'
  dur.textContent = '0:00'

  const mute = document.createElement('button')
  mute.type = 'button'
  mute.className = 'hm-media-btn hm-media-mute'
  mute.title = '静音'
  mute.innerHTML = ICON_VOL

  const vol = document.createElement('input')
  vol.type = 'range'
  vol.className = 'hm-media-vol'
  vol.min = '0'
  vol.max = '100'
  vol.step = '1'
  vol.value = '100'
  vol.setAttribute('aria-label', '音量')

  bar.append(play, cur, seek, dur)
  if (kind === 'video') {
    const full = document.createElement('button')
    full.type = 'button'
    full.className = 'hm-media-btn hm-media-full'
    full.title = '全屏'
    full.innerHTML = ICON_FULL
    full.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (document.fullscreenElement) document.exitFullscreen?.()
      else dom.requestFullscreen?.().catch(() => {})
    })
    bar.append(mute, vol, full)
  } else {
    bar.append(mute, vol)
  }

  const syncIcon = () => {
    play.innerHTML = media.paused ? ICON_PLAY : ICON_PAUSE
    // 播放中：中间的大按钮收起来，底部条在没有鼠标时淡出（CSS 用这个类）。
    dom.classList.toggle('is-playing', !media.paused)
  }
  const syncTime = () => {
    const d = media.duration
    cur.textContent = fmtTime(media.currentTime)
    dur.textContent = fmtTime(d)
    if (Number.isFinite(d) && d > 0) seek.value = String(Math.round((media.currentTime / d) * 1000))
  }
  const syncVolume = () => {
    const muted = media.muted || media.volume === 0
    mute.innerHTML = muted ? ICON_MUTE : ICON_VOL
    vol.value = String(Math.round((muted ? 0 : media.volume) * 100))
    mute.classList.toggle('is-off', muted)
  }

  play.addEventListener('mousedown', (e) => e.preventDefault())
  play.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (media.paused) media.play?.().catch(() => {})
    else media.pause?.()
  })
  // Clicking the picture is the other way everybody expects to toggle playback.
  media.addEventListener('click', (e) => {
    e.preventDefault()
    if (media.paused) media.play?.().catch(() => {})
    else media.pause?.()
  })
  seek.addEventListener('mousedown', (e) => e.stopPropagation())
  seek.addEventListener('input', () => {
    const d = media.duration
    if (Number.isFinite(d) && d > 0) media.currentTime = (Number(seek.value) / 1000) * d
  })
  vol.addEventListener('input', () => {
    const v = Number(vol.value)
    media.volume = v / 100
    media.muted = v === 0
    syncVolume()
  })
  mute.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    media.muted = !media.muted
    if (!media.muted && media.volume === 0) media.volume = 1
    syncVolume()
  })
  media.addEventListener('play', syncIcon)
  media.addEventListener('pause', syncIcon)
  media.addEventListener('ended', syncIcon)
  media.addEventListener('timeupdate', syncTime)
  media.addEventListener('loadedmetadata', () => { syncTime(); syncVolume() })
  media.addEventListener('volumechange', syncVolume)
  syncIcon()
  syncVolume()
  if (media.readyState >= 1) syncTime()

  frame.appendChild(bar)
}

// 0.16.3 — 播放器上的小工具条（悬停/点中时出现）：宽度 100% / 75% / 50% / 原始，
// 以及控件开关。改动写回 html atom 的 value（写进 Markdown 的就是这一串），
// 所以刷新、导出、换机器都保持一致。
const MEDIA_WIDTH_RE = /style\s*=\s*"([^"]*)"/i

function mediaWidthOf(value) {
  const m = MEDIA_WIDTH_RE.exec(value)
  if (!m) return ''
  const w = /(?:^|;)\s*width\s*:\s*([\d.]+%|auto)/i.exec(m[1])
  return w ? w[1] : ''
}

// Drop any width (inline style or legacy attribute) so the next one has room.
function withoutMediaWidth(value) {
  return value
    .replace(/\s*style\s*=\s*"([^"]*)"/gi, (all, css) => {
      const rest = css
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s && !/^width\s*:/i.test(s))
        .join('; ')
      return rest ? ` style="${rest}"` : ''
    })
    .replace(/\swidth\s*=\s*"[^"]*"/gi, '')
}

function withMediaWidth(value, width) {
  const base = withoutMediaWidth(value)
  if (!width) return base
  return base.replace(/^<([a-z]+)/i, `<$1 style="width:${width}"`)
}

function withMediaControls(value, show) {
  const base = value.replace(/\scontrols\s*=\s*"false"/gi, '')
  if (show) return base
  return base.replace(/^<([a-z]+)/i, `<$1 controls="false"`)
}

function mountMediaTools(dom, value, view, getPos) {
  const kind = /<video\b/i.test(value) ? 'video' : 'audio'
  const bar = document.createElement('div')
  bar.className = 'hm-media-tools'
  bar.contentEditable = 'false'

  const apply = (next) => {
    const pos = typeof getPos === 'function' ? getPos() : null
    if (typeof pos !== 'number') return
    const node = view.state.doc.nodeAt(pos)
    if (!node) return
    view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, value: next }))
  }

  if (kind === 'video') {
    const current = mediaWidthOf(value)
    const label = document.createElement('span')
    label.className = 'hm-media-tools-label'
    label.textContent = '宽度'
    bar.appendChild(label)
    const group = document.createElement('div')
    group.className = 'hm-media-tools-group'
    for (const [text, width] of [['100%', '100%'], ['75%', '75%'], ['50%', '50%'], ['原始', 'auto']]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `hm-media-tool${current === width ? ' active' : ''}`
      btn.textContent = text
      btn.title = width === 'auto' ? '按视频原始尺寸显示（不超过栏宽）' : `宽度 ${text}`
      btn.addEventListener('mousedown', (e) => e.preventDefault())
      btn.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        apply(withMediaWidth(value, width))
      })
      group.appendChild(btn)
    }
    bar.appendChild(group)
  }

  const controlsBtn = document.createElement('button')
  controlsBtn.type = 'button'
  const controlsHidden = /controls\s*=\s*"false"/i.test(value)
  controlsBtn.className = `hm-media-tool hm-media-tool-controls${controlsHidden ? '' : ' active'}`
  controlsBtn.textContent = controlsHidden ? '显示控件' : '隐藏控件'
  controlsBtn.title = controlsHidden ? '显示播放控件' : '隐藏播放控件（只显示画面）'
  controlsBtn.addEventListener('mousedown', (e) => e.preventDefault())
  controlsBtn.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    apply(withMediaControls(value, controlsHidden))
  })
  bar.appendChild(controlsBtn)
  // 工具条也贴到画面上（视频可能是 75%/50% 宽，挂在块上会飘到右边空白里）。
  ;(dom.querySelector(':scope > .hm-media-frame') || dom).appendChild(bar)
}

// Inline `<svg>…</svg>` (issue #162; AI tools hand out diagrams as SVG
// source). Rendered as an <img> of the same markup, not as live DOM: inside an
// image the SVG runs no script, and its <style> rules and ids stay inside it
// (two AI diagrams both using `id="g"` for a gradient would otherwise paint
// each other's fills, and a <style> would restyle the whole page). The
// lightbox and PDF/HTML export take it like any image. Display only — the
// node keeps the authored bytes in attrs.value.
const SVG_RE = /^\s*<svg[\s>][\s\S]*<\/svg>\s*$/i
const SVG_CACHE = new Map()
const SVG_NS = 'http://www.w3.org/2000/svg'
// The document font, for text the SVG does not give a font: inline in a page
// it would inherit the paragraph font, inside an image it gets the browser
// default serif.
const editorFontFamily = () => {
  const host = document.querySelector('.milkdown .ProseMirror') || document.body
  return getComputedStyle(host).fontFamily || 'sans-serif'
}
// The size an SVG draws at by itself, in CSS px: width/height (px or
// unitless; one of them + the viewBox ratio), else the viewBox. null = no
// fixed size (a percentage or other unit, or neither) — the caller lets it
// fill the line.
function intrinsicSvgSize(svg) {
  const length = (name) => {
    const m = String(svg.getAttribute(name) || '').trim().match(/^(\d+(?:\.\d+)?)(?:px)?$/i)
    return m && Number(m[1]) > 0 ? Number(m[1]) : null
  }
  const box = String(svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number)
  const ratio = box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0 ? box[3] / box[2] : null
  let width = length('width')
  let height = length('height')
  if (width && !height && ratio) height = width * ratio
  if (height && !width && ratio) width = height / ratio
  if (!width && !height && ratio && !svg.hasAttribute('width') && !svg.hasAttribute('height')) {
    width = box[2]
    height = box[3]
  }
  return width && height ? { width, height } : null
}

// A ```svg code block's text (#166) → the same image #162 uses, or null when
// it is not one <svg> element. A file's XML declaration, doctype and
// comments around the element are allowed (what an .svg file starts with).
const SVG_PROLOG_RE = /^\s*(?:(?:<\?xml[\s\S]*?\?>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->)\s*)*/i
const SVG_EPILOG_RE = /(?:\s*<!--[\s\S]*?-->)*\s*$/
export function svgCodeImage(code) {
  const value = String(code || '').replace(SVG_PROLOG_RE, '').replace(SVG_EPILOG_RE, '')
  if (!SVG_RE.test(value)) return null
  return svgImageSrc(value)
}

function svgImageSrc(value) {
  const font = editorFontFamily()
  const key = `${font}\n${value}`
  if (SVG_CACHE.has(key)) return SVG_CACHE.get(key)
  let out = null
  const tpl = document.createElement('template')
  tpl.innerHTML = value.trim()
  const nodes = [...tpl.content.childNodes].filter((n) => n.nodeType !== Node.TEXT_NODE || n.nodeValue.trim())
  const svg = nodes.length === 1 ? nodes[0] : null
  if (svg && svg.namespaceURI === SVG_NS && svg.localName === 'svg') {
    svg.querySelectorAll('script').forEach((el) => el.remove())
    if (!svg.hasAttribute('font-family') && !/font(-family)?\s*:/i.test(svg.getAttribute('style') || '')) {
      svg.setAttribute('font-family', font)
    }
    const hasSize = svg.hasAttribute('width')
    const size = intrinsicSvgSize(svg)
    const markup = new XMLSerializer().serializeToString(svg)
    out = { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`, hasSize, width: size?.width || null, height: size?.height || null }
  }
  if (SVG_CACHE.size >= SANITIZE_CACHE_MAX) SVG_CACHE.delete(SVG_CACHE.keys().next().value)
  SVG_CACHE.set(key, out)
  return out
}
function renderSvgNodeView(value, svg, view, getPos) {
  // Alone in its paragraph (an HTML block) it is a block figure; next to text
  // it sits in the line like an icon.
  let alone = false
  try {
    const pos = typeof getPos === 'function' ? getPos() : null
    if (Number.isFinite(pos)) alone = view.state.doc.resolve(pos).parent.childCount === 1
  } catch { /* view not ready: inline */ }
  const dom = document.createElement('span')
  dom.className = `hm-html-svg${alone ? ' hm-html-svg-block' : ''}${svg.hasSize ? '' : ' hm-html-svg-fluid'}`
  dom.setAttribute('data-type', 'html')
  dom.setAttribute('data-value', value)
  dom.contentEditable = 'false'
  const img = document.createElement('img')
  img.src = svg.src
  img.alt = ''
  img.draggable = false
  dom.appendChild(img)
  return { dom, ignoreMutation: () => true, stopEvent: () => false }
}

// HTML void elements (no closing tag) — don't push them on the balance stack.
const VOID_TAGS = new Set([
  'br', 'img', 'hr', 'input', 'wbr', 'meta', 'link', 'area', 'base',
  'col', 'embed', 'source', 'track', 'param'
])

// Does a raw HTML fragment have all its tags closed? Used to decide when a run of
// inline-HTML nodes forms one complete, renderable fragment (so `<span>红字</span>`
// becomes a single node instead of open / text / close).
function isBalancedFragment(s) {
  const re = /<\/?([a-zA-Z][\w-]*)([^>]*)>/g
  const stack = []
  let m
  while ((m = re.exec(s)) !== null) {
    const tag = m[1].toLowerCase()
    const closing = m[0].charAt(1) === '/'
    const selfClosing = /\/\s*$/.test(m[2])
    if (closing) {
      if (stack[stack.length - 1] !== tag) return false
      stack.pop()
    } else if (selfClosing || VOID_TAGS.has(tag)) {
      /* void / self-closed: nothing to close */
    } else {
      stack.push(tag)
    }
  }
  return stack.length === 0
}

// An inline `html` node that opens a tag (not a closer, comment, or void tag),
// i.e. the likely start of a `<tag>…</tag>` fragment worth merging.
function isOpeningInlineTag(s) {
  return typeof s === 'string' && /^<[a-zA-Z][\w-]*\b[^>]*>$/.test(s) && !/^<\//.test(s) && !/^<!--/.test(s)
}

// Merge consecutive `html` + `text` mdast siblings that form a balanced inline
// HTML fragment into a single `html` node. Commonmark parses `<span>x</span>`
// as three nodes (open tag / text / close tag); Milkdown turns each into an
// inline atom, so without merging the per-node renderer can't reconstruct the
// span around its text. We only coalesce runs of plain html+text — if markdown
// marks (emphasis, links…) sit inside the HTML we leave it alone (rare, and
// merging would drop their formatting).
function coalesceChildren(node) {
  if (!Array.isArray(node.children)) return
  for (const c of node.children) coalesceChildren(c)
  // Balanced <font>/<span> pairs become editable spans first (their content
  // is merged like any other phrasing content, below and inside them).
  // Only inside phrasing content: at block level a `<font>` line and a
  // `</font>` line are html blocks around whole paragraphs.
  if (PHRASING_PARENTS.has(node.type)) {
    const converted = convertHtmlSpans(node.children)
    node.children = converted.children
    for (const span of converted.spans) mergeInlineHtmlRuns(span)
  }
  mergeInlineHtmlRuns(node)
}

const PHRASING_PARENTS = new Set(['paragraph', 'heading', 'tableCell', 'emphasis', 'strong', 'delete', 'link', 'linkReference', 'highlight'])

function mergeInlineHtmlRuns(node) {
  const kids = node.children
  const next = []
  let i = 0
  while (i < kids.length) {
    const c = kids[i]
    if (c.type === 'html' && isOpeningInlineTag(c.value)) {
      let raw = ''
      let j = i
      let balanced = false
      while (j < kids.length) {
        const k = kids[j]
        if (k.type !== 'html' && k.type !== 'text') break
        raw += k.value
        j += 1
        if (isBalancedFragment(raw)) {
          balanced = true
          break
        }
      }
      if (balanced && j > i + 1) {
        next.push({ type: 'html', value: raw })
        i = j
        continue
      }
    }
    next.push(c)
    i += 1
  }
  node.children = next
}

// A remark plugin (parse side) that merges fragmented inline HTML into whole
// fragments so the node view can render them. Registered in Editor.jsx.
export function remarkMergeInlineHtml() {
  return (tree) => {
    coalesceChildren(tree)
    return tree
  }
}

// Convert the block containing the cursor to a different type. Operates on the
// textblock the selection actually sits in and commits through the view so
// ProseMirror's state stays in sync.
export function convertBlock(view, typeName, attrs = {}, targetPos = null) {
  const { state } = view
  const { schema, selection } = state

  const targetType = schema.nodes[typeName]
  if (!targetType) return false

  let node = null
  let pos = null
  if (Number.isFinite(targetPos)) {
    const safePos = Math.max(0, Math.min(targetPos, state.doc.content.size))
    const $target = state.doc.resolve(safePos)
    let depth = $target.depth
    while (depth > 0 && !$target.node(depth).isTextblock) depth--
    if (depth > 0 && $target.node(depth).isTextblock) {
      node = $target.node(depth)
      pos = $target.before(depth)
    } else if ($target.nodeAfter?.isTextblock) {
      node = $target.nodeAfter
      pos = safePos
    } else if ($target.nodeBefore?.isTextblock) {
      node = $target.nodeBefore
      pos = safePos - node.nodeSize
    }
  } else {
    const { $from } = selection
    let depth = $from.depth
    while (depth > 0 && !$from.node(depth).isTextblock) depth--
    if (depth > 0 && $from.node(depth).isTextblock) {
      node = $from.node(depth)
      pos = $from.before(depth)
    }
  }
  if (!node || !Number.isFinite(pos)) return false

  // No-op if it's already exactly what we'd convert to.
  if (node.type.name === typeName) {
    if (typeName === 'heading' && node.attrs.level === attrs.level) return false
    if (typeName === 'paragraph') return false
  }

  const transaction = state.tr.setNodeMarkup(pos, targetType, attrs)
  if (!transaction.docChanged) return false
  view.dispatch(transaction)
  return true
}

