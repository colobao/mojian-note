// Image export service (0.14.22). Renders the document's standalone HTML in a
// hidden BrowserWindow, then captures the full page with captureScreenshot
// (captureBeyondViewport) to PNG or JPEG. Mirrors the PDF/HTML export service
// shape: staged images via stagePdfImages, standalone document via
// buildHtmlDocument, save-dialog + save-dir preference reuse.
import { BrowserWindow, app, dialog, net, shell } from 'electron'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { buildHtmlDocument } from './html-document.js'
import { stagePdfImages } from './pdf-images.js'
import { getSaveDirFor, recordSaveDir } from './export-prefs.js'

const RESOURCE_WAIT_MS = 12000
const MAX_SOURCE_HTML = 50 * 1024 * 1024

export function createImageExportService({ getMainWindow, getParentWindow = () => getMainWindow() }) {
  const exportImage = async (event, { source, format = 'png', defaultName, sourcePath, targetPath } = {}) => {
    const html = typeof source === 'string' ? source : source?.html
    if (typeof html !== 'string' || !html.trim()) throw new Error('Image source is empty')
    if (html.length > MAX_SOURCE_HTML) throw new Error('Image source is too large')

    const tempDir = join(app.getPath('temp'), `horsemd-image-${randomUUID()}`)
    await fs.mkdir(tempDir, { recursive: true })
    let window = null
    try {
      const prepared = await stagePdfImages(source, {
        assetsDir: tempDir,
        fetchImpl: (url, init) => net.fetch(url, init),
        signal: undefined
      })
      const docHtml = buildHtmlDocument(prepared.source, {})
      const tempHtml = join(tempDir, 'index.html')
      await fs.writeFile(tempHtml, docHtml, 'utf8')

      window = new BrowserWindow({
        show: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
      })
      window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      await window.loadFile(tempHtml)
      // Let web fonts/images settle before measuring the content box.
      await window.webContents.executeJavaScript(
        `new Promise((resolve) => setTimeout(resolve, 300))`,
        true
      )
      const fmt = format === 'jpeg' || format === 'jpg' ? 'jpeg' : 'png'
      const image = await window.webContents.capturePage({ fullPage: true })
      const size = image.getSize()
      const shot = fmt === 'jpeg' ? image.toJPEG(85) : image.toPNG()

      const ext = fmt === 'jpeg' ? '.jpg' : '.png'
      const fileName = `${defaultName || 'Untitled'}${ext}`
      let filePath
      if (typeof targetPath === 'string' && targetPath.trim()) {
        filePath = targetPath
      } else {
        const startDir = await getSaveDirFor(sourcePath)
        const result = await dialog.showSaveDialog(getParentWindow(event), {
          defaultPath: startDir ? join(startDir, fileName) : fileName,
          filters: fmt === 'jpeg' ? [{ name: 'JPEG', extensions: ['jpg', 'jpeg'] }] : [{ name: 'PNG', extensions: ['png'] }]
        })
        if (result.canceled || !result.filePath) return { canceled: true }
        filePath = result.filePath
      }
      await fs.writeFile(filePath, shot)
      await recordSaveDir(sourcePath, dirname(filePath))
      shell.openPath(filePath)
      return { ok: true, path: filePath, width: size.width, height: size.height }
    } finally {
      if (window && !window.isDestroyed()) window.destroy()
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }

  return { exportImage }
}
