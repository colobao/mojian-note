// Auto syntax highlighting for code blocks without a language tag.
//
// Typora (and every other good editor) highlights a fenced block as soon as it
// can tell what language it is. Milkdown only loads a CodeMirror language when
// the block's `language` attr is non-empty, so a block a user types by hand
// (``` + Enter, then code) stayed flat white — the exact complaint.
//
// This patch DETECTS the language from the block's text and loads the matching
// CodeMirror language into the block's `languageConf` compartment. It never
// writes anything back to the Markdown: `node.attrs.language` stays empty, so
// the source file is untouched. Choosing a language manually still wins — once
// the picker sets a name, `languageName` is non-empty and we stop.
//
// Injection point: `CodeMirrorBlock` is exported, and its `update` /
// `initializeCodeMirror` live on the prototype (the same channel the eager-mount
// patch in editor-codeblock-eager.js uses).
import { CodeMirrorBlock } from '@milkdown/components/code-block'

const proto = CodeMirrorBlock?.prototype

if (
  !proto ||
  typeof proto.update !== 'function' ||
  typeof proto.initializeCodeMirror !== 'function'
) {
  // eslint-disable-next-line no-console
  console.warn('[horsemd] code-block auto-language patch: CodeMirrorBlock API changed.')
} else {
  install(proto)
}

// Below this many non-space characters a guess is noise (a blank block, or
// someone still typing their first line).
const MIN_CHARS = 10
const DEBOUNCE_MS = 220

// Ordered rules: first match wins. Kept deliberately small and unambiguous —
// a wrong guess is worse than no highlight. `name` must be a name or alias
// CodeMirror's loader already knows.
const RULES = [
  { name: 'python', test: /^\s*(?:def\s+\w+\s*\(|class\s+\w+.*:|from\s+[\w.]+\s+import\s|import\s+[\w.]+\s*$)/m },
  { name: 'python', test: /^\s*(?:if|for|while|elif|else|try|except|with)\b.*:\s*$/m },
  { name: 'python', test: /print\s*\(|"""|'''|self\.\w+/ },
  { name: 'javascript', test: /(?:^|\s)(?:const|let|var)\s+\w+\s*=|=>\s*[{(]|console\.\w+\(/ },
  { name: 'javascript', test: /^\s*(?:export\s+)?(?:default\s+)?function\s*\w*\s*\(|require\s*\(\s*['"]/m },
  { name: 'typescript', test: /:\s*(?:string|number|boolean|void|any)\b[;,)\s=]/ },
  { name: 'typescript', test: /^\s*(?:export\s+)?interface\s+\w+\s*\{/m },
  { name: 'java', test: /^\s*(?:public|private|protected)\s+(?:static\s+)?(?:class|void|int|String)\b/m },
  { name: 'java', test: /System\.out\.println|@Override/ },
  { name: 'c', test: /^\s*#include\s*[<"]/m },
  { name: 'cpp', test: /\bstd::\w+|\bcout\s*<<|\bvector\s*</ },
  { name: 'csharp', test: /\busing\s+System\b|Console\.WriteLine|namespace\s+\w+/ },
  { name: 'go', test: /^\s*package\s+\w+\s*$/m },
  { name: 'go', test: /:=|func\s+\w+\s*\(/ },
  { name: 'rust', test: /^\s*(?:pub\s+)?fn\s+\w+\s*\(|let\s+mut\s+|println!\s*\(/m },
  { name: 'php', test: /^\s*<\?php|->\w+\s*\(/m },
  { name: 'sql', test: /\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE)\b/i },
  { name: 'html', test: /^\s*(?:<!DOCTYPE|<html|<div|<span|<head|<body)/im },
  { name: 'css', test: /(?:^|\n)\s*[.#][\w-]+(?:\s+[.#]?[\w-]+)*\s*\{[^}]*:[^}]*;/ },
  { name: 'json', test: /^\s*[[{][\s\S]*["'][\w-]+["']\s*:/ },
  { name: 'yaml', test: /^[\w-]+\s*:\s*(?:[\w"'[{]|$)/m },
  { name: 'shell', test: /^\s*(?:#!\/bin\/(?:ba)?sh|\$\s+\w+|sudo\s+|cd\s+\S+|echo\s+)/m },
  { name: 'shell', test: /^\s*(?:npm|yarn|pnpm|git|docker|pip|python|node)\s+\w+/m },
  { name: 'markdown', test: /^\s*#{1,6}\s+\S/m },
  { name: 'latex', test: /\\[a-zA-Z]+\s*\{[^}]*\}/ }
]

export function detectCodeLanguage(text) {
  const raw = String(text || '')
  if (raw.replace(/\s+/g, '').length < MIN_CHARS) return ''
  for (const rule of RULES) {
    if (rule.test.test(raw)) return rule.name
  }
  return ''
}

function install(proto) {
  const originalUpdate = proto.update
  const originalInit = proto.initializeCodeMirror

  const hasLanguageTag = (block) =>
    !!String(block?.node?.attrs?.language || '').trim()

  const apply = async (block) => {
    if (!block || !block.cm || block.languageName) return
    if (hasLanguageTag(block)) return
    const text = block.cm.state.doc.toString()
    const guess = detectCodeLanguage(text)
    if (!guess || guess === block.__autoLanguage) return
    let support = null
    try {
      support = await block.loader.load(guess)
    } catch {
      support = null
    }
    // Re-check: a manual pick, or a re-detect, may have landed while awaiting.
    if (!support || !block.cm || block.languageName || hasLanguageTag(block)) return
    const current = block.cm.state.doc.toString()
    if (detectCodeLanguage(current) !== guess) return
    block.__autoLanguage = guess
    block.cm.dispatch({ effects: block.languageConf.reconfigure(support) })
    block.dom?.setAttribute?.('data-auto-language', guess)
  }

  const schedule = (block) => {
    if (block.__autoTimer) clearTimeout(block.__autoTimer)
    block.__autoTimer = setTimeout(() => {
      block.__autoTimer = null
      apply(block)
    }, DEBOUNCE_MS)
  }

  proto.update = function patchedUpdate(node, ...rest) {
    const result = originalUpdate.call(this, node, ...rest)
    try {
      if (this.cm && !hasLanguageTag(this)) {
        if (!this.languageName) schedule(this)
      } else if (this.languageName && !this.__autoLanguage) {
        // A language was chosen (or cleared): drop any auto highlight it
        // replaces, otherwise the old tokens keep their colours.
        this.__autoLanguage = ''
        this.dom?.removeAttribute?.('data-auto-language')
      }
    } catch {
      /* never let highlighting break editing */
    }
    return result
  }

  proto.initializeCodeMirror = function patchedInitialize(...args) {
    const result = originalInit.apply(this, args)
    try {
      if (this.cm && !hasLanguageTag(this)) apply(this)
    } catch {
      /* ignore */
    }
    return result
  }
}
