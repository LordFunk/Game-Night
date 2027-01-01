// After New Year's Eve: the first tap counts, time for long answers, the last one chooses who pulls, 12 emojis, places without their country
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = (n = 4) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-v119-'))), () => {}); e.syncSeed(); for (let i = 0; i < n; i++) { const p = e.join({ name: 'P' + i }); (p.player || p).connected = true; } for (const p of e.g.players) p.connected = true; return e; };
const open = (e, game, pick = () => true) => { const id = e.lib.playlists.find(p => p.id === game).itemIds.find(i => pick(e.item(i))); e.g.phase = 'lobby'; e.g.round = null; e.loadItem(id, { gameKey: 'k' }); e.g.round.gameId = game; e.startRound(); return e.g.round; };
test('Guess the doodle: the first tap counts, later ones do nothing; General knowledge can still be changed', () => {
  const e = mk(), r = open(e, 'game-doodle'), id = e.g.players[0].id, wrong = (r.correctIndex + 1) % r.options.length; e.submitAnswer(id, { optionIndex: wrong }, r.startAt + 2000); assert.ok(e.submitAnswer(id, { optionIndex: r.correctIndex }, r.startAt + 3000).late);
  const A = r.answers.filter(a => a.playerId === id && a.status !== 'voided'); assert.equal(A.length, 1); assert.equal(A[0].optionIndex, wrong); const v = viewFor(e, 'player', { playerId: id }, {}).round; assert.ok(v.once); assert.equal(v.canAnswer, false); assert.equal(e.playerDone(e.g.players[0]), true);
  const f = mk(), q = open(f, 'game-gk'), me = f.g.players[0].id; f.submitAnswer(me, { optionIndex: (q.correctIndex + 1) % 4 }, q.startAt + 2000); f.submitAnswer(me, { optionIndex: q.correctIndex }, q.startAt + 3000); assert.equal(q.answers.filter(a => a.status === 'correct').length, 1);
});
test('long answers get five seconds more, short ones do not', () => {
  const e = mk(), len = i => (i.options || []).join('').length, long = open(e, 'game-gk', i => len(i) > 110), a = long.scoring.timeLimitSec, short = open(mk(), 'game-gk', i => len(i) > 0 && len(i) < 40), b = short.scoring.timeLimitSec; assert.equal(a - b, 5); assert.equal(long.scoring.graceSec - short.scoring.graceSec, 5);
});
test('the last one chooses who pulls, and gets the points of exactly that player', () => {
  const e = mk(), key = 'k2', ids = e.g.players.map(p => p.id), walk = ids.map((id, i) => ({ id, rank: i + 1, score: 400 - i * 100, pos: 1 })); e.g.phase = 'intro'; e.g.reins = { list: [] }; e.g.evening = { queue: [{ key: 'k1', playlistId: 'game-gk', itemIds: ['x'] }, { key, playlistId: 'game-gk', itemIds: ['x'] }], gi: 1, ii: -1, done: false };
  const q = { id: ids[3], player: ids[3], to: ids[0], can: ids.slice(0, 3), key }; e.setShow({ stage: 'reins', at: Date.now(), walk, done: 1, lines: [], picker: ids[3], reins: q, until: Date.now() + 60000 });
  assert.deepEqual(viewFor(e, 'player', { playerId: ids[3] }, {}).show.reins.can, ids.slice(0, 3)); assert.throws(() => e.putReins({ playerId: ids[3], on: true, to: ids[3] }), /list/); assert.throws(() => e.putReins({ playerId: ids[1], on: true, to: ids[0] }), /Somebody else/); e.putReins({ playerId: ids[3], on: true, to: ids[2] }); assert.deepEqual(e.g.reins.list, [{ id: ids[3], to: ids[2], key }]); assert.ok(!/-[12]$/.test(e.g.evening.show.lines[0].id), 'nobody calls him the leader'); e.endShow();
});
test('never more than 12 emojis, and no place gives its country away', () => {
  const e = mk(1), n = s => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length; for (const i of e.lib.items.filter(x => /^e-\d+$/.test(x.id))) for (const t of [i.prompt, i.i18n?.de?.prompt, i.i18n?.sv?.prompt].filter(Boolean)) assert.ok(n(t) <= 12, t);
  for (const i of e.lib.items.filter(x => x.kind === 'pin')) assert.ok(!/capital of|Alaska|Hawaii|Hauptstadt|huvudstad/.test(i.prompt + i.i18n.de.prompt + i.i18n.sv.prompt), i.prompt);
});
