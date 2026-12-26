'use strict';
// Every game that is built in is played to the end, with the fewest and with many players, in all three languages.
// Nobody has to remember to add a new game here: the list comes from the seed.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { GAMES, ITEMS } = require('../lib/seed');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const RETIRED = new Set(['game-flyover']);

function clock(run) { const real = Date.now; let t = real(); Date.now = () => t; try { return run(ms => { t += ms; return t; }); } finally { Date.now = real; } }
function make(n, lang) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-all-')), e = new Engine(new Store(dir), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
  e.setSettings({ lang, autoRevealSec: 0, changeGraceSec: 0, narrator: 'off' });
  // songs, pictures and Spotify are not part of the program: stand-ins
  e.syncSongRows(['music', 'music', 'music', 'reverse', 'reverse', 'reverse'].map((game, i) => ({ id: 'sf-' + i, name: `Band ${i} - Song number ${i}.mp3`, game, mime: 'audio/mpeg', durationSec: 200, url: '/songs/' + i })));
  e.addSpotifyTracks([1, 2, 3].map(i => ({ id: 'sp' + i, uri: 'spotify:track:sp' + i, title: 'Hit ' + i, artists: ['Star'], durationMs: 200000 })));
  e.importPictureItems(['Eiffel Tower', 'Big Ben', 'Colosseum', 'Taj Mahal', 'Machu Picchu', 'Stonehenge'].map((x, i) => ({ key: 'k' + i, article: x, source: '', category: 'landmarks', names: { en: x, de: x, sv: x }, mediaId: e.addMedia({ id: 'pic' + i, url: '/uploads/x.jpg', type: 'image', name: x }).id })));
  const ids = Array.from({ length: n }, (_, i) => e.join({ name: 'P' + (i + 1) }).playerId); for (const p of e.g.players) p.connected = true;
  return { e, ids };
}
// what every screen gets right now; nothing may crash and no number may be broken
function look(e, ids, where) {
  const r = e.g.round, open = ['playing', 'paused'].includes(e.g.phase);
  for (const [role, ctx] of [['host', {}], ['display', {}], ['player', { playerId: ids[0] }], ['player', { playerId: ids.at(-1) }]]) {
    const v = viewFor(e, role, ctx, {}), txt = JSON.stringify(v); assert.ok(!/undefined|NaN/.test(txt), `${where}: broken number for ${role}`);
    if (open && role !== 'host' && !r.practice && r.kind === 'choice') assert.equal(v.round.correctIndex ?? null, null, `${where}: ${role} can see the answer`);
    if (open && role !== 'host' && ['text', 'guess', 'bluff'].includes(r.kind)) assert.ok(!v.round.answer, `${where}: ${role} can see the answer`);
  }
}
// one sensible answer of every kind; every second player is wrong
const answer = (r, i) => ({ text: () => ({ text: i % 2 ? 'no idea' : r.answer }), choice: () => ({ optionIndex: i % 2 ? (r.correctIndex + 1) % r.options.length : r.correctIndex }), majority: () => ({ optionIndex: i % r.options.length }), guess: () => ({ text: String(10 + i) }), list: () => ({ items: ['Sweden', 'Germany'] }), quip: () => (r.draw ? { image: PNG } : r.cards ? { text: 'Joke ' + i, texts: ['Joke ' + i, 'Two', 'Three'] } : { text: 'Joke ' + i }), bluff: () => ({ text: 'Title ' + i }), order: () => ({ order: i % 2 ? [...r.order].reverse() : r.order }), pin: () => ({ lat: 50 + i, lon: 10 + i }) })[r.kind]?.();

function round(e, ids, go, where) {
  e.updateRound({ countdownSec: 0 }); look(e, ids, where + ' ready'); const r = e.g.round;
  if (r.party && !r.party.mode) { e.partyMode({ mode: 'phones' }); }
  e.startRound(); look(e, ids, where + ' playing');
  if (r.kind === 'manual') { e.manualScores({ scores: ids.map((playerId, i) => ({ playerId, points: 5 + i })) }); look(e, ids, where + ' scored'); if (e.g.phase === 'playing') e.closeRound('test'); if (e.g.phase !== 'revealed') e.revealRound(); look(e, ids, where + ' revealed'); return r; }
  if (r.party || r.hilo) for (let k = 0; k < 20000 && e.g.phase === 'playing'; k++) e.tick(go(100));   // these run by themselves
  else {
    go(1500); if (r.flashSec) go(r.flashSec * 1000);
    if (r.kind === 'stopclock') ids.forEach(id => { go(100); e.submitAnswer(id, { stop: true }); }); else ids.forEach((id, i) => { const a = answer(r, i); assert.ok(a, `${where}: this test does not know how to answer "${r.kind}"`); go(50); if (e.g.phase === 'playing') e.submitAnswer(id, a); });
    look(e, ids, where + ' answered'); for (let k = 0; k < 4000 && e.g.phase === 'playing'; k++) e.tick(go(100));
  }
  if (e.g.phase === 'playing') e.closeRound('test'); look(e, ids, where + ' closed');
  if (r.quip) { e.initQuip(); if (r.quip.stage === 'show') e.quipOpenVoting(); look(e, ids, where + ' voting'); if (r.quip.stage === 'vote') for (const id of ids) { const no = e.votingBlocked(r, id), can = r.quip.order.filter(x => !no.has(x)), n = e.votesNeeded(r, can.length); if (n) e.quipVote(id, { picks: can.slice(0, n) }); } }
  if (r.bluff) for (const id of ids) { const o = r.bluff.opts.find(x => x.truth); e.bluffVote(id, { id: o.id }); }
  if (e.g.phase !== 'revealed') e.revealRound(); assert.equal(e.g.phase, 'revealed', where); look(e, ids, where + ' revealed'); return r;
}
function game(id, n, lang, rounds = 2) {
  const { e, ids } = make(n, lang), where = `${id} with ${n} players (${lang})`;
  clock(go => {
    const pl = e.lib.playlists.find(p => p.id === id); assert.ok(pl, where + ': not in the library'); e.configureGame({ id, enabled: true, roundsToPlay: Math.min(rounds, pl.itemIds.length) });
    e.startEvening({ gameIds: [id], source: id === 'game-spotify' ? 'spotify' : 'folder' }); if (e.g.phase !== 'intro') e.nextStep(); assert.equal(e.g.phase, 'intro', where); look(e, ids, where + ' intro');
    let played = 0; for (let k = 0; k < 12 && !e.g.evening?.done && e.g.phase !== 'ended'; k++) { e.nextStep(); if (e.g.phase === 'ready') { round(e, ids, go, `${where} round ${++played}`); go(20000); } }
    assert.ok(played >= 1, where + ': no round was played'); assert.ok(e.g.phase === 'ended' || e.g.evening?.done, `${where}: the evening does not end (${e.g.phase})`);
    look(e, ids, where + ' end'); const pts = e.finalRows().map(x => x.score); assert.ok(pts.every(Number.isFinite), where); assert.ok(pts.some(x => x > 0), where + ': nobody got a point');
  });
  e.clearBots?.(); e.stopAutoReveal?.();
}
for (const g of GAMES.filter(x => !RETIRED.has(x.id))) test(`${g.name}: from the first explanation to the final table`, () => { game(g.id, 2, 'en'); game(g.id, 14, 'de'); game(g.id, 5, 'sv', 1); });

test('multiple choice: exactly one right answer, no answer twice, nothing too long', () => {
  for (const i of ITEMS.filter(x => x.kind === 'choice' && !x.retired)) for (const [l, o] of [['en', i.options], ...Object.entries(i.i18n || {}).map(([k, v]) => [k, v.options]).filter(x => x[1])]) {
    assert.ok(i.correctIndex >= 0 && i.correctIndex < o.length, `${i.id} ${l}: no right answer`); assert.equal(new Set(o.map(x => x.trim().toLowerCase())).size, o.length, `${i.id} ${l}: the same answer twice: ${o}`); assert.ok(o.every(x => x.trim() && x.length <= 140), `${i.id} ${l}`);
  }
});
test('the new English questions are only in English games and reach old libraries', () => {
  const mine = ITEMS.filter(i => /^tx-/.test(i.id)); assert.ok(mine.length > 300); assert.ok(mine.every(i => i.langs.length === 1 && i.langs[0] === 'en' && i.options.length === 4));
  const seen = new Set(ITEMS.filter(i => /^(gq|to|tq-en)-/.test(i.id)).map(i => i.prompt.toLowerCase())); for (const i of mine) { assert.ok(!seen.has(i.prompt.toLowerCase()), i.prompt); seen.add(i.prompt.toLowerCase()); }
  const { e } = make(2, 'en'), pl = e.lib.playlists.find(p => p.id === 'game-gk'); e.lib.items = e.lib.items.filter(i => !/^tx-/.test(i.id)); pl.itemIds = pl.itemIds.filter(i => !/^tx-/.test(i)); e.lib.contentV15 = false;
  e.syncSeed(); assert.equal(pl.itemIds.filter(i => /^tx-/.test(i)).length, mine.length); const it = e.item('tx-1'); assert.equal(e.itemAvailable(it, 'en'), true); assert.equal(e.itemAvailable(it, 'de'), false);
});
test('Wi-Fi code: right text for phones, the password only goes to the host', () => {
  const { wifiText } = require('../lib/wifi'), { e, ids } = make(2, 'en');
  assert.equal(wifiText({ name: 'Home', pass: 'secret123' }), 'WIFI:T:WPA;S:Home;P:secret123;;'); assert.equal(wifiText({ name: 'a;b', pass: '' }), 'WIFI:T:nopass;S:a\\;b;;'); assert.equal(wifiText({ name: 'x', pass: 'a\\b:c"d,e' }), 'WIFI:T:WPA;S:x;P:a\\\\b\\:c\\"d\\,e;;');
  assert.throws(() => e.setSettings({ wifi: { name: ' ', pass: '' } }), /name/); assert.throws(() => e.setSettings({ wifi: { name: 'Home', pass: 'short' } }), /8 to 63/);
  e.setSettings({ wifi: { name: 'Home', pass: 'secret123' } }); assert.equal(viewFor(e, 'host', {}, {}).settings.wifi.pass, 'secret123');
  for (const [r, c] of [['display', {}], ['player', { playerId: ids[0] }]]) assert.ok(!JSON.stringify(viewFor(e, r, c, {})).includes('secret123'), r);
  assert.equal(viewFor(e, 'display', {}, {}).settings.wifi.name, 'Home'); e.newGame({}); assert.equal(e.g.settings.wifi.name, 'Home', 'stays for the next evening'); e.setSettings({ wifi: null }); assert.equal(viewFor(e, 'display', {}, {}).settings.wifi, null);
});
