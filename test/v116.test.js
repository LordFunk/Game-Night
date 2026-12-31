// Points balance, reins, skipping the films, the end
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { factorFor } = require('../lib/scoring'), { MS } = require('../lib/show');
const mk = (games = [['game-gk', 1], ['game-first', 1], ['game-lying', 1]], n = 4) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-116-'))), () => {}); e.syncSeed(); e.shows = e.even = true; for (const name of ['A', 'B', 'C', 'D', 'E'].slice(0, n)) { e.join({ name }); e.setConnected(e.g.players.at(-1).id, true); } e.setSettings({ autoRevealSec: 0, autoContinueSec: 0, guide: false }); e.switchAllGames({ enabled: false }); for (const [id, r] of games) e.configureGame({ id, enabled: true, roundsToPlay: r }); return e; };
const sh = e => e.g.evening?.show, id = (e, i) => e.g.players[i].id, view = (e, role = 'display', a = {}) => viewFor(e, role, a, {});
const toRound = e => { for (let i = 0; i < 9 && e.g.phase !== 'ready'; i++) e.nextStep(); e.startRound(); };
const play = (e, right) => { toRound(e); const r = e.g.round; r.startAt = Date.now() - 5000; right.forEach((ok, i) => ok !== null && e.submitAnswer(id(e, i), { roundId: r.id, ...(r.kind === 'choice' ? { optionIndex: ok ? r.correctIndex : (r.correctIndex + 1) % r.options.length } : { text: ok ? r.answer : 'Qwertz' }) })); e.closeRound(); e.revealRound(); return r; };
const toReins = e => { e.nextStep(); for (let i = 0; i < 4 && sh(e) && sh(e).stage !== 'reins'; i++) e.showNext(); return sh(e); };

test('every game is worth about the same, however many rounds it has', () => {
  for (let n = 1; n <= 20; n++) { const all = n * 100 * factorFor(n, 100); assert.ok(all >= 600 && all <= 1100, n + ' rounds: ' + all); }
  const e = mk([['game-gk', 10], ['game-lying', 3]]); e.startEvening(); let c = view(e).evening.current; assert.equal(c.mult, 1); assert.equal(c.worth, 1000); e.jumpToGame({ index: 1 }); c = view(e).evening.current; assert.equal(c.mult, 3); assert.equal(c.worth, 900);
  const r = play(e, [1, 0, 1, 0]), p = r.answers.find(a => a.playerId === id(e, 0)).points; assert.ok(p > 200 && p <= 300, p); assert.ok(Number.isInteger(p));
});
test('a game played for real is worth 900 for the winner', () => {
  const e = mk([['game-darts', 1], ['game-gk', 1]]); e.startEvening(); assert.equal(view(e).evening.current.worth, 900); toRound(e); e.manualScores({ scores: [{ playerId: id(e, 0), points: 61 }, { playerId: id(e, 1), points: 40 }] }); e.closeRound(); e.revealRound(); const l = e.g.lastSettle; assert.equal(Math.max(...l.rows.map(x => x.points)), 900);
});
test('reins: own points and all points of the leader, in this one game, once an evening', () => {
  const e = mk(), S = () => e.scores().players; e.startEvening(); play(e, [1, 0, 0, null]); let s = toReins(e); assert.equal(s.stage, 'reins'); assert.equal(s.reins.to, id(e, 0)); const w = s.reins.id, wi = e.g.players.findIndex(p => p.id === w); e.putReins({ playerId: w, on: true }); e.showNext();
  assert.deepEqual(view(e).evening.current.ride, { id: w, to: id(e, 0) }); const a = S(); play(e, [1, 0, 0, 0].map((x, i) => (i === wi ? 1 : x))); const b = S(), x = e.g.lastSettle.extra.find(q => q.x === 'reins'), lead = e.g.lastSettle.rows.find(q => q.id === id(e, 0)).points;
  assert.equal(x.id, w); assert.ok(lead > 0); assert.equal(x.p, lead); assert.equal(b[id(e, 0)] - a[id(e, 0)], lead); assert.ok(b[w] - a[w] > lead, 'own points too');
  e.extras(); e.extras(); assert.equal(S()[w], b[w], 'counted once'); s = toReins(e); assert.ok(!s || s.reins.id !== w, 'only once an evening'); if (s) { e.putReins({ playerId: s.picker, on: false }); } const c = S(); play(e, [1, null, null, null]); assert.equal(S()[w], c[w], 'only in the one game');
});
test('reins kept for later can still be used; nobody gets them when all have the same', () => {
  const e = mk(); e.startEvening(); play(e, [1, 1, 1, 0]); let s = toReins(e); e.putReins({ playerId: s.picker, on: false }); assert.ok(!sh(e)); assert.equal(e.g.reins.list.length, 0); play(e, [1, 1, 1, 0]); s = toReins(e); assert.equal(s.reins.id, id(e, 3));
  const f = mk(); f.startEvening(); play(f, [0, 0, 0, 0]); assert.ok(!toReins(f));
});
test('skipping: more than half of the phones, or the game master at once', () => {
  const e = mk(); e.startEvening(); const p = i => view(e, 'player', { playerId: id(e, i) }); assert.equal(sh(e).stage, 'opening'); assert.deepEqual({ ...p(0).skip }, { n: 0, need: 3, mine: false }); e.voteSkip(id(e, 0)); e.voteSkip(id(e, 0)); e.voteSkip(id(e, 1)); assert.ok(sh(e)); assert.deepEqual({ ...p(0).skip }, { n: 2, need: 3, mine: true }); e.voteSkip(id(e, 2)); assert.ok(!sh(e));
  assert.equal(e.g.phase, 'intro'); assert.equal(view(e).evening.current.film, true); assert.equal(p(0).skip.n, 0, 'the votes start again'); e.skipNow(); assert.equal(e.g.phase, 'intro'); assert.equal(view(e).evening.current.film, false); assert.ok(view(e).evening.current.short); assert.ok(!p(0).skip); e.nextStep(); assert.equal(e.g.phase, 'ready');
});
test('films: every time, only the new ones, or none', () => {
  const film = e => { e.startEvening(); e.nextStep(); return view(e).evening.current.film; }, e = mk(); assert.equal(film(e), true); e.nextStep(); assert.ok(e.lib.seenFilms['game-gk']); e.newGame({ keepPlayers: true }); e.configureGame({ id: 'game-first', enabled: true, roundsToPlay: 1 }); assert.equal(film(e), true); e.setSettings({ films: 'new' }); assert.equal(view(e).evening.current.film, false); e.jumpToGame({ index: e.g.evening.queue.findIndex(q => q.playlistId === 'game-first') }); assert.equal(view(e).evening.current.film, true); e.setSettings({ films: 'off' }); assert.equal(view(e).evening.current.film, false); e.setSettings({ films: 'x' }); assert.equal(view(e).settings.films, 'all');
});
test('George speaks to the winner and says good night, each once', () => {
  const e = mk([['game-gk', 1]]); e.startEvening(); play(e, [1, 0, 0, 0]); e.endGame(); const at = () => view(e).final?.line?.id; for (let i = 0; i < 30 && !view(e).final.revealed.some(x => x.rank === 1); i++) { e.revealNext(); if (e.g.finalWinnerAt) e.g.finalWinnerAt = Date.now() - 60e3; } const a = at(); assert.match(a, /^x-win-/); assert.ok(MS[a]); assert.ok(view(e).final.line.text.length > 20); e.showFinalTable({ on: true }); assert.match(at(), /^x-bye-/);
});
test('one look for now, whatever was chosen before', () => { delete process.env.ALL_LOOKS; const e = mk(); e.setSettings({ theme: 'classic' }); const v = view(e).settings; assert.equal(v.theme, 'expedition'); assert.equal(v.looks, false); assert.equal(e.g.settings.theme, 'classic'); });
test('older libraries: 12 and 15 rounds become 10, own numbers stay', () => {
  const e = mk([]), gk = e.lib.playlists.find(p => p.id === 'game-gk'); assert.equal(gk.roundsToPlay ?? 10, 10); gk.roundsToPlay = 7; delete e.lib.contentV25; e.syncSeed(); assert.equal(gk.roundsToPlay, 7);
});
