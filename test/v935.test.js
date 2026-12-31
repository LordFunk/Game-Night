// Feedback from a real evening: calls, spaces in lists, test rounds, own words, easier countries.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
function mk(n = 3) { const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-935-'))), e = new Engine(store, () => {}), ps = ['Anna', 'Bo', 'Cecilia', 'Dag', 'Eva'].slice(0, n).map(name => e.join({ name }).playerId); return { e, store, ps }; }
const open = (e, id) => { e.loadItem(id); e.updateRound({ countdownSec: 0 }); e.startRound(); return e.g.round; };
const see = (e, role, pid) => viewFor(e, role, { playerId: pid }, { displays: 0 });
const last = (r, p) => r.answers.filter(a => a.playerId === p && a.status !== 'voided').at(-1);

test('call during a round: what was written counts when the time runs out, and it is back on the phone', () => {
  const { e, ps } = mk(3), r = open(e, 'co-SE');
  e.saveDraft(ps[0], { roundId: r.id, text: 'Schwe' }); e.saveDraft(ps[0], { roundId: r.id, text: 'Schweden' }); e.setConnected(ps[0], false);
  e.saveDraft(ps[1], { roundId: 'old round', text: 'Sweden' }); e.submitAnswer(ps[2], { text: 'Sweden' }); e.saveDraft(ps[2], { roundId: r.id, text: 'Norw' });
  assert.ok(!r.answers.some(a => a.playerId === ps[0])); assert.equal(see(e, 'player', ps[0]).round.draft.text, 'Schweden'); assert.ok(see(e, 'player', ps[0]).round.canAnswer);
  for (const x of [see(e, 'player', ps[1]), see(e, 'display'), see(e, 'host')]) assert.ok(!JSON.stringify(x.round).includes('Schwe'));
  r.startAt -= 60000; e.tick(); assert.equal(e.g.phase, 'closed');
  assert.equal(last(r, ps[0]).status, 'correct'); assert.ok(last(r, ps[0]).points >= 95); assert.equal(last(r, ps[1]), undefined); assert.equal(last(r, ps[2]).text, 'Sweden');
});
test('drafts: also after a pause, for lists, orders, pins, own words and titles; useless ones are ignored', () => {
  const { e, ps } = mk(2); let r = open(e, 'pn-1'); e.saveDraft(ps[0], { roundId: r.id, lat: r.pin.lat, lon: r.pin.lon }); e.saveDraft(ps[1], { roundId: r.id, lat: 'x' });
  e.pauseRound(); r.pausedAt -= 5000; r.startAt -= 6000; e.closeRound(); assert.equal(last(r, ps[0]).points, 100); assert.equal(last(r, ps[1]), undefined); assert.equal(r.drafts, null);
  r = open(e, 'l-viking'); e.submitAnswer(ps[0], { items: ['England'] }); last(r, ps[0]).submittedAt -= 50; e.saveDraft(ps[0], { roundId: r.id, items: ['England', 'France', ''] }); e.closeRound(); assert.equal(last(r, ps[0]).points, 20);
  const tl = e.lib.items.find(i => i.kind === 'order'); r = open(e, tl.id); e.saveDraft(ps[0], { roundId: r.id, order: r.order }); e.saveDraft(ps[1], { roundId: r.id, order: [0, 0, 0] }); e.closeRound(); assert.ok(last(r, ps[0]).perfect); assert.equal(last(r, ps[1]), undefined);
  r = open(e, 'fb-6'); e.saveDraft(ps[0], { roundId: r.id, text: 'my aunt' }); e.closeRound(); assert.deepEqual(r.quip.order.length, 1);
  r = open(e, 'art-001'); e.saveDraft(ps[0], { roundId: r.id, text: 'The lost sock' }); e.saveDraft(ps[1], { roundId: r.id, text: r.answer }); e.closeRound(); assert.ok(r.bluff.opts.some(o => o.by.includes(ps[0]))); assert.equal(r.bluff.opts.filter(o => o.truth).length, 1);
});
test('lists: space, enter and comma are the same; names with two words stay together', () => {
  const { e, ps } = mk(1); e.saveItem({ id: 'x1', kind: 'list', title: 'x', prompt: 'x', country: true, answer: 'France, Spain, United Kingdom, New Zealand, Bosnia and Herzegovina, Germany', presetId: 'preset-list' });
  const go = items => { const r = open(e, 'x1'); e.submitAnswer(ps[0], { items }); const a = last(r, ps[0]); e.closeRound(); return a.items.map(i => i.text + ':' + (i.status === 'correct' ? 1 : i.status === 'incorrect' ? 0 : i.status)); };
  assert.deepEqual(go(['France Spain New Zealand']), ['France:1', 'Spain:1', 'New Zealand:1']);
  assert.deepEqual(go(['vereinigtes königreich frankreich', 'Bosnien und Herzegowina Deutschland']), ['vereinigtes königreich:1', 'frankreich:1', 'Bosnien und Herzegowina:1', 'Deutschland:1']);
  assert.deepEqual(go(['Frankreich, Spanien und Neuseeland']), ['Frankreich:1', 'Spanien:1', 'Neuseeland:1']);
  assert.deepEqual(go(['Frannce Spanein Italy']).slice(0, 3), ['Frannce:1', 'Spanein:1', 'Italy:0']); assert.deepEqual(go(['New Zeeland']), ['New Zeeland:1']); assert.deepEqual(go(['nothing at all here']).length, 1);
  const t = Date.now(); go([Array(60).fill('Frannce Atlantis Germany').join(' ')]); assert.ok(Date.now() - t < 1500, 'fast enough: ' + (Date.now() - t));
});
test('test round: before a game, without points, and then the real first round', () => {
  const { e, ps } = mk(2); e.setSettings({ autoContinueSec: 5 }); e.startEvening({ gameIds: ['game-outline', 'game-hilo'] }); const planned = [...e.g.evening.queue[0].itemIds];
  assert.equal(see(e, 'host').evening.current.canTest, true); e.startPractice(); let r = e.g.round; assert.ok(r.practice && !planned.includes(r.itemId)); assert.equal(e.g.phase, 'ready');
  e.updateRound({ countdownSec: 0 }); e.startRound(); e.submitAnswer(ps[0], { text: r.answer }); e.closeRound(); e.revealRound(); assert.equal(e.g.ledger.length, 0); assert.ok(!r.autoContinueAt); assert.ok(!e.lib.played?.[r.itemId]);
  const first = r.itemId; e.startPractice(); assert.notEqual(e.g.round.itemId, first); e.endPractice(); assert.equal(e.g.phase, 'intro'); assert.equal(e.g.roundNo, 0);
  e.nextStep(); assert.equal(e.g.round.itemId, planned[0]); assert.ok(!e.g.round.practice); assert.equal(e.g.round.no, 1); assert.throws(() => e.startPractice(), /before the first real round|Close the round first/);
  assert.equal(e.g.phase, 'playing'); e.g.round.startAt = Date.now() - 1; e.submitAnswer(ps[0], { text: e.g.round.answer }); e.closeRound(); assert.ok(e.g.ledger.length > 0);
});
test('fill in the blank: own words, everybody votes for three', () => {
  const { e, ps } = mk(5), r = open(e, 'fb-6'); ps.forEach((p, i) => e.submitAnswer(p, { text: 'word ' + i })); e.closeRound(); e.quipOpenVoting(); const a = i => last(r, ps[i]).id;
  assert.equal(see(e, 'player', ps[0]).round.quip.need, 3); assert.throws(() => e.quipVote(ps[0], { picks: [a(1), a(2)] }), /three favourites/); assert.throws(() => e.quipVote(ps[0], { picks: [a(0), a(1), a(2)] }), /your own/);
  e.quipVote(ps[0], { picks: [a(1), a(2), a(3)] }); e.quipVote(ps[4], { picks: [a(1), a(3), a(2)] }); e.revealRound(); assert.deepEqual([1, 2, 3, 0].map(i => last(r, ps[i]).points), [100, 50, 50, 0]);
});
test('countries: all countries of the world, no far-away islands; the outline is only on the TV; scrambled words keep their first letter', () => {
  const { e } = mk(1), co = e.lib.items.filter(i => /^co-/.test(i.id)); assert.equal(co.length, 171); assert.ok(['co-NE', 'co-TD', 'co-GY'].every(c => co.some(i => i.id === c))); assert.ok(!co.some(i => ['co-VU', 'co-TV', 'co-KN', 'co-IM', 'co-GL'].includes(i.id))); assert.ok(co.every(i => !i.videoOnPhones));
  const an = e.lib.items.filter(i => /^an-/.test(i.id)); assert.ok(an.length > 50); for (const i of an) { const w = i.prompt.split(': ').pop(); assert.equal(w[0], i.answer[0].toUpperCase(), i.prompt); assert.notEqual(w, i.answer.toUpperCase()); assert.equal([...w.replace(/ẞ/g, 'SS')].sort().join(''), [...i.answer.toUpperCase()].sort().join('')); }
});
test('an old library is updated once: retired countries leave the running evening too', () => {
  const { e } = mk(1), lib = e.lib; lib.items.push({ id: 'co-GL', kind: 'text', title: 'Greenland', prompt: 'x', answer: 'Greenland', videoOnPhones: true }); lib.playlists.find(p => p.id === 'game-outline').itemIds.push('co-GL'); lib.items.find(i => i.id === 'co-SE').videoOnPhones = true; lib.items.find(i => i.id === 'an-1').prompt = 'Unscramble: XXX';
  e.startEvening({ gameIds: ['game-hilo', 'game-outline'] }); e.g.evening.queue[1].itemIds.push('co-GL'); lib.playlists.find(p => p.id === 'game-cards').rules = 'old cards'; delete lib.contentV9; e.syncSeed();
  assert.ok(!lib.items.some(i => i.id === 'co-GL')); assert.ok(!e.g.evening.queue[1].itemIds.includes('co-GL')); assert.equal(lib.items.find(i => i.id === 'co-SE').videoOnPhones, false); assert.notEqual(lib.items.find(i => i.id === 'an-1').prompt, 'Unscramble: XXX'); assert.ok(!/card/i.test(lib.playlists.find(p => p.id === 'game-cards').rules));
});
