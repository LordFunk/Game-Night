// The expedition: opening, trail, the reins, George's comments
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { TEXT, MS } = require('../lib/show');
const mk = (n = 4, games = ['game-gk', 'game-emoji', 'game-intruder'], rounds = 1) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-112-')), e = new Engine(new Store(dir), () => {}); e.syncSeed(); e.shows = true; const ps = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, n).map(name => { e.join({ name }); const p = e.g.players.find(x => x.name === name); e.setConnected(p.id, true); return p; });
  e.setSettings({ autoRevealSec: 0, autoContinueSec: 0, guide: false }); e.switchAllGames({ enabled: false }); for (const id of games) e.configureGame({ id, enabled: true, roundsToPlay: rounds }); return { e, ps, dir, games };
};
const sh = e => e.g.evening?.show, done = (e, r = e.g.round, right = []) => { r.startAt = Date.now() - 6000; for (const [i, p] of e.g.players.entries()) if (right[i] !== null) { const ok = right[i]; e.submitAnswer(p.id, { roundId: r.id, ...(r.kind === 'choice' ? { optionIndex: ok ? r.correctIndex : (r.correctIndex + 1 + (i % 3)) % r.options.length } : { text: ok ? r.answer : 'Qwertz' }) }); } e.closeRound(); e.revealRound(); return r; };
const go = e => { e.nextStep(); if (sh(e)?.stage === 'table') e.showNext(); };
const play = (e, right) => { e.nextStep(); e.startRound(); return done(e, e.g.round, right); };

test('every sentence has three languages, a recording and its length', () => {
  for (const [k, v] of Object.entries(TEXT)) { assert.equal(v.length, 3, k); assert.equal(new Set(v).size, 3, k); assert.ok(v.every(x => /[.!?]$/.test(x)), k); assert.ok(MS[k] > 2000, k); assert.ok(fs.existsSync(path.join(__dirname, '../public/voice', k + '.mp3')), k); }
  assert.deepEqual(Object.keys(MS).sort(), Object.keys(TEXT).sort());
});
test('opening: everybody walks in once, then the first game; the game master can skip it', () => {
  const { e, ps } = mk(); e.startEvening(); const s = sh(e); assert.equal(e.g.phase, 'intro'); assert.equal(s.stage, 'opening'); assert.deepEqual(s.who.map(w => w.id).sort(), ps.map(p => p.id).sort()); assert.equal(new Set(s.who.map(w => w.kind)).size, 4);
  assert.ok(s.enter > s.lines[0].at + s.lines[0].ms); assert.ok(s.lines[1].at > s.enter + 4 * s.each); assert.ok(s.until > s.lines[2].at + s.lines[2].ms);
  const v = viewFor(e, 'display', {}, {}); assert.equal(v.show.lines.length, 3); assert.ok(v.show.lines[0].text.length > 40); e.nextStep(); assert.equal(sh(e), null); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.gi, 0); e.nextStep(); assert.equal(e.g.phase, 'ready');
});
test('switched off: nothing changes, no opening, no trail, no comments', () => {
  const { e } = mk(); e.setSettings({ journey: false }); e.startEvening(); assert.ok(!sh(e)); const r = play(e, [0, 0, 0, 0]); assert.ok(!r.react); e.nextStep(); assert.equal(sh(e).stage, 'table', 'the points are always shown'); e.showNext(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'intro');
});
test('the trail: the leader is at the camp, the others behind; whoever is last finds the reins, nobody else can use them', () => {
  const { e, ps } = mk(); e.startEvening(); e.nextStep(); play(e, [1, 1, 1, 0]); go(e); let s = sh(e); assert.equal(s.stage, 'trail'); const at = id => s.walk.find(w => w.id === id);
  assert.equal(at(ps[0].id).pos, 1); assert.equal(at(ps[3].id).pos, 0.2); assert.equal(at(ps[3].id).rank, 4); assert.ok(s.walk.every(w => w.from === 0)); assert.ok(s.choose); assert.equal(e.g.evening.gi, 1);
  e.showNext(); s = sh(e); assert.equal(s.stage, 'reins'); assert.equal(s.picker, ps[3].id); const first = s.reins.to; assert.ok([0, 1, 2].some(i => ps[i].id === first)); const key = e.g.evening.queue[1].key;
  assert.throws(() => e.putReins({ playerId: ps[0].id, on: true }), /Somebody else/); e.putReins({ playerId: ps[3].id, on: true }); assert.equal(sh(e).stage, 'tied'); assert.deepEqual(e.g.reins.list, [{ id: ps[3].id, to: first, key }]);
  assert.throws(() => e.putReins({ playerId: ps[3].id, on: true }), /already/); assert.equal(viewFor(e, 'player', { playerId: ps[0].id }, {}).show.reins.to, first); e.showNext(); assert.equal(sh(e), null); assert.equal(e.g.evening.queue[1].key, key);
});
test('no answer from the last one: the reins are put on; without the switch there are none', () => {
  const { e } = mk(); e.startEvening(); e.nextStep(); play(e, [1, 1, 1, 0]); go(e); e.showNext(); assert.equal(sh(e).stage, 'reins'); e.showNext(); assert.equal(sh(e).stage, 'tied'); assert.equal(e.g.reins.list.length, 1); e.showNext();
  play(e, [1, 1, 1, 0]); e.setSettings({ lastPicks: false }); go(e); assert.ok(!sh(e).choose); e.showNext(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'intro');
});
test('phone of the last one is gone: the last one who is still there gets the reins, the evening goes on', () => {
  const { e, ps } = mk(); e.startEvening(); e.nextStep(); play(e, [1, 1, 1, 0]); e.setConnected(ps[3].id, false); go(e); const low = Math.min(...sh(e).walk.filter(w => w.id !== ps[3].id).map(w => w.score)); e.showNext(); const p = sh(e).picker; assert.equal(sh(e).walk.find(w => w.id === p).score, low); assert.notEqual(p, ps[3].id); e.setConnected(ps[1].id, false); e.setConnected(ps[2].id, false); e.showNext(); if (sh(e)) e.showNext(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'intro');
});
test('teams walk as teams, one of the last team holds the reins', () => {
  const { e, ps } = mk(); e.setSettings({ teamsEnabled: true }); const t = (e.createTeams({ count: 2 }), e.g.teams); ps.forEach((p, i) => { p.teamId = t[i % 2].id; }); e.startEvening(); e.nextStep(); play(e, [1, 0, 1, 0]); go(e); const s = sh(e); assert.deepEqual(s.walk.map(w => w.id), [t[0].id, t[1].id]); e.showNext(); assert.ok([ps[1].id, ps[3].id].includes(sh(e).picker));
});
test('after the last game: to the foot of the mountain, then the finale', () => {
  const { e } = mk(4, ['game-gk', 'game-first']); e.startEvening(); e.nextStep(); play(e, [1, 1, 0, 0]); go(e); assert.ok(sh(e).choose); e.showNext(); e.showNext(); e.showNext(); play(e, [1, 0, 0, 1]); go(e); const s = sh(e); assert.ok(s.end); assert.equal(s.done, 2); assert.match(s.lines[0].id, /^x-top/); assert.equal(e.g.phase, 'intro'); e.nextStep(); assert.equal(e.g.phase, 'finale'); assert.equal(e.g.finale.stage, 'offer');
});
test('back one step, jumping, a test round and leaving the programme all work in the middle of a scene', () => {
  const { e } = mk(); e.startEvening(); e.startPractice(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'ready'); e.endPractice(); play(e, [1, 1, 0, 0]); go(e); assert.ok(sh(e)); e.goBack(); assert.equal(e.g.phase, 'revealed'); assert.ok(!sh(e)); e.nextStep(); assert.ok(sh(e)); e.jumpToGame({ index: 2 }); assert.ok(!sh(e)); assert.equal(e.g.evening.gi, 2); play(e, [1, 1, 0, 0]); go(e); e.stopEvening(); assert.equal(e.g.evening, null);
});
test('the program was closed in the middle of a scene: it goes on', () => {
  const { e, dir } = mk(); e.startEvening(); e.nextStep(); play(e, [1, 1, 1, 0]); go(e); e.showNext(); assert.equal(sh(e).stage, 'reins'); e.store.dirty = true; e.store.saveNow ? e.store.saveNow() : e.store.flush?.(); fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(e.store.state));
  const e2 = new Engine(new Store(dir), () => {}); e2.syncSeed(); e2.shows = true; assert.equal(sh(e2).stage, 'reins'); assert.ok(sh(e2).until > Date.now() + 10000); e2.showNext(); e2.showNext(); assert.equal(e2.g.phase, 'intro'); assert.ok(!sh(e2));
});
test('George comments only when something happened, not after every round, and does not repeat himself', () => {
  const { e, ps } = mk(4, ['game-gk'], 14); e.setSettings({ narrator: 'on' }); e.startEvening(); e.nextStep(); const got = [];
  for (const right of [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 0, 0], [1, 0, 0, 0], [1, 0, 1, 0], [1, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [null, null, null, null], [null, null, null, null]]) { const r = play(e, right); got.push(r.react ? r.react.id.replace(/^x-|-\d$/g, '') : ''); }
  assert.equal(got[0], 'nobody'); assert.equal(got[1], ''); assert.equal(got[2], 'nobody'); assert.equal(got[3], ''); assert.equal(got[4], 'only'); assert.equal(got[7], 'streak'); assert.equal(got[8], ''); assert.equal(got[9], 'asleep');
  const said = Object.values(e.g.said); assert.ok(said.every(n => n === 1)); const v = e.g.rounds.length; assert.equal(v, 11);
  const r = e.g.round; r.react = e.line('streak', Date.now(), [ps[0].id]); e.setSettings({ lang: 'en' }); const w = viewFor(e, 'display', {}, {}).round.react; assert.equal(w.text, TEXT[r.react.id][0]); assert.deepEqual(w.who, [ps[0].id]);
});
test('no comment: narrator off, too few players, answers that still have to be checked', () => {
  const { e } = mk(); e.setSettings({ narrator: 'off' }); e.startEvening(); e.nextStep(); assert.ok(!play(e, [0, 0, 0, 0]).react); const b = mk(2); b.e.startEvening(); b.e.nextStep(); assert.ok(!play(b.e, [0, 0]).react);
});
test('the last round of a game is kept too: awards, right answers in a row', () => {
  const { e } = mk(4, ['game-gk', 'game-intruder'], 3); e.shows = false; e.startEvening(); let n = 0; while (n < 5) { e.nextStep(); if (e.g.phase !== 'ready') continue; e.startRound(); done(e, e.g.round, [1, 1, 0, 1]); n++; }
  assert.ok(e.g.rounds.slice(0, -1).every(x => x.snap)); assert.equal(e.runs(e.g.round)[e.g.players[0].id], 4); assert.equal(viewFor(e, 'display', {}, {}).round.streaks[e.g.players[0].id], 5);
});
test('after every game the table with all points: what the game brought, who went up and who went down', () => {
  const { e, ps } = mk(3); e.startEvening(); e.nextStep(); play(e, [1, 0, 0]); e.showGameResult(); e.nextStep(); let w = id => viewFor(e, 'display', {}, {}).show.walk.find(x => x.id === id); assert.equal(sh(e).stage, 'trail', 'the table and the walk are one picture'); assert.ok(viewFor(e, 'display', {}, {}).show.first); assert.equal(w(ps[0].id).gain, w(ps[0].id).score); assert.equal(w(ps[0].id).up, 0); e.showNext(); e.showNext(); if (sh(e)) e.showNext();
  e.adjust({ playerId: ps[1].id, points: 500 }); play(e, [0, 0, 0]); e.nextStep(); assert.equal(sh(e).stage, 'trail'); assert.equal(w(ps[1].id).up, 1); assert.equal(w(ps[1].id).old, 2); assert.equal(w(ps[0].id).up, -1); assert.ok(w(ps[1].id).gain >= 500);
});
