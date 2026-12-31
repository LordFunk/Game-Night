// v1.4: "how it works" before the first game, speed is only mentioned when it does not count, the party games rest
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { GAMES, ITEMS, RESTING } = require('../lib/seed'), songs = require('../lib/songfolder');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn-115-'));
const mk = (games = ['game-gk', 'game-first', 'game-map'], n = 3) => { const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); e.shows = true; for (let i = 0; i < n; i++) e.join({ name: 'P' + i }); e.setSettings({ autoRevealSec: 0, autoContinueSec: 0 }); e.switchAllGames({ enabled: false }); for (const id of games) e.configureGame({ id, enabled: true, roundsToPlay: 1 }); return e; };
const sh = e => e.g.evening?.show, parts = e => sh(e).lines.map(l => Number(l.id.at(-1)));

test('after the opening George explains the evening, once, then the first game; the game master can skip it', () => {
  const e = mk(); e.startEvening(); assert.equal(sh(e).stage, 'opening'); e.nextStep(); assert.equal(sh(e).stage, 'guide'); assert.deepEqual(parts(e), [1, 2, 3, 5]); const L = sh(e).lines; for (let i = 1; i < L.length; i++) assert.ok(L[i].at > L[i - 1].at + L[i - 1].ms); assert.ok(sh(e).until > L[3].at + L[3].ms);
  const v = viewFor(e, 'display', {}, {}).show; assert.equal(v.stage, 'guide'); assert.match(v.lines[1].text, /speed is rewarded/); e.nextStep(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'intro'); e.nextStep(); assert.equal(e.g.phase, 'ready');
});
test('only what is true tonight: no timer, no choosing, voting games only, alone, switched off', () => {
  const go = (e, s = {}) => { e.setSettings({ journey: false, ...s }); e.startEvening(); return sh(e) ? parts(e) : null; };
  assert.deepEqual(go(mk()), [1, 2, 3, 5]); assert.deepEqual(go(mk(), { timeMode: 'off' }), [1, 3, 5]); assert.deepEqual(go(mk(['game-quip', 'game-map', 'game-draw'])), [1, 5]); assert.deepEqual(go(mk(['game-gk'], 1)), [1, 2, 3]); assert.equal(go(mk(), { guide: false }), null);
  const e = mk(['game-gk', 'game-first']); e.startEvening(); e.nextStep(); assert.deepEqual(parts(e), [1, 2, 3, 5], 'the reins are explained when they come'); const f = mk(); f.setSettings({ guide: false }); f.startEvening(); f.nextStep(); assert.ok(!sh(f));
});
test('the program was closed while George explained: straight to the first game', () => { const e = mk(); e.startEvening(); e.nextStep(); e.recover(); assert.ok(!sh(e)); assert.equal(e.g.phase, 'intro'); });
test('every sentence of the film has its time and every part its picture', () => {
  const T = require('../public/george-times.json'), X = require('../lib/show-lines.json'), src = fs.readFileSync(path.join(__dirname, '../public/js/scenes.js'), 'utf8'), split = s => s.match(/[^.!?…]+[.!?…]+["”“]?/g).length;
  for (let n = 1; n <= 5; n++) { const id = 'x-guide-' + n; assert.ok(src.includes(`'guide-${n}'(d)`)); for (const t of X[id]) assert.equal(split(t), T[id].length - 1, id + t); }
});
test('before a game George mentions speed only when it does not count', () => {
  const G = require('../public/george.json'); assert.equal(G._fast, undefined); const e = mk(GAMES.map(g => g.id)), pace = id => { const pl = e.lib.playlists.find(p => p.id === id); return e.pace({ itemIds: pl.itemIds }); };
  for (const id of ['game-gk', 'game-write', 'game-knew', 'game-first', 'game-blur', 'game-emoji', 'game-outline', 'game-map', 'game-timeline', 'game-countries', 'game-darts']) assert.equal(pace(id), '', id);
  for (const id of ['game-hilo', 'game-quip', 'game-cards', 'game-draw', 'game-art', 'game-majority']) assert.equal(pace(id), 'slow', id);
  for (const id of ['game-map', 'game-timeline']) assert.match(G[id][0], /(fast does not help|Speed does not count)/); for (const [k, v] of Object.entries(G)) if (/^game-/.test(k) && k !== 'game-timeline') assert.ok(!/faster the|more points/.test(v[0]), k); assert.ok(fs.existsSync(path.join(__dirname, '../public/voice/_slow.mp3')));
});
test('the party games rest: not in a new library, taken out of an old one, also from tonight\'s programme; the folder goes away only when it is empty', () => {
  assert.deepEqual(RESTING, ['game-chairs', 'game-light', 'game-croc', 'game-stop']); const gone = L => assert.ok(!L.some(x => RESTING.includes(x.id) || /^(pc|pl|pt|c)-\d+$/.test(x.id))); gone(GAMES); gone(ITEMS); assert.equal(GAMES.length, 31);
  const e = mk(); e.lib.playlists.push({ id: 'game-croc', name: 'Bad tooth', itemIds: ['pt-1'] }); e.lib.items.push({ id: 'pt-1', kind: 'party', party: 'croc', title: 'x' }); e.startEvening(); e.g.evening.queue.push({ key: 'g9:game-croc', playlistId: 'game-croc', name: 'x', itemIds: ['pt-1'] }); e.syncSeed(); gone(e.lib.playlists); gone(e.lib.items); assert.ok(!e.g.evening.queue.some(q => q.playlistId === 'game-croc')); assert.equal(e.g.evening.queue.length, 3);
  const d = tmp(), c = path.join(d, songs.CHAIRS); songs.ensureChairs(c); fs.writeFileSync(path.join(d, 'PUT SONGS HERE.txt'), 'a\r\n  Musical chairs        -> music\r\nb\r\n'); songs.dropChairs(c); assert.ok(!fs.existsSync(c)); assert.equal(fs.readFileSync(path.join(d, 'PUT SONGS HERE.txt'), 'utf8'), 'a\r\nb\r\n');
  songs.ensureChairs(c); fs.writeFileSync(path.join(c, 'x.mp3'), 'x'); songs.dropChairs(c); assert.ok(fs.existsSync(path.join(c, 'x.mp3')), 'own songs are never deleted'); songs.dropChairs(path.join(d, 'nothing'));
});
