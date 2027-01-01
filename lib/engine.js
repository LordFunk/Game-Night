// Game engine: every rule lives here. All timing and scoring is decided by the server.
const { THEMES } = require('./themes');
const { newGame, uid } = require('./store');
const { normalizeScoring, pointsFor, scoreBands, round2, countsFor, placeGame, factorFor, times } = require('./scoring');
const { validateAnswer, variants, findCountries } = require('./answers');
const { baseId, typedItem, judgeTyped } = require('./typed');
const { validateSong } = require('./songmatch');
const isSong = i => i.kind === 'text' && (!!i.spotifyUri || (i.tags || []).includes('song') || i.presetId === 'preset-music');

class GameError extends Error {}
const fail = m => { throw new GameError(m); };
const TEAM_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#84cc16', '#06b6d4'];
const ONCE = new Set(['game-blur', 'game-doodle']);   // the picture gets clearer and clearer: the first tap counts
const CHANGEABLE = ['text', 'choice', 'majority', 'guess', 'list', 'quip', 'order', 'pin', 'bluff'];
const DONE = ['correct', 'review', 'falsestart', 'guess', 'scored', 'vote', 'listed', 'quip', 'ordered', 'pinned', 'bluff'];
const KINDS = ['text', 'choice', 'reaction', 'guess', 'manual', 'list', 'majority', 'stopclock', 'quip', 'order', 'pin', 'hilo', 'bluff', 'party'];
// What is it called?: titles all look the same (no quotes, no full stop, big first letter), so nobody can spot the real one by its looks
const bluffText = t => { const x = String(t || '').trim().replace(/^["“”„'‘’«»]+|["“”'‘’«»]+$/g, '').replace(/\s+/g, ' ').replace(/([^.])\.$/, '$1').trim(); return x ? x[0].toUpperCase() + x.slice(1) : ''; };
// Whoever only guesses gets about half of them right, and that is worth next to nothing.
const HILO_PTS = (n, of) => { const k = n / of; return k >= 1 ? 100 : k >= 0.9 ? 85 : k >= 0.8 ? 70 : k >= 0.7 ? 50 : k >= 0.6 ? 30 : k >= 0.5 ? 15 : 0; };
const bluffKey = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(the|a|an|der|die|das|ein|eine|en|ett|den|det) /, '').replace(/[^\p{L}\p{N}]/gu, '');
const tooClose = (a, b) => { const x = bluffKey(a), y = bluffKey(b); if (!x || !y) return false; if (x === y) return true; if (Math.abs(x.length - y.length) > 2 || y.length < 6) return false; let p = Array.from({ length: y.length + 1 }, (_, i) => i); for (let i = 1; i <= x.length; i++) { const q = [i]; for (let j = 1; j <= y.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = q; } return p[y.length] <= (y.length > 11 ? 2 : 1); };
const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function scramble(word, rnd = Math.random) { const w = String(word).toUpperCase(); let out = w; for (let i = 0; i < 30 && out === w; i++) out = w[0] + shuffle([...w.slice(1)], rnd).join(''); return out; }   // the first letter stays in its place
function expectedList(str) { return String(str || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean).map(x => { const [main, ...alts] = x.split('/').map(y => y.trim()).filter(Boolean); return { main, alts }; }); }
// Timeline: one event per line, "1969 | The first people on the Moon". Returned oldest first.
function parseEvents(str) { return String(str || '').split('\n').map(l => /^\s*(-?\d{1,5})\s*[|;:]\s*(.+?)\s*$/.exec(l)).filter(Boolean).map(m => ({ y: Number(m[1]), t: m[2].slice(0, 80) })).sort((a, b) => a.y - b.y).slice(0, 8); }
const trim = (v, n) => String(v ?? '').trim().slice(0, n);

const { placementPoints } = require('./scoring');
const { computeAwards } = require('./awards');
const { LAB, LAB_ITEMS } = require('./camp-games');
const geo = require('./geo'), hilo = require('./hilo'), partyGames = require('./party').GAMES;
const BUZZERS = require('../public/js/buzzer-list.json');
const PLAYER_COLORS = ['#e5484d', '#f76b15', '#f5b324', '#7cb518', '#30a46c', '#12a594', '#0ea5e9', '#3e63dd', '#7c6cff', '#8e4ec6', '#d6409f', '#a16b4a'];
const REACTIONS = ['😂', '🔥', '👏', '😱', '❤️', '💩', '🤔', '🎉'];
const LANGS = ['en', 'de', 'sv'], { oneLanguage } = require('./lists');
// Old evenings: which ones count for the all-time table, and the totals from their point list.
const countsForTable = h => h.count ?? h.done !== false;
function historyScores(h) {
  const place = h.place ?? h.ledger.some(e => e.placement), ps = {}, ts = {}, sum = {}, n = {};
  for (const e of h.ledger) { if ((place || h.placed?.includes(e.gameKey)) ? e.gameKey && !e.bonus && !e.placement : e.placement) continue; if (e.playerId) ps[e.playerId] = (ps[e.playerId] || 0) + e.points; else if (e.teamId) ts[e.teamId] = (ts[e.teamId] || 0) + e.points; }
  for (const p of h.players) { const t = p.team && h.teams.find(x => x.name === p.team); if (t) { sum[t.id] = (sum[t.id] || 0) + (ps[p.id] || 0); n[t.id] = (n[t.id] || 0) + 1; } }
  for (const id of Object.keys(sum)) ts[id] = (ts[id] || 0) + (h.sum ? sum[id] : sum[id] / n[id]);
  return { players: ps, teams: ts };
}
// the group "Trivia" of public/js/categories.js (a test compares the two)
const TRIVIA = ['gk', 'write', 'knew', 'countries', 'lying', 'intruder', 'first', 'timeline', 'hilo', 'anagram'].map(x => 'game-' + x);
class Engine {
  // Quick lookup of a question by id (the library holds thousands of them).
  item(id) {
    const l = this.lib.items, x = this._index;
    if (!x || x.list !== l || x.n !== l.length || x.v !== this._changes) this._index = { list: l, n: l.length, v: this._changes, map: new Map(l.map(i => [i.id, i])), typed: new Map() };
    if (typeof id !== 'string' || !id.startsWith('w:')) return this._index.map.get(id) || LAB_ITEMS[id];
    const T = this._index.typed; if (!T.has(id)) T.set(id, typedItem(this._index.map.get(baseId(id)))); return T.get(id);   // "Write the answer": a question of General knowledge without the four answers
  }
  // ---------- languages: the whole game (screens + questions) runs in one language, chosen by the host ----------
  get lang() { return this.g.settings.lang || 'en'; }
  itemAvailable(item, lang = this.lang) { const id = baseId(item.id); if (this.lib.flagged?.[id]) return false; if (this.lib.usuk?.[id] && !this.g.settings.usuk) return false; if (item.adult && !this.g.settings.adultCards) return false; if (item.langs?.length) return item.langs.includes(lang) && !(lang === 'de' && this.otherFolder(item)); if (item.i18n) return lang === 'en' || !!item.i18n[lang]; return true; }   // your own items (music, pictures…) work in every language
  // German general knowledge has two folders, the German collection and the questions translated from English. The host picks one of them or both.
  otherFolder(item, pick = this.g.settings.deQuestions) { return pick === 'own' ? /^(w:)?t[qx]-/.test(item.id) && item.langs.length > 1 : pick === 'translated' ? /^(w:)?tq-de-/.test(item.id) : false; }
  deCounts() { const pl = this.lib.playlists.find(p => p.id === 'game-gk'), L = !pl ? [] : pl.itemIds.map(id => this.item(id)).filter(i => i && !this.lib.flagged?.[i.id] && !(this.lib.usuk?.[i.id] && !this.g.settings.usuk) && (i.langs?.length ? i.langs.includes('de') : !i.i18n || i.i18n.de)); return Object.fromEntries(['own', 'translated', 'both'].map(k => [k, L.filter(i => !i.langs?.length || !this.otherFolder(i, k)).length])); }
  localize(item, lang = this.lang) {
    if (!item.i18n || (item.langs?.length && !item.i18n[lang])) return item;
    const pick = ['title', 'prompt', 'place', 'options', 'answer', 'accepted', 'explanation', 'readAloud'], L = lang !== 'en' ? item.i18n[lang] : null;
    const out = L ? { ...item, ...Object.fromEntries(Object.entries(L).filter(([k, v]) => pick.includes(k) && v !== undefined && v !== '')) } : { ...item };
    if (item.kind === 'text' && !item.country && out.answer) {   // typed answers are accepted in every language (e.g. a film title)
      const all = [item.answer, ...(item.accepted || []), ...Object.values(item.i18n).flatMap(x => [x.answer, ...(x.accepted || [])])].filter(Boolean);
      if (item.category === 'Emoji movies') all.push(...all.flatMap(t => t.split(/ – |: /).filter((x, i, l) => l.length > 1 && x.length > 3)));   // "Life of Pi: Schiffbruch mit Tiger": one half is enough
      out.accepted = [...new Set([...(out.accepted || []), ...all])].filter(a => a !== out.answer);
    }
    return out;
  }
  // Has the host written the rules of a built-in game anew? Then these are shown, not our explanation.
  ownRules(pl) { const sd = pl && require('./seed').GAMES.find(g => g.id === pl.id); return !sd || (pl.rules || '') !== sd.rules; }
  plText(pl, lang = this.lang) { const L = lang !== 'en' ? pl.i18n?.[lang] : null; return { name: L?.name || pl.name, rules: L?.rules || pl.rules || '', hostNote: L?.hostNote || pl.hostNote || '' }; }
  // Played questions sit in a "container" (lib.played) and are not drawn again until they are moved back (manual live games are exempt: they repeat by design).
  isPlayed(id) { return !!this.lib.played?.[baseId(id)]; }
  availableIds(pl, lang = this.lang, withPlayed = false) { return pl.itemIds.filter(id => { const it = this.item(id); return it && this.itemAvailable(it, lang) && (withPlayed || !this.isPlayed(id)); }); }
  playedCount(pl, lang = this.lang) { return this.availableIds(pl, lang, true).length - this.availableIds(pl, lang).length; }
  // A question somebody complained about never comes back until the host moves it back (Library → Bad questions).
  // The box for bad questions: whatever is in it is never played again, also after an update, until the host lets it back in.
  flagItem({ itemId, off, swap } = {}) {
    const id = baseId(itemId || this.g.round?.itemId), f = (this.lib.flagged ||= {}); if (off) { delete f[id]; this.changed(); return; }
    const it = this.item(id) || fail('Item not found'); if (it.kind === 'manual') fail('Switch this game off in the programme instead.');
    f[id] = Date.now(); this.dropPlanned(id);
    if (swap && baseId(this.g.round?.itemId) === id) this.swapRound(); else this.changed();
  }
  // The box for questions that only people from the USA or the UK know. Not deleted: the host can search it, let single ones back in or play them all.
  usukItem({ itemId, off, swap } = {}) {
    const id = baseId(itemId || this.g.round?.itemId), f = (this.lib.usuk ||= {}); if (off) { delete f[id]; this.changed(); return; }
    const it = this.item(id) || fail('Item not found'); if (['manual', 'party'].includes(it.kind)) fail('Switch this game off in the programme instead.');
    f[id] = Date.now(); if (!this.g.settings.usuk) { this.dropPlanned(id); if (swap && baseId(this.g.round?.itemId) === id) return this.swapRound(); } this.changed();
  }
  // A question of the running evening that has not come yet: another one takes its place.
  dropPlanned(id) {
    const ev = this.g.evening; if (!ev || ev.done) return;
    ev.queue.forEach((q, i) => { for (let k = q.itemIds.length - 1; k >= 0; k--) if (baseId(q.itemIds[k]) === baseId(id) && (i > ev.gi || (i === ev.gi && k > ev.ii))) { const n = this.spareItems(q, id)[0]; if (n) q.itemIds[k] = n; else q.itemIds.splice(k, 1); this.sameQueueInUndo(q); } });
  }
  // Unplayed questions of a game that are not planned for tonight; first the ones on a topic that did not come yet. like = with the same difficulty if possible
  spareItems(q, like) {
    const pl = this.lib.playlists.find(p => p.id === q.playlistId), ev = this.g.evening; if (!pl || !ev) return [];
    const tonight = new Set(ev.queue.flatMap(x => x.itemIds).map(baseId)), used = new Set(q.itemIds.map(id => this.item(id)?.group).filter(Boolean)), lv = like && this.item(like)?.level;
    const bad = id => { const it = this.item(id); return (used.has(it.group) ? 2 : 0) + (lv && it.level !== lv ? 1 : 0); };
    return shuffle(this.availableIds(pl).filter(id => !tonight.has(baseId(id)))).map(id => [bad(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  sameQueueInUndo(q) { for (const u of this.g.undo || []) { const x = u.evening?.queue.find(y => y.key === q.key); if (x) x.itemIds = [...q.itemIds]; } }   // "Back one step" must not bring the old list back
  // The round stops without points and a different question of the same game comes instead.
  swapRound() {
    const g = this.g, r = g.round; if (!r || !['ready', 'playing', 'paused', 'closed'].includes(g.phase)) fail('This round is already over.');
    if (r.kind === 'manual') fail('Switch this game off in the programme instead.');
    if (g.practice) { this.clearBots(); if (r.spotifyUri) this.musicCmd({ cmd: 'pause' }); this.endPractice(true); if (!g.evening || g.evening.done || this.testItem()) this.startPractice(); else this.changed(); return; }
    this.clearBots(); if (r.spotifyUri) this.musicCmd({ cmd: 'pause' });
    g.rounds = g.rounds.filter(x => x.no !== r.no); g.ledger = g.ledger.filter(e => e.roundNo !== r.no || e.placement || e.bonus); g.roundNo = r.no - 1;
    g.undo = (g.undo || []).filter(u => u.round?.no !== r.no); g.round = null; g.phase = g.rounds.length ? 'revealed' : 'lobby';
    const ev = g.evening, q = ev && !ev.done && ev.queue[ev.gi];
    if (!q || q.key !== r.gameKey) return this.changed();
    const n = this.spareItems(q, r.itemId)[0]; if (n) q.itemIds[ev.ii] = n; else q.itemIds.splice(ev.ii, 1);
    this.sameQueueInUndo(q);
    if (ev.ii < q.itemIds.length) return this.loadItem(q.itemIds[ev.ii], { gameKey: q.key });
    this.settleGame(q.key); if (ev.gi + 1 < ev.queue.length) { ev.gi++; ev.ii = -1; g.phase = 'intro'; this.changed(); } else { ev.done = true; this.endGame(); }   // nothing left in this game
  }
  // The group likes this game: more rounds at the end of it, also when its last round was just played.
  addRounds({ n = 3 } = {}) {
    if (this.g.phase === 'finale') fail('Finish the finale first.');
    const g = this.g, ev = g.evening, q = ev && !ev.done && g.phase !== 'ended' ? ev.queue[ev.gi] : null; if (!q) fail('Start the evening first.');
    if (this.item(q.itemIds[0])?.kind === 'manual') fail('This game has only one round.');
    const want = Math.max(1, Math.min(20, Math.round(Number(n) || 3))), spare = this.spareItems(q); if (!spare.length) fail('No unplayed questions left in this game.');
    const used = new Set(q.itemIds.map(id => this.item(id)?.group).filter(Boolean)), fresh = spare.filter(id => !used.has(this.item(id).group)), ids = this.drawRounds(fresh.length >= want ? fresh : spare, want);
    q.itemIds.push(...ids); if (ev.ii < 0) Object.assign(q, this.worth(q)); this.sameQueueInUndo(q);   // more rounds before it starts: each one counts a little less, so the game stays worth the same
    if (g.settled[q.key]) { g.ledger = g.ledger.filter(e => !(e.placement && e.gameKey === q.key)); delete g.settled[q.key]; if (g.lastSettle?.key === q.key) g.lastSettle = null; if (g.closeCall?.key === q.key) g.closeCall = null; }   // the game is not over yet
    this.changed(); return { added: ids.length };
  }
  markPlayed(itemId) { if (this.g.test) return; const it = this.item(itemId); if (!it || (['manual', 'party'].includes(it.kind) && !it.shape)) return; (this.lib.played ||= {})[baseId(itemId)] = Date.now(); }
  restorePlayed({ gameId } = {}) {
    const lib = this.lib; lib.played ||= {}; let n = 0;
    const ids = gameId ? (lib.playlists.find(p => p.id === gameId) || fail('Game not found')).itemIds : Object.keys(lib.played);
    for (const id of new Set(ids.map(baseId))) if (lib.played[id]) { delete lib.played[id]; n++; }
    this.changed(); return { restored: n };
  }
  constructor(store, onChange) { this.store = store; this.onChange = onChange; this.recover(); }
  get g() { return this.store.state.game; }
  get lib() { return this.store.state.library; }
  changed() {
    this._changes = (this._changes || 0) + 1; if (this._xdirty && !['playing', 'paused'].includes(this.g.phase)) this.extras();
    if (this._resettle) { const k = this._resettle; this._resettle = null; try { this.settleGame(k); } catch { /* best effort */ } }
    if (this.g.phase === 'ended' && this.g.archived && !this.g.test) this.refreshHistory();   // points corrected after the end count too
    this.store.save(); this.onChange();
  }

  // ---------- recovery & clock ----------
  recover() {
    const g = this.g, r = g.round;
    g.players.forEach(p => { p.connected = false; p.goneAt = Date.now(); if (!p.color || !p.buzzer) Object.assign(p, { ...this.freshLook(), emoji: p.emoji || '' }); });
    for (const p of g.players) if (!BUZZERS.some(b => b.id === p.buzzer)) { p.buzzer = null; p.buzzer = this.freshLook().buzzer; }   // buzzers that no longer exist (v0.9.27 had other ones)
    // Server restarted mid-round: freeze the round where it was so nothing is lost or unfair.
    if (r && g.phase === 'playing') {
      r.pausedAt = r.lastTick || Date.now();
      if (r.kind === 'reaction') { g.phase = 'closed'; r.closedAt = Date.now(); r.note = 'Round ended by a server restart'; }
      else g.phase = 'paused';
    }
    this.duelRecover(); this.showRecover();
    if (g.phase === 'finale' && this.finaleRunning() && !g.finale.pausedAt) { g.finale.pausedAt = g.finale.lastTick || Date.now(); if (g.finale.stage === 'count') g.finale.pausedAt = Math.min(g.finale.pausedAt, g.finale.askAt); }
  }
  // Is this question read aloud? Only in English, only if there is a recording of exactly this text, and only if the host wants it. (this.recording comes from server.js)
  readingFor(r) { const s = this.g.settings; return !this.recording || s.narrator === 'off' || s.readQuestions === false || (s.lang || 'en') !== 'en' || ['manual', 'party', 'reaction'].includes(r.kind) ? null : this.recording(r.prompt); }
  // From when on answers count, in ms after startAt
  openMs(r) { return r.flashSec ? r.read?.to ?? r.flashSec * 1000 : 0; }
  // While George reads a question with typed answers, everybody may write and send already
  earlyBird(r, el = this.elapsedMs(r)) { return !!r.read && !r.flashSec && r.kind === 'text' && el >= r.read.from; }
  // In these games you hear the question first. It is on the screens when George is done.
  hearing(r, now = Date.now()) { return !!r.read && !r.flashSec && /^(kn-|w:)/.test(r.itemId || '') && this.elapsedMs(r, now) < -30; }
  hearTimer(r) { const ms = -this.elapsedMs(r); if (this.hearing(r)) setTimeout(() => { if (this.g.round === r) this.changed(); }, ms).unref?.(); }
  // Switched off while he is reading: answers and clock start at once
  stopReading() {
    const g = this.g, r = g.round; if (!r?.read || !['playing', 'paused'].includes(g.phase)) return; const el = this.elapsedMs(r), left = Math.round(r.read.to - Math.max(el, r.read.from)); if (left <= 0) return;
    if (r.flashSec) { r.read = { ...r.read, to: r.read.to - left }; if (r.scoring.timeLimitSec) { r.scoring.timeLimitSec = round2(r.scoring.timeLimitSec - left / 1000); r.scoring.graceSec = Math.max(0, round2((r.scoring.graceSec || 0) - left / 1000)); } }
    else { r.startAt -= left; r.read = null; if (r.hilo?.until) r.hilo.until -= left; if (r.spotifyUri && g.phase === 'playing') this.musicCmd({ cmd: 'play', uri: r.spotifyUri, positionMs: (r.startSec || 0) * 1000, delayMs: Math.max(0, r.startAt - Date.now() - 350) }); }
    if (r.hilo && g.phase === 'playing') this.scheduleBots();
  }
  elapsedMs(r, now = Date.now()) { return (r.pausedAt ?? now) - r.startAt - r.pausedTotalMs; }
  scoringElapsed(r, now = Date.now()) { return r.kind === 'reaction' ? (r.signaled ? now - r.signalAt : -1) : this.elapsedMs(r, now); }

  tick(now = Date.now()) {
    const g = this.g, r = g.round;
    if (g.phase === 'finale') return this.finaleTick(now);
    if (g.phase === 'ended') this.duelTick(now);
    if (r && ['closed', 'revealed'].includes(g.phase)) return this.flow(now);
    if (!r || g.phase !== 'playing') return;
    r.lastTick = now;
    if (r.kind === 'hilo') this.hiloTick(now); if (r.kind === 'party') this.partyTick(now); if (g.phase !== 'playing') return;
    if (r.kind === 'reaction' && !r.signaled && now >= r.signalAt) { r.signaled = true; this.changed(); }
    const lim = r.scoring.timeLimitSec * 1000;
    const el = r.kind === 'reaction' ? (r.signaled ? now - r.signalAt : -1) : this.elapsedMs(r, now);
    if (r.letters) { const n = Math.max(0, Math.min(r.letters.order.length, Math.floor((el / 1000 - r.letters.base) / r.letters.step) + 1)); if (n !== r.letters.n) { r.letters.n = n; this.changed(); } }
    if (lim && el >= lim) return this.closeRound('Time is up', true);
    if (r.autoClose && !['hilo', 'party', 'manual'].includes(r.kind)) { if (!this.everyoneDone()) r.graceAt = null; else if (!r.graceAt) this.scheduleGraceClose(r); }   // also when somebody finished changing an answer, or the last one without an answer left the game
    if (now - (this.lastTickSave || 0) > 2000) { this.lastTickSave = now; this.store.save(); } // keeps lastTick for crash recovery
  }

  // ---------- players ----------
  // Every player has an own colour and buzzer noise; both are handed out at random and can be changed on the phone.
  freshLook() {
    const ps = this.g.players, free = (all, k) => { const used = new Set(ps.map(p => p[k])), f = all.filter(x => !used.has(x)); return shuffle(f.length ? f : all)[0]; };
    return { color: free(PLAYER_COLORS, 'color'), emoji: '', buzzer: free(BUZZERS.map(b => b.id), 'buzzer') };
  }
  setProfile(playerId, { color, emoji, buzzer }) {
    const p = this.player(playerId);
    if (color !== undefined) { if (!PLAYER_COLORS.includes(color)) fail('Unknown colour.'); p.color = color; }
    if (emoji !== undefined) { const e = String(emoji || ''); if (e && (e.length > 12 || !/\p{Extended_Pictographic}/u.test(e) || /[<>&"'\w]/.test(e))) fail('Pick one of the pictures.'); p.emoji = e; if (e) p.photo = null; }
    if (buzzer !== undefined) {
      if (!BUZZERS.some(b => b.id === buzzer)) fail('Unknown buzzer.');
      const other = this.g.players.find(x => x.id !== p.id && x.buzzer === buzzer);
      if (other && !other.bot && this.g.players.length <= BUZZERS.length) fail(`${other.name} already has that buzzer.`);
      if (other?.bot) other.buzzer = p.buzzer;   // test players give way
      p.buzzer = buzzer;
    }
    this.changed();
  }
  // Emoji reactions fly over the TV. Never while a question is running, and not faster than about three per second.
  canReact() { const g = this.g; if (g.phase === 'finale' && ['count', 'ask'].includes(g.finale.stage)) return false; return g.settings.reactions !== false && !['playing', 'paused'].includes(g.phase); }
  react(playerId, { e }, now = Date.now()) {
    const p = this.player(playerId); if (!this.canReact()) fail('Reactions are off right now.');
    if (!REACTIONS.includes(e)) fail('Unknown reaction.');
    this.lastReact ||= {}; if (now - (this.lastReact[playerId] || 0) < 300) return null; this.lastReact[playerId] = now;
    return { e, playerId: p.id, name: p.name };
  }
  join({ name, photo, code }) {
    const g = this.g;
    if (g.settings.joinCode && String(code || '').toUpperCase() !== g.settings.joinCode) fail('Wrong game code.');
    name = trim(name, 20); if (!name) fail('Choose a name.');
    // Same name as a player whose phone is not connected right now = that person coming back (browser closed, phone restarted): give the seat back.
    let back = g.players.find(p => p.name.toLowerCase() === name.toLowerCase()); if (back?.bot) { back.name = this.botName() || 'Bot ' + back.name; back = null; }   // a test player gives the name to the real person
    if (back) { if (back.connected) fail('That name is in use on another phone right now — pick another name.'); if (photo && /^\/uploads\/[\w.-]+$/.test(photo)) back.photo = photo; this.changed(); return { playerId: back.id, secret: back.secret, rejoined: true }; }
    if (g.settings.lobbyLocked) fail('The lobby is locked — ask the host.');
    if (photo && !/^\/uploads\/[\w.-]+$/.test(photo)) photo = null;
    const p = { id: uid(), secret: uid() + uid(), name, photo: photo || null, teamId: null, joinedAt: Date.now(), connected: false, ...this.freshLook() };
    g.players.push(p); this.changed();
    return { playerId: p.id, secret: p.secret };
  }
  authPlayer(playerId, secret) { const p = this.g.players.find(x => x.id === playerId); return p && p.secret === secret ? p : null; }
  setConnected(playerId, on) { const p = this.g.players.find(x => x.id === playerId); if (p && p.connected !== on) { p.connected = on; p.goneAt = on ? undefined : Date.now(); this.onChange(); } }
  // A phone that has been gone for ten seconds holds nobody up (empty battery, somebody went home). When it comes back it simply plays on.
  away(p) { return !!p && !p.bot && !p.connected && !!p.goneAt && Date.now() - p.goneAt > 10000; }
  setPlayerPhoto(playerId, url) { const p = this.g.players.find(x => x.id === playerId); if (p) { p.photo = url; p.emoji = ''; this.changed(); } }
  player(id) { return this.g.players.find(p => p.id === id) || fail('Player not found'); }
  team(id) { return this.g.teams.find(t => t.id === id) || fail('Team not found'); }

  // ---------- scoring ledger (append-only) ----------
  addLedger(e) {
    const g = this.g, p = e.playerId ? g.players.find(x => x.id === e.playerId) : null;
    const roundNo = e.roundNo ?? g.roundNo;
    const gameKey = e.gameKey !== undefined ? e.gameKey : (e.bonus ? null : (g.rounds.find(r => r.no === roundNo)?.gameKey || null));
    const entry = {
      gameKey, bonus: !!e.bonus, placement: !!e.placement,
      id: uid(), ts: Date.now(), roundNo, roundTitle: g.rounds.find(r => r.no === roundNo)?.title || '',
      playerId: e.playerId || null, playerName: p?.name || e.playerName || '', teamId: e.teamId || null, teamAtTime: p?.teamId || null,
      points: round2(e.points), kind: e.kind, reason: e.reason || '', answerId: e.answerId || null, reverses: e.reverses || null, ...(e.x ? { x: e.x } : {}), ...(e.xk ? { xk: e.xk } : {})
    };
    if (g.round?.practice && !e.bonus) return entry;     // practice round: nothing is written to the ledger, so no points are awarded
    g.ledger.push(entry); if (!e.x && !entry.placement) this._xdirty = true;
    if (gameKey && !entry.bonus && !entry.placement && g.settled?.[gameKey]) this._resettle = gameKey;
    return entry;
  }
  // Sum ledger entries per player/team. A team's total = its members' points + team-only entries.
  sumLedger(filter) {
    const g = this.g, ps = {}, ts = {}, seenP = new Set(), seenT = new Set();
    for (const p of g.players) ps[p.id] = 0;
    for (const t of g.teams) ts[t.id] = 0;
    for (const e of g.ledger) {
      if (!filter(e)) continue;
      if (e.playerId && e.playerId in ps) { ps[e.playerId] = round2(ps[e.playerId] + e.points); seenP.add(e.playerId); }
      else if (!e.playerId && e.teamId && e.teamId in ts) { ts[e.teamId] = round2(ts[e.teamId] + e.points); seenT.add(e.teamId); }
    }
    const avg = g.settings.teamScoring !== 'sum', msum = {}, mcount = {};
    for (const p of g.players) if (p.teamId && p.teamId in ts) { msum[p.teamId] = (msum[p.teamId] || 0) + ps[p.id]; mcount[p.teamId] = (mcount[p.teamId] || 0) + 1; if (seenP.has(p.id)) seenT.add(p.teamId); }
    // team result = average of its members' own points (so a bigger team gets no advantage), plus anything given to the team as a whole
    for (const id of Object.keys(msum)) ts[id] = round2(ts[id] + (avg ? msum[id] / mcount[id] : msum[id]));
    return { players: ps, teams: ts, seenP, seenT };
  }
  // Totals: the points of every round. Games played for real (darts, stopwatch …) have no points of their own, there the place counts: 100 for the winner.
  // In placement mode (Game tab) that is so for all games: the points of the rounds only decide the ranking of the game.
  scores() {
    const t = this.sumLedger(countsFor(this.g));
    const raw = this.sumLedger(e => !e.placement);
    return { players: t.players, teams: t.teams, raw: { players: raw.players, teams: raw.teams } };
  }
  gameEntities() {
    const g = this.g, byTeam = g.settings.teamsEnabled && g.teams.some(t => g.players.some(p => p.teamId === t.id));
    return byTeam ? { byTeam, list: g.teams.filter(t => g.players.some(p => p.teamId === t.id)) } : { byTeam, list: g.players };
  }
  // The table of one game. raw = points (or seconds) in this game, points = what the game brings for the total
  gameRows(key) {
    const g = this.g, rounds = g.rounds.filter(r => r.gameKey === key), lower = !!rounds[0]?.lower, byPlace = placeGame(g, key), { byTeam, list } = this.gameEntities();
    const sum = this.sumLedger(e => e.gameKey === key && !e.bonus && !e.placement);
    const vals = list.map(x => { const seen = byTeam ? sum.seenT.has(x.id) : sum.seenP.has(x.id), v = byTeam ? sum.teams[x.id] : sum.players[x.id]; return { id: x.id, value: lower ? (seen ? v : Infinity) : v }; });
    const res = placementPoints(vals, lower), rows = list.map(x => { const v = vals.find(q => q.id === x.id).value, r = res.get(x.id); return { id: x.id, name: x.name, photo: x.photo, emoji: x.emoji || '', color: x.color, raw: Number.isFinite(v) ? v : null, rank: r.rank, points: byPlace ? r.points * (g.settings.placementMode !== false ? 1 : this.factorOf(key)) : v }; });
    rows.lower = lower; rows.byPlace = byPlace; rows.byTeam = byTeam; return rows;
  }
  // A game is over: its table, and the points for the places where they count. Safe to repeat: only the difference is ever added.
  settleGame(key) {
    const g = this.g; if (!key) return null;
    const rounds = g.rounds.filter(r => r.gameKey === key); if (!rounds.length) return null;
    const rows = this.gameRows(key), { lower, byTeam, byPlace } = rows; if (rows.length < 1) return null;
    const given = {}; for (const e of g.ledger) if (e.placement && e.gameKey === key) { const k = e.playerId || e.teamId; given[k] = round2((given[k] || 0) + e.points); }
    const name = rounds[0].game || 'Game', lastNo = rounds[rounds.length - 1].no, first = !g.settled[key];
    const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    if (byPlace) for (const x of rows) {
      const delta = round2(x.points - (given[x.id] || 0));
      if (delta) this.addLedger({ playerId: byTeam ? null : x.id, teamId: byTeam ? x.id : null, points: delta, kind: 'placement', placement: true, gameKey: key, roundNo: lastNo,
        reason: `${first ? '' : 'Updated: '}${ord(x.rank)} place in "${name}"${x.raw !== null ? ` (${+x.raw.toFixed(2)}${lower ? ' s' : ' pts'})` : ''}` });
    }
    rows.sort((a, b) => a.rank - b.rank);
    this.checkCloseCall(key, name, rows, !!rounds[0].timed);
    const prev = g.lastSettle, same = prev && prev.key === key && prev.roundNo === lastNo;
    g.settled[key] = true; this.dominator(); g.lastSettle = { key, name, lower, byTeam, byPlace, extra: this.live(e => e.xk === key).map(e => ({ id: e.playerId || e.teamId, x: e.x, p: e.points })), roundNo: lastNo, rows: [...rows], shown: !!(same && prev.shown) };
    return g.lastSettle;
  }
  // The host decides when the game table appears on the TV and the phones (the answers of the last round come first).
  showGameResult() { const l = this.g.lastSettle; if (!l) fail('No game result yet.'); l.shown = true; const g = this.g, key = l.key, no = l.roundNo;
    if (this.shows && g.evening && !g.evening.done) { clearTimeout(this._tableT); this._tableT = setTimeout(() => { try { const q = g.evening?.queue[g.evening.gi]; if (this.g === g && g.phase === 'revealed' && g.round?.no === no && g.lastSettle?.key === key && q?.key === key && g.evening.ii + 1 >= q.itemIds.length && !g.tvTable) this.nextStep(); } catch { /* the game master has moved on */ } }, 3600 + Math.min(1800, g.players.length * 180)); this._tableT.unref?.(); }   // the table of the game, then by itself all points
    this.changed(); }
  // ---------- going back one step (host pressed a button too early) ----------
  pushUndo() {
    const g = this.g; (g.undo = g.undo || []).push(JSON.parse(JSON.stringify({ phase: g.phase, round: g.round, roundNo: g.roundNo, evening: g.evening, playlist: g.playlist, lastSettle: g.lastSettle || null, closeCall: g.closeCall || null, nrounds: g.rounds.length })));
    if (g.undo.length > 8) g.undo.shift();
  }
  canGoBack() {
    const g = this.g, u = g.undo && g.undo[g.undo.length - 1]; if (!u) return false;
    if (g.phase === 'playing') return !!g.round && !g.round.answers.some(a => a.status !== 'voided') && !g.ledger.some(e => e.roundNo === g.round.no);
    return ['intro', 'ready'].includes(g.phase) || (g.phase === 'finale' && ['offer', 'intro'].includes(g.finale.stage) && !g.finale.test);
  }
  goBack() {
    const g = this.g; if (!this.canGoBack()) fail('Nothing to go back to.');
    const u = g.undo.pop(); this.clearBots();
    g.rounds.length = Math.min(g.rounds.length, u.nrounds);
    g.finale = null; g.phase = u.phase; g.round = u.round; g.roundNo = u.roundNo; g.evening = u.evening; g.playlist = u.playlist; g.lastSettle = u.lastSettle; g.closeCall = u.closeCall;
    this.changed();
  }
  // Timed games: if first place is within one second (or tied), tell the host so a decider round can be played.
  checkCloseCall(key, name, rows, timed) {
    const g = this.g; if (!timed) return;
    const fin = rows.filter(r => r.raw !== null); if (fin.length < 2) { return; }
    const best = fin[0].raw, grp = fin.filter(r => Math.abs(r.raw - best) <= 1 + 1e-9);
    const sig = key + ':' + grp.map(r => r.id).sort().join(',');
    g.dismissedCalls = g.dismissedCalls || [];
    if (grp.length < 2) { if (g.closeCall?.key === key) g.closeCall = null; return; }
    if (g.dismissedCalls.includes(sig) || g.closeCall?.sig === sig) return;
    g.closeCall = { key, sig, game: name, names: grp.map(r => r.name), gap: round2(Math.max(...grp.map(r => r.raw)) - Math.min(...grp.map(r => r.raw))), unit: 's' };
  }
  dismissCloseCall() { const g = this.g; if (g.closeCall) { (g.dismissedCalls = g.dismissedCalls || []).push(g.closeCall.sig); g.closeCall = null; } this.changed(); }
  settleCurrentGame() { const ev = this.g.evening; if (ev?.queue[ev.gi]) this.settleGame(ev.queue[ev.gi].key); }
  settleNow() { const ev = this.g.evening; const k = ev?.queue[ev.gi]?.key || this.g.lastSettle?.key; if (!k || !this.g.rounds.some(r => r.gameKey === k)) fail('No game to settle yet.'); this.settleGame(k); this.changed(); }
  adjust({ playerId, teamId, points, reason, roundNo }) {
    points = Number(points); if (!Number.isFinite(points) || points === 0) fail('Enter a non-zero number of points.');
    if (playerId) this.player(playerId); else if (teamId) this.team(teamId); else fail('Pick a player or team.');
    this.addLedger({ playerId, teamId: playerId ? null : teamId, points, kind: 'manual', bonus: true, reason: trim(reason, 120) || 'Host adjustment', roundNo: roundNo ?? this.g.roundNo });
    this.changed();
  }
  reverseEntry(entryId, reason) {
    const g = this.g, e = g.ledger.find(x => x.id === entryId) || fail('Entry not found');
    if (e.reverses) fail('A correction cannot be corrected — add a new adjustment instead.');
    if (g.ledger.some(x => x.reverses === e.id)) fail('Already corrected.');
    const rec = this.findAnswer(e.answerId);
    this.addLedger({ playerId: e.playerId, teamId: e.teamId, points: -e.points, kind: 'correction', gameKey: e.gameKey, bonus: e.bonus, placement: e.placement, reason: trim(reason, 120) || `Correction of "${e.reason}"`, reverses: e.id, roundNo: e.roundNo, playerName: e.playerName });
    if (rec && rec.ledgerId === e.id) { rec.points = 0; }
    this.changed();
  }

  // ---------- teams ----------
  createTeams({ count = 1, names } = {}) {
    const g = this.g; g.settings.teamsEnabled = true;
    for (let i = 0; i < Math.min(20, Math.max(1, count)); i++) {
      const n = g.teams.length;
      g.teams.push({ id: uid(), name: trim(names?.[i], 24) || `Team ${n + 1}`, photo: null, color: TEAM_COLORS[n % TEAM_COLORS.length] });
    }
    this.changed();
  }
  updateTeam({ teamId, name, photo }) { const t = this.team(teamId); if (name !== undefined) t.name = trim(name, 24) || t.name; if (photo !== undefined) t.photo = photo; this.changed(); }
  deleteTeam(teamId) { this.team(teamId); this.g.teams = this.g.teams.filter(t => t.id !== teamId); this.g.players.forEach(p => { if (p.teamId === teamId) p.teamId = null; }); this.changed(); }
  assign({ playerId, teamId }) { const p = this.player(playerId); if (teamId) this.team(teamId); p.teamId = teamId || null; this.changed(); }
  randomTeams({ teamCount }) {
    const g = this.g;
    teamCount = Math.min(20, Math.max(0, Math.round(Number(teamCount) || g.teams.length)));
    if (!teamCount) fail('How many teams?');
    while (g.teams.length < teamCount) this.createTeams({ count: 1 });
    const teams = g.teams.slice(0, teamCount), pool = [...g.players];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    pool.forEach((p, i) => { p.teamId = teams[i % teams.length].id; });
    g.settings.teamsEnabled = true; this.changed();
  }
  renamePlayer({ playerId, name }) {
    const p = this.player(playerId); name = trim(name, 20); if (!name) fail('Name required');
    if (this.g.players.some(x => x.id !== p.id && x.name.toLowerCase() === name.toLowerCase())) fail('Name taken');
    p.name = name; this.changed();
  }
  removePlayer(playerId) { this.player(playerId); this.g.players = this.g.players.filter(p => p.id !== playerId); this.finaleLeaves(playerId); this.changed(); }
  // "Game master plays along": while a programme runs, the host screen does not show answers or coming questions.
  blindLocked(blind = this.g.settings.hostBlind !== false) { const g = this.g; return blind && !!g.evening && !g.evening.done; }
  setSettings(patch) {
    const s = this.g.settings;
    if (patch.showTotals !== undefined) s.showTotals = !!patch.showTotals;
    if (patch.teamScoring !== undefined) s.teamScoring = patch.teamScoring === 'sum' ? 'sum' : 'avg';
    if (patch.hostBlind !== undefined) s.hostBlind = !!patch.hostBlind;
    if (patch.blockTeamVotes !== undefined) s.blockTeamVotes = !!patch.blockTeamVotes;
    for (const k of ['autoRevealSec', 'autoContinueSec', 'changeGraceSec']) if (patch[k] !== undefined) s[k] = Math.max(0, Math.min(120, Number(patch[k]) || 0));
    if (patch.timeMode !== undefined) s.timeMode = ['relaxed', 'off'].includes(patch.timeMode) ? patch.timeMode : 'normal';
    if (patch.narrator !== undefined) s.narrator = patch.narrator === 'off' ? 'off' : 'on';
    if (patch.journey !== undefined) s.journey = !!patch.journey; if (patch.lastPicks !== undefined) s.lastPicks = !!patch.lastPicks; if (patch.guide !== undefined) s.guide = !!patch.guide; if (patch.films !== undefined) s.films = ['new', 'off'].includes(patch.films) ? patch.films : 'all';
    if (patch.readQuestions !== undefined) s.readQuestions = !!patch.readQuestions;
    if (s.narrator === 'off' || s.readQuestions === false) this.stopReading();
    if (patch.theme !== undefined) { if (!THEMES.includes(patch.theme)) fail('Unknown look'); s.theme = patch.theme; }
    if (patch.sfxVolume !== undefined) s.sfxVolume = Math.max(0, Math.min(100, Math.round(Number(patch.sfxVolume)) || 0));
    if (patch.sfxMuted !== undefined) s.sfxMuted = !!patch.sfxMuted;
    if (patch.buzzers !== undefined) s.buzzers = !!patch.buzzers;
    if (patch.gameMusic !== undefined) s.gameMusic = !!patch.gameMusic;
    if (patch.adultCards !== undefined && !!patch.adultCards !== !!s.adultCards) { s.adultCards = !!patch.adultCards; }
    if (patch.wifi !== undefined) {   // the Wi-Fi code on the TV; the password only leaves this computer inside that code
      const w = patch.wifi, bytes = x => Buffer.byteLength(x); if (!w) s.wifi = null; else {
        const name = String(w.name ?? ''), pass = String(w.pass ?? '');   // spaces belong to it, so nothing is trimmed
        if (!name.trim() || bytes(name) > 32) fail('Type the name of your Wi-Fi (at most 32 characters).');
        if (pass && (bytes(pass) < 8 || bytes(pass) > 63)) fail('A Wi-Fi password has 8 to 63 characters. Leave it empty if there is none.');
        s.wifi = { name, pass }; } }
    if (patch.welcomeOff !== undefined) s.welcomeOff = !!patch.welcomeOff;
    if (patch.usuk !== undefined) s.usuk = !!patch.usuk;
    if (patch.deQuestions !== undefined) s.deQuestions = ['own', 'translated'].includes(patch.deQuestions) ? patch.deQuestions : 'both';
    if (patch.reactions !== undefined) s.reactions = !!patch.reactions;
    if (patch.lang !== undefined) { if (!LANGS.includes(patch.lang)) fail('Unknown language'); if (this.g.evening && !this.g.evening.done && patch.lang !== this.lang) fail('Change the language before the programme starts (or leave the programme first).'); s.lang = patch.lang; }
    if (patch.placementMode !== undefined) s.placementMode = !!patch.placementMode;
    if (patch.lobbyLocked !== undefined) s.lobbyLocked = !!patch.lobbyLocked;
    if (patch.teamsEnabled !== undefined) s.teamsEnabled = !!patch.teamsEnabled;
    if (patch.joinCode !== undefined) s.joinCode = trim(patch.joinCode, 8).toUpperCase();
    if (patch.name !== undefined) this.g.name = trim(patch.name, 60) || this.g.name;
    this.changed();
  }

  // ---------- rounds ----------
  // How often a round of this game counts. Worked out once when the evening starts, so extra rounds later change nothing.
  factorOf(key) { return (key && this.g.evening?.queue.find(q => q.key === key)?.mult) || 1; }
  worth(q) { const it = this.item(q?.itemIds[0]), unit = it?.kind === 'majority' ? this.lib.presets.find(p => p.id === it.presetId)?.scoring?.maxPoints || 50 : 100; return { mult: this.even ? factorFor(q.itemIds.length, unit) : 1, unit }; }
  loadItem(itemId, { presetId, gameKey } = {}) {
    const g = this.g;
    if (['playing', 'paused'].includes(g.phase)) fail('Finish or close the current round first.');
    this.noFinale();
    if (g.phase === 'ended') fail('The game has ended — start a new game.');
    this.snapRound();
    const stored = this.item(itemId) || fail('Item not found');
    const item0 = this.localize(stored.variants?.length ? { ...stored, ...stored.variants[Math.floor(Math.random() * stored.variants.length)] } : stored);   // a picture has several questions: one is drawn
    const names = shuffle(g.players.map(p => p.name)), item = stored.who ? { ...item0, options: names.length > 1 ? names.slice(0, 6) : ['?', '??'] } : item0;   // Which of us …? The players are the answers
    const flashSec = Number(item.flashSec) > 0 ? (item.flashSec <= 5 && g.settings.flashSec) || Number(item.flashSec) : 0;   // the host's last choice (1 to 5 s) stays until it is changed
    const preset = this.lib.presets.find(p => p.id === (presetId || item.presetId));
    const media = item.mediaId ? this.lib.media.find(m => m.id === item.mediaId) : item.photo ? { url: '/photos/' + item.photo, type: 'image' } : item.art ? { url: '/pictures/' + item.art, type: 'image' } : item.sound ? { url: '/sounds/quiz/' + item.sound, type: 'audio', durationSec: item.soundSec } : item.doodle ? { url: '/doodles.json#' + item.doodle, type: 'doodle' } : Number.isInteger(item.outline) ? { url: '/map.json#' + item.outline, type: 'outline' } : null;
    const kind = item.kind, mult = this.factorOf(gameKey), scoring = times(normalizeScoring(preset?.scoring || {}), mult);
    let options = [], correctIndex = 0, answer = item.answer || '', answerList = null, foreign = null;
    if (kind === 'choice' || kind === 'majority') {
      const raw = item.options || [], correctText = raw[item.correctIndex];
      options = raw.filter(Boolean).slice(0, 6); correctIndex = kind === 'choice' ? Math.max(0, options.indexOf(correctText)) : 0;
      answer = kind === 'choice' ? (options[correctIndex] || '') : '';
    }
    let order = null, years = null, pin = null, chain = null;
    if (kind === 'pin') { const [lat, lon] = String(item.answer).split(',').map(Number); pin = { lat, lon, scope: item.scope === 'E' ? 'E' : 'W', cc: item.cc || '' }; answer = item.place || item.title; }
    if (kind === 'hilo') { const c = hilo.chain(item.setId, this.lang) || fail('Item not found'); chain = { ...c, i: 0, stage: 'ask', until: null, picks: [{}], alive: [], wrong: [], right: {} }; answer = c.q; scoring.timeLimitSec = 0; }
    const party = kind === 'party' ? this.partyNew(item.party, item) : null; if (party) scoring.timeLimitSec = 0;
    this.applyTimeMode(scoring, item);
    if (kind === 'order') {   // options = the events in a mixed order that never starts out right; order = option numbers oldest first
      const ev = parseEvents(item.answer); let mix = shuffle(ev.map((_, k) => k)); for (let i = 0; i < 20 && mix.filter((k, n) => k === n).length > 1; i++) mix = shuffle(mix);
      options = mix.map(k => ev[k].t); years = mix.map(k => ev[k].y); order = ev.map((_, k) => mix.indexOf(k)); answer = ev.map(e => e.y).join(' → ');
    }
    let letters = item.id && /^an(-[a-z]+)?-\d+$/.test(item.id) ? { base: 10, step: 4, order: Array.from({ length: Math.min(4, Math.max(1, Math.floor(String(item.answer).length / 2) - 1)) }, (_, i) => i + 1), n: 0 } : null;   // Word scramble: after ten seconds the letters go home one by one, up to half of the word
      // Guess the country: after the last picture the name appears letter by letter (first the first one, then in any order); when it is complete the round ends
    if (Number.isInteger(item.outline) && scoring.timeLimitSec) {
      const at = [...answer].map((ch, k) => (/\p{L}/u.test(ch) ? k : -1)).filter(k => k >= 0), step = 2;
      letters = { base: scoring.timeLimitSec, step, order: [at[0], ...shuffle(at.slice(1))], n: 0 }; scoring.timeLimitSec = round2(letters.base + step * at.length);
    }
    if (kind === 'list') { const all = { en: stored.answer, ...Object.fromEntries(Object.entries(stored.i18n || {}).map(([l, x]) => [l, x.answer])) }, one = stored.i18n && all[this.lang] ? oneLanguage(all, this.lang, item.country) : null; answerList = one ? one.list : expectedList(item.answer); foreign = one?.foreign || null; answer = answerList.filter(x => !x.extra).map(x => x.main).join(', '); }
    if (kind === 'manual') scoring.timeLimitSec = 0;
    if (kind === 'stopclock') scoring.timeLimitSec = Math.ceil((Number(answer) || 10) * 1.6) + 5;
    if (flashSec > 0 && scoring.timeLimitSec) { scoring.timeLimitSec += flashSec; scoring.graceSec = (scoring.graceSec || 0) + flashSec; }   // the time the picture is on screen does not count against the players
    g.round = {
      id: uid(), no: g.roundNo + 1, itemId: item.id, kind, title: item.title, prompt: item.prompt,
      spotifyUri: item.spotifyUri || '', mediaUrl: media?.url || null, mediaType: media?.type || null, videoOnPhones: !!item.videoOnPhones, mediaDurationSec: media?.durationSec || null,
      options, order, years, pin, letters, hilo: chain, party, cards: !!item.cards, icon: item.icon || '', correctIndex, answer, accepted: item.accepted || [], answerList, foreign, song: isSong(item), artist: isSong(item) && / — /.test(item.explanation || '') ? item.explanation.split(' — ').pop() : '',
      country: item.country !== false, strictness: item.strictness || 'normal', explanation: item.explanation || '',
      typed: item.typed || null, tints: item.tints?.length === options.length ? item.tints : null, flashSec, blurStepSec: Number(item.blurStepSec) || 0, startMode: item.startMode || 'start', startSec: Number(item.startSec) || 0, reverse: !!item.reverse, lowerIsBetter: !!item.lowerIsBetter, timed: !!item.timed, draw: !!item.draw, drawRule: item.drawRule || '', readAloud: trim(item.readAloud, 120), needsMedia: !!item.needsMedia, hideAfterSec: item.hideAfterSec ?? 3, mediaOffsetSec: 0,
      scoring, mult, presetName: preset?.name || 'Custom', firstWins: false, autoClose: true, countdownSec: Math.min(10, Math.max(0, Number(item.countdownSec) || 0)), revealStyle: item.revealStyle === 'mix' ? ['blur', 'pixel', 'mosaic', 'zoom'][Math.floor(Math.random() * 4)] : (['blur', 'pixel', 'mosaic', 'zoom'].includes(item.revealStyle) ? item.revealStyle : ''), gameName: this.currentGameName(), gameKey: gameKey || null, lower: !!item.lowerIsBetter, timed: !!item.timed, readAloud: item.readAloud || '',
      startAt: null, pausedAt: null, pausedTotalMs: 0, signalAt: null, signaled: false, lastTick: null,
      answers: [], closedAt: null, note: ''
    };
    g.phase = 'ready'; this.changed();
  }
  // One switch for the whole evening: 'relaxed' = half as much time again, 'off' = no clock and no lost points for being slow.
  // Pictures that appear bit by bit are nothing without a clock, so they are played relaxed.
  applyTimeMode(sc, item) {
    const m = this.g.settings.timeMode; if (!['relaxed', 'off'].includes(m) || !sc.timeLimitSec) return;
    if (m === 'off' && !this.slowReveal(item)) { sc.timeLimitSec = 0; sc.graceSec = 0; sc.deduction = 0; return; }
    for (const k of ['timeLimitSec', 'graceSec', 'intervalSec']) sc[k] = Math.round(sc[k] * 15000) / 10000;
  }
  slowReveal(item) { return !!(item.revealStyle || Number(item.blurStepSec) || item.doodle || Number.isInteger(item.outline)); }
  // For the narrator. He explains once at the start of the evening that speed counts; before a game he only says when it does not: never in this one ('slow') or not tonight ('calm')
  pace(q) {
    const it = this.item(q?.itemIds[0]); if (['hilo', 'quip', 'bluff', 'majority'].includes(it?.kind)) return 'slow'; if (!this.speedGame(q)) return '';
    return this.g.settings.timeMode === 'off' && !this.slowReveal(it) ? 'calm' : '';
  }
  speedGame(q) { const it = this.item(q?.itemIds[0]); return !!it && ['text', 'choice'].includes(it.kind) && this.lib.presets.find(p => p.id === it.presetId)?.scoring?.deduction > 0; }
  // "Draw in 120 seconds" has to be true with another time setting, too.
  paceText(text, pace) { const m = this.g.settings.timeMode; if (pace === 'calm') { const keep = text.split(/(?<=[.!?])\s+/).filter(x => !/faster|schneller|snabbare/i.test(x)); if (keep.length) return keep.join(' '); }
    return m === 'relaxed' ? text.replace(/\b120\b/, '180') : m === 'off' ? text.replace(/ (in|på) 120 (seconds|Sekunden|sekunder)/, '') : text; }
  hiloMs(ms) { return ({ relaxed: 1.5, off: 2 }[this.g.settings.timeMode] || 1) * ms; }
  currentGameName() { const q = this.g.evening?.queue?.[this.g.evening.gi]; const pl = q && this.lib.playlists.find(p => p.id === q.playlistId); return pl ? this.plText(pl).name : (q?.name || ''); }
  updateRound(patch) {
    const g = this.g, r = g.round;
    if (!r || g.phase !== 'ready') fail('Rounds can only be edited before they start.');
    if (patch.scoring) r.scoring = normalizeScoring({ ...r.scoring, ...patch.scoring });
    if (patch.flashSec !== undefined && r.flashSec > 0) {   // blink quiz: how long the picture is shown
      const n = Math.min(5, Math.max(1, Math.round(Number(patch.flashSec) || 5))), d = n - r.flashSec;
      if (r.scoring.timeLimitSec) { r.scoring.timeLimitSec += d; r.scoring.graceSec = Math.max(0, r.scoring.graceSec + d); }
      r.flashSec = n; g.settings.flashSec = n;
    }
    if (patch.strictness) r.strictness = patch.strictness;
    if (patch.firstWins !== undefined) r.firstWins = !!patch.firstWins;
    if (patch.autoClose !== undefined) r.autoClose = !!patch.autoClose;
    if (patch.videoOnPhones !== undefined) r.videoOnPhones = !!patch.videoOnPhones;
    if (patch.countdownSec !== undefined) { r.countdownSec = Math.min(10, Math.max(0, Number(patch.countdownSec) || 0)); r.countSet = true; }
    this.changed();
  }
  // byHost: the game master tapped the button. Plays along = 2 seconds to grab the own phone, does not play = at once.
  startRound({ byHost } = {}) {
    const g = this.g, r = g.round;
    if (!r || g.phase !== 'ready') fail('Load a round first.');
    if (!g.players.length) fail('No players have joined yet.');
    if (!g.rounds.length && !g.evening) g.test = g.players.some(p => p.bot);
    if (r.kind === 'party' && !r.party.mode) fail('Choose first: on the phones or for real?');
    g.tvTable = false; this.pushUndo();
    if (byHost && r.kind !== 'manual' && !r.countSet) r.countdownSec = g.settings.hostBlind !== false ? Math.max(2, r.countdownSec) : 0;
    const now = Date.now();
    // George reads the question first: until he is done there are no answers and the clock stands still. read.from/to: ms after startAt. (Blink quiz: the picture comes first, then the question.)
    const rec = this.readingFor(r), say = rec ? rec.ms + 250 : 0, f0 = r.flashSec * 1000 + 200;
    r.startAt = now + r.countdownSec * 1000 + (r.flashSec ? 0 : say);
    r.read = !rec ? null : r.flashSec ? { url: rec.url, from: f0, to: f0 + say } : { url: rec.url, from: -say, to: 0 };
    if (rec && r.flashSec && r.scoring.timeLimitSec) { const x = (say + 200) / 1000; r.scoring.timeLimitSec = round2(r.scoring.timeLimitSec + x); r.scoring.graceSec = round2((r.scoring.graceSec || 0) + x); }
    if (!rec && /^kn-/.test(r.itemId) && r.scoring.timeLimitSec) { r.scoring.timeLimitSec += 5; r.scoring.graceSec += 5; }   // Crap, I knew that: 15 seconds after George. Nobody reads aloud? Then 5 seconds more to read it yourself
    if (this.longRead(r)) { r.scoring.timeLimitSec = round2(r.scoring.timeLimitSec + 5); r.scoring.graceSec = round2((r.scoring.graceSec || 0) + 5); }   // long answers: five seconds more, and the points wait for it
    if (r.kind === 'hilo') { r.hilo.alive = g.players.map(p => p.id); r.hilo.until = r.startAt + (r.hilo.total = this.hiloMs(hilo.FIRST_MS)); }
    if (r.kind === 'party') this.partyStart(r);
    if (r.kind === 'reaction') r.signalAt = r.startAt + 2000 + Math.floor(Math.random() * 5000);
    if (r.mediaUrl && ['audio', 'video'].includes(r.mediaType)) {
      const len = r.scoring.timeLimitSec || 60, dur = r.mediaDurationSec, spare = len + 30;   // room for the host's "+30 s" button
      let off = r.startSec || 0;
      if (r.startMode === 'random') {
        const min = Math.max(0, r.startSec || 0), rnd = (lo, hi) => lo + Math.random() * Math.max(0, hi - lo);
        if (r.reverse) off = dur ? rnd(Math.min(dur - 1, spare), Math.max(1, dur - 5)) : spare + Math.random() * 60;   // backwards play lasts `off` seconds, so start late in the song
        else if (dur) { let hi = dur - spare - 1; if (hi < min) hi = dur - len - 1; off = hi > 0 ? rnd(Math.min(min, hi), hi) : 0; }
        else off = rnd(10, 60);
      }
      r.mediaOffsetSec = Math.max(0, +off.toFixed(1));
    }
    g.roundNo = r.no; g.startedAt = g.startedAt || now;
    g.rounds.push({ no: r.no, title: r.title, kind: r.kind, answer: r.answer, itemId: r.itemId, game: r.gameName, gameKey: r.gameKey, lower: r.lower, timed: r.timed, startedAt: now, practice: !!r.practice });
    g.phase = 'playing'; g.musicError = '';
    if (r.spotifyUri) this.musicCmd({ cmd: 'play', uri: r.spotifyUri, positionMs: (r.startSec || 0) * 1000, delayMs: Math.max(0, r.startAt - now - 350) });   // Spotify needs ~0.3 s to start
    this.hearTimer(r);
    if (r.flashSec > 0) { const ms = Math.max(0, r.startAt - now) + r.flashSec * 1000 + 250; setTimeout(() => this.changed(), ms).unref?.(); }
    this.log?.(`round ${r.no} starts: ${r.gameName || '-'} · ${r.itemId || 'own'} · ${r.kind} · ${r.scoring.timeLimitSec || 'no'} s · ${g.players.length} players${g.players.some(p => p.bot) ? ` (${g.players.filter(p => p.bot).length} test players)` : ''}`);
    this.scheduleBots(); this.changed();
  }
  // Spotify (or any other music player) is driven from server.js through this.music; the engine only says what should happen.
  musicCmd(c) { if (!this.music) return; try { c.seq = this.musicSeq = (this.musicSeq || 0) + 1; this.music(c); } catch (e) { this.g.musicError = e.message; } }
  musicFailed(msg) { this.g.musicError = String(msg || 'Spotify problem'); this.changed(); }
  pauseRound() {
    const g = this.g, r = g.round;
    if (g.phase !== 'playing') fail('Nothing to pause.'); if (r.kind === 'reaction') fail('Reaction rounds cannot be paused.');
    r.pausedAt = Date.now(); g.phase = 'paused'; if (r.spotifyUri) this.musicCmd({ cmd: 'pause' }); this.changed();
  }
  resumeRound() {
    const g = this.g, r = g.round;
    if (g.phase !== 'paused') fail('Not paused.');
    const gap = Date.now() - r.pausedAt; if (r.hilo?.until) r.hilo.until += gap; if (r.party) this.partyShift(r.party, gap);
    if (!r.party && r.pausedAt < r.startAt) r.startAt += gap; else r.pausedTotalMs += gap;   // a break before the start (countdown, or George is reading) moves the start
    r.pausedAt = null; g.phase = 'playing'; if (r.spotifyUri) this.musicCmd({ cmd: 'resume' });
    this.hearTimer(r); const flash = r.flashSec * 1000 - this.elapsedMs(r); if (flash > 0) setTimeout(() => this.changed(), flash + 250).unref?.();   // blink quiz: the question comes when the picture is gone
    if (r.autoClose && !['hilo', 'party'].includes(r.kind) && this.everyoneDone()) this.scheduleGraceClose(r);
    this.changed();
  }
  closeRound(note, auto = false) {
    const g = this.g, r = g.round;
    if (!r || !['playing', 'paused'].includes(g.phase)) return;
    if (g.phase === 'paused') { r.pausedTotalMs += Date.now() - r.pausedAt; r.pausedAt = null; }
    g.phase = 'playing'; this.useDrafts(r);
    r.closedAt = Date.now(); if (note) r.note = note; g.phase = 'closed';
    if (this.log) { const open = ['manual', 'party'].includes(r.kind) ? [] : g.players.filter(p => r.hilo ? !(p.id in (r.hilo.picks[r.hilo.i] || {})) : !this.playerDone(p)).map(p => p.name + (p.bot || p.connected ? '' : ' (offline)')); this.log(`round ${r.no} ends after ${((r.closedAt - r.startAt - r.pausedTotalMs) / 1000).toFixed(1)} s: ${r.note || 'finished'}${open.length ? ' · no answer from ' + open.join(', ') : ' · everybody answered'}`); }
    if (r.spotifyUri) this.musicCmd({ cmd: 'pause' });
    this.clearBots();
    if (r.kind === 'guess' || r.kind === 'stopclock') this.scoreGuesses(); else if (r.kind === 'majority') this.scoreMajority(); else if (r.kind === 'list') this.scoreLists(); else if (r.kind === 'order') this.scoreOrders(); else if (r.kind === 'pin') this.scorePins(); else if (r.kind === 'hilo') this.scoreHilo(); else if (r.kind === 'party') this.scoreParty(); else if (r.kind === 'quip') this.initQuip(); else if (r.kind === 'bluff') this.initBluff();
    this.fastBonus();
    this.scheduleAutoReveal(r);   // also when the host closed the round by hand
    this.changed();
  }
  // ---------- automatic flow: show the answer a few seconds after the last answer, then carry on unless there is a dispute ----------
  scheduleAutoReveal(r) {
    const g = this.g, sec = g.settings.autoRevealSec ?? 2;
    if (!(sec > 0) || ['quip', 'manual', 'bluff'].includes(r.kind)) return;
    r.autoFlow = true; r.autoRevealAt = Date.now() + sec * 1000;
    setTimeout(() => this.flow(), sec * 1000 + 20);
  }
  // Seconds until the next question comes by itself. this.auto (server.js) is the standard as long as nobody has chosen a number.
  autoSec() { return this.g.settings.autoContinueSec ?? this.auto ?? 0; }
  // What happens by itself: the answer, the next question, the table of the game. Looked at ten times a second (tick), so a step cannot get lost.
  flow(now = Date.now()) {
    const g = this.g, r = g.round; if (!r) return; if (g.phase === 'closed' && (r.quip || r.bluff)) return this.voteFlow(r, now);
    if (g.phase === 'closed' && r.autoFlow && r.autoRevealAt && now >= r.autoRevealAt) { r.autoRevealAt = null; this.revealRound(); return; }
    if (g.phase !== 'revealed' || r.held || !r.autoContinueAt || now < r.autoContinueAt) return;
    if (this.pendingReviewCount(r) > 0 && !r.waited) { r.waited = true; r.autoContinueAt = now + 8000; this.changed(); return; }   // an unclear answer: the game master has eight more seconds, then it goes on (and can still be put right later)
    r.autoContinueAt = null;
    if (r.autoTable) { if (g.lastSettle && g.lastSettle.roundNo === r.no && !g.lastSettle.shown) this.showGameResult(); return; }
    if (!this.nextAutoItem()) { this.changed(); return; }
    this.nextStep(); if (this.g.phase === 'ready') this.startRound();
  }
  // The games with voting: one answer after the other, then the vote opens, and when everybody has voted (or after a minute and a half) the result comes. Hold stops it, then the game master goes on by hand.
  voteFlow(r, now) {
    const g = this.g, sec = this.autoSec(), q = r.quip, b = r.bluff; if (!(sec > 0) || r.held || r.practice) return;
    const here = g.players.filter(p => !this.away(p)), all = v => here.length > 0 && here.every(p => p.id in v || (q && q.order.filter(id => !this.votingBlocked(r, p.id).has(id)).length === 0)), end = v => { if (!all(v)) { r.voteAt = null; r.voteTill ||= now + this.hiloMs(90000); if (now < r.voteTill) return; } r.voteAt ||= now + (all(v) ? 1200 : 0); if (now >= r.voteAt) { r.autoFlow = true; this.revealRound(); } };
    if (b) return end(b.votes); if (q.stage === 'done') { r.autoFlow = true; return this.revealRound(); } if (q.stage === 'vote') return end(q.votes);
    r.showAt ||= now + 1200; if (now < r.showAt) return; this.quipNext(); const a = r.answers.find(x => x.id === q.order[q.shown - 1]); r.showAt = now + (r.draw ? 4000 : 2900 + Math.min(2400, String(a?.text || '').length * 45));
  }
  // How long the TV needs until the answer, the points and all answers are on the screen
  showMs(r) { const n = r.answers.filter(a => a.status !== 'voided').length; return r.kind === 'list' ? 5500 : r.kind === 'quip' ? (r.answers.some(a => a.quipPoints) ? 8000 : 1500) : r.party?.game === 'memory' ? 900 + Math.min(5000, n * 1000) + 3500 : r.kind === 'order' ? 700 + r.order.length * 1300 : r.kind === 'pin' ? 4100 + Math.min(n * 700, 5200) : r.kind === 'bluff' ? 900 + Math.min(14000, 2600 * n) + 2200 : ['text', 'choice', 'guess', 'stopclock'].includes(r.kind) && n ? 3300 : 0; }
  pendingReviewCount(r = this.g.round) { return r ? r.answers.filter(a => a.status === 'review').length + r.answers.filter(a => a.items).reduce((n, a) => n + a.items.filter(i => i.status === 'review').length, 0) : 0; }
  nextAutoItem() {
    const g = this.g, ev = g.evening; if (!ev || ev.done) return null; const q = ev.queue[ev.gi]; if (!q || ev.ii + 1 >= q.itemIds.length) return null;
    const it = this.item(q.itemIds[ev.ii + 1]); if (!it) return null;
    return (['text', 'choice', 'majority', 'guess', 'order', 'pin', 'hilo', 'quip', 'bluff', 'list'].includes(it.kind) || (it.kind === 'party' && it.party !== 'chairs')) && !it.readAloud && (!it.needsMedia || it.mediaUrl) ? it : null;
  }
  // One press is enough: the round starts right away. Not for games in the room, and before the first picture of the Blink quiz the game master sets how long it is shown.
  goesAlone(it, first) { return !!it && it.kind !== 'manual' && !(it.kind === 'party' && it.party === 'chairs') && !it.readAloud && (!it.needsMedia || !!it.mediaUrl || !!it.mediaId) && !(first && Number(it.flashSec) > 0 && it.flashSec <= 5); }
  scheduleAutoContinue(r) {
    const g = this.g, ev = g.evening, sec = this.autoSec(); if (g.lab || !(r.autoFlow || (['quip', 'bluff'].includes(r.kind) && (g.settings.autoRevealSec ?? 2) > 0)) || r.practice || r.held || !ev || ev.done) return;
    const q = ev.queue[ev.gi], end = q && r.gameKey === q.key && ev.ii + 1 >= q.itemIds.length;
    if (end) { const ms = this.showMs(r) + Math.max(sec, 3) * 1000 + (r.react ? 1500 : 0); r.autoTable = true; r.autoContinueAt = Date.now() + ms; setTimeout(() => this.flow(), ms + 20); return; }   // last round: everybody reads the answers, then the table of the game comes by itself
    if (!(sec > 0) || !r.autoFlow || !this.nextAutoItem()) return;
    const ms = this.showMs(r) + Math.max(sec * 1000, r.react ? r.react.ms + 700 : 0); r.autoContinueAt = Date.now() + ms; setTimeout(() => this.flow(), ms + 20);   // George finishes his sentence
  }
  holdRound() { const r = this.g.round; if (!r) fail('No round.'); r.held = true; r.autoContinueAt = null; r.showAt = r.voteAt = null; r.autoFlow = false; this.changed(); }
  // Closest guess: rank by distance to the target; ties share a rank; points drop per rank.
  scoreGuesses() {
    const r = this.g.round; if (r.guessScored) return; r.guessScored = true;
    const target = Number(String(r.answer).replace(',', '.'));
    const gs = r.answers.filter(a => a.status === 'guess');
    for (const a of gs) a.diff = Math.abs(a.value - target);
    const diffs = [...new Set(gs.map(a => a.diff))].sort((x, y) => x - y);
    for (const a of gs) {
      const rank = diffs.indexOf(a.diff);
      a.rank = rank + 1; a.status = 'scored';
      const pts = round2(Math.max(r.scoring.minPoints, r.scoring.maxPoints - rank * r.scoring.deduction));
      if (pts) { const e = this.addLedger({ playerId: a.playerId, points: pts, kind: 'auto', reason: `Closest guess #${a.rank} (off by ${+a.diff.toFixed(3)})`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  // ----- Quiplash-style funniest answer: answers appear one by one, then everyone ranks their top 3 -----
  initQuip() {
    const r = this.g.round; if (r.quip) return;
    const as = r.answers.filter(a => a.status === 'quip' && a.text);
    // The same words twice: shown once, both get the votes ("Two brains, one thought").
    const same = {}, first = []; for (const a of as) { const o = r.draw ? null : first.find(x => bluffKey(x.text) === bluffKey(a.text)); if (o) (same[o.id] ||= []).push(a.id); else first.push(a); }
    r.quip = { stage: as.length ? 'show' : 'done', shown: 0, order: shuffle(first.map(a => a.id)), votes: {}, same };
  }
  quipNext() {
    const g = this.g, r = g.round; if (!r || r.kind !== 'quip' || g.phase !== 'closed' || !r.quip) fail('Nothing to advance.');
    const q = r.quip;
    if (q.stage === 'show') { if (q.shown < q.order.length) q.shown++; else { q.stage = 'vote'; this.scheduleBotVotes(); } }
    else fail('Voting is open. Reveal the results when everyone has voted.');
    this.changed();
  }
  quipOpenVoting() { const g = this.g, r = g.round; if (!r?.quip || g.phase !== 'closed') fail('Nothing to open.'); if (r.quip.stage === 'show') { r.quip.shown = r.quip.order.length; r.quip.stage = 'vote'; this.scheduleBotVotes(); this.changed(); } }
  // answers a player may not vote for: their own, and (if the host switched it on) their teammates'
  votingBlocked(r, playerId) {
    const g = this.g, me = this.player(playerId), block = g.settings.blockTeamVotes && g.settings.teamsEnabled && me.teamId;
    const no = new Set(r.answers.filter(a => a.status !== 'voided' && (a.playerId === playerId || (block && g.players.find(p => p.id === a.playerId)?.teamId === me.teamId))).map(a => a.id));
    for (const [id, more] of Object.entries(r.quip?.same || {})) if (more.some(x => no.has(x))) no.add(id); return no;
  }
  votesNeeded(r, n) { return Math.min(3, n); }   // everybody picks the best three, 3-2-1 points
  quipVote(playerId, { picks }) {
    const g = this.g, r = g.round; this.player(playerId);
    if (!r || r.kind !== 'quip' || g.phase !== 'closed' || r.quip?.stage !== 'vote') fail('Voting is not open.');
    const q = r.quip, own = this.votingBlocked(r, playerId);
    const cand = q.order.filter(id => !own.has(id)), need = this.votesNeeded(r, cand.length);
    if (!Array.isArray(picks)) fail('Rank the entries.');
    if (picks.some(id => own.has(id))) fail('You cannot vote for your own (or your team\'s) answer.');
    const clean = [...new Set(picks)].filter(id => cand.includes(id));
    if (clean.length !== need) fail(need === 1 ? 'Pick your favourite.' : need === 2 ? 'Pick your two favourites, the best one first.' : 'Pick your three favourites, the best one first.');
    q.votes[playerId] = clean; this.hurryBots(); this.changed(); return { status: 'voted' };
  }
  scoreQuip() {
    const r = this.g.round; if (r.quipScored) return; r.quipScored = true; this.initQuip();
    // Every voter picks three: 3, 2 and 1 points (fewer than three entries: 3 and 1.5, or 3).
    const tally = {}, pts = {};
    for (const a of r.answers) if (a.status === 'quip') { tally[a.id] = [0, 0, 0]; pts[a.id] = 0; }
    for (const picks of Object.values(r.quip.votes)) picks.forEach((id, k) => { if (tally[id]) { if (k < 3) tally[id][k]++; pts[id] += 3 * (picks.length - k) / picks.length; } });
    for (const [id, more] of Object.entries(r.quip.same || {})) for (const x of more) if (x in pts && id in pts) { pts[x] = pts[id]; tally[x] = [...tally[id]]; }
    const list = r.answers.filter(a => a.status === 'quip'), most = Math.max(0, ...list.map(a => pts[a.id]));
    for (const a of list) {
      a.votes = tally[a.id]; const p = most ? Math.round(100 * (r.mult || 1) * pts[a.id] / most) : 0;   // the best one gets 100, the others their share
      a.status = 'scored'; a.quipPoints = p;
      const parts = ['🥇', '🥈', '🥉'].map((m, k) => a.votes[k] ? `${a.votes[k]}×${m}` : '').filter(Boolean).join(' ');
      if (p) { const e = this.addLedger({ playerId: a.playerId, points: p, kind: 'auto', reason: `Votes from the others${parts ? ' (' + parts + ')' : ''}`, answerId: a.id, roundNo: r.no }); a.points = p; a.ledgerId = e.id; }
    }
    const sorted = [...new Set(list.map(a => a.quipPoints))].sort((x, y) => y - x);
    for (const a of list) a.rank = sorted.indexOf(a.quipPoints) + 1;
    r.quip.stage = 'done';
  }
  // ----- What is it called? Everybody invents a title, then finds the real one among them -----
  initBluff() {
    const r = this.g.round; if (r.bluff) return; const opts = [{ id: uid(), text: bluffText(r.answer), by: [], truth: true }];
    for (const a of r.answers.filter(x => x.status === 'bluff')) { const same = opts.find(o => bluffKey(o.text) === bluffKey(a.text)); if (same) { if (!same.truth) same.by.push(a.playerId); } else opts.push({ id: uid(), text: a.text, by: [a.playerId] }); }
    // small groups or lazy players: titles of other paintings fill the list up to four
    const more = shuffle(this.lib.items.filter(i => i.kind === 'bluff' && i.id !== r.itemId)); while (opts.length < 4 && more.length) { const t = bluffText(this.localize(more.pop()).answer); if (!opts.some(o => bluffKey(o.text) === bluffKey(t))) opts.push({ id: uid(), text: t, by: [] }); }
    r.bluff = { stage: 'vote', at: Date.now(), opts: shuffle(opts), votes: {} };   // the titles appear one by one (BLUFF_MS each), so everybody hears them
    this.botsVoteBluff();
  }
  bluffVote(playerId, { id }) {
    const g = this.g, r = g.round; this.player(playerId); if (!r?.bluff || g.phase !== 'closed') fail('Voting is not open.');
    const o = r.bluff.opts.find(x => x.id === id) || fail('Pick one of the titles.'); if (o.by.includes(playerId)) fail('That is your own title!');
    r.bluff.votes[playerId] = id; this.hurryBots(); this.changed(); return { status: 'voted' };
  }
  scoreBluff() {
    const r = this.g.round; if (r.bluffScored) return; r.bluffScored = true; this.initBluff(); const b = r.bluff; b.stage = 'done';
    for (const p of this.g.players) {
      const o = b.opts.find(x => x.id === b.votes[p.id]); let a = r.answers.find(x => x.playerId === p.id && x.status === 'bluff'); if (!a && !o) continue;
      if (!a) { a = { id: uid(), playerId: p.id, text: '', optionIndex: null, submittedAt: Date.now(), elapsedMs: 0, matched: '', note: '', points: 0, ledgerId: null }; r.answers.push(a); }
      const mine = b.opts.find(x => x.by.includes(p.id)); a.status = 'scored'; a.method = 'bluff'; a.found = !!o?.truth; a.fooled = mine ? Object.values(b.votes).filter(v => v === mine.id).length : 0;
      const pts = Math.min(100, (a.found ? 40 : 0) + a.fooled * 20) * (r.mult || 1); if (pts) { const e = this.addLedger({ playerId: p.id, points: pts, kind: 'auto', reason: `Title: ${[a.found && 'found the real one', a.fooled && `fooled ${a.fooled}`].filter(Boolean).join(', ')}`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
    const list = r.answers.filter(a => a.status === 'scored'), pts = [...new Set(list.map(a => a.points || 0))].sort((x, y) => y - x); for (const a of list) a.rank = pts.indexOf(a.points || 0) + 1;
  }
  scoreMajority() {
    const r = this.g.round; if (r.majorityScored) return; r.majorityScored = true;
    const votes = r.options.map(() => 0); const vs = r.answers.filter(a => a.status === 'vote');
    for (const a of vs) votes[a.optionIndex]++;
    r.votes = votes; const top = Math.max(0, ...votes);
    for (const a of vs) {
      a.status = 'scored'; a.won = top > 0 && votes[a.optionIndex] === top;
      const pts = a.won ? r.scoring.maxPoints : 0;
      if (pts) { const e = this.addLedger({ playerId: a.playerId, points: pts, kind: 'auto', reason: `In the majority (${votes[a.optionIndex]} of ${vs.length} chose "${a.text}")`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  // Pin it on the map: only the distance between the players decides, never the time. The closest one gets 10 points, the one farthest away the fewest.
  scorePins() {
    const r = this.g.round; if (r.pinScored) return; r.pinScored = true;
    const as = r.answers.filter(x => x.status === 'pinned'); for (const a of as) a.km = Math.round(geo.km(a.pin, r.pin) * 10) / 10;
    const place = placementPoints(as.map(a => ({ id: a.id, value: a.km })), true);
    for (const a of as) {
      a.status = 'scored'; a.rank = place.get(a.id).rank; a.text = (a.km < 10 ? a.km : Math.round(a.km)) + ' km';
      const pts = place.get(a.id).points * (r.mult || 1); if (pts) { const e = this.addLedger({ playerId: a.playerId, points: pts, kind: 'auto', reason: `Map: ${a.text} away`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  // ----- Higher or lower: everybody plays the same 15 questions to the end, one point for every right answer -----
  hiloPick(playerId, up) {
    const g = this.g, r = g.round, h = r?.hilo; this.player(playerId);
    if (!h || g.phase !== 'playing') fail('No round is open.'); if (Date.now() < r.startAt) fail('Wait for the countdown.');
    if (!h.alive.includes(playerId)) h.alive.push(playerId);   // joined late
    if (h.stage !== 'ask') fail('Too late — time is up.');
    h.picks[h.i][playerId] = up ? 1 : 0; h.lastPick = Date.now(); this.changed(); return { status: 'received' };
  }
  hiloTick(now = Date.now()) {
    const g = this.g, r = g.round, h = r.hilo; if (now < r.startAt) return;
    h.alive = h.alive.filter(id => g.players.some(p => p.id === id));
    if (h.stage === 'ask') {
      const p = h.picks[h.i], on = h.alive.filter(id => !this.away(g.players.find(x => x.id === id))), all = on.length > 0 && on.every(id => id in p);
      if (now < h.until && !(all && now - (h.lastPick || 0) > 900)) return;
      const up = h.items[h.i + 1].v > h.items[h.i].v ? 1 : 0;
      for (const id of h.alive) if (p[id] === up) h.right[id] = (h.right[id] || 0) + 1;
      h.wrong = h.alive.filter(id => p[id] !== up);
      this.log?.(`  question ${h.i + 1}: ${h.items[h.i].cc || h.items[h.i].name} ${h.items[h.i].v} / ${h.items[h.i + 1].cc || h.items[h.i + 1].name} ${h.items[h.i + 1].v} · answers ${Object.keys(p).length}/${h.alive.length}`);
      h.stage = 'show'; h.until = now + 4300; h.last = h.i + 2 >= h.items.length;
      this.changed();
    } else if (now >= h.until) {
      if (h.last) return this.closeRound('', true);
      h.i++; h.stage = 'ask'; h.picks[h.i] = {}; h.until = now + (h.total = this.hiloMs(hilo.NEXT_MS)); this.changed();
    }
  }
  scoreHilo() {
    const r = this.g.round, h = r.hilo; if (r.hiloScored) return; r.hiloScored = true;
    const best = Math.max(0, ...h.alive.map(id => h.right[id] || 0));
    for (const id of h.alive) {
      if (!this.g.players.some(p => p.id === id)) continue;
      const n = h.right[id] || 0, pts = Math.round((r.mult || 1) * HILO_PTS(n, Math.max(1, h.items.length - 1))), a = { id: uid(), playerId: id, text: String(n), optionIndex: null, submittedAt: Date.now(), elapsedMs: 0, status: 'scored', method: 'hilo', matched: '', note: '', points: 0, ledgerId: null, alive: best > 0 && (h.right[id] || 0) === best };
      r.answers.push(a); if (pts) { const e = this.addLedger({ playerId: id, points: pts, kind: 'auto', reason: `Higher or lower: ${n} right answers`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  // Timeline: 2 points for every event that is in the right place, 10 for the perfect order.
  scoreOrders() {
    const r = this.g.round; if (r.orderScored) return; r.orderScored = true;
    for (const a of r.answers.filter(x => x.status === 'ordered')) {
      const hit = a.order.filter((x, i) => x === r.order[i] || r.years[x] === r.years[r.order[i]]).length;
      // How many of them stand in the right order, even when one has pushed the others out of their places? (longest run)
      const y = a.order.map(x => r.years[x]), run = y.map(() => 1); for (let i = 1; i < y.length; i++) for (let k = 0; k < i; k++) if (y[k] <= y[i]) run[i] = Math.max(run[i], run[k] + 1); a.run = Math.max(...run);
      a.status = 'scored'; a.hit = a.run; a.perfect = hit === a.order.length; a.text = a.order.map(k => r.years[k]).join(' · ');
      const pts = round2(r.scoring.maxPoints * ({ 5: 1, 4: 0.75, 3: 0.45, 2: 0.15 }[Math.round(5 * a.run / a.order.length)] || 0));
      if (pts) { const e = this.addLedger({ playerId: a.playerId, points: pts, kind: 'auto', reason: a.perfect ? 'Timeline: perfect order' : `Timeline: ${a.run} of ${a.order.length} in the right order`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  // List answers: every correct item scores; wrong items can cost points; the host can approve/reject each item.
  // "France Spain New Zealand" in one line: cut it into the answers it contains.
  splitLine(line, r, known) {
    const t = trim(line, 300), w = t.split(' ').filter(Boolean); if (w.length < 2) return t ? [t] : [];
    const check = x => validateAnswer(x, { answer: r.answerList[0]?.main || '', accepted: r.answerList.flatMap(e => [e.main, ...e.alts]), country: r.country && !r.answerList[0]?.word, strictness: r.strictness }).status;
    const hit = x => variants(x).some(v => known.has(v)) || (r.country && findCountries(x).size > 0);
    if (hit(t) || (r.foreign && variants(t).some(v => r.foreign.includes(v)))) return [t];
    const n = Math.min(w.length, 60), best = Array(n + 1).fill(null); best[0] = { c: 0, s: 0, p: [] };
    for (let i = 0; i < n; i++) for (let k = 1; k <= Math.min(5, n - i); k++) {   // as many words as possible belong to a real answer, in as few pieces as possible
      const x = w.slice(i, i + k).join(' '), h = hit(x); if (k > 1 && !h) continue;
      const v = { c: best[i].c + (h ? k : 0), s: best[i].s + 1, p: [...best[i].p, { x, h }] }, o = best[i + k];
      if (!o || v.c > o.c || (v.c === o.c && v.s < o.s)) best[i + k] = v;
    }
    const out = []; let rest = [];
    const flush = () => { if (!rest.length) return; const x = rest.join(' '); if (rest.length === 1 || check(x) !== 'incorrect' || rest.length > 12 || !rest.some(y => check(y) !== 'incorrect')) out.push(x); else out.push(...rest); rest = []; };
    for (const { x, h } of best[n].p) { if (h) { flush(); out.push(x); } else if (!/^(and|und|och|&|\+|-|–)$/i.test(x)) rest.push(x); }
    flush(); return out;
  }
  checkList(raw, r) {
    const seen = new Set(), out = [], known = new Set(r.answerList.flatMap(e => [e.main, ...e.alts]).flatMap(variants));
    raw = raw.flatMap(t => String(t ?? '').split(/[\n,;]+/)).flatMap(t => this.splitLine(t, r, known));
    for (const t0 of raw) {
      const t = trim(t0, 60); if (!t) continue;
      const key = variants(t)[0] || t.toLowerCase(); if (seen.has(key)) continue; seen.add(key); if (out.length >= 60) break;
      let best = null;
      if (!(r.foreign && variants(t).some(v => r.foreign.includes(v)))) r.answerList.forEach((e, k) => {
        const v = validateAnswer(t, { answer: e.main, accepted: e.alts, country: r.country && !e.word, strictness: r.strictness });
        const rank = v.status === 'correct' ? (['exact', 'alias'].includes(v.method) ? 3 : 2) : v.status === 'review' ? 1 : 0;
        if (rank > 0 && (!best || rank > best.rank)) best = { rank, k, status: v.status, matched: v.matched || e.main, note: v.note || '' };
      });
      out.push(best ? { text: t, status: best.status, k: best.k, matched: best.matched, note: best.note } : { text: t, status: 'incorrect', k: null, matched: '' });
    }
    this.dedupeList(out); return out;
  }
  dedupeList(items) { const seen = new Set(); for (const it of items) if (it.status === 'correct' && it.k != null) { if (seen.has(it.k)) it.status = 'duplicate'; else seen.add(it.k); } }
  listPoints(rec, r = this.g.round) {
    const c = rec.items.filter(i => i.status === 'correct').length, w = rec.items.filter(i => i.status === 'incorrect').length;
    const n = x => x.items.filter(i => i.status === 'correct').length, all = (r.answerList || []).filter(e => !e.extra).length || 10, best = Math.max(Math.min(10, all), ...r.answers.filter(a => a.items && a.status !== 'voided').map(n));   // short lists: all of them are enough for full points   // 10 for every right answer; with more than 10 the longest list gets 100 and the others their share
    return Math.max(0, Math.round(r.scoring.maxPoints * 10 * c / best) - w * r.scoring.wrongPenalty);
  }
  scoreLists() {
    const r = this.g.round; if (r.listScored) return; r.listScored = true;
    for (const a of r.answers.filter(x => x.status === 'listed')) {
      const pts = this.listPoints(a); a.status = 'scored';
      if (pts) { const n = a.items.filter(i => i.status === 'correct').length; const e = this.addLedger({ playerId: a.playerId, points: pts, kind: 'auto', reason: `${n} correct in the list`, answerId: a.id, roundNo: r.no }); a.points = pts; a.ledgerId = e.id; }
    }
  }
  reviewItem({ answerId, index, correct, roundNo }) {
    const r = roundNo === undefined ? this.g.round : this.roundRef(roundNo), a = r?.answers.find(x => x.id === answerId) || fail('Answer not found');
    const it = a.items?.[index] || fail('Item not found');
    it.status = correct ? 'correct' : 'incorrect'; it.hostDecision = true; if (it.k == null) it.k = 'x' + index;
    this.dedupeList(a.items);
    if (r.listScored) {
      for (const b of r.answers.filter(x => x.items && x.status === 'scored')) { const delta = round2(this.listPoints(b, r) - this.basePoints(b)); if (delta) { this.addLedger({ playerId: b.playerId, points: delta, kind: 'review', reason: 'Host reviewed list answer', answerId: b.id, roundNo: r.no }); b.points = round2(b.points + delta); } }
    }
    this.changed();
  }
  revealRound() {
    const g = this.g; if (!['closed', 'playing', 'paused'].includes(g.phase)) fail('Close the round before revealing.');
    if (g.phase !== 'closed') this.closeRound();
    if (g.round?.kind === 'quip') this.scoreQuip(); else if (g.round?.kind === 'bluff') this.scoreBluff();
    g.phase = 'revealed'; if (g.round) g.round.revealedAt = Date.now();
    if (g.round && !g.round.practice) this.markPlayed(g.round.itemId);
    if (g.round) { this.remark(g.round); this.scheduleAutoContinue(g.round); this.botsReact(); }
    const ev = g.evening, q = ev?.queue[ev.gi];
    if (q && g.round?.gameKey === q.key && ev.ii + 1 >= q.itemIds.length) this.settleGame(q.key);
    this.changed();
  }
  findAnswer(id) { return id ? this.g.round?.answers.find(a => a.id === id) || null : null; }

  // What somebody is writing right now. The phones send it all the time, so nothing is lost when a call comes in or the time runs out.
  saveDraft(playerId, { roundId, text, items, order, lat, lon } = {}) {
    const g = this.g, r = g.round; this.player(playerId);
    if (!r || r.id !== roundId || !['playing', 'paused'].includes(g.phase) || !['text', 'guess', 'list', 'quip', 'bluff', 'order', 'pin'].includes(r.kind) || r.draw) return { saved: false };
    const d = r.kind === 'list' ? { items: (Array.isArray(items) ? items : []).slice(0, 80).map(x => String(x ?? '').slice(0, 300)) } : r.kind === 'order' ? { order } : r.kind === 'pin' ? { lat: Number(lat), lon: Number(lon) } : { text: String(text ?? '').slice(0, 200) };
    r.drafts ||= {};
    const last = r.answers.filter(a => a.playerId === playerId && a.status !== 'voided').pop();
    if (last && last.key !== undefined) {   // somebody who has answered is changing it: the round waits until the new answer is sent (or the old one is back)
      const k = this.answerKey(r, d), was = !!r.editing?.[playerId], is = k !== last.key && k !== last.text && !(['pin', 'order'].includes(r.kind) && !k);
      if (is !== was) { (r.editing ||= {}); if (is) r.editing[playerId] = Date.now(); else delete r.editing[playerId]; this.log?.(`  ${this.player(playerId).name} ${is ? 'is rewriting the answer' : 'has the old answer back'}`); r.graceAt = null; r.graceToken = (r.graceToken || 0) + 1; this.changed(); }
    }
    if (d.items ? !d.items.some(x => x.trim()) : d.text !== undefined ? !d.text.trim() : d.order ? !Array.isArray(d.order) || d.order.length > 12 : !Number.isFinite(d.lat) || !Number.isFinite(d.lon)) { delete r.drafts[playerId]; return { saved: false }; }
    r.drafts[playerId] = { ...d, at: Date.now(), el: this.elapsedMs(r) }; this.store.save(); return { saved: true };
  }
  // Time is up: whoever has not sent an answer gets the one that is on the phone. Lists, orders and pins count as they were last.
  useDrafts(r) {
    const all = r.drafts; r.drafts = null; if (!all || r.scoring.wrongPenalty && r.kind !== 'list') return;
    for (const [id, d] of Object.entries(all)) {
      const mine = r.answers.filter(a => a.playerId === id && a.status !== 'voided');
      if (mine.length && !((['list', 'order', 'pin'].includes(r.kind) || (r.letters && mine.every(a => a.status === 'incorrect'))) && d.at > Math.max(...mine.map(a => a.submittedAt)))) continue;
      try { this.submitAnswer(id, d, d.at, d); } catch { /* not a usable answer */ }
    }
  }

  judgeText(text, r) {
    if (r.typed) return judgeTyped(text, r);
    return r.song ? validateSong(text, { answer: r.answer, accepted: r.accepted, artist: r.artist, strictness: r.strictness, others: this.lib.items.filter(i => i.id !== r.itemId && isSong(i)).map(i => i.answer) })
      : validateAnswer(text, { answer: r.answer, accepted: r.accepted, country: r.country, strictness: r.strictness, anagram: /^an(-[a-z]+)?-\d+$/.test(r.itemId || '') });
  }
  submitAnswer(playerId, { text, optionIndex, items, image, order, lat, lon, up, party }, now = Date.now(), draft = null) {
    if (this.g.phase === 'finale') return this.finaleAnswer(playerId, arguments[1]);
    if (this.g.round?.kind === 'hilo') return this.hiloPick(playerId, !!up);
    if (this.g.round?.kind === 'party') return this.partyAnswer(playerId, party || {});
    const g = this.g, r = g.round, p = this.player(playerId);
    if (!r || !['playing', 'paused'].includes(g.phase)) fail('No round is open.');
    if (g.phase === 'paused') fail('The round is paused.');
    const mine = r.answers.filter(a => a.playerId === playerId && a.status !== 'voided');
    const once = ONCE.has(r.gameId) && r.kind === 'choice', changeable = !once && CHANGEABLE.includes(r.kind); if (once && mine.length) return { status: 'received', late: true };   // text, choice, majority, guess: the latest answer counts until the round closes
    if (!changeable) {
      if (mine.some(a => DONE.includes(a.status))) fail('You already answered.');
      if (mine.length >= r.scoring.maxAttempts) fail('You are locked out of this round.');
    }
    const key = this.answerKey(r, { text, optionIndex, items, order, lat, lon });
    if (changeable && !draft && key && mine.length && mine[mine.length - 1].key === key && !r.draw) { if (r.editing) delete r.editing[playerId]; return { status: 'received' }; }   // the same answer once more: the first time still counts
    const rec = { id: uid(), playerId, text: null, optionIndex: null, submittedAt: now, elapsedMs: 0, status: 'incorrect', method: '', matched: '', note: '', points: 0, ledgerId: null };

    if (r.kind === 'reaction') {
      if (!r.signaled || now < r.signalAt) {
        Object.assign(rec, { status: 'falsestart', method: 'false-start', elapsedMs: now - (r.signalAt || now) });
        r.answers.push(rec);
        if (r.scoring.falseStartPenalty) rec.ledgerId = this.addLedger({ playerId, points: -r.scoring.falseStartPenalty, kind: 'auto', reason: 'False start', answerId: rec.id }).id;
        this.changed(); return { status: 'falsestart' };
      }
      rec.elapsedMs = Math.max(0, now - r.signalAt); rec.status = 'correct'; rec.method = 'reaction';
    } else {
      rec.elapsedMs = draft ? Math.max(1, draft.el) : this.elapsedMs(r, now);
      if (rec.elapsedMs < 0) { if (!this.earlyBird(r, rec.elapsedMs)) fail('Wait for the countdown.'); rec.elapsedMs = 1; }   // George is still reading: writing and sending is fine
      if (r.flashSec && rec.elapsedMs < r.flashSec * 1000) fail('Wait until the picture is gone.'); if (rec.elapsedMs < this.openMs(r)) fail('Wait for the countdown.');
      if (r.kind === 'pin') {
        const la = Number(lat), lo = Number(lon); if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 400) fail('Tap on the map first.');
        rec.pin = { lat: round2(la * 100) / 100, lon: round2((((lo + 180) % 360 + 360) % 360 - 180) * 100) / 100 }; rec.text = ''; rec.status = 'pinned'; rec.method = 'pin';
      } else if (r.kind === 'bluff') {
        rec.text = bluffText(trim(text, 60)); if (rec.text.replace(/[^\p{L}\p{N}]/gu, '').length < 2) fail('Write a title first.');
        if ([r.answer, ...(r.accepted || [])].some(t => tooClose(rec.text, t))) fail('Too close to the real title! Write something else.');
        rec.status = 'bluff'; rec.method = 'bluff';
      } else if (r.kind === 'quip' && r.draw) {
        const img = String(image || ''); const okImg = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || (p.bot && /^data:image\/svg\+xml;base64,/.test(img));
        if (!okImg || img.length > 450000) fail('The drawing could not be read. Try again.');
        rec.image = img; rec.title = trim(text, 40); rec.text = '🎨'; rec.status = 'quip'; rec.method = 'quip';
      } else if (r.kind === 'quip') {
        rec.text = trim(text, r.cards ? 80 : 120); if (rec.text.length < 2) fail('Write an answer first.'); rec.status = 'quip'; rec.method = 'quip';
      } else if (r.kind === 'stopclock') {
        rec.value = rec.elapsedMs / 1000; rec.text = rec.value.toFixed(2); rec.status = 'guess'; rec.method = 'stop';
      } else if (r.kind === 'majority') {
        const i = Number(optionIndex); if (!Number.isInteger(i) || i < 0 || i >= r.options.length) fail('Pick one of the answers.');
        rec.optionIndex = i; rec.text = r.options[i]; rec.status = 'vote'; rec.method = 'vote';
      } else if (r.kind === 'order') {
        const o = Array.isArray(order) ? order.map(Number) : []; if (o.length !== r.options.length || new Set(o).size !== o.length || o.some(i => !Number.isInteger(i) || i < 0 || i >= o.length)) fail('Put all events in order.');
        rec.order = o; rec.text = ''; rec.status = 'ordered'; rec.method = 'order';
      } else if (r.kind === 'list') {
        rec.items = this.checkList(Array.isArray(items) ? items.slice(0, 80) : [text], r);
        if (!rec.items.length) fail('Write at least one answer.');
        rec.text = rec.items.map(i => i.text).join(', '); rec.status = 'listed'; rec.method = 'list';
      } else if (r.kind === 'guess') {
        const v = Number(String(text ?? '').trim().replace(',', '.').replace(/\s/g, ''));
        if (!Number.isFinite(v)) fail('Enter a number.');
        rec.text = String(+v.toFixed(6)); rec.value = v; rec.status = 'guess'; rec.method = 'guess';
      } else if (r.kind === 'choice') {
        const i = Number(optionIndex); if (!Number.isInteger(i) || i < 0 || i >= r.options.length) fail('Pick one of the answers.');
        rec.optionIndex = i; rec.text = r.options[i]; rec.status = i === r.correctIndex ? 'correct' : 'incorrect'; rec.method = 'choice';
      } else {
        rec.text = trim(text, 80); if (!rec.text) fail('Type an answer.');
        const v = this.judgeText(rec.text, r);
        Object.assign(rec, { status: v.status, method: v.method || '', matched: v.matched || '', note: v.note || '' });
      }
    }
    const lim = r.scoring.timeLimitSec * 1000;
    if (lim && rec.elapsedMs >= lim) fail('Too late — time is up.');
    if (changeable) for (const old of mine) this.voidAnswer(old);
    rec.key = key || undefined; if (r.editing) delete r.editing[playerId];
    this.log?.(`  ${p.name} ${draft ? 'had this on the phone' : mine.length ? 'changes the answer' : 'answers'} after ${(rec.elapsedMs / 1000).toFixed(1)} s${rec.text && !r.draw ? `: ${rec.text} (${rec.status})` : ''}`);
    r.answers.push(rec); if (draft) rec.auto = true; else if (r.drafts) delete r.drafts[playerId];
    if (rec.status === 'correct') this.awardAnswer(rec, 'auto', p.name);
    else if (rec.status === 'incorrect' && r.scoring.wrongPenalty) this.addLedger({ playerId, points: -r.scoring.wrongPenalty, kind: 'auto', reason: 'Wrong answer', answerId: rec.id });
    if (draft) return { status: 'received' };   // the round is closing already
    if (!p.bot) this.hurryBots();
    if (r.firstWins && rec.status === 'correct') this.closeRound('First correct answer wins', true);
    else if (r.autoClose && this.everyoneDone()) { if (changeable) this.scheduleGraceClose(r); else this.closeRound('Everyone answered', true); }
    this.changed();
    return { status: 'received' };
  }
  longRead(r) { const o = (r.options || []).map(x => String(x || '')); return r.kind === 'choice' && o.length > 1 && r.scoring.timeLimitSec > 0 && (o.join('').length > 90 || Math.max(...o.map(x => x.length)) > 36); }
  once(r) { return r.kind === 'choice' && ONCE.has(r.gameId); }
  // What somebody sent or is writing right now, in a form that can be compared
  answerKey(r, a) {
    if (r.kind === 'pin') return Number.isFinite(Number(a.lat ?? NaN)) ? `${Number(a.lat).toFixed(2)}|${(((Number(a.lon) + 180) % 360 + 360) % 360 - 180).toFixed(2)}` : '';
    if (r.kind === 'order') return Array.isArray(a.order) ? a.order.join() : '';
    if (r.kind === 'choice' || r.kind === 'majority') return 'o' + a.optionIndex;
    if (r.kind === 'list') return (Array.isArray(a.items) ? a.items : [a.text]).map(x => trim(x, 300)).filter(Boolean).join('\n');
    return trim(a.text, 200);
  }
  // The round ends about a second after the last answer; every change restarts the wait. Whoever is rewriting an answer is waited for (r.editing).
  scheduleGraceClose(r) {
    const sec = this.g.settings.changeGraceSec ?? 1; r.graceAt = Date.now(); r.graceToken = (r.graceToken || 0) + 1; const tok = r.graceToken;
    if (!(sec > 0) && this.elapsedMs(r) >= 0) { this.closeRound('Everyone answered', true); return; }
    setTimeout(() => { try { if (this.g.round === r && this.g.phase === 'playing' && r.graceToken === tok && this.everyoneDone()) this.closeRound('Everyone answered', true); } catch { /* host closed it */ } }, Math.max(sec * 1000 + 30, this.elapsedMs(r) < 0 ? 400 - this.elapsedMs(r) : 0));   // George may finish his sentence
  }
  reverseAnswerPoints(rec) {
    const g = this.g, reversed = new Set(g.ledger.filter(x => x.reverses).map(x => x.reverses));
    for (const e of g.ledger.filter(x => x.answerId === rec.id && !x.reverses && !reversed.has(x.id) && !x.placement))
      this.addLedger({ playerId: e.playerId, points: -e.points, kind: 'correction', gameKey: e.gameKey, bonus: e.bonus, reason: 'Answer changed', answerId: rec.id, reverses: e.id, roundNo: e.roundNo, playerName: e.playerName });
    rec.points = 0; rec.ledgerId = null; rec.fast = 0;
  }
  voidAnswer(rec) { this.reverseAnswerPoints(rec); rec.status = 'voided'; }
  everyoneDone() {
    const ps = this.g.players, here = ps.filter(p => !this.away(p)); return ps.length > 0 && (here.length ? here : ps).every(p => this.playerDone(p) && !this.g.round.editing?.[p.id]);
  }
  playerDone(p) {
    const r = this.g.round, mine = r.answers.filter(a => a.playerId === p.id && a.status !== 'voided');
    return CHANGEABLE.includes(r.kind) ? mine.length > 0 : (mine.some(a => DONE.includes(a.status)) || mine.length >= r.scoring.maxAttempts);
  }
  awardAnswer(rec, kind, playerName) {
    const r = this.g.round;
    const pts = pointsFor(rec.elapsedMs, r.scoring);
    const secs = (rec.elapsedMs / 1000).toFixed(rec.elapsedMs < 10000 ? 2 : 1);
    const reason = kind === 'auto' ? `Correct answer · ${secs}s` : `Host approved answer · ${secs}s`;
    const e = this.addLedger({ playerId: rec.playerId, points: pts, kind, reason, answerId: rec.id, roundNo: r.no, playerName });
    rec.points = pts; rec.ledgerId = e.id;
  }
  fastBonus() { this.extras(); }   // lib/bonus.js
  // Keep the finished round's answers so the host can still review them later.
  snapRound() {
    const g = this.g, r = g.round; if (!r) return;
    const e = g.rounds.find(x => x.no === r.no); if (!e) return;
    e.snap = { no: r.no, kind: r.kind, listScored: r.listScored, answerList: r.answerList, prompt: r.prompt, answer: r.answer, options: r.options, correctIndex: r.correctIndex, pin: r.pin, cards: r.cards, order: r.order, years: r.years, scoring: r.scoring, answers: r.answers, draw: r.draw, firstWins: r.firstWins };
  }
  roundRef(no) {
    const g = this.g;
    if (g.round && (no === undefined || no === null || g.round.no === Number(no))) return g.round;
    return g.rounds.find(x => x.no === Number(no))?.snap || fail('That round is no longer available for review.');
  }
  // Any answer of any round: set the points it should be worth (0 = nothing). Old entries are reversed, never overwritten.
  awardCustom({ roundNo, answerId, points }) {
    const g = this.g, r = this.roundRef(roundNo), rec = r.answers.find(a => a.id === answerId) || fail('Answer not found');
    points = Number(points); if (!Number.isFinite(points) || Math.abs(points) > 1000) fail('Enter a number of points.');
    const no = r.no ?? Number(roundNo);
    this.reverseAnswerPoints(rec);
    if (points) { const e = this.addLedger({ playerId: rec.playerId, points, kind: 'review', reason: `Host awarded for: "${rec.text ?? ''}"`, answerId: rec.id, roundNo: no, playerName: this.player(rec.playerId)?.name }); rec.points = points; rec.ledgerId = e.id; }
    rec.hostDecision = true; rec.hostPoints = points; this.fastBonus(r); if (r === g.round) this.holdRound();
    this.changed(); return { points };
  }
  reviewAnswer({ answerId, correct, roundNo }) {
    if (roundNo !== undefined && this.g.round?.no !== Number(roundNo)) {
      const r = this.roundRef(roundNo), rec = r.answers.find(a => a.id === answerId) || fail('Answer not found');
      if (correct) { const secs = rec.elapsedMs; this.awardCustom({ roundNo, answerId, points: pointsFor(secs, r.scoring) }); rec.status = 'correct'; delete rec.hostPoints; }
      else { this.awardCustom({ roundNo, answerId, points: 0 }); rec.status = 'incorrect'; }
      this.fastBonus(r);
      this.changed(); return;
    }

    const g = this.g, r = g.round, rec = r?.answers.find(a => a.id === answerId) || fail('Answer not found');
    r.held = true; r.autoContinueAt = null;   // a dispute stops the automatic flow
    if (correct && rec.status !== 'correct') {
      rec.status = 'correct'; rec.hostDecision = true;
      this.awardAnswer(rec, 'review', this.player(rec.playerId)?.name);
      if (r.firstWins && g.phase === 'playing') this.closeRound('First correct answer wins', true);
    } else if (!correct && rec.status !== 'incorrect') {
      if (rec.ledgerId && rec.points) this.reverseEntryInternal(rec);
      rec.status = 'incorrect'; rec.hostDecision = true;
    }
    this.fastBonus(); this.changed();
  }
  reverseEntryInternal(rec) {
    const e = this.g.ledger.find(x => x.id === rec.ledgerId);
    if (e && !this.g.ledger.some(x => x.reverses === e.id))
      this.addLedger({ playerId: e.playerId, points: -e.points, kind: 'correction', gameKey: e.gameKey, bonus: e.bonus, placement: e.placement, reason: 'Host rejected answer', reverses: e.id, roundNo: e.roundNo, playerName: e.playerName });
    rec.points = 0;
  }
  // Host lets one player answer again (explicit "reopen" for a single player).
  resetPlayerAnswers(playerId) {
    const g = this.g, r = g.round; if (!r) fail('No round.');
    for (const a of r.answers.filter(a => a.playerId === playerId && a.status !== 'voided')) {
      if (a.ledgerId) this.reverseEntryInternal(a);
      a.status = 'voided';
    }
    this.fastBonus();
    this.changed();
  }

  // ---------- live (real-world) games: host enters the results ----------
  manualScores({ scores }) {
    const g = this.g, r = g.round;
    if (!r || r.kind !== 'manual' || !['playing', 'paused', 'closed', 'revealed'].includes(g.phase)) fail('Start a live-game round first.');
    let n = 0;
    for (const sc of scores || []) {
      const pts = Number(sc.points); if (!Number.isFinite(pts) || pts === 0) continue;
      if (sc.playerId) this.player(sc.playerId); else this.team(sc.teamId);
      this.addLedger({ playerId: sc.playerId || null, teamId: sc.playerId ? null : sc.teamId, points: pts, kind: 'manual', reason: 'Live game result', roundNo: r.no }); n++;
    }
    if (!n) fail('Enter at least one score.');
    this.changed(); return { saved: n };
  }
  awardsFor(roundNo) {
    const out = {};
    for (const e of this.g.ledger) if (e.roundNo === roundNo && !e.placement) { const k = e.playerId ? 'p:' + e.playerId : 't:' + e.teamId; out[k] = round2((out[k] || 0) + e.points); }
    return Object.entries(out).filter(([, v]) => v !== 0).map(([k, points]) => ({ playerId: k[0] === 'p' ? k.slice(2) : null, teamId: k[0] === 't' ? k.slice(2) : null, points }));
  }

  // ---------- bulk import: one question per line ----------
  importItems({ text, category, presetId }) {
    const lib = this.lib, created = [], errors = [];
    const preset = lib.presets.some(p => p.id === presetId) ? presetId : lib.presets[0]?.id;
    const pick = id => (lib.presets.some(p => p.id === id) ? id : preset);
    const withCorrect = (opts, correct) => { const order = shuffle(opts.map((_, k) => k)); return { options: order.map(k => opts[k]), correctIndex: order.indexOf(correct) }; };
    String(text || '').split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim(); if (!line || line.startsWith('#')) return;
      const m = /^(guess|anagram|lie|first|odd|vote|list|stop|funny):/i.exec(line); const kind = m ? m[1].toLowerCase() : 'text';
      const body = m ? line.slice(m[0].length) : line;
      const f = body.split(m && kind === 'list' ? /\t|;|\|/ : /\t|;|\|/).map(x => x.trim()).filter((x, j) => x !== '' || j < 2);
      const base = { category, presetId: preset, country: true };
      try {
        if (kind === 'text' && f.length >= 3) { const w = withCorrect(f.slice(1, 5), 0); created.push(this.saveItem({ ...base, kind: 'choice', country: false, title: f[0].slice(0, 60), prompt: f[0], ...w })); }
        else if (kind === 'text' && f.length === 2) created.push(this.saveItem({ ...base, kind: 'text', title: f[0].slice(0, 60), prompt: f[0], answer: f[1] }));
        else if (kind === 'guess' && f.length >= 2) created.push(this.saveItem({ ...base, kind: 'guess', country: false, title: f[0].slice(0, 60), prompt: f[0], answer: f[1], presetId: pick('preset-guess') }));
        else if (kind === 'stop' && f.length >= 2) created.push(this.saveItem({ ...base, kind: 'stopclock', country: false, title: f[0].slice(0, 60), prompt: f[0], answer: f[1], presetId: pick('preset-guess') }));
        else if (kind === 'anagram' && f[0]) created.push(this.saveItem({ ...base, kind: 'text', country: false, title: 'Anagram: ' + f[0], prompt: 'Unscramble: ' + scramble(f[0]), answer: f[0], accepted: f.slice(1), presetId: pick('preset-anagram') }));
        else if (kind === 'lie' && f.length === 4) created.push(this.saveItem({ ...base, kind: 'choice', country: false, title: 'Lie: ' + f[0], prompt: `Who is lying? One of these is a lie (${f[0]})`, ...withCorrect([f[1], f[2], f[3]], 2), presetId: pick('preset-slow') }));
        else if (kind === 'first' && f.length === 2) created.push(this.saveItem({ ...base, kind: 'choice', country: false, title: `First: ${f[0]} / ${f[1]}`, prompt: 'Which came first?', ...withCorrect([f[0], f[1]], 0), presetId: pick('preset-quick') }));
        else if (kind === 'odd' && f.length >= 3 && f.length <= 6) created.push(this.saveItem({ ...base, kind: 'choice', country: false, title: 'Odd one out: ' + f[f.length - 1], prompt: 'Which word does not belong?', ...withCorrect(f, f.length - 1), presetId: pick('preset-slow') }));
        else if (kind === 'vote' && f.length >= 3 && f.length <= 7) created.push(this.saveItem({ ...base, kind: 'majority', country: false, title: f[0].slice(0, 60), prompt: f[0], options: f.slice(1), presetId: pick('preset-majority') }));
        else if (kind === 'funny' && f[0]) created.push(this.saveItem({ ...base, kind: 'quip', country: false, title: f[0].slice(0, 60), prompt: f[0], presetId: pick('preset-quip') }));
        else if (kind === 'list' && f.length >= 2) created.push(this.saveItem({ ...base, kind: 'list', title: f[0].slice(0, 60), prompt: f[0], answer: f.slice(1).join(', '), presetId: pick('preset-list') }));
        else errors.push(`Line ${i + 1}: could not read this line`);
      } catch (e) { errors.push(`Line ${i + 1}: ${e.message}`); }
    });
    return { created: created.length, errors };
  }

  // rehearsal bots (practice alone: they join and answer by themselves): lib/bots
  newId() { return uid(); }
  stop(m) { fail(m); }
  titleTooClose(t, r) { return [r.answer, ...(r.accepted || [])].some(x => tooClose(bluffText(t), x)); }

  // ---------- playlists ----------
  playPlaylist({ playlistId, index }) {
    const pl = this.lib.playlists.find(p => p.id === playlistId) || fail('Playlist not found');
    const old = this.g.playlist; index = Number.isInteger(index) ? index : old.index + 1;
    const ids = (index > 0 && old.id === pl.id && old.order ? old.order : shuffle(pl.itemIds)).filter(id => this.item(id));   // a new random order every time the game is started
    if (index < 0 || index >= ids.length) fail('End of playlist.');
    this.pushUndo(); this.loadItem(ids[index]); this.g.playlist = { id: pl.id, index, order: ids }; this.changed();
  }
  nextInPlaylist() {
    const { id, index } = this.g.playlist; if (!id) fail('No playlist is running.');
    this.playPlaylist({ playlistId: id, index: index + 1 });
  }

  // ---------- the evening: a programme of games, each introduced on the TV ----------
  startEvening({ gameIds, source, order } = {}) {
    const g = this.g, lib = this.lib; this.noFinale();
    if (['playing', 'paused'].includes(g.phase)) fail('Finish the current round first.');
    if (g.phase === 'ended') fail('The game has ended — start a new game.');
    const queue = [], short = [];
    // Music source: 'folder' (your own song files) or 'spotify'. Spotify has no reverse playing and always starts at the same place, so those games are left out.
    const src = source === 'spotify' ? 'spotify' : 'folder', skip = src === 'spotify' ? ['game-music', 'game-reverse'] : ['game-spotify'];
    if (src === 'spotify') { const sp = lib.playlists.find(p => p.id === 'game-spotify'); if (!sp || !this.availableIds(sp).length) fail('No unplayed Spotify songs yet — import a playlist in the Library (Spotify card).'); }
    if (order) this.setGameOrder({ ids: order });
    const sorted = this.gameOrder(); if (src === 'spotify' && sorted.includes('game-music') && lib.playlists.find(p => p.id === 'game-spotify')?.enabled === false) { sorted.splice(sorted.indexOf('game-spotify'), 1); sorted.splice(sorted.indexOf('game-music'), 0, 'game-spotify'); }   // Spotify plays where the music quiz was
    for (const pl of sorted.map(id => lib.playlists.find(p => p.id === id)).filter(p => (gameIds ? gameIds.includes(p.id) : p.enabled !== false || (src === 'spotify' && p.id === 'game-spotify')) && !skip.includes(p.id))) {
      const taken = new Set(queue.flatMap(q => q.itemIds).map(baseId)), topics = new Set(queue.flatMap(q => q.itemIds).map(id => this.item(id)?.group).filter(Boolean));
      let ids = this.availableIds(pl).filter(id => !taken.has(baseId(id)));   // General knowledge and Write the answer share their questions
      const left = ids.length, played = this.playedCount(pl), want = pl.roundsToPlay > 0 ? pl.roundsToPlay : 0;
      if ((want && left < want && played > 0) || (!left && played > 0)) short.push(`"${this.plText(pl).name}": ${left} unplayed question${left === 1 ? '' : 's'} left${want ? `, ${want} needed` : ''}`);
      if (!ids.length) continue;
      const fresh = ids.filter(id => !topics.has(this.item(id).group)); ids = this.drawRounds(want && fresh.length >= want ? fresh : ids, pl.roundsToPlay);
      const T = this.plText(pl); queue.push({ key: 'g' + queue.length + ':' + pl.id, playlistId: pl.id, hostNote: T.hostNote, name: T.name, icon: pl.icon || '🎮', rules: T.rules, itemIds: ids });
    }
    if (short.length) fail('Not enough unplayed questions — ' + short.join('; ') + '. Add new questions in the Library, lower the number of rounds, or move played questions back (button "↩ played" in the programme).');
    if (!queue.length) fail('Switch on at least one game that has questions.');
    const test = !!lib.quickBackup || g.players.some(p => p.bot);
    if (g.test) this.wipeTest(); else if (test && g.ledger.length) fail('There are already real points tonight. Press "New game" before you start a test run.');
    g.test = test; g.tvTable = false;
    for (const q of queue) Object.assign(q, this.worth(q));
    this.pushUndo(); g.reins = { list: [] }; g.things = {}; g.ranks = {}; g.walks = 0; g.evening = { queue, gi: 0, ii: -1, done: false, source: src }; g.phase = 'intro'; g.round = null; g.said = {}; g.lastSaid = undefined; g.gamble = {}; g.betSeen = {}; if (!this.startOpening() && !this.startGuide()) this.changed();
  }
  // Always a new random order. Two rounds with the same answer (or the same topic) do not come in one evening,
  // and general knowledge mixes easy, medium and hard questions (about 4 : 4 : 2), the hard ones last.
  drawRounds(ids, want) {
    if (want > 2 && this.g.players.length > 2 && ids.some(id => this.item(id)?.who)) {   // Secret majority: more than half are about the players themselves
      const w = shuffle(ids.filter(id => this.item(id)?.who)), o = shuffle(ids.filter(id => !this.item(id)?.who)), k = Math.min(w.length, Math.max(want - o.length, Math.ceil(want * 0.6))); return shuffle([...w.slice(0, k), ...o.slice(0, want - k)]);
    }
    if (want > 0 && ids.length > 1 && ids.every(id => /^hl-/.test(id))) { const odd = shuffle(ids.filter(id => !hilo.SETS.find(s => s.id === id.slice(3))?.land)), land = shuffle(ids.filter(id => hilo.SETS.find(s => s.id === id.slice(3))?.land)); return [...odd.slice(0, 1), ...land, ...odd.slice(1)].slice(0, want); }   // Higher or lower starts with animals, rivers or sweets, then a country topic
    if (want > 0 && ids.length > want && ids.some(id => this.item(id)?.fun)) {   // What is it called?: four of five pictures are strange ones
      const f = shuffle(ids.filter(id => this.item(id)?.fun)), o = shuffle(ids.filter(id => !this.item(id)?.fun)), k = Math.max(want - o.length, Math.min(f.length, Math.ceil(want * 0.8))); return shuffle([...f.slice(0, k), ...o.slice(0, want - k)]);
    }
    const of = id => this.item(id), all = shuffle(ids), n = want > 0 ? Math.min(want, all.length) : all.length, seen = new Set(), first = [], later = [];
    const opts = new Set(), twin = id => /^(li|ff)-/.test(id) && of(id).options.some(o => opts.has(o));   // the same statement or the same thing never comes twice in one game
    for (const id of all) { if (twin(id)) { later.push(id); continue; } if (/^(li|ff)-/.test(id)) of(id).options.forEach(o => opts.add(o)); const k = of(id)?.group; if (k && seen.has(k)) later.push(id); else { if (k) seen.add(k); first.push(id); } }
    const list = [...first, ...later]; if (!(want > 0) || !list.some(id => of(id)?.level)) return list.slice(0, n);
    const lv = id => of(id)?.level || 1, by = { 1: [], 2: [], 3: [] }; for (const id of list) by[lv(id)].push(id);
    const need = { 3: Math.round(n * 0.2), 2: Math.round(n * 0.4) }; need[1] = n - need[2] - need[3];
    const got = [1, 2, 3].flatMap(l => by[l].splice(0, need[l])), rest = shuffle([...by[1], ...by[2], ...by[3]]);
    return [...got, ...rest.slice(0, n - got.length)].map((id, i) => [lv(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
  // Test evenings (quick test, or test players taking part) leave nothing behind: no history, no played questions, no points.
  wipeTest() { const g = this.g; g.ledger = []; g.rounds = []; g.roundNo = 0; g.round = null; g.settled = {}; g.lastSettle = null; g.closeCall = null; g.dismissedCalls = []; g.undo = []; g.startedAt = null; g.tiebreak = null; g.test = false; }
  nextStep({ byHost } = {}) {
    const g = this.g, ev = g.evening; if (!ev) fail('Start the evening first.');
    if (['playing', 'paused'].includes(g.phase)) fail('Close the round first.');
    if (g.phase === 'ended') fail('The game has ended.');
    if (g.phase === 'finale') { if (!g.finale.done) fail('The finale is still running.'); return this.finaleSkip(); }
    if (ev.show) return this.showNext();
    if (g.phase === 'intro') this.filmSeen();
    if (g.practice) this.endPractice(true);
    const first = g.phase === 'intro';
    g.tvTable = false; this.pushUndo(); this.snapRound();   // the last round of a game counts for the awards too
    const q = ev.queue[ev.gi];
    if (g.lab && ev.ii + 1 >= q.itemIds.length) return this.labEnd();
    if (ev.ii + 1 >= q.itemIds.length) this.settleGame(q.key);
    if (ev.ii + 1 < q.itemIds.length) { ev.ii++; this.loadItem(q.itemIds[ev.ii], { gameKey: q.key }); if (this.autoSec() > 0 && this.g.players.length && (first || byHost) && this.goesAlone(this.item(q.itemIds[ev.ii]), first)) { this.startRound({ byHost: true }); return; } }
    else if (ev.gi + 1 < ev.queue.length) { ev.gi++; ev.ii = -1; g.phase = 'intro'; g.round = null; if (this.startTrail(ev.gi)) return; }
    else if (this.canFinale()) { if (this.shows) { g.phase = 'intro'; g.round = null; if (this.startTrail(ev.queue.length, true)) return; } this.openFinale(); return; }   // the last thing of the evening
    else { ev.done = true; this.endGame(); return; }   // after the last game the closing ceremony starts by itself
    this.changed();
  }
  // Behind the password: games that are still being tried out. They are in no list, and nothing of them is kept.
  labGame({ pass, game } = {}) {
    const g = this.g, L = LAB[game]; this.passOnly(pass); if (!L) return { games: Object.entries(LAB).map(([id, x]) => ({ id, icon: x.icon, name: (x.t[this.lang] || x.t.en)[0] })) };
    if (g.phase !== 'lobby' || (g.evening && !g.evening.done)) this.stop('Press "New game" first.'); if (g.ledger.length) this.stop('There are already real points tonight. Press "New game" before you start a test run.');
    const had = new Set(g.players.map(p => p.id)); if (g.players.length < 4) this.addBots(4 - g.players.length); const [name, rules] = L.t[this.lang] || L.t.en, q = { key: 'g0:lab-' + game, playlistId: 'lab-' + game, name, rules, hostNote: rules, icon: L.icon, itemIds: ['lab-' + game] };
    g.lab = { bots: g.players.filter(p => !had.has(p.id)).map(p => p.id) }; g.test = true; g.evening = { queue: [{ ...q, ...this.worth(q) }], gi: 0, ii: -1, done: false }; g.phase = 'intro'; g.round = null; g.gamble = {}; g.reins = { list: [] }; g.said = {}; g.undo = []; this.changed(); return { ok: true };
  }
  labEnd() { const g = this.g, own = g.lab?.bots || []; this.clearBots?.(); g.lab = null; g.evening = null; g.players = g.players.filter(p => !own.includes(p.id)); this.wipeTest(); g.phase = 'lobby'; this.changed(); }
  jumpToGame({ index }) {
    const g = this.g, ev = g.evening; this.noFinale(); if (!ev) fail('Start the evening first.');
    if (['playing', 'paused'].includes(g.phase)) fail('Close the round first.');
    if (!ev.queue[index]) fail('No such game.');
    this.pushUndo(); this.snapRound(); this.settleCurrentGame(); this.endShow();
    ev.gi = index; ev.ii = -1; ev.done = false; g.phase = 'intro'; g.round = null; this.changed();
  }
  saveNotes(text) { this.lib.notes = String(text ?? '').slice(0, 20000); this.store.save(); }
  // Host button: give a running round more time (e.g. +30 s of music).
  extendRound({ sec = 30 } = {}) {
    const g = this.g, r = g.round; if (!r || !['playing', 'paused'].includes(g.phase)) fail('Nothing to extend right now.');
    if (!r.scoring.timeLimitSec) fail('This round has no time limit.');
    r.scoring.timeLimitSec += Math.min(120, Math.max(1, Number(sec) || 30)); r.extendedSec = (r.extendedSec || 0) + (Number(sec) || 30);
    this.changed(); return { limit: r.scoring.timeLimitSec };
  }
  // Practice round: players try their phones before the real game; the round works like any other but no points are ever recorded.
  startPractice() {
    const g = this.g; this.noFinale();
    if (['playing', 'paused'].includes(g.phase)) fail('Close the round first.');
    if (g.phase === 'ended') fail('The game has ended.');
    this.endShow(); if (g.evening && !g.evening.done) {   // a test round of the game that is about to start
      if (g.phase !== 'intro' && !g.practice) fail('Play the test round before the first real round of a game.');
      const id = this.testItem(); if (!id) fail('There is no spare question for a test round.');
      this.endPractice(true); this.loadItem(id); this.g.round.practice = true; g.practice = true; g.lastTest = id; this.changed(); return;
    }
    const ids = ['s-planet', 's-italy', 's-guess', 's-reaction'].filter(id => this.item(id)); if (!ids.length) fail('No practice question found — load the starter pack in the Library.');
    this.endPractice(true); g.practiceNo = ((g.practiceNo || 0) + 1);
    this.loadItem(ids[(g.practiceNo - 1) % ids.length]); g.round.practice = true; g.practice = true; g.round.countdownSec = 3;
    this.changed();
  }
  // A question of this game that is not planned for tonight (played ones are fine). Games you play in the room have no test round.
  testItem() {
    const g = this.g, q = g.evening?.queue[g.evening.gi], pl = q && this.lib.playlists.find(p => p.id === q.playlistId); if (!pl) return null;
    const tonight = new Set(g.evening.queue.flatMap(x => x.itemIds).map(baseId)), ok = pl.itemIds.map(id => this.item(id)).filter(i => i && i.kind !== 'manual' && this.itemAvailable(i) && (!i.needsMedia || i.mediaId));
    const free = ok.filter(i => i.id !== g.lastTest && (!tonight.has(baseId(i.id)) || ['hilo', 'party'].includes(i.kind))), fine = free.length ? free : ok.filter(i => !tonight.has(baseId(i.id))); return shuffle(fine)[0]?.id || null;
  }
  endPractice(quiet) {
    const g = this.g; if (!g.practice && !g.rounds.some(r => r.practice)) return;
    this.stopAutoReveal?.();
    g.rounds = g.rounds.filter(r => !r.practice); g.roundNo = g.rounds.length ? g.rounds[g.rounds.length - 1].no : 0;
    g.round = null; g.practice = false; g.phase = g.evening && !g.evening.done ? 'intro' : g.roundNo ? 'revealed' : 'lobby'; g.undo = [];
    if (!quiet) this.changed();
  }
  // While the pedestals stand there nothing else can start. Before its first question the finale simply goes away.
  noFinale() { const g = this.g; if (g.phase !== 'finale') return; if (g.finale.test || !['offer', 'intro'].includes(g.finale.stage)) fail('Finish the finale first.'); g.finale = null; g.phase = 'revealed'; }
  stopEvening() { const g = this.g; this.noFinale(); if (['playing', 'paused'].includes(g.phase)) fail('Close the round first.'); if (g.lab) return this.labEnd(); this.settleCurrentGame(); this.endShow(); g.evening = null; if (g.phase === 'intro') g.phase = g.roundNo ? 'revealed' : 'lobby'; this.changed(); }

  // ---------- tie-break: banana in the box, coin flip decides who starts ----------
  tiedTop() {
    if (this.finaleMain()?.done) return [];
    const g = this.g, sc = this.scores(), byTeam = g.settings.teamsEnabled && g.teams.length > 0;
    const list = (byTeam ? g.teams.map(t => ({ id: t.id, name: t.name, score: sc.teams[t.id] })) : g.players.map(p => ({ id: p.id, name: p.name, score: sc.players[p.id] })));
    if (list.length < 2) return [];
    const max = Math.max(...list.map(x => x.score)), top = list.filter(x => x.score === max);
    return top.length > 1 ? top : [];
  }
  flipCoin() {
    const top = this.tiedTop(); if (!top.length) fail('Nobody is tied for first place.');
    const starter = top[Math.floor(Math.random() * top.length)];
    this.g.tiebreak = { names: top.map(t => t.name), starter: starter.name, at: Date.now() }; this.changed();
  }
  clearTiebreak() { this.g.tiebreak = null; this.changed(); }

  // ---------- starter pack & trivia ----------
  // Libraries created before the languages existed get the German/Swedish texts once, silently.
  syncSeed() {
    const lib = this.lib; this.builtInPhotos();
    { const old = lib.playlists.find(p => p.id === 'game-trivia-download'), gk = lib.playlists.find(p => p.id === 'game-gk'); if (old && gk) { for (const id of old.itemIds) if (!gk.itemIds.includes(id)) gk.itemIds.push(id); lib.playlists = lib.playlists.filter(p => p !== old); gk.enabled = true; this.changed(); } }
    { const { RETIRED_GAMES, RETIRED_ITEM } = require('./seed'); const n = lib.items.length + lib.playlists.length; lib.items = lib.items.filter(i => !RETIRED_ITEM.test(i.id)); lib.playlists = lib.playlists.filter(p => !RETIRED_GAMES.includes(p.id)); if (n !== lib.items.length + lib.playlists.length) { const ev = this.g.evening; if (ev && !ev.done) ev.queue = ev.queue.filter((q, i) => i <= ev.gi || !RETIRED_GAMES.includes(q.playlistId)); if (lib.gameOrder) lib.gameOrder = lib.gameOrder.filter(id => !RETIRED_GAMES.includes(id)); this.changed(); } }
    if (!lib.sceneV2) {   // v0.9.23: 3-second quiz (pictures also on phones), flyover game removed
      for (const it of lib.items) if ((it.tags || []).includes('scene')) { it.flashSec = 3; it.videoOnPhones = true; it.category = '3-second quiz'; }
      const pl = lib.playlists.find(p => p.id === 'game-flash'), sd = require('./seed').GAMES.find(x => x.id === 'game-flash');
      if (pl && sd) { pl.name = sd.name; pl.icon = sd.icon; pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; }
      lib.sceneV2 = true; this.changed();
    }
    if (!lib.playlists.some(p => p.id === 'game-spotify')) { const sd = require('./seed').GAMES.find(x => x.id === 'game-spotify'); if (sd) { lib.playlists.push({ ...sd, itemIds: [], enabled: false }); this.changed(); } }
    if (!lib.musicV2) {   // v0.9.22: song quizzes run 45 s, start at random places, points spread over the longer time
      const p = lib.presets.find(x => x.id === 'preset-music'); if (p) { p.name = 'Song quiz 45 s'; p.scoring = { ...p.scoring, timeLimitSec: 45, intervalSec: 4 }; }
      for (const it of lib.items) if ((it.tags || []).includes('song') && it.startMode === 'fixed' && it.startSec === 30) { it.startMode = 'random'; it.startSec = 10; }
      lib.musicV2 = true; this.changed();
    }
    if (!lib.contentV5) {   // v0.9.29: 50 drawn pictures replace the generated scenes; 1,000 trivia questions in English and in German are built in
      const old = new Set(lib.items.filter(i => (i.tags || []).includes('scene')).map(i => i.id));
      if (old.size) { lib.items = lib.items.filter(i => !old.has(i.id)); for (const p of lib.playlists) p.itemIds = p.itemIds.filter(id => !old.has(id)); lib.media = lib.media.filter(m => !old.has(String(m.id).replace(/^m-/, ''))); }
      this.loadStarterPack();
      const pl = lib.playlists.find(p => p.id === 'game-flash'), sd = require('./seed').GAMES.find(x => x.id === 'game-flash');
      if (pl) Object.assign(pl, { name: sd.name, icon: sd.icon, rules: sd.rules, hostNote: sd.hostNote, i18n: sd.i18n, enabled: true });
      lib.contentV5 = true; this.changed();
    }
    if (!lib.contentV9) {   // v0.9.35: fewer hard countries, outlines only on the TV, first letter stays, write your own words in Fill in the blank
      const { ITEMS, GAMES } = require('./seed'); this.loadStarterPack(); const by = new Map(ITEMS.map(i => [i.id, i]));
      for (const it of lib.items) { const n = by.get(it.id); if (!n) continue; if (/^co-/.test(it.id)) it.videoOnPhones = false; if (/^(an|hl)-/.test(it.id)) { it.prompt = n.prompt; it.title = n.title; if (n.i18n) it.i18n = JSON.parse(JSON.stringify(n.i18n)); } }
      for (const id of ['game-outline', 'game-cards', 'game-hilo', 'game-anagram', 'game-countries']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (pl && sd) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; pl.icon = sd.icon; if (sd.i18n) pl.i18n = sd.i18n; } }
      const ev = this.g.evening, have = new Set(lib.items.map(i => i.id)); if (ev && !ev.done) ev.queue.forEach((q, i) => { if (i >= ev.gi) q.itemIds = q.itemIds.filter((id, k) => have.has(id) || (i === ev.gi && k <= ev.ii)); }); if (ev && !ev.done) ev.queue = ev.queue.filter((q, i) => i <= ev.gi || q.itemIds.length);
      { const p = lib.presets.find(x => x.id === 'preset-cards'); if (p) p.name = 'Fill in the blank (write in 60 s, then vote)'; }
      delete this.g.hands; delete this.g.cardPile; delete this.g.handSwaps; lib.contentV9 = true; this.changed();
    }
    if (!lib.contentV11) {   // v0.9.45: new points for Timeline and the map, clearer rules
      const { GAMES } = require('./seed');
      for (const id of ['game-timeline', 'game-map', 'game-outline', 'game-hilo']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (pl && sd) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; } }
      lib.contentV11 = true; this.changed();
    }
    if (!lib.contentV12) { this.loadStarterPack(); lib.contentV12 = true; this.changed(); }   // v0.9.48: Musical chairs, Red light green light, Bad tooth
    if (!lib.contentV15) { this.loadStarterPack(); lib.contentV15 = true; this.changed(); }   // v0.9.54: more questions in English
    if (!lib.contentV16) {   // v0.9.55: questions only for people from the USA or the UK go into a box of their own
      const { US_UK } = require('./us-uk'), have = new Set(lib.items.map(i => i.id)); lib.usuk ||= {}; for (const id of US_UK) if (have.has(id)) { lib.usuk[id] = 1; this.dropPlanned(id); }
      lib.contentV16 = true; this.changed();
    }
    if (!lib.contentV17) {   // v1.0.0: only the trivia games are on at first, everybody switches on what they like (your own games stay as they are)
      const { GAMES } = require('./seed'), fresh = !lib.gameOrder; for (const { id } of GAMES) if (!TRIVIA.includes(id)) { const pl = lib.playlists.find(p => p.id === id); if (pl && pl.enabled !== false) this.configureGame({ id, enabled: false }); }
      if (fresh && lib.gameOrder) lib.gameOrder = [...TRIVIA, ...lib.gameOrder.filter(id => !TRIVIA.includes(id))].filter(id => lib.playlists.some(p => p.id === id && p.enabled !== false));   // easy start: general knowledge first
      lib.contentV17 = true; this.changed();
    }
    if (!lib.contentV18) {   // v1.0.1: "Buchstabensalat" is the German name only: Word scramble, Omkastade bokstäver
      const pl = lib.playlists.find(p => p.id === 'game-anagram'), sd = require('./seed').GAMES.find(x => x.id === 'game-anagram');
      if (pl && pl.name === 'Buchstabensalat') { pl.name = sd.name; pl.hostNote = sd.hostNote; pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); }
      for (const i of lib.items) if (i.category === 'Buchstabensalat') i.category = 'Word scramble';
      const ev = this.g.evening; if (pl && ev && !ev.done) for (const q of ev.queue) if (q.playlistId === pl.id) { const T = this.plText(pl); q.name = T.name; q.hostNote = T.hostNote; }
      lib.contentV18 = true; this.changed();
    }
    if (!lib.contentV19) {   // v1.0.4: most English trivia questions also in German and Swedish
      const { ITEMS } = require('./seed'), by = new Map(ITEMS.filter(i => /^t[qx]-/.test(i.id) && i.langs.length > 1).map(i => [i.id, i])); this.loadStarterPack();
      for (const i of lib.items) { const n = by.get(i.id); if (n && n.options.every((o, k) => o === i.options?.[k])) { i.langs = [...n.langs]; i.i18n = JSON.parse(JSON.stringify(n.i18n)); } else if (n) { i.langs = ['en']; delete i.i18n; } }   // a question the host has changed stays English
      lib.contentV19 = true; this.changed();
    }
    if (!lib.contentV20) {   // Write the answer: General knowledge without the four answers, right after it in the programme
      this.loadStarterPack(); const o = lib.gameOrder, k = o ? o.indexOf('game-gk') : -1; if (o && !o.includes('game-write')) o.splice(k < 0 ? o.length : k + 1, 0, 'game-write');
      lib.contentV20 = true; this.changed();
    }
    if (!lib.contentV21) {   // Crap, I knew that: right after Write the answer in the programme
      this.loadStarterPack(); const o = lib.gameOrder, k = o ? o.indexOf('game-write') : -1; if (o && !o.includes('game-knew')) o.splice(k < 0 ? o.length : k + 1, 0, 'game-knew');
      lib.contentV21 = true; this.changed();
    }
    if (!lib.contentV22) {   // after a real evening: Blink quiz shows the picture for 5 seconds, Stop the clock and Bad tooth are only played when somebody asks for them
      for (const i of lib.items) if (/^pz-/.test(i.id) && i.flashSec === 3) i.flashSec = 5; this.g.settings.flashSec = 5;
      for (const id of ['game-stop', 'game-croc']) { const pl = lib.playlists.find(p => p.id === id); if (pl && pl.enabled !== false) this.configureGame({ id, enabled: false }); }
      const sd = require('./seed').GAMES.find(x => x.id === 'game-flash'), fl = lib.playlists.find(p => p.id === 'game-flash'); if (sd && fl) { fl.hostNote = sd.hostNote; if (sd.i18n) fl.i18n = sd.i18n; }
      lib.contentV22 = true; this.changed();
    }
    if (!lib.contentV23) {   // Blurry reveal is now called Picture reveal: not every picture starts blurred
      const pl = lib.playlists.find(p => p.id === 'game-blur'), sd = require('./seed').GAMES.find(x => x.id === 'game-blur'), pr = lib.presets.find(p => p.id === 'preset-blur'); if (pr?.name.startsWith('Blurry reveal')) pr.name = pr.name.replace('Blurry', 'Picture');
      if (pl?.name === 'Blurry reveal' && sd) {
        pl.name = sd.name; pl.hostNote = sd.hostNote; pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); const ev = this.g.evening;
        if (ev && !ev.done) for (const q of ev.queue) if (q.playlistId === pl.id) { const T = this.plText(pl); q.name = T.name; q.hostNote = T.hostNote; }
      }
      lib.contentV23 = true; this.changed();
    }
    if (!lib.contentV24) {   // v1.4: 100 points instead of 10 (falling to 10), the points of every round count, and an evening starts with General knowledge only
      const seeds = require('./seed').PRESETS; for (const p of lib.presets) { const n = seeds.find(x => x.id === p.id), c = p.scoring; if (n) { p.name = n.name; p.scoring = { ...n.scoring }; } else if (c && c.maxPoints <= 20) for (const k of ['maxPoints', 'deduction', 'minPoints', 'wrongPenalty', 'falseStartPenalty']) c[k] = round2((Number(c[k]) || 0) * 10); }
      for (const sd of require('./seed').GAMES) { const pl = lib.playlists.find(p => p.id === sd.id); if (pl && /(countries|timeline|art|cards|quip|draw|majority|hilo|blur|stop|map|gk|write|emoji|music|spotify|reverse|doodle|sound|outline)$/.test(sd.id)) {
        const own = pl.rules && this.ownRules(pl) && !/^(Put five events|First you see one country)/.test(pl.rules), old = own && pl.i18n;   // rules somebody wrote himself stay
        if (!own) pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); if (old) for (const l in pl.i18n) if (old[l]?.rules) pl.i18n[l].rules = old[l].rules;
      } }
      if (this.g.settings.theme === 'tux') delete this.g.settings.theme;   // the standard look is now the expedition
      this.g.settings.placementMode = false; if (!this.g.evening || this.g.evening.done) this.onlyTrivia(); lib.contentV24 = true; this.changed();
    }
    if (!lib.contentV25) {   // v1.5: every game is worth about the same; the long quizzes have 10 rounds (if nobody had chosen another number)
      for (const [id, was] of [['game-gk', 12], ['game-music', 15], ['game-spotify', 15]]) { const pl = lib.playlists.find(p => p.id === id); if (pl?.roundsToPlay === was) pl.roundsToPlay = 10; }
      for (const id of ['game-timeline', 'game-countries', 'game-art', 'game-hilo', 'game-quip', 'game-cards', 'game-draw']) { const pl = lib.playlists.find(p => p.id === id), sd = require('./seed').GAMES.find(x => x.id === id); if (pl && sd && (!this.ownRules(pl) || /20 points for every|100 points for all|One point per/.test(pl.rules || ''))) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); } }
      lib.contentV25 = true; this.changed();
    }
    if (!lib.contentV26) {   // v1.6: From memory; new lies; the unknown answers of older questions
      this.loadStarterPack(); const o = lib.gameOrder, k = o ? o.indexOf('game-draw') : -1; if (o && !o.includes('game-memory')) o.splice(k < 0 ? o.length : k + 1, 0, 'game-memory');
      for (const id of ['game-lying', 'game-first', 'game-hilo']) { const pl = lib.playlists.find(p => p.id === id), sd = require('./seed').GAMES.find(x => x.id === id); if (pl && sd && !this.ownRules(pl)) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); } }
      { const ev = this.g.evening, have = new Set(lib.items.map(i => i.id)); if (ev && !ev.done) { ev.queue.forEach((q, i) => { if (i >= ev.gi) q.itemIds = q.itemIds.filter((id, k) => have.has(id) || (i === ev.gi && k <= ev.ii)); }); ev.queue = ev.queue.filter((q, i) => i <= ev.gi || q.itemIds.length); } }
      if (this.g.settings.autoContinueSec === 0) delete this.g.settings.autoContinueSec;   // the evening runs by itself now; 0 in the Game tab switches it off again
      lib.contentV26 = true; this.changed();
    }
    if (!lib.contentV27) {   // after the critics: new and better content, changed rules
      const { ITEMS, GAMES } = require('./seed'); this.loadStarterPack(); const by = new Map(ITEMS.map(i => [i.id, i]));
      for (const it of lib.items) { const n = by.get(it.id); if (n && /^(v|q|fb|pz|e|art|o)-\d+$/.test(it.id)) { if (/^o-/.test(it.id)) it.explanation = n.explanation; it.prompt = n.prompt; it.title = n.title; if (n.fun) it.fun = 1; if (n.i18n) it.i18n = JSON.parse(JSON.stringify(n.i18n)); } if (n && /^an-/.test(it.id)) it.accepted = [...new Set([...(it.accepted || []), ...(n.accepted || [])])]; }
      for (const pl of lib.playlists) { const sd = GAMES.find(x => x.id === pl.id); if (sd && !this.ownRules(pl)) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); } }
      for (const it of lib.items) { const n = by.get(it.id); if (n && /^e-\d+$/.test(it.id)) it.presetId = n.presetId; }
      this.builtInPhotos({ closer: true }); lib.contentV27 = true; this.changed();
    }
    if (!lib.contentV28) {   // after New Year's Eve: places without their country, 12 emojis, the first tap counts where a picture gets clearer
      const { ITEMS, GAMES } = require('./seed'), by = new Map(ITEMS.map(i => [i.id, i]));
      for (const it of lib.items) { const n = by.get(it.id); if (!n || !/^(pn|e)-\d+$/.test(it.id)) continue; if (/^pn-/.test(it.id)) { it.title = n.title; it.place = n.place; } it.prompt = n.prompt; if (n.i18n) it.i18n = JSON.parse(JSON.stringify(n.i18n)); }
      for (const id of ['game-blur', 'game-doodle']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (pl && sd && !this.ownRules(pl)) { pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = JSON.parse(JSON.stringify(sd.i18n)); } }
      if (this.g.settings.autoRevealSec === 3) delete this.g.settings.autoRevealSec; if (this.g.settings.autoContinueSec === 5) delete this.g.settings.autoContinueSec;   // the old standard: everything that goes on by itself is a little faster now
      lib.contentV28 = true; this.changed();
    }
    if (!lib.contentV14) {   // v0.9.53: the texts to read aloud say what really happens (answers can be changed, three favourites)
      const { GAMES } = require('./seed'); for (const id of ['game-gk', 'game-music', 'game-spotify', 'game-quip', 'game-draw']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (!pl || !sd) continue; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; }
      lib.contentV14 = true; this.changed();
    }
    if (!lib.contentV13) {   // v0.9.50: Higher or lower compares the whole world, 15 questions, nobody is out; rounds end a second after the last answer
      this.loadStarterPack(); const { GAMES } = require('./seed'), have = new Set(lib.items.map(i => i.id));
      for (const id of ['game-hilo', 'game-outline']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (!pl || !sd) continue; pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; if (id === 'game-hilo' && pl.roundsToPlay > 2) pl.roundsToPlay = 2; }
      if ((this.g.settings.changeGraceSec ?? 4) === 4) this.g.settings.changeGraceSec = 1;
      const ev = this.g.evening; if (ev && !ev.done) ev.queue.forEach((q, i) => { if (i > ev.gi) q.itemIds = q.itemIds.filter(id => have.has(id)); }); if (ev && !ev.done) ev.queue = ev.queue.filter((q, i) => i <= ev.gi || q.itemIds.length);
      lib.contentV13 = true; this.changed();
    }
    if (!lib.contentV10) {   // v0.9.43: at least 250 rounds per game, 1,000 questions per language with levels, all countries, one recording per round, and the sentences for adults are on
      this.loadStarterPack(); const { ITEMS, GAMES } = require('./seed'), by = new Map(ITEMS.map(i => [i.id, i]));
      lib.items = lib.items.map(it => { const n = by.get(it.id); return n && /^(sn|w|hl|pn|tq|gq|dd)-/.test(it.id) ? { ...it, ...JSON.parse(JSON.stringify(n)) } : it; });
      for (const id of ['game-outline']) { const pl = lib.playlists.find(p => p.id === id), sd = GAMES.find(x => x.id === id); if (pl && sd) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; } }
      this.g.settings.adultCards = true; const ev = this.g.evening, have = new Set(lib.items.map(i => i.id)); if (ev && !ev.done) ev.queue.forEach((q, i) => { if (i > ev.gi) q.itemIds = q.itemIds.filter(id => have.has(id)); });
      lib.contentV10 = true; this.changed();
    }
    if (!lib.contentV8) { this.loadStarterPack(); lib.contentV8 = true; this.changed(); }   // v0.9.32: What is it called?
    if (!lib.contentV7) { this.loadStarterPack(); lib.contentV7 = true; this.changed(); }   // v0.9.31: Pin it on the map, Guess the country, Higher or lower, Fill in the blank
    if (!lib.contentV6) { this.loadStarterPack(); lib.contentV6 = true; this.changed(); }   // v0.9.30: Guess the sound, Guess the doodle, Timeline
    if ((lib.i18nVersion || 0) >= 4) return;
    this.loadStarterPack();
    // v0.9.13 content refresh: starter questions that were reworked (16-emoji films, misheard phrases to read, extra anagram words, easier-to-leak questions)
    const { ITEMS } = require('./seed');
    for (const it of ITEMS) { const ex = lib.items.find(x => x.id === it.id); if (ex) for (const k of ['prompt', 'answer', 'accepted', 'options', 'correctIndex', 'readAloud', 'explanation', 'presetId', 'title', 'i18n', 'langs']) if (it[k] !== undefined) ex[k] = JSON.parse(JSON.stringify(it[k])); }
    for (const pl of lib.playlists) { const sd = require('./seed').GAMES.find(x => x.id === pl.id); if (sd) { pl.rules = sd.rules; pl.hostNote = sd.hostNote; if (sd.i18n) pl.i18n = sd.i18n; } }
    lib.i18nVersion = 4; this.changed();
  }
  loadStarterPack() {
    const { PRESETS, ITEMS, GAMES, RETIRED, RETIRED_GAMES, RETIRED_ITEM } = require('./seed'); const lib = this.lib; let added = 0;
    lib.items = lib.items.filter(i => !RETIRED_ITEM.test(i.id)); lib.playlists = lib.playlists.filter(p => !RETIRED_GAMES.includes(p.id));
    const gone = new Set(RETIRED); lib.items = lib.items.filter(i => !gone.has(i.id)); for (const p of lib.playlists) p.itemIds = p.itemIds.filter(id => !gone.has(id) && !RETIRED_ITEM.test(id));
    for (const p of PRESETS) if (!lib.presets.some(x => x.id === p.id)) { lib.presets.push(p); added++; }
    const has = new Map(lib.items.map(i => [i.id, i]));
    for (const it of ITEMS) { const ex = has.get(it.id); if (!ex) { lib.items.push({ ...it }); added++; } else { for (const k of ['lowerIsBetter', 'needsMedia', 'timed']) if (ex[k] === undefined) ex[k] = it[k]; if (it.i18n) ex.i18n = it.i18n; if (it.langs) ex.langs = it.langs; } }
    for (const gm of GAMES) { const ex = lib.playlists.find(x => x.id === gm.id); if (!ex) { lib.playlists.push({ ...gm, itemIds: [...gm.itemIds] }); added++; } else { const inEx = new Set(ex.itemIds), miss = gm.itemIds.filter(id => !inEx.has(id)); if (miss.length) { ex.itemIds.push(...miss); added += miss.length; } for (const k of ['hostNote', 'rules', 'icon']) if (!ex[k]) ex[k] = gm[k]; if (gm.i18n) ex.i18n = gm.i18n; if (ex.roundsToPlay === 0 && gm.roundsToPlay) { ex.roundsToPlay = gm.roundsToPlay; ex.shuffle = gm.shuffle; } } }
    this.builtInPhotos(); this.changed(); return { added };
  }
  importTrivia(list) {
    const lib = this.lib; const game = lib.playlists.find(p => p.id === 'game-gk') || fail('General knowledge game missing');   // one single general-knowledge / trivia game
    const have = new Set(lib.items.filter(i => i.kind === 'choice').map(i => i.prompt)), { isUsUk } = require('./us-uk'); let n = 0, boxed = 0;
    for (const q of list) {
      if (have.has(q.question)) continue; have.add(q.question);
      const opts = [q.correct, ...q.wrong.slice(0, 3)], order = shuffle(opts.map((_, k) => k));
      try { const id = this.saveItem({ langs: ['en'], kind: 'choice', title: q.question.slice(0, 60), prompt: q.question, category: q.category || 'Trivia', options: order.map(k => opts[k]), correctIndex: order.indexOf(0), presetId: 'preset-quick', country: false, tags: ['opentdb'] }); game.itemIds.push(id); n++; if (isUsUk(q.question)) { (lib.usuk ||= {})[id] = Date.now(); boxed++; } } catch { /* skip */ }
    }
    this.changed(); return { added: n, usuk: boxed };
  }

  // The photos of "Picture reveal" (lib/photos.json): one multiple-choice item per photo; the wrong answers come from the whole list of the same category.
  // Up to v1.0.5 they were downloaded: those questions stay as they are, with their "played" marks, and get the built-in photo with the name of the photographer.
  builtInPhotos({ closer } = {}) {
    const { PHOTOS, CATEGORIES, creditOf, idOf, namesIn, alike } = require('./pictures'), lib = this.lib, others = (cat, en) => { const near = alike(en), L = shuffle(namesIn(cat).filter(x => x.en !== en)); return [...L.filter(x => near.includes(x.en)), ...L.filter(x => !near.includes(x.en))].slice(0, 3); }, game = lib.playlists.find(p => p.id === 'game-blur'); if (!game) return 0;
    const done = new Set(lib.picturesDone || []), items = new Map(lib.items.map(i => [i.id, i])), byName = new Map(lib.items.filter(i => i.id.startsWith('pic-') && i.tags?.includes('wikipedia')).map(i => [i.title, i])), media = new Map(lib.media.map(m => [m.id, m])), goneMedia = new Set(); let n = 0;
    const gone = new Set(['pic-burj-al-arab', 'pic-harpa-concert-hall-', 'pic-the-little-mermaid-statue-', 'pic-harpa-concert-hall', 'pic-the-little-mermaid-statue'].filter(id => items.get(id)?.tags?.includes('wikipedia')));   // the building or the statue itself is protected
    for (const id of gone) goneMedia.add(items.get(id).mediaId);
    for (const p of PHOTOS) {
      const id = idOf(p.key), names = CATEGORIES[p.cat].list.find(e => e[0] === p.key), nm = { en: names[1], de: names[2], sv: names[3] }, it = items.get(id) || byName.get(nm.en);   // Wikipedia may have stored it under another name (Wolf, Gray wolf)
      if (it) {
        if (closer && it.photo === p.file && it.tags?.includes('wikipedia') && it.options?.length === 4) { const all = shuffle([nm, ...others(p.cat, nm.en)]); it.options = all.map(x => x.en); it.correctIndex = all.indexOf(nm); for (const l of ['de', 'sv']) if (it.i18n?.[l]) it.i18n[l].options = all.map(x => x[l]); n++; }   // once: answers that are easy to mix up
        if (it.photo === p.file || !it.tags?.includes('wikipedia')) continue;
        const m = media.get(it.mediaId); if (m && m.name !== nm.en) continue;   // the host has put in an own picture
        if (m) goneMedia.add(m.id); it.mediaId = null; it.photo = p.file; if (!it.explanation || /^(Picture: Wikipedia|📷)/.test(it.explanation)) it.explanation = creditOf(p); n++; done.add(p.key); continue;
      }
      if (done.has(p.key)) continue;   // deleted by the host
      const all = shuffle([nm, ...others(p.cat, nm.en)]), tr = lang => all.map(x => x[lang]), place = p.cat === 'places';
      this.saveItem({ id, kind: 'choice', title: nm.en, category: 'Pictures · ' + p.cat, prompt: place ? 'Which place is this?' : 'What is this?', options: tr('en'), correctIndex: all.indexOf(nm), photo: p.file, videoOnPhones: true, presetId: 'preset-pictures', revealStyle: place ? 'zoom' : 'mix', countdownSec: 3, explanation: creditOf(p), tags: ['wikipedia'] });
      lib.items[lib.items.length - 1].i18n = { de: { title: nm.de, prompt: place ? 'Welcher Ort ist das?' : 'Was ist das?', options: tr('de') }, sv: { title: nm.sv, prompt: place ? 'Vilken plats är det här?' : 'Vad är det här?', options: tr('sv') } };
      if (!game.itemIds.includes(id)) game.itemIds.push(id); done.add(p.key); n++;
    }
    if (gone.size) { lib.items = lib.items.filter(i => !gone.has(i.id)); game.itemIds = game.itemIds.filter(id => !gone.has(id)); n++; }
    if (goneMedia.size) lib.media = lib.media.filter(m => !goneMedia.has(m.id));
    if (n) { lib.picturesDone = [...done]; this.changed(); } return n;
  }

  // ---------- game lifecycle ----------
  summary() {
    const g = this.g, sc = this.scores(), fin = this.finaleRows(), at = Object.fromEntries((fin || []).map(r => [r.id, r.rank])), cmp = (a, b) => (fin ? (at[a.id] || 99) - (at[b.id] || 99) : 0) || b.score - a.score;
    return {
      finale: fin ? at : undefined, crown: g.crown ? { name: g.crown.name, team: g.crown.team, ranks: g.crown.ranks } : undefined, id: g.id, name: g.name, startedAt: g.startedAt, endedAt: g.endedAt || Date.now(), rounds: g.rounds.filter(r => !r.practice),
      favs: g.favs ? { ...g.favs } : undefined, place: g.settings.placementMode !== false, placed: [...new Set(g.rounds.filter(r => r.gameKey && placeGame(g, r.gameKey)).map(r => r.gameKey))], sum: g.settings.teamScoring === 'sum',
      players: g.players.map(p => ({ id: p.id, name: p.name, photo: p.photo || undefined, emoji: p.emoji || undefined, color: p.color, bot: p.bot || undefined, team: g.teams.find(t => t.id === p.teamId)?.name || null, score: sc.players[p.id] })).sort(cmp),
      teams: g.teams.map(t => ({ id: t.id, name: t.name, score: sc.teams[t.id] })).sort(cmp),
      ledger: g.ledger
    };
  }
  archive(done = false) { const g = this.g; if (g.archived || g.test) return; g.archived = true; if (g.ledger.length || g.rounds.length) this.store.state.history.unshift({ ...this.summary(), done }); }
  refreshHistory() { const h = this.store.state.history, i = h.findIndex(x => x.id === this.g.id); if (i >= 0) h[i] = { ...h[i], ...this.summary() }; }
  // ---------- the best game of the evening (every phone has one vote) and the all-time table ----------
  playedGames(g = this.g) {
    const out = []; for (const r of g.rounds) { if (!r.gameKey || r.practice || out.some(x => x.key === r.gameKey)) continue; const id = r.gameKey.replace(/^g\d+:/, ''), pl = this.lib.playlists.find(p => p.id === id); out.push({ key: r.gameKey, id, name: pl ? this.plText(pl).name : r.game || 'Game', icon: pl?.icon || '🎮' }); }
    return out;
  }
  voteGame(playerId, { key } = {}) {
    const g = this.g; this.player(playerId); if (g.phase !== 'ended') fail('You can vote when the evening is over.');
    if (!this.playedGames().some(x => x.key === key)) fail('Game not found'); (g.favs ||= {})[playerId] = key; this.changed();
  }
  favResult(g = this.g) { const n = {}; for (const k of Object.values(g.favs || {})) n[k] = (n[k] || 0) + 1; return this.playedGames(g).map(x => ({ ...x, votes: n[x.key] || 0 })).sort((a, b) => b.votes - a.votes); }
  hearts() { const n = {}; for (const h of this.store.state.history) for (const k of Object.values(h.favs || {})) { const id = k.replace(/^g\d+:/, ''); n[id] = (n[id] || 0) + 1; } return n; }
  // Finished evenings count, everybody is recognised by name. In team mode the whole winning team wins.
  allTime() {
    const by = new Map(); let evenings = 0;
    for (const h of this.store.state.history) {
      if (!countsForTable(h)) continue; const teams = h.teams.length && h.teams.some(t => h.players.some(p => p.team === t.name)), list = teams ? h.teams : h.players, place = v => 1 + list.filter(x => x.score > v).length; let any = false;
      for (const p of h.players) {
        if (p.bot || /^Bot [A-Z]/.test(p.name)) continue; const t = teams ? h.teams.find(x => x.name === p.team) : p; any = true;
        const k = p.name.trim().toLowerCase(), e = by.get(k) || { id: 'n:' + k, name: p.name, photo: p.photo || null, emoji: p.emoji || '', color: p.color, evenings: 0, wins: 0, podiums: 0, points: 0 }; by.set(k, e);   // newest evening first: its name and photo are kept
        const r = h.crown?.ranks[p.id] ? Math.min(2, h.crown.ranks[p.id]) : h.finale ? h.finale[p.id] || (t && h.finale[t.id]) || 99 : t ? place(t.score) : 99; e.evenings++; if (r === 1) e.wins++; if (r <= 3) e.podiums++; e.points = round2(e.points + (t ? t.score : 0));
      }
      if (any) evenings++;
    }
    const cmp = (a, b) => b.wins - a.wins || b.podiums - a.podiums || b.points - a.points, rows = [...by.values()].sort(cmp);
    rows.forEach((r, i) => { r.rank = i && cmp(rows[i - 1], r) === 0 ? rows[i - 1].rank : i + 1; });
    return { evenings, rows };
  }
  showTable({ on } = {}) { this.g.tvTable = !!on; this.changed(); }
  // Removing things by hand: a round or a whole game of tonight, an old evening, or one game of an old evening.
  removeRound({ no }) {
    const g = this.g, r = g.rounds.find(x => x.no === Number(no)) || fail('Round not found'); if (g.round?.no === r.no && ['playing', 'paused', 'closed'].includes(g.phase)) fail('Finish this round first.');
    const key = r.gameKey; g.rounds = g.rounds.filter(x => x !== r); g.ledger = g.ledger.filter(e => e.roundNo !== r.no || e.placement || e.bonus);
    if (g.round?.no === r.no) for (const a of g.round.answers) { a.points = 0; a.ledgerId = null; }
    if (key) this.recount(key); this.afterRemoval();
  }
  recount(key) { const g = this.g, was = g.settled[key]; g.ledger = g.ledger.filter(e => !(e.placement && e.gameKey === key)); delete g.settled[key]; this._resettle = null; if (g.lastSettle?.key === key) g.lastSettle = null; if (was) this.settleGame(key); }
  afterRemoval() { const g = this.g; g.undo = []; if (g.phase === 'ended') { g.awards = computeAwards(g); g.awardStep = Math.min(g.awardStep || 0, g.awards.length); } this.changed(); }
  historyDelete({ id }) { const s = this.store.state; if (!s.history.some(h => h.id === id)) fail('Evening not found'); s.history = s.history.filter(h => h.id !== id); this.changed(); }
  historyCount({ id, on }) { const h = this.store.state.history.find(x => x.id === id) || fail('Evening not found'); h.count = !!on; this.changed(); }
  historyRemoveGame({ id, key }) {
    const s = this.store.state, h = s.history.find(x => x.id === id) || fail('Evening not found');
    const cut = x => { const nos = new Set(x.rounds.filter(r => r.gameKey === key).map(r => r.no)); if (!nos.size) fail('Game not found'); x.rounds = x.rounds.filter(r => r.gameKey !== key); x.ledger = x.ledger.filter(e => !(e.gameKey === key || (nos.has(e.roundNo) && !e.bonus))); for (const p of Object.keys(x.favs || {})) if (x.favs[p] === key) delete x.favs[p]; };
    if (id === this.g.id) { cut(this.g); delete this.g.settled[key]; if (this.g.lastSettle?.key === key) this.g.lastSettle = null; this.refreshHistory(); return this.afterRemoval(); }
    const before = historyScores(h); cut(h); const after = historyScores(h);   // only the difference is taken off, so older evenings keep their exact totals
    for (const p of h.players) p.score = round2(p.score - (before.players[p.id] || 0) + (after.players[p.id] || 0));
    for (const t of h.teams) t.score = round2(t.score - (before.teams[t.id] || 0) + (after.teams[t.id] || 0));
    h.players.sort((a, b) => b.score - a.score); h.teams.sort((a, b) => b.score - a.score); this.changed();
  }
  endGame() {
    const g = this.g; if (g.phase === 'ended') return; if (g.lab) { if (['playing', 'paused'].includes(g.phase)) this.closeRound(); return this.labEnd(); }
    if (g.finale?.test) return this.finaleTestEnd(); if (g.finale?.duel) return this.duelEnd(); if (g.phase === 'finale') { clearInterval(this._fbots); if (!g.finale?.done) g.finale = null; }
    if (['playing', 'paused'].includes(g.phase)) this.closeRound();
    this.settleCurrentGame();
    if (g.round && !g.round.revealedAt && g.round.kind === 'quip') this.scoreQuip(); if (g.round?.bluff && !g.round.revealedAt) this.scoreBluff();
    this.snapRound(); g.endedAt = Date.now(); g.phase = 'ended'; g.finalReveal = 0; g.awardStep = 0; g.awards = computeAwards(g); this.winnerKnown(); this.archive(true); this.botsVoteGame(); if (this.auto && this.shows && this.autoSec() > 0 && g.players.length > 1) this.autoReveal(); this.changed();   // awards, winner and table by themselves
  }
  finalCount() { const g = this.g; const fm = this.finaleMain(); if (fm?.done) return fm.ents.length; return g.settings.teamsEnabled && g.teams.length > 0 ? g.teams.length : g.players.length; }
  // Ceremony: 3rd place, 2nd place, the winner (after a drumroll) — then one more step shows the whole table. (With 1–3 entries: just those places.)
  // Final table with shared places: 20 / 20 points are both 3rd, the next one is 5th.
  finalRows() {
    const fin = this.finaleRows(); if (fin) return fin;   // the finale decides the evening
    const g = this.g, sc = this.scores(), byTeam = g.settings.teamsEnabled && g.teams.length > 0;
    const rows = (byTeam ? g.teams.map(t => ({ id: t.id, name: t.name, photo: t.photo, color: t.color, score: sc.teams[t.id] })) : g.players.map(p => ({ id: p.id, name: p.name, photo: p.photo, emoji: p.emoji || '', color: p.color, score: sc.players[p.id] }))).sort((a, b) => b.score - a.score);
    for (const r of rows) r.rank = 1 + rows.filter(o => o.score > r.score).length;
    return rows;
  }
  // Everything on one page: every game with its points, all points, the finale, the winner of the winners
  finalTable() {
    const g = this.g, rows = this.finalRows(), sc = this.scores(), team = new Map(g.teams.map(t => [t.id, t])), games = this.playedGames(), ranks = g.crown?.ranks || {}, by = new Map(rows.map(r => [r.id, {}]));
    for (const e of g.ledger) { const id = e.teamId || e.playerId, m = by.get(id); if (m && e.gameKey && (placeGame(g, e.gameKey) ? e.placement : !e.placement && !e.bonus && !team.has(id))) m[e.gameKey] = round2((m[e.gameKey] || 0) + e.points); }
    const cols = games.filter(x => rows.some(r => by.get(r.id)[x.key] !== undefined)), total = id => (team.has(id) ? sc.teams[id] : sc.players[id]) || 0;
    const out = rows.map(r => { const m = by.get(r.id), t = round2(total(r.id)), rest = round2(t - Object.values(m).reduce((a, b) => a + b, 0)); return { id: r.id, name: r.name, photo: r.photo, emoji: r.emoji, color: r.color, rank: r.rank, lasted: r.lasted, by: m, rest, total: t, who: team.has(r.id) ? g.players.filter(p => p.teamId === r.id).map(p => ({ id: p.id, name: p.name, rank: ranks[p.id] })).sort((a, b) => (a.rank || 99) - (b.rank || 99)) : undefined }; });
    return { cols, rows: out, rest: cols.length > 0 && out.some(r => r.rest), finale: !!this.finaleMain()?.done };
  }
  showFinalTable({ on = true } = {}) { const g = this.g; if (g.phase !== 'ended' || g.finalReveal < this.finalSteps() || this.duelPending()) fail('First the winner, then the table.'); g.finalTable = !!on; if (on) this.lastWords('bye', Date.now() + 1500); this.changed(); }
  // The places shown one by one: everybody who shares a place is shown together. E.g. [1, 2, 3] or, with a shared 2nd place, [1, 2].
  podiumRanks() { return [...new Set(this.finalRows().map(r => r.rank).filter(r => r <= 3))]; }
  finalSteps() { const rows = this.finalRows(), k = this.podiumRanks(); return k.length + (rows.some(r => r.rank > 3) ? 1 : 0); }
  awardsLeft() { const g = this.g; return Math.max(0, (g.awards || []).length - (g.awardStep || 0)); }
  skipAwards() { const g = this.g; if (g.phase !== 'ended') fail('End the game first.'); g.awardStep = (g.awards || []).length; this.changed(); }
  // One step of the closing ceremony. The last step (the winner) comes after a drumroll: until finalWinnerAt the winner is hidden from the TV and phones.
  revealNext(auto) {
    const g = this.g; if (g.phase !== 'ended') fail('End the game first.');
    if (this.awardsLeft()) { if (!auto) this.stopAutoReveal(); g.awardStep = (g.awardStep || 0) + 1; if (!this.awardsLeft() && this.duelPending()) g.finalWinnerAt = Date.now(); this.changed(); return; }   // awards first, then the podium
    if (this.duelPending()) { if (Date.now() >= (g.finalWinnerAt || 0)) this.duelStart(this.duelTeam()); return; }   // the winning team plays on
    const n = this.finalCount(), k = this.podiumRanks().length; if (g.finalReveal >= this.finalSteps()) { if (g.finale?.done && !g.finalTable) this.showFinalTable(); return; }
    if (!auto) this.stopAutoReveal();
    g.finalReveal++;
    if (g.finalReveal > k) g.finalTable = true;
    if (g.finalReveal === k && n > 1) { g.finalWinnerAt = Date.now() + 5200; setTimeout(() => this.changed(), 5300); }
    if (g.finalReveal === k && !this.duelPending()) this.lastWords('win', (n > 1 ? g.finalWinnerAt : Date.now()) + 1500); if (g.finalTable) this.lastWords('bye', Date.now() + 1500);
    this.changed();
  }
  // After a finale everybody has just seen who won: no drumroll and no 3rd and 2nd place, the winner climbs onto the summit at once. Then the awards, then the table.
  winnerKnown() { const g = this.g; if (!g.finale?.done) return; g.finalReveal = this.podiumRanks().length; g.finalWinnerAt = Date.now(); if (!this.duelTeam()) this.lastWords('win', Date.now() + 2500); }
  revealReset() { this.stopAutoReveal(); this.g.lastLine = null; this.g.lastWord = {}; this.g.finalTable = false; this.g.finalReveal = 0; this.g.finalWinnerAt = 0; this.g.awardStep = 0; this.g.awards = computeAwards(this.g); this.winnerKnown(); this.changed(); }
  stopAutoReveal() { clearTimeout(this._autoFinal); this._autoFinal = null; this.g.autoReveal = false; }
  // Plays the whole ceremony by itself: last place first, a longer pause for the top 3, then the drumroll and the winner.
  autoReveal() {
    const g = this.g; if (g.phase !== 'ended') fail('End the game first.');
    this.stopAutoReveal(); if (g.finalReveal >= this.finalSteps() && !g.finale?.done) g.finalReveal = 0, g.finalWinnerAt = 0, g.awardStep = 0;
    g.autoReveal = true;
    const step = () => {
      if (!g.autoReveal || g.phase !== 'ended') return; if (this.duelPending()) { g.autoReveal = false; this.changed(); return; }   // goes on by itself
      const award = this.awardsLeft() > 0; this.revealNext(true);
      if (award) { this._autoFinal = setTimeout(step, 6000); return; }
      if (g.finalReveal >= this.finalSteps()) { g.autoReveal = false; this.changed(); return; }
      const k = this.podiumRanks().length, place = k - g.finalReveal + 1;   // the place that was just shown
      this._autoFinal = setTimeout(step, place === 2 ? 7500 : place === 3 ? 7000 : place === 1 ? 17000 : 4500);
    };
    this._autoFinal = setTimeout(step, g.finale?.done && !g.awardStep ? Math.max(1500, (g.endedAt || 0) + 17000 - Date.now()) : 1500); this.changed();
  }
  // Every evening starts with one game switched on; the host adds what they want to play
  onlyTrivia() { const lib = this.lib; for (const p of lib.playlists) p.enabled = p.id === 'game-gk'; lib.gameOrder = ['game-gk']; }
  newGame({ keepPlayers = true, name } = {}) {
    this.stopAutoReveal?.();
    const old = this.g; this.archive();
    const g = newGame(name);
    g.settings = { ...g.settings, ...old.settings, lang: old.settings.lang || 'en', lobbyLocked: false, showTotals: false };   // everything the host has chosen stays
    if (keepPlayers) { g.players = old.players.map(p => ({ ...p })); g.teams = old.teams.map(t => ({ ...t })); }
    this.store.state.game = g; this.onlyTrivia(); this.changed();
  }
  // The program was opened again. An evening that is still running goes on with everybody; if it is over, or never began, the players of last time leave.
  freshStart(now = Date.now()) {
    const g = this.g, lib = this.lib, ended = g.phase === 'ended';
    const ceremony = ended && !g.test && now - (g.endedAt || 0) < 30 * 60e3 && (g.awardStep < (g.awards || []).length || g.finalReveal < this.finalSteps() || this.duelPending());   // the laptop crashed while the winners were shown
    const running = !ended && !g.test && !g.finale?.test && (!!g.evening || g.rounds.some(r => !r.practice)); if (running || ceremony) return false;
    if (!ended && !g.players.length && !g.finale && !g.round && !g.ledger.length) return false;   // nobody was there: everything prepared stays
    const chosen = lib.playlists.map(p => p.enabled), order = lib.gameOrder, empty = g.teams.filter(t => !g.players.some(p => p.teamId === t.id)), name = /\d{4}-\d\d-\d\d$/.test(g.name) ? undefined : g.name;
    this.newGame({ keepPlayers: false, name: ended ? undefined : name });
    if (!ended) { lib.playlists.forEach((p, i) => { p.enabled = chosen[i]; }); lib.gameOrder = order; this.g.teams = empty; }   // games and teams that were only prepared stay
    this.changed(); return true;
  }
  restoreBackup() { this.store.backup(true); }

  // ---------- library ----------
  saveItem(item) {
    const lib = this.lib; if (!item || typeof item !== 'object') fail('Bad item');
    const kind = KINDS.includes(item.kind) ? item.kind : 'text';
    const rawOpts = (item.options || []).slice(0, 6).map(o => trim(o, 140));
    const correctText = rawOpts[Number(item.correctIndex) || 0];
    const options = rawOpts.filter(Boolean);
    const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== '' && v !== null && v !== undefined ? Number(v) : d);
    const clean = {
      id: item.id || uid(), kind, title: trim(item.title, 80) || 'Untitled', category: trim(item.category, 40),
      tags: (Array.isArray(item.tags) ? item.tags : String(item.tags || '').split(',')).map(t => trim(t, 24)).filter(Boolean),
      prompt: trim(item.prompt, 300), answer: trim(item.answer, ['list', 'order'].includes(kind) ? 6000 : 80),
      accepted: (Array.isArray(item.accepted) ? item.accepted : String(item.accepted || '').split(',')).map(t => trim(t, 80)).filter(Boolean),
      country: item.country !== false, strictness: ['strict', 'normal', 'generous', 'manual'].includes(item.strictness) ? item.strictness : 'normal',
      mediaId: item.mediaId && lib.media.some(m => m.id === item.mediaId) ? item.mediaId : null,
      options, correctIndex: Math.max(0, options.indexOf(correctText)),
      presetId: lib.presets.some(p => p.id === item.presetId) ? item.presetId : (lib.presets[0]?.id || null),
      videoOnPhones: !!item.videoOnPhones, explanation: trim(item.explanation, 300), spotifyUri: /^spotify:track:[A-Za-z0-9]+$/.test(item.spotifyUri || '') ? item.spotifyUri : '',
      flashSec: Math.max(0, Math.min(30, num(item.flashSec))), blurStepSec: Math.max(0, Math.min(30, num(item.blurStepSec))),
      startMode: ['start', 'fixed', 'random'].includes(item.startMode) ? item.startMode : 'start', startSec: Math.max(0, num(item.startSec)),
      reverse: !!item.reverse, lowerIsBetter: !!item.lowerIsBetter, timed: !!item.timed, countdownSec: Math.max(0, Math.min(10, num(item.countdownSec, 0))), revealStyle: ['mix', 'blur', 'pixel', 'mosaic', 'zoom'].includes(item.revealStyle) ? item.revealStyle : '', draw: !!item.draw, drawRule: ['mono', 'twocolors', 'oneline', 'thick'].includes(item.drawRule) ? item.drawRule : '', readAloud: trim(item.readAloud, 120), needsMedia: !!item.needsMedia, hideAfterSec: Math.max(0, num(item.hideAfterSec, 3))
    };
    if (item.startMode === 'fixed') clean.startMode = 'fixed';
    if (kind === 'text' && !clean.answer) fail('A written-answer question needs a correct answer.');
    if (kind === 'guess' && !Number.isFinite(Number(clean.answer.replace(',', '.')))) fail('A closest-guess question needs a number as its answer.');
    if (kind === 'stopclock' && !(Number(clean.answer.replace(',', '.')) > 0)) fail('Enter the target time in seconds (e.g. 10).');
    if (kind === 'list' && expectedList(clean.answer).length < 2) fail('Enter at least two correct answers (comma separated).');
    if (kind === 'pin') { const [la, lo] = clean.answer.split(',').map(Number); if (!clean.answer.includes(',') || !(Math.abs(la) <= 85) || !(Math.abs(lo) <= 180)) fail('Tap the right place on the map.'); clean.answer = `${la}, ${lo}`; }
    if (kind === 'party' && !partyGames.includes(item.party)) fail('Item not found');
    if (kind === 'hilo' && !hilo.SETS.some(s => s.id === item.setId)) fail('Item not found');
    if (kind === 'order') { const ev = parseEvents(clean.answer); if (ev.length < 3) fail('Enter at least three events, one per line: year | event.'); if (new Set(ev.map(e => e.y)).size !== ev.length) fail('Every event needs a different year.'); clean.answer = ev.map(e => `${e.y} | ${e.t}`).join('\n'); }
    if (kind === 'choice') { if (options.length < 2) fail('Add at least two options.'); if (!correctText) fail('Mark one of the filled options as correct.'); }
    if (kind === 'majority' && options.length < 2) fail('Add at least two options.');
    if (kind === 'bluff' && !clean.answer) fail('Enter the real title.');
    if (kind === 'quip' && !clean.prompt) fail('Write the question the players will answer.');
    const i = lib.items.findIndex(x => x.id === clean.id);
    if (item.art && /^[\w-]+\.(svg|jpg)$/.test(item.art)) clean.art = item.art;
    if (item.photo && !clean.mediaId && /^[\da-f]{10}\.jpg$/.test(item.photo)) clean.photo = item.photo;
    if (item.sound && /^s\d{3}\.mp3$/.test(item.sound)) Object.assign(clean, { sound: item.sound, soundSec: Number(item.soundSec) || null });
    if (/^\d{3}$/.test(item.doodle || '')) clean.doodle = item.doodle;
    if (kind === 'party') { clean.party = item.party; if (item.shape) clean.shape = item.shape; }
    if (item.icon) clean.icon = trim(item.icon, 8);
    if (item.group) clean.group = trim(item.group, 60); if ([1, 2, 3].includes(item.level)) clean.level = item.level;
    if (Number.isInteger(item.outline)) clean.outline = item.outline;
    if (item.setId && hilo.SETS.some(s => s.id === item.setId)) clean.setId = item.setId;
    if (kind === 'quip' && item.cards) { clean.cards = true; clean.adult = !!item.adult; if (!clean.prompt.includes('____')) clean.prompt = trim(clean.prompt, 290) + ' ____'; }
    if (kind === 'pin') { clean.place = trim(item.place, 80) || clean.title; clean.scope = item.scope === 'E' ? 'E' : 'W'; clean.cc = /^[A-Z]{2}$/.test(item.cc || '') ? item.cc : ''; if (!clean.prompt) clean.prompt = `${{ en: 'Where is', de: 'Wo ist', sv: 'Var ligger' }[this.lang]} ${clean.place}?`; if (clean.presetId === 'preset-flyover') clean.presetId = 'preset-map'; }
      // built-in picture; its other questions go once the host writes an own one
    if (Array.isArray(item.langs)) clean.langs = item.langs.filter(l => LANGS.includes(l)); else if (i >= 0 && lib.items[i].langs) clean.langs = lib.items[i].langs;
    if (i >= 0 && lib.items[i].i18n) clean.i18n = lib.items[i].i18n;
    if (i >= 0) lib.items[i] = clean; else lib.items.push(clean);
    this.changed(); return clean.id;
  }
  deleteItem(id) { this.lib.items = this.lib.items.filter(i => i.id !== id); this.lib.playlists.forEach(p => { p.itemIds = p.itemIds.filter(x => baseId(x) !== id); }); this.changed(); }
  duplicateItem(id) { const it = this.item(id) || fail('Not found'); this.lib.items.push({ ...it, id: uid(), title: it.title + ' (copy)' }); this.changed(); }
  // One "name the song" question per audio file, answer = song title from the file name. game: 'music' (starts at 0:30) or 'reverse' (famous songs only; plays backwards).
  makeSongQuestions({ mediaIds, game = 'music' } = {}) {
    const { parseSong } = require('./songs'), lib = this.lib, rev = game === 'reverse';
    const pl = lib.playlists.find(p => p.id === (rev ? 'game-reverse' : 'game-music')) || fail('Game not found');
    const other = lib.playlists.find(p => p.id === (rev ? 'game-music' : 'game-reverse'));
    const list = (mediaIds && mediaIds.length ? lib.media.filter(m => mediaIds.includes(m.id)) : lib.media).filter(m => m.type === 'audio');
    let added = 0, moved = 0;
    for (const m of list) {
      const id = (rev ? 'rsong-' : 'song-') + m.id, otherId = (rev ? 'song-' : 'rsong-') + m.id;
      if (rev && mediaIds?.length && lib.items.some(i => i.id === otherId)) { lib.items = lib.items.filter(i => i.id !== otherId); if (other) other.itemIds = other.itemIds.filter(x => x !== otherId); moved++; }
      if (!rev && lib.items.some(i => i.id === otherId)) continue;                 // that song already lives in the reverse quiz
      if (lib.items.some(i => i.id === id)) { if (!pl.itemIds.includes(id)) pl.itemIds.push(id); continue; }
      const s = parseSong(m.name), short = m.durationSec && m.durationSec < 40;
      this.saveItem({ id, kind: 'text', title: (rev ? 'Reverse: ' : 'Song: ') + s.title.slice(0, 50), category: rev ? 'Reverse music' : 'Music', prompt: rev ? 'Which song is playing backwards?' : 'Which song is this?', answer: s.title, accepted: s.accepted, strictness: 'generous', country: false,
        explanation: s.artist ? `${s.title} — ${s.artist}` : s.title, mediaId: m.id, startMode: short ? 'start' : 'random', startSec: short ? 0 : 10, reverse: rev, presetId: 'preset-music', tags: ['song'] });
      pl.itemIds.push(id); added++;
    }
    for (const p of [pl, other]) if (p && !p.itemIds.length) p.enabled = false;   // only the host switches a game on
    this.changed(); return { added, moved };
  }
  // Spotify songs: one "name the song" question per track. Answer = title without "- Remastered", "(feat. …)" etc.
  addSpotifyTracks(tracks, { startSec = 30 } = {}) {
    const lib = this.lib, pl = lib.playlists.find(p => p.id === 'game-spotify') || fail('Spotify game missing'); let added = 0;
    for (const t of tracks) {
      const id = 'sp-' + t.id; if (lib.items.some(i => i.id === id)) { if (!pl.itemIds.includes(id)) pl.itemIds.push(id); continue; }
      const title = String(t.title).replace(/\s+-\s+(\d{4}\s+)?(remaster(ed)?|live|single|radio|mono|stereo|version|edit|mix).*$/i, '').replace(/\s*[([](feat|with|ft)[^)\]]*[)\]]/ig, '').replace(/\s*[([](remaster|live|mono|stereo|radio)[^)\]]*[)\]]/ig, '').trim() || t.title;
      const base = title.replace(/\s*[([].*$/, '').trim(), dur = (t.durationMs || 0) / 1000, st = dur && dur < startSec + 45 ? Math.max(0, Math.floor(dur - 50)) : startSec;
      this.saveItem({ id, kind: 'text', title: 'Spotify: ' + title.slice(0, 50), category: 'Music (Spotify)', prompt: 'Which song is this?', answer: title, accepted: base && base !== title ? [base] : [], strictness: 'generous', country: false,
        explanation: [title, (t.artists || []).join(', ')].filter(Boolean).join(' — '), spotifyUri: t.uri, startMode: 'fixed', startSec: st, presetId: 'preset-music', tags: ['song', 'spotify'] });
      pl.itemIds.push(id); added++;
    }
    pl.enabled = pl.itemIds.length > 0; this.changed(); return { added, total: pl.itemIds.length };
  }
  clearSpotifySongs() { const lib = this.lib, pl = lib.playlists.find(p => p.id === 'game-spotify'); const ids = new Set(lib.items.filter(i => i.spotifyUri).map(i => i.id)); lib.items = lib.items.filter(i => !ids.has(i.id)); if (pl) { pl.itemIds = []; pl.enabled = false; } this.changed(); return { removed: ids.size }; }
  // 1-second quiz: drawn scenes (see lib/scenes.js). rows: [{ id, svgUrl, svgSize, text:{en,de,sv:{prompt,answer,accepted}} }] (the svg files are already stored; this makes media + questions).
  // Makes the library match the Songs folder: new files -> media + question, vanished files -> removed, moved between folders -> moved between quizzes.
  syncSongRows(rows) {
    const lib = this.lib, ids = new Set(rows.map(r => r.id)); let added = 0, removed = 0;
    for (const m of [...lib.media.filter(x => x.folder)]) if (!ids.has(m.id)) {
      lib.media = lib.media.filter(x => x !== m); const gone = new Set(['song-' + m.id, 'rsong-' + m.id]);
      lib.items = lib.items.filter(i => !gone.has(i.id)); for (const p of lib.playlists) p.itemIds = p.itemIds.filter(id => !gone.has(id)); removed++;
    }
    for (const r of rows) {
      let m = lib.media.find(x => x.id === r.id);
      if (!m) { m = this.addMedia({ id: r.id, url: r.url, type: 'audio', name: r.name, size: r.size, mime: r.mime, durationSec: r.durationSec, folder: true, rel: r.rel, addedAt: Date.now() }); added++; }
      else { m.url = r.url; m.size = r.size; m.durationSec = r.durationSec; m.name = m.name || r.name; }
      const own = (r.game === 'reverse' ? 'rsong-' : 'song-') + r.id, other = (r.game === 'reverse' ? 'song-' : 'rsong-') + r.id;
      if (lib.items.some(i => i.id === other)) { lib.items = lib.items.filter(i => i.id !== other); for (const p of lib.playlists) p.itemIds = p.itemIds.filter(id => id !== other); }
      if (!lib.items.some(i => i.id === own)) this.makeSongQuestions({ mediaIds: [r.id], game: r.game });
      else { const pl = lib.playlists.find(p => p.id === (r.game === 'reverse' ? 'game-reverse' : 'game-music')); if (pl && !pl.itemIds.includes(own)) pl.itemIds.push(own); }
    }
    for (const id of ['game-music', 'game-reverse']) { const p = lib.playlists.find(x => x.id === id); if (p) p.enabled = p.itemIds.length > 0 ? p.enabled !== false : false; }
    if (added || removed) this.changed(); return { added, removed, total: rows.length };
  }
  addMedia(m) { this.lib.media.push(m); this.changed(); return m; }
  renameMedia({ id, name }) { const m = this.lib.media.find(x => x.id === id) || fail('Not found'); m.name = trim(name, 80) || m.name; this.changed(); }
  deleteMedia(id) { this.lib.media = this.lib.media.filter(m => m.id !== id); this.lib.items.forEach(i => { if (i.mediaId === id) i.mediaId = null; }); this.changed(); }
  savePlaylist({ id, name, itemIds, icon, rules, hostNote, roundsToPlay, shuffle, enabled }) {
    const lib = this.lib; name = trim(name, 60) || 'Game';
    const ids = (itemIds || []).filter(x => this.item(x));
    const pl = id && lib.playlists.find(p => p.id === id);
    const extra = { icon: trim(icon, 4) || (pl?.icon ?? '🎮'), rules: trim(rules, 400), hostNote: trim(hostNote, 700), roundsToPlay: Math.max(0, Math.round(Number(roundsToPlay) || 0)), shuffle: !!shuffle, enabled: enabled !== false };
    if (pl) Object.assign(pl, { name, itemIds: ids, ...extra }); else lib.playlists.push({ id: uid(), name, itemIds: ids, ...extra });
    this.changed();
  }
  // The order of the games for the evening: the order in which they were switched on, until the host sorts them.
  gameOrder() {
    const lib = this.lib, all = lib.playlists.map(p => p.id), saved = (lib.gameOrder || lib.playlists.filter(p => p.enabled !== false).map(p => p.id)).filter(id => all.includes(id));
    return [...saved, ...all.filter(id => !saved.includes(id))];
  }
  setGameOrder({ ids } = {}) {
    const old = this.gameOrder(), top = [...new Set(Array.isArray(ids) ? ids : [])].filter(id => old.includes(id));
    this.lib.gameOrder = [...top, ...old.filter(id => !top.includes(id))].filter(id => this.lib.playlists.find(p => p.id === id).enabled !== false || top.includes(id)); this.changed();
  }
  // While the evening is running: the games that are still to come.
  reorderEvening({ keys } = {}) {
    const g = this.g, ev = g.evening; if (!ev || ev.done) fail('Start the evening first.'); if (['playing', 'paused'].includes(g.phase)) fail('Close the round first.');
    const next = ev.queue.slice(ev.gi + 1), want = [...new Set(Array.isArray(keys) ? keys : [])].map(k => next.find(q => q.key === k)).filter(Boolean);
    ev.queue = [...ev.queue.slice(0, ev.gi + 1), ...want, ...next.filter(q => !want.includes(q))]; this.changed();
  }
  // one tap for a whole kind of games (or for all of them)
  switchAllGames({ enabled, ids } = {}) { for (const p of this.lib.playlists) if ((!Array.isArray(ids) || ids.includes(p.id)) && (!enabled || this.availableIds(p).length)) this.configureGame({ id: p.id, enabled: !!enabled }); }
  configureGame({ id, enabled, roundsToPlay, shuffle }) {
    const pl = this.lib.playlists.find(p => p.id === id) || fail('Game not found');
    if (enabled !== undefined && !!enabled !== (pl.enabled !== false)) { this.lib.gameOrder ||= this.gameOrder().filter(x => this.lib.playlists.find(p => p.id === x).enabled !== false); this.lib.gameOrder = this.lib.gameOrder.filter(x => x !== id); if (enabled) this.lib.gameOrder.push(id); }
    if (enabled !== undefined) pl.enabled = !!enabled;
    if (roundsToPlay !== undefined) pl.roundsToPlay = Math.max(0, Math.round(Number(roundsToPlay) || 0));
    if (shuffle !== undefined) pl.shuffle = !!shuffle;
    this.changed();
  }
  // Quick test run: every game plays only a few rounds. The old lengths are remembered so one click restores them.
  quickTest({ rounds } = {}) {
    const n = Math.max(1, Math.min(10, Math.round(Number(rounds) || 2))), lib = this.lib;
    if (!lib.quickBackup) lib.quickBackup = Object.fromEntries(lib.playlists.map(p => [p.id, p.roundsToPlay || 0]));
    for (const p of lib.playlists) p.roundsToPlay = p.itemIds.length > n ? n : 0;
    this.changed();
  }
  quickTestOff() {
    const lib = this.lib; if (!lib.quickBackup) return;
    for (const p of lib.playlists) if (lib.quickBackup[p.id] !== undefined) p.roundsToPlay = lib.quickBackup[p.id];
    delete lib.quickBackup; this.changed();
  }
  deletePlaylist(id) { this.lib.playlists = this.lib.playlists.filter(p => p.id !== id); if (this.g.playlist.id === id) this.g.playlist = { id: null, index: -1 }; this.changed(); }
  savePreset({ id, name, scoring }) {
    const lib = this.lib; name = trim(name, 60) || 'Preset'; scoring = normalizeScoring(scoring);
    const p = id && lib.presets.find(x => x.id === id);
    if (p) { p.name = name; p.scoring = scoring; } else lib.presets.push({ id: uid(), name, scoring });
    this.changed();
  }
  deletePreset(id) { if (this.lib.presets.length <= 1) fail('Keep at least one preset.'); this.lib.presets = this.lib.presets.filter(p => p.id !== id); this.changed(); }
  preview(scoring) { return scoreBands(scoring); }
}
Object.assign(Engine.prototype, require('./bots'), require('./party').mixin, require('./finale').mixin, require('./show').mixin, require('./bonus').mixin);
module.exports = { REACTIONS, PLAYER_COLORS, Engine, GameError, countsForTable };
