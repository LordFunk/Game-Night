// Test players that play like people: different characters, sensible mistakes, done 3 seconds after the last real player.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine');
const mk = (lang = 'en', n = 6) => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-bot-'))), () => {}); e.syncSeed(); e.g.settings.lang = lang; e.addBots(n); const h = e.join({ name: 'Nina' }); e.g.players.find(p => p.id === h.playerId).connected = true; return { e, me: h.playerId }; };
const wait = ms => new Promise(r => setTimeout(r, ms)), bots = e => e.g.players.filter(p => p.bot);
// plays a round without waiting: [player, seconds, answer]
const quick = (e, id) => { e.g.phase = 'lobby'; e.g.round = null; e.loadItem(id); e.updateRound({ countdownSec: 0 }); const jobs = [], out = []; e.botJob = (ms, run, extra) => jobs.push({ ms, run, extra }); e.hurryBots = () => {}; e.startRound(); const real = Date.now, t0 = real(), sub = e.submitAnswer; let at; e.submitAnswer = (p, a) => out.push([p, at / 1000, a]); try { for (const j of jobs.sort((a, b) => a.ms - b.ms)) { at = j.ms; Date.now = () => t0 + at; j.run(); } } finally { Date.now = real; } delete e.submitAnswer; delete e.botJob; delete e.hurryBots; void sub; return out; };

test('every test player has an own name, look and character', () => {
  const { e } = mk('en', 12); const b = bots(e); assert.equal(b.length, 12); assert.equal(new Set(b.map(p => p.name)).size, 12); assert.ok(!b.some(p => /^Bot /.test(p.name)));
  const s = b.map(p => p.mind.skill); assert.ok(Math.max(...s) - Math.min(...s) > 0.15); const j = e.join({ name: b[0].name }); assert.ok(!j.rejoined); assert.equal(new Set(e.g.players.map(p => p.name)).size, 14, 'a real person gets the name');
});
test('easy questions are known by most, hard ones by few; nobody is perfect; answers take a natural time', () => {
  const { e } = mk('en', 8); const run = lv => { let ok = 0, n = 0; const secs = []; const its = e.lib.items.filter(i => i.level === lv && (!i.langs || i.langs.includes('en'))).slice(0, 70); for (const it of its) { const last = new Map(quick(e, it.id).map(x => [x[0], x])); for (const [, s, a] of last.values()) { n++; secs.push(s); ok += a.optionIndex === e.g.round.correctIndex; } } secs.sort((a, b) => a - b); return { p: ok / n, first: secs[0], mid: secs[n >> 1] }; };
  const a = run(1), c = run(3); assert.ok(a.p > 0.68 && a.p < 0.97, 'easy ' + a.p); assert.ok(c.p > 0.25 && c.p < 0.68, 'hard ' + c.p); assert.ok(a.first > 1 && a.mid > 3 && a.mid < 9.5, JSON.stringify(a));
});
test('written answers: never something the host has to decide about, wrong ones make sense', () => {
  for (const lang of ['en', 'de', 'sv']) { const { e } = mk(lang); let seen = 0, right = 0; for (const it of e.lib.items.filter(i => i.kind === 'text' && !i.outline && i.outline !== 0 && (!i.langs || i.langs.includes(lang))).filter((x, i) => i % 9 === 0)) for (const [, , a] of quick(e, it.id)) { const s = e.judgeText(a.text, e.g.round).status; assert.notEqual(s, 'review', a.text + ' / ' + it.title); seen++; right += s === 'correct'; } assert.ok(right / seen > 0.35 && right / seen < 0.85, lang + right / seen); }
});
test('funny answers, invented titles and drawings: a fitting one for everybody, no doubles in a round', () => {
  for (const lang of ['en', 'de', 'sv']) { const { e } = mk(lang, 8); for (const k of ['q-', 'fb-', 'art-']) for (const it of e.lib.items.filter(i => i.id.startsWith(k)).filter((x, i) => i % 7 === 0)) { const t = quick(e, it.id).map(x => x[2].text); assert.equal(t.length, 8); assert.ok(t.every(x => x && x.length > 1 && !/undefined|\|/.test(x)), it.id); assert.equal(new Set(t.map(x => x.toLowerCase())).size, 8, it.id + t.join('/')); } }
  const { e } = mk(); for (const it of e.lib.items.filter(i => i.draw)) for (const [, , a] of quick(e, it.id)) assert.match(a.image, /^data:image\/svg\+xml;base64,/);
  const d = Buffer.from(require('../lib/bots/draw').draw('A cow on the moon', 'mono', { skill: 0.9 }).split(',')[1], 'base64').toString(); assert.ok(!/#e5484d/.test(d));
});
test('everybody is done within 3 seconds after the last real player, also with votes; bots that do not know the country give up', async () => {
  for (const id of ['co-RW', 'l-eu', 'q-6', 'dr-6', 'art-006', 'tl-6']) {
    const { e, me } = mk('en', 5); e.setSettings({ changeGraceSec: 0, autoRevealSec: 0 }); e.loadItem(id); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; await wait(400); assert.equal(e.g.phase, 'playing');
    const mine = { text: { text: r.answer }, list: { items: ['Sweden'] }, quip: r.draw ? { image: 'data:image/png;base64,AAAA' } : { text: 'hello there' }, bluff: { text: 'My own title' }, order: { order: r.order } }[r.kind]; e.submitAnswer(me, mine); await wait(3000); assert.equal(e.g.phase, 'closed', id);
    if (r.bluff) { e.bluffVote(me, { id: r.bluff.opts.find(o => o.truth).id }); await wait(2900); assert.equal(Object.keys(r.bluff.votes).length, 6); }
    e.clearBots();
  }
});
test('higher or lower: with the last real pick everybody has picked within 3 seconds', async () => {
  const { e, me } = mk('en', 5); e.loadItem(e.lib.items.find(i => i.kind === 'hilo').id); e.updateRound({ countdownSec: 0 }); e.startRound(); const h = e.g.round.hilo; await wait(250); e.tick(); e.submitAnswer(me, { up: true }); await wait(2700); assert.equal(Object.keys(h.picks[0]).length, 6); e.clearBots();
});
test('bots send emojis and vote for the best game', () => {
  const { e } = mk('en', 6); const fx = []; e.onFx = m => fx.push(m); const st = global.setTimeout; try { global.setTimeout = f => { f(); return {}; }; e.g.phase = 'revealed'; e.g.round = { kind: 'choice', answers: [] }; for (const p of bots(e)) p.mind.chatty = 1; e.botsReact(); } finally { global.setTimeout = st; } assert.ok(fx.length >= 6 && fx.every(x => x.fx === 'react' && x.e));
});
