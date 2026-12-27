// Game Night as a desktop program: starts the game server inside the app and opens the host screen in a window.
const { app, BrowserWindow, Menu, shell, dialog, clipboard } = require('electron');
const path = require('path'), fs = require('fs'), net = require('net');
const { songsPlace, oldHome, NAME } = require('./folders'), { bringSongs } = require('../lib/songfolder');

// players, points and settings: always the same place, however the game was installed
app.setPath('userData', path.join(app.getPath('appData'), 'game-night-platform'));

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
// The game was here before, as an unzipped folder: take its songs along and remove its icons, so that nobody starts the old one.
async function takeOver(songs) {
  const links = [app.getPath('desktop'), path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs')].map(d => path.join(d, 'Game Night.lnk'));
  for (const l of links) try {
    const old = fs.existsSync(l) && oldHome(shell.readShortcutLink(l).target);
    if (!old) continue;
    if (!(await bringSongs(old, songs)).failed) fs.unlinkSync(l);
  } catch (e) { console.error('Old songs:', e.message); }
}
// An icon for the songs next to the icon of the game, if the host wanted icons (question of the installer). Only once: whoever deletes it does not get it back.
function songsIcon(dir) {
  try {
    if (cfg.songsIcon || !fs.existsSync(path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop', 'Game Night.lnk'))) return;
    if (!shell.writeShortcutLink(path.join(app.getPath('desktop'), NAME + '.lnk'), 'create', { target: dir, description: 'Your songs for Game Night' })) return;
    cfg.songsIcon = true; fs.writeFileSync(cfgFile, JSON.stringify(cfg));
  } catch (e) { console.error('Icon for the songs:', e.message); }
}
app.whenReady().then(async () => {
  port = await freePort(cfg.port);
  process.env.DATA_DIR = path.join(userData, 'data');
  process.env.PORT = String(port);
  const place = songsPlace({ packaged: app.isPackaged, execPath: process.execPath, music: app.getPath('music'), root: path.join(__dirname, '..') });
  process.env.SONGS_DIR = place.dir; process.env.OLD_SONGS_HOME = place.old;
  fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
  const game = require(path.join(__dirname, '..', 'server.js')); saveNow = game.saveNow; const openFolder = game.showFolder = dir => shell.openPath(dir);
  await new Promise(r => setTimeout(r, 600));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Game Night', submenu: [
      { label: 'Host screen', accelerator: 'F1', click: () => { if (main) main.focus(); } },
      { label: 'Open TV screen', accelerator: 'F2', click: openTv },
      { label: 'Toggle full screen (TV)', accelerator: 'F11', click: () => { const w = BrowserWindow.getFocusedWindow(); if (w) w.setFullScreen(!w.isFullScreen()); } },
      { label: 'How players join…', accelerator: 'F3', click: showJoinInfo },
      { label: 'Open the folder ' + NAME, click: () => { try { fs.mkdirSync(place.dir, { recursive: true }); } catch { /* the server creates it */ } openFolder(place.dir); } },
      { label: 'Open data folder', click: () => shell.openPath(process.env.DATA_DIR) },
      { type: 'separator' }, { role: 'quit', label: 'Quit' } ] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] }
  ]));
  // big enough for the picture of the game next to the controls (when there is no TV)
  const area = require('electron').screen.getPrimaryDisplay().workAreaSize; main = openWindow('host', { width: Math.min(1440, area.width), height: Math.min(900, area.height) });
  main.on('closed', () => { main = null; app.quit(); });
  if (app.isPackaged && process.platform === 'win32') { songsIcon(place.dir); takeOver(place.dir); }
});
app.on('second-instance', () => { if (main) { if (main.isMinimized()) main.restore(); main.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => saveNow());   // the very last change of the evening is kept too
