const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { checkUpdate, installUpdate, readState, markSeen } = require('./updates.cjs')
const version = require('../package.json').version

let mainWindow = null
let state = null
let available = null
let checking = null
let installing = false
let savedData = {}
const storageKeys = new Set(['prism-run.skin.v1', 'prism-run.progress.v1', 'prism-run.name', 'prism-run.map', 'prism-run.campaign.v1', 'arena3d.leaderboard.v1'])
const primary = app.requestSingleInstanceLock()
const root = () => app.getPath('userData')
const bundledIndex = () => path.resolve(__dirname, '..', 'dist', 'index.html')
ipcMain.on('prism:storage-get', (event, key) => {
  event.returnValue = storageKeys.has(key) ? savedData[key] ?? null : null
})
ipcMain.on('prism:update-state', event => {
  event.returnValue = state ? { version: state.version, notes: state.notes, unseen: state.unseen, release: null } : null
})
ipcMain.on('prism:storage-set', (event, key, value) => {
  if (!storageKeys.has(key) || typeof value !== 'string' || value.length > 100000) { event.returnValue = false; return }
  try {
    savedData[key] = value
    fs.writeFileSync(path.join(root(), 'player-data.json'), JSON.stringify(savedData))
    event.returnValue = true
  } catch { event.returnValue = false }
})

async function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) { mainWindow.focus(); return }
  try { savedData = JSON.parse(fs.readFileSync(path.join(root(), 'player-data.json'), 'utf8')) } catch { savedData = {} }
  state = await readState(root(), version)
  mainWindow = new BrowserWindow({
    width: 1440, height: 900, minWidth: 800, minHeight: 600,
    backgroundColor: '#111827', autoHideMenuBar: true, fullscreen: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  })
  mainWindow.on('closed', () => { mainWindow = null })
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault()
      mainWindow?.setFullScreen(!mainWindow.isFullScreen())
    }
  })
  await mainWindow.loadFile(state.index || bundledIndex())
}
ipcMain.handle('prism:fullscreen', () => {
  if (!mainWindow) return false
  mainWindow.setFullScreen(!mainWindow.isFullScreen())
  return mainWindow.isFullScreen()
})
ipcMain.handle('prism:check-update', async () => {
  if (!checking) {
    checking = checkUpdate(state.version).then(release => {
      available = release
      return { version: state.version, notes: state.notes, unseen: state.unseen, release }
    }).catch(() => ({
      version: state.version, notes: state.notes, unseen: state.unseen,
      release: null, error: 'Update-Dienst nicht erreichbar.',
    })).finally(() => { checking = null })
  }
  return checking
})
ipcMain.handle('prism:seen', async () => {
  await markSeen(root(), state.version)
  state.unseen = false
})
ipcMain.handle('prism:install', async () => {
  if (!available || installing || !mainWindow) return false
  installing = true
  try {
    await installUpdate(root(), available, fetch, progress => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('prism:download-progress', progress)
    })
    state = await readState(root(), version)
    available = null
    // Let the renderer receive the result before loading the new game content.
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) void mainWindow.loadFile(state.index || bundledIndex())
    }, 350)
    return true
  } catch {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('prism:download-progress', { state: 'failed' })
    return false
  } finally { installing = false }
})
if (!primary) app.quit()
else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })
  app.whenReady().then(createWindow).catch(console.error)
  app.on('activate', () => void createWindow())
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
}
