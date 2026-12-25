// Higher or lower: chains of things with a number. The numbers come from the World Bank (countries) and tools/data/hilo.txt (everything else).
const BASE = require('./hilo.json'), LANG = { en: 0, de: 1, sv: 2 };
const SETS = BASE;   // country topics always compare the whole world
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// far enough apart to be fair; the first steps are easier than the last ones
function fair(set, vals, a, b, step) {
  const lo = Math.min(a, b), hi = Math.max(a, b), min = Math.min(...vals), max = Math.max(...vals), t = Math.min(1, step / 8);
  return max / min < 4 ? hi - lo >= (max - min) * (0.16 - 0.09 * t) : hi / lo >= 1.7 - 0.45 * t;
}
const STEPS = 15;   // questions per round
function chain(id, lang, steps = STEPS) {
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
  return { icon: s.icon, q: topic(s, l), note: note(s, l), u: s.u[l], d: s.d, y: s.y || null, items: best };
}
// A whole question that says what is counted, and a note: total of the country, or does the size not matter? (lib/hilo-topics.js)
const { Q, NOTE } = require('./hilo-topics');
const topic = (s, l) => Q[s.id][l + 1];
const note = (s, l) => { const t = Q[s.id][0]; return { sort: t, text: NOTE[t]?.[l] || '' }; };
// The first country is shown alone for SHOW_MS, then the question about the second one appears.
const FIRST_MS = 14500, NEXT_MS = 11000;
module.exports = { topic, note, FIRST_MS, NEXT_MS, STEPS, SETS, chain, fair };
