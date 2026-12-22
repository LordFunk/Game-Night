const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const QRCode = require('qrcode');
const { WebSocketServer } = require('ws');
const { Store, uid } = require('./lib/store');
const { Engine, GameError } = require('./lib/engine');
const { viewFor } = require('./lib/views');
const { Spotify, SpotifyError } = require('./lib/spotify');

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const PORT = Number(process.env.PORT || 3000);
const HOST_PIN = String(process.env.HOST_PIN || '2468');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const store = new Store(DATA_DIR);
const hostToken = crypto.createHmac('sha256', store.state.secret).update('host:' + HOST_PIN).digest('hex');
const sockets = new Set();
let pending = false;
function scheduleBroadcast() {
  if (pending) return; pending = true;
  setTimeout(() => { pending = false; broadcast(); }, 25);
}
const engine = new Engine(store, scheduleBroadcast);
engine.syncSeed();
const spotify = new Spotify(DATA_DIR);
engine.music = c => { spotify.command(c).then(() => scheduleBroadcast(), e => engine.musicFailed(e.message)); };

// ---------- Songs folder (next to the program; see lib/songfolder.js) ----------
const SONGS_DIR = process.env.SONGS_DIR || path.join(ROOT, 'Songs');
const songFolder = require('./lib/songfolder');
const songsOk = songFolder.ensureFolder(SONGS_DIR);
let songBusy = false, songAgain = false, songInfo = { dir: SONGS_DIR, last: null };
async function rescanSongs() {
  if (!songsOk) return songInfo.last;
  if (songBusy) { songAgain = true; return songInfo.last; }
  songBusy = true;
  try { const r = engine.syncSongRows(await songFolder.scan(SONGS_DIR)); songInfo.last = { ...r, at: Date.now() }; scheduleBroadcast(); } catch (e) { songInfo.last = { error: e.message, at: Date.now() }; }
  songBusy = false; if (songAgain) { songAgain = false; setTimeout(rescanSongs, 500); }
  return songInfo.last;
}
rescanSongs();
try { let t; fs.watch(SONGS_DIR, { recursive: true }, () => { clearTimeout(t); t = setTimeout(rescanSongs, 2500); }); } catch { /* watching is optional: the Rescan button still works */ }

// ---------- network info (QR + address) ----------
function lanAddress() {
  const all = Object.values(os.networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal);
  const pri = all.find(n => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(n.address));
  return (pri || all[0])?.address || 'localhost';
}
const VERSION = require('./package.json').version;
function info() {
  const base = process.env.PUBLIC_URL || `http://${lanAddress()}:${PORT}`;
  const code = engine.g.settings.joinCode;
  return { version: VERSION, lang: engine.g.settings.lang || 'en', base, joinUrl: `${base}/?view=join${code ? `&code=${code}` : ''}`, code: code || null, songsDir: SONGS_DIR, songs: songInfo.last, spotify: { connected: spotify.status().connected, device: spotify.status().device }, displays: [...sockets].filter(s => s.role === 'display').length };
}

// ---------- websocket protocol ----------
const wss = new WebSocketServer({ server: null, noServer: true, maxPayload: 256 * 1024 });
function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
// Big parts of the host's screen (library, points history …) only travel when they really changed; the page keeps its last copy.
const HEAVY = ['items', 'library', 'programme', 'ledger', 'rounds', 'reviewRounds', 'history'];
function sendState(ws, nfo = info()) {
  if (!ws.role || ws.readyState !== 1) return;
  const state = viewFor(engine, ws.role, ws, { ...nfo, drawUrls: true });
  if (ws.role !== 'host' || !ws.delta) return send(ws, { type: 'state', state });
  const { items, ...library } = state.library; Object.assign(state, { items, library });
  const keep = []; ws.sent ||= {};
  for (const k of HEAVY) { const s = JSON.stringify(state[k]); if (ws.sent[k] === s) { keep.push(k); delete state[k]; } else ws.sent[k] = s; }
  send(ws, { type: 'state', state, keep });
}
function broadcast() { const n = info(); for (const ws of sockets) sendState(ws, n); }
function sendFx(msg) { for (const ws of sockets) if (ws.role === 'display' || ws.role === 'host') send(ws, { type: 'fx', ...msg }); }

const locked = () => { if (engine.blindLocked()) throw new GameError('Questions are hidden while the game master plays along (programme running). Leave the programme or finish the evening first.'); return true; };
const hostOps = {
  'scoring.preview': a => engine.preview(a.scoring),
  'settings.set': a => engine.setSettings(a),
  'team.create': a => engine.createTeams(a), 'team.update': a => engine.updateTeam(a), 'team.delete': a => engine.deleteTeam(a.teamId),
  'team.assign': a => engine.assign(a), 'team.random': a => engine.randomTeams(a),
  'player.rename': a => engine.renamePlayer(a), 'player.remove': a => engine.removePlayer(a.playerId),
  'score.adjust': a => engine.adjust(a), 'score.reverse': a => engine.reverseEntry(a.entryId, a.reason),
  'round.load': a => locked() && engine.loadItem(a.itemId, a), 'round.update': a => engine.updateRound(a), 'round.start': () => engine.startRound(),
  'closecall.dismiss': () => engine.dismissCloseCall(), 'round.hold': () => engine.holdRound(), 'round.pause': () => engine.pauseRound(), 'round.resume': () => engine.resumeRound(), 'round.close': () => engine.closeRound('Closed by host'),
  'round.reveal': () => engine.revealRound(), 'quip.next': () => engine.quipNext(), 'quip.open': () => engine.quipOpenVoting(), 'answer.review': a => engine.reviewAnswer(a), 'answer.award': a => engine.awardCustom(a), 'answer.reset': a => engine.resetPlayerAnswers(a.playerId),
  'playlist.play': a => engine.playPlaylist(a), 'playlist.next': () => engine.nextInPlaylist(),
  'game.end': () => engine.endGame(), 'game.revealNext': () => engine.revealNext(), 'game.revealReset': () => engine.revealReset(), 'game.autoReveal': () => engine.autoReveal(), 'game.new': a => engine.newGame(a),
  'round.manualScores': a => engine.manualScores(a), 'items.import': a => locked() && engine.importItems(a),
  'evening.start': a => engine.startEvening(a), 'evening.next': () => engine.nextStep(), 'step.back': () => engine.goBack(), 'game.showResult': () => engine.showGameResult(), 'evening.jump': a => engine.jumpToGame(a), 'evening.stop': () => engine.stopEvening(),
  'game.configure': a => engine.configureGame(a), 'game.quickTest': a => engine.quickTest(a), 'game.quickTestOff': () => engine.quickTestOff(), 'game.move': a => engine.moveGame(a), 'answer.reviewItem': a => engine.reviewItem(a),
  'game.settle': () => engine.settleNow(), 'tiebreak.flip': () => engine.flipCoin(), 'tiebreak.clear': () => engine.clearTiebreak(), 'library.starter': () => engine.loadStarterPack(),
  'bots.add': a => engine.addBots(a.count), 'bots.remove': () => engine.removeBots(),
  'awards.skip': () => engine.skipAwards(),
  'backup.now': () => store.backup(true),
  'item.save': a => locked() && engine.saveItem(a.item), 'item.delete': a => locked() && engine.deleteItem(a.id), 'item.duplicate': a => locked() && engine.duplicateItem(a.id),
  'practice.start': () => engine.startPractice(), 'practice.end': () => engine.endPractice(), 'round.extend': a => engine.extendRound(a || {}), 'notes.save': a => engine.saveNotes(a.text), 'played.restore': a => engine.restorePlayed(a), 'songs.rescan': () => { rescanSongs(); return null; }, 'media.songs': a => engine.makeSongQuestions(a), 'media.rename': a => engine.renameMedia(a), 'media.delete': a => engine.deleteMedia(a.id),
  'playlist.save': a => engine.savePlaylist(a), 'playlist.delete': a => engine.deletePlaylist(a.id),
  'preset.save': a => engine.savePreset(a), 'preset.delete': a => engine.deletePreset(a.id)
};
const playerOps = { profile: (ws, a) => engine.setProfile(ws.playerId, a), react: (ws, a) => { const r = engine.react(ws.playerId, a); if (r) sendFx({ fx: 'react', ...r }); }, answer: (ws, a) => engine.submitAnswer(ws.playerId, a), quipVote: (ws, a) => engine.quipVote(ws.playerId, a) };

const app = express();
const server = http.createServer(app);
server.on('upgrade', (req, socket, head) => wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req)));

wss.on('connection', ws => {
  ws.alive = true; ws.role = null; sockets.add(ws);
  ws.on('pong', () => { ws.alive = true; });
  ws.on('close', () => { sockets.delete(ws); if (ws.role === 'display') broadcast(); if (ws.role === 'player') engine.setConnected(ws.playerId, [...sockets].some(s => s.playerId === ws.playerId)); });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'hello') {
      ws.delta = !!m.delta; ws.sent = {};
      if (m.role === 'host' && m.token === hostToken) ws.role = 'host';
      else if (m.role === 'player' && engine.authPlayer(m.playerId, m.secret)) { ws.role = 'player'; ws.playerId = m.playerId; engine.setConnected(m.playerId, true); }
      else if (m.role === 'display') { ws.role = 'display'; setTimeout(broadcast, 50); }
      else return send(ws, { type: 'denied' });
      return sendState(ws);
    }
    if (m.type === 'time') return send(ws, { type: 'time', id: m.id, t: Date.now() });
    if (m.type !== 'rpc' || !ws.role) return;
    const arrived = Date.now();
    let result;
    try {
      if (ws.role === 'host' && hostOps[m.op]) result = hostOps[m.op](m.args || {});
      else if (ws.role === 'player' && playerOps[m.op]) result = playerOps[m.op](ws, m.args || {});
      else throw new GameError('Not allowed');
      send(ws, { type: 'res', id: m.id, ok: true, data: result ?? null, arrived });
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      send(ws, { type: 'res', id: m.id, ok: false, error: e instanceof GameError ? e.message : 'Server error' });
    }
  });
});
setInterval(() => { for (const ws of sockets) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
setInterval(() => engine.tick(), 100);

// ---------- HTTP ----------
app.use(express.json({ limit: '1mb' }));
app.use('/songs', express.static(SONGS_DIR, { maxAge: '1h' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '1h' }));
app.use('/vendor/htm', express.static(path.join(ROOT, 'node_modules', 'htm')));
app.use(express.static(path.join(ROOT, 'public')));

const hostAuth = (req, res, next) => (req.headers['x-host-token'] === hostToken ? next() : res.status(401).json({ error: 'Host login required' }));
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic', 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/ogg': '.ogg', 'audio/webm': '.webm', 'audio/aac': '.aac' };
// Browsers label the same file differently (Windows: .m4a = audio/x-m4a, .mp3 = audio/mp3, sometimes empty) — normalise by MIME alias, then by file extension.
const MIME_ALIAS = { 'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/mp3': 'audio/mpeg', 'audio/x-mpeg': 'audio/mpeg', 'audio/x-mp3': 'audio/mpeg', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'audio/x-aac': 'audio/aac', 'audio/x-ogg': 'audio/ogg', 'video/x-m4v': 'video/mp4', 'image/jpg': 'image/jpeg' };
const BY_EXT = { '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.aac': 'audio/aac', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.heic': 'image/heic' };
const normMime = f => { let m = MIME_ALIAS[f.mimetype] || f.mimetype; if (!EXT[m]) m = BY_EXT[path.extname(f.originalname || '').toLowerCase()] || m; f.mimetype = m; return m; };
// multer hands file names over as latin-1: restore umlauts / å ä ö in song titles
const utf8Name = n => { try { const u = Buffer.from(String(n || ''), 'latin1').toString('utf8'); return u.includes('\ufffd') ? n : u; } catch { return n; } };
const mkUpload = (limitMb, prefixes) => multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (_, f, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXT[normMime(f)] || ''}`) }),
  limits: { fileSize: limitMb * 1024 * 1024, files: 1 },
  fileFilter: (_, f, cb) => { const m = normMime(f); cb(null, !!EXT[m] && prefixes.some(p => m.startsWith(p))); }
});
const photoUpload = mkUpload(12, ['image/']);
const mediaUpload = mkUpload(1500, ['image/', 'video/', 'audio/']);
const typeOf = mime => mime.split('/')[0];

app.get('/drawing/:id', (req, res) => {
  const all = [engine.g.round, ...engine.g.rounds.map(r => r.snap)]; let a = null;
  for (const r of all) { a = r?.answers?.find(x => x.id === req.params.id && x.image); if (a) break; }
  const m = a && /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(a.image); if (!m) return res.status(404).end();
  res.set({ 'Cache-Control': 'private, max-age=86400', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" }).type(m[1]).send(Buffer.from(m[2], 'base64'));
});
app.get('/api/info', (req, res) => res.json(info()));
app.get('/api/qr.png', async (req, res) => {
  const u = String(req.query.u || '');
  if (!/^https?:\/\/[\w.:\-/?=&%]+$/.test(u) || u.length > 300) return res.status(400).end();
  res.type('png').send(await QRCode.toBuffer(u, { width: 420, margin: 2 }));
});
app.post('/api/host/login', (req, res) => (String(req.body.pin) === HOST_PIN ? res.json({ token: hostToken }) : res.status(401).json({ error: 'Wrong PIN' })));
app.post('/api/photo', photoUpload.single('file'), (req, res) => (req.file ? res.json({ url: `/uploads/${req.file.filename}` }) : res.status(400).json({ error: 'Send an image' })));
app.post('/api/join', (req, res) => { try { res.json(engine.join(req.body || {})); } catch (e) { res.status(e instanceof GameError ? 400 : 500).json({ error: e.message }); } });
app.post('/api/player/photo', photoUpload.single('file'), (req, res) => {
  const p = engine.authPlayer(req.body.playerId, req.body.secret);
  if (!p || !req.file) return res.status(400).json({ error: 'Not allowed' });
  engine.setPlayerPhoto(p.id, `/uploads/${req.file.filename}`); res.json({ url: `/uploads/${req.file.filename}` });
});
app.post('/api/host/media', hostAuth, mediaUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Unsupported file type (use mp4/webm video, mp3/m4a/wav audio, or an image)' });
  const m = engine.addMedia({ id: uid(), url: `/uploads/${req.file.filename}`, type: typeOf(req.file.mimetype), name: String(req.body.name || utf8Name(req.file.originalname) || 'Untitled').slice(0, 80), size: req.file.size, mime: req.file.mimetype, durationSec: Number(req.body.duration) > 0 ? Number(req.body.duration) : null, addedAt: Date.now() });
  if (m.type === 'audio' && req.body.autoSong !== '0') { try { engine.makeSongQuestions({ mediaIds: [m.id], game: 'music' }); } catch { /* optional */ } }
  res.json(m);
});
// ---- Spotify (Library -> Spotify card). Login must happen in a browser on THIS laptop because Spotify sends the browser back to 127.0.0.1.
const spRedirect = () => `http://127.0.0.1:${PORT}/spotify/callback`;
const spWrap = fn => async (req, res) => { try { res.json(await fn(req.body || {})); } catch (e) { res.status(e instanceof SpotifyError || e instanceof GameError ? 400 : 500).json({ error: e.message }); } };
app.get('/spotify/callback', async (req, res) => {
  try { if (req.query.error) throw new SpotifyError(String(req.query.error)); await spotify.finish(String(req.query.code || ''), String(req.query.state || '')); scheduleBroadcast(); res.type('html').send('<meta charset="utf-8"><body style="font-family:sans-serif;background:#0e1424;color:#fff;text-align:center;padding:3rem"><h1>🟢 Spotify is connected</h1><p>You can close this tab and go back to Game Night.</p>'); }
  catch (e) { res.status(400).type('html').send('<meta charset="utf-8"><body style="font-family:sans-serif;padding:3rem"><h1>Spotify login failed</h1><p>' + String(e.message).replace(/[<>&]/g, '') + '</p>'); }
});
app.get('/api/host/spotify/status', hostAuth, (req, res) => res.json({ ...spotify.status(), redirectUri: spRedirect() }));
app.post('/api/host/spotify/setup', hostAuth, spWrap(b => { spotify.setClientId(b.clientId); scheduleBroadcast(); return { ...spotify.status(), redirectUri: spRedirect() }; }));
app.post('/api/host/spotify/login', hostAuth, spWrap(() => ({ url: spotify.authUrl(spRedirect()) })));
app.post('/api/host/spotify/finish', hostAuth, spWrap(async b => { await spotify.finishFromUrl(b.url); scheduleBroadcast(); return spotify.status(); }));
app.post('/api/host/spotify/logout', hostAuth, spWrap(() => { spotify.logout(); scheduleBroadcast(); return spotify.status(); }));
app.post('/api/host/spotify/import', hostAuth, spWrap(async b => { const t = await spotify.playlistTracks(b.playlist); if (!t.length) throw new SpotifyError('That playlist has no playable songs.'); return { found: t.length, ...engine.addSpotifyTracks(t) }; }));
app.post('/api/host/spotify/clear', hostAuth, spWrap(() => engine.clearSpotifySongs()));
app.post('/api/host/spotify/test', hostAuth, spWrap(async b => { if (b.action === 'stop') { await spotify.pause(); return { ok: true }; } const it = engine.lib.items.find(i => i.spotifyUri); if (!it) throw new SpotifyError('Import a playlist first.'); await spotify.play(it.spotifyUri, (it.startSec || 0) * 1000); scheduleBroadcast(); return { ok: true, device: spotify.deviceName }; }));
app.post('/api/host/scenes', hostAuth, (req, res) => {
  try {
    const { makeScene } = require('./lib/scenes'), n = Math.min(100, Math.max(1, Number(req.body?.count) || 30)), have = new Set(engine.lib.items.map(i => i.id)), rows = [];
    for (let seed = 1; rows.length < n && seed < 5000; seed++) {
      const s = makeScene(seed * 13 + 1); if (have.has(s.id)) continue; have.add(s.id);
      const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.svg`; fs.writeFileSync(path.join(UPLOAD_DIR, name), s.svg);
      rows.push({ id: s.id, url: `/uploads/${name}`, size: Buffer.byteLength(s.svg), text: s.text });
    }
    res.json(engine.importScenes(rows));
  } catch (e) { res.status(e instanceof GameError ? 400 : 500).json({ error: e.message }); }
});
app.post('/api/host/pictures', hostAuth, async (req, res) => {
  try {
    const { CATEGORIES, fetchPictures } = require('./lib/pictures');
    const cats = (Array.isArray(req.body?.categories) ? req.body.categories : Object.keys(CATEGORIES)).filter(c => CATEGORIES[c]);
    if (!cats.length) throw new GameError('Pick at least one category.');
    let got; try { got = await (req.app.locals.fetchPictures || fetchPictures)(cats); } catch (e) { throw new GameError('Could not reach Wikipedia — is the laptop online? (' + e.message + ')'); }
    if (!got.rows.length) throw new GameError('No pictures came back.');
    for (const r of got.rows) {
      const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.jpg`; fs.writeFileSync(path.join(UPLOAD_DIR, name), r.buf);
      r.mediaId = engine.addMedia({ id: uid(), url: `/uploads/${name}`, type: 'image', name: r.names.en, size: r.buf.length, mime: 'image/jpeg', durationSec: 0 }).id; delete r.buf;
    }
    res.json({ ...engine.importPictureItems(got.rows), skipped: got.skipped.length });
  } catch (e) { res.status(e instanceof GameError ? 400 : 500).json({ error: e.message }); }
});
app.post('/api/host/team-photo', hostAuth, photoUpload.single('file'), (req, res) => {
  try { if (!req.file) throw new GameError('Send an image'); engine.updateTeam({ teamId: req.body.teamId, photo: `/uploads/${req.file.filename}` }); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/host/trivia', hostAuth, async (req, res) => {
  try { const list = await require('./lib/trivia').fetchMany(req.body || {}); if (!list.length) throw new GameError('No questions came back — try another category.'); res.json(engine.importTrivia(list)); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.get('/api/host/export', hostAuth, (req, res) => { res.setHeader('Content-Disposition', 'attachment; filename="game-night-export.json"'); res.json(store.state); });
app.use((err, req, res, next) => res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : 'Upload failed' }));
app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));

function shutdown() { store.flush(); process.exit(0); }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
server.listen(PORT, '0.0.0.0', () => {
  const i = info();
  console.log(`\nGame Night v${VERSION} is running\n  Host (your phone): ${i.base}/?view=host   PIN: ${HOST_PIN}${HOST_PIN === '2468' ? '   <- default, change with HOST_PIN' : ''}\n  TV display:        ${i.base}/?view=display\n  Players join:      ${i.joinUrl}\n`);
});
