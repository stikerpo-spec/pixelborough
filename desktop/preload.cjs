const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('prismDesktop', {
  checkUpdate: () => ipcRenderer.invoke('prism:check-update'),
  downloadUpdate: () => ipcRenderer.invoke('prism:download-update'),
  toggleFullscreen: () => ipcRenderer.invoke('prism:fullscreen'),
  onDownload: callback => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on('prism:download-progress', listener)
    return () => ipcRenderer.removeListener('prism:download-progress', listener)
  },
})
