'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { songsPlace, oldHome } = require('../electron/folders'), { bringSongs, scan } = require('../lib/songfolder');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn100-'));

test('songs: installed game uses the Music folder, the old unzipped folder keeps its own', () => {
  const d = tmp(), exe = path.join(d, 'Game Night', 'app', 'Game Night.exe'); fs.mkdirSync(path.dirname(exe), { recursive: true });
  assert.deepEqual(songsPlace({ packaged: true, execPath: exe, music: '/m', root: '/r' }), { dir: path.join('/m', 'GameNightSongs'), old: path.join('/m', 'Game Night') });
  fs.writeFileSync(path.join(d, 'Game Night', 'Install shortcuts.bat'), ''); assert.equal(path.resolve(songsPlace({ packaged: true, execPath: exe, music: '/m', root: '/r' }).dir), path.join(d, 'Game Night', 'GameNightSongs'));
  assert.equal(songsPlace({ packaged: false, execPath: exe, music: '/m', root: '/r' }).dir, path.join('/r', 'GameNightSongs'));
});
test('at first only General knowledge is on, also on every new evening; a whole group is one tap; the welcome window can be switched off for good', () => {
  const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
  const list = () => viewFor(e, 'host', {}, {}).programme.filter(g => g.enabled && g.rounds > 0).map(g => g.id), on = () => list().length, n = on();
  const CATS = require('node:fs').readFileSync(require('node:path').join(__dirname, '../public/js/categories.js'), 'utf8').match(/'Trivia', (\[.*?\])/)[1].replace(/'/g, '"'), trivia = JSON.parse(CATS).map(x => 'game-' + x);
  assert.deepEqual(list(), ['game-gk']); assert.ok(trivia.includes('game-gk')); e.switchAllGames({ ids: ['game-darts', 'game-cups'], enabled: true }); assert.equal(on(), n + 2); e.syncSeed(); assert.equal(on(), n + 2);
  e.switchAllGames({ enabled: false }); assert.equal(on(), 0);
  e.configureGame({ id: 'game-gk', enabled: true }); assert.equal(on(), 1); e.switchAllGames({ enabled: true }); assert.ok(on() > 20);
  assert.equal(viewFor(e, 'host', {}, {}).settings.welcomeOff, false); e.setSettings({ welcomeOff: true }); e.newGame({}); assert.deepEqual(list(), ['game-gk']); assert.equal(viewFor(e, 'host', {}, {}).settings.welcomeOff, true); assert.equal(viewFor(e, 'player', {}, {}).settings.welcomeOff, undefined);
});
test('the old desktop icon tells where the old game is', () => {
  assert.equal(oldHome('C:\\Games\\Game Night\\app\\Game Night.exe'), 'C:\\Games\\Game Night'); assert.equal(oldHome('C:\\Program Files\\Game Night\\Game Night.exe'), null); assert.equal(oldHome(''), null);
});
test('songs are taken along into the new folder, nothing is replaced or deleted', async () => {
  const a = tmp(), b = path.join(tmp(), 'GameNightSongs'), w = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  w(a, 'Songs/Music quiz/A - B.mp3', 'one'); w(a, 'Songs/C - D.mp3', 'two'); w(a, 'Songs/PUT SONGS HERE.txt', 'old'); w(a, 'Musical chairs music/x.mp3', 'three'); w(b, 'C - D.mp3', 'mine');
  assert.deepEqual(await bringSongs(a, b), { copied: 2, failed: 0 }); const r = f => fs.readFileSync(path.join(b, f), 'utf8'); assert.equal(r('Music quiz/A - B.mp3'), 'one'); assert.equal(r('C - D.mp3'), 'mine'); assert.equal(r('Musical chairs/x.mp3'), 'three'); assert.ok(!fs.existsSync(path.join(b, 'PUT SONGS HERE.txt')));
  assert.ok(fs.existsSync(path.join(a, 'Songs/C - D.mp3'))); assert.equal((await bringSongs(a, b)).copied, 0); assert.deepEqual(await bringSongs(path.join(a, 'nothing here'), b), { copied: 0, failed: 0 });
  // music for musical chairs is not a quiz question
  assert.deepEqual((await scan(b)).map(x => x.rel).sort(), ['C - D.mp3', 'Music quiz/A - B.mp3']);
});
