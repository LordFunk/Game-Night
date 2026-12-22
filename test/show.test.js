// v0.9.27: shared places, awards, buzzers, reactions, light host updates.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Store } = require('../lib/store'), { Engine, REACTIONS } = require('../lib/engine'), { viewFor } = require('../lib/views'), { computeAwards, streaks } = require('../lib/awards');
const fresh = (n = 4) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-show-')); const e = new Engine(new Store(dir), () => {}); const ps = Array.from({ length: n }, (_, i) => e.join({ name: 'P' + i })); ps.forEach(p => e.setConnected(p.playerId, true)); e.setSettings({ autoRevealSec: 0, changeGraceSec: 0 }); return { e, ps, ids: ps.map(p => p.playerId) }; };
const end = (scores) => { const x = fresh(scores.length); scores.forEach((v, i) => v && x.e.adjust({ playerId: x.ids[i], points: v })); x.e.endGame(); x.tv = () => viewFor(x.e, 'display', {}, {}).final; return x; };

test('the same score is the same place, and shared places are revealed together', () => {
  const { e, tv } = end([30, 20, 20, 26, 5]);
  assert.deepEqual(e.finalRows().map(r => [r.score, r.rank]), [[30, 1], [26, 2], [20, 3], [20, 3], [5, 5]]);
  assert.equal(tv().next, '3rd place'); e.revealNext(); assert.equal(tv().revealed.length, 2, 'both 3rd places'); assert.equal(tv().next, '2nd place');
  e.revealNext(); assert.equal(tv().next, 'winner'); e.revealNext(); assert.ok(tv().drumroll); assert.ok(!tv().revealed.some(r => r.rank === 1));
  e.g.finalWinnerAt = 1; assert.equal(tv().revealed.length, 4); assert.equal(tv().next, 'table'); e.revealNext(); assert.equal(tv().revealed.length, 5); assert.equal(tv().next, ''); assert.ok(tv().souvenir);
});
test('tie for first or second: no place is skipped or shown twice', () => {
  let x = end([20, 20, 7]); assert.deepEqual(x.e.podiumRanks(), [1, 3]); assert.equal(x.tv().next, '3rd place'); x.e.revealNext(); assert.equal(x.tv().next, 'winner'); x.e.revealNext(); x.e.g.finalWinnerAt = 1; assert.equal(x.tv().revealed.filter(r => r.rank === 1).length, 2); assert.equal(x.tv().next, '');
  x = end([20, 9, 9]); assert.equal(x.tv().next, '2nd place'); x.e.revealNext(); assert.equal(x.tv().revealed.length, 2); assert.equal(x.tv().next, 'winner');
  x = end([5, 5, 5]); assert.equal(x.tv().next, 'winner'); x.e.revealNext(); x.e.g.finalWinnerAt = 1; assert.equal(x.tv().revealed.length, 3); assert.equal(x.tv().next, '');
});
const play = (e, ids, right, t = [0, 400, 800, 1200]) => { const it = e.lib.items.find(i => i.kind === 'choice' && !i.needsMedia && !e.isPlayed(i.id)); e.loadItem(it.id); e.startRound(); const r = e.g.round; ids.forEach((id, i) => { if (right[i] === null) return; e.submitAnswer(id, { optionIndex: right[i] ? r.correctIndex : (r.correctIndex + 1) % r.options.length }, r.startAt + 100 + t[i]); }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); };
test('awards and streaks come from the real rounds; awards are shown before the podium', () => {
  const { e, ids } = fresh(4);
  play(e, ids, [1, 1, 0, 1]); play(e, ids, [1, 0, 0, 1]); play(e, ids, [1, 1, 0, null]);
  const s = streaks(e.g); assert.equal(s[ids[0]], 3); assert.equal(s[ids[1]], 1); assert.equal(s[ids[2]], 0); assert.equal(s[ids[3]], 0, 'no answer ends the streak');
  assert.equal(viewFor(e, 'player', { playerId: ids[0] }, {}).round.streaks[ids[0]], 3);
  e.endGame(); const a = Object.fromEntries(e.g.awards.map(x => [x.key, x]));
  assert.deepEqual(a.fastest.ids, [ids[0]]); assert.deepEqual(a.wrong.ids, [ids[2]]); assert.equal(a.wrong.value, 3); assert.deepEqual(a.streak.ids, [ids[0]]);
  const f = () => viewFor(e, 'display', {}, {}).final, n = e.g.awards.length; assert.equal(f().next, 'award'); assert.equal(f().awards.length, 0);
  for (let i = 1; i <= n; i++) { e.revealNext(); assert.equal(f().awards.length, i); assert.equal(f().revealed.length, 0); }
  assert.notEqual(f().next, 'award'); e.revealReset(); e.skipAwards(); assert.notEqual(f().next, 'award');
});
test('practice rounds and an empty evening give no awards', () => { const { e } = fresh(3); assert.deepEqual(computeAwards(e.g), []); e.endGame(); assert.equal(e.g.awards.length, 0); });
test('comeback goes to the one who climbed most after half-time', () => {
  const { e, ids } = fresh(3); e.setSettings({ placementMode: false });
  [[9, 8, 1], [9, 8, 1], [0, 1, 20], [1, 1, 20]].forEach((row, k) => { e.g.rounds.push({ no: k + 1, title: '', kind: 'manual' }); row.forEach((p, i) => p && e.addLedger({ playerId: ids[i], points: p, kind: 'manual', roundNo: k + 1 })); });
  const c = computeAwards(e.g).find(a => a.key === 'comeback'); assert.deepEqual(c.ids, [ids[2]]); assert.equal(c.value, 2);
});
test('buzzers: 20 noises, everybody has an own one, taken ones are refused', () => {
  const list = require('../public/js/buzzer-list.json'); assert.equal(list.length, 20); assert.equal(new Set(list.map(b => b.id)).size, 20);
  const { e, ids } = fresh(12), p = id => e.g.players.find(x => x.id === id); assert.equal(new Set(ids.map(i => p(i).buzzer)).size, 12); assert.equal(new Set(ids.map(i => p(i).color)).size, 12);
  assert.throws(() => e.setProfile(ids[0], { buzzer: p(ids[1]).buzzer }), /already has/); const free = list.find(b => !e.g.players.some(x => x.buzzer === b.id)); e.setProfile(ids[0], { buzzer: free.id }); assert.equal(p(ids[0]).buzzer, free.id);
  e.setProfile(ids[0], { emoji: '🦊' }); assert.equal(p(ids[0]).emoji, '🦊'); assert.throws(() => e.setProfile(ids[0], { emoji: '<b>🦊' })); assert.throws(() => e.setProfile(ids[0], { color: 'red;x' }));
});
test('emoji reactions: never while a question runs, only known emojis, not too fast, can be switched off', () => {
  const { e, ids } = fresh(2); assert.equal(e.react(ids[0], { e: REACTIONS[0] }, 1000).e, REACTIONS[0]); assert.equal(e.react(ids[0], { e: REACTIONS[0] }, 1100), null); assert.throws(() => e.react(ids[0], { e: 'x' }, 5000));
  const it = e.lib.items.find(i => i.kind === 'choice' && !i.needsMedia); e.loadItem(it.id); e.startRound(); assert.throws(() => e.react(ids[0], { e: REACTIONS[0] }, 9000)); e.closeRound(); assert.ok(e.react(ids[0], { e: REACTIONS[0] }, 9500));
  e.setSettings({ reactions: false }); assert.throws(() => e.react(ids[0], { e: REACTIONS[0] }, 19000));
});
test('every noise has a recording; new texts exist in German and Swedish; old buzzers are replaced', async () => {
  const list = require('../public/js/buzzer-list.json'), dir = path.join(__dirname, '../public/sounds/buzzers');
  assert.deepEqual(fs.readdirSync(dir).sort(), list.map(b => b.id + '.mp3').sort()); for (const b of list) { const n = fs.statSync(path.join(dir, b.id + '.mp3')).size; assert.ok(n > 5000 && n < 100000, b.id + ' ' + n); }
  const { NEW } = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../public/js/i18n-new.js')).toString('base64')), have = new Set(NEW.map(x => x[0]));
  for (const t of NEW) assert.ok(t.length === 3 && t.every(Boolean), t[0]); for (const b of list) assert.ok(have.has(b.name), b.name);
  const { e, ids } = fresh(3); e.g.players[0].buzzer = 'ahooga'; e.g.players[1].buzzer = 'cow'; e.g.players[2].buzzer = 'boing'; e.recover();
  assert.equal(e.g.players[1].buzzer, 'cow'); assert.equal(new Set(ids.map((_, i) => e.g.players[i].buzzer)).size, 3); for (const p of e.g.players) assert.ok(list.some(b => b.id === p.buzzer));
});
