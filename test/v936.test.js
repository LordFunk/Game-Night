// Random order everywhere, and a pause that really stops everything.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
function mk(n = 2) { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-936-'))), () => {}), ps = ['Anna', 'Bo'].slice(0, n).map(name => e.join({ name }).playerId); return { e, ps }; }
const see = (e, role, pid) => viewFor(e, role, { playerId: pid }, { displays: 0 }).round, wait = ms => new Promise(r => setTimeout(r, ms));
const open = (e, id) => { e.loadItem(id); e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; };

test('every game comes in a random order, also your own games, songs and games started by hand', () => {
  const { e } = mk(1), lib = e.lib; e.syncSongRows(Array.from({ length: 40 }, (_, i) => ({ id: 'sf-' + i, name: `A - Song ${i}.mp3`, game: 'music', mime: 'audio/mpeg', durationSec: 200, url: '/songs/' + i })));
  for (const p of lib.playlists) p.shuffle = false; const ids = lib.playlists.find(p => p.id === 'game-gk').itemIds.filter(i => e.itemAvailable(e.item(i))).slice(0, 40); e.savePlaylist({ name: 'Mine', itemIds: ids });
  const own = lib.playlists.at(-1);
  for (const pl of lib.playlists.filter(p => p.itemIds.length > 12)) { pl.roundsToPlay = 0; const seen = [1, 2].map(() => { e.startEvening({ gameIds: [pl.id] }); const q = e.g.evening.queue[0].itemIds; e.stopEvening(); return q; }); assert.notDeepEqual(seen[0], seen[1], pl.id); assert.deepEqual([...seen[0]].sort(), [...seen[1]].sort()); assert.equal(new Set(seen[0]).size, seen[0].length); }
  const got = []; for (let i = 0; i < 40; i++) { e.playPlaylist(i ? { playlistId: own.id } : { playlistId: own.id, index: 0 }); got.push(e.g.round.itemId); } assert.notDeepEqual(got, ids); assert.deepEqual([...got].sort(), [...ids].sort()); assert.throws(() => e.playPlaylist({ playlistId: own.id }), /End/);
});
test('pause: the clock stops, the field stays, what was written counts, and points are not lost', async () => {
  const { e, ps } = mk(2), r = open(e, 'co-SE'); r.startAt -= 2000; e.saveDraft(ps[0], { roundId: r.id, text: 'Schweden' }); e.pauseRound(); r.pausedAt -= 100;
  assert.equal(see(e, 'player', ps[0]).canAnswer, true); assert.throws(() => e.submitAnswer(ps[0], { text: 'Schweden' }), /paused/); const before = e.elapsedMs(r); await wait(120); e.tick(Date.now() + 600000); assert.equal(e.g.phase, 'paused'); assert.equal(e.elapsedMs(r), before);
  r.pausedAt -= 60000; r.startAt -= 60000; e.resumeRound(); assert.ok(Math.abs(e.elapsedMs(r) - before) < 50); e.submitAnswer(ps[0], { text: 'Schweden' }); assert.ok(r.answers.at(-1).points >= 88 && r.answers.at(-1).points < 101);
});
test('pause: everybody had answered already, so the round still ends by itself afterwards', async () => {
  const { e, ps } = mk(2); e.setSettings({ changeGraceSec: 0.05 }); const r = open(e, 'an-1'); for (const p of ps) e.submitAnswer(p, { text: 'Sweden' }); e.pauseRound(); await wait(150); assert.equal(e.g.phase, 'paused'); e.resumeRound(); await wait(150); assert.equal(e.g.phase, 'closed'); assert.ok(r.closedAt);
});
test('pause in the blink quiz: the question stays hidden until the picture was shown long enough', () => {
  const { e, ps } = mk(1), id = e.lib.playlists.find(p => p.id === 'game-flash').itemIds[0], r = open(e, id); r.startAt -= 500; e.pauseRound(); r.pausedAt -= 20000; r.startAt -= 20000;
  assert.equal(see(e, 'player', ps[0]).prompt, undefined); assert.deepEqual(see(e, 'display').options, []); e.resumeRound(); assert.equal(see(e, 'player', ps[0]).prompt, undefined); r.startAt -= 6000; assert.ok(see(e, 'player', ps[0]).prompt);
});
