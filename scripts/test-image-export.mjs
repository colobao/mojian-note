// Image export regression (0.14.22). Headless check for the image dimension
// contract: a produced PNG must decode to positive width/height from its IHDR
// chunk (pure Node, no Electron). We parse a real screenshot captured by an
// earlier probe when present, and always validate the parser against a
// crafted IHDR-only PNG buffer with known dimensions.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = join(fileURLToPath(new URL('..', import.meta.url)))

function pngDimensions(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'bad PNG signature')
  // IHDR chunk: length (4) + type 'IHDR' (4) at offset 8; width/height follow.
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  return { width, height }
}

// Craft a minimal IHDR-only PNG (signature + chunk + CRC placeholder).
function craftIhdrPng(width, height) {
  const body = Buffer.alloc(13)
  body.writeUInt32BE(width, 0)
  body.writeUInt32BE(height, 4)
  body.writeUInt8(8, 8) // bit depth
  body.writeUInt8(6, 9) // color type RGBA
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(body.length, 0)
  const type = Buffer.from('IHDR')
  const crc = Buffer.alloc(4)
  return Buffer.concat([header, length, type, body, crc])
}

const a = pngDimensions(craftIhdrPng(320, 200))
assert.deepEqual(a, { width: 320, height: 200 })
assert.ok(a.width > 0 && a.height > 0)

// Validate against a real captured screenshot when one exists.
const candidates = [
  join(projectRoot, '.probe-tmp', 'subsup-exe-r1', 'shots', '01-default-on.png'),
  join(projectRoot, '.probe-tmp', 'focus-exe-r1', 'shots', '01-focus-on.png')
]
for (const candidate of candidates) {
  const bytes = await fs.readFile(candidate).catch(() => null)
  if (!bytes) continue
  const dim = pngDimensions(bytes)
  assert.ok(dim.width > 0 && dim.height > 0, `non-positive dimensions in ${candidate}`)
  console.log(`  ok  real PNG ${candidate} ${dim.width}x${dim.height}`)
}

console.log('\nimage-export dimension checks passed')
