// v0.9.50: rounds end right after the last answer, whoever is rewriting an answer is waited for, saving in the background, the log
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { Log } = require('../lib/log');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn-950-')), wait = ms => new Promise(r => setTimeout(r, ms));
const mk = (names = ['Anna', 'Ben']) => { const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); for (const name of names) e.join({ name }); e.setSettings({ changeGraceSec: 0.1, autoRevealSec: 0 }); return e; };
const P = (e, n) => e.g.players.find(p => p.name === n).id, open = (e, id) => { e.loadItem(id); e.updateRound({ countdownSec: 0 }); e.startRound(); e.g.round.startAt = Date.now() - 500; return e.g.round; };
const done = e => viewFor(e, 'display', {}, {}).round.answeredIds.length;

test('somebody deletes the answer while the last person sends one: the round waits for the new answer', async () => {
  for (const [id, a, b] of [['co-SE', { text: 'Norway' }, { text: 'Sweden' }], ['l-eu', { items: ['Sweden'] }, { items: ['Sweden', 'Spain'] }], ['fb-1', { text: 'first idea' }, { text: 'second idea' }], ['s-guess', { text: '300' }, { text: '330' }]]) {
    const e = mk(), r = open(e, id), A = P(e, 'Anna'), B = P(e, 'Ben'), draft = x => e.saveDraft(A, { roundId: r.id, ...x });
    e.submitAnswer(A, a); draft(a); assert.equal(done(e), 1, id); draft(a.items ? { items: [] } : { text: '' }); assert.equal(done(e), 0, id + ': thinking again');
    e.submitAnswer(B, a); e.tick(); await wait(160); e.tick(); assert.equal(e.g.phase, 'playing', id); draft(b.items ? { items: ['Swe'] } : { text: String(b.text).slice(0, 2) }); await wait(160); e.tick(); assert.equal(e.g.phase, 'playing', id);
    e.submitAnswer(A, b); await wait(160); assert.equal(e.g.phase, 'closed', id); assert.equal(r.answers.filter(x => x.playerId === A && x.status !== 'voided').length, 1);
  }
});
test('the old answer is typed back in, nothing is sent: the round ends too', async () => {
  const e = mk(), r = open(e, 'co-SE'), A = P(e, 'Anna'); e.submitAnswer(A, { text: 'Norway' }); e.saveDraft(A, { roundId: r.id, text: 'Nor' }); e.submitAnswer(P(e, 'Ben'), { text: 'Sweden' }); await wait(150); e.tick(); assert.equal(e.g.phase, 'playing');
  e.saveDraft(A, { roundId: r.id, text: 'Norway ' }); e.tick(); await wait(160); assert.equal(e.g.phase, 'closed');
});
test('the last one without an answer leaves the game: nobody has to wait for the clock', async () => {
  const e = mk(['Anna', 'Ben', 'Cleo']); open(e, 'gq-1'); e.submitAnswer(P(e, 'Anna'), { optionIndex: 0 }); e.submitAnswer(P(e, 'Ben'), { optionIndex: 1 }); e.tick(); await wait(150); assert.equal(e.g.phase, 'playing'); e.removePlayer(P(e, 'Cleo')); e.tick(); await wait(160); assert.equal(e.g.phase, 'closed');
});
test('the same answer once more changes nothing: the first time counts', () => {
  const e = mk(), r = open(e, 'gq-1'), A = P(e, 'Anna'), i = r.correctIndex, T = r.startAt; e.submitAnswer(A, { optionIndex: i }, T + 1000); const p = r.answers[0].points; e.submitAnswer(A, { optionIndex: i }, T + 6000); assert.equal(r.answers.length, 1); assert.equal(r.answers[0].points, p);
});
test('a round never ends by itself while somebody has not answered, except by the clock', async () => {
  const e = mk(['Anna', 'Ben', 'Cleo']); for (let k = 0; k < 25; k++) { const id = e.lib.playlists.find(p => p.id === 'game-gk').itemIds[k * 7]; if (!e.itemAvailable(e.item(id))) continue; const r = open(e, id); e.submitAnswer(P(e, 'Anna'), { optionIndex: 0 }); e.submitAnswer(P(e, 'Ben'), { optionIndex: 1 }); e.submitAnswer(P(e, 'Anna'), { optionIndex: 2 }); await wait(20); e.tick(r.startAt + 9900); assert.equal(e.g.phase, 'playing'); e.tick(r.startAt + 10001); assert.equal(e.g.phase, 'closed'); assert.equal(r.note, 'Time is up'); e.revealRound(); }
});
test('older libraries: one continent only is gone, shorter wait, and what the host chose stays', () => {
  const e = mk(), lib = e.lib, pl = lib.playlists.find(p => p.id === 'game-hilo'); lib.items.push({ ...e.item('hl-sh_prv_smok'), id: 'hl-sh_prv_smok-eu' }); pl.itemIds.push('hl-sh_prv_smok-eu'); pl.roundsToPlay = 4; e.g.settings.changeGraceSec = 4; delete lib.contentV13; e.syncSeed();
  assert.ok(!e.item('hl-sh_prv_smok-eu')); assert.equal(pl.itemIds.length, 78); assert.equal(pl.roundsToPlay, 2); assert.equal(e.g.settings.changeGraceSec, 1); pl.roundsToPlay = 5; e.setSettings({ changeGraceSec: 4 }); e.syncSeed(); assert.equal(pl.roundsToPlay, 5); assert.equal(e.g.settings.changeGraceSec, 4);
});
test('saving in the background: the newest state wins, also when the program closes in the middle of it', async () => {
  const s = new Store(tmp()), read = () => JSON.parse(fs.readFileSync(s.file, 'utf8')).game.name; s.state.game.name = 'one'; s.save(); await wait(700); assert.equal(read(), 'one');
  s.state.game.name = 'two'; s.dirty = true; const w = s.flushSoon(); s.state.game.name = 'three'; assert.ok(s.flushNow()); await w; assert.equal(read(), 'three'); clearTimeout(s.timer);
});
test('the log says when a round started, who answered and why it ended', async () => {
  const d = tmp(), log = new Log(d), e = mk(); e.log = t => log.add(t); const r = open(e, 'gq-1'); e.submitAnswer(P(e, 'Anna'), { optionIndex: 0 }); e.tick(r.startAt + 10050); const t = log.read();
  assert.match(t, /round 1 starts: .*gq-1 · choice · 10 s · 2 players/); assert.match(t, /Anna answers after/); assert.match(t, /ends after 1?\d\.\d s: Time is up · no answer from Ben|ends after .*Time is up · no answer from Ben/);
});
