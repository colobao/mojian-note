import { BrowserWindow, dialog } from 'electron'
import { createPdfExportService } from './pdf-export.js'
import { createPandocExportService } from './pandoc-export.js'
import { createHtmlExportService } from './html-export.js'
import { createImageExportService } from './image-export.js'
import { createPureJsExportService } from './purejs-export.js'

export function registerDocumentIpc(ipcMain, { getMainWindow, getUserDataPath, markdownExtensions, isTrustedSender }) {
  // Dialogs belong to the window that asked (main or a secondary window).
  const getParentWindow = (event) => {
    const sender = event?.sender
    const win = sender && !sender.isDestroyed?.() ? BrowserWindow.fromWebContents(sender) : null
    return win && !win.isDestroyed() ? win : getMainWindow()
  }
  const pdfExport = createPdfExportService({ getMainWindow, getParentWindow })
  const htmlExport = createHtmlExportService({ getMainWindow, getParentWindow })
  const pandocExport = createPandocExportService({ getMainWindow, getParentWindow, getUserDataPath })
  const imageExport = createImageExportService({ getMainWindow, getParentWindow })
  const pureJsExport = createPureJsExportService({ getMainWindow, getParentWindow })
  const trusted = (event) => !isTrustedSender || isTrustedSender(event)
  ipcMain.handle('dialog:openFiles', async (event) => {
    const res = await dialog.showOpenDialog(getParentWindow(event), {
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Markdown', extensions: markdownExtensions },
        { name: 'All Files', extensions: ['*'] }
      ]
    })
    return res.canceled ? [] : res.filePaths
  })

  ipcMain.handle('dialog:openAttachments', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      title: 'Attach Files'
    })
    return res.canceled ? [] : res.filePaths
  })

  // 段落 › 插入图片 — pick image files. The renderer then feeds each file to the
  // normal image persister, so it lands in ./assets exactly like a pasted one.
  ipcMain.handle('dialog:pickImages', async (event) => {
    const res = await dialog.showOpenDialog(getParentWindow(event), {
      title: '选择图片',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })
    return res.canceled ? [] : res.filePaths
  })

  // 段落 › 插入音频 / 视频 — pick one or more media files. The renderer copies
  // each through the same persister as images (so it lands in ./assets beside
  // the note) and inserts an HTML <audio>/<video> block.
  ipcMain.handle('dialog:pickMedia', async (event, kind) => {
    const audio = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'flac', 'opus']
    const video = ['mp4', 'webm', 'ogv', 'mov', 'm4v', 'mkv']
    const want = kind === 'audio' ? audio : kind === 'video' ? video : [...video, ...audio]
    const res = await dialog.showOpenDialog(getParentWindow(event), {
      title: kind === 'audio' ? '选择音频' : kind === 'video' ? '选择视频' : '选择音频或视频',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: kind === 'audio' ? '音频' : kind === 'video' ? '视频' : '音频 / 视频', extensions: want },
        { name: 'All Files', extensions: ['*'] }
      ]
    })
    return res.canceled ? [] : res.filePaths
  })

  ipcMain.handle('dialog:openFolder', async (event) => {    const res = await dialog.showOpenDialog(getParentWindow(event), { properties: ['openDirectory'] })
    return res.canceled ? null : res.filePaths[0]
  })

  ipcMain.handle('dialog:saveAs', async (event, defaultName) => {
    const res = await dialog.showSaveDialog(getParentWindow(event), {
      defaultPath: defaultName || 'Untitled.md',
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
    })
    return res.canceled ? null : res.filePath
  })

  ipcMain.handle('pdf:preview', (event, payload) => trusted(event)
    ? pdfExport.createPreview(event, payload)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('pdf:savePreview', (event, payload) => trusted(event)
    ? pdfExport.savePreview(event, payload)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('pdf:disposePreview', (event, token) => trusted(event)
    ? pdfExport.disposePreview(event, token)
    : false)
  ipcMain.handle('html:preview', (event, payload) => trusted(event)
    ? htmlExport.createPreview(event, payload)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('html:savePreview', (event, payload) => trusted(event)
    ? htmlExport.savePreview(event, payload)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('html:disposePreview', (event, token) => trusted(event)
    ? htmlExport.disposePreview(event, token)
    : false)
  ipcMain.handle('pandoc:detect', (event) => trusted(event)
    ? pandocExport.detect()
    : { available: false, path: null, version: null, error: 'Untrusted renderer.' })
  ipcMain.handle('pandoc:selectExecutable', (event) => trusted(event)
    ? pandocExport.chooseExecutable(event)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('pandoc:export', async (event, payload) => {
    if (!trusted(event)) return { ok: false, error: 'Untrusted renderer.' }
    const format = payload?.format
    // Pandoc stays the preferred engine when installed; for docx/epub only,
    // fall back to the bundled pure-JS converter when Pandoc is missing.
    const detected = await pandocExport.detect()
    if (!detected.available && (format === 'docx' || format === 'epub')) {
      return format === 'docx'
        ? pureJsExport.exportDocx(payload, event)
        : pureJsExport.exportEpub(payload, event)
    }
    return pandocExport.exportDocument(payload, event)
  })
  ipcMain.handle('purejs:docx', (event, payload) => trusted(event)
    ? pureJsExport.exportDocx(payload, event)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('purejs:epub', (event, payload) => trusted(event)
    ? pureJsExport.exportEpub(payload, event)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('pandoc:openResult', (event, kind) => trusted(event)
    ? pandocExport.openResult(kind === 'folder' ? 'folder' : 'file', event)
    : { ok: false, error: 'Untrusted renderer.' })
  ipcMain.handle('image:export', (event, payload) => trusted(event)
    ? imageExport.exportImage(event, payload)
    : { ok: false, error: 'Untrusted renderer.' })
}
