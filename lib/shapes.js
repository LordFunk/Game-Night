// From memory: the shapes, and how close a drawing comes. Countries come from the world map, things from the doodles.
const DOODLES = require('./doodle-quiz.json'), { nameOf } = require('./countries');
let MAP, INK; const map = () => (MAP ||= require('../public/map.json')), ink = () => (INK ||= require('../public/doodles.json'));
const LANDS = ['IT', 'SE', 'NO', 'FI', 'GB', 'FR', 'ES', 'DE', 'GR', 'IS', 'IE', 'CH', 'TR', 'IN', 'JP', 'AU', 'BR', 'CL', 'US', 'MX', 'ZA', 'EG', 'DK', 'NZ', 'MG', 'CN', 'AR', 'HR', 'PT', 'LK', 'KR', 'VN', 'SO', 'TH', 'CU'];
const THINGS = ['The Eiffel Tower', 'Alarm clock', 'Banana', 'Bicycle', 'Butterfly', 'Cactus', 'Camel', 'Candle', 'Castle', 'Cat', 'Chair', 'Church', 'Crab', 'Crown', 'Diamond', 'Dolphin', 'Duck', 'Elephant', 'Envelope', 'Glasses', 'Fish', 'Flower', 'UFO', 'Giraffe', 'Guitar', 'Hammer', 'Hand', 'Hat', 'Helicopter', 'Hot-air balloon', 'Hourglass', 'Ice cream', 'Key', 'Mushroom', 'Octopus', 'Palm tree', 'Penguin', 'Pig', 'Pineapple', 'Pizza', 'Rabbit', 'Rainbow', 'Sailing boat', 'Scissors', 'Shoe', 'Skull', 'Snail', 'Snowman', 'Star', 'Sun', 'Swan', 'Teapot', 'Tent', 'Tree', 'Umbrella', 'Whale', 'Windmill', 'Wine glass', 'Anvil', 'Car', 'Cloud', 'Coffee cup', 'House', 'Moon', 'Moustache', 'Mouse', 'Paper clip', 'Pear', 'Saw', 'Spoon', 'Stairs', 'Trousers', 'Trumpet'];
const LIST = [...LANDS.map(cc => ({ id: 'c-' + cc, names: ['en', 'de', 'sv'].map(l => nameOf(cc, l)) })), ...THINGS.map(n => { const q = DOODLES.find(d => d.a[0] === n); return q && { id: 'd-' + q.d[0], names: q.a }; }).filter(Boolean)];
const len = l => { let n = 0; for (let i = 1; i < l.length; i++) n += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return n; };
const boxOf = L => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of L) for (const [x, y] of l) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
// into a square of 1000 with a margin
function square(L) { const [a, b, c, d] = boxOf(L), k = 860 / Math.max(c - a, d - b, 1), ox = (1000 - (c - a) * k) / 2, oy = (1000 - (d - b) * k) / 2; return L.map(l => l.map(([x, y]) => [Math.round((x - a) * k + ox), Math.round((y - b) * k + oy)])); }
function thin(l, e = 5) { const out = [l[0]]; for (const p of l.slice(1, -1)) if (Math.hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) >= e) out.push(p); if (l.length > 1) out.push(l.at(-1)); return out; }
const CACHE = {};
// the lines of a shape: [[[x, y], …], …], 0 to 1000
function shape(id) {
  if (CACHE[id]) return CACHE[id]; const k = id.slice(2);
  if (id[0] === 'c') {
    const rings = map().c.find(x => x[0] === k)[2].map(d => { const l = [[d[0], d[1]]]; let [x, y] = l[0]; for (let i = 2; i < d.length; i += 2) l.push([x += d[i], y += d[i + 1]]); l.push(l[0]); return l; }), area = l => { const [a, b, c, d] = boxOf([l]); return (c - a) * (d - b); };
    const S = rings.sort((a, b) => area(b) - area(a)), big = area(S[0]), [a, b, c, d] = boxOf([S[0]]), w = Math.max(c - a, d - b);   // islands far away (Alaska, French Guiana) stay out, the big ones close by belong to the picture
    const near = S.filter((l, i) => { if (!i) return true; const q = boxOf([l]); return area(l) > big * 0.012 && q[0] > a - w * 0.45 && q[2] < c + w * 0.45 && q[1] > b - w * 0.45 && q[3] < d + w * 0.45; }).slice(0, 6);
    return (CACHE[id] = square(near).map(l => thin(l, 7)));
  }
  const q = ink()[k]; return (CACHE[id] = square(q[1].map(l => l.flatMap((x, i) => (i % 2 ? [] : [[x, l[i + 1]]])))));
}
// points at even distances along all lines
function dots(L, n = 220) { const all = L.reduce((s, l) => s + len(l), 0) || 1, step = all / n, out = []; for (const l of L) { if (l.length === 1) { out.push(l[0]); continue; } let left = 0; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], q = Math.hypot(c - a, d - b); let t = left; while (t <= q) { out.push([a + (c - a) * t / (q || 1), b + (d - b) * t / (q || 1)]); t += step; } left = t - q; } } return out; }
const middle = P => { const n = P.length, x = P.reduce((s, p) => s + p[0], 0) / n, y = P.reduce((s, p) => s + p[1], 0) / n, r = Math.sqrt(P.reduce((s, p) => s + (p[0] - x) ** 2 + (p[1] - y) ** 2, 0) / n) || 1; return { x, y, r }; };
const far = (A, B) => { let s = 0; for (const [x, y] of A) { let m = 1e9; for (const [u, v] of B) { const q = (x - u) ** 2 + (y - v) ** 2; if (q < m) m = q; } s += Math.sqrt(m); } return s / A.length; };
// 0 to 100. Size and place do not matter; a missing part and a part too much cost the same. Also returns how the drawing has to be moved to lie on the original.
function compare(drawn, id) {
  const D = (drawn || []).filter(l => l.length), T = dots(shape(id)); if (!D.length || D.reduce((s, l) => s + len(l), 0) < 60) return { score: 0, fit: null };
  const P = dots(D), a = middle(P), b = middle(T), A = P.map(([x, y]) => [(x - a.x) / a.r, (y - a.y) / a.r]), B = T.map(([x, y]) => [(x - b.x) / b.r, (y - b.y) / b.r]); let best = { d: 9, k: 1, x: 0, y: 0 };
  const test = (k, x, y) => { const M = A.map(p => [p[0] * k + x, p[1] * k + y]), d = (far(M, B) + far(B, M)) / 2; if (d < best.d) best = { d, k, x, y }; };
  for (const k of [0.85, 0.93, 1, 1.08, 1.17]) test(k, 0, 0); for (const s of [0.16, 0.08, 0.04]) { const c = { ...best }; for (const [x, y] of [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [-s, -s], [s, -s], [-s, s]]) test(c.k, c.x + x, c.y + y); test(best.k * (1 + s / 2), best.x, best.y); test(best.k / (1 + s / 2), best.x, best.y); }
  const score = Math.round(Math.max(10, Math.min(100, 100 * (1 - (best.d - 0.045) / 0.19)))), k = best.k * b.r / a.r;
  return { score, d: best.d, fit: { k: +k.toFixed(4), x: Math.round(b.x + best.x * b.r - a.x * k), y: Math.round(b.y + best.y * b.r - a.y * k) } };
}
// what comes from a phone: whole numbers from 0 to 1000, not too many
function clean(L) { let n = 0; return (Array.isArray(L) ? L : []).slice(0, 80).map(l => (Array.isArray(l) ? l : []).filter(p => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite) && n++ < 4000).map(p => [Math.round(Math.max(0, Math.min(1000, p[0]))), Math.round(Math.max(0, Math.min(1000, p[1])))])).filter(l => l.length); }
module.exports = { LIST, shape, compare, clean, square };
