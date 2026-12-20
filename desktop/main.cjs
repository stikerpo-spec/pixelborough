const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')
const { checkRelease } = require('./updates.cjs')
const version = require('../package.json').version

let mainWindow = null
let availableRelease = null
let checking = null
let downloading = false
let downloadStartTimer = null
let downloadName = ''
const primary = app.requestSingleInstanceLock()

function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.focus()
    return
  }
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#111827',
    autoHideMenuBar: true,
    fullscreen: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  })
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault()
      mainWindow?.setFullScreen(!mainWindow.isFullScreen())
    }
  })
  const session = mainWindow.webContents.session
  const handleDownload = (_event, item, contents) => {
    if (!downloading || !mainWindow || contents !== mainWindow.webContents) return
    clearTimeout(downloadStartTimer)
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), downloadName) })
    const report = state => mainWindow?.webContents.send('prism:download-progress', {
      state, received: item.getReceivedBytes(), total: item.getTotalBytes(),
      ...(state === 'completed' ? { path: item.getSavePath() } : {}),
    })
    item.on('updated', () => report('progress'))
    item.once('done', (_e, state) => {
      downloading = false
      report(state === 'completed' ? 'completed' : state === 'cancelled' ? 'cancelled' : 'failed')
    })
  }
  session.on('will-download', handleDownload)
  mainWindow.once('closed', () => { session.removeListener('will-download', handleDownload); clearTimeout(downloadStartTimer); downloading = false })
  mainWindow.loadFile(path.resolve(__dirname, '..', 'dist', 'index.html'))
    .catch(error => console.error('Unable to load the game build:', error))
}

ipcMain.handle('prism:fullscreen', () => {
  if (!mainWindow) return false
  mainWindow.setFullScreen(!mainWindow.isFullScreen())
  return mainWindow.isFullScreen()
})
ipcMain.handle('prism:check-update', async () => {
  if (!checking) {
    checking = checkRelease(version).then(release => {
      availableRelease = release
      return { version, release }
    }).catch(() => ({ version, release: null, error: 'Update-Dienst nicht erreichbar.' }))
      .finally(() => { checking = null })
  }
  return checking
})
ipcMain.handle('prism:download-update', () => {
  if (!mainWindow || !availableRelease || downloading) return false
  downloading = true
  downloadName = availableRelease.name
  downloadStartTimer = setTimeout(() => {
    downloading = false
    mainWindow?.webContents.send('prism:download-progress', { state: 'failed' })
  }, 30000)
  mainWindow.webContents.downloadURL(availableRelease.url)
  return true
})

if (!primary) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })
  app.whenReady().then(createWindow)
  app.on('activate', createWindow)
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
