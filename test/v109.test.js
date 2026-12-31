'use strict';
// The relaxed music of the games
process.env.PARTY_GAMES = '1';   // the party games rest, but their code is still tested
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), P = f => path.join(__dirname, '../public', f);
const src = fs.readFileSync(P('js/sounds.js'), 'utf8'), names = [...src.match(/GAMES = (\{[^}]*\})/)[1].matchAll(/'(game-\w+)': ([\d.]+)/g)];
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn109-'))), () => {}); e.syncSeed(); return e; };
test('every game has its own piece, only the games with their own sound have none', () => {
  const e = mk(), own = ['game-music', 'game-reverse', 'game-spotify', 'game-sound', 'game-chairs', 'game-light'], ids = e.lib.playlists.map(p => p.id).filter(id => /^game-/.test(id) && !own.includes(id));
  assert.deepEqual(names.map(x => x[1]).sort(), ids.sort()); const sizes = names.map(([, n, sec]) => { const s = fs.statSync(P(`sounds/music/${n}.mp3`)).size; assert.ok(Math.abs(s / 10000 - Number(sec) - 1) < 2, n); return require('crypto').createHash('md5').update(fs.readFileSync(P(`sounds/music/${n}.mp3`))).digest('hex'); }); assert.equal(new Set(sizes).size, names.length);
});
test('the music can be switched off', () => { const e = mk(); assert.equal(viewFor(e, 'display', {}, {}).settings.gameMusic, true); e.setSettings({ gameMusic: false }); assert.equal(viewFor(e, 'display', {}, {}).settings.gameMusic, false); });
test('after a restart an old evening stays over: no winners\' round out of nowhere', () => {
  const mkOld = ago => { const e = mk(); for (const n of ['A', 'B', 'C', 'D']) e.join({ name: n }); const g = e.g; e.setSettings({ teamsEnabled: true, placementMode: true }); e.randomTeams({ teamCount: 2 }); g.ledger.push({ id: 'x', teamId: g.teams[0].id, teamAtTime: g.teams[0].id, points: 10, gameKey: 'g:1', placement: true }); g.phase = 'ended'; g.awards = []; g.finalReveal = e.podiumRanks().length; g.finalWinnerAt = Date.now() - ago; return e; };
  const now = mkOld(1000); now.recover(); assert.ok(now.duelPending(), 'a restart during the ceremony changes nothing'); now.duelTick(Date.now() + 10e3); assert.equal(now.g.phase, 'finale');
  const old = mkOld(86400e3); old.recover(); old.duelTick(Date.now()); assert.equal(old.g.phase, 'ended'); assert.ok(!old.duelPending());
});
test('messages for the players are translated', () => {
  const read = d => fs.readdirSync(path.join(__dirname, '..', d)).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(__dirname, '..', d, f), 'utf8')).join('\n'), dict = read('public/js'), src = read('lib');
  const miss = [...src.matchAll(/(?:\bfail|\.stop)\('((?:[^'\\]|\\.)+)'\)/g)].map(m => m[1].replace(/\\'/g, "'")).filter(m => !dict.includes(JSON.stringify(m))); assert.deepEqual([...new Set(miss)], []);
});
