// Focus mode (Typora parity, F8). View-only: every top-level block except the
// one holding the caret is dimmed; the active block stays at full contrast.
//
// Nothing is written to the Markdown, the document never turns dirty, and the
// dim/active classes are recomputed from the live selection on every transaction.
// The enabled flag is read through a live getter so a palette/shortcut toggle
// applies to an already-mounted editor without recreating the Crepe instance.
import { Plugin, PluginKey, NodeSelection } from '@milkdown/prose/state'
import { Decoration, DecorationSet } from '@milkdown/prose/view'

export const focusModeKey = new PluginKey('hm-focus-mode')
export const FOCUS_DIM_CLASS = 'hm-focus-dim'
export const FOCUS_ACTIVE_CLASS = 'hm-focus-active'

// Index of the top-level block that holds the caret (NodeSelection counts as the
// node itself).
function caretBlockIndex(state) {
  const { selection, doc } = state
  const $pos = selection instanceof NodeSelection
    ? doc.resolve(selection.from)
    : doc.resolve(selection.head)
  return $pos.index(0)
}

function buildDecorations(doc, activeIndex) {
  const decos = []
  let offset = 0
  doc.forEach((child, i) => {
    const from = offset
    const to = offset + child.nodeSize
    const cls = i === activeIndex ? FOCUS_ACTIVE_CLASS : FOCUS_DIM_CLASS
    decos.push(Decoration.node(from, to, { class: cls }))
    offset = to
  })
  return DecorationSet.create(doc, decos)
}

export function createFocusModePlugin(getEnabled) {
  return new Plugin({
    key: focusModeKey,
    state: {
      init: () => DecorationSet.empty,
      apply(tr, _prev, _oldState, state) {
        if (!getEnabled?.()) return DecorationSet.empty
        return buildDecorations(state.doc, caretBlockIndex(state))
      }
    },
    props: {
      decorations: (state) => focusModeKey.getState(state)
    }
  })
}
