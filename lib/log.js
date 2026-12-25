// The log: what happened when, in plain words, so that a mistake can be found afterwards. One file per day in data/logs; it never leaves the laptop by itself.
const fs = require('fs'), path = require('path');
const KEEP = 12, two = n => String(n).padStart(2, '0');
const clock = (d = new Date()) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
const day = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
class Log {
  constructor(dir) { this.dir = path.join(dir, 'logs'); this.rows = []; this.busy = false; try { fs.mkdirSync(this.dir, { recursive: true }); const old = this.files(); for (const f of old.slice(0, Math.max(0, old.length - KEEP))) fs.unlinkSync(path.join(this.dir, f)); } catch { /* the game works without a log */ } }
  files() { try { return fs.readdirSync(this.dir).filter(f => /^game-night-\d{4}-\d\d-\d\d\.txt$/.test(f)).sort(); } catch { return []; } }
  file() { return path.join(this.dir, `game-night-${day()}.txt`); }
  add(text) { this.rows.push(clock() + '  ' + String(text).replace(/\s*\n\s*/g, ' / ').slice(0, 600)); if (this.rows.length > 5000) this.rows.shift(); if (!this.timer) { this.timer = setTimeout(() => this.write(), 700); this.timer.unref?.(); } }
  async write() {
    this.timer = null; if (this.busy || !this.rows.length) { if (this.rows.length) { this.timer = setTimeout(() => this.write(), 700); this.timer.unref?.(); } return; }
    this.busy = true; const rows = this.rows; this.rows = []; try { await fs.promises.appendFile(this.file(), rows.join('\n') + '\n'); } catch { /* disk full: the game goes on */ } this.busy = false;
  }
  flushNow() { const rows = this.rows; this.rows = []; if (rows.length) try { fs.appendFileSync(this.file(), rows.join('\n') + '\n'); } catch { /* nothing more to do */ } }
  // the last two days, for the host to download
  read() { this.flushNow(); return this.files().slice(-2).map(f => `===== ${f.slice(11, 21)} =====\n` + fs.readFileSync(path.join(this.dir, f), 'utf8')).join('\n'); }
}
module.exports = { Log };
