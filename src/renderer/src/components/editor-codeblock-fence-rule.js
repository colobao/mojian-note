// Fenced code-block input rule (Typora parity, batch 1).
//
// Gap recorded in docs/codeblock-fence-investigation.md (line 48): typing
// ``` (optionally followed by a language name) then Space or Enter in an empty
// paragraph did NOT create a code block — the backticks were kept literal (and
// the fidelity layer could escape them to four backticks). This plugin supplies
// the missing ProseMirror input rule: a line whose whole text is ```[lang],
// followed by Space / Enter, converts that paragraph into a `code_block`
// preset to the captured language.
//
// Hybrid lifecycle (mirrors editor-task-list.js): the Space / Enter handlers
// detect the fence prefix and mark the view pending; `appendTransaction` then
// performs the conversion. The pending gate matters: the rule must NOT fire on
// the bare third backtick (the user still needs to type the language name and
// the delimiter). After Enter splits a paragraph the caret lands in the new
// empty sibling, so the fence paragraph is located by scanning the caret's
// block container, not just the caret's own textblock.
//
// Fidelity guard (must not regress): the rule fires ONLY for a paragraph/heading
// whose entire text matches the fence prefix. Mid-paragraph / inline backticks,
// single/double backtick runs, and existing four-backtick escapes are untouched
// — those keep the literal-backtick path (editor-inline-code.js /
// editor-inline-code-atoms.js).
import { Plugin, PluginKey, TextSelection } from '@milkdown/prose/state'

const fenceRuleKey = new PluginKey('hm-codeblock-fence-rule')

// ```  optionally followed by a non-space, non-backtick info string.
const FENCE_RE = /^```([^\s`]*)$/

function inProtectedBlock($from) {
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const name = $from.node(depth).type.name
    if (name === 'code_block' || name === 'table_cell' || name === 'table_header') return true
  }
  return false
}

function fenceMatch(text) {
  const match = FENCE_RE.exec((text || '').replace(/\s+$/, ''))
  if (!match) return null
  return { language: match[1] ? match[1].trim() : null }
}

// Locate a fence-only textblock in the caret's block container. After Enter
// splits a paragraph the caret sits in the new empty sibling, so scanning only
// the caret's own block would miss the fence text; the container scan covers
// both the Space case (caret still in the fence block) and the Enter case.
function findFenceBlock(state, $from) {
  let textDepth = -1
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const name = $from.node(depth).type.name
    if (name === 'paragraph' || name === 'heading') { textDepth = depth; break }
  }
  if (textDepth < 0) return null
  const containerDepth = textDepth - 1
  const container = $from.node(containerDepth)
  let blockPos = $from.start(containerDepth)
  for (let index = 0; index < container.childCount; index += 1) {
    const child = container.child(index)
    const name = child.type.name
    if (name === 'paragraph' || name === 'heading') {
      const match = fenceMatch(child.textContent || '')
      if (match) return { match, blockPos, blockSize: child.nodeSize }
    }
    blockPos += child.nodeSize
  }
  return null
}

export function createCodeBlockFenceRulePlugin({ onEdit, onValueChange } = {}) {
  let activeView = null
  const pending = new WeakSet()

  const contextMatches = (state) => {
    const { selection } = state
    if (!selection.empty) return false
    const { $from } = selection
    if (inProtectedBlock($from)) return false
    return Boolean(findFenceBlock(state, $from))
  }

  return new Plugin({
    key: fenceRuleKey,
    view(editorView) {
      activeView = editorView
      return {
        destroy() {
          if (activeView === editorView) activeView = null
        }
      }
    },
    props: {
      handleTextInput(view, _from, _to, text) {
        if (view.composing || !text.endsWith(' ')) return false
        if (!contextMatches(view.state)) return false
        pending.add(view)
        return false
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Enter' || event.isComposing) return false
        if (!contextMatches(view.state)) return false
        pending.add(view)
        return false
      }
    },
    appendTransaction(transactions, _oldState, newState) {
      const view = activeView
      if (!view || !pending.has(view)) return null
      pending.delete(view)
      if (!transactions.some((tr) => tr.docChanged)) return null

      const { selection } = newState
      if (!selection.empty) return null
      const { $from } = selection
      if (inProtectedBlock($from)) return null
      const found = findFenceBlock(newState, $from)
      if (!found) return null

      const codeBlock = newState.schema.nodes.code_block
      if (!codeBlock) return null
      const node = codeBlock.createAndFill(found.match.language ? { language: found.match.language } : {})
      if (!node) return null

      const tr = newState.tr.replaceWith(found.blockPos, found.blockPos + found.blockSize, node)
      tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(found.blockPos + 1, tr.doc.content.size))))
      // Mirror editor-inline-code.js: Milkdown does not always publish
      // markdownUpdated for a plugin-owned transaction, so notify the lifecycle
      // explicitly to keep source mode and save state in sync. appendTransaction
      // assembles the transaction before the view commits, so defer the
      // callbacks to after dispatch: reading viewRef.state.doc inside the
      // append would still see the previous document and miss the new block.
      window.setTimeout(() => { onEdit?.(); onValueChange?.() }, 0)
      return tr.scrollIntoView()
    }
  })
}
