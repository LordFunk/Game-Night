'use strict';
process.env.PARTY_GAMES = '1';   // the party games rest, but their code is still tested
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('node:child_process');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn101-')), put = (r, f) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), 'x'); };
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');

test('a song nobody knew stays away when the played songs are moved back', () => {
  const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
  const row = (n, game) => ({ id: 'sf-' + n, rel: n + '.mp3', name: `Artist - ${n}.mp3`, game, size: 1, mime: 'audio/mpeg', durationSec: 200, url: '/songs/' + n }), rows = [row('Alpha', 'music'), row('Beta', 'music'), row('Gamma', 'reverse')];
  e.syncSongRows(rows); const pl = e.lib.playlists.find(p => p.id === 'game-music'), av = () => e.availableIds(pl).sort(), host = () => viewFor(e, 'host', {}, {}); assert.equal(av().length, 2);
  for (const id of [...pl.itemIds, 'rsong-sf-Gamma']) e.markPlayed(id); e.flagItem({ itemId: 'song-sf-Alpha' }); e.flagItem({ itemId: 'rsong-sf-Gamma' });
  e.flagItem({ itemId: e.lib.playlists.find(p => p.id === 'game-gk').itemIds[0] });
  e.restorePlayed({ gameId: 'game-music' }); assert.deepEqual(av(), ['song-sf-Beta']); e.restorePlayed({}); assert.deepEqual(av(), ['song-sf-Beta']);
  e.syncSongRows(rows); e.newGame({}); assert.deepEqual(av(), ['song-sf-Beta']);
  assert.deepEqual(host().badBox.filter(x => x.song).map(x => x.id).sort(), ['rsong-sf-Gamma', 'song-sf-Alpha']); assert.equal(host().badBox.filter(x => !x.song).length, 1);
  e.loadItem('song-sf-Beta'); assert.equal(host().round.song, true);
  e.flagItem({ itemId: 'song-sf-Alpha', off: true }); assert.equal(av().length, 2);
});
test('first start: old songs come along once, deleted ones do not come back; three sub-folders are ready', async () => {
  const root = path.join(__dirname, '..'), old = tmp(), data = tmp(), songs = path.join(tmp(), 'GameNightSongs'), port = 3900 + Math.floor(Math.random() * 90); put(old, 'Songs/Music quiz/A - B.mp3'); put(old, 'Songs/Reverse music quiz/C - D.mp3'); put(old, 'Musical chairs music/z.mp3');
  const run = async f => { const p = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, NO_PICTURES: '1', PORT: port, DATA_DIR: data, SONGS_DIR: songs, OLD_SONGS_HOME: old }, stdio: 'ignore' }); try { let i; for (let k = 0; k < 100 && !i?.songs; k++) { await new Promise(r => setTimeout(r, 150)); try { i = await (await fetch(`http://127.0.0.1:${port}/api/info`)).json(); } catch { /* not yet */ } } await f(i); } finally { p.kill(); await new Promise(r => p.once('exit', r)); } };
  await run(i => { assert.equal(i.songs.total, 2); for (const d of ['Music quiz/A - B.mp3', 'Reverse music quiz/C - D.mp3', 'Musical chairs/z.mp3']) assert.ok(fs.existsSync(path.join(songs, d)), d); });
  fs.unlinkSync(path.join(songs, 'Music quiz/A - B.mp3')); await run(i => { assert.equal(i.songs.total, 1); assert.ok(!fs.existsSync(path.join(songs, 'Music quiz/A - B.mp3'))); });
});
test('Word scramble has a proper name in every language, also in a game that was saved before', () => {
  const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); const pl = e.lib.playlists.find(p => p.id === 'game-anagram'), names = () => ['en', 'de', 'sv'].map(l => e.plText(pl, l).name), want = ['Word scramble', 'Buchstabensalat', 'Omkastade bokstäver'];
  assert.deepEqual(names(), want); pl.name = 'Buchstabensalat'; pl.i18n = { ...pl.i18n, sv: { ...pl.i18n.sv, name: 'Bokstavssallad' } }; const it = e.lib.items.find(i => i.id === 'an-1'); it.category = 'Buchstabensalat'; delete e.lib.contentV18; e.syncSeed();
  assert.deepEqual(names(), want); assert.equal(it.category, 'Word scramble'); pl.name = 'My own name'; delete e.lib.contentV18; e.syncSeed(); assert.equal(pl.name, 'My own name');
});
