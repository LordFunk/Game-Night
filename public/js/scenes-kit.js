// The little stage of the game introductions (scenes.js): a picture of 1600 x 900, painted new in every frame. The scenes only say what is there and when.
import { LOOK, legs, mixc, rgba, rnd, clamp, ease, out } from './journey.js';
import { getLang } from './lib.js';
import { theme } from './themes.js';
import { Puppet, CREAM } from './paper.js';
import { scenery, lawn, cabin, nightsky, fir } from './paper-land.js';
import { sticker } from './paper-zoo.js';

export const T3 = (en, de, sv) => ({ de, sv })[getLang()] || en;
const EMO = '"Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif', FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', OPT = ['#e5484d', '#3e63dd', '#f5b324', '#30a46c'], PI2 = Math.PI * 2, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const back = t => (t = clamp(t), 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);
const photos = new Map(), photo = u => { if (!photos.has(u)) { const i = new Image(); i.src = u; photos.set(u, i); } const i = photos.get(u); return i.complete && i.naturalWidth ? i : null; };

// at: when every sentence starts (ms), t: now (ms), friends: the players
export function kit(x, at, t, friends) {
  const c = LOOK[theme()] || LOOK.classic, n = at.length - 1, calm = still(), T = calm ? 0 : t / 1000;
  // k(3) goes from 0 to 1 when the 4th sentence starts; k(3, .5, 1) half a second long, one second later
  const k = (i, dur = 0.6, late = 0) => clamp((t - (at[Math.min(i, n)] ?? 0) - late * 1000) / (dur * 1000)), now = i => t >= at[i] && t < (at[i + 1] ?? 1e12), len = i => ((at[i + 1] ?? at[i] + 3000) - at[i]) / 1000;
  const d = {
    x, c, t, T, k, now, len, n, rnd, clamp, ease, out, back, mixc, rgba, OPT, calm, W: 1600, H: 900,
    // after sentence i, spread over its whole length: steps(3, 5) = 0..5 things have come
    steps: (i, count, part = 0.8) => Math.floor(clamp((t - at[i]) / (len(i) * 1000 * part)) * count + (t >= at[i] ? 0.999 : 0)),
    through: (i, part = 1) => clamp((t - at[i]) / (len(i) * 1000 * part)),
    save(fn, { x: X = 0, y: Y = 0, rot = 0, s = 1, sx, a = 1 } = {}) { if (a <= 0 || s <= 0) return; x.save(); x.globalAlpha *= a; x.translate(X, Y); if (rot) x.rotate(rot); x.scale(sx ?? s, s); fn(); x.restore(); },
    rect(X, Y, w, h, r, col, line, lw = 5) { x.beginPath(); x.roundRect(X, Y, w, h, r); if (col) { x.fillStyle = col; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } },
    circle(X, Y, r, col, line, lw = 5) { if (r <= 0) return; x.beginPath(); x.arc(X, Y, r, 0, PI2); if (col) { x.fillStyle = col; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } },
    line(pts, col, lw = 6, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.stroke(); x.setLineDash([]); },
    text(s, X, Y, size, { col = '#fff', align = 'center', w = 800, max, a = 1, italic } = {}) { if (a <= 0) return; x.save(); x.globalAlpha *= a; x.font = `${italic ? 'italic ' : ''}${w} ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, X, Y, max); x.restore(); },
    emo(ch, X, Y, size, { rot = 0, flip, a = 1, s = 1 } = {}) { if (a <= 0 || s <= 0) return; x.save(); x.globalAlpha *= a; x.translate(X, Y); if (rot) x.rotate(rot); x.scale((flip ? -1 : 1) * s, s); x.font = `${size}px ${EMO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(ch, 0, size * 0.05); x.restore(); },
    glow(X, Y, r, col, a = 0.6) { if (a <= 0 || r <= 0) return; const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); },
    edge() { x.fill(); },
    // ---- the place: night 0 = evening light, 1 = deep night
    sky(night = 0.5, { hills = true, floor = 690, stars = true, move = 0 } = {}) {
      const g = x.createLinearGradient(0, 0, 0, floor); g.addColorStop(0, c[0]); g.addColorStop(0.65, mixc(c[1], c[0], night * 0.5)); g.addColorStop(1, mixc(c[2], c[1], 0.3 + night * 0.6)); x.fillStyle = g; x.fillRect(0, 0, 1600, 900);
      if (stars) for (let i = 0; i < 60; i++) { x.globalAlpha = (0.15 + night * 0.7) * (0.5 + 0.5 * Math.sin(T * 1.6 + i * 2.1) ** 2); d.circle(rnd(i) * 1600, rnd(i + 70) * 430, 1 + rnd(i + 9) * 2, '#fff'); } x.globalAlpha = 1;
      const row = (y, amp, col, f, sp) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 900); for (let i = 0; i <= 50; i++) { const X = i * 32; x.lineTo(X, y - amp * (0.5 + 0.35 * Math.sin((X + move * sp) / 1600 * f) + 0.15 * Math.sin((X + move * sp) / 1600 * f * 2.7 + 2))); } x.lineTo(1600, 900); x.fill(); };
      if (hills) { row(floor - 30, 150, c[4], 6, 0.3); row(floor, 90, c[5], 9, 0.6); } d.floor(floor);
    },
    floor(y = 690) { const g = x.createLinearGradient(0, y, 0, 900); g.addColorStop(0, mixc(c[6], c[4], 0.4)); g.addColorStop(0.25, c[6]); g.addColorStop(1, mixc(c[6], '#000000', 0.45)); x.fillStyle = g; x.fillRect(0, y, 1600, 900 - y); },
    room(light = 1) { const g = x.createLinearGradient(0, 0, 0, 690); g.addColorStop(0, mixc(c[5], c[0], 0.4)); g.addColorStop(1, mixc(c[4], c[5], 0.5)); x.fillStyle = g; x.fillRect(0, 0, 1600, 900); d.floor(690); x.fillStyle = rgba(c[2], 0.12); x.fillRect(0, 682, 1600, 8); if (light) d.glow(800, 330, 800, c[8], 0.16 * light); },
    dark() { x.fillStyle = mixc(c[0], '#000000', 0.35); x.fillRect(0, 0, 1600, 900); },
    tree(X, Y, s, col = c[5]) { x.fillStyle = col; for (let q = 0; q < 3; q++) { const w = s * (0.34 - q * 0.08), y = Y - s * (0.12 + q * 0.27); x.beginPath(); x.moveTo(X - w, y); x.lineTo(X, y - s * 0.42); x.lineTo(X + w, y); x.fill(); } x.fillRect(X - s * 0.03, Y - s * 0.14, s * 0.06, s * 0.16); },
    sled(X, Y, s) { d.rect(X - s * 0.46, Y - s * 0.1, s * 0.92, s * 0.1, s * 0.04, '#b9772f', '#5e3814', s * 0.02); d.line([[X - s * 0.5, Y + s * 0.08], [X + s * 0.42, Y + s * 0.08], [X + s * 0.56, Y - s * 0.05]], '#5e3814', s * 0.045); for (const q of [-0.3, 0.25]) d.line([[X + q * s, Y], [X + q * s, Y + s * 0.07]], '#5e3814', s * 0.035); },
    bush(X, Y, s, col = mixc(c[4], c[5], 0.4)) { for (const [a, b, r] of [[-0.5, -0.2, 0.32], [-0.15, -0.38, 0.42], [0.3, -0.3, 0.38], [0.6, -0.16, 0.28], [0, -0.12, 0.5]]) d.circle(X + a * s, Y + b * s, r * s, col); },
    sofa(X, Y, s) { const C = mixc(c[2], c[5], 0.35), b = (a, bb, w, h, r, col) => d.rect(X + a * s, Y - bb * s, w * s, h * s, r * s, col); b(-0.9, 0.95, 1.8, 0.7, 0.16, C); b(-0.75, 0.5, 0.74, 0.26, 0.07, mixc(c[2], c[5], 0.12)); b(0.01, 0.5, 0.74, 0.26, 0.07, mixc(c[2], c[5], 0.12)); b(-1.05, 0.62, 0.3, 0.56, 0.1, mixc(c[2], c[5], 0.5)); b(0.75, 0.62, 0.3, 0.56, 0.1, mixc(c[2], c[5], 0.5)); },
    // ---- the animals of the evening: the players themselves. (X, Y) = the feet
    guy(i, X, Y, s, { walk, face, look = 0, hop = 0, a = 1, col, sit, low } = {}) {
      if (a <= 0) return; if (!low) Y = Math.min(Y, 772); const p = friends[((i % friends.length) + friends.length) % friends.length], C = col || p.color || OPT[i % 4]; x.save(); x.globalAlpha *= a; const st = T * 9 + i * 1.7, up = Y - hop * s, up2 = sit ? s * 0.06 : legs(x, X, up, s, C, st, !!walk && !calm), cy = up - up2 - s / 2, r = s / 2;
      x.translate(X, cy); if (walk && !calm) x.rotate(Math.sin(st) * 0.07); if (look) x.rotate(look); d.circle(0, 0, r + s * 0.045, '#fff'); d.circle(0, 0, r, C); const im = !face && p.photo && photo(p.photo);
      if (im) { x.save(); x.beginPath(); x.arc(0, 0, r, 0, PI2); x.clip(); const q = Math.max(s / im.naturalWidth, s / im.naturalHeight); x.drawImage(im, -im.naturalWidth * q / 2, -im.naturalHeight * q / 2, im.naturalWidth * q, im.naturalHeight * q); x.restore(); }
      else if (face || p.emoji) d.emo(face || p.emoji, 0, 0, s * 0.66); else d.text(String(p.name || '?').slice(0, 1).toUpperCase(), 0, s * 0.03, s * 0.5); x.restore(); return cy;
    },
    crowd(n, X, Y, gap, s, o = {}) { for (let i = 0; i < n; i++) d.guy(i, X + (i - (n - 1) / 2) * gap, Y, s, typeof o === 'function' ? o(i) : o); },
    // ---- things
    tv(X, Y, w, h, draw, { a = 1, s = 1, on = 1 } = {}) { d.save(() => { d.rect(-w / 2 - 16, -h / 2 - 16, w + 32, h + 32, 22, '#0b0d14', '#4a5068', 5); d.rect(-w * 0.16, h / 2 + 16, w * 0.32, 16, 4, '#0b0d14'); d.glow(0, 0, w * 0.75, c[8], 0.14 * on); x.save(); x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 10); x.clip(); d.rect(-w / 2, -h / 2, w, h, 0, on ? mixc(c[1], c[0], 0.35) : '#05060a'); if (on) draw?.(w, h); x.restore(); }, { x: X, y: Y, s, a }); },
    // a phone of 200 x 380 units; draw gets the screen from (-88,-165) to (88,165)
    phone(X, Y, s, draw, { a = 1, rot = 0 } = {}) { d.save(() => { d.rect(-100, -190, 200, 380, 28, '#0b0d14', '#666d88', 5); x.save(); x.beginPath(); x.roundRect(-88, -166, 176, 332, 16); x.clip(); d.rect(-88, -166, 176, 332, 0, mixc(c[4], c[0], 0.55)); draw?.(); x.restore(); }, { x: X, y: Y, s, a, rot }); },
    card(X, Y, w, h, s, { col = '#fff6e2', ink = '#1c1408', size, a = 1, sc = 1, rot = 0, mark, line } = {}) { d.save(() => { d.rect(-w / 2 + 5, -h / 2 + 8, w, h, 16, 'rgba(0,0,0,.3)'); d.rect(-w / 2, -h / 2, w, h, 16, col, line, 6); d.text(s, 0, 2, size || Math.min(h * 0.46, w * 1.55 / Math.max(4, String(s).length)), { col: ink, max: w - 24 }); if (mark) d.mark(w / 2 - 6, -h / 2 + 6, h * 0.3, mark === 'ok'); }, { x: X, y: Y, s: sc, a, rot }); },
    mark(X, Y, r, ok, sc = 1) { d.save(() => { d.circle(0, 0, r, ok ? '#2f9a5e' : '#c23b45', '#fff', r * 0.14); d.line(ok ? [[-r * 0.42, r * 0.02], [-r * 0.1, r * 0.36], [r * 0.45, -r * 0.34]] : [[-r * 0.34, -r * 0.34], [r * 0.34, r * 0.34]], '#fff', r * 0.24); if (!ok) d.line([[r * 0.34, -r * 0.34], [-r * 0.34, r * 0.34]], '#fff', r * 0.24); }, { x: X, y: Y, s: sc }); },
    // a finger that comes, taps at `tap` (0..1) and stays
    finger(X, Y, p, size = 90) { if (p <= 0) return; const go = ease(p / 0.55), press = p > 0.55 && p < 0.85 ? Math.sin((p - 0.55) / 0.3 * Math.PI) : 0; if (press) d.circle(X, Y, 14 + press * 34, rgba('#ffffff', 0.35 * press)); d.emo('👆', X + size * 0.1 + (1 - go) * 160, Y + size * 0.52 + (1 - go) * 190 - press * 10, size, { s: 1 - press * 0.12 }); },
    bubble(X, Y, w, h, draw, { a = 1, s = 1, tail = -1, col = '#fff' } = {}) { d.save(() => { x.beginPath(); x.moveTo(tail * w * 0.12, h / 2 - 6); x.lineTo(tail * w * 0.3, h / 2 + 42); x.lineTo(tail * w * 0.3 - tail * w * 0.02, h / 2 - 6); x.fillStyle = col; x.fill(); d.rect(-w / 2, -h / 2, w, h, 34, col); typeof draw === 'string' ? d.text(draw, 0, 2, Math.min(h * 0.42, w * 1.6 / Math.max(4, draw.length)), { col: '#1c1408', max: w - 30 }) : draw?.(); }, { x: X, y: Y, s, a }); },
    think(X, Y, w, h, draw, { a = 1, s = 1, tail = -1 } = {}) { d.save(() => { d.circle(tail * w * 0.24, h / 2 + 26, 15, '#fff'); d.circle(tail * w * 0.34, h / 2 + 56, 9, '#fff'); d.rect(-w / 2, -h / 2, w, h, h / 2.2, '#fff'); draw?.(); }, { x: X, y: Y, s, a }); },
    waves(X, Y, r, n = 3, dir = 0, col = c[8], a = 1) { for (let i = 0; i < n; i++) { const q = ((T * 0.9 + i / n) % 1); x.globalAlpha = (1 - q) * a; x.beginPath(); x.arc(X, Y, r * (0.25 + q), dir - 0.7, dir + 0.7); x.strokeStyle = col; x.lineWidth = 9; x.lineCap = 'round'; x.stroke(); } x.globalAlpha = 1; },
    // text that is being typed
    typed(s, p) { const m = Math.floor(clamp(p) * s.length + 0.001); return s.slice(0, m) + (p < 1 && Math.floor(T * 2.4) % 2 ? '|' : ''); },
    field(s, y = -120, { ok, col = '#fff' } = {}) { d.rect(-78, y - 24, 156, 48, 10, col, ok === undefined ? '#8d97b8' : ok ? '#2f9a5e' : '#c23b45', 4); d.text(s, 0, y + 1, Math.min(26, 230 / Math.max(6, s.length)), { col: '#1c1408', max: 146 }); if (ok !== undefined) d.mark(70, y - 22, 13, ok); },
    keys(p = 1) { for (let r = 0; r < 3; r++) for (let q = 0; q < 7 - r; q++) d.rect(-80 + r * 11 + q * 23, 40 + r * 34, 19, 27, 4, rgba('#ffffff', 0.2 + (Math.floor(T * 7) % 18 === r * 7 + q && p < 1 && p > 0 ? 0.6 : 0))); },
    answers(L, pick = -1, right = -2, show = 0) { L.forEach((s, i) => { const y = -120 + i * 78, on = show && i === right, off = show && i !== right; d.save(() => { d.rect(-80, -33, 160, 66, 12, OPT[i], pick === i ? '#fff' : null, 6); /\p{Extended_Pictographic}/u.test(s) ? d.emo(s, 0, 0, 42) : d.text(s, 0, 2, Math.min(27, 240 / Math.max(7, s.length)), { max: 148 }); if (on) d.mark(66, -26, 15, true); }, { y, a: off ? 0.35 : 1 }); }); },
    // points on a picture: what they really bring tonight (with few rounds every round counts several times)
    pts: n => String(n).replace(/\d+/, v => Math.round(v * (d.mult || 1))),
    plus(n, X, Y, p, size = 60, col = '#7dffb2') { if (p <= 0) return; n = d.pts(n); d.save(() => { x.font = `900 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = size * 0.16; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(n, 0, 0); d.text(n, 0, 0, size, { col, w: 900 }); }, { x: X, y: Y - out(p) * 40, s: back(p * 1.6), a: 1 }); },
    clock(X, Y, r, p, a = 1) { d.save(() => { d.circle(0, 0, r, '#fff6e2', '#1c1408', r * 0.1); x.fillStyle = rgba(c[2], 0.75); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r * 0.82, -Math.PI / 2, -Math.PI / 2 + PI2 * p); x.fill(); d.line([[0, 0], [Math.sin(p * PI2) * r * 0.72, -Math.cos(p * PI2) * r * 0.72]], '#1c1408', r * 0.1); }, { x: X, y: Y, a }); },
    conf(X, Y, p, n = 26) { if (p <= 0 || p >= 1) return; for (let i = 0; i < n; i++) { const a = rnd(i) * PI2, v = 120 + rnd(i + 40) * 260; x.globalAlpha = 1 - p; x.fillStyle = OPT[i % 4]; x.fillRect(X + Math.cos(a) * v * out(p), Y + Math.sin(a) * v * out(p) + p * p * 260, 13, 20); } x.globalAlpha = 1; }
  };
  return theme() === 'expedition' ? paper(d, friends) : d;
}

// The look "Expedition": the same films, cut from paper like the walks. Players are puppets, signs are drawn or become stickers, outside is the landscape of the journey and inside is the cabin.
const men = new Map(), man = (p, face, col, no) => { const k = [p.name, p.color, p.photo, p.emoji, face, col, no].join('|'); if (!men.has(k)) { if (men.size > 90) men.clear(); men.set(k, new Puppet({ ...p, color: col || p.color || OPT[no % 4], ...(face ? { emoji: face, photo: null } : {}) }, no + 1)); } return men.get(k); };
const light = c => { if (c[0] !== '#') return true; const h = c.length < 7 ? [...c.slice(1, 4)].map(q => parseInt(q + q, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return h[0] * 0.3 + h[1] * 0.6 + h[2] * 0.1 > 120; };
function paper(d, friends) {
  const { x } = d, tick = d.calm ? 0 : Math.floor(d.t / 1000 * 14) / 14, text = d.text, mark = d.mark;
  // a sheet: shadow, light edge, colour. Everything flat in the films is made of it
  const sheet = (path, col, { edge = 5, line = CREAM, sh = 6 } = {}) => { if (sh) { x.save(); x.translate(sh * 0.6, sh); x.fillStyle = 'rgba(12,10,40,.3)'; x.strokeStyle = 'rgba(12,10,40,.3)'; x.lineWidth = edge * 2; x.lineJoin = 'round'; if (edge) x.stroke(path); x.fill(path); x.restore(); } if (edge) { x.strokeStyle = line; x.lineWidth = edge * 2; x.lineJoin = 'round'; x.stroke(path); } x.fillStyle = col; x.fill(path); }, rr = (X, Y, w, h, r) => { const p = new Path2D(); p.roundRect(X, Y, w, h, r); return p; }, oval = (X, Y, a, b = a) => { const p = new Path2D(); p.ellipse(X, Y, a, b, 0, 0, PI2); return p; };
  let where = 'forest';
  Object.assign(d, {
    paper: true, sheet, edge() { x.save(); x.strokeStyle = CREAM; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(); x.restore(); x.fill(); },
    text(s, X, Y, size, o = {}) { if ((o.a ?? 1) <= 0) return; const col = o.col || '#fff'; if (size >= 30 && light(col)) { x.save(); x.globalAlpha *= o.a ?? 1; x.font = `${o.italic ? 'italic ' : ''}${o.w || 800} ${size}px ${FONT}`; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#1b2048'; x.lineWidth = Math.min(16, size * 0.2); x.strokeText(s, X, Y, o.max); x.restore(); } text(s, X, Y, size, o); },
    emo(ch, X, Y, size, { rot = 0, flip, a = 1, s = 1 } = {}) { if (a <= 0 || s <= 0) return; x.save(); x.globalAlpha *= a; x.translate(X, Y); if (rot) x.rotate(rot); const k = size * 0.0058 * s; x.scale(flip ? -k : k, k); sticker(ch, size).put(x); x.restore(); },
    sky(night = 0.5, { hills = true, floor = 690, move = 0, sun = true } = {}) { where = night >= 0.75 ? 'snow' : night <= 0.27 ? 'meadow' : 'forest'; scenery(x, where, move, d.calm ? 0 : d.T, hills, sun); if (where === 'meadow') { x.fillStyle = 'rgba(70,24,70,.2)'; x.fillRect(0, 0, 1600, 900); } d.floor(floor); },
    floor(y = 690) { lawn(x, where, y); },
    room() { where = 'forest'; cabin(x); }, dark() { where = 'snow'; nightsky(x); },
    tree(X, Y, s) { fir(where === 'snow' ? '#2c5470' : '#2c6a52', where === 'snow').put(x, X, Y, 0, s / 200); },
    bush(X, Y, s, col = '#3f7a56') { const p = new Path2D(); for (const [a, b, r] of [[-0.5, -0.2, 0.32], [-0.15, -0.38, 0.42], [0.3, -0.3, 0.38], [0.6, -0.16, 0.28], [0, -0.12, 0.5]]) { p.moveTo(X + a * s + r * s, Y + b * s); p.arc(X + a * s, Y + b * s, r * s, 0, PI2); } sheet(p, col, { edge: 5 }); },
    sofa(X, Y, s) { const b = (a, bb, w, h, r, col) => sheet(rr(X + a * s, Y - bb * s, w * s, h * s, r * s), col, { edge: 4, sh: 4 }); b(-0.9, 0.95, 1.8, 0.7, 0.16, '#3f7f86'); b(-0.75, 0.5, 0.74, 0.3, 0.07, '#57a0a4'); b(0.01, 0.5, 0.74, 0.3, 0.07, '#57a0a4'); b(-1.05, 0.62, 0.3, 0.58, 0.1, '#347078'); b(0.75, 0.62, 0.3, 0.58, 0.1, '#347078'); },
    sled(X, Y, s) { const p = [[X - s * 0.5, Y + s * 0.08], [X + s * 0.42, Y + s * 0.08], [X + s * 0.56, Y - s * 0.05]]; d.line(p, CREAM, s * 0.085); d.line(p, '#7a4a28', s * 0.045); for (const q of [-0.3, 0.25]) d.line([[X + q * s, Y], [X + q * s, Y + s * 0.07]], '#7a4a28', s * 0.05); sheet(rr(X - s * 0.48, Y - s * 0.1, s * 0.96, s * 0.1, s * 0.03), '#c98a4a', { edge: 4, sh: 4 }); },
    guy(i, X, Y, s, { walk, face, look = 0, hop = 0, a = 1, col, sit, low, pose } = {}) {
      if (a <= 0) return; if (!low) Y = Math.min(Y, 800); const no = ((i % friends.length) + friends.length) % friends.length, m = man(friends[no], face, col, no), k = s * 0.0078, go = walk && !d.calm; m.t = tick; x.save(); x.globalAlpha *= a; if (!hop && !sit) { x.fillStyle = 'rgba(12,10,40,.22)'; x.beginPath(); x.ellipse(X, Y, s * 0.42, s * 0.06, 0, 0, PI2); x.fill(); }
      m.pose(pose || (go ? 'walk' : sit ? 'sit' : hop > 0.05 ? 'cheer' : 'idle'), tick + i * 0.37, { snap: true }).draw(x, X, Y - hop * s * 0.5 + (sit ? s * 0.1 : 0), k, { rot: look }); x.restore(); return Y - s * 1.4;
    },
    tv(X, Y, w, h, draw, { a = 1, s = 1, on = 1 } = {}) { d.save(() => { sheet(rr(-w * 0.2, h / 2 + 10, w * 0.4, 28, 6), '#5e3d2c', { edge: 4 }); sheet(rr(-w / 2 - 20, -h / 2 - 20, w + 40, h + 40, 26), '#8a5a38', { edge: 6, sh: 9 }); x.save(); x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 12); x.clip(); d.rect(-w / 2, -h / 2, w, h, 0, on ? '#27336b' : '#10142e'); if (on) draw?.(w, h); x.restore(); d.rect(-w / 2, -h / 2, w, h, 12, null, 'rgba(20,14,40,.45)', 5); }, { x: X, y: Y, s, a }); },
    phone(X, Y, s, draw, { a = 1, rot = 0 } = {}) { d.save(() => { sheet(rr(-100, -190, 200, 380, 30), '#2b3050', { edge: 5, sh: 8 }); x.save(); x.beginPath(); x.roundRect(-88, -166, 176, 332, 14); x.clip(); d.rect(-88, -166, 176, 332, 0, '#3b4a86'); draw?.(); x.restore(); }, { x: X, y: Y, s, a, rot }); },
    card(X, Y, w, h, s, { col = '#fff6e2', ink = '#1c1408', size, a = 1, sc = 1, rot = 0, mark: m, line } = {}) { d.save(() => { sheet(rr(-w / 2, -h / 2, w, h, 14), col, { edge: line ? 9 : 5, line: line || '#fffdf6' }); text(s, 0, 2, size || Math.min(h * 0.46, w * 1.55 / Math.max(4, String(s).length)), { col: ink, max: w - 24 }); if (m) mark(w / 2 - 6, -h / 2 + 6, h * 0.3, m === 'ok'); }, { x: X, y: Y, s: sc, a, rot }); },
    bubble(X, Y, w, h, draw, { a = 1, s = 1, tail = -1, col = '#fff' } = {}) { d.save(() => { const p = rr(-w / 2, -h / 2, w, h, 34); p.moveTo(tail * w * 0.12, h / 2 - 8); p.lineTo(tail * w * 0.3, h / 2 + 42); p.lineTo(tail * w * 0.3 - tail * w * 0.02, h / 2 - 8); p.closePath(); sheet(p, col, { edge: 3, line: '#fff' }); typeof draw === 'string' ? text(draw, 0, 2, Math.min(h * 0.42, w * 1.6 / Math.max(4, draw.length)), { col: '#1c1408', max: w - 30 }) : draw?.(); }, { x: X, y: Y, s, a }); },
    think(X, Y, w, h, draw, { a = 1, s = 1, tail = -1 } = {}) { d.save(() => { for (const [q, e, r] of [[0.24, 26, 15], [0.34, 56, 9]]) sheet(oval(tail * w * q, h / 2 + e, r), '#fff', { edge: 0 }); sheet(rr(-w / 2, -h / 2, w, h, h / 2.2), '#fff', { edge: 3, line: '#fff' }); draw?.(); }, { x: X, y: Y, s, a }); },
    clock(X, Y, r, p, a = 1) { d.save(() => { sheet(oval(0, 0, r), '#fff6e2', { edge: r * 0.1, line: '#a9703d' }); x.fillStyle = 'rgba(229,72,77,.8)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r * 0.82, -Math.PI / 2, -Math.PI / 2 + PI2 * p); x.fill(); d.line([[0, 0], [Math.sin(p * PI2) * r * 0.72, -Math.cos(p * PI2) * r * 0.72]], '#1c1408', r * 0.1); }, { x: X, y: Y, a }); }
  });
  return d;
}
