'use strict';
// Write the answer: General knowledge without the four answers. Both games share their questions.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { ITEMS } = require('../lib/seed'), { LIST, baseId, typedItem, judgeTyped } = require('../lib/typed');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn107-'))), () => {}); e.syncSeed(); e.join({ name: 'Anna' }); e.join({ name: 'Ben' }); return e; };
const pl = (e, id) => e.lib.playlists.find(p => p.id === id), W = 'game-write', G = 'game-gk', by = new Map(ITEMS.map(i => [i.id, i])), judge = (id, t) => { const w = typedItem(by.get(id)); return judgeTyped(t, w).status; };
const start = (e, games, n = 5) => { for (const id of games) e.configureGame({ id, enabled: true, roundsToPlay: n }); e.startEvening({ gameIds: games }); };
const play = (e, text) => { e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; if (text) e.submitAnswer(e.g.players[0].id, { roundId: r.id, text: text(r) }); e.closeRound(); e.revealRound(); return r; };

test('every question in the list exists; every right answer counts and no wrong one does, in every language', () => {
  assert.ok(Object.keys(LIST).length > 2700);
  for (const id of Object.keys(LIST)) {
    const i = by.get(id), w = typedItem(i); assert.ok(w, id); assert.equal(w.options.length, 0); assert.ok(w.answer, id);
    for (const x of [i, ...Object.values(i.i18n || {})]) if (x.options) x.options.forEach((o, k) => assert.equal(judgeTyped(o, w).status === 'correct', k === i.correctIndex, `${id}: ${o}`));
  }
});
test('typing mistakes, other languages, surnames, articles', () => {
  for (const [id, good, bad] of [['gq-2', ['canberra', 'Canbera'], ['Sydney', '']], ['gq-3', ['Tansania', 'tanzanai'], ['Kenia', 'Kenya']], ['tq-en-869', ['einstein', 'Einstien'], ['Newton', 'Karl']], ['gq-1', ['die Wolga', 'the Volga river'], ['Donau']], ['tq-en-1115', ['Island', 'iceland'], ['Irland', 'Ireland']], ['tq-en-1429', ['stalagmites', 'Stalagmiten'], ['stalactites', 'Stalaktiten']], ['to-99', ['D', 'vitamin d'], ['C', 'Vitamin C']], ['tq-en-1606', ['voyager 1', 'Voyager one'], ['voyager 2']], ['tq-en-677', ['John Paul I', 'Johannes Paul 1'], ['John Paul II']]]) {
    for (const t of good) assert.equal(judge(id, t), 'correct', id + ' ' + t); for (const t of bad) assert.equal(judge(id, t), 'incorrect', id + ' ' + t);
  }
});
test('numbers: digits or words, but no typing mistakes', () => {
  for (const t of ['8', 'eight', 'acht', 'åtta', '8 legs']) assert.equal(judge('gq-46', t), 'correct', t); for (const t of ['7', '6', '7 or 8', '88', 'spider']) assert.equal(judge('gq-46', t), 'incorrect', t);
  for (const t of ['1000000', '1.000.000', '1 000 000', 'eine Million', 'one million', 'en miljon']) assert.equal(judge('tq-en-1734', t), 'correct', t); assert.equal(judge('tq-en-1734', '1000'), 'incorrect');
  assert.equal(judge('tq-en-1312', 'hundertsechzehn'), 'correct');
});
test('played in one game = played in both, until it is moved back', () => {
  for (const [first, other] of [[W, G], [G, W]]) {
    const e = mk(); start(e, [first], 3); const n = e.availableIds(pl(e, other)).length; const ids = [];
    for (let k = 0; k < 3; k++) ids.push(baseId(play(e).itemId)); e.stopEvening();
    assert.ok(ids.every(id => e.lib.played[id])); const left = new Set(e.availableIds(pl(e, other)).map(baseId)); assert.ok(ids.every(id => !left.has(id))); if (first === W) assert.equal(n - left.size, 3);
    e.restorePlayed({ gameId: other }); const back = new Set(e.availableIds(pl(e, W)).map(baseId)); if (first === W) assert.ok(ids.every(id => back.has(id)));
    e.restorePlayed({}); assert.equal(Object.keys(e.lib.played).length, 0);
  }
});
test('one evening never asks the same question in both games, also not in the test round or as a spare one', () => {
  const e = mk(); for (let k = 0; k < 5; k++) { start(e, [G, W], 20); const q = e.g.evening.queue, all = q.flatMap(x => x.itemIds).map(baseId); assert.equal(q.length, 2); assert.equal(new Set(all).size, 40); const g = all.map(id => e.item(id).group).filter(Boolean); assert.equal(new Set(g).size, g.length); assert.ok(e.spareItems(q[1]).every(id => !all.includes(baseId(id)))); e.stopEvening(); }
});
test('a bad question is gone in both games', () => {
  const e = mk(); start(e, [W], 3); e.nextStep(); const id = e.g.round.itemId; assert.match(id, /^w:/); e.flagItem({ swap: true }); assert.notEqual(e.g.round.itemId, id); assert.ok(e.lib.flagged[baseId(id)]);
  for (const g of [G, W]) assert.ok(!e.availableIds(pl(e, g)).map(baseId).includes(baseId(id)));
});
test('a round: the players see no answers and nothing of the solution, points for a typed answer', () => {
  const e = mk(); start(e, [W], 3); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round, p = viewFor(e, 'player', { playerId: e.g.players[0].id }, {}), t = viewFor(e, 'display', {}, {});
  assert.equal(r.kind, 'text'); for (const v of [p, t]) { assert.equal(v.round.options?.length || 0, 0); assert.ok(!v.round.answer && !v.round.typed && !v.round.accepted); }
  e.submitAnswer(e.g.players[0].id, { roundId: r.id, text: r.answer.toLowerCase() }); e.submitAnswer(e.g.players[1].id, { roundId: r.id, text: r.typed.wrong[0] }); e.closeRound(); e.revealRound();
  const a = k => r.answers.find(x => x.playerId === e.g.players[k].id); assert.equal(a(0).status, 'correct'); assert.ok(a(0).points > 0); assert.equal(a(1).status, 'incorrect'); assert.equal(a(1).points, 0);
});
test('a question the host has changed leaves the new game; the game can be edited and keeps its questions', () => {
  const e = mk(), n = e.availableIds(pl(e, W)).length; assert.ok(n > 1400, String(n)); e.saveItem({ ...e.item('gq-2'), options: ['Sydney', 'Berlin', 'Rome', 'Paris'], correctIndex: 1 }); assert.equal(e.item('w:gq-2'), undefined); assert.equal(e.availableIds(pl(e, W)).length, n - 1);
  const p = pl(e, W); e.savePlaylist({ ...p, roundsToPlay: 7 }); assert.ok(pl(e, W).itemIds.length > 2700); assert.equal(pl(e, W).roundsToPlay, 7); e.deleteItem('gq-3'); assert.ok(!pl(e, W).itemIds.includes('w:gq-3'));
});
test('an older library gets the game right after General knowledge, switched on', () => {
  const e = mk(), lib = e.lib; lib.playlists = lib.playlists.filter(p => p.id !== W); lib.presets = lib.presets.filter(p => p.id !== 'preset-write'); lib.gameOrder = ['game-first', G, 'game-hilo']; delete lib.contentV20; e.syncSeed();
  assert.deepEqual(lib.gameOrder, ['game-first', G, W, 'game-hilo']); assert.ok(lib.presets.some(p => p.id === 'preset-write')); assert.notEqual(pl(e, W).enabled, false); e.configureGame({ id: W, enabled: false }); e.syncSeed(); assert.equal(pl(e, W).enabled, false);
});
test('German: the choice of folders counts here too', () => {
  const e = mk(); e.g.settings.lang = 'de'; const all = e.availableIds(pl(e, W)).length; e.setSettings({ deQuestions: 'own' }); const own = e.availableIds(pl(e, W)); assert.ok(own.length < all && own.every(id => /^w:(tq-de|gq|to)-/.test(id))); e.setSettings({ deQuestions: 'translated' }); assert.ok(e.availableIds(pl(e, W)).every(id => !id.startsWith('w:tq-de-')));
});
