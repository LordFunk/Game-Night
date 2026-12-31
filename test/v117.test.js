// Runs by itself, phones without battery, fairer finale, harder content, From memory and the games on trial
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { ITEMS } = require('../lib/seed'), S = require('../lib/shapes'), hilo = require('../lib/hilo');
const mk = (games = [['game-gk', 2]], n = 4, set = {}) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-117-'))), () => {}); e.syncSeed(); for (const name of ['A', 'B', 'C', 'D', 'E'].slice(0, n)) { e.join({ name }); e.setConnected(e.g.players.at(-1).id, true); } e.setSettings({ autoRevealSec: 2, guide: false, changeGraceSec: 0, narrator: 'off', ...set }); e.switchAllGames({ enabled: false }); for (const [id, r] of games) e.configureGame({ id, enabled: true, roundsToPlay: r }); return e; };
const id = (e, i) => e.g.players[i].id, view = (e, role = 'display', a = {}) => viewFor(e, role, a, {});
function clock(run) { const real = Date.now; let t = real(); Date.now = () => t; try { return run(ms => { t += ms; return t; }); } finally { Date.now = real; } }
const until = (e, go, ok, max = 4000) => { for (let i = 0; i < max && !ok(); i++) e.tick(go(100)); assert.ok(ok(), 'never happened: ' + ok + ' ' + e.g.phase); };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('Blink quiz: the right answer can be anywhere', () => {
  const at = [0, 0, 0, 0]; for (const i of ITEMS.filter(x => x.category === 'Blink quiz' || /^fs-|^pz-/.test(x.id)).filter(x => x.kind === 'choice' && x.options.length === 4)) at[i.correctIndex]++;
  const n = at.reduce((a, b) => a + b); assert.ok(n > 200); assert.ok(Math.min(...at) > n * 0.15 && Math.max(...at) < n * 0.4, at.join());
});
test('Who is lying? and What came first?: four answers, three languages, the truth at the end, nothing from Timeline', () => {
  const T = JSON.stringify(require('../lib/timeline-quiz.json')).toLowerCase(), li = ITEMS.filter(i => /^li-/.test(i.id)), ff = ITEMS.filter(i => /^ff-/.test(i.id)); assert.equal(li.length, 100); assert.equal(ff.length, 170);
  for (const i of [...li, ...ff]) for (const o of [i, i.i18n.de, i.i18n.sv]) { assert.equal(new Set(o.options).size, 4, i.id); assert.ok(o.options.every(x => x && x.length < 85) && o.explanation, i.id); }
  for (const i of ff) { const y = i.explanation.split(' · ').map(x => +x.match(/: (\d+)$/)[1]); assert.ok(y[1] - y[0] >= 2 && y.every((v, k) => !k || v >= y[k - 1]), i.id); assert.ok(i.explanation.startsWith(i.options[i.correctIndex] + ': '), i.id); }
  assert.ok(ITEMS.every(i => !/^(w|fr)-\d+$/.test(i.id))); assert.ok(T.length > 1000);
});
test('Higher or lower: always the next one is close, and never the same number', () => {
  for (const id of ['sp_pop_totl', 'ny_gdp_mktp_cd', 'mount']) { const q = []; for (let k = 0; k < 20; k++) { const c = hilo.chain(id, 'en').items; assert.equal(c.length, 11); c.slice(1).forEach((x, i) => { assert.notEqual(x.v, c[i].v); q.push(Math.max(x.v, c[i].v) / Math.min(x.v, c[i].v)); }); } q.sort((a, b) => a - b); assert.ok(q[q.length >> 1] < 1.8, id); assert.ok(q[Math.floor(q.length * 0.9)] < 3, id); }
});
test('one press starts a game, the next question comes by itself, Hold stops it', () => clock(go => {
  const e = mk([['game-gk', 3]]); assert.equal(e.autoSec(), 0); e.auto = 5; assert.equal(e.autoSec(), 5); e.startEvening(); e.nextStep(); assert.equal(e.g.phase, 'playing'); let r = e.g.round; go(6000);
  for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { optionIndex: r.correctIndex }); until(e, go, () => e.g.phase === 'revealed'); assert.ok(r.autoContinueAt); until(e, go, () => e.g.round !== r); r = e.g.round; assert.equal(e.g.phase, 'playing'); go(6000);
  for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { optionIndex: 0 }); until(e, go, () => e.g.phase === 'revealed'); e.holdRound(); for (let i = 0; i < 300; i++) e.tick(go(100)); assert.equal(e.g.round, r); assert.equal(view(e, 'host').round.held, true); e.nextStep({ byHost: true }); assert.equal(e.g.phase, 'playing');
  e.setSettings({ autoContinueSec: 0 }); assert.equal(e.autoSec(), 0, '0 switches it off');
}));
test('writing and drawing: the answers appear one after the other, voting opens and ends by itself', () => { for (const g of ['game-quip', 'game-draw', 'game-cards', 'game-art']) clock(go => {
  const e = mk([[g, 1]]); e.auto = 5; e.startEvening(); e.nextStep(); assert.equal(e.g.phase, 'playing', g); const r = e.g.round; go(6000); for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), r.draw ? { image: PNG } : { text: 'joke ' + i }); until(e, go, () => e.g.phase === 'closed' || r.quip || r.bluff); if (e.g.phase === 'playing') until(e, go, () => e.g.phase === 'closed');
  assert.equal(view(e, 'host').round.alone, true, g);
  if (r.bluff) { for (let i = 0; i < 4; i++) e.bluffVote(id(e, i), { id: r.bluff.opts.find(o => o.truth).id }); }
  else { until(e, go, () => r.quip?.stage === 'vote'); for (let i = 0; i < 4; i++) { const no = e.votingBlocked(r, id(e, i)), can = r.quip.order.filter(x => !no.has(x)); e.quipVote(id(e, i), { picks: can.slice(0, e.votesNeeded(r, can.length)) }); } }
  until(e, go, () => e.g.phase === 'revealed', 60); e.nextStep();
}); });
test('nobody votes: after a while it goes on anyway; with Hold it waits for the game master', () => clock(go => {
  const e = mk([['game-quip', 2]]); e.auto = 5; e.startEvening(); e.nextStep(); let r = e.g.round; go(6000); for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { text: 'joke ' + i }); until(e, go, () => r.quip?.stage === 'vote'); until(e, go, () => e.g.phase === 'revealed', 950);
  e.nextStep(); r = e.g.round; if (e.g.phase === 'ready') e.startRound(); go(6000); for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { text: 'joke ' + i }); until(e, go, () => e.g.phase === 'closed'); e.holdRound(); for (let i = 0; i < 400; i++) e.tick(go(100)); assert.equal(e.g.phase, 'closed'); assert.equal(view(e, 'host').round.alone, false); e.revealRound();
}));
test('an empty phone holds nobody up after ten seconds, and keeps its points', () => clock(go => {
  const e = mk([['game-gk', 2], ['game-hilo', 1]]); e.startEvening(); e.nextStep(); e.startRound(); const r = e.g.round; go(6000); e.submitAnswer(id(e, 3), { optionIndex: r.correctIndex }); const pts = () => e.finalRows().find(x => x.id === id(e, 3)).score;
  e.setConnected(id(e, 2), false); e.submitAnswer(id(e, 0), { optionIndex: 0 }); e.submitAnswer(id(e, 1), { optionIndex: 0 }); assert.equal(e.everyoneDone(), false, 'a short break is not an empty battery'); go(10500); assert.equal(e.everyoneDone(), true); until(e, go, () => e.g.phase !== 'playing', 60);
  const had = pts(); e.setConnected(id(e, 3), false); e.setConnected(id(e, 3), true); assert.equal(pts(), had); assert.ok(!e.away(e.g.players[3])); assert.ok(e.away(e.g.players[2])); e.setConnected(id(e, 2), true); assert.ok(!e.away(e.g.players[2]));
  for (const p of e.g.players) e.setConnected(p.id, false); go(20000); e.revealRound(); e.nextStep(); e.startRound(); go(6000); assert.equal(e.everyoneDone(), false, 'nobody there: nothing ends by itself');
}));
test('the shapes: an exact copy is 100, a circle is little, nothing is 0; every one can be drawn', () => {
  assert.ok(S.LIST.length >= 100); const all = S.LIST.map(x => x.id || x); for (const k of all) { const L = S.shape(k); assert.ok(L.length && L[0].length > 1, k); assert.ok(S.compare(L, k).score >= 97, k); } assert.equal(S.compare([], all[0]).score, 0); const c = [Array.from({ length: 40 }, (_, i) => [500 + 300 * Math.cos(i / 6.2), 500 + 300 * Math.sin(i / 6.2)])], v = all.map(k => S.compare(c, k).score).sort((a, b) => a - b); assert.ok(v[v.length >> 1] < 40);
  assert.ok(S.compare(S.shape('c-IT').map(l => l.map(([x, y]) => [x * 0.3 + 40, y * 0.3 + 500])), 'c-IT').score >= 95, 'small and in the corner is just as good');
});
test('From memory: five seconds, then everybody draws, nobody can peek', () => clock(go => {
  const e = mk([['game-memory', 1]], 3); e.auto = 5; e.startEvening(); e.nextStep(); const r = e.g.round, me = id(e, 0); go(Math.max(0, r.startAt - Date.now()) + 100); e.tick(Date.now()); assert.equal(r.party.stage, 'look'); assert.ok(view(e).round.party.shape); assert.equal(view(e, 'player', { playerId: me }).round.party.shape, undefined);
  until(e, go, () => r.party.stage === 'draw'); assert.equal(view(e).round.party.shape, undefined); e.submitAnswer(me, { party: { lines: S.shape(r.party.shape), done: true } }); e.submitAnswer(id(e, 1), { party: { lines: [[[0, 0], [900, 900]]], done: true } }); e.setConnected(id(e, 2), false); until(e, go, () => e.g.phase === 'revealed', 400);
  const p = Object.fromEntries(e.finalRows().map(x => [x.id, x.score])); assert.ok(p[me] >= 97 && p[me] > p[id(e, 1)], JSON.stringify([p, me, r.party.shape]));
}));
test('the games on trial: only with the password, they run to the end and leave nothing behind', () => { for (const game of ['species', 'water', 'witness']) clock(go => {
  const e = mk([['game-gk', 1]], 2); assert.throws(() => e.labGame({ pass: '0000', game }), /Wrong password/); assert.ok(!e.lib.playlists.some(p => /lab|species|water|witness/.test(p.id))); e.passOnly = () => {}; const pass = '';
  const n = e.g.players.length; e.labGame({ pass, game }); assert.ok(e.g.lab); let k = 0; while (e.g.lab && k++ < 9000) { if (e.g.phase === 'intro') e.nextStep(); if (e.g.phase === 'ready') e.startRound(); if (e.g.phase === 'revealed') { for (const role of ['display', 'host', 'player']) assert.ok(!/NaN/.test(JSON.stringify(view(e, role, { playerId: id(e, 0) })))); e.nextStep(); } e.tick(go(200)); }
  assert.equal(e.g.lab, null, game); assert.equal(e.g.phase, 'lobby'); assert.equal(e.g.players.length, n); assert.equal(e.g.ledger.length, 0);
}); });
test('an old library gets the new questions once, a number the game master chose stays', () => {
  const e = mk([['game-gk', 1]]), lib = e.lib, L = lib.playlists.find(p => p.id === 'game-lying'); lib.items.push({ id: 'w-1', kind: 'choice', prompt: 'x', options: ['a', 'b'], correctIndex: 0 }); L.itemIds.push('w-1'); lib.gameOrder = lib.gameOrder.filter(x => x !== 'game-memory'); e.g.settings.autoContinueSec = 0; delete lib.contentV26; e.syncSeed();
  assert.ok(!lib.items.some(i => i.id === 'w-1')); assert.ok(!L.itemIds.includes('w-1')); assert.ok(lib.gameOrder.includes('game-memory')); assert.equal(e.g.settings.autoContinueSec, undefined); e.setSettings({ autoContinueSec: 12 }); e.syncSeed(); assert.equal(e.g.settings.autoContinueSec, 12);
});
test('George: the funny games have lines of their own, and he remembers what he has said', () => {
  const T = require('../lib/show-lines.json'); for (const k of ['flop', 'level', 'novote', 'slide', 'fool', 'truth', 'split', 'herd', 'alone', 'paint', 'scrawl']) assert.ok(T[`x-${k}-1`], k);
  const e = mk([['game-majority', 1]], 4); e.shows = true; e.startEvening(); for (let i = 0; i < 6 && e.g.phase !== 'ready'; i++) e.nextStep(); e.startRound(); const r = e.g.round; r.startAt = Date.now() - 6000; for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { optionIndex: 0 }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); assert.deepEqual(e.funNews(r).slice(0, 1), ['herd']); assert.ok(Object.keys(e.lib.said || {}).length > 0);
});
