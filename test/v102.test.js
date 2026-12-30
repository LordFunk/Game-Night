'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gn102-'));
const mk = (ms = 4000) => { const e = new Engine(new Store(tmp()), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack(); e.recording = () => (ms ? { url: '/x.mp3', ms } : null); e.g.players.length || e.join?.({ name: 'Anna' }); if (!e.g.players.length) e.addBots(1); e.clearBots?.(); return e; };
const first = (e, g) => e.lib.playlists.find(p => p.id === g).itemIds.find(id => e.itemAvailable(e.item(id), 'en')), start = (e, g) => { e.loadItem(first(e, g)); e.startRound({ byHost: true }); e.clearBots?.(); return e.g.round; }, me = e => e.g.players[0].id;

test('George reads: the start of the clock moves back by the length of the recording, nobody can answer before', () => {
  const e = mk(), t = Date.now(), r = start(e, 'game-gk'); assert.ok(Math.abs(r.startAt - t - 6250) < 60); assert.deepEqual(r.read, { url: '/x.mp3', from: -4250, to: 0 }); assert.equal(viewFor(e, 'player', { playerId: me(e) }, {}).round.read.from, -4250);
  assert.throws(() => e.submitAnswer(me(e), { optionIndex: 0 }, r.startAt - 10), /countdown/); assert.ok(e.submitAnswer(me(e), { optionIndex: 0 }, r.startAt + 10)); assert.ok(r.answers[0].elapsedMs < 50);
});
test('without George everything starts together: switched off, other language, no recording, narrator off', () => {
  for (const f of [e => e.setSettings({ readQuestions: false }), e => e.setSettings({ narrator: 'off' }), e => { e.recording = () => null; }]) { const e = mk(); f(e); const t = Date.now(), r = start(e, 'game-gk'); assert.equal(r.read, null); assert.ok(Math.abs(r.startAt - t - 2000) < 60); }
  const e = mk(); e.setSettings({ lang: 'de' }); assert.equal(e.readingFor({ kind: 'choice', prompt: 'x' }), null);
});
test('switched off while he reads: answers and clock start at once, also in Higher or lower', () => {
  for (const g of ['game-gk', 'game-hilo']) { const e = mk(), r = start(e, g), until = r.hilo?.until, s0 = r.startAt; r.startAt -= 4000; if (until) r.hilo.until -= 4000;   // two seconds of the reading are over
    e.setSettings({ readQuestions: false }); assert.equal(r.read, null); assert.ok(Math.abs(r.startAt - Date.now()) < 60, g); if (until) assert.equal(r.hilo.until - r.startAt, until - s0); }
  const e = mk(), r = start(e, 'game-gk'); e.setSettings({ readQuestions: false }); assert.ok(Math.abs(r.startAt - Date.now() - 2000) < 60);   // still in the countdown: that stays
  const a = r.startAt; e.setSettings({ readQuestions: true }); assert.equal(r.startAt, a);
});
test('blink quiz: first the picture, then George, then the answers; the full time is left', () => {
  const e = mk(), it = e.item(first(e, 'game-flash')); e.loadItem(it.id); const lim = e.g.round.scoring.timeLimitSec, fl = e.g.round.flashSec; e.startRound({ byHost: true }); e.clearBots?.(); const r = e.g.round;
  assert.equal(e.openMs(r), fl * 1000 + 4450); assert.equal(r.scoring.timeLimitSec, lim + 4.45); assert.throws(() => e.submitAnswer(me(e), { optionIndex: 0 }, r.startAt + fl * 1000 + 3000), /countdown/); assert.ok(e.submitAnswer(me(e), { optionIndex: 0 }, r.startAt + e.openMs(r) + 5));
});
test('a break while George reads: afterwards the same time is left', () => {
  const e = mk(), r = start(e, 'game-gk'), a = r.startAt; e.pauseRound(); r.pausedAt -= 3000; const left = a - r.pausedAt; e.resumeRound(); assert.ok(Math.abs(r.startAt - Date.now() - left) < 60); assert.equal(r.pausedTotalMs, 0);
});
test('every English question has a recording', () => {
  const { recording } = require('../lib/reading'), want = require('../tools/questions'), index = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/voice/q/index.json'), 'utf8')), missing = Object.keys(want).filter(k => !index[k]);
  assert.equal(missing.length, 0, missing.slice(0, 5).map(k => want[k]).join(' | ')); assert.ok(recording('Which is the longest river in Europe?').ms > 1000); assert.equal(recording('My own question?'), null);
  for (const k of Object.keys(index)) assert.ok(fs.existsSync(path.join(__dirname, '../public/voice/q', k + '.mp3')), k);
});
test('George only reads the games where every question is a new sentence', () => {
  const { recording } = require('../lib/reading'), e = mk(); e.recording = recording;
  for (const p of e.lib.playlists) { const id = first(e, p.id); if (!id || ['manual', 'party', 'reaction'].includes(e.item(id).kind)) continue; e.g.phase = 'lobby'; e.g.round = null; e.loadItem(id); assert.equal(!!e.readingFor(e.g.round), ['gk', 'write', 'knew', 'map', 'quip', 'draw', 'cards'].includes(p.id.slice(5)), p.id); }
  assert.equal(recording('Which song is this?'), null); assert.ok(recording('Which country won the 2018 FIFA World Cup hosted in Russia?'));
});
