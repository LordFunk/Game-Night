'use strict';
// Last one standing: the finale of the evening. The clock is moved by hand.
const { test, mock } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { baseId } = require('../lib/typed'), { T } = require('../lib/finale');
mock.timers.enable({ apis: ['Date'], now: 1.8e12 });
const go = (e, ms) => { for (let t = 0; t < ms; t += 100) { mock.timers.tick(Math.min(100, ms - t)); e.tick(); } };
const mk = (names = ['Anna', 'Ben', 'Cleo'], opt = {}) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn108-'))), () => {}); e.syncSeed(); for (const name of names) e.join({ name }); if (opt.teams) { e.setSettings({ teamsEnabled: true }); e.randomTeams({ teamCount: 2 }); } return e; };
const evening = (e, points = [30, 20, 10], yes = true) => { e.configureGame({ id: 'game-gk', enabled: true, roundsToPlay: 1 }); e.startEvening({ gameIds: ['game-gk'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); e.closeRound(); e.revealRound(); points.forEach((p, i) => e.adjust({ playerId: e.g.players[i].id, points: p, reason: 'x' })); e.nextStep(); if (e.g.phase === 'finale') { assert.equal(e.g.finale.stage, 'offer'); if (yes) e.finaleYes(); } return e.g.finale; };
const P = (e, n) => e.g.players.find(p => p.name === n), E = (f, n) => f.ents.find(x => x.name === n), wrong = f => (f.right + 1) % 4, say = (e, n, o) => e.finaleAnswer(P(e, n).id, { optionIndex: o });

test('the finale comes after the last game; the points are the height of the pedestals', () => {
  const e = mk(), f = evening(e); assert.equal(e.g.phase, 'finale'); assert.equal(f.stage, 'intro'); assert.equal(E(f, 'Anna').ms, T.max); assert.ok(E(f, 'Ben').ms < T.max && E(f, 'Ben').ms >= E(f, 'Cleo').ms); assert.equal(E(f, 'Cleo').ms, T.min);
  assert.throws(() => e.nextStep(), /still running/); assert.ok(e.canGoBack()); e.goBack(); assert.equal(e.g.phase, 'revealed'); assert.equal(e.g.finale, null); e.nextStep(); assert.equal(e.g.phase, 'finale');
});
test('sinking stops with the answer; the fastest goes up, the slower right one stays, the wrong one drops', () => {
  const e = mk(), f = evening(e); e.finaleStart(); assert.equal(viewFor(e, 'player', { playerId: P(e, 'Anna').id }, {}).finale.prompt, undefined); assert.throws(() => say(e, 'Anna', 0), /countdown/); go(e, T.count + 100); assert.equal(f.stage, 'ask');
  const a = E(f, 'Anna').ms, b = E(f, 'Ben').ms, c = E(f, 'Cleo').ms, t = () => Date.now() - f.askAt; go(e, 2000); const ta = t(); say(e, 'Cleo', wrong(f)); go(e, 1000); const tb = t(); say(e, 'Ben', f.right); go(e, 1000); const tc = t();
  for (const r of ['player', 'display', 'host']) { const v = viewFor(e, r, { playerId: P(e, 'Anna').id }, {}).finale; assert.equal(v.right, undefined); assert.ok(v.ents.every(x => x.pick === undefined)); }
  say(e, 'Anna', f.right); assert.equal(f.stage, 'show'); assert.equal(E(f, 'Ben').ms, b - tb + T.lift); assert.equal(E(f, 'Anna').ms, a - tc); assert.equal(E(f, 'Cleo').ms, c - ta - T.drop); assert.throws(() => say(e, 'Anna', 0), /No round/);
});
test('a question lasts 15 seconds at most, and the first answer cannot be changed', () => {
  const e = mk(), f = evening(e); e.finaleStart(); go(e, T.count + 100); const id = f.id, a = E(f, 'Anna').ms; say(e, 'Ben', wrong(f)); say(e, 'Ben', f.right); assert.equal(E(f, 'Ben').pick, wrong(f)); go(e, 14700); assert.equal(f.stage, 'ask'); go(e, 300); assert.equal(f.stage, 'show'); assert.equal(E(f, 'Anna').ms, a - 15000); go(e, T.show + 100); assert.notEqual(f.id, id); assert.equal(f.q, 2);
});
test('who touches the floor is out and plays on for fun; the last one standing wins the evening, whatever the points say', () => {
  const e = mk(), f = evening(e); e.finaleStart(); go(e, T.count + 100);
  for (let n = 0; n < 60 && f.stage !== 'over'; n++) { while (f.stage === 'show') go(e, 100); if (f.stage !== 'ask') break; say(e, 'Cleo', f.right); if (E(f, 'Ben').out) say(e, 'Ben', f.right); else if (n < 3) say(e, 'Ben', f.right); go(e, 15100); }
  assert.equal(f.stage, 'over'); const rows = e.finalRows(); assert.equal(rows[0].name, 'Cleo'); assert.deepEqual(rows.map(r => r.rank), [1, 2, 3]);
  e.nextStep(); assert.equal(e.g.phase, 'ended'); assert.equal(e.finalSteps(), 3); assert.deepEqual(e.tiedTop(), []); const t = e.allTime().rows; assert.equal(t[0].name, 'Cleo'); assert.equal(t[0].wins, 1); assert.equal(t.filter(r => r.wins).length, 1);
  assert.equal(viewFor(e, 'host', {}, {}).final.finale, true);
});
test('teams share a pedestal, or they are split: then everybody starts with the time of the team and only one wins', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, [40, 10, 5, 1]); assert.equal(f.ents.length, 2); assert.ok(viewFor(e, 'host', {}, {}).finale.teams); e.finaleSplit({ on: true }); assert.equal(f.ents.length, 4);
  for (const t of e.g.teams) assert.equal(new Set(f.ents.filter(x => x.team === t.name).map(x => x.ms)).size, 1); e.finaleSplit({ on: false }); e.finaleStart(); go(e, T.count + 100);
  const t = f.ents[0], [x, y] = t.members; e.finaleAnswer(x, { optionIndex: f.right }); e.finaleAnswer(y, { optionIndex: wrong(f) }); assert.equal(t.pick, f.right); assert.throws(() => e.finaleSplit({ on: true }), /already/);
});
test('nobody answers at all: it still ends, and equal pedestals get up again', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, []); e.finaleSplit({ on: true }); e.finaleStart(); go(e, 20 * 60e3); assert.equal(f.stage, 'over'); assert.ok(e.finaleRows().length === 4 && e.finaleRows()[0].rank === 1);
});
test('exactly one winner in 150 played finales', () => {
  for (let k = 0; k < 150; k++) {
    const e = mk(['A', 'B', 'C', 'D', 'E'].slice(0, 2 + k % 4)), f = evening(e, [50, 40, 30, 20, 10].slice(0, 2 + k % 4)); e.finaleStart(); let n = 0;
    while (f.stage !== 'over' && n++ < 6000) { go(e, 200); if (f.stage === 'ask') for (const x of f.ents) if (!x.out && !x.at && Math.random() < 0.05) try { e.finaleAnswer(x.id, { optionIndex: Math.floor(Math.random() * 4) }); } catch { /* over */ } }
    assert.equal(f.stage, 'over'); const r = e.finaleRows(); assert.equal(r.filter(x => x.rank === 1).length, 1); assert.equal(r.length, f.ents.length); assert.ok(f.ents.every(x => x.out || x.ms > 0));
  }
});
test('its questions are gone for both trivia games and were not asked before that evening', () => {
  const e = mk(), f = evening(e), had = new Set(e.g.evening.queue.flatMap(q => q.itemIds).map(baseId)); e.finaleStart(); go(e, T.count + 100); assert.ok(e.isPlayed(f.itemId) && e.isPlayed('w:' + f.itemId)); assert.ok(!had.has(f.itemId) && f.deck.every(id => !had.has(id) && !e.isPlayed(id)));
});
test('pause, a restart of the laptop, and somebody who leaves', () => {
  const e = mk(), f = evening(e); e.finaleStart(); go(e, T.count + 1100); const left = f.endAt - Date.now(); e.finalePause(); go(e, 60e3); assert.throws(() => say(e, 'Anna', 0), /paused/); e.finaleResume(); assert.equal(f.endAt - Date.now(), left); go(e, 500);
  mock.timers.tick(30e3); e.recover(); assert.ok(f.pausedAt); e.finaleResume(); assert.ok(f.endAt - Date.now() > left - 1200); e.removePlayer(P(e, 'Ben').id); assert.ok(E(f, 'Ben').out); e.removePlayer(P(e, 'Cleo').id); go(e, T.show + 200); assert.equal(f.stage, 'over'); assert.equal(e.finalRows()[0].name, 'Anna');
});
test('ready for the real final? With no the points decide as before, also after a yes it can be skipped', () => {
  for (const yes of [false, true]) { const e = mk(); evening(e, [30, 20, 10], yes); e.finaleSkip(); assert.equal(e.g.phase, 'ended'); assert.equal(e.finaleRows(), null); assert.equal(e.finalRows()[0].name, 'Anna'); assert.equal(viewFor(e, 'display', {}, {}).final.finale, false); assert.equal(e.allTime().rows[0].name, 'Anna'); }
  const e = mk(); evening(e, [30, 20, 10], false); assert.throws(() => e.finaleStart(), /already/); e.goBack(); assert.equal(e.g.phase, 'revealed');
});
test('an evening with test players has the finale too, and leaves nothing behind', () => {
  const e = mk(['A']); e.addBots(3); e.configureGame({ id: 'game-gk', enabled: true, roundsToPlay: 1 }); e.startEvening({ gameIds: ['game-gk'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); e.closeRound(); e.revealRound(); e.nextStep(); assert.equal(e.g.finale.stage, 'offer'); e.finaleYes(); e.finaleStart(); go(e, 20 * 60e3);
  assert.equal(e.g.finale.stage, 'over'); e.nextStep(); assert.equal(e.g.phase, 'ended'); assert.equal(e.store.state.history.length, 0); assert.equal(Object.keys(e.lib.played || {}).length, 0);
});
test('the test of the finale needs the password and leaves nothing behind', () => {
  const e = mk(['A']); for (const pass of ['', '1234', undefined]) assert.throws(() => e.finaleTest({ pass }), /Wrong password/); assert.equal(e.g.phase, 'lobby'); const src = fs.readFileSync(path.join(__dirname, '../lib/finale.js'), 'utf8'); assert.ok(!/['"]\d{4}['"]/.test(src));
});
