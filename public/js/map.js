// The world map: used by "Pin it on the map" (phones, TV, host) and "Guess the country" (outline). Data: public/map.json (Natural Earth, public domain).
import { cssVar } from './themes.js';
import { html, useState, useEffect, useRef, useTick, clock, Avatar, countryName, tt } from './lib.js';

let MAP = null, loading = null;
export const loadMap = () => (loading ||= fetch('/map.json').then(r => r.json()).then(d => {
  MAP = { size: d.size, q: d.q, c: d.c.map(([cc, label, rings], i) => ({ i, cc, label, rings, path: new Path2D(rings.map(ringPath).join('')) })) };
  MAP.by = Object.fromEntries(MAP.c.map(c => [c.cc, c])); return MAP;
}).catch(() => { loading = null; }));
const ringPath = d => { let s = `M${d[0]} ${d[1]}l`; for (let i = 2; i < d.length; i += 2) s += `${d[i]} ${d[i + 1]} `; return s + 'z'; };
export const useMap = () => { const [m, set] = useState(MAP); useEffect(() => { if (!m) loadMap().then(set); }, []); return m; };

const S = 100000;
export const project = (lat, lon) => [((lon < -169 ? lon + 360 : lon) + 180) / 360 * S, (0.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI)) * S];
const unproject = (x, y) => ({ lon: x / S * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y / S))) * 180 / Math.PI });
const boxOf = (lat0, lon0, lat1, lon1) => { const a = project(lat1, lon0), b = [(lon1 + 180) / 360 * S, project(lat0, 0)[1]]; return [a[0], a[1], b[0], b[1]]; };
export const VIEWS = { W: boxOf(-57, -168, 78, 191), E: boxOf(34, -24.5, 71.3, 42) };
const LIMIT = { W: boxOf(-58, -168, 82, 191), E: boxOf(28, -34, 74, 56) };
const css = (el, v, d) => getComputedStyle(el).getPropertyValue(v).trim() || d;

function fit(box, w, h, pad = 0) { const k = Math.min((w - pad * 2) / (box[2] - box[0]), (h - pad * 2) / (box[3] - box[1])); return { k, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 }; }
const cover = (box, w, h) => ({ k: Math.max(w / (box[2] - box[0]), h / (box[3] - box[1])), x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 });

/* props: scope 'W'|'E' · onPin(lat, lon) makes it interactive · pin · marks [{lat, lon, p (player), show}] · target {lat, lon, cc, name, show} · box: area to show (animated) */
export function WorldMap({ scope = 'W', onPin, pin, marks = [], target, box, className = '', lock = false }) {
  const M = useMap(), wrap = useRef(null), cv = useRef(null), cam = useRef(null), anim = useRef(0), touch = useRef({ p: new Map() }), [, bump] = useState(0);
  const redraw = () => { draw(); bump(x => (x + 1) % 1e6); };
  const limits = () => { const el = wrap.current, L = LIMIT[scope] || LIMIT.W, base = fit(VIEWS[scope] || VIEWS.W, el.clientWidth, el.clientHeight).k; return { L, min: base, max: base * (scope === 'E' ? 14 : 34) }; };
  const clamp = c => { const { L, min, max } = limits(); c.k = Math.max(min, Math.min(max, c.k)); const el = wrap.current, hw = el.clientWidth / 2 / c.k, hh = el.clientHeight / 2 / c.k;
    c.x = L[2] - L[0] < hw * 2 ? (L[0] + L[2]) / 2 : Math.max(L[0] + hw, Math.min(L[2] - hw, c.x)); c.y = L[3] - L[1] < hh * 2 ? (L[1] + L[3]) / 2 : Math.max(L[1] + hh, Math.min(L[3] - hh, c.y)); return c; };
  function draw() {
    const el = wrap.current, c = cv.current, m = cam.current; if (!el || !c || !m || !MAP) return;
    const w = el.clientWidth, h = el.clientHeight, r = Math.min(2.5, devicePixelRatio || 1); if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(el, '--sea', '#17345c'); g.fillRect(0, 0, c.width, c.height);
    g.setTransform(m.k * r, 0, 0, m.k * r, (w / 2 - m.x * m.k) * r, (h / 2 - m.y * m.k) * r); g.lineJoin = 'round';
    const land = css(el, '--land', '#dfe7d2'), line = css(el, '--border', '#7f9a86'), hit = target?.show && target.cc && MAP.by[target.cc];
    g.fillStyle = land; for (const x of MAP.c) if (x.cc !== 'AQ') g.fill(x.path, 'evenodd');
    if (hit) { g.fillStyle = css(el, '--hit', '#ffd66b'); g.fill(hit.path, 'evenodd'); }
    g.strokeStyle = line; g.lineWidth = 0.8 / m.k; for (const x of MAP.c) if (x.cc !== 'AQ') g.stroke(x.path);
    if (target?.show) { const t = project(target.lat, target.lon); g.lineWidth = 2.2 / m.k; g.setLineDash([7 / m.k, 5 / m.k]); for (const a of marks) if (a.show) { const p = project(a.lat, a.lon); g.strokeStyle = a.p?.color || '#fff'; g.beginPath(); g.moveTo(...p); g.lineTo(...t); g.stroke(); } g.setLineDash([]); }
  }
  const glide = to => {   // smooth camera move
    cancelAnimationFrame(anim.current); const from = { ...cam.current }, t0 = performance.now(), D = 900;
    const step = t => { const u = Math.min(1, (t - t0) / D), e = 1 - (1 - u) ** 3; cam.current = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k * (to.k / from.k) ** e }; redraw(); if (u < 1) anim.current = requestAnimationFrame(step); };
    anim.current = requestAnimationFrame(step);
  };
  useEffect(() => {
    if (!M || !wrap.current) return; const el = wrap.current;
    const reset = () => { cam.current = clamp(box && !Object.values(VIEWS).includes(box) ? fit(box, el.clientWidth, el.clientHeight, el.clientHeight < 300 ? 58 : 46) : cover(VIEWS[scope] || VIEWS.W, el.clientWidth, el.clientHeight)); if (!box && !onPin) cam.current = fit(VIEWS[scope] || VIEWS.W, el.clientWidth, el.clientHeight); redraw(); };
    reset(); let w = el.clientWidth, h = el.clientHeight; const ro = new ResizeObserver(() => { if (el.clientWidth !== w || el.clientHeight !== h) { w = el.clientWidth; h = el.clientHeight; if (onPin && cam.current) { clamp(cam.current); redraw(); } else reset(); } }); ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(anim.current); };
  }, [M, scope]);
  const boxKey = box ? box.map(Math.round).join() : '';
  useEffect(() => { const el = wrap.current; if (M && box && cam.current && el) { const f = Object.values(VIEWS).includes(box) ? cover(box, el.clientWidth, el.clientHeight) : fit(box, el.clientWidth, el.clientHeight, el.clientHeight < 300 ? 58 : Math.min(90, el.clientHeight * 0.16)); f.k = Math.min(f.k, limits().max / 2); glide(f); } }, [boxKey, M]);
  useEffect(() => { draw(); });
  // ---- fingers, mouse, wheel ----
  const at = e => { const b = wrap.current.getBoundingClientRect(), z = b.width / wrap.current.clientWidth || 1; return [(e.clientX - b.left) / z, (e.clientY - b.top) / z]; };
  const zoomAt = (px, py, f) => { const el = wrap.current, m = cam.current, wx = m.x + (px - el.clientWidth / 2) / m.k, wy = m.y + (py - el.clientHeight / 2) / m.k; const { min, max } = limits(); m.k = Math.max(min, Math.min(max, m.k * f)); m.x = wx - (px - el.clientWidth / 2) / m.k; m.y = wy - (py - el.clientHeight / 2) / m.k; clamp(m); redraw(); };
  const down = e => { if (!onPin || !cam.current || e.target.closest('button')) return; e.preventDefault(); cancelAnimationFrame(anim.current); try { wrap.current.setPointerCapture(e.pointerId); } catch { /* gone */ } const T = touch.current, p = at(e); T.p.set(e.pointerId, p); if (T.p.size === 1) { T.start = p; T.moved = false; T.t = performance.now(); } else T.moved = true; };
  const go = e => {
    const T = touch.current, old = T.p.get(e.pointerId); if (!old || !cam.current) return; const p = at(e), m = cam.current;
    if (T.p.size === 1) { if (!T.moved && Math.hypot(p[0] - T.start[0], p[1] - T.start[1]) < 9) return; T.moved = true; m.x -= (p[0] - old[0]) / m.k; m.y -= (p[1] - old[1]) / m.k; clamp(m); T.p.set(e.pointerId, p); redraw(); return; }
    const o = [...T.p.entries()].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(old[0] - o[0], old[1] - o[1]), d1 = Math.hypot(p[0] - o[0], p[1] - o[1]); T.p.set(e.pointerId, p);
    m.x -= (p[0] - old[0]) / 2 / m.k; m.y -= (p[1] - old[1]) / 2 / m.k; if (d0 > 8) zoomAt((p[0] + o[0]) / 2, (p[1] + o[1]) / 2, d1 / d0); else redraw();
  };
  const up = e => { const T = touch.current, p = T.p.get(e.pointerId); T.p.delete(e.pointerId); if (!p || e.type === 'pointercancel') return; if (!T.moved && !lock && T.p.size === 0 && performance.now() - T.t < 900) { const el = wrap.current, m = cam.current, u = unproject(m.x + (p[0] - el.clientWidth / 2) / m.k, m.y + (p[1] - el.clientHeight / 2) / m.k); onPin(u.lat, u.lon); } if (T.p.size === 1) { T.moved = true; } };
  const wheel = e => { if (!onPin || !cam.current) return; e.preventDefault(); zoomAt(...at(e), e.deltaY < 0 ? 1.25 : 0.8); };
  useEffect(() => { const el = wrap.current; if (!el || !onPin) return; el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel); });
  const pos = (lat, lon) => { const el = wrap.current, m = cam.current; if (!el || !m) return 'display:none'; const [x, y] = project(lat, lon); return `left:${(x - m.x) * m.k + el.clientWidth / 2}px;top:${(y - m.y) * m.k + el.clientHeight / 2}px`; };
  return html`<div class=${'wmap ' + (onPin ? 'live ' : '') + className} ref=${wrap} onPointerDown=${down} onPointerMove=${go} onPointerUp=${up} onPointerCancel=${up}><canvas ref=${cv}></canvas>
    ${!M && html`<div class="map-wait">Loading the map…</div>`}
    ${cam.current && marks.filter(a => a.show).map(a => html`<div class="mk" key=${a.id} style=${pos(a.lat, a.lon)}><span class="mk-in" style=${'--c:' + (a.p?.color || '#fff')}><${Avatar} p=${a.p} size=${a.size || 40} /></span></div>`)}
    ${cam.current && target?.show && html`<div class="mk goal" style=${pos(target.lat, target.lon)}><span class="mk-in">🎯</span>${target.name && target.name.length < 23 && html`<b>${target.name}</b>`}</div>`}
    ${cam.current && pin && html`<div class="mk own" key=${pin.lat + ',' + pin.lon} style=${pos(pin.lat, pin.lon)}><svg class="mk-in" viewBox="0 0 40 52" width="40" height="52"><path d="M20 51C20 51 37 31 37 18A17 17 0 1 0 3 18C3 31 20 51 20 51Z" fill="#e5484d" stroke="#fff" stroke-width="3" /><circle cx="20" cy="18" r="6.5" fill="#fff" /></svg></div>`}
    ${onPin && html`<div class="zoom"><button type="button" aria-label="Zoom in" onClick=${() => zoomAt(wrap.current.clientWidth / 2, wrap.current.clientHeight / 2, 1.8)}>+</button><button type="button" aria-label="Zoom out" onClick=${() => zoomAt(wrap.current.clientWidth / 2, wrap.current.clientHeight / 2, 0.55)}>−</button></div>`}
  </div>`;
}
// The area that shows all these points with some room around them.
export const viewBox = scope => VIEWS[scope] || VIEWS.W;
export function boxAround(points, min = 5000) {
  const q = points.map(p => project(p.lat, p.lon)), xs = q.map(p => p[0]), ys = q.map(p => p[1]); let b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const w = Math.max(min, b[2] - b[0]), h = Math.max(min * 0.6, b[3] - b[1]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}

// The name of the country, letter by letter
export const Letters = ({ round }) => (round.letters ? html`<div class="letters">${words(round.letters).map((w, i) => html`<span key=${i} class="w">${w.map((ch, k) => html`<b key=${k + ch} class=${ch === '_' ? 'off' : 'on'}>${ch === '_' ? '' : ch}</b>`)}</span>`)}</div>` : null);
// A place for every name: a grid of points over the picture tells which part of each country can be seen. A name that does not fit gets a line to its country.
function labels(g, M, ids, own, a, k, w, h, size) {
  const probe = document.createElement('canvas').getContext('2d'), step = Math.max(5, Math.min(w, h) / 70), put = [], out = [], W = S * k;
  const hits = ids.map(n => { const p = []; for (let y = step; y < h; y += step) for (let x = step; x < w; x += step) if (Math.abs(x - w / 2) < W / 2) for (const off of [0, -1, 1]) { const X = (x - w / 2 - off * W) / k + a.x; if (X < -S * 0.05 || X > S * 1.1) continue; if (probe.isPointInPath(M.c[n].path, X, (y - h / 2) / k + a.y, 'evenodd')) { p.push([x, y]); break; } } return { n, p }; });
  const free = (x, y, tw) => x - tw / 2 > 4 && x + tw / 2 < w - 4 && y > size * 0.7 && y < h - size * 0.7 && !put.some(o => Math.abs(o[0] - x) < (o[2] + tw) / 2 + 5 && Math.abs(o[1] - y) < size * 1.12);
  for (const { n, p } of hits.sort((x, y) => x.p.length - y.p.length)) {
    const name = countryName(M.c[n].cc), tw = g.measureText(name).width; let c = [(M.c[n].label[0] - a.x) * k + w / 2, (M.c[n].label[1] - a.y) * k + h / 2]; if (p.length) c = [p.reduce((o, q) => o + q[0], 0) / p.length, p.reduce((o, q) => o + q[1], 0) / p.length];
    const byDist = q => Math.hypot(q[0] - c[0], q[1] - c[1]); let best = [...p].sort((x, y) => byDist(x) - byDist(y)).find(q => free(q[0], q[1], tw)), line = null;
    if (!best) { const from = p.length ? [...p].sort((x, y) => byDist(x) - byDist(y))[0] : [Math.max(8, Math.min(w - 8, c[0])), Math.max(8, Math.min(h - 8, c[1]))]; for (let d = size * 1.2; d < Math.max(w, h) && !best; d += size * 0.6) for (let t = 0; t < 24 && !best; t++) { const q = [from[0] + Math.cos(t * Math.PI / 12) * d * 1.4, from[1] + Math.sin(t * Math.PI / 12) * d]; if (free(q[0], q[1], tw)) best = q; } line = from; }
    if (best) { put.push([best[0], best[1], tw]); out.push({ name, x: best[0], y: best[1], line }); }
  }
  return out;
}
const words = L => L.reduce((o, ch) => { if (ch === ' ') o.push([]); else o[o.length - 1].push(ch); return o; }, [[]]);
// ---- Guess the country: first only the outline, then the neighbours one by one, then the surroundings, at the end some names ----
export function Outline({ round, live, className = '', flag = false }) {
  const M = useMap(), cv = useRef(null), wrap = useRef(null), spots = useRef({}); useTick(live ? 60 : 500);
  const idx = Number(round.mediaUrl?.split('#')[1]), t = live ? Math.max(0, clock(round).sinceStart / 1000) : 1e6, T = round.outlineSec || round.timeLimitSec || 30, q = M?.q[idx], before = live && clock(round).sinceStart < 0;
  const N = q ? q[2] : [], first = T * 0.14, gap = Math.min(2.2, T * 0.42 / Math.max(1, N.length)), wide = T * (N.length ? 0.6 : 0.3), names = T * 0.78;
  const ease = (a, d) => { const u = Math.max(0, Math.min(1, (t - a) / d)); return 1 - (1 - u) ** 3; };
  useEffect(() => {
    const el = wrap.current, c = cv.current; if (!el || !c || !q) return; const w = el.clientWidth, h = el.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (before) return;
    const b = q[0], a = fit(b, w, h, Math.min(w, h) * 0.07), far = Math.min(a.k, Math.max(a.k * (N.length ? 0.5 : 0.26), w / S), Math.max(b[2] - b[0], b[3] - b[1]) < 700 ? Math.min(w, h) / 2600 : 1e9)   /* tiny countries: zoom out until the surroundings are recognisable */, z = ease(wide, 2.5), k = a.k * (far / a.k) ** z;
    g.setTransform(k * r, 0, 0, k * r, (w / 2 - a.x * k) * r, (h / 2 - a.y * k) * r); g.lineJoin = 'round';
    const land = alpha => `rgba(${cssVar('--out-land', '148,163,200')},${alpha})`, me = M.c[idx], main = new Path2D(q[1].map(i => ringPath(me.rings[i])).join(''));
    // the world is round: at the left and right edge of the map it simply goes on
    const W = r * k * S, all = fn => { for (const off of [-1, 0, 1]) { const x0 = (w / 2 - a.x * k) * r + off * W; if (x0 + W < -W * 0.1 || x0 > w * r + W * 0.1) continue; g.setTransform(k * r, 0, 0, k * r, x0, (h / 2 - a.y * k) * r); fn(); } };
    g.save(); if (W < w * r) { g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect((w * r - W) / 2, 0, W, h * r); g.clip(); }   // never the same country twice
    all(() => {
      if (z > 0) for (const x of M.c) if (x.i !== idx && !N.includes(x.i)) { g.fillStyle = land(0.22 * z); g.fill(x.path, 'evenodd'); g.strokeStyle = land(0.4 * z); g.lineWidth = 0.7 / k; g.stroke(x.path); }
      N.forEach((n, j) => { const e = ease(first + j * gap, 0.6); if (e <= 0) return; g.fillStyle = land(0.5 * e); g.fill(M.c[n].path, 'evenodd'); g.strokeStyle = `rgba(${cssVar('--out-line', '220,228,250')},${0.8 * e})`; g.lineWidth = 1.2 / k; g.stroke(M.c[n].path); });
      if (z > 0) { g.globalAlpha = z; g.fillStyle = cssVar('--out-hit', '#ffc94d'); g.fill(me.path, 'evenodd'); g.globalAlpha = 1; }
      g.fillStyle = cssVar('--out-hit', '#ffc94d'); g.fill(main, 'evenodd'); g.strokeStyle = '#fff'; g.lineWidth = 2.4 / k; g.stroke(main);
    }); g.restore();
    const s = ease(names, 0.6); if (s > 0) {   // the names of ALL neighbours (or of what lies around an island), each one inside the part of the country that can be seen
      const near = N.length ? N : M.c.filter(x => x.i !== idx && x.rings.length && !['IM', 'JE', 'GG', 'AX'].includes(x.cc)).map(x => [Math.hypot(x.label[0] - a.x, x.label[1] - a.y) - 0.6 * Math.max(...(b => (b ? [b[2] - b[0], b[3] - b[1]] : [0]))(M.q[x.i]?.[0])), x.i]).sort((p, o) => p[0] - o[0]).slice(0, 5).map(x => x[1]);
      const key = [w, h, k.toFixed(6), idx].join(), size = Math.max(12, Math.min(26, h * (near.length > 9 ? 0.037 : 0.045))), font = `700 ${size}px ${cssVar('--font', 'system-ui, sans-serif')}`; g.setTransform(r, 0, 0, r, 0, 0); g.font = font;
      if (z >= 1 && spots.current.key !== key) spots.current = { key, list: labels(g, M, near, [idx], a, k, w, h, size) };
      const list = z >= 1 ? spots.current.list : labels(g, M, near, [idx], a, k, w, h, size);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const L of list) { if (L.line) { g.beginPath(); g.moveTo(...L.line); g.lineTo(L.x, L.y); g.lineWidth = 1.5; g.strokeStyle = `rgba(255,255,255,${0.7 * s})`; g.stroke(); g.beginPath(); g.arc(...L.line, 3, 0, 7); g.fillStyle = `rgba(255,255,255,${s})`; g.fill(); } }
      for (const L of list) { g.lineWidth = 4; g.strokeStyle = `rgba(14,20,36,${0.85 * s})`; g.fillStyle = `rgba(255,255,255,${s})`; g.strokeText(L.name, L.x, L.y); g.fillText(L.name, L.x, L.y); }
    }
  });
  return html`<div class=${'outline ' + className} ref=${wrap}><canvas ref=${cv}></canvas>${before && html`<div class="map-wait">${tt('Get ready…')}</div>`}${flag && M && html`<img class="flag" src=${`/flags/${M.c[idx].cc.toLowerCase()}.svg`} alt="" />`}</div>`;
}
