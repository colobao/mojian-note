// Shared block-insert runners reused by the slash menu, the selection toolbar,
// the command palette / keybindings and the table context menu.
//
// Every insert path must produce the exact same Milkdown nodes the slash menu
// already produced, so the runners live here instead of being duplicated and
// drifting between surfaces. The command sequence mirrors editor-slash-menu.js
// (RUN.table / RUN.math / RUN.code): clear the "/" query text in the current
// block, then insert or convert to the target node through the Milkdown preset
// commands.
import { commandsCtx } from '@milkdown/kit/core'
import {
  clearTextInCurrentBlockCommand,
  setBlockTypeCommand,
  addBlockTypeCommand,
  selectTextNearPosCommand
} from '@milkdown/kit/preset/commonmark'
import { createTable } from '@milkdown/kit/preset/gfm'

const nodeOf = (view, name) => view.state.schema.nodes[name]

// Insert a 3×3 GFM table at the caret (slash RUN.table).
export function insertTableBlock(ctx, view) {
  const commands = ctx.get(commandsCtx)
  commands.call(clearTextInCurrentBlockCommand.key)
  const { from } = view.state.selection
  commands.call(addBlockTypeCommand.key, { nodeType: createTable(ctx, 3, 3) })
  commands.call(selectTextNearPosCommand.key, { pos: from })
}

// Insert a LaTeX display-math block (slash RUN.math).
export function insertMathBlock(ctx, view) {
  const commands = ctx.get(commandsCtx)
  commands.call(clearTextInCurrentBlockCommand.key)
  commands.call(setBlockTypeCommand.key, {
    nodeType: nodeOf(view, 'code_block'),
    attrs: { language: 'LaTeX' }
  })
}

// Insert a plain code block (slash RUN.code).
export function insertCodeBlock(ctx, view) {
  const commands = ctx.get(commandsCtx)
  commands.call(clearTextInCurrentBlockCommand.key)
  commands.call(setBlockTypeCommand.key, { nodeType: nodeOf(view, 'code_block') })
}
