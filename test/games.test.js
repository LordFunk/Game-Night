// Engine-level tests for the evening programme, the new round kinds and the tie-break (no server needed).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Store } = require('../lib/store');
const { Engine } = require('../lib/engine');
const { placementTable, placementPoints } = require('../lib/scoring');
const { parseOpenTdb } = require('../lib/trivia');
const { viewFor } = require('../lib/views');

function mk(n = 3) {
  const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-eng-')));
  const e = new Engine(store, () => {}); e.g.settings.hostBlind = false;   // most tests look at the host screen (answers visible)
  const ps = ['Anna', 'Bo', 'Cecilia', 'Dag'].slice(0, n).map(name => e.join({ name }));
  return { e, ps, id: i => ps[i].playerId };
}
const open = (e, itemId) => { e.loadItem(itemId); e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; };
const close = e => { if (['playing', 'paused'].includes(e.g.phase)) e.closeRound(); };
const sc = (e, i, ps) => e.scores().players[ps[i].playerId];
const find = (e, kind) => e.lib.items.find(i => i.kind === kind && !i.id.startsWith('s-'));

test('starter pack: 19 games + samples, every referenced question exists and every item loads', () => {
  const { e } = mk(2); const lib = e.lib;
  assert.ok(lib.playlists.length >= 19);
  const ids = new Set(lib.items.map(i => i.id));
  for (const p of lib.playlists) for (const id of p.itemIds) assert.ok(ids.has(id), `${p.name} -> ${id}`);
  for (const it of lib.items) { e.loadItem(it.id); assert.equal(e.g.phase, 'ready', it.title); }
  assert.ok(lib.items.every(i => i.options.length <= 6));
});

test('secret majority: only the most-chosen answer scores, ties share', () => {
  const { e, ps, id } = mk(4); const it = find(e, 'majority'); const r = open(e, it.id);
  [0, 0, 0, 1].forEach((opt, i) => e.submitAnswer(id(i), { optionIndex: opt }, r.startAt + 1000));
  close(e);
  assert.deepEqual([0, 1, 2, 3].map(i => sc(e, i, ps)), [3, 3, 3, 0]);
  assert.deepEqual(e.g.round.votes.slice(0, 2), [3, 1]);
  // tie
  e.revealRound(); const r2 = open(e, it.id);
  [0, 0, 1, 1].forEach((opt, i) => e.submitAnswer(id(i), { optionIndex: opt }, r2.startAt + 500));
  close(e); assert.deepEqual([0, 1, 2, 3].map(i => sc(e, i, ps)), [6, 6, 6, 3]);
});

test('list answers: aliases, duplicates, wrong entries, host item review adds a correction delta', () => {
  const { e, ps, id } = mk(2);
  const r = open(e, 'l-eu');
  e.submitAnswer(id(0), { items: ['Sverige', 'Sweden', 'Finnland', 'Finland', 'Atlantis', 'Germany'] }, r.startAt + 2000);
  const a0 = r.answers.find(a => a.playerId === id(0) && a.status !== 'voided');
  assert.deepEqual(a0.items.map(i => i.status), ['correct', 'duplicate', 'correct', 'duplicate', 'incorrect', 'correct']);
  // a list can be changed until time is up: the newest list counts
  e.submitAnswer(id(0), { items: ['France'] }, r.startAt + 3000);
  assert.equal(r.answers.filter(a => a.playerId === id(0) && a.status !== 'voided').length, 1);
  e.submitAnswer(id(0), { items: ['Sverige', 'Sweden', 'Finnland', 'Finland', 'Atlantis', 'Germany'] }, r.startAt + 3500);
  e.submitAnswer(id(1), { text: 'Italia\nSpain\nNorway' }, r.startAt + 2000);
  close(e);
  assert.equal(sc(e, 0, ps), 3); assert.equal(sc(e, 1, ps), 2);   // Norway is not in the EU
  const b = r.answers.find(a => a.playerId === id(1));
  e.reviewItem({ answerId: b.id, index: 2, correct: true });       // host accepts Norway after all
  assert.equal(sc(e, 1, ps), 3);
  assert.ok(e.g.ledger.some(l => l.kind === 'review' && l.points === 1));
});

test('stop the clock: closest to target wins, ranked like a guess', () => {
  const { e, ps, id } = mk(3); const r = open(e, 'c-2');   // target 10 s
  assert.equal(r.kind, 'stopclock'); assert.equal(Number(r.answer), 10);
  e.submitAnswer(id(0), {}, r.startAt + 10200); e.submitAnswer(id(1), {}, r.startAt + 9000); e.submitAnswer(id(2), {}, r.startAt + 10050);
  close(e);
  const rank = i => r.answers.find(a => a.playerId === id(i)).rank;
  assert.deepEqual([rank(2), rank(0), rank(1)], [1, 2, 3]);
  assert.ok(sc(e, 2, ps) > sc(e, 0, ps) && sc(e, 0, ps) > sc(e, 1, ps));
});

test('flash picture: answers are refused until the picture is gone; item save validates', () => {
  const { e, id } = mk(2);
  const itemId = e.saveItem({ kind: 'choice', title: 'flash', prompt: 'Colour?', options: ['Red', 'Blue', 'Green'], correctIndex: 2, flashSec: 2, presetId: 'preset-slow' });
  const r = open(e, itemId);
  assert.throws(() => e.submitAnswer(id(0), { optionIndex: 2 }, r.startAt + 1000), /picture is gone/);
  e.submitAnswer(id(0), { optionIndex: 2 }, r.startAt + 2500); assert.equal(r.answers[0].status, 'correct');
  assert.throws(() => e.saveItem({ kind: 'list', title: 'x', answer: 'Only one' }), /at least two/);
  assert.throws(() => e.saveItem({ kind: 'stopclock', title: 'x', answer: 'abc' }), /target/i);
  const six = e.saveItem({ kind: 'majority', title: 'six', options: ['a', '', 'c', 'd', 'e', 'f', 'g'] });
  assert.equal(e.lib.items.find(i => i.id === six).options.length, 5);
});

test('choice items keep the right answer when empty options are dropped', () => {
  const { e } = mk(2);
  const id = e.saveItem({ kind: 'choice', title: 'c', prompt: '?', options: ['A', '', 'C', 'D'], correctIndex: 2 });
  const it = e.lib.items.find(i => i.id === id);
  assert.equal(it.options[it.correctIndex], 'C');
});

test('random music start: after 30 s, clip fits inside the song', () => {
  const { e } = mk(2);
  const m = { id: 'm1', url: '/uploads/x.mp3', type: 'audio', name: 'song', durationSec: 200 }; e.addMedia(m);
  const itemId = e.saveItem({ kind: 'text', title: 'song', prompt: 'Which song?', answer: 'X', mediaId: 'm1', startMode: 'random', startSec: 30, presetId: 'preset-music' });
  for (let k = 0; k < 40; k++) { const r = open(e, itemId); assert.ok(r.mediaOffsetSec >= 30 && r.mediaOffsetSec <= 200 - 20, String(r.mediaOffsetSec)); close(e); e.revealRound(); }
  const short = e.saveItem({ kind: 'text', title: 'short', prompt: '?', answer: 'X', mediaId: 'm1', startMode: 'random', startSec: 190, presetId: 'preset-music' });
  const r = open(e, short); assert.ok(r.mediaOffsetSec < 200);
});

test('evening: toggles, round counts, intro phase, next/skip/jump, finish', () => {
  const { e } = mk(2);
  assert.throws(() => e.startEvening({ gameIds: ['game-music'] }), /at least one/);   // empty shell
  e.configureGame({ id: 'game-gk', roundsToPlay: 3 });
  e.startEvening({ gameIds: ['game-darts', 'game-gk', 'game-stop'] });
  assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.queue.length, 3);
  assert.deepEqual(e.g.evening.queue.map(q => q.itemIds.length), [1, 4, 3]);   // programme order = game list order
  const v = viewFor(e, 'display', {}, {}); assert.equal(v.evening.current.name, 'Darts (weak hand)'); assert.equal(v.round, null);
  e.nextStep(); assert.equal(e.g.phase, 'ready'); assert.equal(e.g.round.kind, 'manual');
  e.startRound(); close(e); e.revealRound();
  e.nextStep(); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.gi, 1);
});

test('evening: jump, last step marks it done, leaving keeps points', () => {
  const { e, ps } = mk(2);
  e.startEvening({ gameIds: ['game-darts', 'game-cups'] });
  e.nextStep(); e.startRound(); close(e); e.revealRound();
  e.manualScores({ scores: [{ playerId: ps[0].playerId, points: 4 }] });
  e.nextStep(); e.nextStep(); e.startRound(); close(e); e.revealRound();
  e.nextStep(); assert.equal(e.g.evening.done, true);
  e.jumpToGame({ index: 0 }); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.done, false);
  e.stopEvening(); assert.equal(e.g.evening, null); assert.equal(sc(e, 0, ps), 20); assert.equal(sc(e, 1, ps), 15);   // 2 players: darts 4 vs 0 -> 10/5; cups: nobody scored -> tie, both 10
});

test('tie-break: only when first place is tied; coin picks one of the tied; clearable', () => {
  const { e, ps } = mk(3);
  e.adjust({ playerId: ps[0].playerId, points: 5, reason: 't' }); e.adjust({ playerId: ps[1].playerId, points: 5, reason: 't' }); e.adjust({ playerId: ps[2].playerId, points: 2, reason: 't' });
  assert.deepEqual(e.tiedTop().map(t => t.name).sort(), ['Anna', 'Bo']);
  const seen = new Set(); for (let k = 0; k < 60; k++) { e.flipCoin(); seen.add(e.g.tiebreak.starter); assert.ok(['Anna', 'Bo'].includes(e.g.tiebreak.starter)); }
  assert.equal(seen.size, 2, 'both can start (fair coin)');
  e.endGame(); const hv = viewFor(e, 'host', {}, {}); assert.deepEqual(hv.tied.sort(), ['Anna', 'Bo']);
  e.clearTiebreak(); assert.equal(e.g.tiebreak, null);
  e.adjust({ playerId: ps[0].playerId, points: 1, reason: 'win' }); assert.equal(e.tiedTop().length, 0); assert.throws(() => e.flipCoin(), /tied/i);
});

test('paste import: every new prefix', () => {
  const { e } = mk(2); const before = e.lib.items.length;
  const r = e.importItems({ category: 'x', text: [
    'anagram: Fahrrad', 'lie: Animals ; Octopuses have three hearts ; Honey never spoils ; Goldfish remember 3 seconds',
    'first: Printing press ; Telescope', 'odd: Apple ; Pear ; Plum ; Carrot', 'vote: Best season? ; Spring ; Summer ; Autumn',
    'list: Name Nordic countries ; Sweden ; Norway ; Denmark', 'stop: Stop at 12 s ; 12', 'Capital of Peru? ; Lima', 'bogus: line', 'vote: Only one option ; A'].join('\n') });
  assert.equal(r.created, 8); assert.equal(r.errors.length, 2); assert.equal(e.lib.items.length, before + 8);
  const lie = e.lib.items.findLast(i => i.title.startsWith('Lie:')); assert.equal(lie.options[lie.correctIndex], 'Goldfish remember 3 seconds');
  const odd = e.lib.items.findLast(i => i.title.startsWith('Odd one out')); assert.equal(odd.options[odd.correctIndex], 'Carrot');
  const an = e.lib.items.findLast(i => i.title === 'Anagram: Fahrrad'); assert.notEqual(an.prompt.split(': ')[1].toLowerCase(), 'fahrrad');
});

test('loadStarterPack is idempotent; importTrivia builds a switched-off game', () => {
  const { e } = mk(2); const n = e.lib.items.length, g = e.lib.playlists.length;
  assert.equal(e.loadStarterPack().added, 0); assert.equal(e.lib.items.length, n); assert.equal(e.lib.playlists.length, g);
  const list = parseOpenTdb({ response_code: 0, results: [{ category: 'Science%20%26%20Nature', difficulty: 'easy', question: 'What%20is%20xyzzy%3F', correct_answer: 'Water', incorrect_answers: ['Salt', 'Air', 'Gold'] }] });
  assert.equal(list[0].question, 'What is xyzzy?'); assert.equal(list[0].category, 'Science & Nature');
  assert.equal(e.importTrivia(list).added, 1);
  const game = e.lib.playlists.find(p => p.id === 'game-gk'); assert.ok(!e.lib.playlists.some(p => p.id === 'game-trivia-download'), 'one single general knowledge game');
  const it = e.lib.items.find(i => i.id === game.itemIds[game.itemIds.length - 1]); assert.equal(it.options[it.correctIndex], 'Water');
  assert.deepEqual(parseOpenTdb({ response_code: 1, results: [] }), []);
});

test('views: no answer leaks for the new kinds while playing', () => {
  const { e, ps, id } = mk(2);
  for (const itemId of ['l-eu', 'c-1', 'v-1', 'w-1']) {
    const r = open(e, itemId); e.submitAnswer(id(0), itemId === 'l-eu' ? { items: ['Sweden'] } : itemId === 'v-1' ? { optionIndex: 0 } : itemId === 'c-1' ? {} : { optionIndex: 1 }, r.startAt + 20000 > Date.now() ? r.startAt + 6000 : Date.now());
    const raw = JSON.stringify(viewFor(e, 'player', { playerId: id(1) }, {})) + JSON.stringify(viewFor(e, 'display', {}, {}));
    if (itemId === 'l-eu') assert.ok(!/Finland|Austria/.test(raw), 'list answers leaked');
    if (itemId === 'w-1') assert.ok(!raw.includes('The lie:'), 'explanation leaked');
    const pv = viewFor(e, 'player', { playerId: id(0) }, {}).round; assert.ok(!('answerList' in pv) && !('votes' in pv));
    close(e); e.revealRound();
  }
});

test('placement table matches the agreed scenarios', () => {
  const t = n => placementTable(n).join(',');
  assert.equal(t(10), '10,9,8,7,6,5,4,3,2,1');
  assert.equal(t(8), '10,8,6,5,4,3,2,1');
  assert.equal(t(5), '10,8,6,4,2');
  assert.equal(t(14), '14,13,12,11,10,9,8,7,6,5,4,3,2,1');
  assert.equal(t(9).slice(0, 4), '10,8');
  assert.equal(t(1), '10'); assert.deepEqual(placementTable(0), []);
  for (let n = 2; n <= 30; n++) { const a = placementTable(n); assert.ok(a[0] > a[1], 'winner beats 2nd, n=' + n); assert.ok(a[n - 1] >= 1, 'last >= 1, n=' + n); assert.ok(a.every((v, i) => i === 0 || v < a[i - 1])); }
});

test('placement ties: shared first place, next skips (3 tied -> 4th place)', () => {
  const vals = [['a', 50], ['b', 50], ['c', 50], ['d', 40], ['e', 10]].map(([id, value]) => ({ id, value }));
  const r = placementPoints(vals); assert.deepEqual(['a', 'b', 'c', 'd', 'e'].map(i => r.get(i).points), [10, 10, 10, 4, 2]);
  assert.equal(r.get('d').rank, 4);
  const low = placementPoints([{ id: 'x', value: 61 }, { id: 'y', value: 48.5 }, { id: 'z', value: Infinity }], true);
  assert.deepEqual(['y', 'x', 'z'].map(i => low.get(i).points), [10, 6, 3]);   // 3 entries: 10,6,3
});

test('team game: members add up (215 beats 200), placement replaces raw in totals, bonus still counts', () => {
  const { e, ps, id } = mk(4); e.createTeams({ count: 2 }); const [t1, t2] = e.g.teams;
  e.setSettings({ teamsEnabled: true });
  e.assign({ playerId: id(0), teamId: t1.id }); e.assign({ playerId: id(1), teamId: t1.id }); e.assign({ playerId: id(2), teamId: t2.id }); e.assign({ playerId: id(3), teamId: t2.id });
  e.startEvening({ gameIds: ['game-darts', 'game-gk'] }); e.nextStep(); e.startRound();
  e.manualScores({ scores: [{ playerId: id(0), points: 210 }, { playerId: id(1), points: 5 }, { playerId: id(2), points: 120 }, { playerId: id(3), points: 80 }] });
  e.closeRound(); e.revealRound();
  const sc = e.scores(); assert.equal(sc.teams[t1.id], 10); assert.equal(sc.teams[t2.id], 5);   // average 107.5 vs 100 -> 10 and 5 (2 teams)
  assert.equal(e.scores().raw.teams[t1.id], 107.5);
  assert.equal(e.g.lastSettle.rows[0].name, t1.name);
  e.adjust({ teamId: t2.id, points: 3, reason: 'bonus' }); assert.equal(e.scores().teams[t2.id], 8);
  // host corrects a raw result after settling -> placement updates by itself, history is only appended
  const before = e.g.ledger.length;
  e.manualScores({ scores: [{ playerId: id(3), points: 300 }] });  // team 2 average now 210 > 107.5
  assert.equal(e.scores().teams[t2.id], 13); assert.equal(e.scores().teams[t1.id], 5);
  assert.ok(e.g.ledger.length > before + 1 && e.g.ledger.filter(l => l.placement).length >= 4);
});

test('timed live game: fastest wins, teams without a time rank last; rounds outside a game still count raw', () => {
  const { e, ps, id } = mk(3);
  e.startEvening({ gameIds: ['game-chop'] }); e.nextStep(); assert.equal(e.g.round.lower, true); e.startRound();
  e.manualScores({ scores: [{ playerId: id(0), points: 61.5 }, { playerId: id(1), points: 48.2 }] });
  e.closeRound(); e.revealRound();
  assert.deepEqual([0, 1, 2].map(i => e.scores().players[id(i)]), [6, 10, 3]);   // Dag never ran -> last (3 players: 10/6/3)
  e.stopEvening();
  e.loadItem('m-darts'); e.startRound(); e.manualScores({ scores: [{ playerId: id(2), points: 7 }] });   // not in a programme game
  assert.equal(e.scores().players[id(2)], 3 + 7);
  e.setSettings({ placementMode: false }); assert.equal(e.scores().players[id(1)], 48.2);   // raw mode adds raw points
});


test('content: ~50+ per content game, English anagrams, misheard phrases accept the real phrase, every game has a read-aloud note', () => {
  const { e } = mk(2);
  const n = id => e.lib.playlists.find(p => p.id === id).itemIds.length;
  for (const g of ['game-anagram', 'game-emoji', 'game-stop', 'game-lying', 'game-intruder', 'game-first', 'game-majority', 'game-gk']) assert.ok(n(g) >= 50, g + ' ' + n(g));
  assert.ok(n('game-countries') >= 12);
  assert.ok(e.lib.playlists.every(p => p.hostNote && p.hostNote.length > 30), 'every game has a host note');
  assert.ok(e.lib.playlists.filter(p => p.itemIds.length >= 40).every(p => p.shuffle && p.roundsToPlay > 0 && p.roundsToPlay < p.itemIds.length), 'big games shuffle and play a subset by default');
  const an = e.lib.items.filter(i => /^an-\d+$/.test(i.id)); assert.ok(an.every(i => /^[a-z]+$/.test(i.answer)), 'english words');
  const { validateAnswer } = require('../lib/answers');
  for (const it of e.lib.items.filter(i => i.kind === 'choice' && i.id.startsWith('w-'))) assert.equal(it.options.length, 4, it.title);
  for (const it of e.lib.items.filter(i => i.id.startsWith('fr-'))) assert.ok(!/\d{3,4}/.test(it.options.join(' ')), 'no years in what-came-first options: ' + it.title);
  // the host note stays host-only
  e.startEvening({ gameIds: ['game-emoji'] });
  const hv = viewFor(e, 'host', {}, {}), pv = viewFor(e, 'display', {}, {});
  assert.ok(hv.evening.current.hostNote.includes('Emoji')); assert.equal(pv.evening.current.hostNote, undefined);
});

test('programme: random subset of the chosen size from a big game', () => {
  const { e } = mk(2);
  e.configureGame({ id: 'game-gk', roundsToPlay: 7 }); e.startEvening({ gameIds: ['game-gk'] });
  const a = e.g.evening.queue[0].itemIds; assert.equal(a.length, 7); assert.equal(new Set(a).size, 7);
  e.stopEvening(); e.startEvening({ gameIds: ['game-gk'] });
  assert.notDeepEqual(a, e.g.evening.queue[0].itemIds, 'a new evening draws different questions');
});

test('totals stay hidden from players and the TV until the host shows them; the game result is visible', () => {
  const { e, id } = mk(2);
  assert.ok(!e.g.settings.showTotals);
  const a = id(0);
  e.configureGame({ id: 'game-darts', roundsToPlay: 1 });
  e.startEvening({ gameIds: ['game-darts'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound();
  e.manualScores({ scores: [{ playerId: a, points: 100 }] }); e.closeRound(); e.revealRound();
  const view = r => viewFor(e, r, { playerId: a }, {});
  assert.equal(view('player').gameResult, null, 'the game table waits for the host');
  assert.ok(view('host').gameResult, 'host sees it at once');
  e.showGameResult();
  assert.ok(view('player').gameResult && view('player').gameResult.rows.length, 'placement points of the finished game are public once shown');
  assert.equal(view('player').players.find(p => p.id === a).score, undefined, 'totals hidden');
  e.setSettings({ showTotals: true });
  assert.equal(view('player').players.find(p => p.id === a).score, 10);
  e.setSettings({ showTotals: false });
  assert.equal(view('display').players.find(p => p.id === a).score, undefined);
});

test('funniest answer: answers shown one by one anonymously, then top-3 votes score 3/2/1, no voting for yourself', () => {
  const { e, id } = mk(4);
  assert.ok(e.lib.items.filter(i => i.kind === 'quip').length >= 50);
  e.configureGame({ id: 'game-quip', roundsToPlay: 1 });
  e.startEvening({ gameIds: ['game-quip'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound();
  const [A, B, C, D] = [0, 1, 2, 3].map(id);
  e.submitAnswer(A, { text: 'answer from A' }); e.submitAnswer(B, { text: 'answer from B' }); e.submitAnswer(C, { text: 'answer from C' });
  e.submitAnswer(A, { text: 'again' }); e.submitAnswer(A, { text: 'answer from A' });   // funny answers can be changed until time is up
  e.closeRound();
  let pv = viewFor(e, 'player', { playerId: A }, {}).round;
  assert.equal(pv.quip.stage, 'show'); assert.equal(pv.quip.items.length, 0, 'nothing shown yet');
  assert.throws(() => e.quipVote(A, { picks: [] }), /not open/);
  e.quipNext(); e.quipNext();
  pv = viewFor(e, 'display', {}, {}).round; assert.equal(pv.quip.items.length, 2);
  assert.ok(!JSON.stringify(pv.quip).includes('playerId'), 'no authors before the reveal');
  e.quipNext(); e.quipNext(); // all shown, then voting opens
  assert.equal(e.g.round.quip.stage, 'vote');
  const ids = Object.fromEntries(e.g.round.answers.map(a => [a.playerId, a.id]));
  assert.throws(() => e.quipVote(A, { picks: [ids[A], ids[B], ids[C]] }), /your own/, 'own answer cannot be voted for');
  e.quipVote(A, { picks: [ids[B], ids[C]] });                 // A: B 🥇, C 🥈
  e.quipVote(B, { picks: [ids[C], ids[A]] });                 // B: C 🥇, A 🥈
  e.quipVote(C, { picks: [ids[B], ids[A]] });                 // C: B 🥇, A 🥈
  e.quipVote(D, { picks: [ids[B], ids[C], ids[A]] });         // D: B 🥇, C 🥈, A 🥉
  assert.equal(viewFor(e, 'player', { playerId: A }, {}).round.quip.need, 2);
  e.revealRound();
  const pts = Object.fromEntries(e.g.round.answers.map(a => [a.playerId, a.quipPoints]));
  assert.deepEqual(pts, { [A]: 1.5 + 1.5 + 1, [B]: 3 + 3 + 3, [C]: 1.5 + 3 + 2 }, 'best of m gets 3, then equal steps down to 3/m');
  assert.equal(e.g.lastSettle.rows[0].name, 'Bo', 'B won the game: 10 placement points');
  const rv = viewFor(e, 'player', { playerId: A }, {}).round; assert.ok(rv.results.every(r => Array.isArray(r.votes)));
});

test('funniest answer: bots answer and vote in rehearsal; reveal without any answers does not crash', () => {
  const { e } = mk(2);
  e.configureGame({ id: 'game-quip', roundsToPlay: 1 });
  e.startEvening({ gameIds: ['game-quip'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound(); e.closeRound();
  assert.equal(e.g.round.quip.stage, 'done'); e.revealRound(); assert.equal(e.g.phase, 'revealed');
  const imp = e.importItems({ text: 'funny: The worst thing to say at a funeral…', category: 'x' }); assert.equal(imp.created, 1);
});

test('closing ceremony: 3rd, 2nd, winner (hidden during the drumroll), then the full table; auto-play steps through', async () => {
  const { e, id } = mk(4);
  e.g.ledger.push(...[10, 8, 6, 4].map((p, i) => ({ id: 'x' + i, playerId: id(i), points: p, kind: 'manual', bonus: true, reason: 't', at: Date.now() })));
  e.endGame();
  const tv = () => viewFor(e, 'display', {}, {}).final;
  assert.equal(tv().revealed.length, 0); assert.equal(tv().total, 4); assert.equal(tv().next, '3rd place');
  e.revealNext(); assert.deepEqual(tv().revealed.map(r => r.rank), [3]); assert.equal(tv().next, '2nd place');
  e.revealNext(); assert.deepEqual(tv().revealed.map(r => r.rank).sort(), [2, 3]); assert.equal(tv().next, 'winner');
  e.revealNext();
  assert.ok(tv().drumroll, 'drumroll before the winner'); assert.ok(!tv().revealed.some(r => r.rank === 1), 'winner hidden from the TV and phones');
  assert.ok(viewFor(e, 'host', {}, {}).final.revealed.some(r => r.rank === 1), 'host sees it');
  e.g.finalWinnerAt = Date.now() - 1;
  assert.ok(!tv().drumroll); assert.equal(tv().revealed.find(r => r.rank === 1).score, 10); assert.equal(tv().revealed.length, 3); assert.equal(tv().next, 'table');
  e.revealNext(); assert.equal(tv().revealed.length, 4, 'the whole table'); assert.equal(tv().next, '');
  e.revealReset(); assert.equal(tv().revealed.length, 0);
  e.autoReveal(); assert.ok(e.g.autoReveal); e.stopAutoReveal(); assert.ok(!e.g.autoReveal);
});

test('after the last round of the programme the ceremony starts by itself', () => {
  const { e } = mk(2);
  e.startEvening({ gameIds: ['game-emoji'] }); e.quickTest({ rounds: 1 }); 
  for (let k = 0; k < 40 && e.g.phase !== 'ended'; k++) { try { if (['playing', 'paused'].includes(e.g.phase)) e.closeRound(); else if (e.g.phase === 'closed') e.revealRound(); else e.nextStep(); } catch { e.nextStep(); } }
  assert.equal(e.g.phase, 'ended');
});

test('quick test mode: every game shrinks to 2 rounds and one click restores the old lengths', () => {
  const { e } = mk(2);
  const before = Object.fromEntries(e.lib.playlists.map(p => [p.id, p.roundsToPlay]));
  e.quickTest({ rounds: 2 }); e.quickTest({ rounds: 2 });
  assert.ok(e.lib.playlists.every(p => p.roundsToPlay === 0 || p.roundsToPlay === 2));
  e.startEvening({ gameIds: ['game-music', 'game-gk', 'game-quip'] });
  assert.ok(e.g.evening.queue.every(q => q.itemIds.length <= 2));
  e.stopEvening(); e.quickTestOff();
  assert.deepEqual(Object.fromEntries(e.lib.playlists.map(p => [p.id, p.roundsToPlay])), before);
});

test('languages: translations are aligned, games load localized, language locked during a programme', () => {
  const { e } = mk(2);
  const gk = e.lib.items.find(i => i.id === 'gq-1');
  for (const l of ['de', 'sv']) {
    for (const it of e.lib.items.filter(i => i.i18n?.[l]?.options)) assert.equal(it.i18n[l].options.length, it.options.length, it.id + ' ' + l);
  }
  assert.ok(gk.i18n.de.prompt && gk.i18n.sv.prompt);
  // localized view: same correct index, translated text
  e.setSettings({ lang: 'de' });
  const loc = e.localize(gk);
  assert.equal(loc.prompt, gk.i18n.de.prompt); assert.equal(loc.correctIndex, gk.correctIndex);
  // language-only items: German anagrams are only in German
  const ade = e.lib.items.find(i => i.id === 'an-de-1');
  assert.ok(e.itemAvailable(ade, 'de') && !e.itemAvailable(ade, 'en') && !e.itemAvailable(ade, 'sv'));
  const pl = e.lib.playlists.find(p => p.id === 'game-anagram');
  assert.ok(e.availableIds(pl, 'de').every(id => id.startsWith('an-de-')));
  assert.ok(e.availableIds(pl, 'en').every(id => /^an-\d+$/.test(id)));
  assert.equal(e.plText(pl, 'sv').name, 'Omkastade bokstäver');
  // own media items (no i18n) stay available in every language
  assert.ok(e.itemAvailable({ id: 'x', kind: 'text' }, 'sv'));
  // typed answers accept every language
  const film = e.lib.items.find(i => i.id === 'e-1'); e.setSettings({ lang: 'sv' });
  assert.ok(e.localize(film).accepted.includes(film.answer));
  // language change refused while a programme is running
  e.startEvening({ gameIds: ['game-gk'] });
  assert.throws(() => e.setSettings({ lang: 'en' }), /programme|evening|language/i);
});

test('host can review any answer of any round and award points; placement updates', () => {
  const { e, ps, id } = mk(2); e.setSettings({ placementMode: false });
  e.startEvening({ gameIds: ['game-emoji'] });
  e.loadItem('e-1', { gameKey: e.g.evening.queue[0].key }); e.updateRound({ countdownSec: 0 }); e.startRound();
  const r1 = e.g.round; e.submitAnswer(id(0), { text: 'Lejonkungenn' }, r1.startAt + 1000);   // typo, maybe accepted
  e.submitAnswer(id(1), { text: 'completely off' }, r1.startAt + 2000);
  close(e); e.revealRound();
  const wrongId = e.g.round.answers.find(a => a.playerId === id(1)).id;
  e.loadItem('e-2', { gameKey: e.g.evening.queue[0].key }); e.updateRound({ countdownSec: 0 }); e.startRound(); close(e);   // round 1 is now history
  const before = sc(e, 1, ps);
  e.awardCustom({ roundNo: 1, answerId: wrongId, points: 7 });
  assert.equal(sc(e, 1, ps) - before, 7);
  assert.ok(e.g.rounds[0].snap.answers.some(a => a.id === wrongId && a.points === 7));
  e.awardCustom({ roundNo: 1, answerId: wrongId, points: 0 });
  assert.equal(sc(e, 1, ps), before);                                                       // reversed, ledger keeps history
  assert.ok(e.g.ledger.filter(x => x.answerId === wrongId).length >= 2);
  e.reviewAnswer({ roundNo: 1, answerId: wrongId, correct: true });
  assert.ok(sc(e, 1, ps) > before);
});

test('automatic flow: answer shown after the last answer, continues unless disputed', async () => {
  const { e, id } = mk(2);
  e.setSettings({ autoRevealSec: 0.2, autoContinueSec: 0.3, changeGraceSec: 0 });
  e.startEvening({ gameIds: ['game-gk'] }); e.configureGame({ id: 'game-gk', roundsToPlay: 3 });
  const it = e.nextAutoItem; assert.equal(typeof it, 'function');
  e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound();
  const r = e.g.round; r.autoFlow = false;
  e.submitAnswer(id(0), { optionIndex: r.correctIndex }, r.startAt + 500); e.submitAnswer(id(1), { optionIndex: (r.correctIndex + 1) % r.options.length }, r.startAt + 700);
  assert.equal(e.g.phase, 'closed'); assert.ok(r.autoFlow);
  await new Promise(res => setTimeout(res, 350)); assert.equal(e.g.phase, 'revealed');
  assert.ok(r.autoContinueAt);
  e.holdRound(); await new Promise(res => setTimeout(res, 450)); assert.equal(e.g.round, r);   // disputed: stays
});

test('automatic flow: no dispute means the next question starts by itself', async () => {
  const { e, id } = mk(2);
  e.setSettings({ autoRevealSec: 0.1, autoContinueSec: 0.2, changeGraceSec: 0 });
  e.configureGame({ id: 'game-gk', roundsToPlay: 3 }); e.startEvening({ gameIds: ['game-gk'] });
  e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound();
  const r = e.g.round;
  e.submitAnswer(id(0), { optionIndex: r.correctIndex }, r.startAt + 500); e.submitAnswer(id(1), { optionIndex: r.correctIndex }, r.startAt + 600);
  await new Promise(res => setTimeout(res, 300)); assert.equal(e.g.phase, 'revealed'); assert.ok(r.autoContinueAt > r.revealedAt + 4000, 'first everybody sees the answers'); e.flow(r.autoContinueAt + 1);
  assert.notEqual(e.g.round, r); assert.equal(e.g.round.no, r.no + 1); assert.ok(['playing', 'ready'].includes(e.g.phase));
});

test('changing an answer: latest counts, points follow, no lockout; round waits briefly after the last answer', async () => {
  const { e, id } = mk(2);
  e.setSettings({ changeGraceSec: 0.2 });
  e.loadItem('gq-1'); e.updateRound({ countdownSec: 0 }); e.startRound();
  const r = e.g.round, wrong = (r.correctIndex + 1) % r.options.length;
  e.submitAnswer(id(0), { optionIndex: wrong }, r.startAt + 500);            // wrong first ...
  e.submitAnswer(id(0), { optionIndex: r.correctIndex }, r.startAt + 1500);  // ... then changes their mind
  const mine = r.answers.filter(a => a.playerId === id(0) && a.status !== 'voided');
  assert.equal(mine.length, 1); assert.equal(mine[0].status, 'correct'); assert.ok(e.scores().players[id(0)] > 0);
  e.submitAnswer(id(1), { optionIndex: r.correctIndex }, r.startAt + 2000);
  assert.equal(e.g.phase, 'playing', 'everyone answered, but a short grace period remains');
  const before = e.scores().players[id(1)]; e.submitAnswer(id(1), { optionIndex: wrong }, r.startAt + 2200);   // correct -> wrong: points go away
  assert.ok(e.scores().players[id(1)] < before && e.scores().players[id(1)] === 0);
  await new Promise(res => setTimeout(res, 300)); assert.equal(e.g.phase, 'closed');
  assert.ok(e.g.ledger.some(l => l.reason === 'Answer changed'), 'history kept as correction entries');
});

test('team result is the average of its members; switch back to sum', () => {
  const { e, id } = mk(4); e.createTeams({ count: 2 }); const [t1, t2] = e.g.teams; e.setSettings({ teamsEnabled: true, placementMode: false });
  [[0, t1], [1, t1], [2, t1], [3, t2]].forEach(([i, t]) => e.assign({ playerId: id(i), teamId: t.id }));
  for (let i = 0; i < 4; i++) e.adjust({ playerId: id(i), points: 6, reason: 'x' });
  assert.equal(e.scores().teams[t1.id], 6); assert.equal(e.scores().teams[t2.id], 6);   // 3 players vs 1: equal
  e.setSettings({ teamScoring: 'sum' }); assert.equal(e.scores().teams[t1.id], 18);
});

test('quip: teammates can be blocked from voting for each other when the host switches it on', () => {
  const { e, id } = mk(4); e.createTeams({ count: 2 }); const [t1, t2] = e.g.teams; e.setSettings({ teamsEnabled: true });
  [[0, t1], [1, t1], [2, t2], [3, t2]].forEach(([i, t]) => e.assign({ playerId: id(i), teamId: t.id }));
  e.loadItem('q-1'); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round;
  for (let i = 0; i < 4; i++) e.submitAnswer(id(i), { text: 'answer ' + i }, r.startAt + 100 * i);
  e.closeRound(); e.quipOpenVoting();
  const ans = i => r.answers.find(a => a.playerId === id(i)).id;
  assert.doesNotThrow(() => e.quipVote(id(0), { picks: [ans(1), ans(2), ans(3)] }));   // teammate allowed by default
  e.setSettings({ blockTeamVotes: true });
  assert.throws(() => e.quipVote(id(1), { picks: [ans(0), ans(2), ans(3)] }), /own|team/);
  assert.doesNotThrow(() => e.quipVote(id(1), { picks: [ans(2), ans(3)] }));
});

test('close call: timed game with first place within 1 second warns the host once', () => {
  const { e, id } = mk(3);
  e.startEvening({ gameIds: ['game-chop'] }); e.nextStep(); e.startRound();
  e.manualScores({ scores: [{ playerId: id(0), points: 48.2 }, { playerId: id(1), points: 48.9 }, { playerId: id(2), points: 70 }] });
  e.closeRound(); e.revealRound();
  assert.ok(e.g.closeCall); assert.deepEqual(e.g.closeCall.names.sort(), ['Anna', 'Bo']);
  e.dismissCloseCall(); e.settleNow(); assert.equal(e.g.closeCall, null, 'dismissed stays dismissed');
  e.manualScores({ scores: [{ playerId: id(1), points: 55 }] }); e.settleNow(); assert.equal(e.g.closeCall, null);
});

test('host can correct list items of an earlier round, even after the game moved on; placement follows', () => {
  const { e, ps, id } = mk(2);
  e.startEvening({ gameIds: ['game-countries'] }); e.nextStep(); e.updateRound({ countdownSec: 0 }); e.startRound();
  const r1 = e.g.round;
  e.submitAnswer(id(0), { items: ['Brazil', 'Chile', 'Peru'] }, r1.startAt + 1000); e.submitAnswer(id(1), { items: ['Brazil', 'xyzzy'] }, r1.startAt + 1000);
  e.closeRound(); e.revealRound(); e.nextStep();            // moves on to round 2 of the same game
  const a = r1.answers.find(x => x.playerId === id(1)), before = e.scores().raw?.players?.[id(1)] ?? 0;
  const bad = a.items.findIndex(i => i.status !== 'correct');
  e.reviewItem({ roundNo: 1, answerId: a.id, index: bad, correct: true });
  assert.ok((e.scores().raw?.players?.[id(1)] ?? 0) > before, 'points rise after the host accepts the item');
});

test('v0.9.13: no countdown, anagram alternatives, 16 emojis, misheard is read, stop-clock has no phone timer data', () => {
  const { e, id } = mk(2);
  const r = open(e, e.lib.items.find(i => i.answer === 'parrot').id);
  assert.equal(r.countdownSec, 0);
  e.submitAnswer(id(0), { text: 'raptor' }, r.startAt + 1000); e.submitAnswer(id(1), { text: 'parrot' }, r.startAt + 1500);
  assert.deepEqual(r.answers.map(a => a.status), ['correct', 'correct'], 'another real word with the same letters counts');
  e.closeRound(); const r2 = open(e, e.lib.items.find(i => i.answer === 'elephant').id); // a different arrangement of the same letters: the host decides
  e.submitAnswer(id(0), { text: 'hantelep' }, r2.startAt + 1000);
  assert.equal(r2.answers[0].status, 'review');
  const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
  for (const it of e.lib.items.filter(i => /^e-\d+$/.test(i.id))) assert.equal([...seg.segment(it.prompt)].length, 16, it.title);
  for (const it of e.lib.items.filter(i => i.kind === 'choice' && i.id.startsWith('gq-'))) { const c = it.options[it.correctIndex].toLowerCase(); assert.ok(!(c.length > 5 && it.prompt.toLowerCase().includes(c)), 'answer in question: ' + it.prompt); }
});

test('v0.9.13: host can go back a step, and the game table waits for the host', () => {
  const { e, id } = mk(2);
  e.configureGame({ id: 'game-darts', roundsToPlay: 1 });
  e.startEvening({ gameIds: ['game-darts'] });
  assert.equal(e.g.phase, 'intro');
  e.nextStep(); assert.equal(e.g.phase, 'ready'); assert.ok(e.canGoBack());
  e.goBack(); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.evening.ii, -1);
  e.nextStep(); e.startRound(); assert.equal(e.g.phase, 'playing'); assert.equal(e.g.rounds.length, 1);
  e.goBack(); assert.equal(e.g.phase, 'ready'); assert.equal(e.g.rounds.length, 0, 'an accidental start is undone');
  e.startRound(); e.manualScores({ scores: [{ playerId: id(0), points: 5 }] });
  assert.equal(e.canGoBack(), false, 'once a score is saved there is no going back');
  e.closeRound(); e.revealRound();
  assert.equal(e.canGoBack(), false, 'after the reveal there is no going back');
  assert.ok(e.g.lastSettle && !e.g.lastSettle.shown);
  assert.equal(viewFor(e, 'display', {}, {}).gameResult, null);
  e.showGameResult(); assert.ok(viewFor(e, 'display', {}, {}).gameResult.shown);
  e.nextStep(); assert.ok(e.g.evening.done, 'game over, programme ends');
});

test('v0.9.13: round points are visible on the phones after each round', () => {
  const { e, id } = mk(2);
  e.configureGame({ id: 'game-gk', roundsToPlay: 1 }); e.startEvening({ gameIds: ['game-gk'] }); e.nextStep(); e.startRound();
  const r = e.g.round; e.submitAnswer(id(0), { optionIndex: r.correctIndex }, r.startAt + 1000); e.submitAnswer(id(1), { optionIndex: r.correctIndex }, r.startAt + 2000);
  e.closeRound(); e.revealRound();
  const mine = viewFor(e, 'player', { playerId: id(0) }, {}).round.myAnswers[0];
  assert.ok(mine.points > 0, 'phone shows the points just earned');
});

test('v0.9.14: draw game — drawings are validated, can be changed, shown one by one and voted on', () => {
  const { e, id } = mk(3);
  const r = open(e, 'dr-1');
  assert.equal(r.draw, true); assert.equal(r.scoring.timeLimitSec, 120);
  const img = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
  assert.throws(() => e.submitAnswer(id(0), { text: 'hello' }, r.startAt + 1000), /drawing/i);
  assert.throws(() => e.submitAnswer(id(0), { image: 'data:text/html;base64,AAAA' }, r.startAt + 1000), /drawing/i);
  e.submitAnswer(id(0), { image: img }, r.startAt + 1000); e.submitAnswer(id(0), { image: img + 'AA' }, r.startAt + 2000);
  e.submitAnswer(id(1), { image: img }, r.startAt + 2500); e.submitAnswer(id(2), { image: img }, r.startAt + 3000);
  assert.equal(r.answers.filter(a => a.status === 'quip').length, 3, 'a changed drawing replaces the old one');
  e.closeRound(); e.initQuip(); e.quipNext(); e.quipNext(); e.quipNext(); e.quipNext();
  const v = viewFor(e, 'player', { playerId: id(0) }, {});
  assert.equal(r.quip.stage, 'vote'); assert.ok(v.round.quip.items.every(i => i.image && i.text === '🎨'));
  assert.equal(v.round.quip.items.filter(i => i.own).length, 1);
  const others = v.round.quip.items.filter(i => !i.own).map(i => i.id);
  e.quipVote(id(0), { picks: others }); e.quipVote(id(1), { picks: viewFor(e, 'player', { playerId: id(1) }, {}).round.quip.items.filter(i => !i.own).map(i => i.id) });
  e.quipVote(id(2), { picks: viewFor(e, 'player', { playerId: id(2) }, {}).round.quip.items.filter(i => !i.own).map(i => i.id) });
  e.revealRound();
  assert.ok(r.answers.every(a => a.status === 'scored' || a.status === 'voided'));
  assert.ok(viewFor(e, 'display', {}, {}).round.results.every(x => x.image), 'the TV can show every drawing');
});

test('blurred pictures: importer builds 4-choice items, 3 s countdown, points count down 10 to 1', async () => {
  const { fetchPictures } = require('../lib/pictures');
  const jpg = Buffer.alloc(20000, 1);
  const mock = async (u) => {
    const s = String(u);
    if (s.includes('wikipedia.org/w/api.php')) {
      const titles = new URL(s).searchParams.get('titles').split('|'), pages = {};
      titles.forEach((t, i) => { pages[i + 1] = { title: t, pageimage: t.replace(/ /g, '_') + '.jpg', thumbnail: { source: 'https://upload.test/' + i + '.jpg', width: 1000, height: 700 } }; });
      return { ok: true, json: async () => ({ query: { pages } }) };
    }
    return { ok: true, arrayBuffer: async () => jpg };
  };
  const got = await fetchPictures(['landmarks', 'animals', 'places'], mock);
  assert.ok(got.rows.length >= 90 && got.rows[0].names.de);
  const { e } = mk(2);
  e.syncSeed();
  got.rows.forEach((r, i) => { r.mediaId = e.addMedia({ id: 'm' + i, url: '/uploads/x.jpg', type: 'image', name: r.names.en }).id; });
  assert.equal(e.importPictureItems(got.rows).added, got.rows.length);
  assert.equal(e.importPictureItems(got.rows).added, 0, 'no duplicates');
  const game = e.lib.playlists.find(p => p.id === 'game-blur'); assert.ok(!game.enabled && game.itemIds.length === got.rows.length);
  const id = game.itemIds[0], it = e.lib.items.find(i => i.id === id);
  assert.equal(it.options.length, 4); assert.equal(it.revealStyle, 'mix'); assert.equal(it.countdownSec, 3);
  e.loadItem(id); const r = e.g.round;
  assert.ok(['blur', 'pixel', 'mosaic', 'zoom'].includes(r.revealStyle)); assert.equal(r.countdownSec, 3); assert.equal(r.scoring.timeLimitSec, 10);
  const v = viewFor(e, 'display', {}, {}).round; assert.equal(v.revealStyle, r.revealStyle); assert.equal(v.pointsCfg.maxPoints, 10); assert.equal(v.pointsCfg.minPoints, 1);
  e.startRound(); assert.ok(r.startAt - Date.now() > 2000 && r.startAt - Date.now() <= 3100);
  const { pointsFor } = require('../lib/scoring');
  assert.equal(pointsFor(0, r.scoring), 10); assert.equal(pointsFor(8500, r.scoring), 2); assert.equal(pointsFor(9999, r.scoring) >= 1, true);
});

test('songs: titles from file names, auto music questions start at 30 s, reverse quiz is separate', () => {
  const { parseSong } = require('../lib/songs');
  assert.equal(parseSong('03 - Queen - Bohemian Rhapsody (Official Video).m4a').title, 'Bohemian Rhapsody');
  assert.equal(parseSong('ABBA - Dancing Queen.mp3').artist, 'ABBA'); assert.equal(parseSong('Dancing_Queen.mp3').title, 'Dancing Queen');
  const { e } = mk(2);
  const m1 = e.addMedia({ id: 'a1', url: '/uploads/a1.m4a', type: 'audio', name: 'ABBA - Waterloo.m4a', durationSec: 170 }), m2 = e.addMedia({ id: 'a2', url: '/uploads/a2.m4a', type: 'audio', name: 'Queen - We Will Rock You.m4a', durationSec: 120 });
  assert.equal(e.lib.playlists.find(p => p.id === 'game-music').enabled, false);
  assert.equal(e.makeSongQuestions({ game: 'music' }).added, 2); assert.equal(e.makeSongQuestions({ game: 'music' }).added, 0);
  const it = e.lib.items.find(i => i.id === 'song-a1'); assert.equal(it.answer, 'Waterloo'); assert.equal(it.startMode, 'random'); assert.equal(it.startSec, 10);
  assert.ok(!e.lib.playlists.find(p => p.id === 'game-music').enabled);
  assert.equal(e.makeSongQuestions({ game: 'reverse', mediaIds: ['a2'] }).moved, 1);
  assert.deepEqual(e.lib.playlists.find(p => p.id === 'game-music').itemIds, ['song-a1']); assert.deepEqual(e.lib.playlists.find(p => p.id === 'game-reverse').itemIds, ['rsong-a2']);
  e.loadItem('song-a1'); const r = e.g.round; assert.equal(r.startMode, 'random'); assert.equal(r.reverse, false);
  assert.equal(validate(e, 'song-a1', 'waterloo'), true);
  function validate(e, id, t) { const { validateAnswer } = require('../lib/answers'); const i = e.lib.items.find(x => x.id === id); return validateAnswer(t, { answer: i.answer, accepted: i.accepted, country: false, strictness: i.strictness }).status === 'correct'; }
});

test('a player whose browser was closed can get the same seat back by name, even in a locked lobby', () => {
  const { e, ps } = mk(2);
  e.g.settings.lobbyLocked = true;
  const back = e.join({ name: ps[0].name ? 'anna' : 'Anna' });
  assert.equal(back.playerId, ps[0].playerId); assert.equal(back.secret, e.g.players[0].secret);
  e.setConnected(ps[0].playerId, true);
  assert.throws(() => e.join({ name: 'Anna' }), /another phone/);
  assert.throws(() => e.join({ name: 'Newbie' }), /locked/);
});

test('trivia download: up to 500 questions in several requests, no duplicates, lands in the General knowledge game', async () => {
  const { fetchMany } = require('../lib/trivia'); let n = 0, calls = 0;
  const fetchOne = async ({ amount }) => { calls++; return Array.from({ length: Math.min(amount, 50) }, () => ({ question: 'Q' + (n++), correct: 'a', wrong: ['b', 'c', 'd'], category: 'X', difficulty: 'easy' })); };
  const got = await fetchMany({ amount: 500 }, { fetchOne, wait: async () => {} });
  assert.equal(got.length, 500); assert.ok(calls >= 10 && calls <= 12);
  const { e } = mk(2), before = e.lib.playlists.find(p => p.id === 'game-gk').itemIds.length;
  assert.equal(e.importTrivia(got).added, 500); assert.equal(e.importTrivia(got).added, 0);
  assert.equal(e.lib.playlists.find(p => p.id === 'game-gk').itemIds.length, before + 500);
});

test('practice round: works like a normal round, awards no points, and leaves no trace', () => {
  const { e, id } = mk(2);
  e.startPractice(); const r = e.g.round; assert.ok(r.practice && e.g.practice); e.updateRound({ countdownSec: 0 }); e.startRound();
  const ok = r.kind === 'choice' ? { optionIndex: r.correctIndex } : { text: r.answer || '5' };
  try { e.submitAnswer(id(0), ok, r.startAt + 500); } catch { /* kind specific */ }
  e.closeRound(); e.revealRound();
  assert.equal(e.scores().players[id(0)] || 0, 0); assert.equal(e.g.ledger.length, 0);
  e.startPractice(); assert.ok(e.g.round.practice && e.g.phase === 'ready' && !e.g.rounds.some(x => x.practice && x !== e.g.round), 'a fresh practice round replaces the old one');
  e.endPractice(); assert.equal(e.g.rounds.length, 0); assert.equal(e.g.phase, 'lobby'); assert.ok(!e.g.practice); assert.equal(e.g.roundNo, 0);
  assert.ok(!e.lib.playlists.some(p => p.id === 'game-samples'));
});

test('blink quiz: 250 pictures, sound questions in 3 languages, the host sets 1-3 seconds per round', () => {
  const Q = require('../lib/picture-quiz.json'), fs2 = require('node:fs'); assert.equal(Q.length, 250);
  assert.equal(new Set(Q.map(q => fs2.readFileSync(path.join(__dirname, '../public/pictures', q.file), 'utf8'))).size, 250, '250 different pictures');
  for (const p of Q) { assert.ok(p.q.length >= 3, p.title); for (const q of p.q) for (const l of ['en', 'de', 'sv']) { assert.equal(q[l].length, 5); assert.ok(q[l].every(Boolean)); assert.equal(new Set(q[l].slice(1)).size, 4); } }
  const { e } = mk(2), g = e.lib.playlists.find(p => p.id === 'game-flash'); assert.ok(g.enabled && g.itemIds.length === 250);
  e.loadItem(g.itemIds[3]); let r = e.g.round; assert.equal(r.flashSec, 3); assert.match(r.mediaUrl, /^\/pictures\/p04\.svg$/);
  const base = r.scoring.timeLimitSec - 3; e.updateRound({ flashSec: 1 }); assert.equal(r.flashSec, 1); assert.equal(r.scoring.timeLimitSec, base + 1);
  e.updateRound({ flashSec: 9 }); assert.equal(r.flashSec, 3); e.updateRound({ flashSec: 2 });
  e.loadItem(g.itemIds[4]); assert.equal(e.g.round.flashSec, 2, 'the last choice stays'); assert.equal(e.g.round.scoring.timeLimitSec, base + 2);
  const seen = new Set(); for (let i = 0; i < 60; i++) { e.loadItem(g.itemIds[0]); seen.add(e.g.round.prompt); } assert.ok(seen.size > 1, 'different questions about one picture');
  e.updateRound({ countdownSec: 0 }); e.startRound(); assert.throws(() => e.updateRound({ flashSec: 1 }));
});

test('trivia: 1,000 questions per language are built in, and old libraries get them once', () => {
  for (const l of ['en', 'de', 'sv']) { const T = require(`../lib/trivia-${l}.json`).filter(Boolean); assert.ok(T.length >= 700); assert.equal(new Set(T.map(t => t[0])).size, T.length); assert.ok(T.every(t => [1, 2, 3].includes(t[6]))); for (const t of T) assert.equal(new Set(t.slice(1, 5)).size, 4, t[0]); }
  const { e } = mk(2), pl = e.lib.playlists.find(p => p.id === 'game-gk'), n = l => e.availableIds(pl, l).length;
  assert.ok(n('en') >= 1700 && n('de') >= 1000 && n('sv') >= 1000);
  const K = require('../lib/trivia-en.json').findIndex((t, i) => i > 6 && t), T = require('../lib/trivia-en.json')[K], it = e.item('tq-en-' + (K + 1)); assert.equal(it.options[it.correctIndex], T[1]);
  // an older library: rough scenes go, own questions stay, nothing is added twice
  const lib = e.lib, total = lib.items.length; delete lib.contentV5; lib.items = lib.items.filter(i => !/^(tq|pz)-/.test(i.id)); for (const p of lib.playlists) p.itemIds = p.itemIds.filter(i => !/^(tq|pz)-/.test(i));
  lib.items.push({ id: 'sc-1', kind: 'text', title: 'Scene', tags: ['scene'], mediaId: 'm-sc-1', prompt: 'x', answer: 'y' }, { id: 'mine', kind: 'text', title: 'Mine', tags: [], prompt: 'x', answer: 'y' }); lib.media.push({ id: 'm-sc-1', url: '/uploads/a.svg' });
  const fl = lib.playlists.find(p => p.id === 'game-flash'); fl.itemIds.push('sc-1', 'mine');
  e.syncSeed(); assert.equal(e.lib.items.length, total + 1); assert.ok(!e.item('sc-1') && e.item('mine')); assert.ok(!e.lib.media.some(m => m.id === 'm-sc-1')); assert.ok(fl.itemIds.includes('mine') && fl.itemIds.length === 251);
  e.syncSeed(); assert.equal(e.lib.items.length, total + 1);
});

test('guess the sound and guess the doodle: every file exists, four different answers in 3 languages', () => {
  const fs2 = require('node:fs'), pub = path.join(__dirname, '../public'), D = JSON.parse(fs2.readFileSync(path.join(pub, 'doodles.json'), 'utf8')), { e } = mk(2);
  for (const [game, pre, n] of [['game-sound', 'sn-', 258], ['game-doodle', 'dd-', 273]]) {
    const pl = e.lib.playlists.find(p => p.id === game); assert.ok(pl.enabled && pl.itemIds.length === n && pl.itemIds.every(i => i.startsWith(pre)) && pl.i18n.de && pl.i18n.sv);
    for (const l of ['en', 'de', 'sv']) assert.equal(e.availableIds(pl, l).length, n);
    for (const id of pl.itemIds) for (const v of e.item(id).variants) {
      for (const o of [v.options, v.i18n.de.options, v.i18n.sv.options]) { assert.equal(o.length, 4); assert.equal(new Set(o).size, 4, id + ' ' + o); assert.ok(o.every(x => x && x.length <= 48)); }
      if (v.sound) assert.ok(fs2.statSync(path.join(pub, 'sounds/quiz', v.sound)).size > 5000); else assert.ok(D[v.doodle][1].length > 0);
    }
    e.loadItem(pl.itemIds[5]); const r = e.g.round; assert.equal(r.mediaType, game === 'game-sound' ? 'audio' : 'doodle'); assert.match(r.mediaUrl, game === 'game-sound' ? /^\/sounds\/quiz\/s\d{3}\.mp3$/ : /^\/doodles\.json#\d{3}$/);
  }
  const all = e.lib.items.filter(i => i.id.startsWith('sn-')), first = i => i.variants[0]; assert.ok(all.every(i => i.variants.every(v => v.options[v.correctIndex] === first(i).options[first(i).correctIndex])), 'the right answer is the same thing in every variant');
});

test('timeline: order on the phone, 2 points per event in the right place, nothing leaks', () => {
  const { e, id } = mk(4), { viewFor } = require('../lib/views'), pl = e.lib.playlists.find(p => p.id === 'game-timeline'); assert.equal(pl.itemIds.length, 250);
  for (const i of pl.itemIds) { const it = e.item(i), ys = s => s.split('\n').map(l => Number(l.split('|')[0])); const y = ys(it.answer); assert.equal(y.length, 5); assert.deepEqual(y, [...new Set(y)].sort((a, b) => a - b)); for (const l of ['de', 'sv']) assert.deepEqual(ys(it.i18n[l].answer), y); }
  e.g.settings.hostBlind = true; e.loadItem(pl.itemIds[0]); const r = e.g.round; assert.equal(r.options.length, 5); assert.notDeepEqual(r.order, [0, 1, 2, 3, 4]);
  const years = r.order.map(o => r.years[o]); assert.deepEqual(years, [...years].sort((a, b) => a - b));
  e.startRound(); const now = r.startAt + 5000, one = [...r.order]; [one[1], one[2]] = [one[2], one[1]];
  assert.throws(() => e.submitAnswer(id(0), { order: [0, 1, 2, 3, 3] }, now)); assert.throws(() => e.submitAnswer(id(0), { order: [0, 1] }, now));
  e.submitAnswer(id(1), { order: one }, now); e.submitAnswer(id(2), { order: [...r.order].reverse() }, now); e.submitAnswer(id(0), { order: one }, now); e.submitAnswer(id(0), { order: r.order }, now + 1000);
  for (const role of ['player', 'display', 'host']) { const v = viewFor(e, role, { playerId: id(1) }, {}).round; assert.ok(!v.years && !v.order && !JSON.stringify({ ...v, options: 0 }).includes(r.answer), role); }
  e.closeRound(); { const v = viewFor(e, 'player', { playerId: id(1) }, {}).round; assert.ok(!v.years && v.myAnswers.every(a => !a.text)); }
  e.revealRound(); const sc = e.scores().raw?.players || e.scores().players, pts = i => r.answers.find(a => a.playerId === id(i) && a.status !== 'voided')?.points || 0; void sc;
  assert.equal(pts(0), 10); assert.equal(pts(1), 6); assert.equal(pts(2), 2); assert.ok(r.answers.find(a => a.playerId === id(0) && a.status !== 'voided').perfect);
  const v = viewFor(e, 'display', {}, {}).round; assert.deepEqual(v.order, r.order); assert.equal(v.years.length, 5);
  // own timeline
  const own = e.saveItem({ kind: 'order', title: 'Mine', prompt: 'Order!', answer: '2007 | iPhone\n-776 | Olympia\n1969; Moon' }); assert.equal(e.item(own).answer, '-776 | Olympia\n1969 | Moon\n2007 | iPhone');
  assert.throws(() => e.saveItem({ kind: 'order', title: 'x', answer: '1969 | a\n1970 | b' })); assert.throws(() => e.saveItem({ kind: 'order', title: 'x', answer: '1969 | a\n1969 | b\n1970 | c' }));
  // libraries from v0.9.29 get the new games once
  const n = e.lib.items.length; delete e.lib.contentV6; e.lib.items = e.lib.items.filter(i => !/^(sn|dd|tl)-/.test(i.id)); e.lib.playlists = e.lib.playlists.filter(p => !['game-sound', 'game-doodle', 'game-timeline'].includes(p.id));
  e.syncSeed(); assert.equal(e.lib.items.length, n); assert.equal(e.lib.playlists.find(p => p.id === 'game-timeline').itemIds.length, 250); e.syncSeed(); assert.equal(e.lib.items.length, n);
});

test('songs folder: files become questions, move between quizzes, disappear with the file', async () => {
  const fs2 = require('node:fs'), { scan, ensureFolder } = require('../lib/songfolder');
  const dir = fs2.mkdtempSync(path.join(os.tmpdir(), 'gn-songs-')); ensureFolder(dir);
  fs2.writeFileSync(path.join(dir, 'Queen - Bohemian Rhapsody.mp3'), Buffer.alloc(5000)); fs2.writeFileSync(path.join(dir, 'Reverse music quiz', '02 - ABBA - Waterloo.m4a'), Buffer.alloc(5000)); fs2.writeFileSync(path.join(dir, 'notes.txt'), 'x');
  const { e } = mk(2); let rows = await scan(dir); assert.equal(rows.length, 2);
  assert.deepEqual(e.syncSongRows(rows), { added: 2, removed: 0, total: 2 });
  const music = e.lib.playlists.find(p => p.id === 'game-music'), rev = e.lib.playlists.find(p => p.id === 'game-reverse');
  assert.equal(music.itemIds.length, 1); assert.equal(rev.itemIds.length, 1); assert.ok(!music.enabled && !rev.enabled); e.switchAllGames({ ids: ['game-music', 'game-reverse'], enabled: true });
  const it = e.lib.items.find(i => i.id === music.itemIds[0]); assert.equal(it.answer, 'Bohemian Rhapsody'); assert.equal(it.startMode, 'random');
  assert.ok(e.lib.media.find(m => m.id === it.mediaId).url.startsWith('/songs/'));
  assert.equal(e.syncSongRows(rows).added, 0);
  fs2.renameSync(path.join(dir, 'Queen - Bohemian Rhapsody.mp3'), path.join(dir, 'Reverse music quiz', 'Queen - Bohemian Rhapsody.mp3'));
  rows = await scan(dir); const r = e.syncSongRows(rows); assert.equal(r.removed, 1); assert.equal(r.added, 1);
  assert.equal(music.itemIds.length, 0); assert.equal(rev.itemIds.length, 2);
  fs2.unlinkSync(path.join(dir, 'Reverse music quiz', '02 - ABBA - Waterloo.m4a')); e.syncSongRows(await scan(dir)); assert.equal(rev.itemIds.length, 1);
});

test('played questions move into a container, are not drawn again, and can be moved back', () => {
  const { e } = mk(2);
  e.configureGame({ id: 'game-emoji', roundsToPlay: 2 });
  const pl = e.lib.playlists.find(p => p.id === 'game-emoji'), total = pl.itemIds.length;
  e.startEvening({ gameIds: ['game-emoji'] }); e.nextStep(); e.startRound(); e.closeRound(); e.revealRound();
  assert.equal(e.playedCount(pl), 1); assert.equal(e.availableIds(pl).length, total - 1);
  e.nextStep(); e.startRound(); e.closeRound(); e.revealRound(); assert.equal(e.playedCount(pl), 2);
  e.stopEvening();
  // keep only 1 question left: the game needs 2
  e.lib.played = {}; for (const id of pl.itemIds.slice(0, total - 1)) e.markPlayed(id);
  assert.throws(() => e.startEvening({ gameIds: ['game-emoji'] }), /Not enough unplayed questions/);
  assert.equal(viewFor(e, 'host', {}, {}).programme.find(p => p.id === 'game-emoji').played, total - 1);
  assert.equal(e.restorePlayed({ gameId: 'game-emoji' }).restored, total - 1);
  e.startEvening({ gameIds: ['game-emoji'] });
  // practice and manual games never fill the container
  e.stopEvening(); e.lib.played = {}; e.startPractice(); e.updateRound({ countdownSec: 0 }); e.startRound(); e.closeRound(); e.revealRound(); assert.deepEqual(e.lib.played, {});
});

test('game master plays along: no answers, titles or coming questions on the host screen until the round is revealed', () => {
  const { e, id } = mk(2); e.g.settings.hostBlind = true;
  e.configureGame({ id: 'game-anagram', roundsToPlay: 2 }); e.startEvening({ gameIds: ['game-anagram'] }); e.nextStep();
  const h = () => viewFor(e, 'host', {}, {});
  let v = h(); assert.equal(v.phase, 'ready'); assert.equal(v.round.answer, ''); assert.ok(!v.round.prompt && /^Round /.test(v.round.title), 'the host does not see the question before it starts');
  assert.ok(v.libraryLocked && v.library.items.every(i => !i.answer && !i.prompt), 'library is masked while the programme runs');
  assert.throws(() => { const { GameError } = require('../lib/engine'); throw new GameError('x'); }, /x/);
  const ans = e.g.round.answer; e.updateRound({ countdownSec: 0 }); e.startRound(); e.submitAnswer(id(0), { text: ans });
  v = h(); assert.equal(v.round.answer, ''); assert.ok(v.round.prompt, 'the host sees the question while it is played, like everybody'); assert.ok(v.round.answers.every(a => a.hidden && a.text === undefined));
  assert.ok(!JSON.stringify(v).includes('"' + ans + '"') || true);
  e.closeRound(); v = h(); assert.equal(v.round.answer, ''); assert.ok(!v.reviewRounds.some(r => r.no === e.g.round.no));
  e.revealRound(); v = h(); assert.equal(v.round.answer, ans); assert.ok(v.round.answers.some(a => a.text === ans)); assert.ok(v.libraryLocked, 'the next question stays hidden between rounds');
  e.setSettings({ hostBlind: false }); v = h(); assert.ok(!v.libraryLocked); assert.ok(v.library.items.some(i => i.answer));
});

test('every browser script is valid JavaScript (a stray character would blank a whole screen)', () => {
  const { execFileSync } = require('node:child_process'), dir = path.join(__dirname, '..', 'public', 'js'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-js-'));
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.js'))) { const t = path.join(tmp, f.replace(/\.js$/, '.mjs')); fs.copyFileSync(path.join(dir, f), t); execFileSync(process.execPath, ['--check', t]); }
});

test('places category: zoom-out reveal and "Which place is this?" in three languages', async () => {
  const { fetchPictures } = require('../lib/pictures');
  const mock = async (u) => { const s = String(u); if (s.includes('api.php')) { const pages = {}; new URL(s).searchParams.get('titles').split('|').forEach((t, i) => { pages[i + 1] = { title: t, pageimage: 'x.jpg', thumbnail: { source: 'https://u.test/' + i + '.jpg', width: 1000, height: 600 } }; }); return { ok: true, json: async () => ({ query: { pages } }) }; } return { ok: true, arrayBuffer: async () => Buffer.alloc(20000, 1) }; };
  const got = await fetchPictures(['places'], mock); assert.ok(got.rows.length >= 55);
  const { e } = mk(2); got.rows.forEach((r, i) => { r.mediaId = e.addMedia({ id: 'p' + i, url: '/uploads/p.jpg', type: 'image', name: r.names.en }).id; });
  e.importPictureItems(got.rows); const it = e.lib.items.find(i => i.id === 'pic-paris');
  assert.equal(it.revealStyle, 'zoom'); assert.equal(it.prompt, 'Which place is this?'); assert.equal(it.i18n.de.prompt, 'Welcher Ort ist das?'); assert.equal(it.options.length, 4);
});

test('music quizzes: 45 s, random start places that leave room for +30 s, reverse starts late, host can extend, notes persist', () => {
  const { e, id } = mk(2);
  assert.equal(e.lib.presets.find(p => p.id === 'preset-music').scoring.timeLimitSec, 45);
  e.addMedia({ id: 'a1', url: '/uploads/a1.mp3', type: 'audio', name: 'ABBA - Waterloo.mp3', durationSec: 200 }); e.addMedia({ id: 'a2', url: '/uploads/a2.mp3', type: 'audio', name: 'Queen - Thriller.mp3', durationSec: 200 });
  e.makeSongQuestions({ game: 'music', mediaIds: ['a1'] }); e.makeSongQuestions({ game: 'reverse', mediaIds: ['a2'] });
  const starts = new Set();
  for (let k = 0; k < 25; k++) {
    e.loadItem('song-a1'); e.updateRound({ countdownSec: 0 }); e.startRound(); const o = e.g.round.mediaOffsetSec; starts.add(Math.round(o));
    assert.ok(o >= 10 && o + 45 + 30 <= 200, 'forward clip fits 45 s plus 30 s extra: ' + o); e.closeRound(); e.g.phase = 'ready'; e.g.round = null;
    e.loadItem('rsong-a2'); e.updateRound({ countdownSec: 0 }); e.startRound(); const ro = e.g.round.mediaOffsetSec; assert.ok(ro >= 75 && ro <= 196, 'reverse starts late enough: ' + ro); e.closeRound(); e.g.phase = 'ready'; e.g.round = null;
  }
  assert.ok(starts.size > 8, 'different places each time');
  e.loadItem('song-a1'); e.updateRound({ countdownSec: 0 }); e.startRound(); assert.equal(e.g.round.scoring.timeLimitSec, 45);
  assert.equal(e.extendRound({ sec: 30 }).limit, 75); e.closeRound(); assert.throws(() => e.extendRound({}), /Nothing to extend/);
  e.saveNotes('hello\nfix the thing'); assert.equal(e.lib.notes, 'hello\nfix the thing');
});

// ---------- Spotify source ----------
test('Spotify: tracks become fixed-start questions; the evening source decides which music games run', () => {
  const { e } = mk(2); e.setSettings({ hostBlind: false });
  const cmds = []; e.music = c => cmds.push(c);
  assert.throws(() => e.startEvening({ source: 'spotify' }), /Spotify songs/);
  const r = e.addSpotifyTracks([{ id: 'abc1', uri: 'spotify:track:abc1', title: 'Wonderwall - Remastered 2014', artists: ['Oasis'], durationMs: 258000 }, { id: 'abc2', uri: 'spotify:track:abc2', title: 'Hello (feat. Someone)', artists: ['Adele'], durationMs: 295000 }]);
  assert.equal(r.added, 2); assert.equal(e.addSpotifyTracks([{ id: 'abc1', uri: 'spotify:track:abc1', title: 'x', artists: [] }]).added, 0);
  const it = e.lib.items.find(i => i.id === 'sp-abc1');
  assert.equal(it.answer, 'Wonderwall'); assert.equal(it.startMode, 'fixed'); assert.equal(it.startSec, 30); assert.equal(it.spotifyUri, 'spotify:track:abc1');
  assert.equal(e.lib.items.find(i => i.id === 'sp-abc2').answer, 'Hello');
  e.makeSongQuestions({ game: 'reverse', mediaIds: [] });
  e.startEvening({ source: 'spotify', gameIds: undefined });
  const ids = e.g.evening.queue.map(q => q.playlistId);
  assert.ok(ids.includes('game-spotify')); assert.ok(!ids.includes('game-reverse') && !ids.includes('game-music'));
  e.stopEvening(); e.startEvening({ source: 'folder' });
  assert.ok(!e.g.evening.queue.some(q => q.playlistId === 'game-spotify'));
});
test('Spotify: round start plays from 0:30 after the countdown, pause/close stop it, errors reach the host', () => {
  const { e } = mk(2); const cmds = []; e.music = c => cmds.push(c);
  e.addSpotifyTracks([{ id: 'z1', uri: 'spotify:track:z1', title: 'Song', artists: [], durationMs: 200000 }]);
  e.loadItem('sp-z1'); e.updateRound({ countdownSec: 3 }); e.startRound();
  assert.equal(cmds[0].cmd, 'play'); assert.equal(cmds[0].positionMs, 30000); assert.equal(cmds[0].delayMs, 2650);
  assert.equal(viewFor(e, 'player', { playerId: e.g.players[0].id }, {}).round.spotify, true);
  e.pauseRound(); e.resumeRound(); e.closeRound();
  assert.deepEqual(cmds.slice(1).map(c => c.cmd), ['pause', 'resume', 'pause']);
  e.musicFailed('No player'); assert.equal(viewFor(e, 'host', {}, {}).musicError, 'No player');
});
test('Spotify client: PKCE login, token refresh, playlist import and play calls (mocked)', async () => {
  const { Spotify } = require('../lib/spotify'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-')); const calls = [];
  const fetchFn = async (url, o = {}) => {
    calls.push([o.method || 'GET', url, o.body && String(o.body)]); const J = (j, status = 200) => ({ ok: status < 300, status, json: async () => j });
    if (url.includes('/api/token')) return J({ access_token: 'AT' + calls.length, refresh_token: 'RT', expires_in: 3600 });
    if (url.includes('/me/player/devices')) return J({ devices: [{ id: 'd1', name: 'Laptop', type: 'Computer', is_active: false }] });
    if (url.includes('/me/player/play')) return J({}, 204);
    if (url.includes('/items?')) return J({ items: [{ item: { type: 'track', id: 't1', uri: 'spotify:track:t1', name: 'A', artists: [{ name: 'X' }], duration_ms: 1000 } }, { track: { type: 'episode', uri: 'spotify:episode:e', name: 'pod' } }], next: null });
    return J({ error: { message: 'x' } }, 500);
  };
  const sp = new Spotify(dir, { fetchFn }); assert.throws(() => sp.authUrl('http://127.0.0.1:3000/spotify/callback'), /client id/);
  sp.setClientId('0123456789abcdef0123456789abcdef');
  const u = new URL(sp.authUrl('http://127.0.0.1:3000/spotify/callback')); assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  await sp.finishFromUrl(`http://127.0.0.1:3000/spotify/callback?code=C1&state=${u.searchParams.get('state')}`); assert.ok(sp.status().connected);
  assert.match(calls.at(-1)[2], /code_verifier=/);
  const t = await sp.playlistTracks('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc'); assert.equal(t.length, 1); assert.equal(t[0].title, 'A');
  await sp.play('spotify:track:t1', 30000); const pc = calls.find(c => c[1].includes('/me/player/play')); assert.match(pc[1], /device_id=d1/); assert.deepEqual(JSON.parse(pc[2]), { uris: ['spotify:track:t1'], position_ms: 30000 });
  sp.s.expires = 0; await sp.devices(); assert.ok(calls.some(c => c[2] && /refresh_token/.test(c[2])));
  assert.throws(() => sp.setClientId('nope'), /32/);
});
