import { TextSelection, NodeSelection } from '@milkdown/prose/state'
import { Slice } from '@milkdown/prose/model'
import { commandsCtx, remarkCtx, serializerCtx, parserCtx } from '@milkdown/kit/core'
import { toggleMark, wrapIn } from '@milkdown/prose/commands'
import { wrapInList } from '@milkdown/prose/schema-list'
import { replaceAll } from '@milkdown/utils'
import { applyReviewMarkupInView } from './editor-review.js'
import { chooseCodeBlockMountMode } from './editor-codeblock-eager.js'
import { markdownOffsetToPmPos, pmPosToMarkdownOffset, scrollAnchorPairs } from './editor-source-map.js'
import { createPdfSourceFromEditor } from './editor-pdf-content.js'
import { suspendHeadingFolds } from './editor-heading-fold.js'
import { applyHighlightInView, toggleHighlightCommand } from './editor-highlight.js'
import { codeMirrorSelectionInfo } from './editor-codemirror-selection.js'
import {
  emphasisSchema,
  inlineCodeSchema,
  strongSchema
} from '@milkdown/kit/preset/commonmark'
import { strikethroughSchema } from '@milkdown/kit/preset/gfm'
import { toggleLinkCommand } from '@milkdown/kit/component/link-tooltip'
import { settleEditorMarkdown } from '../lib/editor-flush-settle.js'
import { generatedScratchMarkdown } from '../markdown-source-preservation.js'
import { insertTableBlock, insertMathBlock as insertMathBlockRunner, insertCodeBlock as insertCodeBlockRunner } from './editor-block-insert.js'

export function createEditorApi({
  viewRef,
  crepe,
  crepeRef,
  lastMarkdownRef,
  canonicalMarkdownRef,
  programmaticReplaceRef,
  serializerStyleHolder,
  hasPendingRichFlush,
  clearPendingRichFlush,
  isLiveDocCommitted = null,
  recordSourceSnapshot = null,
  publishReprint = null,
  canonicalForSource,
  setBlock,
  markUserEdit,
  onStructureChange,
  isDestroyed,
  getT,
  notify,
  reportSourceSyncFailure,
  // Persist a picked image (assets folder / image host) — same persister the
  // paste and drop paths use, so an image inserted from the menu lands exactly
  // where a pasted one does.
  persistImage = null
}) {
  const getPdfSource = async () => {
    const v = viewRef.current
    if (!v) return null
    const codeBlocks = []
    v.state.doc.descendants((node) => {
      if (node.type.name === 'code_block') codeBlocks.push({ text: node.textContent, language: String(node.attrs.language || '') })
    })
    // Folded sections are hidden DOM: show them while the snapshot measures.
    const resumeFolds = suspendHeadingFolds(v)
    try {
      return await createPdfSourceFromEditor(v.dom, { codeBlocks })
    } finally {
      resumeFolds()
    }
  }

  const serializeCurrentDocument = () => {
    try {
      const view = viewRef.current
      if (view) return crepe.editor.ctx.get(serializerCtx)(view.state.doc)
    } catch {
      // Fall through to Crepe's cached serializer snapshot during teardown.
    }
    try {
      return crepe.getMarkdown()
    } catch {
      return ''
    }
  }

  const getMarkdown = () => serializeCurrentDocument()

  const toggleHighlight = () => {
    try {
      crepe.editor.ctx.get(commandsCtx).call(toggleHighlightCommand.key)
    } catch {
      /* editor tearing down */
    }
  }

  // Block insertions shared by the selection toolbar, command palette and
  // keybindings. They reuse the exact runners the slash menu uses
  // (editor-block-insert.js) so every surface inserts the same nodes.
  const runBlockInsert = (runner) => {
    const view = viewRef.current
    if (!view) return false
    try {
      runner(crepe.editor.ctx, view)
      return true
    } catch (err) {
      // A swallowed exception here is exactly what "clicked the menu, nothing
      // happened" looks like, so the cause must reach the console.
      console.error('[block-insert] runner failed', err)
      return false
    }
  }
  const insertTable = () => runBlockInsert(insertTableBlock)
  const insertMathBlock = () => runBlockInsert(insertMathBlockRunner)
  const insertCodeBlock = () => runBlockInsert(insertCodeBlockRunner)

  // Quote / lists / divider. These used to go through the slash menu's Milkdown
  // preset command keys; inside Crepe those keys resolve to nothing, so the call
  // was a silent no-op and the menu entry looked dead. The plain ProseMirror
  // commands below are the same operation the preset wraps, just without the
  // registry indirection.
  const runPm = (command) => {
    const view = viewRef.current
    if (!view) return false
    let ok = false
    try {
      ok = command(view.state, view.dispatch, view)
    } catch (err) {
      console.error('[block-insert] command failed', err)
      return false
    }
    if (!ok) console.warn('[block-insert] command returned false (selection not inside a textblock?)')
    if (ok) view.focus()
    return ok
  }
  const insertQuote = () => {
    const type = viewRef.current?.state.schema.nodes.blockquote
    return type ? runPm(wrapIn(type)) : false
  }
  const insertListOf = (name) => {
    const type = viewRef.current?.state.schema.nodes[name]
    return type ? runPm(wrapInList(type)) : false
  }
  const insertBulletList = () => insertListOf('bullet_list')
  const insertOrderedList = () => insertListOf('ordered_list')
  // A task list is a bullet list whose item carries `checked` (GFM).
  const insertTaskList = () => {
    const view = viewRef.current
    if (!view) return false
    const schema = view.state.schema
    const listType = schema.nodes.bullet_list
    const itemType = schema.nodes.list_item
    if (!listType || !itemType) return false
    if (!runPm(wrapInList(listType))) return false
    const { state } = view
    const { $from } = state.selection
    let depth = $from.depth
    while (depth > 0 && $from.node(depth).type !== itemType) depth--
    if (depth <= 0) return true
    const node = $from.node(depth)
    if (node.attrs && Object.prototype.hasOwnProperty.call(node.attrs, 'checked')) {
      // Crepe 的列表标记是读 attrs 渲染的：只写 checked 会画成普通圆点
      // （0.18.6 实测）。label / listType 一并给上，才出现方框复选框。
      view.dispatch(state.tr.setNodeMarkup($from.before(depth), null, {
        ...node.attrs,
        checked: false,
        label: typeof node.attrs.label === 'string' ? node.attrs.label : '•',
        listType: typeof node.attrs.listType === 'string' ? node.attrs.listType : 'bullet'
      }))
    }
    return true
  }
  // A divider is a top-level hr: insert it after the current block plus a fresh
  // paragraph, because a block node cannot live inside a paragraph.
  const insertDivider = () => {
    const view = viewRef.current
    if (!view) return false
    const schema = view.state.schema
    const hr = schema.nodes.hr
    const paragraph = schema.nodes.paragraph
    if (!hr) {
      console.warn('[block-insert] schema has no hr node')
      return false
    }
    // Append at the very end of the document: an insert position derived from
    // the selection resolved to NaN on an empty block and threw, so the divider
    // never appeared.
    const { state } = view
    const end = state.doc.content.size
    // Build the node through the Markdown parser: a hand-made hr insert did not
    // render in Crepe's schema, while the parsed "---" produces exactly the node
    // the document format expects.
    try {
      const parser = crepe.editor.ctx.get(parserCtx)
      const parsed = parser('---\n\n')
      if (parsed?.content) {
        view.dispatch(state.tr.insert(end, parsed.content).scrollIntoView())
        return true
      }
    } catch (err) {
      console.error('[block-insert] divider parse failed', err)
    }
    let tr = state.tr.insert(end, hr.create())
    if (paragraph) {
      const fill = paragraph.createAndFill()
      if (fill) {
        tr = tr.insert(end + hr.nodeSize, fill)
        const caret = Math.min(end + hr.nodeSize + 1, tr.doc.content.size)
        tr = tr.setSelection(TextSelection.near(tr.doc.resolve(caret)))
      }
    }
    view.dispatch(tr.scrollIntoView())
    return true
  }

  // Insert an image from disk: native picker → the standard image persister
  // (so the file is copied into ./assets like a pasted one) → an image-block
  // node at the caret. This is what 段落 › 插入图片 runs; before it existed
  // images could only arrive by paste or drag, which is why the user
  // "couldn't find the image feature" in the menus.
  //
  // The picker is the MAIN-PROCESS dialog (window.api.pickImages): a menu click
  // is not a renderer file-input gesture, and Chromium drops <input type=file>
  // .click() calls that lack user activation. The input path stays as a fallback
  // for browser builds.
  const insertImageNodes = (sources) => {
    let inserted = 0
    for (const src of sources) {
      const live = viewRef.current
      if (!live || !src) continue
      try {
        const { state } = live
        const blockType = state.schema.nodes['image-block']
        const inlineType = state.schema.nodes.image
        const tr = state.tr
        if (blockType) {
          const node = blockType.create({ src, caption: '', ratio: 1 })
          const $from = state.selection.$from
          const parent = $from.parent
          if (!parent.isTextblock || parent.content.size === 0) {
            tr.replaceWith($from.before($from.depth), $from.after($from.depth), node)
          } else {
            tr.insert($from.after($from.depth), node)
          }
        } else if (inlineType) {
          tr.replaceSelectionWith(inlineType.create({ src, alt: '', title: '' }))
        } else {
          continue
        }
        live.dispatch(tr.scrollIntoView())
        inserted += 1
      } catch {
        /* one bad file must not abort the rest */
      }
    }
    viewRef.current?.focus()
    return inserted > 0
  }

  const persistPickedFile = async (file) => {
    try {
      return persistImage ? await persistImage(file, false) : ''
    } catch {
      return ''
    }
  }

  const insertImageBlock = async () => {
    if (typeof document === 'undefined') return false
    const api = window.api
    if (api?.pickImages) {
      const paths = (await api.pickImages()) || []
      if (!paths.length) return false
      const sources = []
      for (const path of paths) {
        try {
          const bytes = await api.readBinary(path)
          const name = String(path).split(/[\\/]/).pop() || 'image.png'
          const file = new File([bytes], name)
          const src = await persistPickedFile(file)
          if (src) sources.push(src)
        } catch {
          /* skip unreadable file */
        }
      }
      return insertImageNodes(sources)
    }
    if (!viewRef.current) return false
    return new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.multiple = true
      input.style.position = 'fixed'
      input.style.left = '-9999px'
      document.body.appendChild(input)
      const cleanup = () => { try { input.remove() } catch { /* ignore */ } }
      input.addEventListener('change', async () => {
        const files = Array.from(input.files || [])
        cleanup()
        if (!files.length) return resolve(false)
        const sources = []
        for (const file of files) {
          const src = await persistPickedFile(file)
          if (src) sources.push(src)
        }
        resolve(insertImageNodes(sources))
      })
      input.addEventListener('cancel', () => { cleanup(); resolve(false) })
      input.click()
    })
  }

  // Insert audio / video from disk (0.16.2). Same pipeline as images: the
  // native picker hands back paths, each file goes through the image persister
  // (so it is copied into ./assets beside the note and the Markdown keeps a
  // relative path), and the block is inserted the same way a dropped media file
  // is — the Markdown is parsed and the resulting HTML atom placed after the
  // current block, so the editor's html node view renders a real player.
  const MEDIA_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus)$/i

  const insertMediaMarkdown = (markdown) => {
    const live = viewRef.current
    const editor = crepeRef.current?.editor
    if (!live || !editor || !markdown) return false
    try {
      const doc = editor.ctx.get(parserCtx)(markdown)
      if (!doc?.content?.size) return false
      const { $from, empty } = live.state.selection
      const tr = live.state.tr
      if (empty && $from.parent.isTextblock && $from.parent.content.size === 0) {
        tr.replaceSelection(new Slice(doc.content, 0, 0))
      } else {
        tr.insert($from.depth ? $from.after(1) : $from.pos, doc.content)
      }
      live.dispatch(tr.scrollIntoView())
      live.focus()
      return true
    } catch {
      return false
    }
  }

  const insertMediaBlock = async (kind = 'video') => {
    if (typeof document === 'undefined') return false
    const api = window.api
    if (!api?.pickMedia) return false
    const paths = (await api.pickMedia(kind)) || []
    if (!paths.length) return false
    const blocks = []
    for (const path of paths) {
      try {
        const bytes = await api.readBinary(path)
        const name = String(path).split(/[\\/]/).pop() || 'media'
        const file = new File([bytes], name)
        const src = await persistPickedFile(file)
        if (!src) continue
        const isAudio = MEDIA_EXT.test(name)
        const tag = kind === 'audio' || (kind !== 'video' && isAudio) ? 'audio' : 'video'
        const safe = String(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        // 视频默认铺满写作栏（工具条里可改成 75% / 50% / 原始），音频不设宽度。
        const style = tag === 'video' ? ' style="width:100%"' : ''
        blocks.push(`<${tag} src="${safe}"${style} controls></${tag}>`)
      } catch {
        /* skip unreadable file */
      }
    }
    return insertMediaMarkdown(blocks.join('\n\n'))
  }

  const restoreTextSelection = (selectionRange = null) => {
    const view = viewRef.current
    if (!view) return false
    try {
      if (Number.isFinite(selectionRange?.anchor) && Number.isFinite(selectionRange?.head)) {
        const { content } = view.state.doc
        const anchor = Math.max(0, Math.min(selectionRange.anchor, content.size))
        const head = Math.max(0, Math.min(selectionRange.head, content.size))
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, anchor, head)))
      }
      return !view.state.selection.empty
    } catch {
      return false
    }
  }

  // This is the shared command path for the selection toolbar and the
  // right-click fallback. The latter is enabled only when the user hides the
  // floating toolbar, so no parallel formatting implementation can drift.
  // Word range at the caret inside the current text block. ProseMirror's
  // EditorState has no wordAt in this version (calling it threw and the whole
  // format command silently returned false), so the boundaries are computed
  // from the block's text.
  const wordRangeAt = (view, pos) => {
    const { state } = view
    const { $from } = state.selection
    let depth = $from.depth
    while (depth > 0 && !$from.node(depth).isTextblock) depth--
    if (depth <= 0) return null
    const start = $from.start(depth)
    const end = $from.end(depth)
    if (end <= start) return null
    const text = state.doc.textBetween(start, end, '\n', '\n')
    const isWord = (ch) => !!ch && /[0-9A-Za-z_\u00C0-\u024F\u4e00-\u9fff]/.test(ch)
    let at = Math.min(Math.max(0, pos - start), text.length)
    let from = at
    let to = at
    while (from > 0 && isWord(text[from - 1])) from--
    while (to < text.length && isWord(text[to])) to++
    if (from === to) return null
    return { from: start + from, to: start + to }
  }

  const applyTextFormat = (format, selectionRange = null) => {
    const view = viewRef.current
    if (!view) return false
    // An empty selection is legitimate: ProseMirror stores the mark for the next
    // character typed (Typora behaviour). Requiring a non-empty range here is
    // exactly why 编辑 › 加粗/斜体/删除线/行内代码/高亮 did nothing when clicked
    // with the caret sitting in a paragraph.
    restoreTextSelection(selectionRange)
    try {
      // The fallback is opened from a native-like contextmenu event, which does
      // not reliably retain ProseMirror focus on every platform. Restore it
      // before dispatching a Milkdown command so the command sees the selected
      // range instead of a stale DOM selection.
      view.focus()
      markUserEdit?.()
      if (format === 'highlight') {
        applyHighlightInView(view, 'yellow')
        return true
      }
      const markSchema = {
        bold: strongSchema,
        italic: emphasisSchema,
        strike: strikethroughSchema,
        code: inlineCodeSchema
      }[format]
      // Look the mark up on the live schema first (names differ between presets,
      // e.g. strikethrough may not exist under that id), then fall back to the
      // preset's own schema object.
      const markType = markSchema
        ? (view.state.schema.marks[markSchema.id] || markSchema.type(crepe.editor.ctx))
        : null
      if (markType) {
        if (view.state.selection.empty) {
          // Caret only, no text selected. Typora applies the mark to the word
          // under the caret; when the caret sits at the end of a line it applies
          // to that line. A bare "arm the mark for the next character" turned
          // into a silent no-op (the stored mark was dropped before the next
          // input), so fall back to selecting the caret's text block.
          const word = wordRangeAt(view, view.state.selection.from)
          if (word) {
            view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, word.from, word.to)))
            return toggleMark(markType)(view.state, (tr) => view.dispatch(tr), view)
          }
          const { $from } = view.state.selection
          let depth = $from.depth
          while (depth > 0 && !$from.node(depth).isTextblock) depth--
          if (depth > 0) {
            const start = $from.start(depth)
            const stop = $from.end(depth)
            if (stop > start) {
              view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, start, stop)))
              return toggleMark(markType)(view.state, (tr) => view.dispatch(tr), view)
            }
          }
          const arm = () => {
            try { view.dispatch(view.state.tr.addStoredMark(markType)) } catch { /* ignore */ }
          }
          arm()
          setTimeout(arm, 0)
          return true
        }
        return toggleMark(markType)(view.state, (tr) => view.dispatch(tr), view)
      }
      // Subscript / superscript marks: look the type up on the active schema
      // (the mark schemas are created per editor by createSubSupFeatures).
      const subSupName = format === 'subscript' || format === 'superscript' ? format : null
      if (subSupName) {
        const subSupType = view.state.schema.marks[subSupName]
        if (subSupType) return toggleMark(subSupType)(view.state, (tr) => view.dispatch(tr), view)
        return false
      }
      if (format !== 'link') return false
      crepe.editor.ctx.get(commandsCtx).call(toggleLinkCommand.key)
      return true
    } catch (err) {
      console.error('[format] applyTextFormat failed', format, err)
      return false
    }
  }

  const applyReviewMarkup = (kind, selectionRange = null) => {
    const view = viewRef.current
    if (!view || !restoreTextSelection(selectionRange)) return false
    view.focus()
    const result = applyReviewMarkupInView(view, kind)
    if (!result.ok && result.reason === 'multiline') {
      notify?.(getT('review.inlineOnly'))
    }
    if (result.ok) markUserEdit?.()
    return result.ok
  }

  const replaceMarkdown = (md) => {
    if (isDestroyed?.() || !crepeRef.current) return false
    const programmaticReplace = {}
    try {
      const source = md || ''
      // Both sides of a source-mode replacement are proven (doc, source)
      // pairs; rich undo/redo across this replacement restores them exactly
      // (history-source-restore.js). The pre-replacement pair is only valid
      // when no rich edit is still waiting to be serialized.
      if (!hasPendingRichFlush?.()) {
        recordSourceSnapshot?.({ doc: viewRef.current?.state.doc, source: lastMarkdownRef.current })
      }
      // Parsed as written (see Editor.jsx defaultValue): a rewrite here gave
      // the editor a document the source did not parse to.
      const next = source
      // Re-choose the code-block mount mode for the incoming document: pasting
      // a block-heavy document into a small one must not eager-mount hundreds
      // of CodeMirror instances (issue #126).
      chooseCodeBlockMountMode(next)
      lastMarkdownRef.current = source
      // Source mode just handed us freshly authored bytes: the serializer's
      // list style must follow THIS spelling, or the next rich edit would
      // diverge from it again (P7).
      serializerStyleHolder?.setFrom?.(source)
      clearPendingRichFlush?.()
      if (programmaticReplaceRef) programmaticReplaceRef.current = programmaticReplace
      crepe.editor.action(replaceAll(next))
      // Diagnostics (input trace only): what source mode handed over and the
      // document it became.
      if (Array.isArray(globalThis.__hmSourceReprintTrace)) {
        globalThis.__hmReplaceTrace = [...(globalThis.__hmReplaceTrace || []).slice(-4), { at: Date.now(), source, next: next === source ? null : next, doc: viewRef.current?.state.doc?.toJSON?.() }]
      }
      recordSourceSnapshot?.({ doc: viewRef.current?.state.doc, source })
      const canonical = canonicalForSource(serializeCurrentDocument())
      canonicalMarkdownRef.current = canonical
      onStructureChange?.()
      return true
    } catch (err) {
      if (programmaticReplaceRef?.current === programmaticReplace) {
        programmaticReplaceRef.current = null
      }
      console.error('Replace markdown failed', err)
      return false
    }
  }

  // reportSourceSyncFailure may still publish (its rescue reprint) and then
  // returns true.
  const failOrRescue = (reason) => {
    if (reportSourceSyncFailure?.(reason) === true) {
      clearPendingRichFlush?.()
      return lastMarkdownRef.current
    }
    return null
  }

  const flushMarkdown = ({ force = false } = {}) => {
    if (isDestroyed?.() || !crepeRef.current) return null
    try {
      // A reading-only source toggle must not serialize an entire large
      // ProseMirror document. The flag is raised synchronously for every user
      // edit and cleared only after markdownUpdated (or this flush) commits the
      // matching source snapshot, so immediate save/switch correctness remains
      // intact without making ordinary reading toggles needlessly slow.
      // Reading-only mode switches may reuse the committed snapshot for speed.
      // Saves and exports pass `force` because data durability outranks that
      // optimization: a node view can have a visible transaction even if an
      // edit-intent event was missed or an asynchronous callback is delayed.
      if (!force && !hasPendingRichFlush?.()) return lastMarkdownRef.current
      // An unforced flush during IME composition would sync uncommitted
      // candidate text; keep the pending flag and let compositionend publish.
      // Composition in the editor's own text (not a stale flag left by one
      // that ended inside a CodeMirror block): an unforced flush waits.
      if (!force && viewRef?.current?.composing && !document.activeElement?.closest?.('.cm-editor')) return lastMarkdownRef.current
      // A press or edit intent raises the pending flag before anything has
      // changed (pointerdown fires before the selection even moves). When the
      // live document is still the exact one the committed source was proven
      // against, there is nothing to sync: skip the full reprint/verify, which
      // costs seconds per click on a large file.
      if (!force && isLiveDocCommitted?.() === true) {
        clearPendingRichFlush?.()
        return lastMarkdownRef.current
      }
      // Saves and source-mode switches can occur before Milkdown publishes its
      // delayed markdownUpdated callback. Serialize the current ProseMirror
      // document instead of reading Crepe's potentially stale cached snapshot.
      const canonical = canonicalForSource(serializeCurrentDocument())
      // The source reprint is the only writer; when it cannot publish, the
      // edit pauses (no stale bytes are presented as synced).
      const reprinted = publishReprint?.({ canonical })
      if (typeof reprinted === 'string') {
        clearPendingRichFlush?.()
        return reprinted
      }
      return failOrRescue('source-reprint-failed')
    } catch (error) {
      if (Array.isArray(globalThis.__hmFlushTrace)) {
        globalThis.__hmFlushTrace.push({
          phase: 'flush-error',
          force,
          error: error?.message || error?.name || 'unknown'
        })
      }
      return null
    }
  }

  const flushMarkdownSettled = (options = {}) => settleEditorMarkdown(flushMarkdown, options)

  const getRecoveryMarkdown = () => {
    if (isDestroyed?.() || !crepeRef.current) return null
    try {
      // This is deliberately NOT written over the authored file. It is a
      // normalized emergency copy of the live ProseMirror document, used only
      // after bounded retries still cannot prove a byte-preserving mapping.
      // Keeping it separate preserves both sides of the conflict: the original
      // source remains untouched and the user's visible edits are not trapped
      // solely in renderer memory.
      return generatedScratchMarkdown(canonicalForSource(serializeCurrentDocument()))
    } catch {
      return null
    }
  }

  const restoreMarkdownOffset = (rawOffset, follow = false) => {
    const v = viewRef.current
    if (!v || !crepeRef.current) return false
    try {
      const remark = crepe.editor.ctx.get(remarkCtx)
      const target = markdownOffsetToPmPos(lastMarkdownRef.current || '', rawOffset, v.state.doc, remark)
      const pos = typeof target === 'number' ? target : target?.pos
      if (!Number.isFinite(pos)) return false
      const size = v.state.doc.content.size
      const safePos = Math.max(1, Math.min(pos, size))
      const $pos = v.state.doc.resolve(safePos)
      const inCodeBlock = /code/i.test($pos.parent.type.name)
      let selection
      if (target?.atom) {
        try {
          selection = NodeSelection.create(v.state.doc, Math.max(0, Math.min(pos, size - 1)))
        } catch {
          selection = TextSelection.near($pos, 1)
        }
      } else {
        selection = TextSelection.near($pos)
      }
      const tr = v.state.tr.setSelection(selection)
      if (follow) tr.scrollIntoView()
      // A CodeMirror node view only forwards ProseMirror's selection while the
      // outer editor owns focus. Focusing after dispatch would steal focus back
      // and leave the inner caret outside the visible scroller.
      if (follow && inCodeBlock) v.focus()
      v.dispatch(tr)
      if (follow && inCodeBlock) {
        try {
          const scroller = v.dom.closest('.editor-scroll')
          const sr = scroller?.getBoundingClientRect()
          const domSelection = v.dom.ownerDocument.getSelection()
          const domRange = domSelection?.rangeCount ? domSelection.getRangeAt(0) : null
          const coords = domRange?.getBoundingClientRect()
          if (scroller && sr && coords && (coords.top < sr.top + 12 || coords.bottom > sr.bottom - 12)) {
            scroller.scrollTop += (coords.top + coords.bottom) / 2 - (sr.top + sr.bottom) / 2
          }
        } catch {
          // The repeated layout restore in App retries after CodeMirror paints.
        }
      } else if (follow) {
        v.focus()
      }
      return true
    } catch {
      return false
    }
  }

  const markdownOffsetFromSelection = () => {
    const v = viewRef.current
    if (!v || !crepeRef.current) return null
    try {
      let head = v.state.selection.head
      const sel = v.dom.ownerDocument.getSelection()
      if (sel && sel.rangeCount && sel.isCollapsed && v.dom.contains(sel.anchorNode)) {
        head = codeMirrorSelectionInfo(v, sel)?.pmPos ?? v.posAtDOM(sel.anchorNode, sel.anchorOffset)
      }
      const remark = crepe.editor.ctx.get(remarkCtx)
      return pmPosToMarkdownOffset(lastMarkdownRef.current || '', head, v.state.doc, remark)
    } catch {
      return null
    }
  }

  const markdownOffsetFromViewportTop = () => {
    const v = viewRef.current
    if (!v || !crepeRef.current) return null
    try {
      const scroller = v.dom.closest('.editor-scroll')
      if (!scroller) return null
      const rect = scroller.getBoundingClientRect()
      const doc = v.dom.ownerDocument
      const point = doc.caretPositionFromPoint?.(rect.left + rect.width / 2, rect.top + 8)
      if (!point || !v.dom.contains(point.offsetNode)) return null
      const pos = v.posAtDOM(point.offsetNode, point.offset)
      const remark = crepe.editor.ctx.get(remarkCtx)
      return pmPosToMarkdownOffset(lastMarkdownRef.current || '', pos, v.state.doc, remark)
    } catch {
      return null
    }
  }

  // Source + preview scroll link: block pairs of the Markdown the document
  // was built from (raw offsets) and the live document (positions).
  const getScrollAnchors = () => {
    const v = viewRef.current
    if (!v || !crepeRef.current) return null
    try {
      const markdown = lastMarkdownRef.current || ''
      const pairs = scrollAnchorPairs(markdown, v.state.doc, crepe.editor.ctx.get(remarkCtx))
      return pairs ? { markdown, doc: v.state.doc, pairs } : null
    } catch {
      return null
    }
  }

  return {
    setBlock,
    insertTable,
    insertMathBlock,
    insertCodeBlock,
    insertQuote,
    insertBulletList,
    insertOrderedList,
    insertTaskList,
    insertDivider,
    insertImageBlock,
    insertMediaBlock,
    getExportSource: getPdfSource,
    getPdfSource,
    getMarkdown,
    toggleHighlight,
    applyTextFormat,
    applyReviewMarkup,
    replaceMarkdown,
    flushMarkdown,
    flushMarkdownSettled,
    getRecoveryMarkdown,
    restoreMarkdownOffset,
    markdownOffsetFromSelection,
    markdownOffsetFromViewportTop,
    getScrollAnchors
  }
}
