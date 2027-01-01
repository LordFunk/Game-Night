// v1.4: everything from the first real evening with 1.3
process.env.PARTY_GAMES = '1';   // the party games rest, but their code is still tested
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { parse } = require('../lib/lists'), F = require('../lib/finale').T;
const mk = (n = 3) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-111-'))), () => {}); e.syncSeed(); e.recording = () => ({ url: '/x.mp3', ms: 3000 }); const ps = ['A', 'B', 'C', 'D', 'E'].slice(0, n).map(name => { const r = e.join({ name }); return r.player || e.g.players.find(p => p.name === name); }); return { e, ps }; };
const at = (t, f) => { const real = Date.now; Date.now = () => t; try { return f(); } finally { Date.now = real; } };
test('George reads: the question is not on any screen, but everybody can write and send', () => {
  const { e, ps } = mk(); e.setSettings({ autoRevealSec: 0 }); e.loadItem('kn-2'); e.startRound(); const r = e.g.round, s = r.startAt, t = s - 1000;
  at(t, () => { for (const v of [viewFor(e, 'player', { playerId: ps[0].id }, {}), viewFor(e, 'display', {}, {}), viewFor(e, 'host', {}, {})]) { assert.equal(v.round.prompt, undefined); assert.ok(v.round.hearing); assert.ok(!JSON.stringify(v.round).includes(r.prompt)); } });
  at(t, () => e.submitAnswer(ps[1].id, { text: '21', roundId: r.id })); at(t + 300, () => e.submitAnswer(ps[0].id, { text: '21', roundId: r.id }));
  assert.throws(() => at(s - 5000, () => e.submitAnswer(ps[2].id, { text: '21', roundId: r.id })), /countdown/);
  at(s + 100, () => { const v = viewFor(e, 'player', { playerId: ps[0].id }, {}); assert.equal(v.round.prompt, r.prompt); assert.ok(!v.round.hearing); });
  at(s + 2000, () => e.closeRound()); const p = id => r.answers.find(a => a.playerId === id).points; assert.deepEqual([p(ps[1].id), p(ps[0].id)], [105, 100]);   // whoever was first gets the bonus, also while he reads
  const { e: e2 } = mk(); e2.loadItem('tr-1' in {} ? 'tr-1' : e2.lib.playlists.find(x => x.id === 'game-gk').itemIds[0]); e2.startRound(); at(e2.g.round.startAt - 500, () => { assert.ok(viewFor(e2, 'display', {}, {}).round.prompt); });   // other games stay as they were
});
test('Blurry reveal is Picture reveal now, also in a game that is already installed; an own name stays', () => {
  const { e } = mk(1), g = () => e.lib.playlists.find(p => p.id === 'game-blur'); for (const [was, now] of [['Blurry reveal', 'Picture reveal'], ['My pictures', 'My pictures']]) { g().name = was; delete e.lib.contentV23; e.syncSeed(); assert.equal(g().name, now); }
});
test('Blink quiz: 5 seconds; Stop the clock and Bad tooth are off', () => {
  const { e } = mk(1); e.loadItem(e.lib.playlists.find(p => p.id === 'game-flash').itemIds[0]); assert.equal(e.g.round.flashSec, 5); e.updateRound({ flashSec: 9 }); assert.equal(e.g.round.flashSec, 5); e.updateRound({ flashSec: 2 }); assert.equal(e.g.round.flashSec, 2);
  for (const id of ['game-stop', 'game-croc']) assert.equal(e.lib.playlists.find(p => p.id === id).enabled, false);
});
test('finale: question, answer with time to look up, 3 seconds, next question; faster after every third one', () => {
  const { e } = mk(4); e.g.phase = 'revealed'; e.openFinale(); e.finaleYes(); e.finaleStart(); const f = e.g.finale, rates = []; let t = f.askAt + 1;
  for (let q = 1; q <= 7; q++) {
    at(t, () => e.finaleTick(t)); assert.equal(f.stage, 'ask'); assert.equal(f.q, q); rates.push(f.rate); at(t + 100, () => { for (const x of f.ents) if (!x.out) e.finaleAnswer(x.members[0], { optionIndex: f.right }); });
    assert.equal(f.stage, 'show'); const v = e.finaleView('display'); assert.equal(v.right, f.right); const next = f.next; assert.ok(next - (t + 100) >= 6000 - 5); assert.ok(F.show >= 6000);
    at(next, () => e.finaleTick(next)); assert.equal(f.stage, 'count'); assert.equal(f.askAt - next, 3000); assert.equal(e.finaleView('display').prompt, undefined); t = f.askAt + 1;
  }
  assert.ok(rates[0] === rates[2] && rates[3] > rates[2] && rates[6] > rates[5]);
});
test('the final table has every game, all points and stays until the host closes it', () => {
  const { e, ps } = mk(4); e.startEvening({ gameIds: ['game-knew'] }); e.g.evening.queue[0].itemIds.length = 1; e.nextStep(); if (e.g.phase === 'ready') e.startRound(); const r = e.g.round; at(r.startAt + 1000, () => { ps.forEach((p, i) => e.submitAnswer(p.id, { text: i < 2 ? r.answer : 'nonsense', roundId: r.id })); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); });
  e.endGame(); e.skipAwards(); assert.throws(() => e.showFinalTable({}), /winner/); for (let i = 0; i < 6; i++) { e.g.finalWinnerAt = 0; e.revealNext(); } e.g.finalWinnerAt = 1;
  e.showFinalTable({}); const v = viewFor(e, 'display', {}, {}).final; assert.ok(v.tableOn); assert.equal(v.table.cols.length, 1); assert.equal(v.table.rows.length, 4); for (const x of v.table.rows) assert.equal(Math.round((Object.values(x.by).reduce((a, b) => a + b, 0) + x.rest) * 100), Math.round(x.total * 100)); assert.equal(v.table.rows[0].rank, 1);
  e.showFinalTable({ on: false }); assert.ok(!viewFor(e, 'player', { playerId: ps[0].id }, {}).final.tableOn); assert.ok(viewFor(e, 'player', { playerId: ps[0].id }, {}).final.table);
});
test('only a right answer can be the fastest: quick and wrong gets nothing, no sign either, in every question game and also when the host decides later', () => {
  const ids = ['gk', 'write', 'knew', 'lying', 'intruder', 'first', 'anagram', 'flash', 'sound', 'doodle', 'outline', 'emoji', 'blur']; let n = 0;
  for (const k of ids) {
    const { e, ps } = mk(); e.setSettings({ autoRevealSec: 0, narrator: 'off' }); const id = e.lib.playlists.find(p => p.id === 'game-' + k).itemIds.find(i => e.item(i)); if (!id) continue; n++;
    e.loadItem(id); e.startRound(); const r = e.g.round, s = r.startAt + e.openMs(r), ans = ok => r.kind === 'choice' ? { optionIndex: ok ? r.correctIndex : (r.correctIndex + 1) % r.options.length } : { text: ok ? r.answer : 'Qwertz' };
    const go = (i, ms, ok) => at(s + ms, () => e.submitAnswer(ps[i].id, { ...ans(ok), roundId: r.id })); go(0, 300, false); go(1, 900, true); go(2, 1500, true); at(s + 3000, () => { e.closeRound(); e.revealRound(); });
    const v = viewFor(e, 'display', {}, {}).round.results, f = i => v.find(a => a.playerId === ps[i].id); assert.equal(f(0).fast, undefined, k); assert.equal(f(1).fast, 5, k); assert.equal(f(2).fast, undefined, k); assert.equal(e.g.ledger.filter(x => x.playerId === ps[0].id && x.points > 0).length, 0, k);
    if (k !== 'gk') continue; const no = r.no, a = i => r.answers.find(x => x.playerId === ps[i].id); e.loadItem(e.lib.playlists.find(p => p.id === 'game-gk').itemIds[3]);
    e.reviewAnswer({ answerId: a(1).id, correct: false, roundNo: no }); assert.equal(a(1).points, 0); assert.ok(!a(1).fast); assert.equal(a(2).fast, 5);
    e.reviewAnswer({ answerId: a(1).id, correct: true, roundNo: no }); assert.equal(a(1).fast, 5); assert.ok(!a(2).fast);
  }
  assert.ok(n >= 12);
});
