// The expedition: the opening, the trail between the games and "the last one chooses". The server decides what happens when (lib/show.js); here it is only painted.
import { html, useState, useEffect, useRef, useTick, Avatar, fmtPts, sounds, now, getLang, vibrate, rpc, tt, screenText } from './lib.js';
import { theme } from './themes.js';

const T3 = (en, de, sv) => ({ de, sv })[getLang()] || en, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const KINDS = [
  ['The Sofa Panther', 'Der Sofapanther', 'Soffpantern'], ['The Lesser Button Presser', 'Der Kleine Knopfdrücker', 'Mindre knapptryckaren'], ['The Loud Know-it-all', 'Der Laute Besserwisser', 'Högljudda besserwissern'], ['The Common Snack Thief', 'Der Gemeine Snackdieb', 'Vanliga snackstjuven'],
  ['The Night-active Guesser', 'Der Nachtaktive Rater', 'Nattaktiva gissaren'], ['The Great Excuse Maker', 'Der Große Ausredenfinder', 'Stora bortförklararen'], ['The Two-legged Quiz Rat', 'Die Zweibeinige Quizratte', 'Tvåbenta frågesportsråttan'], ['The Slow Lightning', 'Der Langsame Blitz', 'Långsamma blixten'],
  ['The Lowland Cheerer', 'Der Flachland-Jubler', 'Låglandsjublaren'], ['The Rare Good Loser', 'Der Seltene Gute Verlierer', 'Sällsynta goda förloraren'], ['The Wild Card Shark', 'Der Wilde Kartenhai', 'Vilda korthajen'], ['The Long-eared Overthinker', 'Der Langohrige Grübler', 'Långörade grubblaren'],
  ['The Crested Show-off', 'Der Haubenangeber', 'Tofsskrytaren'], ['The Silent Winner', 'Der Lautlose Gewinner', 'Tysta vinnaren'], ['The Golden Crisp Eater', 'Der Goldene Chipsfresser', 'Gyllene chipsätaren'], ['The Migrating Phone Gazer', 'Der Wandernde Handygucker', 'Flyttande mobiltittaren']
];
// sky above, sky below, light at the horizon, far mountains, hills, near hills, ground, trail, lamp light
export const LOOK = {
  tux: ['#070e22', '#24437c', '#e7b872', '#2f4d86', '#1f3868', '#142750', '#0b1733', '#f4ecdb', '#ffd98a'], gatsby: ['#050807', '#1c4a3f', '#e2b85f', '#245a4c', '#184238', '#0f2f28', '#081a16', '#d3aa57', '#fbeec4'],
  seventies: ['#36110e', '#b5472a', '#f0b04a', '#c4592f', '#93321f', '#652019', '#36110e', '#fff3d9', '#ffd27a'], steampunk: ['#140b06', '#6b4322', '#e9a24f', '#7a4e2a', '#583519', '#3a210f', '#1f1108', '#f1cf86', '#ffc24d'],
  cyberpunk: ['#04060c', '#1b1f4a', '#e8445e', '#1d2f55', '#14233f', '#0c182b', '#060c16', '#2ad4c2', '#ff5f7c'], grid: ['#01060b', '#07304a', '#5fd4ff', '#0b4260', '#083149', '#052233', '#021019', '#a5edff', '#dff8ff'], classic: ['#0d1130', '#4b3f9e', '#ff9d6b', '#4a4196', '#352f74', '#241f55', '#141233', '#eef1ff', '#ffd24a']
};
export const rnd = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => (t = clamp(t), t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), out = t => 1 - (1 - clamp(t)) ** 3;
export const mixc = (a, b, k) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
export const rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
const WALK = 5200, START = 1200;

// Where the camera is and where everybody stands at this moment. D = the way from camp to camp in px
function plan(S, W, t, n) {
  const D = W * 0.8, A0 = n > 9 ? 0.055 : n > 6 ? 0.064 : n > 4 ? 0.076 : 0.092, room = W * 0.63, gap = Math.min(W * (A0 + 0.016), room / Math.max(1, S.walk.length - 1)), L = [...S.walk];
  const place = key => { const m = new Map(); let prev = Infinity; for (const w of [...L].sort((a, b) => b[key] - a[key] || a.rank - b.rank)) { const x = Math.min(w[key] * D, prev - gap); m.set(w.id, x); prev = x; }
    const A = [...m], top = A[0][1], least = gap * (A.length - 1), span = top - prev; if (span > room) A.forEach(([id, x], i) => m.set(id, top - gap * i - (top - x - gap * i) * (room - least) / (span - least))); return m; };   // everybody stays in the picture
  const to = place('pos'), from = S.stage === 'opening' ? to : place('from'), el = S.stage === 'trail' ? t - S.at - START : S.stage === 'table' ? -1 : 1e9, p = new Map();
  L.forEach((w, i) => { const d = (i * 0.37 % 1) * 700, k = ease((el - d) / (WALK - 700)), a = from.get(w.id), b = to.get(w.id); p.set(w.id, { x: a + (b - a) * k, moves: el > d && k < 1 && Math.abs(b - a) > 2 }); });
  const lead = m => Math.max(...m.values()), a = lead(from), b = lead(to), front = a + (b - a) * ease(el / WALK); let cam = front - W * 0.7;
  if (S.stage === 'opening') { const q = (t - S.trail) / Math.max(4000, S.until - S.trail - 1200), far = S.camps * D; cam = lead(to) - W * 0.62 + (far - W * 0.3) * (q <= 0 ? 0 : q < 0.42 ? ease(q / 0.42) : q < 0.6 ? 1 : 1 - ease((q - 0.6) / 0.4)); }
  return { D, p, cam, size: W * A0 };
}
const ground = (x, W, H) => H * 0.735 + (Math.sin(x / W * 2.1) * 0.022 + Math.sin(x / W * 4.7 + 1) * 0.011) * H;

function land(x, c, W, H, cam, D, camps, done, t, end) {
  const calm = still(), P = clamp((cam + W * 0.7) / (camps * D)), night = clamp(P * 1.15); let g = x.createLinearGradient(0, 0, 0, H * 0.75);
  g.addColorStop(0, c[0]); g.addColorStop(0.62, mixc(c[1], c[0], night * 0.45)); g.addColorStop(1, mixc(c[2], c[1], 0.25 + night * 0.6)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const a = (0.15 + night * 0.75) * (0.45 + 0.55 * (calm ? 1 : Math.sin(t / 700 + i * 2.3) ** 2)); x.globalAlpha = a; x.fillStyle = '#fff'; const r = (0.6 + rnd(i) * 1.5) * H / 900; x.beginPath(); x.arc((rnd(i + 50) * W * 1.1 - cam * 0.012 + W * 9) % (W * 1.1), rnd(i + 99) * H * 0.5, r, 0, 7); x.fill(); } x.globalAlpha = 1;
  // the sun goes down behind them, the moon comes up
  const sun = [W * (0.24 - night * 0.05), H * (0.42 + night * 0.4)], moon = [W * 0.2, H * (0.62 - night * 0.42)]; g = x.createRadialGradient(...sun, 0, ...sun, H * 0.45); g.addColorStop(0, rgba(c[2], 0.85 * (1 - night * 0.7))); g.addColorStop(0.16, rgba(c[2], 0.45 * (1 - night * 0.7))); g.addColorStop(1, rgba(c[2], 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = clamp((night - 0.35) * 2.5); g = x.createRadialGradient(...moon, 0, ...moon, H * 0.2); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W * 0.6, H * 0.7); x.fillStyle = '#fdf7e6'; x.beginPath(); x.arc(...moon, H * 0.042, 0, 7); x.fill(); x.globalAlpha = 1;
  const ridge = (k, base, amp, col, seed, step) => { x.fillStyle = col; x.beginPath(); x.moveTo(-10, H); const o = cam * k; for (let i = Math.floor(o / step) - 1; i <= Math.ceil((o + W) / step) + 1; i++) { x.lineTo(i * step - o, base - amp * (0.25 + 0.75 * rnd(i + seed))); } x.lineTo(W + 10, H); x.fill(); };
  ridge(0.06, H * 0.66, H * 0.2, mixc(c[3], c[1], 0.45), 7, W * 0.11);
  // the mountain: small and far away in the beginning, huge at the end
  const m = 0.3 + 0.8 * P ** 1.6, mh = H * 0.56 * m, mw = mh * 1.25, mx = W * (0.86 - 0.02 * P), my = H * 0.76, top = my - mh;
  g = x.createRadialGradient(mx, top, 0, mx, top, mh * 0.6); g.addColorStop(0, rgba(c[8], 0.5)); g.addColorStop(1, rgba(c[8], 0)); x.fillStyle = g; x.fillRect(mx - mh, top - mh, mh * 2, mh * 2);
  x.fillStyle = mixc(c[3], c[4], 0.35); x.beginPath(); x.moveTo(mx - mw, my); x.lineTo(mx - mw * 0.45, my - mh * 0.52); x.lineTo(mx - mw * 0.32, my - mh * 0.47); x.lineTo(mx, top); x.lineTo(mx + mw * 0.24, my - mh * 0.6); x.lineTo(mx + mw * 0.4, my - mh * 0.5); x.lineTo(mx + mw, my); x.fill();
  x.fillStyle = rgba('#000000', 0.2); x.beginPath(); x.moveTo(mx, top); x.lineTo(mx + mw * 0.24, my - mh * 0.6); x.lineTo(mx + mw * 0.4, my - mh * 0.5); x.lineTo(mx + mw, my); x.lineTo(mx + mw * 0.1, my); x.lineTo(mx + mw * 0.06, my - mh * 0.45); x.fill();
  x.fillStyle = mixc('#ffffff', c[1], 0.12); x.beginPath(); x.moveTo(mx, top); x.lineTo(mx - mw * 0.12, top + mh * 0.2); x.lineTo(mx - mw * 0.05, top + mh * 0.17); x.lineTo(mx + mw * 0.005, top + mh * 0.25); x.lineTo(mx + mw * 0.06, top + mh * 0.16); x.lineTo(mx + mw * 0.095, top + mh * 0.18); x.fill();
  const fl = mh * 0.14; x.strokeStyle = c[7]; x.lineWidth = Math.max(1.5, mh * 0.008); x.beginPath(); x.moveTo(mx, top + 2); x.lineTo(mx, top - fl); x.stroke(); x.fillStyle = c[8]; x.beginPath(); x.moveTo(mx, top - fl); const wv = calm ? 0 : Math.sin(t / 260) * fl * 0.08; x.quadraticCurveTo(mx + fl * 0.4, top - fl * 1.05 + wv, mx + fl * 0.8, top - fl * 0.78 + wv); x.quadraticCurveTo(mx + fl * 0.4, top - fl * 0.66 - wv, mx, top - fl * 0.5); x.fill();
  const hill = (k, base, amp, col, f) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); const o = cam * k; for (let i = 0; i <= 60; i++) { const X = i / 60 * W, u = (X + o) / W * f; x.lineTo(X, base - amp * (0.5 + 0.32 * Math.sin(u * 2.3) + 0.18 * Math.sin(u * 5.1 + 2))); } x.lineTo(W, H); x.fill(); };
  hill(0.2, H * 0.74, H * 0.13, c[4], 1.6);
  const tree = (X, Y, s, col, i) => { x.fillStyle = col; if (i % 3) { for (let q = 0; q < 3; q++) { const w = s * (0.34 - q * 0.08), y = Y - s * (0.12 + q * 0.27); x.beginPath(); x.moveTo(X - w, y); x.lineTo(X, y - s * 0.42); x.lineTo(X + w, y); x.fill(); } x.fillRect(X - s * 0.03, Y - s * 0.14, s * 0.06, s * 0.16); } else { x.fillRect(X - s * 0.03, Y - s * 0.4, s * 0.06, s * 0.42); x.beginPath(); x.ellipse(X, Y - s * 0.6, s * 0.36, s * 0.26, 0, 0, 7); x.ellipse(X + s * 0.2, Y - s * 0.48, s * 0.22, s * 0.16, 0, 0, 7); x.fill(); } };
  hill(0.45, H * 0.78, H * 0.1, c[5], 2.3); { const o = cam * 0.45, st = W * 0.075; for (let i = Math.floor(o / st) - 1; i <= (o + W) / st + 1; i++) if (rnd(i + 300) > 0.35) { const X = i * st - o + rnd(i) * st * 0.6, u = (X + o) / W * 2.3, Y = H * 0.78 - H * 0.1 * (0.5 + 0.32 * Math.sin(u * 2.3) + 0.18 * Math.sin(u * 5.1 + 2)); tree(X, Y + 3, H * (0.07 + 0.06 * rnd(i + 5)), c[5], i + 9000); } }
  // the ground they walk on
  g = x.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, mixc(c[6], c[4], 0.35)); g.addColorStop(0.3, c[6]); g.addColorStop(1, mixc(c[6], '#000000', 0.5)); x.fillStyle = g; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 80; i++) { const X = i / 80 * W; x.lineTo(X, ground(X + cam, W, H)); } x.lineTo(W, H); x.fill();
  const x0 = Math.max(-cam, -20), x1 = Math.min(W + 20, end || cam + W > camps * D ? camps * D + W * 0.35 - cam : W + 20), dash = W * 0.017; x.fillStyle = rgba(c[7], 0.75); for (let i = Math.ceil((x0 + cam) / dash / 2); i * dash * 2 - cam < x1; i++) { const X = i * dash * 2 - cam, y = ground(X + cam, W, H) + H * 0.022; x.beginPath(); x.ellipse(X, y, dash * 0.42, H * 0.0055, 0, 0, 7); x.fill(); }
  // the camps
  for (let k = 0; k <= camps; k++) {
    const X = k * D - cam + W * 0.075, Y = ground(X + cam, W, H) + 2; if (X < -W * 0.3 || X > W * 1.2) continue; const lit = k <= done;
    if (!k) { const s = H * 0.15, C = mixc(c[2], c[5], 0.35); x.fillStyle = C; const box = (a, b, w, h, r) => { x.beginPath(); x.roundRect(X + a * s, Y - b * s, w * s, h * s, r * s); x.fill(); }; box(-0.9, 0.95, 1.8, 0.7, 0.16); x.fillStyle = mixc(c[2], c[5], 0.12); box(-0.75, 0.5, 0.74, 0.26, 0.07); box(0.01, 0.5, 0.74, 0.26, 0.07); x.fillStyle = mixc(c[2], c[5], 0.5); box(-1.05, 0.62, 0.3, 0.56, 0.1); box(0.75, 0.62, 0.3, 0.56, 0.1); box(-0.95, 0.08, 0.1, 0.1, 0.02); box(0.85, 0.08, 0.1, 0.1, 0.02);
      const lx = X + s * 1.45; x.fillStyle = c[7]; x.fillRect(lx - s * 0.02, Y - s * 1.3, s * 0.04, s * 1.3); g = x.createRadialGradient(lx, Y - s * 1.3, 0, lx, Y - s * 1.3, s * 1.5); g.addColorStop(0, rgba(c[8], 0.55)); g.addColorStop(1, rgba(c[8], 0)); x.fillStyle = g; x.fillRect(lx - s * 1.5, Y - s * 2.8, s * 3, s * 3); x.fillStyle = c[8]; x.beginPath(); x.moveTo(lx - s * 0.17, Y - s * 1.55); x.lineTo(lx + s * 0.17, Y - s * 1.55); x.lineTo(lx + s * 0.28, Y - s * 1.2); x.lineTo(lx - s * 0.28, Y - s * 1.2); x.fill(); continue; }
    const s = H * 0.14; if (lit) { const f = calm ? 1 : 0.88 + 0.12 * Math.sin(t / 90 + k) * Math.sin(t / 137); g = x.createRadialGradient(X, Y - s * 0.3, 0, X, Y - s * 0.3, s * 2.4); g.addColorStop(0, rgba(c[8], 0.5 * f)); g.addColorStop(1, rgba(c[8], 0)); x.fillStyle = g; x.fillRect(X - s * 2.4, Y - s * 2.7, s * 4.8, s * 4.8); }
    x.fillStyle = lit ? mixc(c[2], c[5], 0.3) : mixc(c[3], c[5], 0.5); x.beginPath(); x.moveTo(X - s * 0.75, Y); x.lineTo(X, Y - s); x.lineTo(X + s * 0.75, Y); x.fill(); x.fillStyle = lit ? c[8] : mixc(c[5], '#000000', 0.4); x.beginPath(); x.moveTo(X - s * 0.2, Y); x.lineTo(X, Y - s * 0.72); x.lineTo(X + s * 0.2, Y); x.fill();
    if (lit) { const fx = X - s * 1.15; for (let q = 0; q < 3; q++) { const h = s * (0.42 - q * 0.11) * (calm ? 1 : 0.85 + 0.2 * Math.sin(t / 80 + q * 2 + k)); x.fillStyle = [c[2], c[8], '#fffbe8'][q]; x.beginPath(); x.moveTo(fx - s * (0.13 - q * 0.035), Y); x.quadraticCurveTo(fx - s * 0.12, Y - h * 0.5, fx, Y - h); x.quadraticCurveTo(fx + s * 0.12, Y - h * 0.5, fx + s * (0.13 - q * 0.035), Y); x.fill(); } }
  }
  if (!calm) for (let i = 0; i < 16; i++) { const X = ((rnd(i) * W * 1.3 - cam * 0.9 + t * 0.006 * (rnd(i + 4) - 0.5)) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.1, Y = H * (0.55 + 0.2 * rnd(i + 8)) + Math.sin(t / 900 + i) * H * 0.02; x.globalAlpha = night * (0.3 + 0.7 * Math.sin(t / 500 + i * 1.7) ** 2); x.fillStyle = c[8]; x.beginPath(); x.arc(X, Y, H * 0.0035, 0, 7); x.fill(); } x.globalAlpha = 1;
}
// Two legs and a shadow. (cx, floor) = where the feet are, s = size of the face; returns how high the face is above the floor
export function legs(x, cx, floor, s, col, step, moves) {
  const L = s * 0.3, hop = moves ? Math.abs(Math.sin(step)) * s * 0.07 : 0, y = floor - L - hop; x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, floor + 2, s * 0.42, s * 0.07, 0, 0, 7); x.fill(); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = Math.max(2, s * 0.075);
  for (const d of [-1, 1]) { const a = moves ? Math.sin(step) * d : 0, hx = cx + d * s * 0.14, fx = hx + a * s * 0.22, fy = floor - (moves ? Math.max(0, Math.cos(step) * d) * s * 0.1 : 0); x.beginPath(); x.moveTo(hx, y - s * 0.04); x.quadraticCurveTo(hx + a * s * 0.05 + s * 0.05, (y + fy) / 2, fx, fy); x.lineTo(fx + s * 0.11, fy); x.stroke(); }
  return L + hop;
}
const people = s => id => s.players.find(p => p.id === id) || s.teams.find(t => t.id === id) || { id, name: '?' };

function Land({ s }) {
  const box = useRef(null), cv = useRef(null), cur = useRef(null); cur.current = s.show; const S = s.show, by = people(s), n = S.walk.length, open = S.stage === 'opening';
  useEffect(() => {
    let id; const frame = () => {
      id = requestAnimationFrame(frame); const B = box.current, C = cv.current, S = cur.current; if (!B || !C || !S) return; const W = B.clientWidth, H = B.clientHeight; if (!W || !H) return; const R = Math.min(1.5, devicePixelRatio || 1); if (C.width !== Math.round(W * R) || C.height !== Math.round(H * R)) { C.width = Math.round(W * R); C.height = Math.round(H * R); }
      const x = C.getContext('2d'), t = now(), c = LOOK[theme()] || LOOK.classic, many = S.who?.length || S.walk.length, P = plan(S, W, t, S.stage === 'opening' ? many : S.walk.length); x.setTransform(R, 0, 0, R, 0, 0); land(x, c, W, H, P.cam, P.D, S.camps, S.done, t, S.end);
      const put = (key, X, floor, size, rot, op, leg) => { const el = B.querySelector(`[data-w="${key}"]`); if (el) el.classList.toggle('big', size > P.size * 1.4); if (el) el.style.cssText = `width:${size}px;height:${size}px;font-size:${size}px;opacity:${op};transform:translate(${X - size / 2}px,${floor - leg - size}px) rotate(${rot}deg)`; };
      const seen = S.stage === 'table' ? clamp(1 - (t - S.at) / 400) : S.stage === 'trail' ? clamp((t - S.at) / 500) : 1;   // behind the table with all points nobody walks
      if (S.stage === 'opening') {   // one after the other: big in the middle, then small to the others
        const gap = Math.min(P.size + W * 0.016, W * 0.8 / Math.max(1, many - 1));
        S.who.forEach((w, i) => { const q = (t - S.enter - i * S.each) / S.each, col = [...B.querySelectorAll('[data-w]')].find(e => e.dataset.w === w.id)?.dataset.c || '#fff', hx = W * 0.07 + i * gap - W * 0.62 - P.cam, hy = ground(hx + P.cam, W, H) + H * 0.02; if (q < 0) return put(w.id, -900, 0, 10, 0, 0, 0);
          const inn = out(q / 0.24), go = ease((q - 0.76) / 0.24), big = H * 0.36, size = big + (P.size - big) * go, X = q < 0.76 ? -big + (W / 2 + big) * inn : W / 2 + (hx - W / 2) * go, fl = q < 0.76 ? H * 0.8 : H * 0.8 + (hy - H * 0.8) * go, moves = !still() && (q < 0.24 || (q > 0.76 && q < 1)), st = t / 75; put(w.id, X, fl, size, moves ? Math.sin(st) * 5 : 0, 1, legs(x, X, fl, size, col, st, moves)); });
      } else S.walk.forEach((w, i) => { const m = P.p.get(w.id), X = m.x - P.cam, fl = ground(m.x, W, H) + H * 0.02, st = t / 110 + i * 1.7, moves = m.moves && !still(), el = B.querySelector(`[data-w="${w.id}"]`); x.globalAlpha = seen; put(w.id, X, fl, P.size, moves ? Math.sin(st) * 5 : 0, seen, legs(x, X, fl, P.size, el?.dataset.c || '#fff', st, moves)); x.globalAlpha = 1; });
      for (const el of B.querySelectorAll('[data-camp]')) { const k = Number(el.dataset.camp), X = k * P.D - P.cam + W * 0.075; el.style.cssText = X < -200 || X > W + 200 ? 'display:none' : `transform:translate(${X}px,${ground(X + P.cam, W, H) - H * 0.15}px) translate(-50%,-100%)`; }
    };
    id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, []);
  const list = open ? S.who.map(w => ({ ...by(w.id), rank: 0 })) : S.walk.map(w => ({ ...by(w.id), rank: S.stage === 'table' ? w.old : w.rank, up: S.stage === 'table' ? 0 : w.up }));
  return html`<div class="jn-land" ref=${box}><canvas ref=${cv} aria-hidden="true"></canvas>
    ${Array.from({ length: S.camps }, (_, i) => html`<div class=${'jn-sign' + (i < S.done ? ' lit' : '')} key=${i} data-camp=${i + 1}>${i < S.done ? S.icons[i] : i === S.done && S.choice ? S.choice.icon : '?'}</div>`)}
    ${list.map(p => html`<div class=${'ped-a jn-a' + (S.picker === p.id ? ' on' : '')} key=${p.id} data-w=${p.id} data-c=${p.color || '#fff'} style="opacity:0"><${Avatar} p=${p} size=${100} />${p.rank > 0 && html`<i class=${'jn-rank' + (p.rank === 1 ? ' first' : '')}>${p.rank}</i>`}${p.up ? html`<i class=${'jn-up ' + (p.up > 0 ? 'u' : 'd')}>${p.up > 0 ? '▲' : '▼'}${Math.abs(p.up)}</i>` : ''}<b class="jn-nm" style=${`font-size:${Math.min(0.24, 1.9 / Math.max(6, String(p.name).length))}em`}>${p.name}</b></div>`)}</div>`;
}
// What George says, word for word
export function Say({ line, s, late = 1200 }) {
  useTick(200); if (!line) return null; const t = now(); if (t < line.at - 150 || t > line.at + line.ms + late) return null; const by = people(s);
  return html`<div class="jn-say" key=${line.id + line.at}>${line.who?.length > 0 && html`<div class="jn-who">${line.who.map(id => { const p = by(id); return html`<span key=${id}><${Avatar} p=${p} size=${Math.round(innerHeight * 0.06)} /><b>${p.name}</b></span>`; })}</div>`}<p>${line.text}</p></div>`;
}
// All points after a game: first the old order, then everybody moves to the new place
const MOVE = 2600, Arrow = ({ up }) => html`<span class=${'jt-ar ' + (up > 0 ? 'u' : up < 0 ? 'd' : '')}>${up > 0 ? `▲${up}` : up < 0 ? `▼${-up}` : '●'}</span>`;
function Table({ s }) {
  const S = s.show, t = useNow() - S.at, by = people(s), n = S.walk.length, two = n > 7, per = two ? Math.ceil(n / 2) : n, moved = S.first || t > MOVE, h = Math.min(8.6, 66 / per), k = still() ? 1 : clamp((t - 700) / 1500), before = [...S.walk].sort((a, b) => (a.old || 99) - (b.old || 99) || a.rank - b.rank);
  useEffect(() => { if (moved && !S.first && S.walk.some(w => w.up)) sounds.climb(); else if (S.first) sounds.points(); }, [moved]);
  return html`<div class=${'jt' + (two ? ' two' : '')} style=${`height:${per * h}vh;--h:${h}vh`}>${S.walk.map((w, i) => { const p = by(w.id), at = moved ? i : before.indexOf(w), c = two && at >= per ? 1 : 0; return html`<div key=${w.id} class=${'jt-row' + (moved && w.rank === 1 ? ' first' : '') + (moved && w.up > 0 ? ' up' : moved && w.up < 0 ? ' down' : '')} style=${`transform:translate(${c * 104}%,${(at - c * per) * h}vh)`}>
    <b class="n">${moved ? w.rank : w.old || ''}</b><${Avatar} p=${p} size=${Math.round(innerHeight * h / 100 * 0.72)} /><span class="nm">${p.name}</span>${!S.first && html`<${Arrow} up=${moved ? w.up : 0} />`}<i class="gain">${w.gain ? (w.gain > 0 ? '+' : '') + fmtPts(w.gain) : ''}</i><b class="sc">${fmtPts(k < 1 ? Math.round(w.score - w.gain * (1 - out(k))) : w.score)}</b></div>`; })}</div>`;
}
const useNow = () => { useTick(60); return now(); };
const PickHead = ({ p }) => html`<${Avatar} p=${p} size=${Math.round(innerHeight * 0.085)} ring="#fff" /><span>${T3(`${p.name} is last and chooses the next game`, `${p.name} ist Letzter und wählt das nächste Spiel`, `${p.name} ligger sist och väljer nästa spel`)}</span>`;
export function JourneyTV({ s }) {
  useTick(200); const S = s.show, by = people(s), t = now(), open = S.stage === 'opening', i = open ? Math.floor((t - S.enter) / S.each) : -1, w = open && i >= 0 && S.who[i], q = w ? (t - S.enter) / S.each - i : 0, line = S.lines.find(l => t < l.at + l.ms + 1000 && t > l.at - 150);
  return html`<div class="jn" data-stage=${S.stage}>${s.settings.journey && html`<${Land} key="land" s=${s} />`}
    <div class="jn-top">${open ? (t < S.enter ? html`<div class="jn-title">${T3('The expedition', 'Die Expedition', 'Expeditionen')}</div>` : w && q > 0.1 && q < 0.8 ? html`<div class="jn-card" key=${w.id}><b>${by(w.id).name}</b><span>${KINDS[w.kind % KINDS.length][Math.max(0, ['en', 'de', 'sv'].indexOf(getLang()))]}</span></div>` : '')
      : S.stage === 'table' ? html`<div class="jt-wrap"><div class="jn-ph">${T3('All points', 'Alle Punkte', 'Alla poäng')} <small>· ${S.end ? T3('after all games', 'nach allen Spielen', 'efter alla spel') : T3(`after ${S.done} of ${S.camps} games`, `nach ${S.done} von ${S.camps} Spielen`, `efter ${S.done} av ${S.camps} spel`)}</small></div><${Table} key=${S.at} s=${s} /></div>`
      : S.stage === 'trail' ? html`<div class="jn-small">${S.end ? T3('All games are behind you', 'Alle Spiele liegen hinter euch', 'Alla spel ligger bakom er') : T3(`${S.done} of ${S.camps} games done`, `${S.done} von ${S.camps} Spielen geschafft`, `${S.done} av ${S.camps} spel klara`)}</div>`
      : html`<div class="jn-pick"><div class="jn-ph">${S.stage === 'picked' ? html`<span>${T3('The path leads to', 'Der Weg führt zu', 'Stigen leder till')} …</span>` : html`<${PickHead} p=${by(S.picker)} />`}</div><div class="jn-opts">${S.options.map((o, k) => html`<div key=${o.key} class=${S.choice ? (S.choice.key === o.key ? 'yes' : 'no') : ''} style=${`animation-delay:${k * 0.15}s`}><i>${o.icon}</i><b>${o.name}</b></div>`)}</div>${S.stage === 'pick' && html`<div class="jn-bar"><i style=${`width:${clamp((S.until - t) / 20000) * 100}%`}></i></div>`}</div>`}</div>
    <${Say} line=${line} s=${s} /></div>`;
}
// The phones
export function JourneyPad({ s }) {
  useTick(250); const S = s.show, me = s.me, mine = S.picker === me.id, t = now(), my = S.stage === 'opening' ? S.who.findIndex(w => w.id === me.id) : -1, turn = my >= 0 && t >= S.enter + my * S.each && t < S.enter + (my + 1) * S.each, [sent, setSent] = useState('');
  useEffect(() => { if (turn || (mine && S.stage === 'pick')) vibrate(mine ? [80, 60, 80] : 60); }, [turn, mine && S.stage]);
  const p = s.players.find(x => x.id === me.id) || me, pk = s.players.find(x => x.id === S.picker), place = S.walk.find(w => w.id === me.id || w.id === me.teamId)?.rank;
  if (S.stage === 'pick' && mine) return html`<div class="card center jn-pad"><h2>${T3('You choose!', 'Du wählst!', 'Du väljer!')}</h2><p class="muted">${T3('You are last, so the next game is yours.', 'Du bist Letzter, also gehört das nächste Spiel dir.', 'Du ligger sist, så nästa spel är ditt.')}</p>${S.options.map(o => html`<button type="button" key=${o.key} class="block jn-btn" disabled=${!!sent} onClick=${() => { setSent(o.key); vibrate(20); rpc('pickGame', { key: o.key }).catch(() => setSent('')); }}><i>${o.icon}</i><b>${o.name}</b></button>`)}</div>`;
  if (S.stage === 'picked') return html`<div class="card center jn-pad"><div class="ph-icon" style="font-size:64px">${S.choice.icon}</div><h2>${S.choice.name}</h2><p class="muted">${T3(`Chosen by ${pk?.name || '?'}`, `Gewählt von ${pk?.name || '?'}`, `Valt av ${pk?.name || '?'}`)}</p></div>`;
  if (S.stage === 'table') { const by = people(s); return html`<div class="card"><h3 class="center">${T3('All points', 'Alle Punkte', 'Alla poäng')}</h3>${S.walk.map(w => html`<div class=${'orow rtp' + ([me.id, me.teamId].includes(w.id) ? ' me' : '')} key=${w.id}><span class="n">${w.rank}</span><${Avatar} p=${by(w.id)} size=${30} /><b>${by(w.id).name}</b><span>${!S.first && html`<${Arrow} up=${w.up} />`}</span><b>${fmtPts(w.score)}</b></div>`)}</div>`; }
  return html`<div class="card center jn-pad"><${Avatar} p=${p} size=${turn ? 170 : 110} /><h2>${turn ? T3('Your entrance!', 'Dein Auftritt!', 'Din entré!') : screenText('Look at the TV!')}</h2>${S.stage === 'opening' ? html`<p class="muted">${T3('The expedition begins.', 'Die Expedition beginnt.', 'Expeditionen börjar.')}</p>` : S.stage === 'pick' ? html`<p class="mid">${T3(`${pk?.name} is choosing the next game …`, `${pk?.name} wählt das nächste Spiel …`, `${pk?.name} väljer nästa spel …`)}</p>` : place && html`<p class="mid">${T3('You are in place', 'Du bist auf Platz', 'Du ligger på plats')} <b>${place}</b></p>`}</div>`;
}
// The game master
export function JourneyHost({ s, act }) {
  const S = s.show, pk = s.players.find(x => x.id === S.picker);
  return html`<div class="card center"><div style="font-size:48px">🧭</div><h2>${S.stage === 'opening' ? T3('The expedition begins', 'Die Expedition beginnt', 'Expeditionen börjar') : S.stage === 'table' ? T3('All points', 'Alle Punkte', 'Alla poäng') : S.stage === 'pick' ? T3(`${pk?.name} is choosing the next game`, `${pk?.name} wählt das nächste Spiel`, `${pk?.name} väljer nästa spel`) : S.stage === 'picked' ? `${S.choice.icon} ${S.choice.name}` : T3('On the way', 'Unterwegs', 'På väg')}</h2>
    <p class="small muted">${T3('It goes on by itself. With the green button you go on at once.', 'Es geht von allein weiter. Mit dem grünen Knopf geht es sofort weiter.', 'Det går vidare av sig självt. Med den gröna knappen går det vidare direkt.')}</p>
    ${S.stage === 'pick' && html`<p class="small mt">${T3('Phone gone? Tap the game here:', 'Handy weg? Tippe das Spiel hier an:', 'Mobilen borta? Tryck på spelet här:')}</p>${S.options.map(o => html`<button type="button" key=${o.key} class="block sec mt" onClick=${() => act('show.pick', { key: o.key })}>${o.icon} ${o.name}</button>`)}`}</div>`;
}
export function JourneySwitch({ s, act }) {
  const on = s.settings.journey, box = (k, v, text) => html`<label class="inl small mt"><input type="checkbox" checked=${v} onChange=${e => act('settings.set', { [k]: e.target.checked })} /> <span>${text}</span></label>`;
  return html`<div class="card"><h3>🧭 <span>${T3('Expedition', 'Expedition', 'Expedition')}</span></h3><p class="small muted">${T3('Everybody walks in at the start, between the games you walk to the mountain, and George comments.', 'Am Anfang kommen alle herein, zwischen den Spielen lauft ihr zum Berg, und George kommentiert.', 'I början kommer alla in, mellan spelen går ni mot berget, och George kommenterar.')}</p>${box('journey', on, T3('The evening is an expedition', 'Der Abend ist eine Expedition', 'Kvällen är en expedition'))}${on && html`<br />${box('lastPicks', s.settings.lastPicks, T3('Whoever is last chooses the next game', 'Wer Letzter ist, wählt das nächste Spiel', 'Den som ligger sist väljer nästa spel'))}`}</div>`;
}
