// Cross-file replace regression (0.14.21). No Electron — exercises the main
// process write-back path directly over a temp fixture library:
//   1. preview (apply:false) lists matched files/occurrence counts, writes
//      nothing (bytes unchanged),
//   2. apply rewrites ONLY matched files through atomic-write; zero-hit files
//      keep their bytes exactly,
//   3. session-level undo restores the previous batch's original bytes.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { replaceInWorkspace, undoLastReplace } from '../src/main/globalsearch.js'

const MARKDOWN_PATTERN = /\.(md|markdown|txt)$/

const A = '苹果 苹果\n保留行\n'
const B = '只有一个苹果。\n'
const MISS = '香蕉和橙子，没有目标词。\n'
const BIN = Buffer.from([0x00, 0x01, 0xff, 0x7f])

const base = await mkdtemp(join(tmpdir(), 'replace-files-'))
const root = join(base, 'notes')
let failure = null
try {
  await fs.mkdir(join(root, 'sub'), { recursive: true })
  await writeFile(join(root, 'a.md'), A, 'utf8')
  await writeFile(join(root, 'sub', 'b.md'), B, 'utf8')
  await writeFile(join(root, 'miss.md'), MISS, 'utf8')
  await writeFile(join(root, 'miss.bin'), BIN)

  const readBuf = (p) => readFile(join(root, p))
  const eq = (actual, expected) =>
    assert.ok(actual.equals(Buffer.isBuffer(expected) ? expected : Buffer.from(expected, 'utf8')))

  // 1. Preview only: no write, counts reported.
  const preview = await replaceInWorkspace(
    { roots: [root], query: '苹果', replacement: '橙子', apply: false },
    { markdownPattern: MARKDOWN_PATTERN }
  )
  assert.equal(preview.ok, true)
  assert.equal(preview.applied, false)
  assert.equal(preview.totalReplaced, 3)
  assert.deepEqual(
    preview.files.map((f) => f.rel),
    ['a.md', 'sub/b.md']
  )
  assert.deepEqual(preview.files.map((f) => f.replCount), [2, 1])
  // Preview must not touch disk.
  eq(await readBuf('a.md'), A)
  eq(await readBuf('sub/b.md'), B)
  eq(await readBuf('miss.md'), MISS)
  eq(await readBuf('miss.bin'), BIN)

  // 2. Apply: matched files rewritten; zero-hit files byte-identical.
  const applied = await replaceInWorkspace(
    { roots: [root], query: '苹果', replacement: '橙子', apply: true },
    { markdownPattern: MARKDOWN_PATTERN }
  )
  assert.equal(applied.applied, true)
  assert.equal(applied.totalReplaced, 3)
  eq(await readBuf('a.md'), '橙子 橙子\n保留行\n')
  eq(await readBuf('sub/b.md'), '只有一个橙子。\n')
  // Unmatched files keep their original bytes exactly.
  eq(await readBuf('miss.md'), MISS)
  eq(await readBuf('miss.bin'), BIN)

  // 3. Undo restores the batch's original bytes.
  const undone = await undoLastReplace()
  assert.equal(undone.restored, 2)
  eq(await readBuf('a.md'), A)
  eq(await readBuf('sub/b.md'), B)
  eq(await readBuf('miss.md'), MISS)
  eq(await readBuf('miss.bin'), BIN)

  console.log('\ncross-file replace: all checks passed')
} catch (err) {
  failure = err
  console.error('\ncross-file replace FAILED:')
  console.error(err)
} finally {
  await rm(base, { recursive: true, force: true })
}
process.exit(failure ? 1 : 0)
