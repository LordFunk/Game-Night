// v0.9.38: time setting, all-time table, test evenings, bad questions, best game, narrator, save warning.
process.env.PARTY_GAMES = '1';   // the party games rest, but their code is still tested
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = (names = ['Anna', 'Ben']) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-938-'))), () => {}); for (const name of names) e.join({ name }); for (const p of e.lib.playlists) p.enabled = false; e.setSettings({ placementMode: true }); return e; };
const on = (e, id, n = 1) => e.configureGame({ id, enabled: true, roundsToPlay: n }), P = (e, n) => e.g.players.find(p => p.name === n), host = e => viewFor(e, 'host', {}, { displays: 0 });
// plays the next round: `right` answers correctly
function play(e, right) { e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; e.submitAnswer(P(e, right).id, { roundId: r.id, optionIndex: r.correctIndex }); e.closeRound(); e.revealRound(); return r; }
function evening(e, winner, games = ['game-gk', 'game-lying']) { for (const id of games) on(e, id); e.startEvening(); for (const _ of games) { e.nextStep; play(e, winner); if (e.g.evening.gi + 1 < games.length) e.nextStep(); } e.endGame(); }

test('time setting: relaxed gives half as much time again, off removes the clock and the loss of points', () => {
  const e = mk(), it = e.lib.playlists.find(p => p.id === 'game-gk').itemIds[0], load = m => { e.setSettings({ timeMode: m }); e.loadItem(it); return e.g.round.scoring; };
  const n = { ...load('normal') }, r = { ...load('relaxed') }, o = { ...load('off') };
  assert.ok(n.timeLimitSec > 0 && n.deduction > 0); assert.equal(r.timeLimitSec, n.timeLimitSec * 1.5); assert.ok(Math.abs(r.intervalSec - n.intervalSec * 1.5) < 0.001); assert.equal(r.maxPoints, n.maxPoints); assert.equal(o.timeLimitSec, 0); assert.equal(o.deduction, 0);
  const d = e.lib.playlists.find(p => p.id === 'game-doodle').itemIds[0]; e.loadItem(d); assert.ok(e.g.round.scoring.timeLimitSec > 0, 'a doodle needs its clock');
  const s = e.lib.playlists.find(p => p.id === 'game-stop').itemIds[0]; e.loadItem(s); assert.ok(e.g.round.scoring.timeLimitSec > 0, 'stop the clock keeps its clock');
  const h = e.lib.playlists.find(p => p.id === 'game-hilo').itemIds[0]; e.loadItem(h); e.updateRound({ countdownSec: 0 }); e.startRound(); assert.equal(e.g.round.hilo.total, 29000); e.closeRound();
  e.setSettings({ timeMode: 'rubbish' }); assert.equal(e.g.settings.timeMode, 'normal');
});
test('no timer: a round ends when everybody has answered, and slow answers get full points', () => {
  const e = mk(); on(e, 'game-gk'); e.setSettings({ timeMode: 'off', changeGraceSec: 0 }); e.startEvening(); assert.equal(host(e).evening.current.pace, 'calm'); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; r.startAt -= 200000;
  e.tick(); assert.equal(e.g.phase, 'playing'); for (const p of e.g.players) e.submitAnswer(p.id, { roundId: r.id, optionIndex: r.correctIndex }); assert.equal(e.g.phase, 'closed'); assert.ok(r.answers.every(a => a.points === r.scoring.maxPoints));
});
test('the drawing time in the rules follows the setting', () => {
  const e = mk(); on(e, 'game-draw'); for (const [lang, sec] of [['en', 'seconds'], ['de', 'Sekunden'], ['sv', 'sekunder']]) { e.setSettings({ lang, timeMode: 'relaxed' }); e.startEvening(); assert.match(host(e).evening.current.rules, new RegExp('180 ' + sec)); e.setSettings({ timeMode: 'off' }); assert.doesNotMatch(host(e).evening.current.rules, /120|180/); e.stopEvening(); }
});
test('without a timer the rules do not talk about speed', () => { const e = mk(); for (const id of ['game-gk', 'game-sound']) for (const lang of ['en', 'de', 'sv']) { for (const p of e.lib.playlists) p.enabled = p.id === id; e.setSettings({ lang, timeMode: 'off' }); e.startEvening(); const t = host(e).evening.current.rules; assert.doesNotMatch(t, /faster|schneller|snabbare/i); assert.ok(t.length > 15); e.stopEvening(); } });
test('all-time table: finished evenings count, players are recognised by name', () => {
  const e = mk(); evening(e, 'Anna'); assert.deepEqual(e.allTime().rows.map(r => [r.name, r.evenings, r.wins, r.rank]), [['Anna', 1, 1, 1], ['Ben', 1, 0, 2]]);
  e.newGame({ keepPlayers: false }); e.join({ name: 'anna ' }); e.join({ name: 'Ben' }); e.join({ name: 'Cleo' }); evening(e, 'Ben'); const t = e.allTime(); assert.equal(t.evenings, 2); assert.equal(t.rows.find(r => /anna/i.test(r.name)).evenings, 2); assert.equal(t.rows.length, 3); assert.equal(t.rows.find(r => r.name === 'Ben').wins, 1);
});
test('an evening that was broken off is kept but does not count until the host says so', () => {
  const e = mk(); on(e, 'game-gk', 2); e.startEvening(); play(e, 'Anna'); e.newGame(); assert.equal(e.store.state.history.length, 1); assert.equal(e.allTime().evenings, 0); e.historyCount({ id: e.store.state.history[0].id, on: true }); assert.equal(e.allTime().evenings, 1);
});
test('in team mode the whole winning team wins', () => {
  const e = mk(['Anna', 'Ben', 'Cleo', 'Dan']); e.createTeams({ count: 2 }); e.g.players.forEach((p, i) => { p.teamId = e.g.teams[i % 2].id; }); evening(e, 'Anna'); const w = Object.fromEntries(e.allTime().rows.map(r => [r.name, r.wins])); assert.deepEqual(w, { Anna: 1, Cleo: 1, Ben: 0, Dan: 0 });
});
test('test evenings leave nothing behind', () => {
  const e = mk(); on(e, 'game-gk', 5); e.quickTest({ rounds: 1 }); e.startEvening(); assert.ok(host(e).test); const r = play(e, 'Anna'); assert.ok(!e.isPlayed(r.itemId)); e.endGame(); assert.equal(e.store.state.history.length, 0);
  e.newGame(); assert.equal(e.store.state.history.length, 0); e.quickTestOff(); e.startEvening(); assert.ok(!e.g.test); assert.ok(!host(e).test);
  const b = mk(); b.addBots(2); on(b, 'game-gk'); b.startEvening(); play(b, 'Anna'); b.stopEvening(); b.removeBots(); assert.equal(b.g.rounds.length, 0); assert.equal(b.g.ledger.length, 0); assert.ok(!b.g.test); b.startEvening(); const x = play(b, 'Ben'); assert.ok(b.isPlayed(x.itemId)); assert.equal(b.g.round.no, 1);
});
test('starting the real evening after a test wipes the test points; real points are never wiped by a test', () => {
  const e = mk(); on(e, 'game-gk', 2); e.quickTest({ rounds: 1 }); e.startEvening(); play(e, 'Anna'); e.stopEvening(); e.quickTestOff(); e.startEvening(); assert.equal(e.g.ledger.length, 0); play(e, 'Ben'); assert.ok(e.scores().raw.players[P(e, 'Ben').id] > 0); assert.equal(e.scores().raw.players[P(e, 'Anna').id], 0);
  e.stopEvening(); e.quickTest({ rounds: 1 }); assert.throws(() => e.startEvening(), /already real points/); assert.ok(e.g.ledger.length > 0);
});
test('a bad question never comes back until it is let in again', () => {
  const e = mk(); on(e, 'game-gk'); e.startEvening(); const r = play(e, 'Anna'); e.flagItem({}); const pl = e.lib.playlists.find(p => p.id === 'game-gk'); e.restorePlayed({}); assert.ok(!e.availableIds(pl, 'en', true).includes(r.itemId)); assert.ok(host(e).library.flagged[r.itemId]);
  e.flagItem({ itemId: r.itemId, off: true }); assert.ok(e.availableIds(pl).includes(r.itemId)); assert.throws(() => e.flagItem({ itemId: 'nope' }), /not found/);
});
test('removing a round takes its points away and counts the game again', () => {
  const e = mk(); on(e, 'game-gk', 2); e.startEvening(); const a = play(e, 'Anna'), b = play(e, 'Ben'); e.g.ledger.filter(x => x.placement).length; assert.ok(e.g.lastSettle); e.removeRound({ no: b.no });
  const sc = e.scores(); assert.equal(e.g.rounds.length, 1); assert.equal(sc.raw.players[P(e, 'Ben').id], 0); assert.equal(sc.players[P(e, 'Anna').id], 100); assert.equal(sc.players[P(e, 'Ben').id], 50); assert.equal(a.no, 1);
  e.endGame(); assert.equal(e.allTime().rows[0].name, 'Anna'); e.removeRound({ no: 1 }); assert.equal(e.store.state.history[0].rounds.length, 0); assert.equal(e.scores().players[P(e, 'Anna').id], 0);
});
test('a game or an evening can be removed from the history', () => {
  const e = mk(); evening(e, 'Anna'); const cur = e.store.state.history[0], keys = [...new Set(cur.rounds.map(r => r.gameKey))]; assert.equal(keys.length, 2); assert.equal(cur.players[0].score, 200);
  e.historyRemoveGame({ id: cur.id, key: keys[0] }); assert.equal(e.store.state.history[0].players[0].score, 100); assert.equal(e.scores().players[P(e, 'Anna').id], 100, 'the evening on the screen changes too');
  e.newGame(); const old = e.store.state.history[0]; assert.equal(host(e).history[0].games.length, 1); e.historyRemoveGame({ id: old.id, key: keys[1] }); assert.equal(e.store.state.history[0].players[0].score, 0); e.historyDelete({ id: old.id }); assert.equal(e.store.state.history.length, 0); assert.throws(() => e.historyDelete({ id: old.id }), /not found/);
});
test('older evenings without the new fields can be cut and counted, too', () => {
  const e = mk(); evening(e, 'Ben'); e.newGame(); const h = e.store.state.history[0]; for (const k of ['done', 'place', 'sum', 'favs']) delete h[k]; assert.equal(e.allTime().rows[0].name, 'Ben'); e.historyRemoveGame({ id: h.id, key: h.rounds[0].gameKey }); assert.equal(h.players.find(p => p.name === 'Ben').score, 100);
});
test('points corrected after the end also change the history', () => { const e = mk(); evening(e, 'Anna'); e.adjust({ playerId: P(e, 'Ben').id, points: 500 }); assert.equal(e.store.state.history[0].players[0].name, 'Ben'); assert.equal(e.allTime().rows[0].name, 'Ben'); });
test('best game: one vote each, the TV sees it only at the very end', () => {
  const e = mk(); evening(e, 'Anna'); const [a, b] = e.playedGames(), id = P(e, 'Anna').id; e.voteGame(id, { key: a.key }); e.voteGame(id, { key: b.key }); e.voteGame(P(e, 'Ben').id, { key: b.key }); assert.throws(() => e.voteGame(id, { key: 'x' }), /not found/);
  assert.equal(viewFor(e, 'display', {}, { displays: 1 }).final.fav.result, undefined); assert.equal(viewFor(e, 'player', { playerId: id }, { displays: 1 }).final.fav.mine, b.key); assert.equal(host(e).final.fav.result[0].votes, 2);
  e.skipAwards(); while (e.g.finalReveal < e.finalSteps()) e.revealNext(); e.g.finalWinnerAt = 1; assert.equal(viewFor(e, 'display', {}, { displays: 1 }).final.fav.result[0].key, b.key); e.newGame(); assert.equal(host(e).programme.find(p => p.id === b.id).hearts, 2); assert.throws(() => e.voteGame(id, { key: a.key }), /over/);
});
test('the table is only sent to the TV when the host shows it', () => {
  const e = mk(); evening(e, 'Anna'); const tv = () => viewFor(e, 'display', {}, { displays: 1 }); assert.equal(tv().allTime, undefined); e.showTable({ on: true }); assert.equal(tv().allTime.rows[0].name, 'Anna'); assert.equal(viewFor(e, 'player', { playerId: P(e, 'Ben').id }, {}).allTime, undefined);
});
test('the narrator has a text and a recording for every game', () => {
  const N = require('../tools/narration'), e = mk(), dir = path.join(__dirname, '../public/voice'); for (const p of e.lib.playlists) assert.ok(N[p.id], p.id);
  for (const k of Object.keys(N)) assert.ok(fs.statSync(path.join(dir, k + '.mp3')).size > 8000, k);
  e.setSettings({ narrator: 'off' }); assert.equal(host(e).settings.narrator, 'off'); e.g.settings.narrator = 'd'; assert.equal(host(e).settings.narrator, 'on', 'a voice that is gone');
});
test('a warning appears when the game cannot be saved, and goes away again', () => {
  const e = mk(), st = e.store; let calls = 0; st.onProblem = () => calls++; const real = st.file; st.file = path.join(st.dir, 'nowhere', 'x', 'state.json'); st.dirty = true; assert.equal(st.flush(), false); assert.ok(!host(e).saveProblem); st.failingSince -= 5000; st.flush(); assert.ok(host(e).saveProblem); assert.equal(calls, 1);
  st.file = real; assert.ok(st.flush()); assert.ok(!host(e).saveProblem); assert.equal(calls, 2);
});
