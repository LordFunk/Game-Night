// The expedition cut from paper: souvenirs on the backpacks, every sign in a film can be drawn, every film has its joke
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = (n = 4) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-v120-'))), () => {}); e.syncSeed(); for (let i = 0; i < n; i++) e.join({ name: 'P' + i }); for (const p of e.g.players) p.connected = true; return e; };
const src = f => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', f), 'utf8');
test('souvenirs: for what happened in the last game, at most two at a time and three each, never the same twice', () => {
  const e = mk(), ids = e.g.players.map(p => p.id), A = [{ playerId: ids[0], status: 'correct', elapsedMs: 19200 }, { playerId: ids[1], status: 'incorrect', elapsedMs: 900 }, { playerId: ids[2], status: 'correct', elapsedMs: 6000, extra: { gamble: true } }, { playerId: ids[3], status: 'correct', elapsedMs: 5000 }];
  e.g.rounds.push({ no: 1, gameKey: 'k', kind: 'choice', snap: { no: 1, kind: 'choice', scoring: { timeLimitSec: 20 }, answers: A } }); const walk = ids.map((id, i) => ({ id, rank: i + 1, up: 0, gain: 100 - i * 10 })), all = new Set();
  for (let i = 0; i < 12; i++) { const G = e.souvenirs(walk, 'k', i === 3 ? { id: ids[3], to: ids[0] } : null); assert.ok(G.length <= 2); assert.equal(new Set(G.map(x => x.id)).size, G.length); G.forEach(x => all.add(x.k)); if (i === 2) assert.ok(ids.every(id => e.g.things[id]?.length >= 1), 'everybody has one after three walks'); }
  for (const id of ids) { const L = e.g.things[id]; assert.ok(L.length <= 3); assert.equal(new Set(L).size, L.length); } for (const k of ['tortoise', 'leaf', 'dice']) assert.ok(all.has(k), k); for (const k of all) assert.match(src('paper.js'), new RegExp(`\\n  ${k}: \\(x, c\\)`));
  const v = viewFor(e, 'display', {}, {}).players.find(p => p.id === ids[0]); assert.deepEqual(v.things, e.g.things[ids[0]]); assert.equal(viewFor(e, 'player', { playerId: ids[0] }, {}).players[0].things, undefined);
});
test('souvenirs: nothing breaks without rounds, with teams or with old games', () => {
  const e = mk(); assert.deepEqual(e.souvenirs([], 'x', null), []); const real = new Set(e.g.players.map(p => p.id)), G = e.souvenirs([{ id: 'nobody', rank: 1, up: -3, gain: 50 }], 'x', { id: 'a', to: 'b' }); assert.ok(G.every(x => real.has(x.id))); delete e.g.things; delete e.g.ranks; delete e.g.walks; assert.ok(Array.isArray(e.souvenirs([{ id: [...real][0], rank: 1, gain: 0 }], 'x', null)));
});
test('every film of the expedition has a joke or an animal of its own', () => {
  const films = [...src('scenes.js').matchAll(/^ {2}(\w+)\(d\)/gm)].map(m => m[1]), jokes = [...src('scenes-jokes.js').matchAll(/^ {2}(\w+)\(d\)/gm)].map(m => m[1]); assert.ok(films.length >= 25); for (const f of films) assert.ok(jokes.includes(f), f);
});
test('snowballs: only where snow lies and never during a game', () => {
  const e = mk(3), g = e.g, [a, b] = g.players.map(p => p.id), set = (phase, show, n = 8) => { g.phase = phase; g.evening = { queue: Array.from({ length: n }, (_, i) => ({ key: 'k' + i, playlistId: 'game-gk', itemIds: ['x'] })), gi: 0, show }; }, sh = (done, stage = 'trail') => ({ stage, done, walk: [], lines: [], until: Date.now() + 1000 });
  for (const ph of ['lobby', 'ready', 'playing', 'paused', 'closed', 'revealed']) { set(ph, null); assert.equal(e.snowNow(), false, ph); } set('intro', null); assert.equal(e.snowNow(), false); set('intro', sh(1)); assert.equal(e.snowNow(), false); assert.throws(() => e.throwSnow(a, { to: b }), /no snow/); set('intro', sh(6, 'table')); assert.equal(e.snowNow(), false);
  for (const st of ['trail', 'reins', 'tied']) { set('intro', sh(6, st)); assert.equal(e.snowNow(), true); } assert.equal(viewFor(e, 'player', { playerId: a }, {}).snow, true);
  set('intro', sh(6)); const S = g.evening.show, first = S.until, t = Date.now(); assert.deepEqual(e.throwSnow(a, { to: b }, t), { from: a, to: b }); assert.equal(e.throwSnow(a, { to: b }, t + 300), null); assert.ok(S.until > first); for (let i = 1; i < 30; i++) e.throwSnow(a, { to: b }, t + i * 1100); assert.equal(S.until, first + 8000); clearTimeout(e._showT);
  assert.throws(() => e.throwSnow(a, { to: a }), /somebody else/); assert.throws(() => e.throwSnow(a, { to: 'x' }), /somebody else/);
  for (const [st, ok] of [['offer', true], ['intro', true], ['count', false], ['ask', false], ['show', false], ['over', false]]) { g.phase = 'finale'; g.finale = { stage: st, ents: [] }; assert.equal(e.snowNow(), ok, st); }
  const rule = src('paper-land.js').match(/export const landAt = \(done, camps\) => (.+?);?\n/)[1], landAt = new Function('done', 'camps', rule.startsWith('{') ? rule.slice(1, rule.lastIndexOf('}')) : 'return ' + rule); for (let c = 1; c < 16; c++) for (let d = 0; d <= c; d++) assert.equal(e.snowAt(d, c), ['snow', 'high'].includes(landAt(d, c)), `${d}/${c}`);
});
test('a heap of snow: four or five hits in seven seconds, and never from one person alone', () => {
  const m = src('snow.js').match(/export const (pileNeed = .+?), BURIED/)[1], { pileNeed, isBuried } = new Function(`const ${m}; return { pileNeed, isBuried };`)(), H = (n, who, gap = 1) => Array.from({ length: n }, (_, i) => ({ from: who[i % who.length], t: i * gap }));
  assert.equal(pileNeed(3), 4); assert.equal(pileNeed(9), 5); assert.ok(isBuried(H(5, ['a', 'b']), 4, 8)); assert.ok(!isBuried(H(4, ['a', 'b']), 3, 8)); assert.ok(isBuried(H(4, ['a', 'b']), 3, 4)); assert.ok(!isBuried(H(9, ['a'], 0.5), 4, 8)); assert.ok(!isBuried(H(5, ['a', 'b'], 3), 12, 8));
});
