// v0.9.51: five groups of games, close the ceremony
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { GAMES } = require('../lib/seed');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-951-'))), () => {}); e.syncSeed(); for (const name of ['Anna', 'Ben']) e.join({ name }); return e; };

test('every built-in game is in exactly one group, own games get their own', async () => {
  const { CATS, byCategory } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '../public/js/categories.js'), 'utf8'))), ids = CATS.flatMap(c => c[3].map(x => 'game-' + x));
  assert.equal(CATS.length, 5); assert.equal(new Set(ids).size, ids.length); assert.deepEqual([...ids].sort(), GAMES.map(g => g.id).sort());
  const c = byCategory([...GAMES, { id: 'mine', name: 'Mine' }]); assert.equal(c.length, 6); assert.deepEqual(c[5].games.map(g => g.id), ['mine']); assert.equal(c.reduce((n, x) => n + x.games.length, 0), GAMES.length + 1);
});
test('after the ceremony: the result is in the history, a fresh lobby with the same people, and the settings of the host stay', () => {
  const e = mk(); e.setSettings({ hostBlind: false, autoContinueSec: 7, teamScoring: 'sum', theme: 'tux', showTotals: true, lobbyLocked: true }); e.loadItem('gq-1'); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; e.submitAnswer(e.g.players[0].id, { optionIndex: r.correctIndex }, r.startAt + 500); e.revealRound(); e.endGame();
  assert.equal(e.g.phase, 'ended'); e.newGame({ keepPlayers: true }); assert.equal(e.g.phase, 'lobby'); assert.ok(!e.g.round && !e.g.awards && !e.g.finalReveal); assert.deepEqual(e.g.players.map(p => p.name), ['Anna', 'Ben']); assert.equal(e.store.state.history.length, 1); assert.equal(e.store.state.history[0].players[0].name, 'Anna');
  const s = e.g.settings; assert.deepEqual([s.hostBlind, s.autoContinueSec, s.teamScoring, s.theme, s.showTotals, s.lobbyLocked], [false, 7, 'sum', 'tux', false, false]);
});
test('every built-in game has an explanation in three languages: how it works and how points are won', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../public/js/about.js'), 'utf8'), { ABOUT } = await import('data:text/javascript,' + encodeURIComponent(src.slice(src.indexOf('export const ABOUT'), src.indexOf('// One game with its'))));
  assert.deepEqual(Object.keys(ABOUT).map(x => 'game-' + x).sort(), GAMES.map(g => g.id).sort());
  for (const [id, a] of Object.entries(ABOUT)) { for (const k of ['how', 'pts', ...(a.need ? ['need'] : [])]) { assert.equal(a[k].length, 3, id + k); assert.equal(new Set(a[k]).size, 3, id + k); assert.ok(a[k].every(x => x.length > 5 && /[.!?“”"]$/.test(x)), id + k); } assert.ok(a.how.every(x => x.length > 60), id); }
});
