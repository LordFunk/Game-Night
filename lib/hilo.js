// Higher or lower: chains of things with a number. The numbers come from the World Bank (countries) and tools/data/hilo.txt (everything else).
const SETS = require('./hilo.json'), LANG = { en: 0, de: 1, sv: 2 };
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
const topic = (s, l) => TOPIC[s.id]?.[l] || s.q[l].split(':')[0];
// The first country is shown alone for SHOW_MS, then the question about the second one appears.
const FIRST_MS = 14500, NEXT_MS = 11000;
module.exports = { topic, FIRST_MS, NEXT_MS, SETS, chain, fair };
