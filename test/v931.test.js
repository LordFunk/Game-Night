// Pin it on the map, Guess the country, Higher or lower, Fill in the blank
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const geo = require('../lib/geo'), hilo = require('../lib/hilo');
function mk(n = 3) {
  const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-931-'))), e = new Engine(store, () => {});
  const ps = ['Anna', 'Bo', 'Cecilia', 'Dag'].slice(0, n).map(name => e.join({ name })); return { e, store, ps, id: i => ps[i].playerId };
}
const open = (e, itemId) => { e.loadItem(itemId); e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; };
const see = (e, role, pid) => viewFor(e, role, { playerId: pid }, { displays: 0 }).round;
const all = (e, pid) => JSON.stringify([see(e, 'display'), see(e, 'player', pid), see(e, 'host')]);

test('map: distances, points per map, longitudes across the date line', () => {
  assert.ok(Math.abs(geo.km({ lat: 59.33, lon: 18.07 }, { lat: 48.21, lon: 16.37 }) - 1242) < 15);   // Stockholm - Vienna
  assert.ok(geo.km({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 }) < 112);
  assert.deepEqual([0, 150, 151, 5500, 5501].map(d => geo.pointsFor(d, 'W')), [10, 10, 9, 1, 0]);
  assert.deepEqual([50, 51, 1600, 1601].map(d => geo.pointsFor(d, 'E')), [10, 9, 1, 0]);
});
test('map: a round from pins to points; the place never leaks; pins can be moved', () => {
  const { e, id } = mk(3), r = open(e, 'pn-1'), { lat, lon } = r.pin;
  assert.throws(() => e.submitAnswer(id(0), {}), /Tap on the map/); assert.throws(() => e.submitAnswer(id(0), { lat: 99, lon: 0 }), /Tap on the map/);
  e.submitAnswer(id(0), { lat: 0, lon: 0 }); e.submitAnswer(id(0), { lat, lon }); e.submitAnswer(id(1), { lat: lat - 10, lon: lon + 360 });
  const seen = all(e, id(1)); assert.ok(!seen.includes('"pin":{"lat":' + lat + ',"lon":' + lon + ',"scope"')); assert.ok(!seen.includes('"cc"')); assert.ok(!/"km":\d/.test(seen));
  assert.equal(r.answers.filter(a => a.status !== 'voided').length, 2);
  e.closeRound(); e.revealRound(); const v = see(e, 'player', id(0)), a = v.results.find(x => x.playerId === id(0)), b = v.results.find(x => x.playerId === id(1));
  assert.equal(a.points, 10); assert.equal(a.rank, 1); assert.ok(Math.abs(b.km - 1112) < 3); assert.equal(b.rank, 2); assert.equal(v.pin.cc, r.pin.cc);
});
test('map: every place is on the map it is asked on', () => {
  const { e } = mk(1), L = e.lib.items.filter(i => i.kind === 'pin'); assert.equal(L.length, 158);
  for (const i of L) { const [la, lo] = i.answer.split(',').map(Number); assert.ok(la > -57 && la < 81, i.title); if (i.scope === 'E') assert.ok(la > 34 && la < 71.4 && lo > -25 && lo < 42, i.title); assert.ok(fs.existsSync(path.join(__dirname, '../public/flags', i.cc.toLowerCase() + '.svg')), i.cc); }
});
test('guess the country: outline exists, names in three languages count, the name does not leak', () => {
  const { e, id } = mk(4), map = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/map.json'))), L = e.lib.items.filter(i => Number.isInteger(i.outline)); assert.equal(L.length, 135);
  for (const i of L) { assert.equal('co-' + map.c[i.outline][0], i.id); assert.ok(map.q[i.outline][1].length); assert.ok(fs.existsSync(path.join(__dirname, '../public/flags', i.id.slice(3).toLowerCase() + '.svg')), i.id); }
  const r = open(e, 'co-BY'); assert.equal(r.mediaUrl.split('#')[0], '/map.json'); assert.ok(!/Belarus|co-BY|"BY"/.test(all(e, id(0))));
  ['Weißrussland', 'belarus', 'Vitryssland', 'Russland'].forEach((t, i) => e.submitAnswer(id(i), { text: t })); e.closeRound();
  assert.deepEqual([0, 1, 2, 3].map(i => r.answers.find(a => a.playerId === id(i) && a.status !== 'voided').status), ['correct', 'correct', 'correct', 'incorrect']);
});
test('guess the country: every name is accepted in every language', () => {
  const { e, id } = mk(3);
  for (const l of ['en', 'de', 'sv']) { e.setSettings({ lang: l }); for (const i of e.lib.items.filter(x => Number.isInteger(x.outline))) { const r = open(e, i.id); e.submitAnswer(id(0), { text: r.answer }); e.closeRound(); assert.equal(r.answers.at(-1).status, 'correct', l + ' ' + r.answer); e.revealRound(); } }
});
test('higher or lower: chains are long, fair and never have two equal neighbours', () => {
  assert.equal(hilo.SETS.length, 25);
  for (const s of hilo.SETS) for (let k = 0; k < 20; k++) { const c = hilo.chain(s.id, 'sv'); assert.equal(c.items.length, 11, s.id); c.items.forEach((x, i) => { if (i) assert.notEqual(x.v, c.items[i - 1].v, s.id); assert.ok(x.cc || x.name); }); assert.equal(new Set(c.items.map(x => x.cc || x.name)).size, 11); }
});
test('higher or lower: wrong or no answer = out, last one standing ends the chain, points = right answers', () => {
  const { e, id } = mk(3), r = open(e, 'hl-' + hilo.SETS[0].id), h = r.hilo, up = () => h.items[h.i + 1].v > h.items[h.i].v; r.startAt = Date.now() - 1;
  assert.equal(see(e, 'player', id(0)).hilo.b.v, undefined); assert.equal(see(e, 'host').hilo.b.v, undefined);
  for (const i of [0, 1, 2]) e.submitAnswer(id(i), { up: up() }); e.submitAnswer(id(0), { up: !up() }); e.submitAnswer(id(0), { up: up() });   // changed twice
  e.hiloTick(Date.now()); assert.equal(h.stage, 'ask', 'waits a moment so that a pick can be changed'); e.hiloTick(Date.now() + 1000); assert.equal(h.stage, 'show'); assert.equal(h.alive.length, 3);
  assert.equal(see(e, 'player', id(0)).hilo.b.v, h.items[1].v); assert.throws(() => e.submitAnswer(id(0), { up: true }), /Too late/);
  e.hiloTick(h.until); assert.equal(h.i, 1); e.submitAnswer(id(0), { up: up() }); e.submitAnswer(id(1), { up: !up() });   // Cecilia sleeps
  e.hiloTick(h.until); assert.deepEqual(h.alive, [id(0)]); assert.equal(h.out[id(2)], 2); assert.throws(() => e.submitAnswer(id(1), { up: true }), /You are out/);
  e.hiloTick(h.until); assert.equal(e.g.phase, 'closed'); assert.deepEqual([0, 1, 2].map(i => r.answers.find(a => a.playerId === id(i)).points), [2, 1, 1]);
  e.revealRound(); assert.equal(see(e, 'display').results.find(a => a.alive).playerId, id(0));
});
test('higher or lower: pause stops the clock; it survives a restart', () => {
  const { e, id, store } = mk(2), r = open(e, 'hl-' + hilo.SETS[3].id), left = r.hilo.until; e.pauseRound(); r.pausedAt -= 5000; assert.throws(() => e.submitAnswer(id(0), { up: true })); e.resumeRound(); assert.ok(r.hilo.until - left >= 5000);
  store.state = JSON.parse(JSON.stringify(store.state)); const e2 = new Engine(store, () => {}); if (e2.g.phase === 'paused') e2.resumeRound(); e2.g.round.startAt = Date.now() - 1; e2.submitAnswer(id(0), { up: true }); e2.submitAnswer(id(1), { up: true }); e2.hiloTick(e2.g.round.hilo.until); assert.equal(e2.g.round.hilo.stage, 'show');
});
test('fill in the blank: hands of seven, no card twice, only own cards, played cards are replaced', () => {
  const { e, ps, id } = mk(4), r = open(e, 'fb-1'), H = () => Object.values(e.g.hands); assert.ok(H().every(h => h.length === 7)); assert.equal(new Set(H().flat()).size, 28);
  assert.equal(see(e, 'player', id(0)).hand.length, 7); assert.ok(!JSON.stringify([see(e, 'display'), see(e, 'host')]).includes('"hand"'));
  assert.throws(() => e.submitAnswer(id(0), { card: e.g.hands[id(1)][0] }), /your cards/); assert.throws(() => e.submitAnswer(id(0), { text: 'free text' }), /your cards/);
  const c = e.g.hands[id(0)][0], old = [...e.g.hands[id(1)]]; e.submitAnswer(id(0), { card: e.g.hands[id(0)][1] }); e.submitAnswer(id(0), { card: c });
  assert.throws(() => e.swapHand(id(0)), /already played/); e.swapHand(id(1)); assert.ok(!e.g.hands[id(1)].some(x => old.includes(x))); assert.throws(() => e.swapHand(id(1)), /once per game/);
  e.submitAnswer(id(1), { card: e.g.hands[id(1)][0] }); const late = e.join({ name: 'Late' }); assert.equal(e.g.hands[late.playerId].length, 7);
  e.closeRound(); assert.equal(e.g.hands[id(0)].length, 6); assert.ok(!e.g.hands[id(0)].includes(c)); assert.equal(r.answers.filter(a => a.status === 'quip').length, 2);
  e.quipNext(); assert.equal(see(e, 'display').quip.items[0].text.length > 0, true);
});
test('fill in the blank: adult cards only when switched on; own cards are mixed in; bots play', () => {
  const { e, id } = mk(2), A = require('../lib/cards-answers.json'), pl = e.lib.playlists.find(p => p.id === 'game-cards'), adult = () => e.cardIds().filter(c => c[0] === 'c' && A[+c.slice(1)].a).length;
  assert.equal(adult(), 0); assert.equal(e.availableIds(pl).length, 45); e.setSettings({ adultCards: true }); assert.equal(adult(), 60); assert.equal(e.availableIds(pl).length, 65);
  e.setOwnCards('Uncle Bob\n\n Uncle Bob \nThe boat trip'); assert.deepEqual(e.lib.ownCards, ['Uncle Bob', 'The boat trip']); assert.equal(e.cardText('o1'), 'The boat trip'); assert.ok(e.cardIds().includes('o0'));
  open(e, 'fb-2'); assert.equal(e.g.hands[id(0)].length, 7); e.setSettings({ adultCards: false }); assert.equal(e.g.hands[id(0)].length, 7);
  for (const p of e.lib.items.filter(i => i.cards)) for (const t of [p.prompt, p.i18n.de.prompt, p.i18n.sv.prompt]) assert.equal(t.split('____').length, 2, t);
});
test('upgrade from 0.9.30: the four games arrive once and own changes stay', () => {
  const { store, e } = mk(1), lib = e.lib; lib.items = lib.items.filter(i => !/^(pn|co|hl|fb)-/.test(i.id)); lib.playlists = lib.playlists.filter(p => !['game-map', 'game-outline', 'game-hilo', 'game-cards'].includes(p.id)); lib.playlists[0].roundsToPlay = 2; delete lib.contentV7;
  store.save?.(); const e2 = new Engine(store, () => {}); e2.syncSeed(); assert.ok(e2.lib.contentV7); assert.equal(e2.lib.playlists.find(p => p.id === 'game-map').itemIds.length, 158); assert.equal(e2.lib.playlists[0].roundsToPlay, 2);
});
test('map: the host can make an own place', () => {
  const { e } = mk(1); e.setSettings({ lang: 'sv' }); e.saveItem({ kind: 'pin', title: 'Stugan', answer: '57.7,14.1', scope: 'E', options: [], tags: '' });
  const i = e.lib.items.find(x => x.title === 'Stugan'); assert.equal(i.prompt, 'Var ligger Stugan?'); assert.equal(i.answer, '57.7, 14.1'); open(e, i.id); assert.equal(e.g.round.pin.scope, 'E');
  assert.throws(() => e.saveItem({ kind: 'pin', title: 'x', answer: '', options: [], tags: '' }), /Tap the right place/);
});
