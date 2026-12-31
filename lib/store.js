// JSON persistence: atomic writes, rolling backups, recovery from the newest backup if the file is damaged.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const uid = () => crypto.randomBytes(6).toString('hex');

const { PRESETS, ITEMS, GAMES } = require('./seed');

function newGame(name) {
  return {
    id: uid(), name: name || `Game night ${new Date().toISOString().slice(0, 10)}`,
    createdAt: Date.now(), startedAt: null, endedAt: null, archived: false,
    phase: 'lobby', // lobby | ready | playing | paused | closed | revealed | ended
    roundNo: 0, round: null, rounds: [],
    players: [], teams: [], ledger: [],
    settings: { showTotals: false, lobbyLocked: false, teamsEnabled: false, joinCode: '', placementMode: false },
    finalReveal: 0, playlist: { id: null, index: -1 }, evening: null, tiebreak: null, settled: {}, lastSettle: null
  };
}
function defaultState() {
  return {
    version: 3, secret: crypto.randomBytes(16).toString('hex'),
    library: { i18nVersion: 4, contentV5: true, contentV6: true, contentV7: true, contentV8: true, items: ITEMS.map(i => ({ ...i })), media: [], playlists: GAMES.map(g => ({ ...g, itemIds: [...g.itemIds] })), presets: PRESETS.map(p => ({ ...p })) },
    game: newGame(), history: []
  };
}

class Store {
  constructor(dir) {
    this.dir = dir; this.file = path.join(dir, 'state.json'); this.backupDir = path.join(dir, 'backups');
    fs.mkdirSync(this.backupDir, { recursive: true });
    this.timer = null; this.dirty = false; this.lastBackup = 0; this.failingSince = 0; this.problem = false; this.onProblem = () => {};
    this.state = this.load();
  }
  load() {
    const tryRead = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
    let s = tryRead(this.file);
    if (!s) {
      const backups = fs.existsSync(this.backupDir) ? fs.readdirSync(this.backupDir).filter(f => f.endsWith('.json')).sort().reverse() : [];
      for (const b of backups) { s = tryRead(path.join(this.backupDir, b)); if (s) { console.warn(`state.json unreadable — restored from backup ${b}`); break; } }
    }
    if (!s) return defaultState();
    const d = defaultState();
    const v5 = !!s.library?.contentV5, v6 = !!s.library?.contentV6, v7 = !!s.library?.contentV7, v8 = !!s.library?.contentV8; s.library = { ...d.library, ...(s.library || {}) }; if (!v5) delete s.library.contentV5; if (!v6) delete s.library.contentV6; if (!v7) delete s.library.contentV7; if (!v8) delete s.library.contentV8;
    s.game = { ...newGame(), ...(s.game || {}) };
    s.history = s.history || []; s.secret = s.secret || d.secret;
    return s;
  }
  // The file is a few MB: at most about once a second, and written in the background, so the game never waits for a slow disk.
  save() { this.dirty = true; if (!this.timer && !this.writing) this.timer = setTimeout(() => this.flushSoon(), Math.max(200, 900 - (Date.now() - (this.lastWrite || 0)))); }
  async flushSoon() {
    this.timer = null; if (!this.dirty || this.writing) return; this.writing = true; this.dirty = false; const tmp = this.file + '.bg', n = this.syncs || 0;
    try { await fs.promises.writeFile(tmp, JSON.stringify(this.state)); if ((this.syncs || 0) === n) fs.renameSync(tmp, this.file); }   // a newer copy was saved in the meantime: this one is old
    catch (e) { this.writing = false; this.dirty = true; return this.failed(e); }
    this.writing = false; this.lastWrite = Date.now(); this.saved(); if (this.dirty) this.save();
  }
  failed(e) {   // virus scanner, cloud sync or a full disk: the game goes on in memory and tries again
    console.warn('saving failed, trying again:', e.message);
    this.failingSince ||= Date.now(); if (!this.problem && Date.now() - this.failingSince >= 3000) { this.problem = true; this.onProblem(); }   // the host gets a warning on the screen
    clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 500); return false;
  }
  saved() { this.failingSince = 0; if (this.problem) { this.problem = false; this.onProblem(); } if (Date.now() - this.lastBackup > 5 * 60 * 1000) this.backup(); }
  flush() {
    clearTimeout(this.timer); this.timer = null;
    if (!this.dirty && !this.writing) return true;
    const tmp = this.file + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify(this.state)); fs.renameSync(tmp, this.file); }
    catch (e) { return this.failed(e); }
    this.syncs = (this.syncs || 0) + 1; this.lastWrite = Date.now(); this.dirty = false; this.saved(); return true;
  }
  // On quitting: a file is often locked only for a moment, so wait a little between the tries (at most 2 seconds).
  flushNow(tries = 20, waitMs = 100) {
    for (let i = 0; i < tries; i++) { if (this.flush()) return true; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitMs); }
    clearTimeout(this.timer); this.timer = null; return false;
  }
  backup(force = false) {
    this.lastBackup = Date.now();
    try {
      const name = `state-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      fs.copyFileSync(this.file, path.join(this.backupDir, name));
      const all = fs.readdirSync(this.backupDir).filter(f => f.endsWith('.json')).sort();
      for (const f of all.slice(0, Math.max(0, all.length - 40))) fs.unlinkSync(path.join(this.backupDir, f));
      return name;
    } catch (e) { console.warn('backup failed', e.message); return null; }
  }
  backupCount() { try { return fs.readdirSync(this.backupDir).filter(f => f.endsWith('.json')).length; } catch { return 0; } }
}
module.exports = { Store, newGame, uid };
