const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const QRCode = require('qrcode');
const { wifiText } = require('./lib/wifi');
const { WebSocketServer } = require('ws');
const { themeOf } = require('./lib/themes');
const { Store, uid } = require('./lib/store');
const { Engine, GameError } = require('./lib/engine');
const { viewFor } = require('./lib/views');
const { Spotify, SpotifyError } = require('./lib/spotify');
const { pickLanAddress } = require('./lib/lan');

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const PORT = Number(process.env.PORT || 3000);
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const store = new Store(DATA_DIR);
const log = new (require('./lib/log').Log)(DATA_DIR);
// There is no PIN: everybody in the home network may open the host page. Only pages from other addresses are kept out.
const ownPage = req => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };
const sockets = new Set();
let pending = false;
function scheduleBroadcast() {
  if (pending) return; pending = true;
  setTimeout(() => { pending = false; broadcast(); }, 25);
}
const engine = new Engine(store, scheduleBroadcast);
store.onProblem = () => { log.add(store.problem ? 'PROBLEM: the game cannot be saved' : 'saving works again'); scheduleBroadcast(); };
engine.log = t => log.add(t);
engine.syncSeed();
engine.onFx = m => sendFx(m); if (!process.env.NO_READING) engine.recording = require('./lib/reading').recording;
const spotify = new Spotify(DATA_DIR);
engine.music = c => { spotify.command(c).then(() => scheduleBroadcast(), e => engine.musicFailed(e.message)); };

// ---------- the folder GameNightSongs (see lib/songfolder.js) ----------
const SONGS_DIR = path.resolve(process.env.SONGS_DIR || path.join(ROOT, 'GameNightSongs'));
const songFolder = require('./lib/songfolder');
const songsOk = songFolder.ensureFolder(SONGS_DIR);
// Musical chairs has its own sub-folder. Empty = the built-in piano music.
const CHAIRS_DIR = path.join(SONGS_DIR, songFolder.CHAIRS);
songFolder.ensureChairs(CHAIRS_DIR);
// Once, at the first start after 1.0: the songs from the old folders. Only once, otherwise deleted songs would come back.
const MOVED = path.join(DATA_DIR, 'songs-moved.txt');
const songsMoved = fs.existsSync(MOVED) ? Promise.resolve() : songFolder.bringSongs(process.env.OLD_SONGS_HOME || ROOT, SONGS_DIR).then(r => { log.add(`old songs: ${r.copied} taken along, ${r.failed} failed`); if (!r.failed) fs.writeFileSync(MOVED, new Date().toISOString()); }).catch(e => log.add('old songs: ' + e.message));
async function rescanChairs() { await songsMoved; try { engine.chairSongs = await songFolder.scanChairs(CHAIRS_DIR); scheduleBroadcast(); } catch { /* the built-in music plays */ } }
setTimeout(rescanChairs, 300);
try { let t; fs.watch(CHAIRS_DIR, { recursive: true }, () => { clearTimeout(t); t = setTimeout(rescanChairs, 2500); }); } catch { /* looked at again with Rescan */ }
let songBusy = false, songAgain = false, songInfo = { dir: SONGS_DIR, last: null };
async function rescanSongs() {
  if (!songsOk) return songInfo.last;
  if (songBusy) { songAgain = true; return songInfo.last; }
  songBusy = true; await songsMoved;
  try { const r = engine.syncSongRows(await songFolder.scan(SONGS_DIR)); songInfo.last = { ...r, at: Date.now() }; scheduleBroadcast(); } catch (e) { songInfo.last = { error: e.message, at: Date.now() }; }
  songBusy = false; if (songAgain) { songAgain = false; setTimeout(rescanSongs, 500); }
  return songInfo.last;
}
rescanSongs();
try { let t; fs.watch(SONGS_DIR, { recursive: true }, () => { clearTimeout(t); t = setTimeout(rescanSongs, 2500); }); } catch { /* watching is optional: the Rescan button still works */ }

// ---------- network info (QR + address) ----------
const lanAddress = () => pickLanAddress(os.networkInterfaces());
const VERSION = require('./package.json').version;
function info() {
  const base = process.env.PUBLIC_URL || `http://${lanAddress()}:${PORT}`;
  const code = engine.g.settings.joinCode;
  return { version: VERSION, lang: engine.g.settings.lang || 'en', base, joinUrl: `${base}/?view=join${code ? `&code=${code}` : ''}`, code: code || null, songsDir: SONGS_DIR, chairsDir: CHAIRS_DIR, songs: songInfo.last, pictures: picInfo, spotify: { connected: spotify.status().connected, device: spotify.status().device }, displays: [...sockets].filter(s => s.role === 'display').length, tvs: [...sockets].filter(s => s.role === 'display' && !s.stage).length };   // displays: every big picture; tvs: without the one inside the host page of the laptop
}

// ---------- websocket protocol ----------
const wss = new WebSocketServer({ server: null, noServer: true, maxPayload: 256 * 1024, perMessageDeflate: { threshold: 200 * 1024, serverNoContextTakeover: true, clientNoContextTakeover: true, zlibDeflateOptions: { level: 3 } } });   // only the big question list is packed (6 MB -> about 1 MB over Wi-Fi)
function send(ws, msg, compress = false) { if (ws.readyState === 1) ws.send(JSON.stringify(msg), { compress }); }
// Big parts of the host's screen (library, points history …) only travel when they really changed; the page keeps its last copy.
const HEAVY = ['usukBox', 'items', 'library', 'programme', 'ledger', 'rounds', 'reviewRounds', 'history', 'allTime'];
function sendState(ws, nfo = info()) {
  if (!ws.role || ws.readyState !== 1) return;
  const state = viewFor(engine, ws.role, ws, { ...nfo, drawUrls: true });
  if (ws.role !== 'host' || !ws.delta) return send(ws, { type: 'state', state });
  const { items, ...library } = state.library; Object.assign(state, { items, library });
  const keep = []; ws.sent ||= {};
  for (const k of HEAVY) { if (k === 'items' && ws.sentItems === items) { keep.push(k); delete state[k]; continue; } if (k === 'items') ws.sentItems = items; const s = JSON.stringify(state[k]); if (ws.sent[k] === s) { keep.push(k); delete state[k]; } else ws.sent[k] = s; }
  send(ws, { type: 'state', state, keep }, !!state.items);
}
function oops(where, e) { console.error(where, e); log.add(`ERROR in ${where}: ${e?.stack || e}`); }
function broadcast() { const n = info(); for (const ws of sockets) try { sendState(ws, n); } catch (e) { oops('state for ' + ws.role, e); } }   // one broken screen must never stop the others
function sendFx(msg) { for (const ws of sockets) if (ws.role === 'display' || ws.role === 'host') send(ws, { type: 'fx', ...msg }); }

const locked = () => { if (engine.blindLocked()) throw new GameError('Questions are hidden while the game master plays along (programme running). Leave the programme or finish the evening first.'); return true; };
const hostOps = {
  'scoring.preview': a => engine.preview(a.scoring),
  'settings.set': a => engine.setSettings(a),
  'team.create': a => engine.createTeams(a), 'team.update': a => engine.updateTeam(a), 'team.delete': a => engine.deleteTeam(a.teamId),
  'team.assign': a => engine.assign(a), 'team.random': a => engine.randomTeams(a),
  'player.rename': a => engine.renamePlayer(a), 'player.remove': a => engine.removePlayer(a.playerId),
  'score.adjust': a => engine.adjust(a), 'score.reverse': a => engine.reverseEntry(a.entryId, a.reason),
  'round.load': a => locked() && engine.loadItem(a.itemId, a), 'round.update': a => engine.updateRound(a), 'round.start': () => engine.startRound({ byHost: true }),
  'closecall.dismiss': () => engine.dismissCloseCall(), 'round.hold': () => engine.holdRound(), 'party.mode': a => engine.partyMode(a), 'party.next': () => engine.partyNext(), 'party.rank': a => engine.partyRank(a), 'round.pause': () => engine.pauseRound(), 'round.resume': () => engine.resumeRound(), 'round.close': () => engine.closeRound('Closed by host'),
  'round.reveal': () => engine.revealRound(), 'quip.next': () => engine.quipNext(), 'quip.open': () => engine.quipOpenVoting(), 'answer.review': a => engine.reviewAnswer(a), 'answer.award': a => engine.awardCustom(a), 'answer.reset': a => engine.resetPlayerAnswers(a.playerId),
  'playlist.play': a => engine.playPlaylist(a), 'playlist.next': () => engine.nextInPlaylist(),
  'game.end': () => engine.endGame(), 'game.revealNext': () => engine.revealNext(), 'game.revealReset': () => engine.revealReset(), 'game.autoReveal': () => engine.autoReveal(), 'game.new': a => engine.newGame(a),
  'round.manualScores': a => engine.manualScores(a), 'items.import': a => locked() && engine.importItems(a),
  'evening.start': a => engine.startEvening(a), 'evening.next': () => engine.nextStep(), 'step.back': () => engine.goBack(), 'game.showResult': () => engine.showGameResult(), 'evening.jump': a => engine.jumpToGame(a), 'evening.stop': () => engine.stopEvening(),
  'game.configure': a => engine.configureGame(a), 'game.quickTest': a => engine.quickTest(a), 'game.quickTestOff': () => engine.quickTestOff(), 'game.order': a => engine.setGameOrder(a), 'evening.reorder': a => engine.reorderEvening(a), 'answer.reviewItem': a => engine.reviewItem(a),
  'game.settle': () => engine.settleNow(), 'tiebreak.flip': () => engine.flipCoin(), 'tiebreak.clear': () => engine.clearTiebreak(), 'library.starter': () => engine.loadStarterPack(),
  'bots.add': a => engine.addBots(a.count), 'bots.remove': () => engine.removeBots(),
  'game.all': a => engine.switchAllGames(a), 'item.flag': a => engine.flagItem(a), 'item.usuk': a => engine.usukItem(a), 'round.swap': () => engine.swapRound(), 'evening.addRounds': a => engine.addRounds(a), 'round.remove': a => engine.removeRound(a), 'table.show': a => engine.showTable(a), 'narrator.again': () => { sendFx({ fx: 'narrate' }); return null; },
  'history.delete': a => engine.historyDelete(a), 'history.count': a => engine.historyCount(a), 'history.removeGame': a => engine.historyRemoveGame(a),
  'awards.skip': () => engine.skipAwards(),
  'backup.now': () => store.backup(true),
  'item.save': a => locked() && engine.saveItem(a.item), 'item.delete': a => locked() && engine.deleteItem(a.id), 'item.duplicate': a => locked() && engine.duplicateItem(a.id),
  'practice.start': () => engine.startPractice(), 'practice.end': () => engine.endPractice(), 'round.extend': a => engine.extendRound(a || {}), 'notes.save': a => engine.saveNotes(a.text), 'played.restore': a => engine.restorePlayed(a), 'songs.open': a => openSongs(a.game), 'songs.rescan': () => { rescanSongs(); rescanChairs(); return null; }, 'media.songs': a => engine.makeSongQuestions(a), 'media.rename': a => engine.renameMedia(a), 'media.delete': a => engine.deleteMedia(a.id),
  'playlist.save': a => engine.savePlaylist(a), 'playlist.delete': a => engine.deletePlaylist(a.id),
  'preset.save': a => engine.savePreset(a), 'preset.delete': a => engine.deletePreset(a.id)
};
const playerOps = { voteGame: (ws, a) => engine.voteGame(ws.playerId, a), profile: (ws, a) => engine.setProfile(ws.playerId, a), react: (ws, a) => { const r = engine.react(ws.playerId, a); if (r) sendFx({ fx: 'react', ...r }); }, answer: (ws, a) => engine.submitAnswer(ws.playerId, a), draft: (ws, a) => engine.saveDraft(ws.playerId, a), bluffVote: (ws, a) => engine.bluffVote(ws.playerId, a), quipVote: (ws, a) => engine.quipVote(ws.playerId, a) };

const replies = new Map(), QUIET = new Set(['notes.save', 'scoring.preview', 'item.save', 'playlist.save', 'preset.save', 'items.import']);

const app = express();
const server = http.createServer(app);
server.on('upgrade', (req, socket, head) => wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req)));

wss.on('connection', (ws, req) => {
  ws.own = ownPage(req);
  ws.role = null; sockets.add(ws);
  ws.on('error', e => console.warn('Connection dropped:', e.message));   // e.g. a message that is too big; without this handler the whole server would stop
  ws.on('pong', () => { ws.missed = 0; });
  const who = () => (ws.role === 'player' ? engine.g.players.find(p => p.id === ws.playerId)?.name || 'a player' : ws.role === 'display' ? (ws.stage ? 'the picture on the laptop' : 'TV') : ws.role || '?');
  ws.on('close', code => { if (ws.role) log.add(`${who()} disconnected (${ws.why || code})`); sockets.delete(ws); if (ws.role === 'display') broadcast(); if (ws.role === 'player') engine.setConnected(ws.playerId, [...sockets].some(s => s.playerId === ws.playerId)); });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.type === 'hello') {
      ws.delta = !!m.delta; ws.sent = {}; ws.sentItems = null; ws.stage = !!m.stage;
      if (m.role === 'host' && ws.own) ws.role = 'host';
      else if (m.role === 'player' && engine.authPlayer(m.playerId, m.secret)) { ws.role = 'player'; ws.playerId = m.playerId; engine.setConnected(m.playerId, true); }
      else if (m.role === 'display') { ws.role = 'display'; setTimeout(broadcast, 50); }
      else return send(ws, { type: 'denied' });
      log.add(`${who()} connected${m.why ? ' again: ' + String(m.why).slice(0, 80) : ''}${m.role !== 'player' ? '' : ' · ' + String(req.headers['user-agent'] || '').replace(/^Mozilla\/5\.0 /, '').slice(0, 60)}`);
      return sendState(ws);
    }
    if (m.type === 'oops') { if ((ws.oops = (ws.oops || 0) + 1) < 15) log.add(`ERROR on the screen of ${who()}: ${String(m.text).slice(0, 500)}`); return; }   // a page that broke tells us why
    if (m.type === 'stage') { ws.stage = !!m.on; return sendState(ws); }   // the host page shows the TV picture now: everybody looks at it, so no answers
    if (m.type === 'time') return send(ws, { type: 'time', id: m.id, t: Date.now() });
    if (m.type !== 'rpc' || !ws.role) return;
    const arrived = Date.now();
    // A phone with a shaky connection sends the same answer twice: it gets the first reply again.
    const cid = ws.role === 'player' && typeof m.cid === 'string' ? ws.playerId + m.cid.slice(0, 40) : null; if (cid && replies.has(cid)) { log.add(`${who()} sent "${m.op}" again after a break in the connection`); return send(ws, { ...replies.get(cid), id: m.id }); }
    const reply = x => { if (cid) { replies.set(cid, x); if (replies.size > 400) replies.delete(replies.keys().next().value); } send(ws, { ...x, id: m.id }); };
    let result;
    try {
      if (ws.role === 'host' && hostOps[m.op]) result = hostOps[m.op](m.args || {});
      else if (ws.role === 'player' && playerOps[m.op]) result = playerOps[m.op](ws, m.args || {});
      else throw new GameError('Not allowed');
      if (ws.role === 'host' && !QUIET.has(m.op)) log.add(`host: ${m.op} ${JSON.stringify(m.args || {}, (k, v) => (k === 'pass' ? '***' : v)).slice(0, 160)}`);
      reply({ type: 'res', ok: true, data: result ?? null, arrived });
    } catch (e) {
      if (!(e instanceof GameError)) oops(m.op, e); else log.add(`${who()}: ${m.op} was refused: ${e.message}`);
      reply({ type: 'res', ok: false, error: e instanceof GameError ? e.message : 'Server error' });
    }
  });
});
setInterval(() => { for (const ws of sockets) { if (ws.missed >= 2) { ws.why = 'no sign of life'; ws.terminate(); continue; } ws.missed = (ws.missed || 0) + 1; ws.ping(); } }, 5000);   // a phone that went away is noticed after 10 to 15 seconds
// The clock of the game. A slow laptop shows up in the log.
let beat = Date.now();
setInterval(() => { const t = Date.now(), late = t - beat - 100; beat = t; if (late > 700) log.add(`the laptop was busy for ${(late / 1000).toFixed(1)} s`); try { engine.tick(); } catch (e) { const k = String(e?.message); if (engine._tickError !== k) { engine._tickError = k; oops('tick', e); } } }, 100);

// ---------- HTTP ----------
app.use(express.json({ limit: '1mb' }));
app.use('/songs', express.static(SONGS_DIR, { maxAge: '1h' }));
app.use('/chairs-music', express.static(CHAIRS_DIR, { maxAge: '1h' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '1h' }));
app.use('/vendor/htm', express.static(path.join(ROOT, 'node_modules', 'htm')));
// Tells the TV and the phones the look before anything is drawn (also on the page where a player joins)
app.get('/theme.js', (req, res) => res.set('Cache-Control', 'no-store').type('js').send(`(function(){var v=new URLSearchParams(location.search).get('view');try{if(!v&&localStorage.getItem('gn-player'))v='player'}catch(e){}if(v==='join'||v==='player'||v==='display'){var d=document.documentElement.dataset,t=${JSON.stringify(themeOf(engine.g.settings))};d.theme=t;if(t!=='classic'&&t!=='gatsby')d.kit=''}})()`));
app.use(express.static(path.join(ROOT, 'public')));

const hostAuth = (req, res, next) => (req.headers['x-host'] && ownPage(req) ? next() : res.status(401).json({ error: 'Not allowed' }));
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
app.get('/api/wifi.png', async (req, res) => {   // the Wi-Fi code on the TV
  const w = engine.g.settings.wifi; if (!w) return res.status(404).end();
  res.set('Cache-Control', 'no-store').type('png').send(await QRCode.toBuffer(wifiText(w), { width: 420, margin: 2 }));
});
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
// ---------- pictures for "Blurry reveal": fetched from Wikipedia by itself in the background, as soon as there is internet ----------
let picBusy = null, picInfo = { busy: false, done: 0, total: 0 };
function getPictures(cats, all) {
  if (picBusy) return picBusy;
  const { fetchPictures } = require('./lib/pictures'), load = app.locals.fetchPictures || fetchPictures;
  const seen = new Set(engine.lib.picturesDone || []), fresh = []; let added = 0;
  const flush = useless => { const rows = fresh.splice(0); added += engine.importPictureItems(rows, useless).added; };
  const onRow = (r, done, total) => {
    picInfo = { busy: true, done, total }; if (engine.hasPicture(r.article)) { delete r.buf; fresh.push(r); return; }
    const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.jpg`; fs.writeFileSync(path.join(UPLOAD_DIR, name), r.buf);
    r.mediaId = engine.addMedia({ id: uid(), url: `/uploads/${name}`, type: 'image', name: r.names.en, size: r.buf.length, mime: 'image/jpeg', durationSec: 0 }).id; delete r.buf; fresh.push(r);
    if (fresh.length >= 20) flush();   // the first pictures can be played while the others are still coming
  };
  picInfo = { busy: true, done: 0, total: 0 }; scheduleBroadcast();
  picBusy = (async () => {
    const got = await load(cats, undefined, { skip: a => engine.hasPicture(a) || (!all && seen.has(a)), onRow });
    for (const r of got.rows) if (r.buf) onRow(r, got.rows.length, got.rows.length);
    flush(got.useless || []); return { added, skipped: got.skipped.length };
  })().finally(() => { if (fresh.length) flush(); picBusy = null; picInfo = { busy: false, done: 0, total: 0 }; scheduleBroadcast(); });
  return picBusy;
}
async function picturesByThemselves(tries = 0) {
  try { await getPictures(Object.keys(require('./lib/pictures').CATEGORIES), false); }
  catch (e) { if (tries < 40) setTimeout(() => picturesByThemselves(tries + 1), Math.min(10, 1 + tries) * 60 * 1000).unref(); }   // no internet yet: try again later
}
if (!process.env.NO_PICTURES) setTimeout(picturesByThemselves, 4000).unref();
app.post('/api/host/pictures', hostAuth, async (req, res) => {
  try {
    const { CATEGORIES } = require('./lib/pictures');
    const cats = (Array.isArray(req.body?.categories) ? req.body.categories : Object.keys(CATEGORIES)).filter(c => CATEGORIES[c]);
    if (!cats.length) throw new GameError('Pick at least one category.');
    let got; try { got = await getPictures(cats, true); } catch (e) { throw new GameError('Could not reach Wikipedia — is the laptop online? (' + e.message + ')'); }
    res.json(got);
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
app.get('/api/host/log', hostAuth, (req, res) => res.type('text/plain').set('Content-Disposition', 'attachment; filename="game-night-log.txt"').send(`Game Night v${VERSION} · ${process.platform} ${os.release()} · Node ${process.versions.node} · ${new Date().toISOString()}\nSettings: ${JSON.stringify(engine.g.settings)}\n\nNOTES OF THE GAME MASTER\n${engine.lib.notes || '-'}\n\n${log.read()}`));
app.get('/api/host/export', hostAuth, (req, res) => { res.setHeader('Content-Disposition', 'attachment; filename="game-night-export.json"'); res.json(store.state); });
app.use((err, req, res, next) => res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : 'Upload failed' }));
app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));

function shutdown() { log.add('the program was closed'); log.flushNow(); store.flushNow(); process.exit(0); }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown); process.on('SIGHUP', shutdown);   // SIGHUP: the Terminal window was closed on a Mac
server.listen(PORT, '0.0.0.0', () => {
  const i = info(); log.add(`Game Night v${VERSION} started, ${engine.g.players.length} players, phase ${engine.g.phase}`);
  console.log(`\nGame Night v${VERSION} is running\n  Host (your phone): ${i.base}/?view=host\n  TV display:        ${i.base}/?view=display\n  Players join:      ${i.joinUrl}\n`);
});
// "Add songs" on the host screen (also on a phone) opens the right folder on the laptop. Only these folders, nothing else.
const showFolder = dir => { const [cmd, args] = process.platform === 'win32' ? ['explorer.exe', [dir]] : process.platform === 'darwin' ? ['open', [dir]] : ['xdg-open', [dir]]; require('child_process').spawn(cmd, args, { detached: true, stdio: 'ignore' }).on('error', e => log.add('folder not opened: ' + e.message)).unref(); };
function openSongs(game) {
  const dir = game === 'game-music' ? path.join(SONGS_DIR, songFolder.MUSIC) : game === 'game-reverse' ? path.join(SONGS_DIR, songFolder.REVERSE) : game === 'game-chairs' ? CHAIRS_DIR : SONGS_DIR;
  songFolder.ensureFolder(SONGS_DIR); songFolder.ensureChairs(CHAIRS_DIR); (module.exports.showFolder || showFolder)(dir); return { dir };
}
module.exports = { showFolder: null, saveNow: () => { log.add('the program was closed'); log.flushNow(); store.flushNow(); } };   // the Windows program saves before it closes
