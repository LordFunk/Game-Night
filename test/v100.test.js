'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { songsHome, oldHome, copySongs } = require('../electron/folders');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn100-'));

test('songs: installed game uses the Music folder, the old unzipped folder keeps its own', () => {
  const d = tmp(), exe = path.join(d, 'Game Night', 'app', 'Game Night.exe'); fs.mkdirSync(path.dirname(exe), { recursive: true });
  assert.equal(songsHome({ packaged: true, execPath: exe, music: '/m', root: '/r' }), path.join('/m', 'Game Night'));
  fs.writeFileSync(path.join(d, 'Game Night', 'Install shortcuts.bat'), ''); assert.equal(path.resolve(songsHome({ packaged: true, execPath: exe, music: '/m', root: '/r' })), path.join(d, 'Game Night'));
  assert.equal(songsHome({ packaged: false, execPath: exe, music: '/m', root: '/r' }), '/r');
});
test('at first only the trivia games are on; a whole group is one tap; the welcome window can be switched off for good', () => {
  const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
  const list = () => viewFor(e, 'host', {}, {}).programme.filter(g => g.enabled && g.rounds > 0).map(g => g.id), on = () => list().length, n = on();
  const CATS = require('node:fs').readFileSync(require('node:path').join(__dirname, '../public/js/categories.js'), 'utf8').match(/'Trivia', (\[.*?\])/)[1].replace(/'/g, '"'), trivia = JSON.parse(CATS).map(x => 'game-' + x);
  assert.deepEqual(list().sort(), [...trivia].sort()); assert.equal(e.gameOrder()[0], 'game-gk'); e.switchAllGames({ ids: ['game-darts', 'game-cups'], enabled: true }); assert.equal(on(), n + 2); e.syncSeed(); assert.equal(on(), n + 2);
  e.switchAllGames({ enabled: false }); assert.equal(on(), 0);
  e.configureGame({ id: 'game-gk', enabled: true }); assert.equal(on(), 1); e.switchAllGames({ enabled: true }); assert.ok(on() > 20);
  assert.equal(viewFor(e, 'host', {}, {}).settings.welcomeOff, false); e.setSettings({ welcomeOff: true }); e.newGame({}); assert.equal(viewFor(e, 'host', {}, {}).settings.welcomeOff, true); assert.equal(viewFor(e, 'player', {}, {}).settings.welcomeOff, undefined);
});
test('the old desktop icon tells where the old game is', () => {
  assert.equal(oldHome('C:\\Games\\Game Night\\app\\Game Night.exe'), 'C:\\Games\\Game Night'); assert.equal(oldHome('C:\\Program Files\\Game Night\\Game Night.exe'), null); assert.equal(oldHome(''), null);
});
test('songs are copied with their folders, nothing is replaced or deleted', async () => {
  const a = tmp(), b = tmp(), w = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  w(a, 'Songs/Music quiz/A - B.mp3', 'one'); w(a, 'Songs/C - D.mp3', 'two'); w(a, 'Musical chairs music/x.mp3', 'three'); w(b, 'Songs/C - D.mp3', 'mine');
  assert.equal(await copySongs(a, b), 2); const r = f => fs.readFileSync(path.join(b, f), 'utf8'); assert.equal(r('Songs/Music quiz/A - B.mp3'), 'one'); assert.equal(r('Songs/C - D.mp3'), 'mine'); assert.equal(r('Musical chairs music/x.mp3'), 'three');
  assert.ok(fs.existsSync(path.join(a, 'Songs/C - D.mp3'))); assert.equal(await copySongs(a, b), 0); assert.equal(await copySongs(path.join(a, 'nothing here'), b), 0);
});
