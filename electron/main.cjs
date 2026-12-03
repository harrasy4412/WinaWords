const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const isDev = process.env.NODE_ENV === 'development';

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 920,
    minHeight: 620,
    title: 'LokalDoc',
    icon: path.join(__dirname, '../public/pwa-512x512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Security: disallow external navigation in desktop wrapper
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('http://localhost:3000') && !url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.handle('lokaldoc:open-docx', async () => {
  const res = await dialog.showOpenDialog({
    title: 'Buka Dokumen Word (.docx)',
    properties: ['openFile'],
    filters: [{ name: 'Dokumen Word', extensions: ['docx'] }],
  });
  if (res.canceled || res.filePaths.length === 0) {
    return null;
  }
  const filePath = res.filePaths[0];
  const buf = fs.readFileSync(filePath);
  return {
    name: path.basename(filePath),
    data: Array.from(buf),
  };
});

ipcMain.handle('lokaldoc:save-docx', async (_event, payload) => {
  const defaultName = (payload && payload.defaultName) || 'Dokumen.docx';
  const data = (payload && payload.data) || [];
  const res = await dialog.showSaveDialog({
    title: 'Simpan Dokumen Word (.docx)',
    defaultPath: defaultName,
    filters: [{ name: 'Dokumen Word', extensions: ['docx'] }],
  });
  if (res.canceled || !res.filePath) {
    return { saved: false };
  }
  fs.writeFileSync(res.filePath, Buffer.from(data));
  return { saved: true, path: res.filePath };
});

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
