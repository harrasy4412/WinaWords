const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lokaldocDesktop', {
  isElectron: true,
  openDocxFile: () => ipcRenderer.invoke('lokaldoc:open-docx'),
  saveDocxFile: (defaultName, data) =>
    ipcRenderer.invoke('lokaldoc:save-docx', { defaultName, data }),
});
