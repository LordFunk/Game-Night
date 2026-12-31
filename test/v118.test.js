// After the critics: reins, awards, ending by itself, funny games, timeline, lists, no repeats
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { computeAwards } = require('../lib/awards'), { ITEMS } = require('../lib/seed');
const mk = (games = [['game-gk', 1]], n = 4, set = {}) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-118-'))), () => {}); e.syncSeed(); for (const name of ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, n)) { e.join({ name }); e.setConnected(e.g.players.at(-1).id, true); } e.setSettings({ autoRevealSec: 0, guide: false, changeGraceSec: 0, narrator: 'off', ...set }); e.switchAllGames({ enabled: false }); for (const [id, r] of games) e.configureGame({ id, enabled: true, roundsToPlay: r }); return e; };
const id = (e, i) => e.g.players[i].id, view = (e, role = 'display', a = {}) => viewFor(e, role, a, {});
const open = (e, it) => { e.loadItem(it); e.updateRound({ countdownSec: 0 }); e.startRound(); e.g.round.startAt = Date.now() - 3000; return e.g.round; };

test('the same idea twice: shown once, both get the points, nobody votes for it from inside', () => {
  const e = mk(), r = open(e, 'q-1'); e.submitAnswer(id(e, 0), { text: 'A banana!' }); e.submitAnswer(id(e, 1), { text: 'a Banana' }); e.submitAnswer(id(e, 2), { text: 'My uncle' }); e.submitAnswer(id(e, 3), { text: 'Nothing' }); if (e.g.phase === 'playing') e.closeRound(); e.initQuip(); assert.equal(r.quip.order.length, 3); e.quipOpenVoting();
  const b = r.quip.order.find(x => /banana/i.test(r.answers.find(a => a.id === x).text)); assert.ok(e.votingBlocked(r, id(e, 0)).has(b) && e.votingBlocked(r, id(e, 1)).has(b)); const rest = r.quip.order.filter(x => x !== b);
  e.quipVote(id(e, 2), { picks: [b, rest.find(x => !e.votingBlocked(r, id(e, 2)).has(x))] }); e.quipVote(id(e, 3), { picks: [b, rest.find(x => !e.votingBlocked(r, id(e, 3)).has(x))] }); e.revealRound(); const p = i => r.answers.find(a => a.playerId === id(e, i)).points || 0; assert.equal(p(0), 100); assert.equal(p(1), 100); assert.ok(p(2) < 100);
});
test('secret majority: all different, everybody gets the points; more than half are "Who of us" questions; "Who of us" has the players as answers', () => {
  const e = mk([], 4), r = open(e, 'v-3'); for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { optionIndex: i }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); assert.equal(e.g.ledger.length, 4); assert.ok(e.drawRounds(e.lib.playlists.find(x => x.id === 'game-majority').itemIds, 5).filter(i => /^vw-/.test(i)).length >= 3); const w = open(e, 'vw-1'); assert.deepEqual([...w.options].sort(), ['A', 'B', 'C', 'D']); assert.deepEqual(e.item('vw-1').options, ['?', '??']);
});
test('timeline: one event in the wrong place costs little', () => {
  const e = mk([], 3), r = open(e, ITEMS.find(i => /^tl-/.test(i.id)).id), o = r.order; e.submitAnswer(id(e, 0), { order: [o[1], o[2], o[3], o[4], o[0]] }); e.submitAnswer(id(e, 1), { order: [...o] }); e.submitAnswer(id(e, 2), { order: [...o].reverse() }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); assert.deepEqual([0, 1, 2].map(i => r.answers.find(a => a.playerId === id(e, i)).points || 0), [75, 100, 0]);
});
test('short lists can reach full points', () => {
  const e = mk([], 2); const short = e.lib.items.find(i => i.kind === 'list' && i.answer.split(',').length === 4 && i.country); const r = open(e, short.id); e.submitAnswer(id(e, 0), { items: r.answerList.filter(x => !x.extra).map(x => x.main) }); if (e.g.phase === 'playing') e.closeRound(); e.revealRound(); assert.equal(r.answers[0].points, 100);
});
test('nothing twice in one game: What came first? and Who is lying?', () => { const e = mk(); for (const p of ['game-first', 'game-lying']) for (let k = 0; k < 15; k++) { const ids = e.drawRounds(e.lib.playlists.find(x => x.id === p).itemIds, 6), o = ids.flatMap(i => e.item(i).options); assert.equal(new Set(o).size, o.length, p); } });
test('What is it called?: mostly strange pictures; Higher or lower never starts with countries', () => {
  const e = mk(), H = require('../lib/hilo'); for (let k = 0; k < 10; k++) { const a = e.drawRounds(e.lib.playlists.find(x => x.id === 'game-art').itemIds, 5); assert.ok(a.filter(i => e.item(i).fun).length >= 4); assert.equal(new Set(a).size, 5); const h = e.drawRounds(e.lib.playlists.find(x => x.id === 'game-hilo').itemIds, 2); assert.ok(!H.SETS.find(s => 'hl-' + s.id === h[0]).land); assert.ok(H.SETS.find(s => 'hl-' + s.id === h[1]).land); }
});
test('awards: everybody one before somebody gets a third, the joke is shown', () => {
  const e = mk([], 4); for (const q of ['q-1', 'q-2', 'q-3']) { const r = open(e, q); for (let i = 0; i < 4; i++) e.submitAnswer(id(e, i), { text: 'joke number ' + i }); if (e.g.phase === 'playing') e.closeRound(); e.initQuip(); e.quipOpenVoting(); for (let i = 1; i < 4; i++) { const no = e.votingBlocked(r, id(e, i)), mine = r.answers.find(a => a.playerId === id(e, 0)).id; e.quipVote(id(e, i), { picks: [mine, ...r.quip.order.filter(x => x !== mine && !no.has(x))] }); } e.revealRound(); }
  const r = open(e, 'l-eu'); void r; e.closeRound(); e.revealRound(); const w = computeAwards(e.g), n = {}; w.forEach(a => a.ids.forEach(x => { n[x] = (n[x] || 0) + 1; })); assert.ok(Object.values(n).every(x => x <= 2)); assert.equal(w.find(a => a.key === 'funny').show.text, 'joke number 0'); assert.ok(w.length <= 6);
});
test('after the finale the ending runs by itself, but not when the game master goes on by hand', () => {
  for (const auto of [5, 0]) { const e = mk([['game-gk', 1], ['game-emoji', 1]], 3); e.shows = true; e.auto = auto; e.g.finale = { stage: 'over', done: true, overAt: Date.now() - 8000, ents: e.g.players.map((p, i) => ({ id: p.id, name: p.name, members: [p.id], ms: 1000 * i, out: i ? null : 1, n: 1 })), groups: [], split: false, q: 3 }; e.g.phase = 'finale'; e.g.evening = { queue: [], gi: 0, ii: 0 }; e.finaleTick(Date.now()); assert.equal(e.g.phase, auto ? 'ended' : 'finale'); assert.equal(!!e.g.autoReveal, !!auto); e.stopAutoReveal(); }
});
test('the filler titles speak the language of the game', () => {
  const e = mk([], 2, { lang: 'de' }), de = new Set(ITEMS.filter(i => /^art-/.test(i.id)).map(i => i.i18n.de.answer)); const r = open(e, 'art-001'); e.closeRound(); e.initBluff(); assert.ok(r.bluff.opts.every(o => [...de].some(x => x.toLowerCase() === o.text.toLowerCase())), r.bluff.opts.map(o => o.text).join()); void view;
});
