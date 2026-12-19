const { app, BrowserWindow, ipcMain, shell, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const TOOLS = {
  license: 'license-certificate-generator.html',
  invoice: 'invoice-generator.html'
};
const cfgFile = () => path.join(app.getPath('userData'), 'backup-location.json');
const defaultBackupDir = () => path.join(app.getPath('documents'), 'ADPC CustomerHub Backups');
const backupDir = () => {
  try { const c = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); if (c.dir) return c.dir; } catch (e) {}
  return defaultBackupDir();
};

if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 1100, minHeight: 700,
    backgroundColor: '#14110b', show: false, title: 'ADPC Customer Hub',
    icon: path.join(__dirname, 'src', 'assets', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false
    }
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|mailto:|tel:)/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });
}

// ---- IPC ----
ipcMain.handle('tool:read', (_e, key) => {
  const f = TOOLS[key];
  if (!f) throw new Error('Unknown tool');
  return fs.readFileSync(path.join(__dirname, 'src', 'tools', f), 'utf8');
});

ipcMain.handle('backup:save', (_e, name, json) => {
  fs.mkdirSync(backupDir(), { recursive: true });
  const safe = String(name).replace(/[^\w.\-]+/g, '_');
  const p = path.join(backupDir(), safe);
  fs.writeFileSync(p, json, 'utf8');
  // keep only the latest 7 automatic backups
  const autos = fs.readdirSync(backupDir()).filter(f => /^auto-.*\.json$/.test(f)).sort();
  while (autos.length > 7) fs.unlinkSync(path.join(backupDir(), autos.shift()));
  return { path: p, size: fs.statSync(p).size };
});

ipcMain.handle('backup:choose', async () => {
  const r = await dialog.showOpenDialog({ title: 'Choose backup folder', defaultPath: backupDir(), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  fs.mkdirSync(path.dirname(cfgFile()), { recursive: true });
  fs.writeFileSync(cfgFile(), JSON.stringify({ dir: r.filePaths[0] }), 'utf8');
  return r.filePaths[0];
});

ipcMain.handle('backup:folder', () => {
  fs.mkdirSync(backupDir(), { recursive: true });
  shell.openPath(backupDir());
  return backupDir();
});

// Render an HTML string (e.g. the filled invoice) to a PDF buffer
ipcMain.handle('pdf:html', async (_e, html) => {
  const tmp = path.join(app.getPath('temp'), 'adpc_print_' + Date.now() + '.html');
  fs.writeFileSync(tmp, html, 'utf8');
  const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  try {
    await win.loadFile(tmp);
    await new Promise(r => setTimeout(r, 500));
    return await win.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: 'A4' });
  } finally {
    win.destroy();
    fs.unlink(tmp, () => {});
  }
});

app.whenReady().then(createWindow);
app.on('second-instance', () => {
  const w = BrowserWindow.getAllWindows()[0];
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});
app.on('window-all-closed', () => app.quit());
