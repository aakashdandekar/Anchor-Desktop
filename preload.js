const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('anchorApi', {
  quit: () => ipcRenderer.invoke('app:quit'),
  ptySpawn: (payload) => ipcRenderer.invoke('pty:spawn', payload),
  ptyWrite: (tabId, data) => ipcRenderer.invoke('pty:write', { tabId, data }),
  ptyResize: (tabId, cols, rows) => ipcRenderer.invoke('pty:resize', { tabId, cols, rows }),
  ptyClose: (tabId) => ipcRenderer.invoke('pty:close', { tabId }),
  onPtyData: (cb) => ipcRenderer.on('pty:data', (_event, payload) => cb(payload)),
  onPtyExit: (cb) => ipcRenderer.on('pty:exit', (_event, payload) => cb(payload)),
});
