// Opening the program again: only an evening that is still running keeps its players
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-114-'))), () => {}); e.syncSeed(); e.setSettings({ autoRevealSec: 0, autoContinueSec: 0, narrator: 'off' }); for (const name of ['A', 'B']) e.join({ name }); return e; };
const on = e => e.lib.playlists.filter(p => p.enabled !== false).map(p => p.id);
const play = e => { e.configureGame({ id: 'game-gk', enabled: true, roundsToPlay: 1 }); e.startEvening(); e.nextStep(); e.startRound(); const r = e.g.round; r.startAt = Date.now() - 1000; e.submitAnswer(e.g.players[0].id, { optionIndex: r.correctIndex, roundId: r.id }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); };

test('not started: the players leave, chosen games, settings and prepared teams stay', () => {
  const e = mk(); e.configureGame({ id: 'game-map', enabled: true }); e.createTeams({ count: 2 }); e.g.players.forEach(p => { p.teamId = e.g.teams[0].id; }); const [, t] = e.g.teams, want = on(e), lang = e.g.settings.lang || 'en';
  assert.equal(e.freshStart(), true); assert.equal(e.g.players.length, 0); assert.deepEqual(on(e), want); assert.deepEqual(e.g.teams.map(x => x.id), [t.id]); assert.equal(e.g.settings.lang, lang); assert.equal(e.g.phase, 'lobby'); assert.equal(e.store.state.history.length, 0); assert.equal(e.freshStart(), false, 'nothing left to do');
  e.addBots(2); e.openFinale({ test: true, bots: e.g.players.map(p => p.id) }); e.freshStart(); assert.equal(e.g.players.length, 0); assert.equal(e.g.phase, 'lobby');
});
test('a running evening keeps everybody, before the first game, in a round and after the last one', () => {
  const e = mk(); e.startEvening(); assert.equal(e.freshStart(), false); assert.equal(e.g.players.length, 2); e.nextStep(); e.startRound(); e.recover(); assert.equal(e.freshStart(), false); assert.equal(e.g.phase, 'paused');
  const b = mk(); play(b); assert.equal(b.freshStart(), false); assert.equal(b.g.players.length, 2);
});
test('a finished evening: the players leave, the result stays in the history and the all-time table', () => {
  const e = mk(); play(e); e.endGame(); assert.equal(e.g.phase, 'ended'); assert.equal(e.freshStart(), false, 'the winners were not shown yet: the ceremony goes on'); assert.equal(e.freshStart(Date.now() + 3600e3), true, 'an hour later it is over');
  assert.equal(e.g.players.length, 0); assert.equal(e.g.phase, 'lobby'); assert.equal(e.store.state.history.length, 1); assert.deepEqual(on(e), ['game-gk']);
  const c = mk(); play(c); c.endGame(); for (let i = 0; i < 40 && (c.g.awardStep < (c.g.awards || []).length || c.g.finalReveal < c.finalSteps()); i++) c.revealNext(); c.g.duelOver = true; const all = JSON.stringify(c.allTime().rows.map(r => [r.name, r.wins])); assert.equal(c.freshStart(), true); assert.equal(c.g.players.length, 0); assert.equal(JSON.stringify(c.allTime().rows.map(r => [r.name, r.wins])), all);
});
test('after closing the ceremony the same players can go on, until the program is closed', () => { const e = mk(); play(e); e.endGame(); e.newGame({ keepPlayers: true }); assert.equal(e.g.players.length, 2); assert.equal(e.freshStart(), true); assert.equal(e.g.players.length, 0); });
