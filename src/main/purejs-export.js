// Electron save-dialog wrapper around the pure converters in purejs-convert.js.
// Used as the offline fallback when Pandoc is missing (0.14.25).
//
// Validation boundary (stated in the export UI and changelog): these are
// STRUCTURE-LEVEL outputs only. They have NOT been opened in Microsoft Word
// or a real EPUB reader; regression checks verify the zip / XML structure and
// well-formedness, not visual fidelity.
import fs from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { dialog, shell } from 'electron'
import { buildDocxBuffer, buildEpubBuffer } from './purejs-convert.js'
import { getSaveDirFor, recordSaveDir } from './export-prefs.js'

async function saveExport({ buffer, extension, dialogFilter, defaultName, sourcePath, event, getParentWindow, targetPath }) {
  const safeBase = String(defaultName || 'Untitled').replace(/[\\/:*?"<>|]/g, '-').replace(/\.[^.]+$/, '') || 'Untitled'
  let filePath
  if (typeof targetPath === 'string' && targetPath.trim()) {
    filePath = targetPath
  } else {
    const startDir = await getSaveDirFor(sourcePath)
    const save = await dialog.showSaveDialog(getParentWindow(event), {
      defaultPath: startDir ? join(startDir, `${safeBase}.${extension}`) : `${safeBase}.${extension}`,
      filters: [dialogFilter]
    })
    if (save.canceled || !save.filePath) return { canceled: true }
    filePath = save.filePath
  }
  await fs.writeFile(filePath, buffer)
  await recordSaveDir(sourcePath, dirname(filePath))
  return { ok: true, path: filePath, engine: 'purejs' }
}

export function createPureJsExportService({ getMainWindow, getParentWindow = () => getMainWindow() }) {
  const exportDocx = async ({ html, title, defaultName, sourcePath, targetPath } = {}, event = null) => {
    if (!html || !String(html).trim()) return { ok: false, code: 'empty-document', error: 'The document is empty.' }
    const buffer = await buildDocxBuffer({ html, title })
    return saveExport({
      buffer,
      extension: 'docx',
      dialogFilter: { name: 'Word Document', extensions: ['docx'] },
      defaultName,
      sourcePath,
      event,
      getParentWindow,
      targetPath
    })
  }

  const exportEpub = async ({ html, title, defaultName, sourcePath, targetPath } = {}, event = null) => {
    if (!html || !String(html).trim()) return { ok: false, code: 'empty-document', error: 'The document is empty.' }
    const buffer = await buildEpubBuffer({ html, title })
    return saveExport({
      buffer,
      extension: 'epub',
      dialogFilter: { name: 'EPUB', extensions: ['epub'] },
      defaultName,
      sourcePath,
      event,
      getParentWindow,
      targetPath
    })
  }

  return { exportDocx, exportEpub }
}
