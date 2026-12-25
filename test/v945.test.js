// v0.9.45: everything goes on by itself, points by place, 2 seconds for the game master, quick test players, clear questions.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const mk = (games, n = 2, names = ['Anna', 'Ben', 'Cleo']) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-945-'))), () => {}); e.syncSeed(); for (const name of names) e.join({ name }); for (const p of e.g.players) p.connected = true; for (const p of e.lib.playlists) p.enabled = false; for (const id of games) e.configureGame({ id, enabled: true, roundsToPlay: n }); if (games.length) { e.startEvening({ order: games }); e.nextStep(); } return e; };
const P = (e, n) => e.g.players.find(p => p.name === n).id, wait = ms => new Promise(r => setTimeout(r, ms)), pts = (e, n) => e.g.round.answers.find(a => a.playerId === P(e, n) && a.status !== 'voided')?.points || 0;

test('the answer always comes by itself: time up, closed by hand, and when a timer got lost', () => {
  for (const how of ['time', 'hand']) for (const g of ['game-map', 'game-outline']) {
    const e = mk([g]); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round;
    if (how === 'time') e.tick(r.startAt + r.scoring.timeLimitSec * 1000 + 5); else e.closeRound('Closed by host');
    if (e.g.phase === 'playing') e.closeRound('Time is up', true);
    assert.equal(e.g.phase, 'closed'); assert.ok(r.autoRevealAt, how + g); const at = r.autoRevealAt; e.tick(at - 50); assert.equal(e.g.phase, 'closed'); e.tick(at + 1); assert.equal(e.g.phase, 'revealed', how + g);
  }
  const e = mk(['game-map']); e.setSettings({ autoRevealSec: 0 }); e.updateRound({ countdownSec: 0 }); e.startRound(); e.closeRound(); assert.ok(!e.g.round.autoRevealAt, 'switched off = the host does it');
});
test('last round: everybody reads the answers first, then the table of the game comes by itself, and it never jumps to the next game', () => {
  const e = mk(['game-outline', 'game-map'], 1); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; e.submitAnswer(P(e, 'Anna'), { text: r.answer }); e.closeRound('x', true); e.tick(r.autoRevealAt + 1);
  assert.equal(e.g.phase, 'revealed'); assert.ok(r.autoTable && r.autoContinueAt - Date.now() > 12000); e.tick(r.autoContinueAt - 100); assert.ok(!e.g.lastSettle.shown);
  e.tick(r.autoContinueAt + 1); assert.ok(e.g.lastSettle.shown); assert.equal(e.g.round, r); e.tick(Date.now() + 1e6); assert.equal(e.g.round, r); assert.equal(e.g.phase, 'revealed');
  const h = mk(['game-outline'], 1); h.updateRound({ countdownSec: 0 }); h.startRound(); h.closeRound('x', true); h.revealRound(); h.holdRound(); h.tick(Date.now() + 1e6); assert.ok(!h.g.lastSettle?.shown, 'the host can hold it');
});
test('timeline: 2 points for every event in the right place', () => {
  const e = mk(['game-timeline']); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round, o = r.order, T = r.startAt + 100;
  e.submitAnswer(P(e, 'Anna'), { order: [o[1], o[2], o[3], o[4], o[0]] }, T); e.submitAnswer(P(e, 'Ben'), { order: [o[0], o[1], o[2], o[4], o[3]] }, T); e.submitAnswer(P(e, 'Cleo'), { order: [...o] }, T); if (e.g.phase === 'playing') e.closeRound(); e.revealRound();
  assert.deepEqual(['Anna', 'Ben', 'Cleo'].map(n => pts(e, n)), [0, 6, 10]); const v = viewFor(e, 'display', {}, {}).round.results; assert.equal(v.find(a => a.playerId === P(e, 'Ben')).hit, 3);
});
test('map: the closest gets the most, the farthest the fewest, being quick does not matter', () => {
  const e = mk(['game-map']); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round, T = r.startAt, at = d => ({ lat: r.pin.lat > 0 ? r.pin.lat - d : r.pin.lat + d, lon: r.pin.lon });
  e.submitAnswer(P(e, 'Cleo'), at(20), T + 500); e.submitAnswer(P(e, 'Ben'), at(9), T + 9000); e.submitAnswer(P(e, 'Anna'), at(8), T + 39000); if (e.g.phase === 'playing') e.closeRound(); e.revealRound();
  assert.equal(pts(e, 'Anna'), 10); assert.ok(pts(e, 'Anna') > pts(e, 'Ben') && pts(e, 'Ben') > pts(e, 'Cleo') && pts(e, 'Cleo') > 0, ['Anna', 'Ben', 'Cleo'].map(n => pts(e, n)).join());
});
test('game master: plays along = 2 seconds after the tap, only hosts = at once', () => {
  for (const [blind, sec] of [[true, 2], [false, 0]]) { const e = mk(['game-gk']); e.setSettings({ hostBlind: blind }); const t = Date.now(); e.startRound({ byHost: true }); assert.equal(e.g.round.countdownSec, sec); assert.ok(Math.abs(e.g.round.startAt - t - sec * 1000) < 100); }
  const e = mk(['game-gk']); e.updateRound({ countdownSec: 5 }); e.startRound({ byHost: true }); assert.equal(e.g.round.countdownSec, 5);
});
test('test players: at most 3 seconds after the last real answer', async () => {
  for (const g of ['game-gk', 'game-map', 'game-outline']) {
    const e = mk([g], 1, ['Anna']); e.addBots(4); e.setSettings({ changeGraceSec: 0, autoRevealSec: 0 }); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round;
    e.submitAnswer(P(e, 'Anna'), r.kind === 'choice' ? { optionIndex: r.correctIndex } : r.kind === 'pin' ? { lat: 1, lon: 1 } : { text: r.answer });
    await wait(3100); assert.equal(new Set(r.answers.map(a => a.playerId)).size, 5, g); e.clearBots();
  }
});
test('higher or lower: every topic is a full question in three languages and says if the size of the country matters', () => {
  const { Q } = require('../lib/hilo-topics'), all = require('../lib/hilo.json');
  for (const s of all) { const q = Q[s.id]; assert.ok(q, s.id); assert.ok(['T', 'S', 'M'].includes(q[0]) && q.length === 4 && q.slice(1).every(x => x.length > 8), s.id); }
  assert.match(Q.ag_lnd_frst_zs[1], /PERCENTAGE/); const e = mk([]); e.loadItem(e.lib.items.find(i => i.kind === 'hilo' && /frst_zs/.test(JSON.stringify(i))).id); e.startRound(); const v = viewFor(e, 'player', { playerId: P(e, 'Anna') }, {}).round.hilo; assert.equal(v.note.sort, 'S'); assert.match(v.note.text, /does NOT matter/);
});
test('older libraries get the new rules once', () => {
  const e = mk([]), pl = e.lib.playlists.find(p => p.id === 'game-timeline'); pl.rules = 'old'; delete e.lib.contentV11; e.syncSeed(); assert.match(pl.rules, /right place/); assert.ok(e.lib.contentV11);
});
