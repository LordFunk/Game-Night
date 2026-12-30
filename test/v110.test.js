'use strict';
// Crap, I knew that
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { ITEMS } = require('../lib/seed'), { judgeTyped } = require('../lib/typed'), { viewFor } = require('../lib/views'), K = require('../lib/knew.json');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn110-'))), () => {}); e.syncSeed(); return e; }, by = id => ITEMS.find(i => i.id === 'kn-' + id), ok = (id, t) => judgeTyped(t, by(id)).status === 'correct';
test('every question is complete in three languages, its own answer counts in all of them, the wrong ones never do', () => {
  assert.equal(new Set(K.map(k => k.id)).size, K.length);
  for (const k of K) { const i = by(k.id); for (const l of [i, i.i18n.de, i.i18n.sv]) { assert.ok(l.prompt && l.answer && l.prompt.length <= 110, k.q[0]); assert.ok(ok(k.id, l.answer), l.answer); } for (const w of k.wrong) assert.notEqual(judgeTyped(w, i).status, 'correct', w); for (const w of k.ok || []) assert.ok(ok(k.id, w), w); }
});
test('what people really type', () => {
  const id = q => K.find(k => k.q[0].startsWith(q)).id, yes = (q, ...L) => L.forEach(t => assert.ok(ok(id(q), t), q + ' ' + t)), no = (q, ...L) => L.forEach(t => assert.ok(!ok(id(q), t), q + ' ' + t));
  yes('Add up all the dots', '21', 'twenty one', 'einundzwanzig'); no('Add up all the dots', '22', '12');
  yes('In which year did the Berlin Wall', '1989', '89'); no('In which year did the Berlin Wall', '1990', '88');
  yes('Which organ in your body makes insulin', 'pancreas', 'the pancreas', 'Bauchspeicheldruse', 'bukspottkörtel'); no('Which organ in your body makes insulin', 'liver');
  yes('Forrest Gump', 'like a box of chocolates', 'Pralinen', 'en chokladask'); yes('Your skin makes it', 'D', 'vitamin d'); no('Your skin makes it', 'C', 'vitamin b');
  yes('Marty McFly', 'delorian'); yes('Harry Potter gets', 'hedvig'); yes('Which blood type', '0-', 'O negative'); no('Which blood type', 'AB positive');
});
test('the game is in the programme, also after an update, and plays from start to end', () => {
  const e = mk(), pl = e.lib.playlists.find(p => p.id === 'game-knew'); assert.equal(pl.itemIds.length, K.length); assert.equal(pl.enabled !== false, true); const o = e.lib.gameOrder; if (o) assert.equal(o.indexOf('game-knew'), o.indexOf('game-write') + 1);
  const p = e.join({ name: 'A' }).player || e.g.players[0]; e.startEvening({ gameIds: ['game-knew'] }); let n = 0; for (let k = 0; k < 60 && !e.g.evening.done && e.g.phase !== 'finale' && e.g.phase !== 'ended'; k++) { if (e.g.phase === 'ready') { e.startRound(); e.g.round.startAt = Date.now() - 1000; e.submitAnswer(p.id, { text: e.item(e.g.round.itemId).answer, roundId: e.g.round.id }); if (e.g.phase === 'playing') e.closeRound(); if (e.g.phase === 'closed') e.revealRound(); n++; } else e.nextStep(); }
  assert.equal(n, 8); assert.ok(e.scores().players[p.id] > 0);
});
test('15 seconds after George, 5 more to read when he is silent; fast answers get more', () => {
  for (const [voice, lim] of [[true, 15], [false, 20]]) {
    const e = mk(), P = ['A', 'B', 'C'].map(name => { const p = e.join({ name }); return p.player || e.g.players.find(x => x.name === name); }); e.recording = () => (voice ? { url: '/x.mp3', ms: 3000 } : null);
    e.loadItem('kn-2'); e.startRound(); const r = e.g.round, real = Date.now, s = r.startAt; assert.equal(r.scoring.timeLimitSec, lim); if (voice) assert.throws(() => e.submitAnswer(P[0].id, { text: '21' }, s - 5000), /countdown/);
    try { [1, 7, 14.9].forEach((x, i) => { const at = s + (x + lim - 15) * 1000; Date.now = () => at; e.submitAnswer(P[i].id, { text: '21', roundId: r.id }, at); }); } finally { Date.now = real; }
    assert.deepEqual(r.answers.map(a => a.points), [10, 7, 2]);
  }
});
test('the first right answer gets 2 points more; it moves on when the answer is changed, rejected or approved', () => {
  const e = mk(), P = ['A', 'B', 'C'].map(name => { const p = e.join({ name }); return p.player || e.g.players.find(x => x.name === name); }), sum = p => e.g.ledger.filter(x => x.playerId === p.id && !x.placement).reduce((n, x) => n + x.points, 0), real = Date.now;
  e.setSettings({ autoRevealSec: 0 }); e.recording = () => ({ url: '/x.mp3', ms: 3000 }); e.loadItem('kn-2'); e.updateRound({ autoClose: false }); e.startRound(); const r = e.g.round, s = r.startAt, say = (p, x, text) => { const at = s + x * 1000; Date.now = () => at; e.submitAnswer(p.id, { text, roundId: r.id }, at); };
  try { say(P[0], 1, '21'); say(P[1], 2, '21'); say(P[2], 1.5, '99'); say(P[0], 7, '99'); say(P[0], 8, '21'); e.closeRound(); } finally { Date.now = real; }
  const of = p => r.answers.filter(a => a.playerId === p.id && a.status !== 'voided').pop();
  assert.deepEqual(P.map(sum), [6, 12, 0]); assert.equal(of(P[1]).points, 12); e.revealRound();
  assert.equal(viewFor(e, 'player', { playerId: P[1].id }, {}).round.results.find(a => a.playerId === P[1].id).fast, 2);
  e.reviewAnswer({ answerId: of(P[2]).id, correct: true }); assert.deepEqual(P.map(sum), [6, 10, 12]);      // approved: that one was first
  e.reviewAnswer({ answerId: of(P[2]).id, correct: false }); assert.deepEqual(P.map(sum), [6, 12, 0]); assert.equal(of(P[2]).points, 0);
  e.awardCustom({ answerId: of(P[1]).id, points: 0 }); assert.deepEqual(P.map(sum), [8, 0, 0]); assert.equal(of(P[0]).points, 8);
});
test('no bonus where speed does not count', () => {
  const e = mk(), p = e.join({ name: 'A' }).player || e.g.players[0]; e.setSettings({ timeMode: 'off' }); e.loadItem('kn-2'); e.startRound(); const r = e.g.round; r.startAt = Date.now() - 500; e.submitAnswer(p.id, { text: '21', roundId: r.id }); if (e.g.phase === 'playing') e.closeRound(); assert.equal(r.answers[0].points, 10); assert.ok(!r.answers[0].fast);
});
