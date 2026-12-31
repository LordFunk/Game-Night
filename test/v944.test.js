// v0.9.44: the box for bad questions, a different question instead of a bad one, more rounds for the running game.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = (games, n = 2) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-944-'))), () => {}); e.syncSeed(); for (const name of ['Anna', 'Ben']) e.join({ name }); for (const p of e.lib.playlists) p.enabled = false; for (const id of games) e.configureGame({ id, enabled: true, roundsToPlay: n }); e.setSettings({ placementMode: true, autoRevealSec: 0, autoContinueSec: 0 }); e.startEvening({ order: games }); return e; };
const P = (e, n) => e.g.players.find(p => p.name === n).id, host = e => viewFor(e, 'host', {}, { displays: 0 });
const start = e => { e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; }, right = (e, n) => e.submitAnswer(P(e, n), { optionIndex: e.g.round.correctIndex }), play = (e, n = 'Anna') => { if (e.g.phase !== 'ready') e.nextStep(); start(e); right(e, n); e.closeRound(); e.revealRound(); };
const auto = e => e.g.ledger.filter(x => x.kind === 'auto').length, placed = e => e.g.ledger.filter(x => x.placement);

test('bad question before the start: into the box, another one of the same difficulty comes at once', () => {
  const e = mk(['game-gk'], 3); e.nextStep(); const old = e.g.round.itemId, lv = e.item(old).level; e.flagItem({ swap: true });
  assert.equal(e.g.phase, 'ready'); assert.notEqual(e.g.round.itemId, old); assert.equal(e.item(e.g.round.itemId).level, lv); assert.equal(e.g.round.no, 1); assert.ok(!e.g.evening.queue[0].itemIds.includes(old)); assert.equal(e.g.evening.queue[0].itemIds.length, 3);
  assert.deepEqual(host(e).badBox.map(x => x.id), [old]); assert.equal(viewFor(e, 'player', { playerId: P(e, 'Ben') }, {}).badBox, undefined);
  e.goBack(); assert.equal(e.g.phase, 'intro'); assert.ok(!e.g.evening.queue[0].itemIds.includes(old), 'going back does not bring it back'); e.nextStep(); assert.notEqual(e.g.round.itemId, old);
});
test('bad question while playing: the round goes on until the host swaps it; its points are gone, earlier ones stay', () => {
  const e = mk(['game-gk'], 3); play(e); const pts = auto(e); e.nextStep(); const r = start(e), old = r.itemId; right(e, 'Anna'); assert.ok(auto(e) > pts);
  e.flagItem({}); assert.equal(e.g.phase, 'playing'); assert.ok(host(e).round.bad); e.swapRound();
  assert.equal(e.g.phase, 'ready'); assert.equal(e.g.round.no, 2); assert.equal(auto(e), pts); assert.equal(e.g.rounds.length, 1); assert.notEqual(e.g.round.itemId, old); assert.equal(e.g.evening.ii, 1);
  play(e); play(e); assert.equal(e.g.rounds.map(x => x.no).join(), '1,2,3'); assert.equal(placed(e).length, 2); assert.throws(() => e.swapRound(), /already over/);
});
test('the box survives a restart and an update, and is emptied only by hand', () => {
  const e = mk(['game-draw']); e.nextStep(); const id = e.g.round.itemId; e.flagItem({ swap: true }); e.store.flush();
  const e2 = new Engine(new Store(e.store.dir), () => {}); delete e2.lib.contentV10; e2.syncSeed(); e2.loadStarterPack(); e2.restorePlayed({}); const pl = e2.lib.playlists.find(p => p.id === 'game-draw');
  assert.ok(e2.lib.flagged[id]); assert.ok(!e2.availableIds(pl).includes(id)); e2.flagItem({ itemId: id, off: true }); assert.ok(e2.availableIds(pl).includes(id));
});
test('a question marked in the list leaves the rest of the evening too', () => {
  const e = mk(['game-gk', 'game-lying']), [a, b] = [e.g.evening.queue[0].itemIds[1], e.g.evening.queue[1].itemIds[0]]; e.nextStep(); for (const id of [a, b]) e.flagItem({ itemId: id });
  const all = e.g.evening.queue.flatMap(q => q.itemIds); assert.ok(!all.includes(a) && !all.includes(b)); assert.equal(all.length, 4); assert.equal(new Set(all).size, 4);
});
test('a test round can be swapped as well, and nothing is counted', () => {
  const e = mk(['game-lying']); e.startPractice(); const old = e.g.round.itemId; e.flagItem({ swap: true }); assert.ok(e.g.practice && e.g.round.practice); assert.notEqual(e.g.round.itemId, old); start(e); e.flagItem({}); e.swapRound(); assert.ok(e.g.practice); assert.equal(e.g.phase, 'ready'); assert.equal(e.g.rounds.length, 0);
});
test('no spare question: the round is left out, and an empty game ends', () => {
  const e = mk(['game-lying', 'game-gk']), pl = e.lib.playlists.find(p => p.id === 'game-lying'), q = e.g.evening.queue[0]; pl.itemIds = [...q.itemIds]; e.nextStep(); e.flagItem({ swap: true }); assert.equal(q.itemIds.length, 1); assert.equal(e.g.phase, 'ready'); assert.throws(() => e.addRounds({ n: 3 }), /No unplayed/); assert.equal(host(e).evening.current.spare, 0);
  e.flagItem({ swap: true }); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.gi, 1); play(e); assert.equal(e.g.round.no, 1);
});
test('more rounds: during a round, no question twice, back one step keeps them', () => {
  const e = mk(['game-gk', 'game-lying']), q = e.g.evening.queue[0]; e.nextStep(); start(e); assert.ok(host(e).evening.current.spare > 1000); assert.equal(e.addRounds({ n: 5 }).added, 5); assert.equal(q.itemIds.length, 7); assert.equal(new Set(q.itemIds).size, 7); assert.equal(e.g.phase, 'playing');
  assert.equal(viewFor(e, 'display', {}, {}).evening.current.rounds, 7); e.goBack(); e.goBack(); assert.equal(e.g.evening.queue[0].itemIds.length, 7); for (let i = 0; i < 7; i++) play(e); assert.equal(placed(e).length, 2); e.nextStep(); assert.equal(e.g.evening.gi, 1);
});
test('more rounds after the last one: the game table waits, places are given once, at the real end', () => {
  const e = mk(['game-hilo', 'game-gk'], 1); e.jumpToGame({ index: 1 }); play(e, 'Anna'); assert.equal(placed(e).length, 2); assert.ok(host(e).gameResult);
  e.addRounds({ n: 3 }); assert.equal(placed(e).length, 0); assert.equal(host(e).gameResult, null); for (let i = 0; i < 3; i++) play(e, 'Ben'); assert.equal(placed(e).length, 2);
  const sc = e.scores().players; assert.equal(sc[P(e, "Ben")], 100); assert.ok(sc[P(e, "Anna")] < 100); e.nextStep(); assert.throws(() => e.addRounds({ n: 1 }), /finale/); e.finaleSkip(); assert.equal(e.g.phase, 'ended'); assert.throws(() => e.addRounds({ n: 1 }));
});
test('more rounds: not for the real-life games, and no topic twice', () => {
  const e = mk(['game-darts', 'game-sound'], 3); assert.throws(() => e.addRounds({}), /only one round/); assert.equal(host(e).evening.current.spare, undefined); e.jumpToGame({ index: 1 }); e.addRounds({ n: 5 }); const g = e.g.evening.queue[1].itemIds.map(id => e.item(id).group); assert.equal(new Set(g).size, 8);
});
