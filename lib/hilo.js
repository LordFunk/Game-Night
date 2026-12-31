// Higher or lower: chains of things with a number. The numbers come from the World Bank (countries) and tools/data/hilo.txt (everything else).
const BASE = require('./hilo.json'), LANG = { en: 0, de: 1, sv: 2 };
const SETS = BASE;   // country topics always compare the whole world
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// far enough apart to be fair; the first steps are easier than the last ones
function fair(set, vals, a, b, step, loose) {
  const lo = Math.min(a, b), hi = Math.max(a, b), min = Math.min(...vals), max = Math.max(...vals), t = Math.min(1, step / 8);
  // v1.6: closer together, and not too far apart either, so every step is a real decision: from 1.4–3 times as much down to 1.12–1.6 times
  if (max / min < 4) { const d = (hi - lo) / (max - min); return d >= 0.1 - 0.06 * t && (loose || d <= 0.45 - 0.25 * t); }
  const q = hi / lo; return q >= 1.4 - 0.28 * t && (loose || q <= 3 - 1.4 * t);
}
const STEPS = 10;   // questions per round
function chain(id, lang, steps = STEPS) {
  const s = SETS.find(x => x.id === id); if (!s) return null; const l = LANG[lang] || 0;
  const all = s.land ? s.land.map(([cc, v]) => ({ cc, v })) : s.things.map(([e, t, v]) => ({ e, name: t[l], v })), vals = all.map(x => x.v);
  let best = [], bad = 99;   // bad = steps that had to be far apart because nothing closer was left
  for (let tries = 0; tries < 40 && (best.length < steps + 1 || bad > 0); tries++) {
    const left = shuffle(all), out = [left.pop()]; let far = 0;
    while (out.length < steps + 1) {
      const prev = out[out.length - 1].v, near = left.findIndex(x => fair(s, vals, prev, x.v, out.length)), k = near >= 0 ? near : left.findIndex(x => fair(s, vals, prev, x.v, out.length, true)); if (k < 0) break; if (near < 0) far++;
      out.push(left.splice(k, 1)[0]);
    }
    if (out.length > best.length || (out.length === best.length && far < bad)) { best = out; bad = far; }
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
