// The evening as an expedition: everybody walks in, George introduces the herd, and between two games all walk along a trail to the mountain (the finale).
// Whoever is last can put reins on the leader. After some rounds George says a sentence about what has just happened.
// All of it lives in g.evening.show and never holds up the evening: every scene ends by itself, and the game master can always go on.
const TEXT = require('./show-lines.json'), MS = require('./show-ms.json');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const T = { table: 7500, enter: 2500, enterMany: 1700, walk: 5200, reins: 14000, bot: 2500, gap: 900 }, KINDS = 16;
const round2 = v => Math.round(v * 100) / 100;

const mixin = {
  // this.shows is switched on by server.js (the tests of the games run without the show)
  showOn() { return !!this.shows && this.g.settings.journey !== false; },
  // A sentence of this kind that was not said tonight, as long as there is one
  line(kind, at, who) {
    const g = this.g, all = Object.keys(TEXT).filter(k => k.startsWith(`x-${kind}-`) && /^\d+$/.test(k.slice(kind.length + 3))); if (!all.length) return null; const said = g.test ? (g.said ||= {}) : (this.lib.said ||= {});   // what he said on other evenings counts, too, so he repeats himself as late as possible
    const least = Math.min(...all.map(k => said[k] || 0)), id = shuffle(all.filter(k => (said[k] || 0) === least))[0]; said[id] = (said[id] || 0) + 1;
    return { id, at: Math.round(at), ms: MS[id] || 4000, ...(who?.length ? { who } : {}) };
  },
  // ---------- skipping: the game master at once, the players when more than half of the phones want it ----------
  filmOn(q = this.g.evening?.queue[this.g.evening.gi]) { const g = this.g, f = g.settings.films || 'all'; return !!q && f !== 'off' && g.evening.filmOff !== q.key && !(f === 'new' && this.lib.seenFilms?.[q.playlistId]); },
  filmSeen() { const ev = this.g.evening, q = ev?.queue[ev.gi]; if (q && ev.ii < 0 && !this.g.test && this.filmOn(q)) (this.lib.seenFilms ||= {})[q.playlistId] = Date.now(); },
  // What can be skipped right now, or ''
  skipKey() { const g = this.g, ev = g.evening, sh = ev?.show; if (!ev || g.phase !== 'intro') return ''; if (sh) return ['opening', 'guide', 'table', 'trail', 'tied'].includes(sh.stage) ? 's' + sh.stage + sh.at : ''; return this.shows && ev.ii < 0 && this.filmOn() ? 'f' + ev.queue[ev.gi].key : ''; },
  skipNeed() { const n = this.g.players.filter(p => !p.bot && p.connected).length; return Math.floor(n / 2) + 1; },
  voteSkip(id) {
    const g = this.g, key = this.skipKey(); this.player(id); if (!key) return { ok: false }; if (g.skip?.key !== key) g.skip = { key, ids: [] }; if (!g.skip.ids.includes(id)) g.skip.ids.push(id);
    if (g.skip.ids.filter(x => g.players.some(p => p.id === x && p.connected)).length >= Math.min(this.skipNeed(), g.players.filter(p => !p.bot && p.connected).length || 1)) this.skipNow(); else this.changed(); return { ok: true };
  },
  skipNow() { if (this.g.evening?.show) return this.showNext(); return this.skipFilm(); },
  skipFilm() { const ev = this.g.evening; if (this.g.phase !== 'intro' || !ev || ev.show) this.stop('There is no film right now.'); this.filmSeen(); ev.filmOff = ev.queue[ev.gi].key; this.changed(); },
  // George at the end: to the winner, and good night. Each of them once
  lastWords(kind, at) { const g = this.g; if (!this.shows || g.test === 'x' || (g.lastWord ||= {})[kind]) return; g.lastWord[kind] = 1; g.lastLine = this.line(kind, at); },
  // Who walks: the teams that have somebody, and everybody without a team. pos = where they stand: 3 = at the camp of the third game, 2.4 = more than half a day behind it
  walkers(done) {
    const g = this.g, sc = this.scores(), teams = g.settings.teamsEnabled ? g.teams.filter(t => g.players.some(p => p.teamId === t.id)) : [];
    const list = [...teams.map(t => ({ id: t.id, team: true, score: sc.teams[t.id] || 0 })), ...g.players.filter(p => !teams.some(t => t.id === p.teamId)).map(p => ({ id: p.id, score: sc.players[p.id] || 0 }))].sort((a, b) => b.score - a.score);
    const top = list[0]?.score || 0, low = list[list.length - 1]?.score || 0, span = Math.max(top - low, Math.abs(top) * 0.3, 1);
    for (const w of list) { w.rank = 1 + list.filter(o => o.score > w.score).length; w.pos = done ? round2(done - (top - w.score) / span * 0.8) : 0; }
    return list;
  },
  setShow(show) {
    const ev = this.g.evening; ev.show = show; show.token = (this._showNo = (this._showNo || 0) + 1); clearTimeout(this._showT); clearTimeout(this._showBot);
    this._showT = setTimeout(() => { try { if (this.g.evening?.show?.token === show.token) this.showNext(); } catch { /* the game master has moved on */ } }, Math.max(0, show.until - Date.now()) + 40); this._showT.unref?.(); this.changed();
  },
  endShow() { const ev = this.g.evening; clearTimeout(this._showT); clearTimeout(this._showBot); if (ev?.show) ev.show = null; },
  // Scene 1: before the first game
  startOpening() {
    const g = this.g, now = Date.now(), L = []; if (!this.showOn() || !g.players.length) return false; g.said = {};
    const hello = this.line('open', now + 1200), each = g.players.length > 7 ? T.enterMany : T.enter, from = hello.at + hello.ms + 500, ents = shuffle(g.players.map(p => p.id)), kinds = shuffle([...Array(KINDS).keys()]);
    const all = from + ents.length * each + 500, herd = this.line(ents.length > 5 ? 'herd-big' : 'herd-small', all), trail = this.line('trail', herd.at + herd.ms + T.gap); L.push(hello, herd, trail);
    this.setShow({ stage: 'opening', at: now, enter: from, each, who: ents.map((id, i) => ({ id, kind: kinds[i % KINDS] })), lines: L, trail: trail.at, walk: this.walkers(0), done: 0, until: trail.at + trail.ms + 1500 }); return true;
  },
  // Scene 1b: how the evening works, once before the first game. Only what is true tonight; every sentence has its film (public/js/scenes.js, guide-1 to guide-5)
  startGuide() {
    const g = this.g, ev = g.evening, now = Date.now(); if (!this.shows || g.settings.guide === false || g.settings.films === 'off' || (g.settings.films === 'new' && this.lib.seenFilms?.guide) || !g.players.length) return false;
    const parts = [1, g.settings.timeMode !== 'off' && ev.queue.some(q => this.speedGame(q)) && 2, ev.queue.some(q => this.gambleGame(q)) && 3, this.canFinale() && 5].filter(Boolean), L = []; let at = now + 900;
    for (const n of parts) { const id = 'x-guide-' + n; L.push({ id, at, ms: MS[id] }); at += MS[id] + T.gap; }
    if (!g.test) (this.lib.seenFilms ||= {}).guide = now;
    this.setShow({ stage: 'guide', at: now, lines: L, walk: this.walkers(0), done: 0, until: at + 300 }); return true;
  },
  // Scene 2: a game is over. The table with all points stands in the sky (who went up, who went down?), and below it everybody walks on. Without the expedition only the table. done = how many games are behind them, end = the mountain is next
  startTrail(done, end = false) {
    const g = this.g, ev = g.evening, now = Date.now(); if (!this.shows || !g.players.length) return false;
    const was = new Map((ev.trail || []).map(w => [w.id, w])), walk = this.walkers(done), first = !ev.trail;
    for (const w of walk) { const o = was.get(w.id); w.from = o ? o.pos : Math.max(0, done - 1); w.gain = round2(w.score - (o?.score || 0)); w.up = o ? o.rank - w.rank : 0; w.old = o ? o.rank : 0; }
    for (const x of g.lastSettle?.extra || []) if (x.x === 'reins') { const w = walk.find(q => q.id === x.id); if (w) w.pull = x.p; }
    const key = ev.queue[end ? ev.gi : ev.gi - 1]?.key, ride = (g.reins?.list || []).find(x => x.key === key && walk.some(w => w.id === x.id) && walk.some(w => w.id === x.to));   // somebody was pulled along in this game
    const rode = ride && walk.find(w => w.id === ride.id), other = this.trailNews(walk, was, first), news = end ? ['top'] : rode?.up > 0 && !(other[0] === 'lead' && other[1][0] !== ride.id) ? ['ride', [ride.id]] : ride && !(rode?.up > 0) && other[0] !== 'lead' && rode?.rank === walk[walk.length - 1].rank ? ['flop', [ride.id]] : other; ev.trail = walk.map(w => ({ id: w.id, pos: w.pos, rank: w.rank, score: w.score }));
    const sh = { stage: 'table', at: now, walk, done, end, first, news, ride: ride && { id: ride.id, to: ride.to }, lines: [], choose: !end && !!this.canReins(walk), until: now + T.table + Math.min(3000, walk.length * 250) };
    if (this.showOn()) { const line = this.line(news[0], now + 3200, news[1]); Object.assign(sh, { stage: 'trail', lines: line ? [line] : [], until: Math.max(sh.until, line ? line.at + line.ms + 1300 : 0) }); }   // one picture: the table in the sky, everybody walking below it
    this.setShow(sh); return true;
  },
  trailNews(walk, was, first) {
    const top = walk.filter(w => w.rank === 1).map(w => w.id), old = [...was.values()].filter(w => w.rank === 1).map(w => w.id), up = walk.map(w => ({ id: w.id, v: (was.get(w.id)?.rank || w.rank) - w.rank })).sort((a, b) => b.v - a.v)[0], next = walk.find(w => w.rank > 1), gap = next ? walk[0].score - next.score : 0, last = walk[walk.length - 1];
    const dom = this.g.lastSettle?.extra?.find(x => x.x === 'dom'); if (dom) return ['dom', [dom.id]]; if (top.length === walk.length) return ['level']; if (first) return ['first']; if (top.length === 2) return ['tie', top];
    if (top.length === 1 && !old.includes(top[0])) return ['lead', top]; if (up?.v >= 2) return ['climb', [up.id]];
    if (top.length === 1 && next && gap <= Math.max(10, walk[0].score * 0.05)) return ['tight', [top[0], next.id]];
    if (top.length === 1 && next && last && gap >= (walk[0].score - last.score) * 0.6 && gap >= 50 && walk[0].pos - next.pos >= 0.35) return ['far', top];
    return top.length > 2 ? ['level'] : ['keep', top.slice(0, 2)];
  },
  // Scene 3: the reins. Once an evening whoever is last may put reins on the leader and ride along: in the next game the points of the leader count for both.
  canReins(walk) {
    const g = this.g, ev = g.evening, key = ev.queue[ev.gi]?.key; if (!this.showOn() || g.settings.lastPicks === false || !key || walk.length < 2 || !(walk[0].score > walk[walk.length - 1].score)) return null;
    const list = ((g.reins ||= { list: [] }).list = g.reins.list.filter(x => x.key !== key)), here = w => (w.team ? shuffle(g.players.filter(p => p.teamId === w.id)) : g.players.filter(p => p.id === w.id)).find(p => p.bot || p.connected), there = walk.filter(here), low = there[there.length - 1]?.rank, last = there.slice(Math.floor(there.length / 2)).filter(w => w.rank > 1 && !list.some(x => x.id === w.id)).sort((a, b) => b.rank - a.rank), at = ev.gi, n = ev.queue.length; void low;   // the last one who still has reins (only in the lower half; somebody who has gone home does not count)
    if ((n > 3 && at < 2) || (g.reins.at && at > g.reins.at && at - g.reins.at < 2 && at < n - 1)) return null;   // not after the first game, and then at most after every second one, but always before the last game
    const w = last[0]; return w ? { id: w.id, player: here(w).id, to: shuffle(walk.filter(x => x.rank === 1))[0].id, key } : null;
  },
  offerReins() {
    const g = this.g, sh = g.evening.show, now = Date.now(), q = this.canReins(sh.walk); if (!q) return this.finishShow(); g.reins.at = g.evening.gi;
    const line = this.line('reins', now + 300, [q.id]); this.setShow({ ...sh, stage: 'reins', at: now, lines: [line], picker: q.player, reins: q, until: line.at + line.ms + T.reins });
    if (g.players.find(p => p.id === q.player)?.bot) { this._showBot = setTimeout(() => { try { this.putReins({ playerId: q.player, on: Math.random() < 0.7 }); } catch { /* too late */ } }, line.ms + T.bot); this._showBot.unref?.(); }
  },
  // on = giddy up; not on = the reins are kept for later
  putReins({ playerId, on, host } = {}) {
    const g = this.g, ev = g.evening, sh = ev?.show; if (sh?.stage !== 'reins') this.stop('It is already decided.'); if (!host && sh.picker !== playerId) this.stop('Somebody else is choosing.');
    if (!on) { this.finishShow(); return { ok: true }; }
    const now = Date.now(), q = sh.reins, line = this.line('tied', now + 900, [q.to]); g.reins.list.push({ id: q.id, to: q.to, key: q.key }); this.setShow({ ...sh, stage: 'tied', at: now, lines: [line], until: line.at + line.ms + 900 }); return { ok: true };
  },
  // Go on: by itself when a scene is over, or because the game master wants to
  showNext() {
    const ev = this.g.evening, sh = ev?.show; if (!sh) return; if (this.g.phase !== 'intro') { this.endShow(); this.changed(); return; }
    if (sh.stage === 'opening' && this.startGuide()) return;
    if (sh.stage === 'trail' && sh.choose) return this.offerReins(); if (sh.stage === 'reins') return this.putReins({ on: true, host: true }); this.finishShow();   // no answer: the last one can use the help
  },
  finishShow() { const end = this.g.evening?.show?.end; this.endShow(); if (end) { if (this.canFinale()) this.openFinale(); else { this.g.evening.done = true; this.endGame(); } } else this.changed(); },
  // The program was closed in the middle of a scene
  showRecover() { const ev = this.g.evening, sh = ev?.show; if (!sh) return; if (this.g.phase !== 'intro' || sh.stage === 'guide') { ev.show = null; return; } sh.lines = []; sh.until = Date.now() + (sh.stage === 'reins' ? T.reins : 4000); this.setShow(sh); },

  // ---------- after a round: one sentence, only when something has happened, and not after every round ----------
  remark(r) {
    const g = this.g, ev = g.evening; if (!this.showOn() || g.settings.narrator === 'off' || !ev || ev.done || r.practice || !['text', 'choice', 'quip', 'bluff', 'majority', 'party'].includes(r.kind) || g.players.length < 3) return;
    const news = ['text', 'choice'].includes(r.kind) ? this.roundNews(r) : this.funNews(r); if (!news) return; const [kind, who, big] = news, since = r.no - (g.lastSaid ?? -9); if (since < (big ? 2 : 3)) return;
    g.lastSaid = r.no; r.react = this.line(kind, Date.now() + Math.max(900, this.showMs(r) - 300), who);
  },
  roundNews(r) {
    const A = r.answers.filter(a => a.status !== 'voided' && a.status !== 'review'), n = this.g.players.length, ok = A.filter(a => a.status === 'correct'), bad = A.filter(a => a.status === 'incorrect'), first = [...A].sort((a, b) => a.elapsedMs - b.elapsedMs)[0], lim = (r.scoring?.timeLimitSec || 0) * 1000; if (r.answers.some(a => a.status === 'review')) return null;
    const has = k => r.answers.filter(a => a.extra?.[k]).map(a => a.playerId), run = this.runs(r), prof = has('prof').filter(id => run[id] === 9), bet = has('gamble').filter(id => !(this.g.betSeen ||= {})[id]); for (const id of bet) this.g.betSeen[id] = true;
    if (prof.length) return ['prof', prof.slice(0, 2), true]; if (bet.length) return ['gamble', bet.slice(0, 3), true]; if (!A.length) return ['asleep', null, true]; const hot = ok.filter(a => run[a.playerId] === 4).map(a => a.playerId), cold = bad.filter(a => run[a.playerId] >= 4).map(a => a.playerId);
    if (hot.length) return ['streak', hot.length > 3 ? [] : hot, true]; if (!ok.length && A.length >= 3) { const by = {}; for (const a of bad) if (a.optionIndex !== null) by[a.optionIndex] = (by[a.optionIndex] || 0) + 1; return Math.max(0, ...Object.values(by)) === A.length ? ['same', null, true] : ['nobody', null, true]; }
    if (cold.length) return ['broken', cold.slice(0, 1), true]; if (has('breaker').length) return ['breaker', has('breaker'), true]; if (ok.length === 1 && A.length >= 3) return ['only', [ok[0].playerId], true];
    if (ok.length === n) return ['all']; const late = lim && ok.find(a => lim - a.elapsedMs < 1200); if (late) return ['late', [late.playerId]]; if (first && first.status === 'incorrect' && first.elapsedMs < 4000 && ok.length) return ['hasty', [first.playerId]];
    return null;
  },
  // The funny games: what did the vote say?
  funNews(r) {
    const A = r.answers.filter(a => a.status !== 'voided'), n = A.length; if (n < 3) return null;
    if (r.kind === 'quip') { const P = A.map(a => ({ id: a.playerId, p: a.quipPoints || 0 })), v = Object.keys(r.quip?.votes || {}).length, sum = P.reduce((s, x) => s + x.p, 0), none = P.filter(x => !x.p), top = [...P].sort((a, b) => b.p - a.p); if (v < 3 || !sum) return null; if (top[0].p >= sum * 0.5 && n >= 4) return ['slide', [top[0].id], true]; return none.length === 1 ? ['novote', [none[0].id], true] : null; }
    if (r.kind === 'bluff') { const b = r.bluff, V = Object.values(b?.votes || {}), of = o => V.filter(x => x === o.id).length, truth = b?.opts.find(o => o.truth), fake = b?.opts.filter(o => !o.truth && o.by.length === 1).sort((x, y) => of(y) - of(x))[0]; if (V.length < 3) return null; if (fake && of(fake) >= Math.max(2, V.length - 1)) return ['fool', fake.by, true]; return truth && of(truth) === V.length ? ['truth', null, true] : null; }
    if (r.kind === 'majority') { const V = (r.votes || []).filter(Boolean), one = A.filter(a => r.votes?.[a.optionIndex] === 1); if (V.length === 1) return ['herd', null, true]; if (V.every(x => x === 1)) return ['split', null, true]; return V.length === 2 && one.length === 1 && n >= 4 ? ['alone', [one[0].playerId], true] : null; }
    if (r.party?.game === 'memory') { const T = A.map(a => ({ id: a.playerId, v: parseInt(a.text) || 0 })).sort((a, b) => b.v - a.v); return T[0].v >= 85 ? ['paint', [T[0].id], true] : T[0].v < 40 && T[0].v > 0 ? ['scrawl', null, true] : null; }
    return null;
  },
  // Right answers in a row before this round
  runs(r) { const out = {}; for (const p of this.g.players) out[p.id] = 0; for (const x of this.g.rounds) { if (x.no >= r.no || x.practice || !x.snap || !['text', 'choice'].includes(x.kind || x.snap?.kind)) continue; const A = (x.snap?.answers || []).filter(a => a.status !== 'voided'); for (const p of this.g.players) out[p.id] = A.some(a => a.playerId === p.id && a.status === 'correct') ? out[p.id] + 1 : 0; } return out; }
};
const said = (l, lang) => ({ ...l, text: TEXT[l.id]?.[{ en: 0, de: 1, sv: 2 }[lang] ?? 0] || '' });
module.exports = { mixin, said, T, TEXT, MS };
