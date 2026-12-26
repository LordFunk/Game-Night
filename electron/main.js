// Game Night as a desktop program: starts the game server inside the app and opens the host screen in a window.
const { app, BrowserWindow, Menu, shell, dialog, clipboard } = require('electron');
const path = require('path'), fs = require('fs'), net = require('net');

if (!app.requestSingleInstanceLock()) { app.quit(); return; }

const userData = app.getPath('userData');
const cfgFile = path.join(userData, 'settings.json');
let cfg = { port: 3000 };
try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(cfgFile, 'utf8')) }; } catch { /* first start */ }

const freePort = start => new Promise(resolve => {
  const tryPort = p => { const s = net.createServer(); s.once('error', () => tryPort(p + 1)); s.once('listening', () => s.close(() => resolve(p))); s.listen(p, '0.0.0.0'); };
  tryPort(start);
});

let main = null, tv = null, port = 3000, saveNow = () => {};
const url = view => `http://localhost:${port}/?view=${view}`;

function openWindow(view, opts = {}) {
  const w = new BrowserWindow({ width: 460, height: 900, backgroundColor: '#0e1424', autoHideMenuBar: false, title: 'Game Night', webPreferences: { autoplayPolicy: 'no-user-gesture-required' }, ...opts });
  w.loadURL(url(view));
  w.webContents.setWindowOpenHandler(({ url: u }) => { shell.openExternal(u); return { action: 'deny' }; });
  return w;
}
function openTv() {
  if (tv && !tv.isDestroyed()) { tv.focus(); return; }
  tv = openWindow('display', { width: 1280, height: 720, title: 'Game Night – TV' });
  tv.on('closed', () => { tv = null; });
}
async function showJoinInfo() {
  const r = await fetch(`http://localhost:${port}/api/info`).then(x => x.json()).catch(() => ({}));
  const join = r.joinUrl || r.url || `http://<this computer>:${port}/?view=join`;
  const b = await dialog.showMessageBox(main, { type: 'info', title: 'How players join', message: 'Players open this address (same Wi-Fi):', detail: `${join}\n\nHost on a tablet or phone (same Wi-Fi): ${join.replace('view=join', 'view=host').replace(/&code=\d+/, '')}\n\nOn the first start Windows asks to allow the program on the network – choose "Allow" (private networks), otherwise phones cannot connect.`, buttons: ['Close', 'Copy address'] });
  if (b.response === 1) clipboard.writeText(join);
}
app.whenReady().then(async () => {
  port = await freePort(cfg.port);
  process.env.DATA_DIR = path.join(userData, 'data');
  process.env.PORT = String(port);
  // Songs folder: "Game Night\Songs" next to the "app" folder (zip the whole Game Night folder to share the game with its songs)
  process.env.SONGS_DIR = app.isPackaged ? path.join(path.dirname(process.execPath), '..', 'Songs') : path.join(__dirname, '..', 'Songs');
  process.env.CHAIRS_DIR = path.join(path.dirname(process.env.SONGS_DIR), 'Musical chairs music');
  fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
  saveNow = require(path.join(__dirname, '..', 'server.js')).saveNow;
  await new Promise(r => setTimeout(r, 600));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Game Night', submenu: [
      { label: 'Host screen', accelerator: 'F1', click: () => { if (main) main.focus(); } },
      { label: 'Open TV screen', accelerator: 'F2', click: openTv },
      { label: 'Toggle full screen (TV)', accelerator: 'F11', click: () => { const w = BrowserWindow.getFocusedWindow(); if (w) w.setFullScreen(!w.isFullScreen()); } },
      { label: 'How players join…', accelerator: 'F3', click: showJoinInfo },
      { label: 'Open Songs folder', click: () => { try { fs.mkdirSync(process.env.SONGS_DIR, { recursive: true }); } catch { /* server creates it */ } shell.openPath(path.resolve(process.env.SONGS_DIR)); } },
      { label: 'Open musical chairs music folder', click: () => { try { fs.mkdirSync(process.env.CHAIRS_DIR, { recursive: true }); } catch { /* server creates it */ } shell.openPath(path.resolve(process.env.CHAIRS_DIR)); } },
      { label: 'Open data folder', click: () => shell.openPath(process.env.DATA_DIR) },
      { type: 'separator' }, { role: 'quit', label: 'Quit' } ] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] }
  ]));
  // big enough for the picture of the game next to the controls (when there is no TV)
  const area = require('electron').screen.getPrimaryDisplay().workAreaSize; main = openWindow('host', { width: Math.min(1440, area.width), height: Math.min(900, area.height) });
  main.on('closed', () => { main = null; app.quit(); });
});
app.on('second-instance', () => { if (main) { if (main.isMinimized()) main.restore(); main.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => saveNow());   // the very last change of the evening is kept too
