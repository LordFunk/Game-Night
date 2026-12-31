// Musical chairs, Red light green light, Bad tooth
process.env.PARTY_GAMES = '1';   // the party games rest, but their code is still tested
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), P = require('../lib/party'), songs = require('../lib/songfolder');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn-party-'));
const mk = (n, real = 0) => { const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); for (let i = 0; i < real; i++) { e.join({ name: 'P' + i }); } for (const p of e.g.players) p.connected = true; if (n) e.addBots(n); e.setSettings({ autoRevealSec: 0 }); return e; };
const load = (e, id, mode) => { e.loadItem(id); e.updateRound({ countdownSec: 0 }); if (mode) e.partyMode({ mode }); };
const clock = run => { const real = Date.now; let t = real(); Date.now = () => t; try { return run(ms => { t += ms; return t; }, () => t); } finally { Date.now = real; } };
const play = (e, go, stop = () => false, max = 9000) => { for (let i = 0; i < max && e.g.phase === 'playing' && !stop(e.g.round.party); i++) e.tick(go(100)); };

test('every game ends with exactly one winner, whatever the number of players', () => clock(go => {
  for (const n of [2, 3, 7, 12]) for (const [id, mode] of [['pc-1', 'phone'], ['pl-1'], ['pt-1']]) {
    const e = mk(n); load(e, id, mode); e.startRound(); play(e, go); assert.equal(e.g.phase, 'closed', id + n);
    const a = e.g.round.answers; assert.equal(a.length, n); const top = a.filter(x => x.rank === 1); if (id !== 'pl-1') assert.equal(top.length, 1, id + n); else assert.ok(top.length === 1 || top.length && top.every(x => e.g.round.party.pos[x.playerId] === e.g.round.party.pos[top[0].playerId] && !e.g.round.party.done.length), id + n);   // caught at exactly the same spot and nobody at the finish: they share the place assert.ok(a.every(x => x.points > 0)); assert.ok(Math.max(...a.map(x => x.points)) >= 10);
  }
}));
test('teeth: the same number for everybody, never fewer than eight', () => { for (let n = 2; n <= 20; n++) { assert.equal(P.teethFor(n) % n, 0); assert.ok(P.teethFor(n) >= 8); } assert.deepEqual([4, 6, 12].map(P.teethFor), [8, 12, 12]); });
test('musical chairs: the host has to choose first; the music stops after 10 to 30 seconds; nobody is told when', () => clock(go => {
  const e = mk(3); load(e, 'pc-1'); assert.throws(() => e.startRound(), /Choose first/); e.partyMode({ mode: 'phone' }); e.startRound(); const p = e.g.round.party;
  for (let i = 0; i < 60; i++) { e.partyMusic(1000); assert.ok(p.until >= 11000 && p.until <= 31000); }
  e.partyMusic(Date.now()); for (const role of ['display', 'player', 'host']) { const v = viewFor(e, role, { playerId: e.g.players[0].id }, {}).round.party; assert.equal(v.until, undefined); if (role === 'player') assert.equal(v.song, undefined); }
}));
test('musical chairs: first come, first served; too early = later; without a chair = out', () => clock(go => {
  const e = mk(0, 3), [a, b, c] = e.g.players.map(p => p.id); load(e, 'pc-1', 'phone'); e.startRound(); const p = e.g.round.party, sit = (id, seat) => e.submitAnswer(id, { party: { seat } }).status;
  assert.equal(sit(a, 0), 'early'); play(e, go, x => x.stage === 'grab'); assert.equal(p.seats.length, 2);
  assert.equal(sit(a, 0), 'early'); assert.equal(sit(b, 1), 'sitting'); assert.equal(sit(c, 1), 'taken'); go(1400); assert.equal(sit(a, 0), 'sitting'); assert.equal(sit(b, 0), 'late' === p.stage ? 'late' : 'sitting');
  play(e, go, x => x.stage === 'show'); assert.deepEqual(p.alive.sort(), [a, b].sort()); assert.throws(() => sit(c, 0), /out/);
  play(e, go, x => x.stage === 'grab'); const n = p.alive.length; play(e, go, x => x.stage === 'show'); assert.equal(p.alive.length, n, 'nobody sat down: nobody is out');
}));
test('for real: music, stop, next song, and the host enters first to last', () => clock(go => {
  const e = mk(0, 4), ids = e.g.players.map(p => p.id); load(e, 'pc-1', 'live'); e.startRound(); const p = e.g.round.party; assert.throws(() => e.partyNext()); play(e, go, x => x.stage === 'stopped'); assert.equal(p.stage, 'stopped'); go(60000); e.tick(go(0)); assert.equal(p.stage, 'stopped');
  e.partyNext(); assert.equal(p.stage, 'music'); assert.throws(() => e.partyRank({ order: [ids[0]] })); e.partyRank({ order: [ids[2], ids[0], ids[3]] });
  const pts = id => e.g.round.answers.find(a => a.playerId === id)?.points; assert.equal(pts(ids[2]), 100); assert.ok(pts(ids[0]) > pts(ids[3])); assert.equal(pts(ids[1]), undefined);
}));
test('red light: let go in time and you stay in, keep holding and you are out', () => clock(go => {
  const e = mk(0, 4), [a, b] = e.g.players.map(p => p.id); load(e, 'pl-1'); e.startRound(); const p = e.g.round.party, hold = (id, on) => e.submitAnswer(id, { party: { hold: on } });
  hold(a, true); hold(b, true); play(e, go, x => x.stage === 'turn'); assert.ok(p.pos[a] > 5); go(300); hold(a, false); play(e, go, x => x.stage === 'green' && x.stop > 1);
  assert.ok(p.alive.includes(a)); assert.ok(!p.alive.includes(b)); play(e, go, x => x.stage === 'red'); go(400); assert.equal(hold(a, true).status, 'out');
  const v = viewFor(e, 'player', { playerId: a }, {}).round.party; assert.equal(v.stage, 'run', 'the phone does not show the light');
}));
test('bad tooth: never leaves the server before the snap; only your turn; too slow = by itself', () => clock(go => {
  const e = mk(0, 3); load(e, 'pt-1'); e.startRound(); const p = e.g.round.party, bite = (id, tooth) => e.submitAnswer(id, { party: { tooth } });
  for (const role of ['display', 'host', 'player']) assert.equal(viewFor(e, role, { playerId: p.turn }, {}).round.party.bad, undefined);
  assert.throws(() => bite(p.all.find(id => id !== p.turn), 0), /turn/); const good = (p.bad + 1) % p.down.length, first = p.turn; bite(first, good); play(e, go, x => x.stage === 'pick'); assert.notEqual(p.turn, first); assert.throws(() => bite(p.turn, good), /down/);
  const down = p.down.filter(Boolean).length; play(e, go, x => x.stage === 'press'); assert.equal(p.down.filter(Boolean).length, down + 1, 'after 8 seconds a tooth is pressed by itself');
  play(e, go, x => x.stage === 'pick'); if (p.jaw === 1) { const who = p.turn; bite(who, p.bad); play(e, go, x => x.stage === 'snap'); assert.ok(!p.alive.includes(who)); assert.equal(viewFor(e, 'display', {}, {}).round.party.bad, p.bad); }
}));
test('a pause stops everything, and a player who leaves does not block the game', () => clock(go => {
  const e = mk(0, 3); load(e, 'pc-1', 'phone'); e.startRound(); const p = e.g.round.party, left = p.until - Date.now(); e.pauseRound(); go(50000); e.tick(go(0)); e.resumeRound(); assert.ok(Math.abs(p.until - Date.now() - left) < 50);
  const f = mk(0, 3); load(f, 'pt-1'); f.startRound(); const q = f.g.round.party; f.removePlayer(q.turn); f.tick(go(100)); assert.ok(f.g.players.some(x => x.id === q.turn)); f.removePlayer(q.turn); play(f, go); assert.equal(f.g.phase, 'closed');
}));
test('own music folder: every file counts, empty = built-in music; the games never run out', async () => {
  const d = path.join(tmp(), 'Musical chairs music'); assert.ok(songs.ensureChairs(d)); assert.ok(fs.existsSync(path.join(d, 'PUT MUSIC HERE.txt'))); assert.deepEqual(await songs.scanChairs(d), []);
  fs.mkdirSync(path.join(d, 'Åbba & co')); fs.writeFileSync(path.join(d, 'Åbba & co', 'one #1.mp3'), 'x'); const list = await songs.scanChairs(d); assert.equal(list.length, 1); assert.equal(decodeURIComponent(list[0].url), '/chairs-music/Åbba & co/one #1.mp3');
  const e = mk(2); assert.equal(e.partySongs().length, 6); for (const s of e.partySongs()) assert.ok(fs.existsSync(path.join(__dirname, '../public', s.url))); e.chairSongs = list; assert.equal(e.partySongs(), list);
  e.g.test = false; e.markPlayed('pc-1'); assert.ok(!e.isPlayed('pc-1'));
});
test('libraries from before get the three games, with texts in three languages and the narrator', () => {
  const e = mk(0); for (const id of ['game-chairs', 'game-light', 'game-croc']) { const pl = e.lib.playlists.find(p => p.id === id); assert.ok(pl?.itemIds.length >= 5, id); assert.ok(pl.i18n.de.rules && pl.i18n.sv.rules); assert.ok(fs.existsSync(path.join(__dirname, '../public/voice', id + '.mp3')), 'voice ' + id); }
});
