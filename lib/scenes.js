// Drawn picture scenes for the 1-second quiz. Every scene is generated with random objects, so the app KNOWS what is in it and can ask exact questions
// ("What colour were the curtains?", "How many trees?"). No internet needed.
const COLORS = [
  { k: 'red', hex: '#d63a3a', en: 'red', de: 'rot', sv: 'röd', alt: { de: ['rote', 'roten'], sv: ['rött'] } },
  { k: 'blue', hex: '#2f6fd6', en: 'blue', de: 'blau', sv: 'blå', alt: { de: ['blaue', 'blauen'], sv: [] } },
  { k: 'green', hex: '#3c9a48', en: 'green', de: 'grün', sv: 'grön', alt: { de: ['grüne', 'grünen', 'gruen'], sv: ['grönt'] } },
  { k: 'yellow', hex: '#f2c823', en: 'yellow', de: 'gelb', sv: 'gul', alt: { de: ['gelbe', 'gelben'], sv: ['gult'] } },
  { k: 'orange', hex: '#f08a24', en: 'orange', de: 'orange', sv: 'orange', alt: { de: ['orangene'], sv: [] } },
  { k: 'purple', hex: '#8a4fc0', en: 'purple', de: 'lila', sv: 'lila', alt: { en: ['violet'], de: ['violett'], sv: ['violett'] } },
  { k: 'pink', hex: '#ec74b0', en: 'pink', de: 'rosa', sv: 'rosa', alt: { de: ['pink'], sv: ['rosarött'] } },
  { k: 'brown', hex: '#8a5a2e', en: 'brown', de: 'braun', sv: 'brun', alt: { de: ['braune'], sv: ['brunt'] } }
];
const NUM = { en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], de: ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'], sv: ['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta'] };
// attribute -> question texts. {c} questions: colour answer. {n}: count answer.
const Q = {
  curtains: { t: 'c', en: 'What colour were the curtains?', de: 'Welche Farbe hatten die Vorhänge?', sv: 'Vilken färg hade gardinerna?' },
  sofa: { t: 'c', en: 'What colour was the sofa?', de: 'Welche Farbe hatte das Sofa?', sv: 'Vilken färg hade soffan?' },
  lamp: { t: 'c', en: 'What colour was the lamp shade?', de: 'Welche Farbe hatte der Lampenschirm?', sv: 'Vilken färg hade lampskärmen?' },
  rug: { t: 'c', en: 'What colour was the rug?', de: 'Welche Farbe hatte der Teppich?', sv: 'Vilken färg hade mattan?' },
  cushions: { t: 'n', en: 'How many cushions were on the sofa?', de: 'Wie viele Kissen lagen auf dem Sofa?', sv: 'Hur många kuddar låg på soffan?' },
  frames: { t: 'n', en: 'How many pictures hung on the wall?', de: 'Wie viele Bilder hingen an der Wand?', sv: 'Hur många tavlor hängde på väggen?' },
  car: { t: 'c', en: 'What colour was the car?', de: 'Welche Farbe hatte das Auto?', sv: 'Vilken färg hade bilen?' },
  door: { t: 'c', en: 'What colour was the door of the middle house?', de: 'Welche Farbe hatte die Tür des mittleren Hauses?', sv: 'Vilken färg hade dörren på det mittersta huset?' },
  trees: { t: 'n', en: 'How many trees were there?', de: 'Wie viele Bäume gab es?', sv: 'Hur många träd fanns det?' },
  umbrellas: { t: 'n', en: 'How many beach umbrellas were there?', de: 'Wie viele Sonnenschirme gab es?', sv: 'Hur många parasoller fanns det?' },
  boat: { t: 'c', en: 'What colour was the boat?', de: 'Welche Farbe hatte das Boot?', sv: 'Vilken färg hade båten?' },
  gulls: { t: 'n', en: 'How many birds were in the sky?', de: 'Wie viele Vögel waren am Himmel?', sv: 'Hur många fåglar fanns på himlen?' },
  ball: { t: 'c', en: 'What colour was the ball?', de: 'Welche Farbe hatte der Ball?', sv: 'Vilken färg hade bollen?' },
  apples: { t: 'n', en: 'How many apples were on the table?', de: 'Wie viele Äpfel lagen auf dem Tisch?', sv: 'Hur många äpplen låg på bordet?' },
  cup: { t: 'c', en: 'What colour was the cup?', de: 'Welche Farbe hatte die Tasse?', sv: 'Vilken färg hade koppen?' },
  candles: { t: 'n', en: 'How many candles were burning?', de: 'Wie viele Kerzen brannten?', sv: 'Hur många ljus brann?' },
  vase: { t: 'c', en: 'What colour was the vase?', de: 'Welche Farbe hatte die Vase?', sv: 'Vilken färg hade vasen?' },
  roof: { t: 'c', en: 'What colour was the roof of the house?', de: 'Welche Farbe hatte das Hausdach?', sv: 'Vilken färg hade husets tak?' },
  flowers: { t: 'n', en: 'How many flowers were in the garden?', de: 'Wie viele Blumen waren im Garten?', sv: 'Hur många blommor fanns i trädgården?' }
};
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6D2B79F5) >>> 0; return s / 4294967296; }; }
const R = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pickColors = (r, n) => { const a = [...COLORS]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const rect = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
const circ = (x, y, rr, f) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${f}"/>`;
const poly = (pts, f) => `<polygon points="${pts}" fill="${f}"/>`;
const ell = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const WALL = ['#efe4cf', '#e6edf2', '#f1e9e0', '#e9efe3'];

const SCENES = {
  living(r) {
    const [cur, sofa, lamp, rug, cush] = pickColors(r, 5), nC = R(r, 1, 5), nF = R(r, 1, 4), wall = WALL[R(r, 0, 3)];
    let s = rect(0, 0, 800, 500, wall) + rect(0, 380, 800, 120, '#b98a5e') + rect(0, 372, 800, 8, '#9c7248');
    s += rect(110, 70, 190, 190, '#cfe8f8', 'stroke="#fff" stroke-width="8"') + rect(200, 70, 8, 190, '#fff');
    s += rect(70, 50, 70, 250, cur.hex) + rect(270, 50, 70, 250, cur.hex) + rect(60, 42, 290, 12, '#6b4a2a');
    const fr = []; for (let i = 0; i < nF; i++) fr.push(i);
    const fx = 400, step = 340 / Math.max(1, nF), fw = Math.min(90, step - 14);
    for (const i of fr) { const x = fx + step * i + (step - fw) / 2, y = 80 + (i % 2) * 22; s += rect(x, y, fw, fw * 0.8, '#3a2a1c') + rect(x + 6, y + 6, fw - 12, fw * 0.8 - 12, ['#9ec5a0', '#c9b8e0', '#f2d7a0', '#a7c7e7'][i % 4]); }
    s += ell(400, 455, 260, 38, rug.hex);
    s += rect(190, 270, 330, 110, sofa.hex) + rect(170, 300, 40, 90, sofa.hex) + rect(500, 300, 40, 90, sofa.hex) + rect(200, 380, 14, 24, '#4a3320') + rect(496, 380, 14, 24, '#4a3320');
    const cw = Math.min(46, 280 / nC); for (let i = 0; i < nC; i++) s += `<rect x="${230 + i * (cw + 4)}" y="${248}" width="${cw}" height="${cw * 1.1}" rx="8" fill="${cush.hex}" stroke="#0002"/>`;
    s += rect(620, 250, 10, 140, '#555') + poly('585,250 665,250 645,185 605,185', lamp.hex) + rect(600, 388, 60, 10, '#444');
    return { svg: s, facts: { curtains: cur, sofa, lamp, rug, cushions: nC, frames: nF } };
  },
  street(r) {
    const [car, d1, d2, d3, roof] = pickColors(r, 5), nT = R(r, 1, 6);
    let s = rect(0, 0, 800, 500, '#bfe3f7') + circ(700, 70, 40, '#ffe27a') + rect(0, 340, 800, 160, '#7d7d86') + rect(0, 300, 800, 50, '#8fcf7e') + rect(0, 470, 800, 6, '#fff');
    [[40, d1], [300, d2], [560, d3]].forEach(([x, dc], i) => { s += rect(x, 140, 200, 160, ['#f1dcc0', '#efd0d0', '#d6e6c8'][i]) + poly(`${x - 10},140 ${x + 100},70 ${x + 210},140`, '#9a5b3c') + rect(x + 78, 205, 46, 95, dc.hex) + rect(x + 20, 170, 40, 40, '#cfe8f8') + rect(x + 140, 170, 40, 40, '#cfe8f8'); });
    const tx = []; const slot = 800 / (nT + 1); for (let i = 0; i < nT; i++) tx.push(slot * (i + 1));
    for (const x of tx) s += rect(x - 6, 322, 12, 34, '#6b4a2a') + circ(x, 318, 24, '#2f8a3a');
    s += rect(220, 395, 270, 50, car.hex) + rect(270, 360, 150, 42, car.hex) + rect(285, 368, 55, 30, '#d8eefc') + rect(350, 368, 55, 30, '#d8eefc') + circ(285, 450, 24, '#222') + circ(285, 450, 10, '#bbb') + circ(430, 450, 24, '#222') + circ(430, 450, 10, '#bbb');
    return { svg: s, facts: { car, door: d2, trees: nT } };
  },
  beach(r) {
    const [boat, ball, u1] = pickColors(r, 3), nU = R(r, 1, 5), nG = R(r, 1, 6);
    let s = rect(0, 0, 800, 500, '#bfe3f7') + circ(90, 80, 44, '#ffe27a') + rect(0, 200, 800, 120, '#3f8fd8') + rect(0, 300, 800, 200, '#f1d9a0');
    s += poly('480,230 480,150 560,230', '#fff') + rect(470, 232, 110, 20, boat.hex) + rect(476, 150, 5, 80, '#444');
    for (let i = 0; i < nG; i++) { const x = 160 + i * 90 + (i % 2) * 20, y = 70 + (i * 37) % 80; s += `<path d="M${x} ${y} q 15 -18 30 0 q 15 -18 30 0" stroke="#333" stroke-width="4" fill="none"/>`; }
    const colors = [u1.hex, '#f2c823', '#d63a3a', '#2f6fd6', '#3c9a48'];
    for (let i = 0; i < nU; i++) { const x = 90 + i * (620 / nU) + 40, y = 380 + (i % 2) * 40; s += rect(x - 3, y - 70, 6, 90, '#6b4a2a') + `<path d="M${x - 55} ${y - 68} q 55 -70 110 0 z" fill="${colors[i % 5]}"/>`; }
    s += circ(690, 450, 26, ball.hex) + `<path d="M664 450 q 26 -10 52 0" stroke="#fff" stroke-width="4" fill="none"/>`;
    return { svg: s, facts: { boat, ball, umbrellas: nU, gulls: nG } };
  },
  table(r) {
    const [cup, vase] = pickColors(r, 2), nA = R(r, 1, 6), nCa = R(r, 1, 4);
    let s = rect(0, 0, 800, 500, '#e8dcc8') + rect(0, 300, 800, 200, '#a8743f') + rect(0, 296, 800, 10, '#8a5d30');
    s += ell(300, 400, 170, 50, '#fff') + ell(300, 396, 130, 34, '#f0f0f0');
    for (let i = 0; i < nA; i++) s += circ(230 + (i % 3) * 52 + (i > 2 ? 26 : 0), 384 + (i > 2 ? 22 : 0) * 0 - (i > 2 ? 24 : 0), 26, '#c8372d') + rect(230 + (i % 3) * 52 + (i > 2 ? 26 : 0) - 2, 352 - (i > 2 ? 24 : 0) + 4, 4, 10, '#4a3320');
    s += rect(520, 360, 70, 70, cup.hex) + `<path d="M590 375 q 36 0 0 36" stroke="${cup.hex}" stroke-width="10" fill="none"/>` + rect(526, 366, 58, 10, '#6b3f1e');
    s += rect(660, 330, 60, 100, vase.hex) + rect(676, 300, 28, 36, vase.hex) + [0, 1, 2].map(i => circ(668 + i * 22, 284 - (i % 2) * 14, 16, ['#ffd1e0', '#fff', '#ffe27a'][i])).join('');
    for (let i = 0; i < nCa; i++) { const x = 90 + i * 40; s += rect(x, 235, 16, 70, '#f3ead7') + `<ellipse cx="${x + 8}" cy="222" rx="7" ry="14" fill="#ffb02e"/>`; }
    return { svg: s, facts: { cup, vase, apples: nA, candles: nCa } };
  },
  garden(r) {
    const [roof, ball] = pickColors(r, 2), nF = R(r, 2, 8);
    let s = rect(0, 0, 800, 500, '#bfe3f7') + circ(720, 70, 40, '#ffe27a') + rect(0, 300, 800, 200, '#6fbf5a');
    s += rect(80, 150, 260, 170, '#f1dcc0') + poly('60,150 210,60 360,150', roof.hex) + rect(185, 230, 50, 90, '#6b4a2a') + rect(110, 180, 44, 44, '#cfe8f8') + rect(270, 180, 44, 44, '#cfe8f8');
    for (let x = 400; x < 800; x += 36) s += rect(x, 300, 20, 90, '#f4f4f4');
    s += rect(400, 322, 400, 10, '#f4f4f4');
    const pc = ['#f27ab0', '#ffd33d', '#ff7a45', '#b57edc'];
    for (let i = 0; i < nF; i++) { const x = 60 + i * (700 / nF) + 30, y = 400 + (i % 3) * 22; s += rect(x - 2, y, 4, 40, '#2f7a2f') + circ(x, y, 13, pc[i % 4]) + circ(x, y, 5, '#fff3b0'); }
    s += circ(560, 460, 24, ball.hex);
    return { svg: s, facts: { roof, ball, flowers: nF } };
  }
};

// One scene with one random question about it. Returns everything the app needs to make a question item.
function makeScene(seed) {
  const r = rng(seed), names = Object.keys(SCENES), name = names[seed % names.length], sc = SCENES[name](r);
  const keys = Object.keys(sc.facts), key = keys[R(r, 0, keys.length - 1)], q = Q[key], f = sc.facts[key];
  const text = {};
  for (const lang of ['en', 'de', 'sv']) {
    if (q.t === 'c') { const answer = f[lang]; text[lang] = { prompt: q[lang], answer, accepted: [...(f.alt?.[lang] || []), ...(lang !== 'en' ? [f.en] : [])] }; }
    else text[lang] = { prompt: q[lang], answer: String(f), accepted: [NUM[lang][f - 1], ...(lang === 'en' ? [] : [NUM.en[f - 1]])] };
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">${sc.svg}</svg>`;
  return { id: 'sc-' + seed, scene: name, key, svg, text };
}
module.exports = { makeScene, COLORS };
