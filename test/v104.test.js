'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { ITEMS } = require('../lib/seed'), T = require('../lib/trivia-translated.json');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn104-'))), () => {}); e.syncSeed(); if (!e.lib.playlists.length) e.loadStarterPack(); return e; };
const gk = e => e.lib.playlists.find(p => p.id === 'game-gk'), ids = (e, l) => e.availableIds(gk(e), l);
test('translated questions: four different answers, the right one stays the right one', () => {
  const by = new Map(ITEMS.map(i => [i.id, i])); assert.ok(Object.keys(T).length > 1300);
  for (const [id, L] of Object.entries(T)) { const i = by.get(id); assert.ok(i, id); assert.deepEqual(i.langs, ['en', ...Object.keys(L)]); for (const [l, t] of Object.entries(L)) { assert.equal(t.length, 5, id); assert.ok(t.every(x => x && x.trim() === x), id); assert.equal(i.i18n[l].options[i.correctIndex], t[1]); assert.ok(t[0].length < 140, id); } }
});
test('no question is there twice in German or Swedish', () => {
  const e = mk(); for (const l of ['de', 'sv']) { const seen = new Set(); for (const id of ids(e, l)) { const p = e.localize(e.item(id), l).prompt.toLowerCase(); assert.ok(!seen.has(p), l + ' ' + p); seen.add(p); } }
});
test('German: own collection, translated or both; the shared questions are always in', () => {
  const e = mk(); e.g.settings.lang = 'de'; assert.equal(e.g.settings.deQuestions, undefined); const all = ids(e), c = viewFor(e, 'host', {}, {}).deCounts; assert.equal(all.length, c.both);
  const shared = all.filter(id => /^(gq|to)-/.test(id)).length; assert.ok(shared > 300);
  e.setSettings({ deQuestions: 'own' }); const own = ids(e); assert.equal(own.length, c.own); assert.ok(own.every(id => /^(tq-de|gq|to)-/.test(id)));
  e.setSettings({ deQuestions: 'translated' }); const tr = ids(e); assert.equal(tr.length, c.translated); assert.ok(tr.every(id => /^(tq-en|tx|gq|to)-/.test(id))); assert.equal(own.length + tr.length - shared, c.both);
  assert.ok(e.availableIds(e.lib.playlists.find(p => p.id === 'game-anagram')).length > 200, 'other games stay as they are');
  const n = ids(e, 'en').length; e.setSettings({ deQuestions: 'own' }); assert.equal(ids(e, 'en').length, n); e.setSettings({ deQuestions: 'nonsense' }); assert.equal(e.g.settings.deQuestions, 'both'); assert.equal(viewFor(e, 'host', {}, {}).settings.deQuestions, 'both'); e.g.settings.lang = 'sv'; assert.equal(viewFor(e, 'host', {}, {}).deCounts, undefined);
});
test('a translated question is played in the language of the game and counts as played in all', () => {
  const e = mk(), id = Object.keys(T).find(k => T[k].de && T[k].sv); for (const l of ['de', 'sv']) { e.g.settings.lang = l; e.g.round = null; e.g.phase = 'lobby'; e.loadItem(id); assert.equal(e.g.round.prompt, T[id][l][0]); assert.equal(e.g.round.options[e.g.round.correctIndex], T[id][l][1]); }
  (e.lib.played ||= {})[id] = 1; for (const l of ['en', 'de', 'sv']) assert.ok(!ids(e, l).includes(id));
});
test('an older library gets the translations once; a question the host has changed stays English', () => {
  const e = mk(), [a, b] = Object.keys(T).filter(k => T[k].de), n = e.lib.items.length; for (const i of e.lib.items) if (T[i.id]) { i.langs = ['en']; delete i.i18n; } e.item(b).options = ['1', '2', '3', '4']; e.lib.contentV19 = false; e.syncSeed();
  assert.equal(e.lib.items.length, n); assert.equal(e.item(a).i18n.de.prompt, T[a].de[0]); assert.deepEqual(e.item(b).langs, ['en']); assert.ok(!e.item(b).i18n); assert.ok(e.itemAvailable(e.item(a), 'de') && !e.itemAvailable(e.item(b), 'de'));
});
