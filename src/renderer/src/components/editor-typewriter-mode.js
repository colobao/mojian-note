// Typewriter mode (Typora parity, F9). Keeps the block holding the caret
// vertically centred in the editor scroll view, like a typewriter / IDE
// "focus caret line". View-only: no Markdown is written, the document never
// turns dirty. The enabled flag is read through a live getter so a palette /
// shortcut toggle applies to an already-mounted editor.
import { Plugin, PluginKey } from '@milkdown/prose/state'

export const typewriterKey = new PluginKey('hm-typewriter-mode')

const SCROLLER_SELECTOR = '.editor-scroll'

function findScroller(editorView) {
  return editorView.dom.closest(SCROLLER_SELECTOR) || editorView.dom.parentElement
}

function centerCaret(view) {
  const scroller = findScroller(view)
  if (!scroller) return
  const { head } = view.state.selection
  let coords
  try {
    coords = view.coordsAtPos(head, true)
  } catch {
    return
  }
  if (!coords) return
  const scrollerRect = scroller.getBoundingClientRect()
  const caretCenter = coords.top + (coords.bottom - coords.top) / 2
  const target = scroller.scrollTop + (caretCenter - scrollerRect.top) - scroller.clientHeight / 2
  // Clamp to the scrollable range so the trailing padding (20vh) is respected.
  const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  scroller.scrollTop = Math.max(0, Math.min(target, max))
}

export function createTypewriterModePlugin(getEnabled) {
  return new Plugin({
    key: typewriterKey,
    view(editorView) {
      let raf = 0
      const schedule = () => {
        if (raf) return
        raf = requestAnimationFrame(() => { raf = 0; if (getEnabled?.()) centerCaret(editorView) })
      }
      return {
        update(view) {
          if (getEnabled?.()) schedule()
        },
        destroy() {
          if (raf) cancelAnimationFrame(raf)
        }
      }
    }
  })
}
