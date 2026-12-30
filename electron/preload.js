'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isElectron: true,
  onMenuAction(callback) {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('menu-action', handler);
    return () => ipcRenderer.removeListener('menu-action', handler);
  },
  appInfo() {
    return ipcRenderer.invoke('app:info');
  },
  toggleFullscreen() {
    ipcRenderer.send('window:fullscreen');
  },
  minimize() {
    ipcRenderer.send('window:minimize');
  },
  close() {
    ipcRenderer.send('window:close');
  }
});
