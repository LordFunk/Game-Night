// What came first? (four things) and Who is lying?: tools/data/first4.txt + lies4.txt → lib/four.json, lib/lies.json:  node tools/make-four.js
const fs = require('fs'), path = require('path'), D = f => fs.readFileSync(path.join(__dirname, 'data', f), 'utf8').split('\n').filter(l => l.trim()), out = (f, v) => fs.writeFileSync(path.join(__dirname, '../lib', f), JSON.stringify(v).replace(/\],\[/g, '],\n[') + '\n');
let seed = 2606; const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const EV = D('first4.txt').filter(l => l[0] !== '#').map(l => { const [y, ...t] = l.split('|'); if (t.length !== 3 || !(+y > 0)) throw new Error(l); return { y: +y, t, used: 0, won: 0 }; }).sort((a, b) => a.y - b.y);
// All four are from about the same time, so nobody can see it at a glance; the oldest one is ahead clearly enough to be fair.
const span = y => (y < 1700 ? 260 : y < 1800 ? 75 : y < 1860 ? 45 : y < 1900 ? 28 : y < 1950 ? 24 : 17), lead = y => (y < 1700 ? 8 : y < 1850 ? 4 : 2), Q = [], seen = new Set();
for (let i = 0; i < 400000 && Q.length < 170; i++) {
  const cap = 1 + Math.floor(i / 60000), a = EV[Math.floor(rnd() * (EV.length - 3))]; if (a.won >= Math.min(2, cap) || a.used >= cap + 1) continue;
  const pool = EV.filter(e => e.y >= a.y + lead(a.y) && e.y <= a.y + span(a.y) && e.used <= cap), pick = []; while (pool.length && pick.length < 3) { const e = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (!pick.some(p => p.y === e.y)) pick.push(e); }
  if (pick.length < 3) continue; const key = [a, ...pick].map(e => EV.indexOf(e)).sort().join(); if (seen.has(key)) continue; seen.add(key); a.won++; for (const e of [a, ...pick]) e.used++;
  const s = [...pick].sort((x, y) => x.y - y.y); Q.push([0, 1, 2].map(k => [a.t[k], ...pick.map(p => p.t[k]), [a, ...s].map(e => `${e.t[k]}: ${e.y}`).join(' · ')]));
}
out('four.json', Q); console.log('first:', Q.length, 'max used', Math.max(...EV.map(e => e.used)), 'never', EV.filter(e => !e.used).map(e => e.t[0]).join(', '));
const T = {}; let k; for (const l of D('lies4.txt')) { if (l.startsWith('## ')) { T[k = l.slice(3)] = { T: [], L: [] }; continue; } if (!/^[TL]\|/.test(l)) continue; const p = l.split('|'); if (p.length !== (p[0] === 'T' ? 4 : 7)) throw new Error(l); T[k][p[0]].push(p.slice(1)); }
const lies = []; for (const [topic, { T: t, L }] of Object.entries(T)) { const used = t.map(() => 0); L.forEach((l, i) => { const w = s => s.toLowerCase().match(/[a-z]{4,}/g) || [], mine = new Set(w(l[0])), pick = []; for (const j of t.map((_, j) => j).sort((x, y) => used[x] - used[y] || rnd() - 0.5)) { if (pick.length === 3) break; if (w(t[j][0]).some(x => mine.has(x) && !/^(than|that|with|from|more|only|before|first|world|biggest|largest|country|between|invented|called|years|made|make)$/.test(x))) continue; pick.push(j); } if (pick.length < 3) throw new Error(l[0]); pick.forEach(j => used[j]++);
  lies.push([0, 1, 2].map(k => [...pick.map(j => t[j][k]), l[k], l[k + 3]]).concat([[topic]])); }); }
for (let i = lies.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [lies[i], lies[j]] = [lies[j], lies[i]]; } out('lies.json', lies); console.log('lies:', lies.length);
