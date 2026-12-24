// Turns the text files in tools/data/ into lib/more.json (extra content for the word and text games):  node tools/make-more.js
const fs = require('fs'), path = require('path'), D = f => path.join(__dirname, 'data', f), C = require('../lib/seed-content');
const lines = f => fs.readFileSync(D(f), 'utf8').split('\n').filter(l => l.trim() && l[0] !== '#');
let seed = 2412; const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bad = m => { throw new Error(m); }, out = {};
const eq = (x, en) => (x === '=' ? en : x);

// Word scramble: own words per language
out.anagrams = Object.fromEntries(lines('anagrams.txt').map(l => { const [k, ...w] = l.split(' '); return [k, w]; }));
for (const [l, have] of [['en', C.ANAGRAMS], ['de', { ...require('../lib/i18n/de-a'), ...require('../lib/i18n/de-b'), ...require('../lib/i18n/de-c') }.ANAGRAMS], ['sv', { ...require('../lib/i18n/sv-a'), ...require('../lib/i18n/sv-b'), ...require('../lib/i18n/sv-c') }.ANAGRAMS]]) { const h = new Set(have.map(x => x.toLowerCase())); out.anagrams[l] = out.anagrams[l].filter(w => w.length >= 5 && !h.has(w.toLowerCase()) && h.add(w.toLowerCase())); }
// Emoji movies
out.emoji = lines('emoji.txt').map(l => { const [e, en, de, sv] = l.split('|'); if (!sv) bad(l); return [e, en, eq(de, en), eq(sv, en)]; });
// Word intruder
out.intruders = lines('intruders.txt').map(l => { const p = l.split('|'), en = p[0].split(','), t = [en, ...[1, 2].map(k => (p[k] === '=' ? en : p[k].split(',')))]; if (t.some(x => x.length !== 5 || new Set(x).size !== 5)) bad(l); return { t, why: p.length > 3 ? p.slice(3, 6) : null }; });
// Secret majority
const PREFER = ['What do you prefer?', 'Was magst du lieber?', 'Vad föredrar du?'];
out.votes = lines('votes.txt').map(l => { const p = l.replace(/^>/, '').split('|'), en = p[0].split(';'), t = [en, ...[1, 2].map(k => (p[k] === '=' ? en : p[k].split(';')))].map((x, k) => (l[0] === '>' ? [PREFER[k], ...x] : x)); if (t.some(x => x.length !== t[0].length || x.length < 3)) bad(l); return t; });
out.quips = lines('quips.txt').map(l => l.split('|'));
// Draw it!: about half of the prompts come with a rule that levels the field
{ const R = ['', 'mono', '', 'oneline', '', 'thick', '', 'twocolors']; out.draw = lines('draw.txt').map((l, i) => [...l.split('|'), R[i % 8]]); }
// Who is lying?: three true facts and one lie of the same topic
{ const rows = lines('lies.txt').map(l => { const [topic, k, ...t] = l.split('|'); if (t.length !== 3) bad(l); return { topic, k, t }; });
  const DE = { ...require('../lib/i18n/de-a'), ...require('../lib/i18n/de-b'), ...require('../lib/i18n/de-c') }.LIES, SV = { ...require('../lib/i18n/sv-a'), ...require('../lib/i18n/sv-b'), ...require('../lib/i18n/sv-c') }.LIES;
  C.LIES.forEach(([topic, a, b], i) => { rows.push({ topic, k: 'T', t: [a, DE[i][0], SV[i][0]] }, { topic, k: 'T', t: [b, DE[i][1], SV[i][1]] }); });
  const used = new Map(), words = s => new Set(s.toLowerCase().replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter(w => w.length > 3 && !/^(with|than|that|have|from|than|more|only|their|they|into|when|than|largest|first|world|same|time|years|people|there|other|another)$/.test(w)).map(w => w.replace(/s$/, '')));
  const clash = (a, b) => [...a].some(x => b.has(x));
  out.lies = shuf(rows.filter(r => r.k === 'L')).map(L => {
    const pick = [], seen = [words(L.t[0])];
    for (const T of shuf(rows.filter(r => r.k === 'T' && r.topic === L.topic)).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0))) { if (pick.length === 3) break; const w = words(T.t[0]); if (seen.some(s => clash(s, w))) continue; pick.push(T); seen.push(w); used.set(T, (used.get(T) || 0) + 1); }
    if (pick.length < 3) bad('not enough facts: ' + L.t[0]); return { topic: L.topic, t: [0, 1, 2].map(k => [...pick.map(p => p.t[k]), L.t[k]]) };
  }); }
// What came first: pairs of the same kind, some surprising ones by hand
{ const EV = lines('first.txt').map(l => { const [y, kind, ...t] = l.split('|'); return { y: Number(y), kind, t }; });
  const yr = (y, k) => (y < 0 ? `${-y} ${['BC', 'v. Chr.', 'f.Kr.'][k]}` : String(y));
  const HAND = [[1096, 'Oxford University', 'Die Universität Oxford', 'Universitetet i Oxford', 1325, 'The Aztec capital Tenochtitlan', 'Die Aztekenhauptstadt Tenochtitlán', 'Aztekernas huvudstad Tenochtitlan'], [1759, 'Guinness beer', 'Guinness-Bier', 'Ölet Guinness', 1776, 'The USA', 'Die USA', 'USA'],
    [1810, 'The tin can', 'Die Konservendose', 'Konservburken', 1855, 'The tin opener', 'Der Dosenöffner', 'Konservöppnaren'], [1823, 'The lighter', 'Das Feuerzeug', 'Cigarettändaren', 1826, 'The match', 'Das Streichholz', 'Tändstickan'],
    [1843, 'The fax machine (patent)', 'Das Faxgerät (Patent)', 'Faxen (patent)', 1876, 'The telephone', 'Das Telefon', 'Telefonen'], [1889, 'Nintendo', 'Nintendo', 'Nintendo', 1912, 'The Titanic sinks', 'Die Titanic sinkt', 'Titanic sjunker'],
    [1969, 'The first people on the Moon', 'Die ersten Menschen auf dem Mond', 'De första människorna på månen', 1972, 'The suitcase on wheels (patent)', 'Der Koffer mit Rollen (Patent)', 'Resväskan med hjul (patent)'], [1928, 'Sliced bread in the shops', 'Geschnittenes Brot im Laden', 'Skivat bröd i affären', 1930, 'The first football World Cup', 'Die erste Fußball-WM', 'Det första fotbolls-VM'],
    [1886, 'Coca-Cola', 'Coca-Cola', 'Coca-Cola', 1889, 'The Eiffel Tower', 'Der Eiffelturm', 'Eiffeltornet'], [1837, 'Tiffany & Co.', 'Tiffany & Co.', 'Tiffany & Co.', 1861, 'Italy as one country', 'Italien als ein Land', 'Italien som ett land'],
    [-2560, 'The Great Pyramid of Giza', 'Die Cheops-Pyramide', 'Cheopspyramiden', -1650, 'The last mammoths die', 'Die letzten Mammuts sterben', 'De sista mammutarna dör'], [1628, 'The warship Vasa sinks', 'Das Kriegsschiff Vasa sinkt', 'Regalskeppet Vasa sjunker', 1636, 'Harvard University', 'Die Universität Harvard', 'Universitetet Harvard'],
    [1248, 'Cologne Cathedral is started', 'Baubeginn des Kölner Doms', 'Kölnerdomen börjar byggas', 1450, 'Machu Picchu', 'Machu Picchu', 'Machu Picchu'], [1863, 'The London Underground', 'Die Londoner U-Bahn', 'Tunnelbanan i London', 1865, 'Abraham Lincoln is shot', 'Abraham Lincoln wird erschossen', 'Abraham Lincoln skjuts'],
    [1967, 'The first cash machine', 'Der erste Geldautomat', 'Den första bankomaten', 1973, 'The first call on a mobile phone', 'Der erste Anruf mit einem Handy', 'Det första samtalet med mobiltelefon']];
  const pairs = HAND.map(h => [{ y: h[0], t: h.slice(1, 4) }, { y: h[4], t: h.slice(5, 8) }]), used = new Map(), seen = new Set(), MAX = { film: 14, music: 12, tech: 12, toy: 25, brand: 30, history: 45, building: 60, person: 60, thing: 45, book: 60 };
  const NEED = 212; for (let i = 0; pairs.length < NEED && i < 200000; i++) {
    const cap = 1 + Math.floor(i / 60000), a = EV[Math.floor(rnd() * EV.length)], b = EV[Math.floor(rnd() * EV.length)], g = b.y - a.y, key = a.t[0] + '|' + b.t[0];
    if (a.kind !== b.kind || g < 3 || g > MAX[a.kind] || seen.has(key) || (used.get(a) || 0) >= cap || (used.get(b) || 0) >= cap) continue;
    seen.add(key); used.set(a, (used.get(a) || 0) + 1); used.set(b, (used.get(b) || 0) + 1); pairs.push([a, b]);
  }
  if (pairs.length < NEED) bad('first: only ' + pairs.length); out.first = shuf(pairs).map(([a, b]) => [0, 1, 2].map(k => [a.t[k], b.t[k], `${a.t[k]}: ${yr(a.y, k)} · ${b.t[k]}: ${yr(b.y, k)}`])); }
// Lists: countries (tools/make-lists.js) and other lists
{ const caps = {}; for (const l of lines('capitals.txt')) { const i = l.indexOf('|'); caps[l[0]] = l.slice(i + 1).split(';').map(x => { const [en, de, sv] = x.split('|'); return [en, de || en, sv || en]; }); }
  const other = lines('lists.txt').map(l => { const b = l.split('||').map(x => x.split('|')), ans = b.slice(0, 3).map((x, k) => (/^@cap/.test(x[2]) ? caps[x[2][4]].map(c => c[k]).join(', ') : eq(x[2], b[0][2]))); return { country: false, t: [0, 1, 2].map(k => [b[k][0], b[k][1], ans[k], b[3]?.[k] || '']) }; });
  const land = JSON.parse(fs.readFileSync(D('country-lists.json'), 'utf8')).map(o => ({ country: true, t: o.t }));
  const skip = new Set(['Neighbours of Germany', 'Neighbours of France']);
  out.lists = shuf([...land.filter(x => !skip.has(x.t[0][0])), ...other]); }
fs.writeFileSync(path.join(__dirname, '../lib/more.json'), '{\n' + Object.entries(out).map(([k, v]) => `"${k}": ` + (Array.isArray(v) ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v))).join(',\n') + '\n}\n');
for (const [k, v] of Object.entries(out)) console.log(k, Array.isArray(v) ? v.length : Object.entries(v).map(([l, w]) => l + ' ' + w.length).join(', '));
