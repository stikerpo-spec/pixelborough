const { app, BrowserWindow } = require('electron')
const path = require('node:path')

let mainWindow = null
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
  })
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.maximize()
  mainWindow.loadFile(path.resolve(__dirname, '..', 'dist', 'index.html'))
    .catch(error => console.error('Unable to load the game build:', error))
}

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
