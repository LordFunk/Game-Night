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
test('sinking stops with the answer; everybody who is right goes up, the wrong one drops', () => {
  const e = mk(), f = evening(e); e.finaleStart(); assert.equal(viewFor(e, 'player', { playerId: P(e, 'Anna').id }, {}).finale.prompt, undefined); assert.throws(() => say(e, 'Anna', 0), /countdown/); go(e, T.count + 100); assert.equal(f.stage, 'ask');
  const a = E(f, 'Anna').ms, b = E(f, 'Ben').ms, c = E(f, 'Cleo').ms, t = () => Date.now() - f.askAt; go(e, 2000); const ta = t(); say(e, 'Cleo', wrong(f)); go(e, 1000); const tb = t(); say(e, 'Ben', f.right); go(e, 1000); const tc = t();
  for (const r of ['player', 'display', 'host']) { const v = viewFor(e, r, { playerId: P(e, 'Anna').id }, {}).finale; assert.equal(v.right, undefined); assert.ok(v.ents.every(x => x.marks === undefined)); }
  say(e, 'Anna', f.right); assert.equal(f.stage, 'show'); assert.equal(E(f, 'Ben').ms, b - tb + T.gain[0]); assert.equal(E(f, 'Anna').ms, Math.min(T.cap, a - tc + T.gain[1])); assert.equal(E(f, 'Cleo').ms, c - tc - T.drop, 'a wrong tap does not stop the sinking'); assert.throws(() => say(e, 'Anna', 0), /No round/);
});
test('a question lasts 15 seconds at most, and the first answer cannot be changed', () => {
  const e = mk(), f = evening(e); e.finaleStart(); go(e, T.count + 100); const id = f.id, a = E(f, 'Anna').ms; say(e, 'Ben', wrong(f)); say(e, 'Ben', f.right); assert.equal(E(f, 'Ben').picks[P(e, 'Ben').id], wrong(f)); go(e, 14700); assert.equal(f.stage, 'ask'); go(e, 300); assert.equal(f.stage, 'show'); assert.equal(E(f, 'Anna').ms, a - 15000); go(e, T.show + 100); assert.notEqual(f.id, id); assert.equal(f.q, 2);
});
test('who touches the floor is out and plays on for fun; the last one standing wins the evening, whatever the points say', () => {
  const e = mk(), f = evening(e); e.finaleStart(); go(e, T.count + 100);
  for (let n = 0; n < 60 && f.stage !== 'over'; n++) { while (['show', 'count'].includes(f.stage)) go(e, 100); if (f.stage !== 'ask') break; say(e, 'Cleo', f.right); if (E(f, 'Ben').out) say(e, 'Ben', f.right); else if (n < 3) say(e, 'Ben', f.right); go(e, 15100); }
  assert.equal(f.stage, 'over'); const rows = e.finalRows(); assert.equal(rows[0].name, 'Cleo'); assert.deepEqual(rows.map(r => r.rank), [1, 2, 3]);
  e.nextStep(); assert.equal(e.g.phase, 'ended'); assert.equal(e.finalSteps(), 3); assert.deepEqual(e.tiedTop(), []); const t = e.allTime().rows; assert.equal(t[0].name, 'Cleo'); assert.equal(t[0].wins, 1); assert.equal(t.filter(r => r.wins).length, 1);
  assert.equal(viewFor(e, 'host', {}, {}).final.finale, true);
});
test('teams share a pedestal and stay together', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, [40, 10, 5, 1]); assert.equal(f.ents.length, 2); e.finaleStart(); go(e, T.count + 100);
  const t = f.ents[0], [x, y] = t.members; const say2 = (a, b) => { const was = t.ms, from = Date.now(); while (f.stage !== 'ask') go(e, 100); e.finaleAnswer(x, { optionIndex: a() }); assert.equal(t.at, null, 'sinks until the team is complete'); go(e, 1000); e.finaleAnswer(y, { optionIndex: b() }); assert.ok(t.at); for (const m of f.ents[1].members) e.finaleAnswer(m, { optionIndex: f.right }); assert.equal(f.stage, 'show'); return t.change; };
  assert.equal(say2(() => f.right, () => wrong(f)), 0); assert.equal(say2(() => wrong(f), () => wrong(f)), -T.drop); t.ms = 20e3; assert.equal(say2(() => f.right, () => f.right), T.gain[0]);
});
test('nobody answers at all: it still ends, and equal pedestals get up again', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, []); e.finaleStart(); go(e, 20 * 60e3); assert.equal(f.stage, 'over'); assert.ok(e.finaleRows().length === 2 && e.finaleRows()[0].rank === 1);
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
  mock.timers.tick(30e3); e.recover(); assert.ok(f.pausedAt); e.finaleResume(); assert.ok(f.endAt - Date.now() > left - 1200); e.removePlayer(P(e, 'Ben').id); assert.ok(E(f, 'Ben').out); e.removePlayer(P(e, 'Cleo').id); go(e, T.show + T.bye + 200); assert.equal(f.stage, 'over'); assert.equal(e.finalRows()[0].name, 'Anna');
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

const teamEvening = yes => { const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, [40, 10, 5, 1], yes); if (yes) { e.finaleStart(); go(e, T.count + 100); while (f.stage !== 'over') { if (f.stage === 'ask' && !f.ents[0].at) for (const m of f.ents[0].members) if (f.stage === 'ask') e.finaleAnswer(m, { optionIndex: f.right }); go(e, 500); } e.nextStep(); } else e.finaleSkip(); return e; };
const toWinner = e => { let n = 0; while (e.g.finalReveal < e.podiumRanks().length && n++ < 30) e.revealNext(); };
test("the winners' round: the winning team plays on, half the time, nobody hears about it before", () => {
  for (const yes of [true, false]) {
    const e = teamEvening(yes), team = e.finalRows()[0]; assert.equal(e.g.phase, 'ended'); assert.equal(e.allTime().rows.filter(r => r.wins).length, 2); toWinner(e);
    for (const r of ['host', 'display']) assert.doesNotMatch(JSON.stringify(viewFor(e, r, {}, {}).final), /duel|crown/i); assert.equal(viewFor(e, 'host', {}, {}).final.next, 'more'); assert.equal(viewFor(e, 'host', {}, {}).final.souvenir, undefined);
    if (!yes) { e.revealNext(); assert.equal(e.g.phase, 'ended', 'not during the drumroll'); } go(e, 5300 + T.cheer); const f = e.g.finale; assert.equal(e.g.phase, 'finale'); assert.equal(f.stage, 'tease'); assert.equal(f.ents.length, 2); assert.equal(f.ents[0].ms, T.max / 2); assert.ok(f.ents[1].ms < T.max / 2 && f.ents[1].ms >= T.max / 3); assert.ok(f.ents.every(x =>  e.player(x.id).teamId === team.id));
    assert.throws(() => e.finaleAnswer(f.ents[0].id, { optionIndex: 0 }), /countdown/); assert.throws(() => e.addRounds({ n: 1 })); go(e, T.ten + 100); assert.equal(f.stage, 'ask');
    const out = e.g.players.find(p => p.teamId !== team.id); assert.throws(() => e.finaleAnswer(out.id, { optionIndex: f.right }), /Only the winning team/); assert.ok(f.ents.every(x => !x.at)); const w = f.ents[1].id; while (f.stage !== 'over') { if (f.stage === 'ask' && !f.ents.find(x => x.id === w).at) e.finaleAnswer(w, { optionIndex: f.right }); go(e, 500); }
    e.nextStep(); assert.equal(e.g.phase, 'ended'); assert.equal(e.g.crown.id, w); assert.equal(e.finalRows()[0].id, team.id); assert.equal(e.finalCount(), 2); const v = viewFor(e, 'display', {}, {}).final; assert.equal(v.crown.id, w); assert.equal(v.next, ''); assert.equal(v.souvenir.crown, e.player(w).name);
    const t = e.allTime().rows; assert.deepEqual(t.filter(r => r.wins).map(r => r.name), [e.player(w).name]); assert.equal(e.store.state.history.length, 1); go(e, 60e3); assert.equal(e.g.phase, 'ended', 'only once');
  }
});
test("the winners' round can be stopped, survives a restart, and does not come without a winning team", () => {
  let e = teamEvening(false); toWinner(e); go(e, 5300 + T.cheer); mock.timers.tick(30e3); e.recover(); assert.ok(e.g.finale.pausedAt); e.finaleResume(); assert.equal(e.g.finale.stage, 'tease'); e.finaleSkip(); assert.equal(e.g.phase, 'ended'); assert.equal(e.g.crown, undefined); assert.equal(e.allTime().rows.filter(r => r.wins).length, 2); go(e, 60e3); assert.equal(e.g.phase, 'ended');
  e = teamEvening(false); toWinner(e); go(e, 5300 + T.cheer); e.removePlayer(e.g.finale.ents[0].id); assert.equal(e.g.phase, 'ended');
  e = mk(); evening(e, [30, 20, 10], false); e.finaleSkip(); toWinner(e); go(e, 60e3); assert.equal(e.g.phase, 'ended');   // no teams
});
test("the test of the winners' round makes two teams and takes them away again", () => {
  const e = mk(['A']); e.openFinale({ test: true, bots: [] }); e.addBots(3); e.g.finale.bots = e.g.players.filter(p => p.bot).map(p => p.id); e.finaleTestDuel(); const f = e.g.finale; assert.equal(f.ents.length, 2); assert.ok(f.ents.some(x => x.name === 'A')); go(e, 10 * 60e3); assert.equal(f.stage, 'over'); e.finaleSkip(); assert.equal(e.g.phase, 'lobby'); assert.equal(e.g.teams.length, 0); assert.equal(e.g.settings.teamsEnabled, false); assert.equal(e.g.players.length, 1); assert.equal(e.store.state.history.length, 0);
});

test('the winners stand at different heights: the more somebody did for the win, the higher; games with low scores count the other way round', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), t = e.g.teams[0], [x, y] = e.g.players.filter(p => p.teamId === t.id), L = o => e.g.ledger.push({ id: 'l' + e.g.ledger.length, teamAtTime: t.id, ...o });
  L({ playerId: x.id, gameKey: 'g1:a', points: 900 }); L({ playerId: y.id, gameKey: 'g1:a', points: 100 }); L({ teamId: t.id, gameKey: 'g1:a', points: 10, placement: true });
  assert.deepEqual([x, y].map(p => Math.round(e.duelShare(t)[p.id])), [9, 1]);
  e.g.rounds.push({ no: 1, gameKey: 'g2:b', lower: true }); L({ playerId: x.id, gameKey: 'g2:b', points: 30 }); L({ playerId: y.id, gameKey: 'g2:b', points: 10 }); L({ teamId: t.id, gameKey: 'g2:b', points: 8, placement: true });
  assert.deepEqual([x, y].map(p => Math.round(e.duelShare(t)[p.id])), [11, 7]); e.g.phase = 'ended'; e.duelStart(t); const f = e.g.finale; assert.equal(E(f, x.name).ms, T.max / 2); assert.ok(E(f, y.name).ms < E(f, x.name).ms && E(f, y.name).ms >= T.max / 3);
});
test('a team does not wait for a phone that has lost the connection', () => {
  const e = mk(['A', 'B', 'C', 'D'], { teams: true }), f = evening(e, [40, 10, 5, 1]); for (const p of e.g.players) e.setConnected(p.id, true); e.finaleStart(); go(e, T.count + 100); const t = f.ents[0], [x, y] = t.members; e.finaleAnswer(x, { optionIndex: f.right }); go(e, 1000); assert.equal(t.at, null); e.setConnected(y, false); go(e, 200); assert.ok(t.at);
  for (const m of f.ents[1].members) e.finaleAnswer(m, { optionIndex: f.right }); assert.deepEqual([t.change, f.ents[1].change].sort(), [T.gain[1], T.gain[0]]);
});
test('the slider of the test sets the time of the leader, only there', () => {
  const e = mk(['A', 'B', 'C', 'D']); e.openFinale({ test: true, bots: [], max: T.max }); const f = e.g.finale; e.finaleLength({ sec: 120 }); assert.equal(f.ents[0].ms, 120e3); assert.ok(f.ents.every(x => x.ms >= 60e3)); assert.equal(viewFor(e, 'host', {}, {}).finale.top, 120e3); assert.throws(() => e.finaleLength({ sec: 5 })); e.finaleTestDuel(); assert.equal(e.g.finale.ents[0].ms, 60e3); e.finaleSkip();
  const g = evening(e); assert.equal(g.ents[0].ms, T.max); assert.throws(() => e.finaleLength({ sec: 100 }));
});
test('only two left: announced once, everything sinks faster; whoever is out gets a place and a goodbye before the next question', () => {
  const e = mk(['A', 'B', 'C', 'D']), f = evening(e, [60, 55, 50, 45]); e.finaleStart(); go(e, T.count + 100); const plain = f.rate, D = f.ents[3], say = (x, o) => e.finaleAnswer(x.members[0], { optionIndex: o });
  D.ms = 1000; for (const x of f.ents.slice(0, 3)) say(x, f.right); go(e, 1200); assert.equal(f.stage, 'show'); assert.equal(D.out.place, 4); assert.ok(f.byeAt && f.next === f.byeAt + T.bye); assert.ok(viewFor(e, 'display', {}, {}).finale.byeAt); assert.equal(f.pair, undefined);
  go(e, f.next - Date.now() + 100); assert.equal(f.stage, 'count'); go(e, T.ready); assert.equal(f.stage, 'ask'); assert.equal(f.byeAt, null); f.ents[2].ms = 1000; for (const x of f.ents.slice(0, 2)) say(x, f.right); go(e, 1200); assert.equal(f.ents[2].out.place, 3);
  go(e, f.next - Date.now() + 100); assert.equal(f.stage, 'count'); assert.ok(f.pair); assert.ok(viewFor(e, 'display', {}, {}).finale.pair); assert.equal(f.speed, 1); assert.ok(f.rate > plain * 1.2); go(e, T.pair + 100); assert.equal(f.stage, 'ask');
  for (const x of f.ents.slice(0, 2)) say(x, f.right); assert.equal(f.byeAt, null); go(e, f.next - Date.now() + 100); assert.equal(f.news, false, 'announced only once'); go(e, T.ready); assert.equal(f.stage, 'ask');
  const two = mk(['A', 'B']), h = evening(two, [60, 50]); two.finaleStart(); go(two, T.count + 100); for (const x of h.ents) two.finaleAnswer(x.members[0], { optionIndex: h.right }); go(two, h.next - Date.now() + 100); assert.ok(!h.pair, 'two from the start: nothing to announce');
});
test('speed counts: first right answer +3, second +2, third +1, everybody else who is right just stops, wrong -3', () => {
  const e = mk(['A', 'B', 'C', 'D', 'E', 'F']), f = evening(e, [60, 55, 50, 45, 40, 35]); e.finaleStart(); go(e, T.count + 1000); const say = (n, o) => { e.finaleAnswer(f.ents[n].members[0], { optionIndex: o }); go(e, 300); };
  say(5, wrong(f)); say(3, f.right); say(0, f.right); say(4, f.right); say(1, f.right); say(2, f.right); assert.equal(f.stage, 'show'); assert.deepEqual(f.ents.map(x => x.change), [2000, 0, 0, 3000, 1000, -4500]);
  const two = mk(['A', 'B', 'C']), h = evening(two, [60, 50, 40]); two.finaleStart(); go(two, T.count + 1000); for (const x of h.ents) two.finaleAnswer(x.members[0], { optionIndex: h.right }); assert.deepEqual(h.ents.map(x => x.change), [3000, 3000, 3000], 'the same moment counts the same');
});
test('the steps go by questions, not by time, and every step has its own music, about as long as three questions can take', () => {
  const src = fs.readFileSync(path.join(__dirname, '../public/js/sounds.js'), 'utf8'), L = [...src.match(/STEPS = (\{[^}]*\})/)[1].matchAll(/'([\w-]+)': ([\d.]+)/g)]; assert.equal(L.length, 13);
  for (const [, n, sec] of L) { assert.ok(Number(sec) * 1000 > 2.8 * (T.limit + T.show + T.ready) - 500, n); const size = fs.statSync(path.join(__dirname, `../public/sounds/music/${n}.mp3`)).size; assert.ok(Math.abs(size / 14000 - Number(sec) - 1) < 2, n); }
  const e = mk(['A', 'B', 'C']), f = evening(e, [60, 60, 60]); e.finaleStart(); go(e, T.count + 100); const seen = [];
  for (let n = 0; n < 7; n++) { seen.push(f.speed); for (const x of f.ents) e.finaleAnswer(x.members[0], { optionIndex: f.right }); go(e, f.next - Date.now() + 100); go(e, T.ready); } assert.deepEqual(seen, [0, 0, 0, 1, 1, 1, 2]);
});
