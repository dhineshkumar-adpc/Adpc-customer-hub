const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('native', {
  isElectron: true,
  readTool: key => ipcRenderer.invoke('tool:read', key),
  saveBackup: (name, json) => ipcRenderer.invoke('backup:save', name, json),
  chooseBackupFolder: () => ipcRenderer.invoke('backup:choose'),
  openBackupFolder: () => ipcRenderer.invoke('backup:folder'),
  htmlToPdf: html => ipcRenderer.invoke('pdf:html', html)
});
