'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const P = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const { GAMES } = require('../lib/seed'), { Store } = require('../lib/store'), { Engine } = require('../lib/engine');

test('the "?" button does not share a class with the question on the TV', () => {
  assert.ok(P('js/display.js').includes("'tv-prompt ask'"));
  assert.ok(!/(^|[}\s,>])\.ask[.:{ ,]/m.test(P('styles.css')), 'styles.css must not style .ask: that is the question on the TV');
  assert.ok(!P('js/about.js').includes("'ask'"));
});
test('no rule text says that a wrong answer locks you out', () => {
  for (const g of GAMES.filter(x => x.id !== 'game-flyover')) for (const t of [g.hostNote, g.i18n?.de?.hostNote, g.i18n?.sv?.hostNote]) assert.doesNotMatch(t || '', /locks you out|sperrt|låser/, g.id);
});
test('old libraries get the corrected texts, own rules are kept', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'gn53-')), e = new Engine(new Store(dir), () => {});
  const gk = e.lib.playlists.find(p => p.id === 'game-gk'); gk.hostNote = 'a wrong answer locks you out.'; gk.rules = 'My own rules'; e.lib.contentV14 = false; e.syncSeed();
  const now = e.lib.playlists.find(p => p.id === 'game-gk');
  assert.match(now.hostNote, /last one counts/); assert.equal(now.rules, 'My own rules'); assert.equal(e.ownRules(now), true);
  assert.equal(e.ownRules(e.lib.playlists.find(p => p.id === 'game-quip')), false);
});
test('funniest answer and drawings: everybody picks three', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'gn53-')), e = new Engine(new Store(dir), () => {});
  for (const [n, want] of [[1, 1], [2, 2], [3, 3], [9, 3]]) assert.equal(e.votesNeeded({}, n), want);
});
