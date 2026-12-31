// 100 points, every round counts, Professor, Dominator, Secret gambler, fastest in a row, streak breaker
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { pointsFor } = require('../lib/scoring'), { PRESETS } = require('../lib/seed');
const mk = (n = 3, games = [['game-gk', 14]]) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-113-'))), () => {}); e.syncSeed(); for (const name of ['A', 'B', 'C', 'D'].slice(0, n)) e.join({ name }); e.setSettings({ autoRevealSec: 0, autoContinueSec: 0, narrator: 'off' }); e.switchAllGames({ enabled: false }); for (const [id, r] of games) e.configureGame({ id, enabled: true, roundsToPlay: r }); return e; };
const P = (e, i) => e.g.players[i].id;
// t: seconds of the answer (negative = wrong, null = no answer)
const play = (e, t) => { e.nextStep(); if (e.g.phase === 'intro') e.nextStep(); e.startRound(); const r = e.g.round, s = Date.now() - 19000; r.startAt = s; t.forEach((x, i) => { if (x !== null) { const ok = x > 0, at = s + Math.abs(x) * 1000, real = Date.now; Date.now = () => at; try { e.submitAnswer(P(e, i), { roundId: r.id, ...(r.kind === 'choice' ? { optionIndex: ok ? r.correctIndex : (r.correctIndex + 1) % r.options.length } : { text: ok ? r.answer : 'Qwertz' }) }, at); } finally { Date.now = real; } } }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); return r; };
const ex = (r, id) => r.answers.filter(a => a.status !== 'voided').find(a => a.playerId === id)?.extra || {};
const sum = (e, id, x) => e.g.ledger.filter(l => l.playerId === id && l.x === x).reduce((n, l) => n + l.points, 0);

test('100 points at once, never less than 10 for a right answer, 0 for a wrong one', () => {
  for (const p of PRESETS.filter(p => p.scoring.deduction === 1)) { const s = p.scoring; assert.equal(s.maxPoints, 100); assert.equal(pointsFor(0, s), 100, p.id); assert.equal(pointsFor(s.timeLimitSec * 1000 - 1, s), 10, p.id); assert.equal(s.wrongPenalty || 0, 0); const mid = pointsFor(s.timeLimitSec * 500, s); assert.ok(p.id === 'preset-reaction' || (mid > 45 && mid < 65), p.id + mid); }
  const e = mk(); e.startEvening(); const r = play(e, [1, -1, 9.5]); const pts = i => r.answers.find(a => a.playerId === P(e, i)).points; assert.ok(pts(0) > 90); assert.equal(pts(1), 0); assert.ok(pts(2) >= 10 && pts(2) < 20);
});
test('the points of every round are in the table', () => {
  const e = mk(2, [['game-gk', 3]]); e.startEvening(); let n = 0; for (let i = 0; i < 3; i++) { const r = play(e, [1, 5]); n += r.answers.find(a => a.playerId === P(e, 0)).points; assert.equal(e.scores().players[P(e, 0)], n); }
  const l = e.g.lastSettle; assert.equal(l.rows[0].points, n); assert.equal(l.byPlace, false); assert.ok(!e.g.ledger.some(x => x.placement));
});
test('games played for real give points for the place, never the seconds', () => {
  const e = mk(3, [['game-chop', 1], ['game-gk', 1]]); e.startEvening(); e.nextStep(); e.startRound(); e.manualScores({ scores: [{ playerId: P(e, 0), points: 61 }, { playerId: P(e, 1), points: 40 }] }); e.closeRound(); e.revealRound(); assert.deepEqual([0, 1, 2].map(i => e.scores().players[P(e, i)]), [60, 100, 30]); assert.ok(e.g.lastSettle.byPlace);
  play(e, [1, -1, -1]); const sc = e.scores().players; assert.ok(sc[P(e, 0)] > 150 && sc[P(e, 0)] < 170); assert.equal(sc[P(e, 1)], 100);
});
test('fastest right answer: 5 points, in a row 10, 15 … 25 at most; the one who ends it gets what it was worth', () => {
  const e = mk(); e.startEvening(); const [a, b] = [P(e, 0), P(e, 1)]; assert.equal(ex(play(e, [1, 2, 3]), a).fast, 5); assert.equal(ex(play(e, [1, 2, 3]), a).fast, 10); assert.equal(ex(play(e, [2, -1, 3]), a).fast, 15, 'quick and wrong does not end it');
  const r = play(e, [3, 1, 4]); assert.deepEqual(ex(r, b), { fast: 5, breaker: 15 }); assert.equal(ex(r, a).fast, undefined); assert.deepEqual(ex(play(e, [1, 2, 3]), a), { fast: 5 }, 'one in a row is no streak yet'); assert.equal(e.g.feats[b].broke, 1);
  play(e, [-1, -1, null]); assert.equal(ex(play(e, [1, 2, 3]), a).fast, 5, 'nobody was right: it starts again'); assert.deepEqual([1, 2, 3, 4, 5].map(() => ex(play(e, [1, 2, 3]), a).fast), [10, 15, 20, 25, 25]); assert.deepEqual(ex(play(e, [3, 1, 4]), b), { fast: 5, breaker: 25 }); play(e, [1, 2, 3]);
  const v = viewFor(e, 'display', {}, {}).round.results.find(x => x.playerId === a); assert.equal(v.extra.fast, 5);
});
test('The Professor: 50 points for 10 right answers in a row, then 10 each time, until the first wrong one; that is also a streak to break', () => {
  const e = mk(); e.startEvening(); const a = P(e, 0), c = P(e, 2); for (let i = 1; i <= 9; i++) assert.equal(ex(play(e, [5, -1, null]), a).prof, undefined, i); assert.equal(ex(play(e, [5, -1, null]), a).prof, 50); assert.equal(ex(play(e, [5, -1, null]), a).prof, 10); assert.equal(sum(e, a, 'prof'), 60);
  const r = play(e, [-2, -1, 4]); assert.equal(ex(r, a).prof, undefined); assert.equal(ex(r, c).breaker, 35, "25 for the fastest row, 10 for the Professor"); assert.equal(ex(play(e, [5, -1, null]), a).prof, undefined, 'starts from zero');
  const { computeAwards } = require('../lib/awards'), w = computeAwards(e.g); assert.deepEqual(w.find(x => x.key === 'professor'), { key: 'professor', ids: [a], value: 60 }); assert.deepEqual(w.find(x => x.key === 'breaker').ids, [c]);
});
test('a decision of the host about an earlier round moves everything that follows', () => {
  const e = mk(); e.startEvening(); const [a, b] = [P(e, 0), P(e, 1)]; play(e, [1, 2, 3]); const r = play(e, [1, 2, 3]), r3 = play(e, [1, 2, 3]); assert.equal(ex(r3, a).fast, 15);
  e.reviewAnswer({ answerId: r.answers.find(x => x.playerId === a).id, correct: false, roundNo: r.no }); assert.deepEqual(ex(r3, a), { fast: 5 }); const r2 = e.g.rounds[1].snap; assert.equal(ex(r2, b).fast, 5);
  const total = id => e.g.ledger.filter(l => l.playerId === id).reduce((n, l) => n + l.points, 0); assert.equal(e.scores().players[a], total(a)); assert.equal(r3.answers.find(x => x.playerId === a).points, pointsFor(1000, r3.scoring) + 5);
  const n = e.g.ledger.length; e.extras(); e.extras(); assert.equal(e.g.ledger.length, n, 'working it out again changes nothing');
});
test('The Dominator: the third won game in a row gives 10, the fourth 10 more; whoever ends it gets 10', () => {
  const games = ['game-gk', 'game-lying', 'game-first', 'game-intruder', 'game-sound', 'game-doodle'].map(g => [g, 1]), e = mk(3, games); e.startEvening(); const [a, b] = [P(e, 0), P(e, 1)], dom = id => sum(e, id, 'dom');
  play(e, [1, 3, 5]); play(e, [1, 3, 5]); assert.equal(dom(a), 0); play(e, [1.5, 3, 5]); assert.equal(dom(a), 10); assert.deepEqual(e.g.lastSettle.extra, [{ id: a, x: 'dom', p: 10 }]); play(e, [1.5, 3, 5]); assert.equal(dom(a), 20); play(e, [9, 2, 5]); assert.equal(dom(a), 20); assert.ok(e.g.ledger.some(l => l.playerId === b && l.x === 'breaker' && l.xk && l.points === 10)); play(e, [1.5, 3, 5]); assert.equal(dom(a), 20, 'starts again');
  assert.equal(require('../lib/awards').computeAwards(e.g).find(x => x.key === 'dominator').value, 20);
  const s = e.scores().players[a]; assert.equal(s, e.g.ledger.filter(l => l.playerId === a).reduce((n, l) => n + l.points, 0));
});
test('The Dominator with teams: the team gets the points', () => {
  const e = mk(4, ['game-gk', 'game-lying', 'game-first'].map(g => [g, 1])); e.createTeams({ count: 2 }); e.setSettings({ teamsEnabled: true }); e.g.players.forEach((p, i) => { p.teamId = e.g.teams[i % 2].id; }); e.startEvening(); for (let i = 0; i < 3; i++) play(e, [1, 5, 1.2, 6]); assert.equal(e.g.ledger.filter(l => l.x === 'dom' && l.teamId === e.g.teams[0].id && !l.playerId).length, 1);
});
test('Secret gambler: once an evening, only before a game with right answers, doubles every right answer; nobody else sees it', () => {
  const e = mk(3, [['game-map', 1], ['game-gk', 2], ['game-lying', 1]]); e.startEvening(); const [a, b] = [P(e, 0), P(e, 1)], me = id => viewFor(e, 'player', { playerId: id }, {}).me.gamble; assert.deepEqual(me(a), { ok: false, on: false, last: false }); assert.throws(() => e.setGamble(a, { on: true }), /Not in this game/); e.jumpToGame({ index: 1 });
  assert.deepEqual(me(a), { ok: true, on: false, last: false }); e.setGamble(a, { on: true }); e.setGamble(a, { on: false }); assert.equal(me(a).on, false); e.setGamble(a, { on: true }); assert.equal(me(a).on, true); for (const v of [viewFor(e, 'player', { playerId: b }, {}), viewFor(e, 'display', {}, {})]) assert.ok(!JSON.stringify(v).includes('"on":true'));
  const r = play(e, [4, 2, 3]), base = pointsFor(4000, r.scoring); assert.equal(ex(r, a).gamble, base); assert.equal(r.answers.find(x => x.playerId === a).points, base * 2); assert.throws(() => e.setGamble(b, { on: true }), /right before/); const w = play(e, [-2, 3, 4]); assert.deepEqual(ex(w, a), {});
  e.nextStep(); assert.deepEqual(me(a), { used: true }); assert.throws(() => e.setGamble(a, { on: true }), /already used/); e.setGamble(b, { on: true }); assert.equal(e.g.feats[a].gamble, base);
});
test('an update turns 10 points into 100 and starts with General knowledge only; own scoring grows with it', () => {
  const e = mk(); e.lib.presets.push({ id: 'mine', name: 'Mine', scoring: { maxPoints: 10, deduction: 2, minPoints: 1, intervalSec: 3, timeLimitSec: 30, wrongPenalty: 1 } }); e.lib.presets.find(p => p.id === 'preset-quick').scoring.maxPoints = 10; e.setSettings({ placementMode: true }); e.switchAllGames({ enabled: true }); delete e.lib.contentV24; e.syncSeed();
  assert.deepEqual(e.lib.presets.find(p => p.id === 'mine').scoring, { maxPoints: 100, deduction: 20, minPoints: 10, intervalSec: 3, timeLimitSec: 30, wrongPenalty: 10, falseStartPenalty: 0 }); assert.equal(e.lib.presets.find(p => p.id === 'preset-quick').scoring.maxPoints, 100); assert.equal(e.g.settings.placementMode, false); assert.deepEqual(e.lib.playlists.filter(p => p.enabled).map(p => p.id), ['game-gk']);
});
test('longest list 100, funniest answer 100, the others their share', () => {
  const e = mk(3); e.loadItem('l-eu'); e.updateRound({ countdownSec: 0, autoClose: false }); e.startRound(); const r = e.g.round, all = r.answerList.map(x => x.main); e.submitAnswer(P(e, 0), { items: all.slice(0, 20) }); e.submitAnswer(P(e, 1), { items: all.slice(0, 5) }); e.submitAnswer(P(e, 2), { items: all.slice(0, 15) }); if (e.g.phase === 'playing') e.closeRound(); assert.deepEqual([0, 1, 2].map(i => r.answers.find(a => a.playerId === P(e, i)).points), [100, 25, 75]);
});
