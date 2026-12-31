// Games that need no questions: From memory, and three that are still being tried out (The unknown species, The waterhole, Eyewitnesses).
// They run inside a round of the kind "party" (lib/party.js). Everything secret stays here: the screens only get what they may know (view).
const S = require('./shapes');
const T = { look: 5000, draw: 30000, talk: 30000, found: 7000, promise: 10000, chat: 14000, choose: 9000, drink: 8500, think: 60000, solve: 9000 };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- creatures: a few parts, drawn by public/js/creature.js ----------
const PARTS = { body: ['round', 'tall', 'wide', 'pear', 'square'], color: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'], legs: [2, 3, 4, 6], eyes: [1, 2, 3], top: ['none', 'horn', 'horns', 'antenna', 'hat', 'hair'], mouth: ['smile', 'sad', 'teeth', 'open'], skin: ['plain', 'dots', 'stripes'], tail: [false, true] };
const KEYS = Object.keys(PARTS), create = () => Object.fromEntries(KEYS.map(k => [k, pick(PARTS[k])])), same = (a, b) => KEYS.every(k => a[k] === b[k]);
// n animals that look nearly the same: every one differs from the first in one or two parts, never only in the colour
function family(n) {
  const a = create(), out = [a]; let tries = 0;
  while (out.length < n && tries++ < 900) { const b = { ...a }, how = mix(KEYS).slice(0, Math.random() < 0.55 ? 1 : 2); if (how.length === 1 && how[0] === 'body') continue; for (const k of how) b[k] = pick(PARTS[k].filter(v => v !== a[k])); if (!out.some(x => same(x, b))) out.push(b); }
  return out;
}
// ---------- Eyewitnesses: twelve animals and as few clues as possible, and all of them are needed ----------
const CLUES = ['color', 'top', 'eyes', 'legs', 'skin', 'mouth', 'tail'];
function riddle(n) {
  for (let t = 0; t < 4000; t++) {
    const L = []; while (L.length < 12) { const c = { ...create(), body: pick(PARTS.body) }; c.color = pick(['red', 'blue', 'green', 'yellow']); c.top = pick(['none', 'horns', 'hat', 'hair']); c.legs = pick([2, 4, 6]); if (!L.some(x => CLUES.every(k => x[k] === c[k]))) L.push(c); }
    const who = Math.floor(Math.random() * 12), g = L[who], all = mix(CLUES.flatMap(k => [...new Set(L.map(x => x[k]))].filter(v => v !== g[k]).map(v => ({ k, v })))), left = new Set(L.keys()), use = [];
    for (const c of all) { const out = [...left].filter(i => L[i][c.k] === c.v); if (!out.length) continue; use.push(c); out.forEach(i => left.delete(i)); if (left.size === 1 || use.length > n) break; }
    if (left.size !== 1 || use.length !== n) continue;
    if (use.every(c => L.some((x, i) => i !== who && use.every(d => d === c || x[d.k] !== d.v)))) return { animals: L, who, clues: use };   // without this one clue somebody else would be left, too
  }
  return n > 3 ? riddle(n - 1) : null;
}
const spread = (ids, clues) => { const o = Object.fromEntries(ids.map(id => [id, []])), I = mix(ids); for (let i = 0; i < Math.max(I.length, clues.length); i++) o[I[i % I.length]].push(clues[i % clues.length]); return o; };
const here = (e, id) => { const p = e.g.players.find(x => x.id === id); return !!p && !e.away(p); };
const waiting = (e, p, got) => p.all.filter(id => here(e, id) && !(id in got));

const GAMES = {
  // A shape for five seconds, then everybody draws it from memory. The program measures.
  memory: {
    start(e, p, now) { p.stage = 'look'; p.until = now + e.hiloMs(T.look); p.ink = {}; p.done = {}; p.botAt = {}; },
    tick(e, p, now) {
      if (p.stage === 'look') { if (now < p.until) return; p.stage = 'draw'; p.total = e.hiloMs(T.draw); p.until = now + p.total; e.changed(); return; }
      for (const b of e.partyBots(p)) { p.botAt[b.id] ||= now + rnd(6000, 15000) * b.mind.tempo; if (!p.done[b.id] && now >= p.botAt[b.id]) { p.ink[b.id] = wobble(S.shape(p.shape), 20 + (1 - b.mind.skill) * 130, b.mind.skill); p.done[b.id] = true; e.changed(); } }
      if (now >= p.until || !p.all.some(id => here(e, id) && !p.done[id])) return e.closeRound('', true);
    },
    answer(e, p, id, a) { if (p.stage !== 'draw') e.stop('Not now.'); p.ink[id] = S.clean(a.lines); p.done[id] = !!a.done && p.ink[id].length > 0; if (a.done) e.changed(); return { status: 'received' }; },
    points(e, p) { p.fit = {}; return p.all.map(id => { const r = S.compare(p.ink[id], p.shape); p.fit[id] = r.fit; return { id, points: r.score, text: r.score + ' %' }; }); },
    view(e, p, role, me, over) { const tv = role !== 'player'; return { until: p.until, total: p.total, shape: over || (tv && p.stage === 'look') ? S.shape(p.shape) : undefined, name: over ? p.name : undefined, done: Object.keys(p.done).filter(id => p.done[id]), ink: over ? (tv ? p.ink : { [me]: p.ink[me] }) : undefined, fit: over ? p.fit : undefined, mine: me && p.stage === 'draw' ? p.ink[me] : undefined }; }
  },
  // One describes an animal, the others find it among six
  species: {
    start(e, p, now) { p.talks = mix(p.all).flatMap(id => (p.all.length < 5 ? [id, id] : [id])); if (p.all.length < 5) { const o = mix(p.all); p.talks = [...o, ...o]; } p.n = p.talks.length; p.i = -1; p.sum = Object.fromEntries(p.all.map(id => [id, 0])); this.next(e, p, now); },
    next(e, p, now) {
      do p.i++; while (p.i < p.n && !here(e, p.talks[p.i])); if (p.i >= p.n) return e.closeRound('', true);
      p.talker = p.talks[p.i]; p.animals = mix(family(6)); p.right = Math.floor(Math.random() * 6); p.picks = {}; p.stage = 'talk'; p.from = now; p.total = e.hiloMs(T.talk); p.until = now + p.total; p.botAt = {}; p.got = {}; e.changed();
    },
    tick(e, p, now) {
      if (p.stage === 'found') { if (now >= p.until) this.next(e, p, now); return; }
      for (const b of e.partyBots(p)) if (b.id !== p.talker) { p.botAt[b.id] ||= now + rnd(7000, 19000) * b.mind.tempo; if (!(b.id in p.picks) && now >= p.botAt[b.id]) { p.picks[b.id] = { v: Math.random() < 0.35 + b.mind.skill * 0.5 ? p.right : Math.floor(Math.random() * 6), t: now - p.from }; e.changed(); } }
      const open = waiting(e, p, p.picks).filter(id => id !== p.talker); if (here(e, p.talker) && open.length && now < p.until) return;
      const rest = p.all.filter(id => id !== p.talker), hit = rest.filter(id => p.picks[id]?.v === p.right); for (const id of hit) p.got[id] = Math.round(100 - 50 * Math.min(1, p.picks[id].t / p.total)); if (rest.length) p.got[p.talker] = Math.round(100 * hit.length / rest.length * 0.8);
      for (const id in p.got) p.sum[id] += p.got[id]; p.stage = 'found'; p.until = now + T.found; e.changed();
    },
    answer(e, p, id, a) {
      if (p.stage !== 'talk') e.stop('Not now.'); if (a.pass && id === p.talker && !p.passed?.includes(id)) { (p.passed ||= []).push(id); p.talks.splice(p.i, 1); p.n--; p.i--; this.next(e, p, Date.now()); return { status: 'received' }; }
      const v = Number(a.pick); if (id === p.talker || !Number.isInteger(v) || v < 0 || v > 5) e.stop('Not now.'); if (id in p.picks) return { status: 'late' }; p.picks[id] = { v, t: Date.now() - p.from }; e.changed(); return { status: 'received' };
    },
    points(e, p) { const n = Math.max(1, p.n); return p.all.map(id => ({ id, points: Math.round(p.sum[id] / n * 100) / 100, text: '' })); },
    view(e, p, role, me, over) {
      const open = p.stage === 'found' || over, tv = role !== 'player', mine = me && me === p.talker; return { until: p.until, total: p.total, i: p.i, n: p.n, talker: p.talker, animals: open || (!tv && !mine) ? p.animals : undefined, right: open ? p.right : undefined, animal: mine || open ? p.animals?.[p.right] : undefined, picks: open ? Object.fromEntries(Object.entries(p.picks || {}).map(([k, x]) => [k, x.v])) : undefined, picked: Object.keys(p.picks || {}), mine: me ? p.picks?.[me]?.v : undefined, got: open ? p.got : undefined, canPass: mine ? !p.passed?.includes(me) && p.n > 2 : undefined };
    }
  },
  // Holes with different amounts of water: promise, talk, choose in secret. Those at the same hole share.
  water: {
    start(e, p, now) { const n = p.all.length, h = n < 5 ? 3 : n < 9 ? 4 : 6, all = 133 * n, W = Array.from({ length: h }, (_, i) => h - i), sum = W.reduce((a, b) => a + b, 0); p.holes = W.map(w => Math.round(all * w / sum / 10) * 10); p.day = 0; p.days = 6; p.sum = Object.fromEntries(p.all.map(id => [id, 0])); this.dawn(e, p, now); },
    dawn(e, p, now) { p.day++; p.order = mix(p.holes.keys()); p.say = {}; p.go = {}; p.got = {}; p.botAt = {}; this.stage(e, p, 'promise', now); },
    stage(e, p, s, now) { p.stage = s; p.total = s === 'drink' ? T.drink : e.hiloMs(T[s]); p.until = now + p.total; e.changed(); },
    tick(e, p, now) {
      const h = p.holes.length;
      if (p.stage === 'promise' || p.stage === 'choose') {
        const M = p.stage === 'promise' ? p.say : p.go; for (const b of e.partyBots(p)) { const k = p.stage + b.id; p.botAt[k] ||= now + rnd(1200, 5000); if (!(b.id in M) && now >= p.botAt[k]) { M[b.id] = p.stage === 'choose' && b.id in p.say && Math.random() < 0.55 ? p.say[b.id] : Math.min(h - 1, Math.floor(Math.random() ** 1.5 * h)); e.changed(); } }
        if (now < p.until && waiting(e, p, M).length) return;
        if (p.stage === 'promise') return this.stage(e, p, 'chat', now);
        for (const id of p.all) if (!(id in p.go) && id in p.say) p.go[id] = p.say[id];   // no tap: you go where you said
        for (let i = 0; i < h; i++) { const w = p.all.filter(id => p.go[id] === i); for (const id of w) { p.got[id] = Math.round(p.holes[i] / w.length); p.sum[id] += p.got[id]; } } return this.stage(e, p, 'drink', now);
      }
      if (now < p.until) return; if (p.stage === 'chat') return this.stage(e, p, 'choose', now); if (p.day >= p.days) return e.closeRound('', true); this.dawn(e, p, now);
    },
    answer(e, p, id, a) { const v = Number(a.hole), M = p.stage === 'promise' ? p.say : p.stage === 'choose' ? p.go : null; if (!M || !Number.isInteger(v) || v < 0 || v >= p.holes.length) e.stop('Not now.'); M[id] = v; e.changed(); return { status: 'received' }; },
    points(e, p) { return p.all.map(id => ({ id, points: Math.min(100, Math.round(p.sum[id] / 9 * 100) / 100), text: '' })); },
    view(e, p, role, me, over) { const open = p.stage === 'drink' || over; return { until: p.until, total: p.total, day: p.day, days: p.days, holes: p.holes, order: p.order, say: p.stage === 'promise' ? undefined : p.say, said: Object.keys(p.say || {}), gone: Object.keys(p.go || {}), go: open ? p.go : undefined, got: open ? p.got : undefined, sum: p.sum, mine: me ? (p.stage === 'promise' ? p.say[me] : p.go?.[me]) : undefined }; }
  },
  // Twelve animals, one ate the cake. Every phone has another clue.
  witness: {
    start(e, p, now) { p.i = 0; p.n = 4; p.sum = Object.fromEntries(p.all.map(id => [id, 0])); this.next(e, p, now); },
    next(e, p, now) { if (p.i >= p.n) return e.closeRound('', true); const r = riddle(Math.max(4, Math.min(6, p.all.length))), on = p.all.filter(id => here(e, id)); p.i++; p.animals = r.animals; p.right = r.who; p.clues = r.clues; p.deal = spread(on.length ? on : p.all, r.clues); p.picks = {}; p.got = {}; p.botAt = {}; p.stage = 'think'; p.from = now; p.total = e.hiloMs(T.think); p.until = now + p.total; e.changed(); },
    tick(e, p, now) {
      if (p.stage === 'solve') { if (now >= p.until) this.next(e, p, now); return; }
      for (const b of e.partyBots(p)) { p.botAt[b.id] ||= now + rnd(16000, 34000) * b.mind.tempo; if (!(b.id in p.picks) && now >= p.botAt[b.id]) { p.picks[b.id] = { v: Math.random() < 0.3 + b.mind.skill * 0.6 ? p.right : Math.floor(Math.random() * 12), t: now - p.from }; e.changed(); } }
      if (now < p.until && waiting(e, p, p.picks).length) return;
      const hit = p.all.filter(id => p.picks[id]?.v === p.right), all = hit.length === p.all.filter(id => here(e, id) || id in p.picks).length && hit.length > 1; for (const id of hit) { p.got[id] = Math.round(100 - 50 * Math.min(1, p.picks[id].t / p.total)) + (all ? 50 : 0); p.sum[id] += p.got[id]; }
      p.whole = all; p.stage = 'solve'; p.until = now + T.solve + p.clues.length * 700; p.from = now; e.changed();
    },
    answer(e, p, id, a) { const v = Number(a.pick); if (p.stage !== 'think' || !Number.isInteger(v) || v < 0 || v > 11) e.stop('Not now.'); if (id in p.picks) return { status: 'late' }; p.picks[id] = { v, t: Date.now() - p.from }; e.changed(); return { status: 'received' }; },
    points(e, p) { return p.all.map(id => ({ id, points: Math.round(p.sum[id] / (p.n * 1.5) * 100) / 100, text: '' })); },
    view(e, p, role, me, over) { const open = p.stage === 'solve' || over, clue = c => ({ k: c.k, v: c.v }); return { until: p.until, total: p.total, from: p.from, i: p.i, n: p.n, animals: p.animals, clues: open ? p.clues?.map(clue) : undefined, own: me ? (p.deal?.[me] || []).map(clue) : undefined, right: open ? p.right : undefined, whole: open ? p.whole : undefined, picks: open ? Object.fromEntries(Object.entries(p.picks).map(([k, x]) => [k, x.v])) : undefined, picked: Object.keys(p.picks || {}), mine: me ? p.picks?.[me]?.v : undefined, got: open ? p.got : undefined }; }
  }
};
// a test player remembers the shape more or less
function wobble(L, a, skill) { const f = Array.from({ length: 6 }, () => rnd(0, 6.28)); return S.clean(L.filter((l, i) => !i || Math.random() < 0.4 + skill * 0.6).map(l => l.map(([x, y]) => [x + a * (Math.sin(x / 170 + f[0]) + Math.sin(y / 130 + f[1]) + 0.5 * Math.sin(x / 60 + f[4])), y + a * (Math.sin(y / 170 + f[2]) + Math.sin(x / 130 + f[3]) + 0.5 * Math.sin(y / 60 + f[5]))])));  }

// The three on trial: not in the list of games, only behind the password (engine.labGame). Name, rules in short, in three languages.
const LAB = {
  species: { icon: '🦎', t: { en: ['The unknown species', 'One of you sees a strange animal on the phone and describes it out loud. The others find it among six that look nearly the same. Good describing brings points, too.'], de: ['Die unbekannte Art', 'Einer von euch sieht auf dem Handy ein seltsames Tier und beschreibt es laut. Die anderen suchen es unter sechs, die fast gleich aussehen. Gutes Beschreiben bringt auch Punkte.'], sv: ['Den okända arten', 'En av er ser ett märkligt djur på mobilen och beskriver det högt. De andra letar upp det bland sex som ser nästan likadana ut. Bra beskrivningar ger också poäng.'] } },
  water: { icon: '💧', t: { en: ['The waterhole', 'Every hole has a different amount of water. First everybody promises where they will go. Then you talk, and you may lie. Then everybody chooses in secret. Whoever is at the same hole has to share.'], de: ['Das Wasserloch', 'In jedem Loch ist unterschiedlich viel Wasser. Erst verspricht jeder, wohin er geht. Dann redet ihr, und lügen ist erlaubt. Dann wählt jeder heimlich. Wer am selben Loch steht, muss teilen.'], sv: ['Vattenhålet', 'I varje hål finns olika mycket vatten. Först lovar alla vart de ska gå. Sedan pratar ni, och det är tillåtet att ljuga. Sedan väljer alla i hemlighet. De som står vid samma hål måste dela.'] } },
  witness: { icon: '🔎', t: { en: ['Eyewitnesses', 'One of these twelve animals ate the cake. On every phone there is a different clue. Read it out, listen to the others, and tap the culprit. If everybody is right, everybody gets extra points.'], de: ['Augenzeugen', 'Eines dieser zwölf Tiere hat den Kuchen gegessen. Auf jedem Handy steht ein anderer Hinweis. Lest ihn vor, hört den anderen zu und tippt auf den Täter. Haben alle recht, bekommen alle Extrapunkte.'], sv: ['Ögonvittnen', 'Ett av de här tolv djuren har ätit upp tårtan. På varje mobil finns en annan ledtråd. Läs upp den, lyssna på de andra och tryck på den skyldige. Har alla rätt får alla extrapoäng.'] } }
};
const LAB_ITEMS = Object.fromEntries(Object.entries(LAB).map(([k, v]) => ['lab-' + k, { id: 'lab-' + k, kind: 'party', party: k, title: v.t.en[0], category: v.t.en[0], prompt: '', icon: v.icon, countdownSec: 3, presetId: 'preset-hilo', tags: [], i18n: Object.fromEntries(['de', 'sv'].map(l => [l, { title: v.t[l][0], prompt: '' }])) }]));
module.exports = { GAMES, T, LAB, LAB_ITEMS, PARTS, family, riddle, create };
