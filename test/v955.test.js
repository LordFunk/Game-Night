'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { US_UK, isUsUk } = require('../lib/us-uk'), { ITEMS } = require('../lib/seed');
const mk = () => { const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn55-'))), () => {}); e.syncSeed(); return e; };

test('USA/UK box: in the box means not played; one can come back, or all of them', () => {
  const ids = new Set(ITEMS.map(i => i.id)); assert.ok(US_UK.length > 80); assert.equal(new Set(US_UK).size, US_UK.length); assert.ok(US_UK.every(i => ids.has(i)), 'every id exists');
  const e = mk(), gk = e.lib.playlists.find(p => p.id === 'game-gk'), n = e.availableIds(gk).length; assert.equal(Object.keys(e.lib.usuk).length, US_UK.length); assert.ok(!e.availableIds(gk).includes('tq-en-272'));
  e.setSettings({ usuk: true }); assert.ok(e.availableIds(gk).includes('tq-en-272')); assert.ok(e.availableIds(gk).length > n); e.setSettings({ usuk: false });
  e.usukItem({ itemId: 'tq-en-272', off: true }); assert.equal(e.availableIds(gk).length, n + 1); e.syncSeed(); assert.ok(e.availableIds(gk).includes('tq-en-272'), 'an update does not put it back'); e.usukItem({ itemId: 'tq-en-272' }); assert.equal(e.availableIds(gk).length, n);
  const v = viewFor(e, 'host', {}, {}); assert.equal(v.usukBox.length, US_UK.length); assert.match(v.usukBox.find(x => x.id === 'tq-en-272').about, /Bill Clinton/); e.join({ name: 'A' }); assert.equal(viewFor(e, 'player', { playerId: e.g.players[0].id }, {}).usukBox, undefined);
  assert.equal(viewFor(e, 'display', {}, {}).usukBox, undefined);
});
test('an old library gets the box, also with a running evening', () => {
  const e = mk(); e.lib.contentV16 = false; e.lib.usuk = undefined; e.join({ name: 'A' }); e.join({ name: 'B' }); e.configureGame({ id: 'game-gk', roundsToPlay: 5 }); e.startEvening({ gameIds: ['game-gk'] }); e.g.evening.queue[0].itemIds[3] = 'tq-en-272';
  e.syncSeed(); assert.equal(Object.keys(e.lib.usuk).length, US_UK.length); assert.ok(!e.g.evening.queue[0].itemIds.includes('tq-en-272')); assert.equal(e.g.evening.queue[0].itemIds.length, 5);
});
test('downloads: politics and home sports of the two countries go into the box, the rest is played', () => {
  for (const q of ['Who was the 34th President of the United States?', 'Which party did British Prime Minister Harold Wilson lead?', 'Which NFL team won in 1985?', 'What is the state bird of Ohio?']) assert.ok(isUsUk(q), q);
  for (const q of ['Which planet is the largest?', 'Who painted the Mona Lisa?', 'In which city is the Eiffel Tower?', 'Which American actor played Neo in The Matrix?']) assert.ok(!isUsUk(q), q);
  const e = mk(), r = e.importTrivia([{ question: 'Who was the 34th President of the United States?', correct: 'Eisenhower', wrong: ['A', 'B', 'C'] }, { question: 'Which planet is the biggest one of all?', correct: 'Jupiter', wrong: ['Mars', 'Venus', 'Earth'] }]); assert.deepEqual([r.added, r.usuk], [2, 1]);
});
test('the laptop shows the picture: no answers on that page, a host on the phone still sees them', () => {
  const e = mk(); e.join({ name: 'A' }); e.setSettings({ hostBlind: false }); e.loadItem('gq-1'); e.updateRound({ countdownSec: 0 }); e.startRound();
  const info = { displays: 1, tvs: 0 }, phone = viewFor(e, 'host', {}, info), laptop = viewFor(e, 'host', { stage: true }, info), me = viewFor(e, 'player', { playerId: e.g.players[0].id }, info);
  assert.equal(phone.settings.hostBlind, false); assert.equal(laptop.settings.hostBlind, true); assert.equal(laptop.settings.stage, true); assert.equal(phone.round.correctIndex, e.g.round.correctIndex); assert.notEqual(laptop.round.correctIndex, e.g.round.correctIndex);
  assert.equal(me.tvs, 0); assert.equal(me.displays, 1);
});
