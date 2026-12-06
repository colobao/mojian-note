// A downstream build must never install the upstream HorseMD release over itself.
export function registerLocalNoteUpdater({ipcMain}) {
  const state = {status:'idle'}
  ipcMain.handle('update:check', () => ({ok:false, error:'LocalNote Pro uses manual local builds.'}))
  ipcMain.handle('update:getState', () => state)
  ipcMain.handle('update:setMode', () => 'manual')
  ipcMain.handle('update:download', () => ({status:'error', error:'Upstream updates disabled in LocalNote Pro.'}))
  ipcMain.handle('update:cancel', () => state)
  ipcMain.handle('update:showFile', () => false)
  ipcMain.handle('update:install', () => false)
  return {cancelPendingInstall(){},markSessionEnding(){},runPendingInstall(){}}
}
