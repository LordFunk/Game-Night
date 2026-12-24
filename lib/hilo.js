// Higher or lower: chains of things with a number. The numbers come from the World Bank (countries) and tools/data/hilo.txt (everything else).
const BASE = require('./hilo.json'), LANG = { en: 0, de: 1, sv: 2 };
// Every country topic exists four times: the whole world, only Europe, only Asia and Oceania, only Africa and the Americas.
const EUROPE = 'SE NO DK FI IS DE PL NL BE FR ES PT GB IE IT CH AT CZ HU HR GR BG RO UA RU TR EE LT LU RS'.split(' '), SOUTHWEST = 'US CA MX CU BR AR CL PE CO JM EG MA TN NG KE ZA ET GH MG SA'.split(' ');
const REGION = { eu: { name: ['Europe', 'Europa', 'Europa'], has: cc => EUROPE.includes(cc) }, as: { name: ['Asia & Oceania', 'Asien & Ozeanien', 'Asien och Oceanien'], has: cc => !EUROPE.includes(cc) && (!SOUTHWEST.includes(cc) || cc === 'SA') }, am: { name: ['Africa & the Americas', 'Afrika & Amerika', 'Afrika och Amerika'], has: cc => SOUTHWEST.includes(cc) && cc !== 'SA' } };
const SETS = [...BASE, ...Object.keys(REGION).flatMap(r => BASE.filter(s => s.land).map(s => ({ ...s, id: s.id + '-' + r, base: s.id, region: r, land: s.land.filter(([cc]) => REGION[r].has(cc)) })))].filter(s => !s.region || (s.land.length >= 14 && reach(s) >= 7));
// how long the chain gets, tried from every start in a fixed order: sets that are too short are left out
function reach(s) { const vals = s.land.map(x => x[1]); let best = 0; for (let a = 0; a < vals.length; a++) { const left = vals.map((v, i) => [v, i]).filter(([, i]) => i !== a); let prev = vals[a], n = 1; for (;;) { const k = left.findIndex(([v]) => fair(s, vals, prev, v, n)); if (k < 0) break; prev = left.splice(k, 1)[0][0]; n++; } best = Math.max(best, n); } return best; }
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// far enough apart to be fair; the first steps are easier than the last ones
function fair(set, vals, a, b, step) {
  const lo = Math.min(a, b), hi = Math.max(a, b), min = Math.min(...vals), max = Math.max(...vals), t = Math.min(1, step / 8);
  return max / min < 4 ? hi - lo >= (max - min) * (0.16 - 0.09 * t) : hi / lo >= 1.7 - 0.45 * t;
}
function chain(id, lang, steps = 10) {
  const s = SETS.find(x => x.id === id); if (!s) return null; const l = LANG[lang] || 0;
  const all = s.land ? s.land.map(([cc, v]) => ({ cc, v })) : s.things.map(([e, t, v]) => ({ e, name: t[l], v })), vals = all.map(x => x.v);
  let best = [];
  for (let tries = 0; tries < 60 && best.length < steps + 1; tries++) {
    const left = shuffle(all), out = [left.pop()];
    while (out.length < steps + 1) {
      const prev = out[out.length - 1].v, k = left.findIndex(x => fair(s, vals, prev, x.v, out.length)); if (k < 0) break;
      out.push(left.splice(k, 1)[0]);
    }
    if (out.length > best.length) best = out;
  }
  return { icon: s.icon, q: topic(s, l), u: s.u[l], d: s.d, y: s.y || null, items: best };
}
// Only the subject, never half a question ("People per km²: does it have more?" was read as "more people").
const TOPIC = { sp_pop_totl: ['Population', 'Einwohnerzahl', 'Antal invånare'], en_pop_dnst: ['Population density (how many people live on one km²)', 'Bevölkerungsdichte (wie viele Menschen auf einem km² leben)', 'Befolkningstäthet (hur många som bor på en km²)'] };
const topic = (s, l) => (TOPIC[s.base || s.id]?.[l] || s.q[l].split(':')[0]) + (s.region ? ' – ' + REGION[s.region].name[l] : '');
// The first country is shown alone for SHOW_MS, then the question about the second one appears.
const FIRST_MS = 14500, NEXT_MS = 11000;
module.exports = { topic, FIRST_MS, NEXT_MS, SETS, chain, fair };
