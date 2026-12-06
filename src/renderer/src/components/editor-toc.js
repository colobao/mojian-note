// `[TOC]` outline panel (Typora parity).
//
// Fidelity contract (hard): the model keeps the standalone `[TOC]` paragraph,
// and the Markdown serializer writes the literal `[TOC]` back to disk byte for
// byte. This plugin adds NO remark rule, NO custom node, and NO serializer
// handler. It renders the outline panel as a ProseMirror widget decoration
// (PM-managed DOM, so it survives the editor's own re-render), listing the
// document headings with level indentation; clicking an entry jumps to its
// heading. The source never turns dirty and the round trip is preserved.
import { Plugin, PluginKey } from '@milkdown/prose/state'
import { Decoration, DecorationSet } from '@milkdown/prose/view'
import { revealFoldedContent } from '../find.js'

export const tocKey = new PluginKey('hm-toc')

// Shared heading selector — kept in lockstep with useOutline.js so the TOC
// entries and the sidebar outline agree on what counts as a heading.
const HEADING_SEL = 'h1, h2, h3, h4, h5, h6'

const headingLevel = (el) => Number(el.tagName.replace(/^H/, '')) || 1

function jumpToHeading(host, headingEl) {
  if (!host || !headingEl) return
  // A heading inside a folded section: open the section first (same as the
  // sidebar outline jump), then bring it to the top of the scroll view.
  revealFoldedContent(headingEl)
  headingEl.scrollIntoView({ block: 'start' })
  // Async content (images / mermaid / KaTeX / CV estimate→real) can shift the
  // layout after the jump; re-scroll once more to settle, mirroring the outline
  // poll without the long-running timer.
  setTimeout(() => {
    try { headingEl.scrollIntoView({ block: 'start' }) } catch { /* torn down */ }
  }, 200)
}

function makeEntry(doc, host, heading) {
  const level = headingLevel(heading)
  const item = doc.createElement('div')
  item.className = `hm-toc-item hm-toc-level-${level}`
  const link = doc.createElement('span')
  link.className = 'hm-toc-link'
  link.textContent = heading.textContent.trim()
  item.addEventListener('click', () => jumpToHeading(host, heading))
  item.appendChild(link)
  return item
}

// Populate (or refresh) every TOC panel in this editor's host DOM, reading the
// live headings from the same host so a second editor instance can't leak in.
function refresh(host) {
  if (!host) return
  const headings = [...host.querySelectorAll(HEADING_SEL)]
  const signature = headings.map((h) => h.textContent.trim()).join('|')
  const panels = [...host.querySelectorAll('.hm-toc-list')]
  panels.forEach((panel) => {
    if (panel.dataset.builtFor === signature) return
    panel.replaceChildren(...headings.map((heading) => makeEntry(host.ownerDocument, host, heading)))
    panel.dataset.builtFor = signature
  })
}

export function createTocPlugin() {
  return new Plugin({
    key: tocKey,
    state: {
      init: () => DecorationSet.empty,
      apply(tr, _prev, _oldState, state) {
        const decos = []
        state.doc.forEach((node, offset) => {
          if (node.type.name === 'paragraph' && node.textContent.trim() === '[TOC]') {
            // Hide the marker paragraph; the widget renders the panel above it.
            decos.push(Decoration.node(offset, offset + node.nodeSize, { class: 'hm-toc-marker' }))
            decos.push(Decoration.widget(offset, () => {
              const panel = document.createElement('div')
              panel.className = 'hm-toc-block hm-toc-list'
              return panel
            }, { side: -1, key: 'hm-toc-widget' }))
          }
        })
        return DecorationSet.create(state.doc, decos)
      }
    },
    props: {
      decorations: (state) => tocKey.getState(state)
    },
    view(editorView) {
      let raf = 0
      const schedule = () => {
        if (raf) return
        raf = requestAnimationFrame(() => { raf = 0; refresh(editorView.dom) })
      }
      schedule()
      return {
        update() { schedule() },
        destroy() {}
      }
    }
  })
}
