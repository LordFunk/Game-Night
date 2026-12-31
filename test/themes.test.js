// The looks: chosen by the host, seen by TV and phones, kept for the next evening.
process.env.ALL_LOOKS = '1';   // the other looks are resting until they have their own journeys
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views'), { THEMES, DEFAULT, themeOf } = require('../lib/themes');
const PUB = path.join(__dirname, '..', 'public');
const make = () => new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-theme-'))), () => {});

test('the host picks the look; TV and phones get it; a new evening keeps it', () => {
  const e = make(), look = role => viewFor(e, role, {}, {}).settings.theme;
  assert.equal(look('display'), DEFAULT);
  e.setSettings({ theme: 'classic' });
  assert.equal(look('display'), 'classic'); assert.equal(look('host'), 'classic');
  assert.throws(() => e.setSettings({ theme: 'beer' }));
  e.newGame({}); assert.equal(look('display'), 'classic');
  assert.equal(themeOf({ theme: 'gone' }), DEFAULT);   // a look that was removed never breaks an old evening
});
test('every look has its picture, its style sheet and its texts in three languages', () => {
  const js = fs.readFileSync(path.join(PUB, 'js/themes.js'), 'utf8'), html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8'), i18n = fs.readFileSync(path.join(PUB, 'js/i18n-new.js'), 'utf8');
  const list = [...js.matchAll(/id: '(\w+)', name: '([^']+)', about: '([^']+)'/g)];
  assert.deepEqual(list.map(x => x[1]).sort(), [...THEMES].sort());
  for (const [, id, name, about] of list) {
    assert.ok(fs.existsSync(path.join(PUB, 'themes', id + '.jpg')), id + '.jpg');
    if (id !== 'classic') { assert.ok(html.includes(`/themes/${id}.css`)); assert.ok(fs.existsSync(path.join(PUB, 'themes', id + '.css'))); }
    for (const t of [name, about]) assert.ok(i18n.includes(`["${t}","`), t);
  }
});
test('style sheets only use files that exist, and never touch the plain page of the host', () => {
  for (const id of ['kit', ...THEMES.filter(x => x !== 'classic')]) {
    const css = fs.readFileSync(path.join(PUB, 'themes', id + '.css'), 'utf8');
    for (const [, u] of css.matchAll(/url\((\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(PUB, u)), u);
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\{[^}]*\}/g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/url\("[^"]*"\)/g, '');
    for (const [, sel] of bare.matchAll(/(?:^|\})\s*([^{}@]+)\{/g)) for (const part of sel.replace(/\((?:[^()]|\([^()]*\))*\)/g, '').split(',')) assert.ok(part.trim().startsWith(id === 'kit' ? 'html[data-kit]' : `html[data-theme=${id}]`), part);
  }
});
test('the server and the page agree on which looks share the frame, and all of them have a clock, a background and a picture of the night', () => {
  const js = f => fs.readFileSync(path.join(PUB, 'js', f), 'utf8'), looks = js('looks.js'), souvenir = js('souvenir.js');
  for (const id of THEMES.filter(x => !['classic', 'gatsby'].includes(x))) { assert.ok((looks.match(new RegExp(`\\b${id}:`, 'g')) || []).length >= 2, id); assert.ok(new RegExp(`^  ${id}: \\{`, 'm').test(souvenir), id); assert.ok(js('themes.js').includes(`'${id}'`), id); }
  assert.ok(fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').includes('/themes/kit.css'));
});
