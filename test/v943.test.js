// v0.9.43: at least 250 rounds per game, 1,000+ questions per language with levels, letters at the end of Guess the country, pictures that load by themselves.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { findCountries } = require('../lib/answers');
const mk = (names = ['Anna', 'Ben']) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-943-'))), () => {}); e.syncSeed(); for (const name of names) e.join({ name }); return e; };
const P = (e, n) => e.g.players.find(p => p.name === n).id, L = ['en', 'de', 'sv'];

test('every game has at least 250 rounds in every language; general knowledge 1,000 or more', () => {
  const e = mk(), n = (id, l) => e.availableIds(e.lib.playlists.find(p => p.id === id), l).length;
  for (const l of L) {
    for (const g of ['countries', 'anagram', 'emoji', 'lying', 'intruder', 'first', 'flash', 'sound', 'doodle', 'timeline', 'art', 'map', 'cards', 'majority', 'quip', 'draw']) assert.ok(n('game-' + g, l) >= 250, `${g} ${l} ${n('game-' + g, l)}`);
    assert.equal(n('game-hilo', l), 78);   // a new row of 15 every time
    assert.ok(n('game-gk', l) >= 1000, 'gk ' + l); assert.equal(n('game-outline', l), 171);
  }
  assert.ok(n('game-gk', 'en') >= 1700);
});
test('questions: four different answers, three levels, no question twice, adult sentences are on', () => {
  const e = mk(), gk = e.lib.playlists.find(p => p.id === 'game-gk'); assert.ok(e.g.settings.adultCards);
  for (const l of L) {
    const seen = new Set(), levels = { 1: 0, 2: 0, 3: 0 };
    for (const id of e.availableIds(gk, l)) { const it = e.item(id), o = l === 'en' ? it.options : (it.i18n?.[l]?.options || it.options), q = l === 'en' ? it.prompt : (it.i18n?.[l]?.prompt || it.prompt); assert.equal(o.length, 4, id); assert.equal(new Set(o.map(x => x.toLowerCase())).size, 4, id + ' ' + o); assert.ok(!seen.has(q), 'twice: ' + q); seen.add(q); levels[it.level]++; }
    assert.ok(levels[1] >= 180 && levels[2] >= 200 && levels[3] >= 100, l + JSON.stringify(levels));
  }
});
test('country lists: every country name is understood, in every language', () => {
  const e = mk();
  for (const it of e.lib.items.filter(i => i.kind === 'list' && i.country)) for (const x of [it, it.i18n.de, it.i18n.sv]) for (const c of x.answer.split(', ')) assert.equal(findCountries(c).size, 1, it.id + ' ' + c);
});
test('an evening of general knowledge: easy first, some hard ones last; no topic twice', () => {
  const e = mk();
  for (let k = 0; k < 8; k++) {
    const gk = e.drawRounds(e.lib.playlists.find(p => p.id === 'game-gk').itemIds, 10).map(id => e.item(id).level); assert.deepEqual(gk, [1, 1, 1, 1, 2, 2, 2, 2, 3, 3]);
    for (const g of ['game-hilo', 'game-sound']) { const x = e.drawRounds(e.lib.playlists.find(p => p.id === g).itemIds, 8).map(id => e.item(id).group); assert.ok(x.every(Boolean)); assert.equal(new Set(x).size, 8, x.join()); }
  }
});
test('guess the country: after the last picture the name comes letter by letter, then the round ends; nothing leaks before', () => {
  const e = mk(); e.g.settings.hostBlind = true; e.loadItem('co-GB'); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round, T = r.startAt, base = r.letters.base; e.submitAnswer(P(e, 'Anna'), { text: 'UK' }, T + 1000);
  const see = role => viewFor(e, role, { playerId: P(e, 'Ben') }, {}).round, n = x => (x.letters || []).filter(c => c !== '_' && c !== ' ').length;
  assert.equal(r.answer, 'United Kingdom'); assert.ok(Math.abs(r.scoring.timeLimitSec - base - 2 * 13) < .01);
  e.tick(T + (base - 1) * 1000); for (const role of ['display', 'player', 'host']) { const v = see(role); assert.equal(v.letters, undefined, role); assert.equal(v.outlineSec, base); assert.ok(!JSON.stringify(v).includes('Kingdom'), role); }
  e.tick(T + base * 1000 + 10); let v = see('display'); assert.equal(n(v), 1); assert.equal(v.letters[0], 'U'); assert.equal(v.letters[6], ' ', 'the gap between the words is visible'); assert.equal(v.letters.length, 14);
  e.tick(T + (base + 2 * 6 + .1) * 1000); v = see('display'); assert.equal(n(v), 7); assert.ok(!JSON.stringify(v).includes('Kingdom'));
  assert.equal(e.g.phase, 'playing'); e.tick(T + (r.scoring.timeLimitSec - .1) * 1000); assert.equal(n(see('display')), 13);
  e.tick(T + r.scoring.timeLimitSec * 1000 + 5); assert.notEqual(e.g.phase, 'playing');
});
test('guess the country: when everybody knows it, the round ends without the letters', () => {
  const e = mk(); e.g.settings.changeGraceSec = 0; e.loadItem('co-SE'); e.updateRound({ countdownSec: 0 }); e.startRound(); const T = e.g.round.startAt;
  for (const p of ['Anna', 'Ben']) e.submitAnswer(P(e, p), { text: 'Schweden' }, T + 2000); for (let i = 0; i < 40 && e.g.phase === 'playing'; i++) e.tick(T + 2000 + i * 250); assert.notEqual(e.g.phase, 'playing'); assert.equal(e.g.round.letters.n, 0);
});
test('an older library gets everything once, own questions and played rounds stay', () => {
  const e = mk(), lib = e.lib, total = lib.items.length; lib.items.push({ id: 'mine', kind: 'text', title: 'Mine', tags: [], prompt: 'x', answer: 'y' }); lib.playlists.find(p => p.id === 'game-gk').itemIds.push('mine', 'tq-en-3'); lib.played = { 'co-SE': 5 };
  lib.items = lib.items.filter(i => !/^(co-VE|to-\d+|art-(1[4-9]|2)\d\d?)$/.test(i.id)); lib.items.push({ id: 'co-GL', kind: 'text', title: 'Greenland', tags: [], prompt: 'x', answer: 'Greenland' }); lib.items.find(i => i.id === 'sn-1').variants = []; e.g.settings.adultCards = false; delete lib.contentV10;
  e.syncSeed(); assert.equal(lib.items.length, total + 1); assert.ok(e.item('mine') && e.item('co-VE') && e.item('to-1') && !e.item('co-GL')); assert.ok(e.item('sn-1').variants.length); assert.ok(e.g.settings.adultCards); assert.equal(lib.played['co-SE'], 5); assert.match(lib.playlists.find(p => p.id === 'game-outline').rules, /letter by letter/);
  e.setSettings({ adultCards: false }); e.syncSeed(); assert.equal(e.g.settings.adultCards, false, 'the choice of the host stays'); for (const p of lib.playlists) for (const id of p.itemIds) assert.ok(e.item(id), p.id + ' ' + id);
});
test('blurry reveal: about 350 pictures; only the missing ones are fetched, a deleted one stays deleted, too fast = slow down', async () => {
  const { CATEGORIES, fetchPictures, idOf } = require('../lib/pictures'), cats = Object.keys(CATEGORIES), all = cats.flatMap(c => CATEGORIES[c].list); assert.ok(all.length >= 340); assert.equal(new Set(all.map(a => idOf(a[0]))).size, all.length); for (const a of all) assert.ok(a.length === 4 && a.every(Boolean));
  let busy = 1, loads = 0; const mock = async u => { const s = String(u); if (s.includes('api.php')) { const pages = {}; new URL(s).searchParams.get('titles').split('|').forEach((t, i) => { pages[i] = { title: t, pageimage: t === 'Pizza' ? 'x.svg' : 'x.jpg', thumbnail: { source: 'https://u.test/' + i, width: 960, height: 600 } }; }); return { ok: true, json: async () => ({ query: { pages } }) }; } if (busy-- > 0) return { ok: false, status: 429, headers: new Map([['retry-after', '0.01']]) }; loads++; return { ok: true, arrayBuffer: async () => Buffer.alloc(20000, 1) }; };
  const e = mk(), get = async () => { const got = await fetchPictures(['food'], mock, { skip: a => e.hasPicture(a) || (e.lib.picturesDone || []).includes(a) }); got.rows.forEach((r, i) => { r.mediaId = e.addMedia({ id: 'm' + i + Math.random(), url: '/uploads/x.jpg', type: 'image', name: 'x' }).id; }); return e.importPictureItems(got.rows, got.useless).added; };
  assert.equal(await get(), 39); assert.equal(loads, 39); const it = e.item('pic-sushi'); assert.equal(it.options.length, 4); assert.equal(it.options[it.correctIndex], 'Sushi'); assert.equal(new Set(it.i18n.sv.options).size, 4);
  e.deleteItem('pic-sushi'); assert.equal(await get(), 0); assert.ok(!e.item('pic-sushi')); assert.equal(e.lib.playlists.find(p => p.id === 'game-blur').itemIds.length, 38);
});
test('guess the country: the phone does not tell whether it is right, every answer can be changed, and the round ends when all have answered', () => {
  const e = mk(); e.g.settings.changeGraceSec = 0; e.loadItem('co-NO'); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round, T = r.startAt, me = n => viewFor(e, 'player', { playerId: P(e, n) }, {}).round;
  e.submitAnswer(P(e, 'Anna'), { text: 'Sweden' }, T + 1000); assert.equal(me('Anna').myAnswers[0].status, 'received'); assert.ok(me('Anna').canAnswer); assert.deepEqual(viewFor(e, 'display', {}, {}).round.answeredIds, [P(e, 'Anna')]);
  e.submitAnswer(P(e, 'Anna'), { text: 'Norway' }, T + 2000); assert.equal(me('Anna').myAnswers[0].status, 'received'); assert.ok(me('Anna').canAnswer); assert.equal(e.g.phase, 'playing');
  e.submitAnswer(P(e, 'Ben'), { text: 'Finland' }, T + 3000); assert.equal(e.g.phase, 'closed'); assert.deepEqual(['Anna', 'Ben'].map(n => r.answers.filter(a => a.playerId === P(e, n)).pop().status), ['correct', 'incorrect']);
});
