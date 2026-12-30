'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { parse } = require('../lib/lists'), { ITEMS } = require('../lib/seed');
const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn103-'))), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack();
const load = (id, lang) => { e.g.settings.lang = lang; e.g.phase = 'lobby'; e.g.round = null; e.loadItem(id); return e.g.round; }, st = (words, r) => e.checkList(words, r).map(x => x.status);
test('lists: only the language of the game counts, the same thing only once', () => {
  assert.deepEqual(st(['Earth', 'Jorden', 'Mercury', 'mercury ', 'Merkur', 'Saturnus', 'Pluto'], load('l-11', 'en')), ['correct', 'incorrect', 'correct', 'incorrect', 'incorrect', 'incorrect']);
  assert.deepEqual(st(['Jorden', 'Earth', 'Saturnus'], load('l-11', 'sv')), ['correct', 'incorrect', 'correct']);
  assert.deepEqual(st(['Z', 'Y'], load('l-174', 'de')), ['correct', 'incorrect']);   // the German keyboard stays German
  const v = viewFor(e, 'host', {}, {}); assert.equal(v.round.listSize, undefined);
});
test('lists: countries need the name in the language of the game, typing mistakes and usual short names are fine', () => {
  const D = l => load('l-37', l), one = (w, r) => e.checkList([w], r)[0].status;
  let r = D('en'); assert.deepEqual(['Denmark', 'denmrak', 'Dänemark', 'Danmark', 'Deutschland', 'Germany'].map(w => one(w, r)), ['correct', 'correct', 'incorrect', 'incorrect', 'incorrect', 'incorrect']);
  r = D('de'); assert.deepEqual(['Deutschland', 'Dänemark', 'Daenemark', 'Denmark', 'Germany'].map(w => one(w, r)), ['correct', 'correct', 'correct', 'incorrect', 'incorrect']);
  r = D('sv'); assert.deepEqual(['Danmark', 'Deutschland', 'Tyskland'].map(w => one(w, r)), ['correct', 'incorrect', 'incorrect']);
  const { namesIn } = require('../lib/lists'); assert.ok(namesIn('US', 'en').includes('America')); assert.ok(!namesIn('US', 'en').includes('Vereinigte Staaten')); assert.ok(namesIn('GB', 'de').includes('England'));
});
test('lists: every stored word is accepted in its own language', () => {
  for (const it of ITEMS.filter(i => i.kind === 'list' && !i.retired)) for (const lang of ['en', 'de', 'sv']) { const r = load(it.id, lang), a = lang === 'en' ? it.answer : it.i18n[lang].answer; for (const x of parse(a)) { const res = [x.main, ...x.alts].map(w => e.checkList([w], r)[0]); assert.ok(res.every(q => q.status === 'correct' && q.k === res[0].k), `${lang} ${it.id} ${x.main}`); } }
});
