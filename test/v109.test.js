'use strict';
// The relaxed music of the games
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), P = f => path.join(__dirname, '../public', f);
const src = fs.readFileSync(P('js/sounds.js'), 'utf8'), names = [...src.match(/GAMES = (\{[^}]*\})/)[1].matchAll(/'(game-\w+)': ([\d.]+)/g)];
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn109-'))), () => {}); e.syncSeed(); return e; };
test('every game has its own piece, only the games with their own sound have none', () => {
  const e = mk(), own = ['game-music', 'game-reverse', 'game-spotify', 'game-sound', 'game-chairs', 'game-light'], ids = e.lib.playlists.map(p => p.id).filter(id => /^game-/.test(id) && !own.includes(id));
  assert.deepEqual(names.map(x => x[1]).sort(), ids.sort()); const sizes = names.map(([, n, sec]) => { const s = fs.statSync(P(`sounds/music/${n}.mp3`)).size; assert.ok(Math.abs(s / 10000 - Number(sec) - 1) < 2, n); return require('crypto').createHash('md5').update(fs.readFileSync(P(`sounds/music/${n}.mp3`))).digest('hex'); }); assert.equal(new Set(sizes).size, names.length);
});
test('the music can be switched off', () => { const e = mk(); assert.equal(viewFor(e, 'display', {}, {}).settings.gameMusic, true); e.setSettings({ gameMusic: false }); assert.equal(viewFor(e, 'display', {}, {}).settings.gameMusic, false); });
