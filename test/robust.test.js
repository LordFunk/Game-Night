// Things that go wrong on a real evening: broken messages, no internet for a moment, a blocked file, extra network adapters.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const WebSocket = require('ws');
const { Store } = require('../lib/store');
const { Spotify } = require('../lib/spotify');
const { pickLanAddress } = require('../lib/lan');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn-rob-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('a broken or far too big message does not stop the server', async () => {
  const port = 4700 + Math.floor(Math.random() * 300), base = `http://127.0.0.1:${port}`;
  const proc = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, NO_PICTURES: "1", PORT: port, DATA_DIR: tmp(), SONGS_DIR: tmp() }, stdio: 'ignore' });
  try {
    let up = false; for (let i = 0; i < 100 && !up; i++) { try { await fetch(base + '/api/info'); up = true; } catch { await sleep(100); } }
    assert.ok(up, 'server started');
    for (const bad of ['null', '5', '"x"', '[]', '{', 'x'.repeat(300 * 1024)]) {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`); ws.on('error', () => {});
      await new Promise(r => ws.on('open', r)); ws.send(bad); await sleep(150); ws.terminate();
      assert.equal(proc.exitCode, null, 'still running after ' + bad.slice(0, 10));
    }
    assert.equal((await fetch(base + '/api/info')).status, 200);
  } finally { proc.kill(); }
});

test('Spotify: no internet or a Spotify outage keeps the login, only a refused login removes it', async () => {
  let mode = 'offline';
  const sp = new Spotify(tmp(), { fetchFn: async () => {
    if (mode === 'offline') throw new TypeError('fetch failed');
    if (mode === 'outage') return { ok: false, status: 503, json: async () => ({}) };
    if (mode === 'refused') return { ok: false, status: 400, json: async () => ({ error: 'invalid_grant', error_description: 'Refresh token revoked' }) };
    return { ok: true, status: 200, json: async () => ({ access_token: 'NEW', expires_in: 3600 }) };
  } });
  Object.assign(sp.s, { clientId: 'x', refresh: 'RT', access: 'OLD', expires: 0 });
  await assert.rejects(sp.access(), /reach Spotify/); assert.ok(sp.status().connected);
  mode = 'outage'; await assert.rejects(sp.access(), /503/); assert.ok(sp.status().connected);
  mode = 'ok'; assert.equal(await sp.access(), 'NEW');
  sp.s.expires = 0; mode = 'refused'; await assert.rejects(sp.access(), /expired/); assert.equal(sp.status().connected, false);
});

test('a blocked state file does not crash the game and is saved a moment later', async () => {
  const dir = tmp(), store = new Store(dir), rename = fs.renameSync, warn = console.warn; let blocked = 2;
  console.warn = () => {};
  fs.renameSync = (...a) => { if (blocked-- > 0) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return rename(...a); };
  try {
    store.state.game.name = 'Summer'; store.save();
    for (let i = 0; i < 60 && !fs.existsSync(store.file); i++) await sleep(50);
    assert.equal(JSON.parse(fs.readFileSync(store.file, 'utf8')).game.name, 'Summer'); assert.equal(store.dirty, false);
  } finally { fs.renameSync = rename; console.warn = warn; clearTimeout(store.timer); }
});

test('the join address prefers the real network over VPNs and virtual machines', () => {
  const ip = address => [{ family: 'IPv4', internal: false, address }];
  assert.equal(pickLanAddress({ 'VMware Network Adapter VMnet1': ip('192.168.253.1'), 'vEthernet (WSL)': ip('172.29.64.1'), NordLynx: ip('10.5.0.2'), WLAN: ip('192.168.1.20') }), '192.168.1.20');
  assert.equal(pickLanAddress({ Ethernet: ip('169.254.3.4'), 'Wi-Fi': ip('10.0.0.7') }), '10.0.0.7');
  assert.equal(pickLanAddress({ 'VMware Network Adapter VMnet1': ip('192.168.253.1') }), '192.168.253.1');
  assert.equal(pickLanAddress({}), 'localhost');
});

test('quitting while the file is locked for a moment still saves the last change', () => {
  const store = new Store(tmp()), rename = fs.renameSync, warn = console.warn, end = Date.now() + 350; console.warn = () => {};
  fs.renameSync = (...a) => { if (Date.now() < end) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return rename(...a); };
  try {
    store.state.game.name = 'Last change'; store.dirty = true; assert.equal(store.flushNow(), true);
    assert.equal(JSON.parse(fs.readFileSync(store.file, 'utf8')).game.name, 'Last change');
    fs.renameSync = () => { throw new Error('ENOSPC'); }; store.dirty = true; assert.equal(store.flushNow(3, 10), false); assert.equal(store.timer, null);   // a full disk must not block quitting
  } finally { fs.renameSync = rename; console.warn = warn; clearTimeout(store.timer); }
});
