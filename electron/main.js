'use strict';

const { app, BrowserWindow, Menu, ipcMain, shell, nativeTheme } = require('electron');
const path = require('path');

const isDev = process.argv.includes('--dev');
let mainWindow = null;

/** @type {BrowserWindow | null} */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 960,
    minHeight: 680,
    show: false,
    title: 'Neon Serpent',
    backgroundColor: '#05070f',
    autoHideMenuBar: process.platform !== 'darwin',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'app', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open external links in the user's browser, never inside the game.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

function send(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu-action', action);
  }
}

function buildMenu() {
  const isMac = process.platform === 'darwin';

  /** @type {Electron.MenuItemConstructorOptions[]} */
  const template = [
    ...(isMac
      ? [{
          label: app.name,
          submenu: [
            { role: 'about', label: 'About Neon Serpent' },
            { type: 'separator' },
            { label: 'Credits — Asad Rashid', click: () => send('credits') },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' }
          ]
        }]
      : []),
    {
      label: 'Game',
      submenu: [
        { label: 'New Game', accelerator: 'CmdOrCtrl+N', click: () => send('new-game') },
        { label: 'Pause / Resume', accelerator: 'CmdOrCtrl+P', click: () => send('pause') },
        { label: 'Restart Chapter', accelerator: 'CmdOrCtrl+R', click: () => send('restart') },
        { type: 'separator' },
        { label: 'Chapters', accelerator: 'CmdOrCtrl+K', click: () => send('chapters') },
        { label: 'Main Menu', accelerator: 'CmdOrCtrl+M', click: () => send('menu') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'togglefullscreen' },
        { label: 'Toggle Toolbar', accelerator: 'CmdOrCtrl+Shift+T', click: () => send('toggle-toolbar') },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        ...(isDev ? [{ type: 'separator' }, { role: 'toggleDevTools' }] : [])
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'How to Play', accelerator: 'F1', click: () => send('help') },
        { label: 'Chapter Guide', click: () => send('chapters') },
        { label: 'Power-Ups', click: () => send('help-powerups') },
        { type: 'separator' },
        { label: 'Credits', click: () => send('credits') },
        { label: 'About Asad Rashid', click: () => send('about') }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark';
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  platform: process.platform,
  arch: process.arch,
  electron: process.versions.electron,
  chrome: process.versions.chrome
}));

ipcMain.on('window:fullscreen', () => {
  if (!mainWindow) return;
  mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

ipcMain.on('window:minimize', () => mainWindow && mainWindow.minimize());
ipcMain.on('window:close', () => mainWindow && mainWindow.close());
