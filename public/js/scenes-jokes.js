// One joke for every film: a small animal at the edge that has its own opinion. Drawn on top of the film, only in the paper look of the expedition.
import { T3 } from './scenes-kit.js';

const hopY = (d, y, h = 40, v = 6) => y - Math.abs(Math.sin(d.T * v)) * h, say = (d, X, Y, s, p, w = 220) => p > 0 && d.bubble(X, Y, w, 92, s, { s: d.back(p) });

export const JOKES = {
  // the owl on the sofa knew it
  gk(d) { const no = d.k(6, 0.2, 1) * (1 - d.k(7, 0.3, 1)); d.emo('🦉', 84, 486, 128, { s: d.back(d.k(2)), rot: no ? Math.sin(d.T * 9) * 0.16 : Math.sin(Math.floor(d.T) * 2.3) * 0.08 }); },
  // the eagle has stolen one of the answers
  write(d) { const q = d.k(7, 2.5); if (d.k(7, 0.3)) d.card(170 + q * 900, 222 + Math.sin(d.T * 2) * 20, 92, 70, 'B', { size: 44, col: d.OPT[1], ink: '#fff', rot: Math.sin(d.T * 5) * 0.12 }); },
  // the answer comes back when it is too late
  knew(d) { const q = d.k(9, 1.1, 0.4); if (q) d.guy(5, 1680 - 150 * d.out(q), 790, 110, { face: '💡', col: '#f5b324', pose: q < 1 ? 'walk' : 'wave' }); },
  // the squirrel puts the countries into its cheek; the last one does not fit
  countries(d) {
    if (!d.k(4, 0.3)) return; const N = T3(['Sweden', 'Spain', 'Serbia', 'Sudan'], ['Schweden', 'Spanien', 'Serbien', 'Sudan'], ['Sverige', 'Spanien', 'Serbien', 'Sudan']), step = d.len(4) * 0.2; let n = 0; N.forEach((_, i) => { n += d.k(4, 0.2, 1.1 + i * step); });
    const big = d.k(6, 0.9, 0.3), off = d.k(6, 0.7, 1.5), bump = Math.max(0, Math.sin(off * 3.14)), X = 170 - bump * 26 + (off > 0 && off < 1 ? Math.sin(d.T * 40) * 5 : 0), Y = 640, chew = n && !big ? Math.sin(d.T * 11) * 2.5 : 0; d.emo('🐿️', X, Y, 250, { s: d.back(d.k(4, 0.4)), flip: true });
    const r = 12 + n * 10.5, mx = X + 74 + n * 5, my = Y - 20 + n * 3; if (n > 0) { const p = new Path2D(); p.ellipse(mx, my, r * 1.12 + chew, r - chew, 0, 0, 7); d.sheet(p, '#e9975a', { edge: 3, sh: 4 }); d.x.fillStyle = 'rgba(255,255,255,.32)'; d.x.beginPath(); d.x.ellipse(mx + r * 0.3, my - r * 0.42, r * 0.4, r * 0.22, 0.4, 0, 7); d.x.fill(); }
    N.forEach((s, i) => { const p = d.k(4, 0.7, 0.5 + i * step); if (p > 0 && p < 1) d.card(1180 + (mx - 1180) * p, 330 + i * 40 + (my - 330 - i * 40) * p - Math.sin(p * 3.14) * 130, 190, 62, s, { size: 32, rot: -p * 6, sc: 1 - p * 0.55 }); });
    if (big) { const gone = d.k(7, 0.2), e = d.ease(big); d.card(1180 + (mx + 150 - 1180) * e + 90 * d.out(off), 560 + (my - 560) * e + 100 * off - Math.sin(big * 3.14) * 190 - bump * 90, 290, 76, T3('Switzerland', 'Schweiz', 'Schweiz'), { size: 42, rot: -(1 - big) * 5 + off * 0.12, a: 1 - gone }); }
  },
  // the lie is so long that somebody can sit on it
  lying(d) { const p = d.k(5, 0.9, 2.1); if (p) d.emo('🐦', 1330 - 290 * d.ease(p), 395 - Math.sin((1 - p) * 1.6) * 260, 104, { rot: p < 1 ? Math.sin(d.T * 20) * 0.14 : Math.sin(d.T * 2) * 0.05 }); },
  // one of them has known all along what the carrot is
  intruder(d) { const go = d.k(6, 1.3, 1.9), a = d.k(3, 0.5, 0.9); if (a) d.emo('🐰', 1510 + go * 420, go > 0 ? hopY(d, 730, 90, 11) : 730, 170, { s: d.back(a), flip: go > 0 }); if (d.k(4) && !go) d.emo('❤️', 1510, 600 - (d.t / 14) % 60, 44, { a: 0.9 }); },
  // the second slice
  first(d) { const p = d.k(3, 0.5, 0.6); if (p > 0 && !d.k(4, 0.1)) d.emo('🍞', 1080, -80 + 505 * p * p, 110, { rot: (1 - p) * 4 + 0.12 }); },
  // small arms
  timeline(d) { const a = d.k(3, 0.5) * (1 - d.k(4, 0.4, 1.4)); if (!a) return; const lean = Math.max(0, Math.sin(d.T * 3)); d.emo('🦖', 1370 - lean * 24, 640, 330, { rot: -lean * 0.07, a }); d.emo('📱', 1130, 700, 120, { rot: 0.25, a }); d.text('…', 1180, 480, 90, { a }); },
  hilo(d) { if (d.now(3)) d.emo('👀', 1230, 610, 84, { s: 1 - d.k(3, 0.3, 2.6) * 0.1, rot: Math.sin(d.T * 2) * 0.06 }); },
  // somebody has heard the name
  anagram(d) { const p = d.k(4, 1, 2.5); if (p) { d.emo('🐘', -220 + 440 * d.out(p), 690 - Math.abs(Math.sin(p * 9)) * 16, 360, { flip: true }); say(d, 500, 380, T3('Yes?', 'Ja?', 'Ja?'), d.k(4, 0.4, 3.5)); } },
  // it is all about the hair
  blur(d) { const p = d.k(8, 0.5, 2); if (p) d.emo('👑', 620, 40 + 62 * d.back(p), 150, { rot: -0.08 }); },
  // where the picture went
  flash(d) { const p = d.k(4, 0.5, 0.5) * (1 - d.k(6, 0.3)); if (p) { d.emo('🐸', 200, 720, 230, { s: d.back(p) * (1 + 0.03 * Math.sin(d.T * 8)) }); d.emo('🎈', 330, 800, 60, { a: p, rot: 0.6 }); say(d, 330, 545, T3('Burp.', 'Rülps.', 'Rap.'), d.k(4, 0.4, 1.3) * (1 - d.k(5, 0.3, 0.8))); } },
  // who snores here
  sound(d) { if (d.now(5)) d.emo('🐻', 760, 214 + Math.sin(d.T * 2) * 5, 190, { rot: 0.14 }); },
  // the model is not pleased
  doodle(d) { const a = d.k(2, 0.6, 0.6); if (a) d.emo('🐈', 1115, 760, 200, { s: d.back(a), rot: d.k(5, 0.2, 2.4) ? Math.sin(d.T * 7) * 0.06 : 0 }); say(d, 960, 610, T3('Me?!', 'Ich?!', 'Jag?!'), d.k(5, 0.4, 2.4)); },
  // a boot is a boot
  outline(d) { const p = d.k(6, 1.5, 2.8); if (p > 0 && p < 1) d.emo('⚽', 850 - p * 1000, 420 - Math.sin(p * 2.6) * 330, 84, { rot: -p * 14 }); },
  // one of them has the map
  map(d) { if (d.k(4, 0.2)) return; const X = 1390 - ((d.t / 11) % 1500), y = 240 + Math.sin(d.T * 3) * 14; if (d.k(0, 0.3, 1.2) && X > 190) { d.emo('🗺️', X - 34, y + 42, 54, { rot: 0.1 }); d.emo('🐦', X, y, 74); if (X < 900) d.text('?', X + 6, y - 62, 50); } },
  // the painted one has come to look at its portrait
  emoji(d) { const p = d.k(4, 1.6, 0.8); if (p > 0 && !d.k(5)) { d.emo('🦬', 1800 - 400 * d.out(p), 740 - (p < 1 ? Math.abs(Math.sin(d.T * 8)) * 12 : 0), 300); d.text('…', 1300, 590, 90, { a: d.k(4, 0.3, 2.6) }); } },
  // a singer without an invitation
  music(d) { const a = d.k(5, 0.5, 0.6) * (1 - d.k(7, 0.3)); if (a) { d.emo('🐈', 1120, hopY(d, 750, 14, 5), 190, { s: d.back(a) }); say(d, 1260, 590, T3('Meow!', 'Miau!', 'Mjau!'), d.k(5, 0.4, 1) * (1 - d.k(6, 0.2))); } },
  // everything swims backwards
  reverse(d) { if (d.k(4)) { const X = (d.t / 9) % 1900 - 140; d.emo('🐟', X, 770 + Math.sin(d.T * 2) * 18, 130, { a: d.k(4) }); d.emo('🐟', X - 230, 690 + Math.sin(d.T * 2 + 2) * 14, 80, { a: d.k(4) }); } },
  quip(d) { if (d.k(7)) d.emo('🦗', 1180, 740, 150, { s: d.back(d.k(7)) }); },
  // it has come to say goodbye
  cards(d) { const p = d.k(6, 1.2, 0.8); if (p) { const X = 1800 - 470 * d.out(p); d.emo('🐊', X, 740, 300); d.emo('🎩', X - 78, 655, 90, { rot: -0.1 }); } },
  // a visitor of the museum
  art(d) { const q = d.k(1, 3.4, 0.4); if (q > 0 && q < 1) { d.emo('🐁', 1650 - q * 1800, 812 - Math.abs(Math.sin(d.T * 12)) * 8, 100); d.emo('🧀', 1586 - q * 1800, 800 - Math.abs(Math.sin(d.T * 12)) * 8, 48); } },
  // it likes the picture very much
  draw(d) { const a = d.k(2, 0.5, 1.4) * (1 - d.k(3, 0.2)); if (a) { d.emo('🐈', 1230, 730, 260, { s: d.back(a) }); d.emo('❤️', 1190, 540 - (d.t / 12) % 70, 56, { a: d.k(2, 0.3, 3) }); } },
  // an elephant forgets nothing
  memory(d) { const p = d.k(10, 0.9); if (p) { d.emo('🐘', -200 + 470 * d.out(p), 720, 320, { flip: true }); say(d, 480, 520, '100 %', d.k(10, 0.4, 0.9)); } },
  // one thinks for itself
  majority(d) { if (!d.k(3, 0.2)) { const X = (d.t / 7) % 1950 - 160; d.emo('🐃', X, hopY(d, 745, 12, 7), 210, { flip: true }); d.emo('🎩', X + 62, hopY(d, 635, 12, 7), 66, { rot: 0.12 }); } },
  'guide-1'(d) { const a = d.k(2, 0.5, 0.8); if (a) { d.emo('🐿️', 1535, 775, 130, { s: d.back(a) }); d.emo('📱', 1480, 772, 60, { rot: 0.1, s: d.back(a) }); } },
  'guide-2'(d) { if (!d.k(1, 0.3)) d.emo('🐢', 120 + d.t * 0.045, 760, 130, { flip: true }); }
};
