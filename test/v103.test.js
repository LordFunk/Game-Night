'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { PAIRS, parse } = require('../lib/lists'), { ITEMS } = require('../lib/seed');
const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn103-'))), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
const load = (id, lang) => { e.g.settings.lang = lang; e.g.phase = 'lobby'; e.g.round = null; e.loadItem(id); return e.g.round; }, st = (words, r) => e.checkList(words, r).map(x => x.status);
test('lists: a word counts in every language, the same thing only once', () => {
  assert.deepEqual(st(['Earth', 'Jorden', 'Merkurius', 'Merkur', 'Saturnus', 'Pluto'], load('l-11', 'en')), ['correct', 'duplicate', 'correct', 'duplicate', 'correct', 'incorrect']);
  assert.deepEqual(st(['Grand danois', 'Great Dane', 'Tax', 'Jämthund'], load('l-245', 'de')), ['correct', 'duplicate', 'correct', 'correct']);
  assert.deepEqual(st(['Z', 'Y'], load('l-174', 'de')), ['correct', 'incorrect']);   // the German keyboard stays German
  const r = load('l-245', 'en'), v = viewFor(e, 'host', {}, {}); assert.equal(v.round.listSize, parse(ITEMS.find(i => i.id === 'l-245').answer).length); assert.ok(!r.answer.includes('Jämthund'));
});
test('lists: every stored word is accepted in every language of the game', () => {
  for (const it of ITEMS.filter(i => i.kind === 'list' && !i.retired && !i.country && i.id !== 'l-174')) for (const lang of ['en', 'de', 'sv']) { const r = load(it.id, lang); for (const a of [it.answer, it.i18n.de.answer, it.i18n.sv.answer]) for (const x of parse(a)) { const res = [x.main, ...x.alts].map(w => e.checkList([w], r)[0]); assert.ok(res.every(q => q.status === 'correct' && q.k === res[0].k), `${lang} ${it.id} ${x.main}`); } }
});
test('lists: the pairs name words that are really in the lists', () => {
  for (const [id, rows] of Object.entries(PAIRS)) { const i = ITEMS.find(x => x.id === id), W = [i.answer, i.i18n.de.answer, i.i18n.sv.answer].map(a => parse(a).map(x => x.main)); for (const row of rows.split('|')) row.split('=').forEach((w, k) => assert.ok(!w || W[k].includes(w), id + ' ' + w)); }
});
