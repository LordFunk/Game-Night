// What is it called? (invent a title, find the real one)
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
function mk(n = 3) { const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-932-'))), e = new Engine(store, () => {}), ps = ['Anna', 'Bo', 'Cecilia', 'Dag'].slice(0, n).map(name => e.join({ name })); return { e, store, id: i => ps[i].playerId }; }
const see = (e, role, pid) => viewFor(e, role, { playerId: pid }, { displays: 0 }).round;
const open = e => { const it = e.lib.items.find(i => i.kind === 'bluff'); e.loadItem(it.id); e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; };

test('titles: from inventing to points, nothing leaks before the reveal', () => {
  const { e, id } = mk(4), r = open(e), all = () => JSON.stringify([see(e, 'display'), see(e, 'player', id(0)), see(e, 'host')]);
  assert.ok(!all().includes(r.answer)); assert.ok(!all().includes(r.explanation)); assert.ok(/^\/pictures\/p\d+\.jpg$/.test(r.mediaUrl));
  assert.throws(() => e.submitAnswer(id(0), { text: ' ' }), /Write a title/); assert.throws(() => e.submitAnswer(id(0), { text: r.answer.toLowerCase() + '.' }), /Too close/); assert.throws(() => e.submitAnswer(id(0), { text: r.answer + 'x' }), /Too close/);
  e.submitAnswer(id(0), { text: 'first try' }); e.submitAnswer(id(0), { text: '“the lost sock.”' }); e.submitAnswer(id(1), { text: 'The Lost Sock' }); e.submitAnswer(id(2), { text: 'monday' });
  assert.ok(!JSON.stringify([see(e, 'display'), see(e, 'player', id(3))]).includes('Sock')); e.closeRound();
  const b = r.bluff, opt = t => b.opts.find(o => o.text === t); assert.equal(b.opts.length, 4); assert.deepEqual(opt('The lost sock').by, [id(0), id(1)]); assert.ok(opt('Monday'));
  const seen = all(); assert.ok(!seen.includes('"truth"')); assert.ok(!seen.includes('"by"')); assert.ok(see(e, 'player', id(0)).bluff.opts.find(o => o.text === 'The lost sock').own);
  assert.throws(() => e.bluffVote(id(0), { id: opt('The lost sock').id }), /your own/); const real = b.opts.find(o => o.truth).id;
  e.bluffVote(id(0), { id: opt('Monday').id }); e.bluffVote(id(0), { id: real }); e.bluffVote(id(2), { id: opt('The lost sock').id }); e.bluffVote(id(3), { id: opt('The lost sock').id });
  e.revealRound(); const P = i => r.answers.find(a => a.playerId === id(i) && a.status === 'scored'); assert.deepEqual([0, 1, 2].map(i => P(i).points), [80, 40, 0]); assert.equal(P(3).points, 0); assert.equal(P(0).rank, 1);
  const v = see(e, 'display').bluff.opts.find(o => o.truth); assert.deepEqual(v.votes, [id(0)]); assert.throws(() => e.bluffVote(id(1), { id: real }), /not open/);
});
test('titles: nobody writes anything: other paintings fill the list; short titles may be similar', () => {
  const { e, id } = mk(2), r = open(e); e.closeRound(); assert.equal(r.bluff.opts.length, 4); assert.equal(r.bluff.opts.filter(o => o.truth).length, 1); e.bluffVote(id(0), { id: r.bluff.opts.find(o => o.truth).id }); e.revealRound(); assert.equal(e.g.ledger.at(-1).points, 40);
});
test('titles: every painting has its picture, three titles and no duplicates', () => {
  const L = require('../lib/paintings.json'); assert.equal(new Set(L.map(p => p.t[0])).size, L.length);
  for (const p of L) { assert.equal(p.t.length, 3); assert.ok(p.t.every(t => t.length > 1 && t.length <= 60), p.t[0]); assert.ok(p.by); assert.ok(fs.existsSync(path.join(__dirname, '../public/pictures/p' + p.n + '.jpg')), p.n); }
});
