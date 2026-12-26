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
test('the old desktop icon tells where the old game is', () => {
  assert.equal(oldHome('C:\\Games\\Game Night\\app\\Game Night.exe'), 'C:\\Games\\Game Night'); assert.equal(oldHome('C:\\Program Files\\Game Night\\Game Night.exe'), null); assert.equal(oldHome(''), null);
});
test('songs are copied with their folders, nothing is replaced or deleted', async () => {
  const a = tmp(), b = tmp(), w = (r, f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  w(a, 'Songs/Music quiz/A - B.mp3', 'one'); w(a, 'Songs/C - D.mp3', 'two'); w(a, 'Musical chairs music/x.mp3', 'three'); w(b, 'Songs/C - D.mp3', 'mine');
  assert.equal(await copySongs(a, b), 2); const r = f => fs.readFileSync(path.join(b, f), 'utf8'); assert.equal(r('Songs/Music quiz/A - B.mp3'), 'one'); assert.equal(r('Songs/C - D.mp3'), 'mine'); assert.equal(r('Musical chairs music/x.mp3'), 'three');
  assert.ok(fs.existsSync(path.join(a, 'Songs/C - D.mp3'))); assert.equal(await copySongs(a, b), 0); assert.equal(await copySongs(path.join(a, 'nothing here'), b), 0);
});
