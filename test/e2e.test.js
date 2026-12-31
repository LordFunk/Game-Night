// End-to-end: real server process, real WebSocket clients.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const WebSocket = require('ws');

const PORT = 4100 + Math.floor(Math.random() * 500);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-'));
let proc;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const base = `http://127.0.0.1:${PORT}`;
const post = async (url, body, headers = {}) => { const r = await fetch(base + url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };

async function startServer() {
  proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, NO_PICTURES: "1", NO_READING: "1", PORT, DATA_DIR: DATA }, cwd: path.join(__dirname, '..') });
  for (let i = 0; i < 200; i++) { try { await fetch(base + '/api/info'); return; } catch { await sleep(100); } }
  throw new Error('server did not start');
}
const stop = () => new Promise(r => { proc.once('exit', r); proc.kill('SIGINT'); });

class Client {
  constructor(hello) { Client.all.add(this); this.hello = hello; this.state = null; this.pend = new Map(); this.n = 0; this.raw = ''; }
  async open() {
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}`);
    this.ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.type === 'state') { this.first ??= m.state; this.state = m.state; this.raw = d.toString(); }
      if (m.type === 'res') { const p = this.pend.get(m.id); this.pend.delete(m.id); m.ok ? p.res(m.data) : p.rej(new Error(m.error)); }
    });
    await new Promise(r => this.ws.on('open', r));
    this.ws.send(JSON.stringify({ type: 'hello', ...this.hello }));
    for (let i = 0; i < 50 && !this.state; i++) await sleep(20);
    return this;
  }
  rpc(op, args = {}) { const id = ++this.n; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ type: 'rpc', id, op, args })); }); }
  // Everything the server has to tell has arrived at everybody: a question asked after the last update is answered after it. (A fixed wait failed on slow machines.)
  async settle() { await sleep(120); for (let i = 0; i < 2; i++) { await Promise.all([...Client.all].filter(c => c.ws?.readyState === 1 && c.state).map(c => new Promise(r => { const f = d => { if (JSON.parse(d).type === 'time') { c.ws.off('message', f); r(); } }; c.ws.on('message', f); c.ws.send(JSON.stringify({ type: 'time', id: 's' })); setTimeout(r, 4000).unref(); }))); await sleep(40); } }
  static all = new Set();
  close() { Client.all.delete(this); this.ws.close(); }
}

let host, players = [], secrets = [];
test('setup: login, join, teams', async () => {
  await startServer();
  host = await new Client({ role: 'host' }).open();
  assert.equal(host.state.role, 'host'); await host.rpc('settings.set', { hostBlind: false });
  for (const name of ['Anna', 'Bo', 'Cecilia', 'Dag']) {
    const r = await post('/api/join', { name });
    assert.equal(r.status, 200);
    players.push(await new Client({ role: 'player', playerId: r.body.playerId, secret: r.body.secret }).open());
    secrets.push(r.body.secret);
  }
  assert.equal((await post('/api/join', { name: 'anna' })).status, 400, 'duplicate names rejected');
  await host.rpc('team.create', { count: 2 });
  await host.settle();
  const [t1, t2] = host.state.teams;
  const ids = players.map(p => p.hello.playerId);
  await host.rpc('team.assign', { playerId: ids[0], teamId: t1.id });
  await host.rpc('team.assign', { playerId: ids[1], teamId: t1.id });
  await host.rpc('team.assign', { playerId: ids[2], teamId: t2.id });
  await host.rpc('team.assign', { playerId: ids[3], teamId: t2.id });
  await host.settle();
  assert.equal(host.state.players.filter(p => p.teamId === t1.id).length, 2);
  await host.rpc('settings.set', { teamScoring: 'sum', changeGraceSec: 0 });   // older tests below count team sums and close at once; new tests cover average + grace
});

test('players cannot use host operations; secrets and answers never leak', async () => {
  await assert.rejects(players[0].rpc('score.adjust', { playerId: players[0].hello.playerId, points: 99 }), /Not allowed/);
  assert.equal((await fetch(base + '/api/host/export')).status, 401, 'only the host page can export');
  const item = host.state.library.items.find(i => i.kind === 'text');
  await host.rpc('round.load', { itemId: item.id });
  await host.rpc('round.update', { countdownSec: 0 });
  await host.settle();
  for (const p of players) { assert.ok(!p.raw.includes('Italien'), 'answer must not be on a player phone before reveal'); assert.ok(!p.raw.includes(secrets[0]), 'no secrets in state'); }
});

test('flyover round: individual timing, shared team score, typo handling, hidden scores', async () => {
  await host.rpc('round.start');
  await sleep(120);
  const r1 = await players[0].rpc('answer', { text: 'Italy' });       // fast, team 1
  await sleep(2100);
  await players[1].rpc('answer', { text: 'Otalien' });                 // typo at ~2.2s, team 1
  await players[2].rpc('answer', { text: 'Spain' });                   // wrong, team 2
  await players[3].rpc('answer', { text: 'Itlaien' });                 // typo, team 2
  await host.settle();
  assert.equal(host.state.phase, 'closed', 'auto-closes when everyone has answered');
  const a = host.state.round.answers;
  const pts = id => a.find(x => x.playerId === id).points;
  const P = players.map(p => pts(p.hello.playerId)); assert.ok(P[0] > 90 && P[0] <= 101, 'the first right answer: 1 more'); assert.ok(P[1] > 80 && P[1] < P[0], String(P));
  assert.equal(pts(players[2].hello.playerId), 0);
  assert.equal(a.find(x => x.text === 'Otalien').method, 'typo');
  const t = host.state.teams;
  assert.equal(t[0].score, P[0] + P[1], 'team = sum of its players');
  assert.equal(t[1].score, P[3]);
  // hidden: players see no scores, not even their own
  assert.equal(players[0].state.players.find(p => p.id === players[0].hello.playerId).score, undefined);
  assert.equal(players[0].state.round.myAnswers[0].status, 'received', 'correctness hidden until reveal');
  await host.rpc('settings.set', { showTotals: true }); await host.settle();
  assert.equal(players[2].state.players.find(p => p.id === players[0].hello.playerId).score, P[0], 'visible once the host shows totals');
  await host.rpc('settings.set', { showTotals: false }); await host.settle();
  assert.equal(players[2].state.players.find(p => p.id === players[0].hello.playerId).score, undefined, 'and hidden again');
  await host.rpc('round.reveal'); await host.settle();
  assert.equal(players[0].state.round.answer, 'Italien');
  assert.equal(players[0].state.round.myAnswers[0].status, 'correct');
  await host.rpc('settings.set', { showTotals: false });
});

test('ledger: manual adjustments, corrections, history preserved', async () => {
  const [T0, T1] = host.state.teams.map(t => t.score);
  const pid = players[2].hello.playerId;
  await host.rpc('score.adjust', { playerId: pid, points: 3, reason: 'Bonus' });
  await host.rpc('score.adjust', { teamId: host.state.teams[0].id, points: -2, reason: 'Penalty' });
  await host.settle();
  assert.equal(host.state.teams[0].score, T0 - 2);
  assert.equal(host.state.teams[1].score, T1 + 3);
  const bonus = host.state.ledger.find(e => e.reason === 'Bonus');
  await host.rpc('score.reverse', { entryId: bonus.id }); await host.settle();
  assert.equal(host.state.teams[1].score, T1);
  assert.ok(host.state.ledger.find(e => e.id === bonus.id), 'original entry kept');
  assert.ok(host.state.ledger.find(e => e.reverses === bonus.id), 'correction entry added');
  await assert.rejects(host.rpc('score.reverse', { entryId: bonus.id }), /Already corrected/);
});

test('host review of an ambiguous answer; reject reverses points', async () => {
  const item = host.state.library.items.find(i => i.kind === 'text');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0, strictness: 'manual' });
  await host.rpc('round.start'); await sleep(50);
  await players[0].rpc('answer', { text: 'Itlaien' }); await host.settle();
  const rec = host.state.round.answers[0];
  assert.equal(rec.status, 'review'); assert.equal(rec.points, 0);
  const before = host.state.players.find(p => p.id === players[0].hello.playerId).score;
  await host.rpc('answer.review', { answerId: rec.id, correct: true }); await host.settle();
  assert.ok(host.state.round.answers[0].points > 90);
  await host.rpc('answer.review', { answerId: rec.id, correct: false }); await host.settle();
  assert.equal(host.state.players.find(p => p.id === players[0].hello.playerId).score, before);
  await host.rpc('round.close'); await host.rpc('round.reveal');
});

test('multiple choice + pause freezes the clock', async () => {
  const item = host.state.library.items.find(i => i.kind === 'choice');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0 });
  await host.rpc('round.start'); await sleep(300);
  await host.rpc('round.pause'); await host.settle();
  await assert.rejects(players[0].rpc('answer', { optionIndex: 1 }), /paused/);
  await sleep(1500);
  await host.rpc('round.resume'); await host.settle();
  const r = host.state.round;
  assert.ok(r.pausedTotalMs >= 1400, 'paused time recorded');
  await players[0].rpc('answer', { optionIndex: 1 });                // correct
  await players[1].rpc('answer', { optionIndex: 0 });                // wrong
  await host.settle();
  const a = host.state.round.answers;
  assert.ok(a[0].points > 90, 'pause did not cost points'); assert.equal(a[1].points, 0);
  await host.rpc('round.close'); await host.rpc('round.reveal');
});

test('reaction round: false start and fastest-wins', async () => {
  const item = host.state.library.items.find(i => i.kind === 'reaction');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0 });
  await host.rpc('round.start'); await sleep(100);
  const early = await players[0].rpc('answer', {});
  assert.equal(early.status, 'falsestart');
  assert.equal(host.state.round.zeroAt, null);
  // on a slow computer the player may still see the round before this one
  const signal = () => players[1].state.round?.kind === 'reaction' && players[1].state.round.zeroAt;
  for (let i = 0; i < 100 && !signal(); i++) await sleep(100);
  assert.ok(signal(), 'signal broadcast');
  await players[1].rpc('answer', {}); await sleep(250); await players[2].rpc('answer', {});
  await host.settle();
  const a = host.state.round.answers;
  const p1 = a.find(x => x.playerId === players[1].hello.playerId), p2 = a.find(x => x.playerId === players[2].hello.playerId);
  assert.ok(p1.elapsedMs < p2.elapsedMs && p1.points > p2.points, `${p1.points} > ${p2.points}`);
  assert.equal(a.find(x => x.playerId === players[0].hello.playerId).status, 'falsestart');
  await host.rpc('round.close'); await host.rpc('round.reveal');
});

test('closest guess: ranked by distance, ties share a place, non-numbers rejected', async () => {
  const item = host.state.library.items.find(i => i.kind === 'guess');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0 });
  await host.rpc('round.start'); await sleep(80);
  await assert.rejects(players[0].rpc('answer', { text: 'abc' }), /number/);
  await players[0].rpc('answer', { text: '330' });
  await players[1].rpc('answer', { text: '300' });
  await players[2].rpc('answer', { text: '360' });
  await players[3].rpc('answer', { text: '1 000' });
  await host.settle();
  assert.equal(host.state.phase, 'closed');
  const pts = Object.fromEntries(host.state.round.answers.map(a => [a.text, a.points]));
  assert.deepEqual(pts, { 330: 100, 300: 70, 360: 70, 1000: 40 });
  await host.rpc('round.reveal'); await host.settle();
  assert.equal(players[3].state.round.results.find(r => r.playerId === players[3].hello.playerId).rank, 3);
});

test('rehearsal bots join, answer by themselves, and can be removed', async () => {
  await host.rpc('bots.add', { count: 3 }); await host.settle();
  assert.equal(host.state.players.filter(p => p.bot).length, 3);
  const item = host.state.library.items.find(i => i.kind === 'choice');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0, scoring: { timeLimitSec: 4 } });
  await host.rpc('round.start'); await sleep(4600); await host.settle();
  assert.equal(host.state.phase, 'closed', 'closes at the time limit');
  const botIds = new Set(host.state.players.filter(p => p.bot).map(p => p.id));
  assert.ok(host.state.round.answers.some(a => botIds.has(a.playerId)), 'bots answered');
  await host.rpc('round.reveal'); await host.rpc('bots.remove'); await host.settle();
  assert.equal(host.state.players.filter(p => p.bot).length, 0);
});

test('live game: host enters results, ledger + visibility + team awards; bulk import', async () => {
  const imp = await host.rpc('items.import', { text: 'Capital of France? ; Paris\nWhich is a fruit? ; Apple ; Chair ; Table ; Door\nguess: Moon distance in thousand km ; 384\nbad line\n# comment', category: 'Import' });
  assert.equal(imp.created, 3); assert.equal(imp.errors.length, 1);
  await host.settle();
  const mc = host.state.library.items.find(i => i.title.startsWith('Which is a fruit'));
  assert.equal(mc.kind, 'choice'); assert.equal(mc.options[mc.correctIndex], 'Apple');
  assert.equal(host.state.library.items.find(i => i.title.startsWith('Moon distance')).kind, 'guess');
  await host.rpc('item.save', { item: { kind: 'manual', title: 'Darts weak hand', prompt: 'Throw with your weak hand!' } }); await host.settle();
  const item = host.state.library.items.find(i => i.kind === 'manual');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0 }); await host.rpc('round.start'); await host.settle();
  assert.equal(host.state.round.scoring.timeLimitSec, 0, 'no time limit');
  await assert.rejects(host.rpc('round.manualScores', { scores: [{ playerId: players[0].hello.playerId, points: 0 }] }), /at least one/);
  const [t1, t2] = host.state.teams; const before = [t1.score, t2.score];
  await host.rpc('round.manualScores', { scores: [{ teamId: t1.id, points: 12 }, { playerId: players[2].hello.playerId, points: 5 }] }); await host.settle();
  assert.equal(host.state.teams[0].score, before[0] + 12); assert.equal(host.state.teams[1].score, before[1] + 5);
  assert.equal(host.state.phase, 'playing');
  await host.rpc('round.close'); await host.rpc('round.reveal'); await host.settle();
  assert.equal(players[0].state.round.awards.length, 2, 'a round outside the programme shows its points once it is over');
});

test('server restart mid-round recovers state, scores and uploads', async () => {
  const item = host.state.library.items.find(i => i.kind === 'text');
  await host.rpc('round.load', { itemId: item.id }); await host.rpc('round.update', { countdownSec: 0 });
  await host.rpc('round.start'); await sleep(2300);
  await players[0].rpc('answer', { text: 'Italy' }); await host.settle();
  const scores = Object.fromEntries(host.state.players.map(p => [p.name, p.score]));
  const lt = host.state.ledger.length;
  [host, ...players].forEach(c => c.close());
  await sleep(2200); // lastTick save interval
  await stop(); await startServer();
  const h2 = await new Client({ role: 'host' }).open();
  assert.equal(h2.state.phase, 'paused', 'round frozen, not lost');
  assert.equal(h2.state.ledger.length, lt);
  assert.deepEqual(Object.fromEntries(h2.state.players.map(p => [p.name, p.score])), scores);
  const pl = await new Client({ role: 'player', playerId: players[1].hello.playerId, secret: players[1].hello.secret }).open();
  assert.equal(pl.state.me.name, 'Bo', 'player session survives restart');
  await h2.rpc('round.resume'); await h2.rpc('round.close'); await h2.rpc('round.reveal');
  await h2.rpc('game.end'); await h2.settle();
  assert.equal(h2.state.phase, 'ended'); assert.equal(h2.state.history.length, 1);
  await h2.rpc('game.revealNext'); await h2.settle();
  while (pl.state.final.next === 'award') { assert.equal(pl.state.final.revealed.length, 0, 'awards come before the podium'); await h2.rpc('game.revealNext'); await h2.settle(); }
  if (!pl.state.final.revealed.length) { await h2.rpc('game.revealNext'); await h2.settle(); }
  assert.equal(pl.state.final.revealed.length, 1, 'players only see the places the host revealed');
  assert.equal(pl.state.final.revealed[0].rank, pl.state.final.total, 'reveal starts from last place');
  h2.close(); pl.close();
});

test('host gets big lists only when they change; reactions reach the TV; drawings have an address', async () => {
  const h = await new Client({ role: 'host', delta: true }).open(); assert.ok(h.first.items.length > 100);
  await h.rpc('settings.set', { sfxVolume: 40 }); await h.settle(); assert.equal(h.state.items, undefined); assert.ok(h.raw.length < 60000, 'small update: ' + h.raw.length); assert.equal(h.state.settings.sfxVolume, 40);
  await h.rpc('notes.save', { text: 'x' }); await h.rpc('game.new', { keepPlayers: true }); await h.settle();
  const tv = await new Client({ role: 'display' }).open(); let fx = null; tv.ws.on('message', d => { const m = JSON.parse(d); if (m.type === 'fx') fx = m; });
  const pl = await new Client({ role: 'player', playerId: players[1].hello.playerId, secret: players[1].hello.secret }).open(); await pl.rpc('react', { e: '🔥' }); await pl.settle(); assert.equal(fx.e, '🔥'); assert.equal(fx.name, 'Bo');
  assert.equal((await fetch(base + '/drawing/nope')).status, 404); h.close(); tv.close(); pl.close();
});

test.after(async () => { try { await stop(); } catch {} fs.rmSync(DATA, { recursive: true, force: true }); });

test('host is told whether a TV screen is connected (so sound can play on the host device)', async () => {
  const h = await new Client({ role: 'host' }).open(); await h.settle(); assert.equal(h.state.displays, 0);
  const tv = await new Client({ role: 'display' }).open(); await new Promise(r => setTimeout(r, 250)); assert.equal(h.state.displays, 1);
  tv.close(); await new Promise(r => setTimeout(r, 300)); assert.equal(h.state.displays, 0); h.close();
});
