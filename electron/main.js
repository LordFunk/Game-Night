// Game Night as a desktop program: starts the game server inside the app and opens the host screen in a window.
const { app, BrowserWindow, Menu, shell, dialog, clipboard } = require('electron');
const path = require('path'), fs = require('fs'), net = require('net');

if (!app.requestSingleInstanceLock()) { app.quit(); return; }

const userData = app.getPath('userData');
const cfgFile = path.join(userData, 'settings.json');
let cfg = { pin: '2468', port: 3000 };
try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(cfgFile, 'utf8')) }; } catch { /* first start */ }
const saveCfg = () => { try { fs.mkdirSync(userData, { recursive: true }); fs.writeFileSync(cfgFile, JSON.stringify(cfg)); } catch { /* ignore */ } };

const freePort = start => new Promise(resolve => {
  const tryPort = p => { const s = net.createServer(); s.once('error', () => tryPort(p + 1)); s.once('listening', () => s.close(() => resolve(p))); s.listen(p, '0.0.0.0'); };
  tryPort(start);
});

let main = null, tv = null, port = 3000, saveNow = () => {};
const url = view => `http://localhost:${port}/?view=${view}`;

function openWindow(view, opts = {}) {
  const w = new BrowserWindow({ width: 460, height: 900, backgroundColor: '#0e1424', autoHideMenuBar: false, title: 'Game Night', ...opts });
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
  const b = await dialog.showMessageBox(main, { type: 'info', title: 'How players join', message: 'Players open this address (same Wi-Fi):', detail: `${join}\n\nHost on a tablet or phone (same Wi-Fi): ${join.replace('view=join', 'view=host').replace(/&code=\d+/, '')}\nHost PIN: ${cfg.pin}\n\nOn the first start Windows asks to allow the program on the network – choose "Allow" (private networks), otherwise phones cannot connect.`, buttons: ['Close', 'Copy address'] });
  if (b.response === 1) clipboard.writeText(join);
}
async function changePin() {
  // simple prompt window: restart with the new PIN
  const w = new BrowserWindow({ width: 360, height: 180, parent: main, modal: true, resizable: false, autoHideMenuBar: true, webPreferences: { nodeIntegration: true, contextIsolation: false } });
  w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="font-family:sans-serif;padding:16px"><b>New host PIN</b><br><br><input id=p value="${cfg.pin}" style="font-size:20px;width:120px"> <button onclick="require('electron').ipcRenderer.send('pin',document.getElementById('p').value)">Save and restart</button></body>`));
  require('electron').ipcMain.once('pin', (e, v) => { const pin = String(v || '').trim(); if (pin) { cfg.pin = pin; saveCfg(); saveNow(); app.relaunch(); app.exit(0); } });
}

app.whenReady().then(async () => {
  port = await freePort(cfg.port);
  process.env.DATA_DIR = path.join(userData, 'data');
  process.env.PORT = String(port);
  process.env.HOST_PIN = cfg.pin;
  // Songs folder: "Game Night\Songs" next to the "app" folder (zip the whole Game Night folder to share the game with its songs)
  process.env.SONGS_DIR = app.isPackaged ? path.join(path.dirname(process.execPath), '..', 'Songs') : path.join(__dirname, '..', 'Songs');
  fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
  saveNow = require(path.join(__dirname, '..', 'server.js')).saveNow;
  await new Promise(r => setTimeout(r, 600));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Game Night', submenu: [
      { label: 'Host screen', accelerator: 'F1', click: () => { if (main) main.focus(); } },
      { label: 'Open TV screen', accelerator: 'F2', click: openTv },
      { label: 'Toggle full screen (TV)', accelerator: 'F11', click: () => { const w = BrowserWindow.getFocusedWindow(); if (w) w.setFullScreen(!w.isFullScreen()); } },
      { label: 'How players join…', accelerator: 'F3', click: showJoinInfo },
      { label: 'Change host PIN…', click: changePin },
      { label: 'Open Songs folder', click: () => { try { fs.mkdirSync(process.env.SONGS_DIR, { recursive: true }); } catch { /* server creates it */ } shell.openPath(path.resolve(process.env.SONGS_DIR)); } },
      { label: 'Open data folder', click: () => shell.openPath(process.env.DATA_DIR) },
      { type: 'separator' }, { role: 'quit', label: 'Quit' } ] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] }
  ]));
  main = openWindow('host');
  main.on('closed', () => { main = null; app.quit(); });
  setTimeout(showJoinInfo, 1200);
});
app.on('second-instance', () => { if (main) { if (main.isMinimized()) main.restore(); main.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => saveNow());   // the very last change of the evening is kept too
