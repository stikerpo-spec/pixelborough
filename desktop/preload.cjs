const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('prismDesktop', {
  checkUpdate: () => ipcRenderer.invoke('prism:check-update'),
  getUpdateState: () => ipcRenderer.sendSync('prism:update-state'),
  downloadUpdate: () => ipcRenderer.invoke('prism:install'),
  markUpdatesSeen: () => ipcRenderer.invoke('prism:seen'),
  storageGet: key => ipcRenderer.sendSync('prism:storage-get', key),
  storageSet: (key, value) => ipcRenderer.sendSync('prism:storage-set', key, value),
  toggleFullscreen: () => ipcRenderer.invoke('prism:fullscreen'),
  onDownload: callback => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on('prism:download-progress', listener)
    return () => ipcRenderer.removeListener('prism:download-progress', listener)
  },
})
