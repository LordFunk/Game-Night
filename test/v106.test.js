'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { PHOTOS, CATEGORIES, creditOf, idOf } = require('../lib/pictures');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn106-'))), () => {}); e.syncSeed(); return e; }, blur = e => e.lib.playlists.find(p => p.id === 'game-blur');
test('330 photos are part of the game, each with a photographer, a licence and its page', () => {
  assert.equal(PHOTOS.length, 330); const dir = path.join(__dirname, '../public/photos'); assert.deepEqual(fs.readdirSync(dir).sort(), PHOTOS.map(p => p.file).sort());
  for (const p of PHOTOS) { assert.ok(p.by.trim() && !/unknown|https?:|\btalk\b/i.test(p.by), p.key); assert.match(p.lic, /^(CC0|Public domain|Free Art License|CC BY(-SA)? \d\.\d( [a-z]{2})?)$/, p.key); assert.ok(p.licUrl || p.lic === 'Public domain', p.key); assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/); assert.ok(CATEGORIES[p.cat].list.some(e => e[0] === p.key), p.key); }
  const all = Object.values(CATEGORIES).flatMap(c => c.list); assert.equal(new Set(all.map(a => idOf(a[0]))).size, all.length); for (const a of all) assert.ok(a.length === 4 && a.every(Boolean));
});
test('every photo is a question in three languages; the photographer comes only with the answer', () => {
  const e = mk(); assert.equal(blur(e).itemIds.length, 330);
  for (const id of blur(e).itemIds) for (const l of ['en', 'de', 'sv']) { const it = e.localize(e.item(id), l); assert.equal(new Set(it.options).size, 4, id + l); assert.equal(it.options[it.correctIndex], it.title); }
  e.join({ name: 'Anna' }); e.loadItem('pic-lion'); const v = r => viewFor(e, r, {}, {}).round; assert.ok(!JSON.stringify([v('display'), v('player')]).includes('Giles Laurent'));
  e.updateRound({ countdownSec: 0 }); e.startRound(); assert.match(v('display').mediaUrl, /^\/photos\/[\da-f]{10}\.jpg$/); assert.ok(!JSON.stringify(v('display')).includes('Giles Laurent')); e.closeRound(); if (e.g.phase !== 'revealed') e.revealRound(); assert.equal(v('display').explanation, '📷 Giles Laurent · CC BY-SA 4.0');
});
test('an older library with downloaded pictures: same questions, played marks stay, no doubles, deleted ones stay deleted', () => {
  const e = mk(), lib = e.lib, a = e.item('pic-lion'), b = e.item('pic-pizza'), opt = [...a.options];
  const old = (it, name) => { delete it.photo; it.mediaId = 'm-' + it.id; it.explanation = 'Picture: Wikipedia — x'; lib.media.push({ id: it.mediaId, url: '/uploads/x.jpg', type: 'image', name }); };
  old(a, 'Lion'); old(b, 'my own.jpg'); lib.played = { 'pic-lion': 5 }; lib.items.push({ ...e.item('pic-paris'), id: 'pic-burj-al-arab' }); blur(e).itemIds.push('pic-burj-al-arab'); e.deleteItem('pic-sushi'); { const w = e.item('pic-gray-wolf'); w.id = 'pic-wolf'; blur(e).itemIds = blur(e).itemIds.map(x => x === 'pic-gray-wolf' ? 'pic-wolf' : x); old(w, w.title); } e.syncSeed(); e.loadStarterPack(); e.syncSeed();
  assert.equal(e.item('pic-lion').photo, PHOTOS.find(p => p.key === 'Lion').file); assert.equal(e.item('pic-lion').explanation, creditOf(PHOTOS.find(p => p.key === 'Lion'))); assert.deepEqual(e.item('pic-lion').options, opt); assert.equal(lib.played['pic-lion'], 5); assert.ok(!lib.media.some(m => m.id === 'm-pic-lion'));
  assert.equal(e.item('pic-pizza').mediaId, 'm-pic-pizza', 'an own picture stays'); assert.ok(!e.item('pic-burj-al-arab') && !e.item('pic-sushi')); assert.equal(blur(e).itemIds.length, 329); assert.equal(new Set(blur(e).itemIds).size, 329);
  assert.ok(e.item('pic-wolf').photo && !e.item('pic-gray-wolf'), 'stored under another name');
  e.saveItem({ ...e.item('pic-lion'), title: 'King' }); assert.ok(e.item('pic-lion').photo, 'editing keeps the photo');
});
