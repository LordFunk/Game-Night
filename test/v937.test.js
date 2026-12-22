// The host decides the order of the games.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-937-'))), () => {}); e.join({ name: 'Anna' }); for (const p of e.lib.playlists) p.enabled = false; delete e.lib.gameOrder; return e; };
const queue = e => e.g.evening.queue.map(q => q.playlistId);

test('the games come in the order in which they were chosen', () => {
  const e = mk(); for (const id of ['game-gk', 'game-darts', 'game-hilo', 'game-map']) e.configureGame({ id, enabled: true }); e.configureGame({ id: 'game-darts', enabled: false }); e.configureGame({ id: 'game-darts', enabled: true }); e.configureGame({ id: 'game-gk', roundsToPlay: 3 });
  const v = viewFor(e, 'host', {}, { displays: 0 }); assert.deepEqual(v.gameOrder.slice(0, 4), ['game-gk', 'game-hilo', 'game-map', 'game-darts']); assert.ok(v.programme.find(p => p.id === 'game-darts').live); assert.ok(!v.programme.find(p => p.id === 'game-gk').live);
  e.startEvening(); assert.deepEqual(queue(e), ['game-gk', 'game-hilo', 'game-map', 'game-darts']);
});
test('sorting before the start is kept for the next evening; unknown games are ignored', () => {
  const e = mk(); for (const id of ['game-gk', 'game-hilo', 'game-darts', 'game-relay']) e.configureGame({ id, enabled: true });
  e.startEvening({ order: ['game-relay', 'nonsense', 'game-darts', 'game-darts', 'game-hilo'] }); assert.deepEqual(queue(e), ['game-relay', 'game-darts', 'game-hilo', 'game-gk']); e.stopEvening(); e.startEvening(); assert.deepEqual(queue(e), ['game-relay', 'game-darts', 'game-hilo', 'game-gk']);
});
test('Spotify takes the place of the music quiz', () => {
  const e = mk(); e.syncSongRows([{ id: 'sf-1', name: 'A - B.mp3', game: 'music', mime: 'audio/mpeg', durationSec: 200, url: '/songs/1' }]); e.addSpotifyTracks([{ id: 'abc', uri: 'spotify:track:abc', title: 'X', artists: ['Y'], durationMs: 180000 }]); for (const p of e.lib.playlists) p.enabled = false;
  for (const id of ['game-gk', 'game-music', 'game-darts']) e.configureGame({ id, enabled: true }); e.lib.presets; e.startEvening({ source: 'spotify' }); assert.deepEqual(queue(e), ['game-gk', 'game-spotify', 'game-darts']); e.stopEvening(); e.startEvening({ source: 'folder' }); assert.deepEqual(queue(e), ['game-gk', 'game-music', 'game-darts']);
});
test('during the evening only the games that are still to come can be sorted', () => {
  const e = mk(); for (const id of ['game-darts', 'game-gk', 'game-hilo', 'game-map', 'game-relay']) e.configureGame({ id, enabled: true }); e.configureGame({ id: 'game-gk', roundsToPlay: 1 }); e.startEvening(); e.jumpToGame({ index: 1 }); const k = id => e.g.evening.queue.find(q => q.playlistId === id).key;
  e.reorderEvening({ keys: [k('game-relay'), k('game-darts'), k('game-hilo')] }); assert.deepEqual(queue(e), ['game-darts', 'game-gk', 'game-relay', 'game-hilo', 'game-map']); assert.equal(e.g.evening.gi, 1);
  e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); assert.throws(() => e.reorderEvening({ keys: [] }), /Close the round/); e.closeRound(); e.revealRound(); e.nextStep(); assert.equal(e.g.evening.queue[e.g.evening.gi].playlistId, 'game-relay');
});
