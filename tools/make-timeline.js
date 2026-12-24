// Builds the timeline rounds (5 events each) from tools/data/timeline.txt:  node tools/make-timeline.js
const fs = require('fs'), path = require('path');
const EV = fs.readFileSync(path.join(__dirname, 'data/timeline.txt'), 'utf8').trim().split('\n').map(l => { const [y, ...t] = l.split('|'); return { y: Number(y), t }; });
let seed = 4711; const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// The first 60 rounds use only timeline.txt (they existed before); the rest also use the things of tools/data/first.txt.
const MORE = fs.readFileSync(path.join(__dirname, 'data/first.txt'), 'utf8').trim().split('\n').filter(l => l[0] !== '#').map(l => { const [y, , ...t] = l.split('|'); return { y: Number(y), t }; });
const gap = y => (y >= 1950 ? 4 : y >= 1800 ? 8 : 25);   // events of one round are never too close together
const used = new Map(EV.map(e => [e, 0])), rounds = [], seen = new Set(), N = 250, FIRST = 60; let all = EV;
for (let i = 0; rounds.length < N && i < 400000; i++) {
  if (rounds.length === FIRST && all === EV) { all = [...EV, ...MORE]; for (const e of MORE) used.set(e, 2); }
  const from = [-9999, 1800, 1950][rounds.length % 5 < 2 ? 0 : rounds.length % 5 < 4 ? 1 : 2], pool = all.filter(e => e.y >= from), set = [];
  for (const e of pool.map(e => [used.get(e) + rnd() * .9, e]).sort((a, b) => a[0] - b[0]).map(x => x[1])) if (set.length < 5 && set.every(o => Math.abs(o.y - e.y) >= gap(Math.min(o.y, e.y)))) set.push(e);
  set.sort((a, b) => a.y - b.y); const key = set.map(e => e.y).join(); if (set.length < 5 || seen.has(key)) continue;
  seen.add(key); set.forEach(e => used.set(e, used.get(e) + 1)); rounds.push(set);
}
if (rounds.length !== N || [...used.values()].some(n => n < 3)) throw new Error('not every event is used');
const out = rounds.map(set => Object.fromEntries(['en', 'de', 'sv'].map((l, k) => [l, set.map(e => `${e.y} | ${e.t[k]}`).join('\n')])));
fs.writeFileSync(path.join(__dirname, '../lib/timeline-quiz.json'), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
console.log(`${all.length} events, ${rounds.length} rounds, every event used ${Math.min(...used.values())}-${Math.max(...used.values())} times`);
