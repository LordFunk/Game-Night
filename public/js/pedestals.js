// The stage of the finale: round pillars that sink into glowing holes. The pillars are painted on a canvas,
// the players on top are normal elements (photos, emojis), moved along in every frame.
import { html, useEffect, useRef, Avatar } from './lib.js';

const GOLD = '#e0b65c', FULL = Math.PI * 2, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pen = document.createElement('canvas').getContext('2d'), RGB = new Map();
const rgb = c => { if (!RGB.has(c)) { pen.fillStyle = '#4f8be9'; pen.fillStyle = c || '#4f8be9'; const h = pen.fillStyle; RGB.set(c, h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : (h.match(/[\d.]+/g) || [80, 140, 230]).slice(0, 3).map(Number)); } return RGB.get(c); };
const shade = (c, k) => `rgb(${rgb(c).map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))).join(',')})`;
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const soft = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3), jump = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);

// One pillar with its hole. o: cx, floor, rx, h (height above the floor), px (length of one second), color, danger 0..1, good, t, fall, i
export function pillar(x, o) {
  const { cx, floor: F, rx, h, color, danger, good, t, i = 0 } = o, ry = rx * 0.21, shake = o.sinks && danger && !still() ? Math.sin(t * 46 + i) * rx * 0.026 * danger : 0, px = cx + shake, top = F - h, hot = danger > 0 || o.fall;
  let g = x.createLinearGradient(0, F - rx * 4.2, 0, F); const beam = hot ? '255,60,50' : good ? '125,255,178' : '157,184,255'; g.addColorStop(0, `rgba(${beam},0)`); g.addColorStop(1, `rgba(${beam},${hot ? 0.34 + 0.12 * Math.sin(t * 9) : good ? 0.26 : 0.13})`);
  x.fillStyle = g; x.beginPath(); x.moveTo(cx - rx * 0.76, F - rx * 4.2); x.lineTo(cx + rx * 0.76, F - rx * 4.2); x.lineTo(cx + rx * 1.28, F); x.lineTo(cx - rx * 1.28, F); x.fill();
  x.fillStyle = '#02040c'; x.beginPath(); x.ellipse(cx, F, rx * 1.17, ry * 1.35, 0, 0, FULL); x.fill();
  g = x.createRadialGradient(cx, F + ry * 0.3, rx * 0.1, cx, F + ry * 0.3, rx * 1.15); g.addColorStop(0, hot ? '#ff5a2a' : '#ff9d3a'); g.addColorStop(1, 'rgba(255,90,0,0)'); x.globalAlpha = hot ? 0.95 : 0.5; x.fillStyle = g; x.beginPath(); x.ellipse(cx, F, rx * 1.15, ry * 1.3, 0, 0, FULL); x.fill(); x.globalAlpha = 1;
  if (h > 0) {
    x.save(); x.beginPath(); x.rect(cx - rx * 2, -9999, rx * 4, 9999 + F); x.ellipse(cx, F, rx, ry, 0, 0, Math.PI); x.clip();
    g = x.createLinearGradient(px - rx, 0, px + rx, 0); for (const [a, k] of [[0, -0.62], [0.24, -0.05], [0.4, 0.36], [0.62, 0], [1, -0.68]]) g.addColorStop(a, shade(color, k)); x.fillStyle = g; x.fillRect(px - rx, top, rx * 2, h + ry * 3);
    for (let k = 1, y; (y = top + k * 5 * o.px + 4) < F + ry; k++) { x.strokeStyle = k % 2 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.46)'; x.lineWidth = rx * (k % 2 ? 0.02 : 0.042); x.beginPath(); x.ellipse(px, y, rx, ry, 0, 0.05, Math.PI - 0.05); x.stroke(); }
    g = x.createLinearGradient(0, F - rx * 0.5, 0, F + ry); g.addColorStop(0, 'rgba(255,122,26,0)'); g.addColorStop(1, hot ? 'rgba(255,90,26,.8)' : 'rgba(255,138,42,.45)'); x.fillStyle = g; x.fillRect(px - rx, F - rx * 0.5, rx * 2, rx * 0.5 + ry * 2);
    if (danger) { x.strokeStyle = `rgba(26,5,5,${0.35 + 0.5 * danger})`; x.lineWidth = rx * 0.033; for (let k = 0; k < 3; k++) { let a = px - rx * 0.55 + k * rx * 0.5, b = top + ry * 0.8; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 2 + Math.round(danger * 4); q++) { a += (rnd(k * 9 + q + i) - 0.5) * rx * 0.33; b += rx * 0.12; x.lineTo(a, b); } x.stroke(); } }
    x.restore();
    const tc = hot ? '#ff5b4b' : good ? '#62e39a' : GOLD; x.fillStyle = shade(tc, -0.45); x.beginPath(); x.ellipse(px, top + rx * 0.075, rx * 1.05, ry * 1.1, 0, 0, FULL); x.fill();
    g = x.createLinearGradient(px - rx, 0, px + rx, 0); g.addColorStop(0, shade(tc, -0.25)); g.addColorStop(0.45, shade(tc, 0.5)); g.addColorStop(1, shade(tc, -0.3)); x.fillStyle = g; x.beginPath(); x.ellipse(px, top, rx * 1.05, ry * 1.1, 0, 0, FULL); x.fill();
    x.fillStyle = 'rgba(11,20,48,.55)'; x.beginPath(); x.ellipse(px, top, rx * 0.9, ry * 0.76, 0, 0, FULL); x.fill();
  }
  x.save(); x.beginPath(); x.rect(cx - rx * 2, F, rx * 4, rx); x.clip(); x.strokeStyle = hot ? '#ff6a4a' : good ? '#62e39a' : GOLD; x.lineWidth = rx * 0.055; x.beginPath(); x.ellipse(cx, F, rx * 1.17, ry * 1.35, 0, 0, FULL); x.stroke(); x.restore();
  if ((o.sinks || o.fall) && !still()) { const n = hot ? 20 : 9; for (let k = 0; k < n; k++) { const l = (t * (0.8 + rnd(k + i * 7)) + rnd(k * 3 + i)) % 1, a = (rnd(k + i * 31) - 0.5) * 2; x.globalAlpha = (1 - l) * 0.9; x.fillStyle = hot ? (k % 3 ? '#ff9a3a' : '#ffe08a') : '#ffd58a'; x.beginPath(); x.arc(cx + a * rx * (1.12 + l * 0.28), F - l * rx * (hot ? 1 : 0.48), Math.max(0.5, rx * (hot ? 0.037 : 0.028) * (1.2 - l)), 0, FULL); x.fill(); } x.globalAlpha = 1; }
  return { x: px, y: top };
}

// f: the finale as the screens get it; level(e) = what is left right now in ms; falls(e) = has touched the floor
export function Stage({ f, moved, level, falls, className = '' }) {
  const box = useRef(null), cv = useRef(null), now = useRef(null), mem = useRef(new Map()), zoom = useRef(0); now.current = { f, moved, level, falls };
  const list = f.ents.filter(e => !e.out || (e.out.q === f.q && f.stage !== 'over')), n = list.length;
  useEffect(() => {
    let id, last = performance.now(); const M = mem.current;
    const frame = ms => {
      id = requestAnimationFrame(frame); const B = box.current, C = cv.current; if (!B || !C) return; const W = B.clientWidth, H = B.clientHeight; if (!W || !H) return;
      const R = Math.min(2, devicePixelRatio || 1); if (C.width !== Math.round(W * R) || C.height !== Math.round(H * R)) { C.width = Math.round(W * R); C.height = Math.round(H * R); }
      const { f, moved, level, falls } = now.current, L = f.ents.filter(e => !e.out || (e.out.q === f.q && f.stage !== 'over')), n = L.length || 1, t = ms / 1000, dt = Math.min(0.1, (ms - last) / 1000), go = 1 - Math.exp(-dt * 6); last = ms;
      const x = C.getContext('2d'); x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, H);
      const col = Math.min(W / n, H * (n === 2 ? 1.05 : 0.62)), rxT = Math.min(col * 0.36, H * (n === 2 ? 0.29 : 0.2)), aT = Math.min(col * 0.62, H * (n === 2 ? 0.34 : 0.27)); for (const k of M.keys()) if (!L.some(e => e.id === k)) M.delete(k);
      const nameH = Math.max(18, H * 0.11), F = H - nameH - rxT * 0.3, head = aT + H * 0.15, high = Math.max(...L.map(e => Math.max(level(e), e.ms))), wide = n === 2 && f.count > 2 ? Math.min(f.cap, Math.max(25e3, high * 1.05)) : f.cap; zoom.current += (wide - (zoom.current || wide)) * (1 - Math.exp(-dt * 2.5)); if (!zoom.current) zoom.current = wide;
      const px = Math.max(1, (F - head) / (zoom.current / 1000));
      let g = x.createLinearGradient(0, F - rxT * 0.45, 0, H); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); const mid = W / 2, half = Math.min(W / 2, col * n / 2 + rxT * 0.5); x.fillStyle = g; x.beginPath(); x.moveTo(mid - half * 0.95, F - rxT * 0.42); x.lineTo(mid + half * 0.95, F - rxT * 0.42); x.lineTo(mid + half, H); x.lineTo(mid - half, H); x.fill(); x.fillStyle = GOLD; x.fillRect(mid - half * 0.95, F - rxT * 0.45, half * 1.9, Math.max(2, H * 0.006));
      L.forEach((e, i) => {
        const to = W / 2 + (i - (n - 1) / 2) * col, m = M.get(e.id) || M.set(e.id, { cx: to, rx: rxT, a: aT, was: null, at: 0, fell: 0 }).get(e.id); m.cx += (to - m.cx) * go; m.rx += (rxT - m.rx) * go; m.a += (aT - m.a) * go;
        const out = falls(e), real = out ? 0 : level(e); if (f.stage === 'show' && moved) { if (m.was !== f.id) { m.was = f.id; m.at = ms; m.from = e.from ?? real; } } if (out && !m.fell) m.fell = ms; if (!out) m.fell = 0;
        const p = m.was === f.id ? (ms - m.at) / 800 : 1, val = p < 1 ? Math.max(0, m.from + ((out ? 0 : e.ms) - m.from) * (e.change > 0 ? jump(p) : soft(p))) : real, fall = m.fell ? Math.max(0.001, (ms - m.fell) / 1000 - (f.stage === 'show' ? 0.35 : 0)) : 0;
        const sinks = f.stage === 'ask' && !e.at && !f.pausedAt && !out, danger = !out && val < 10000 && ['ask', 'show'].includes(f.stage) ? 1 - val / 10000 * 0.8 : 0, right = f.stage === 'show' && e.marks?.length && e.marks.every(Boolean), good = !out && ((f.stage === 'ask' && e.at) || right);
        const h = fall ? Math.max(-m.rx * 0.3, (val / 1000) * px + m.rx * 0.17 - fall * m.rx * 1.2) : (val / 1000) * px + m.rx * 0.17, top = pillar(x, { cx: m.cx, floor: F, rx: m.rx, h, px, color: e.color, danger, good, sinks, fall, t, i });
        const el = B.querySelector(`[data-e="${e.id}"]`), nm = B.querySelector(`[data-n="${e.id}"]`); if (!el || !nm) return; const A = m.a, hop = right && p < 1.9 && m.was === f.id && !still() ? Math.abs(Math.sin(p * 5.6)) * A * 0.2 * (1 - p / 1.9) : 0;
        let X = top.x, Y = top.y + A * 0.03 - hop, rot = sinks && danger && !still() ? Math.sin(t * 11 + i) * 5 * danger : 0, sc = 1, op = 1;
        if (fall) { const u = fall; X = m.cx + Math.sin(u * 3) * A * 0.14; Y = F - A * 0.12 - Math.sin(Math.min(1, u * 2) * Math.PI) * A * 0.4 + Math.max(0, u - 0.3) ** 2 * A * 4.4; rot = u * 140; sc = Math.max(0.5, 1 - u * 0.3); op = Y - A * sc > F ? 0 : 1; }
        el.style.cssText = `width:${A}px;height:${A}px;font-size:${A}px;transform:translate(${X - A / 2}px,${Y - A}px) rotate(${rot}deg) scale(${sc});opacity:${op}`;
        const s = Math.ceil(val / 1000), inside = h > m.rx * 0.95, tag = el.nextElementSibling; tag.textContent = out ? '' : s; tag.className = 'ped-s' + (inside ? '' : ' side') + (danger ? ' hot' : ''); const fs = m.rx * 0.5, left = !inside && m.cx + A * 0.62 + fs * 1.5 > box.current.clientWidth; tag.style.cssText = `font-size:${fs}px;transform:translate(${inside ? m.cx : m.cx + A * (left ? -0.62 : 0.62)}px,${inside ? top.y + m.rx * 0.6 : top.y - A * 0.42}px) translate(${inside ? '-50%' : left ? '-100%' : '0'},-50%)`;
        const ch = tag.nextElementSibling, show = f.stage === 'show' && moved && e.change && !fall; ch.style.cssText = `font-size:${m.rx * 0.42}px;opacity:${show ? 1 : 0};transform:translate(${X}px,${top.y - A * 1.02 - Math.min(1, p) * m.rx * 0.1}px) translate(-50%,-100%)`;
        nm.style.cssText = `width:${col * 0.98}px;transform:translate(${m.cx - col * 0.49}px,${H - nameH * 0.98}px);font-size:${Math.min(nameH * 0.62, col * 1.7 / Math.max(8, e.name.length))}px;line-height:${nameH * 0.9}px;opacity:${out ? 0.5 : 1}`;
      });
    };
    id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, []);
  return html`<div class=${'ped-stage ' + className} ref=${box}><canvas ref=${cv} aria-hidden="true"></canvas><div class="ped-top">${list.map(e => html`<div key=${e.id} class="ped-p"><div class="ped-a" data-e=${e.id}><${Avatar} p=${e} size=${100} ring="#fff" />${f.stage === 'show' && e.marks?.length ? html`<i class=${'ped-m ' + (e.marks.every(Boolean) ? 'ok' : e.marks.some(Boolean) ? '' : 'no')}>${e.marks.map(v => (v ? '✓' : '✗')).join('')}</i>` : f.stage !== 'ask' ? '' : e.at ? html`<i class="ped-m ok">✓</i>` : e.got ? html`<i class="ped-m">${e.got}/${e.of}</i>` : ''}</div><b class="ped-s"></b><b class=${'ped-c ' + (e.change > 0 ? 'up' : 'down')}>${e.change ? (e.change > 0 ? '+' : '−') + Math.abs(Math.round(e.change / 1000)) : ''}</b></div>`)}</div>${list.map(e => html`<div class="ped-n" key=${e.id} data-n=${e.id}>${e.name}</div>`)}</div>`;
}

// The end: the pillar of the winner rises into the light
export function Rise({ winners }) {
  const box = useRef(null), cv = useRef(null);
  useEffect(() => {
    let id, t0 = 0; const frame = ms => {
      id = requestAnimationFrame(frame); t0 ||= ms; const B = box.current, C = cv.current; if (!B || !C) return; const W = B.clientWidth, H = B.clientHeight, R = Math.min(2, devicePixelRatio || 1), t = (ms - t0) / 1000; if (C.width !== Math.round(W * R) || C.height !== Math.round(H * R)) { C.width = Math.round(W * R); C.height = Math.round(H * R); }
      const x = C.getContext('2d'), n = winners.length, rx = Math.min(H * 0.17, W / n * 0.3), F = H - rx * 0.4, A = Math.min(H * 0.36, rx * 2.1), k = still() ? 1 : soft((t - 0.3) / 2.6), h = rx * 0.2 + k * (F - A - rx * 0.75); x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, H);
      const cy = F - h - A / 2, turn = still() ? 0 : t * 0.18; winners.forEach((e, i) => {
        const cx = W / 2 + (i - (n - 1) / 2) * W / n; x.save(); x.translate(cx, cy); x.rotate(turn); for (let q = 0; q < 12; q++) { x.rotate(FULL / 12); const g = x.createLinearGradient(0, 0, 0, -H * 0.95); g.addColorStop(0, `rgba(255,226,140,${0.42 * k})`); g.addColorStop(1, 'rgba(255,226,140,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-A * 0.06, 0); x.lineTo(A * 0.06, 0); x.lineTo(H * 0.13, -H); x.lineTo(-H * 0.13, -H); x.fill(); } x.restore();
        const top = pillar(x, { cx, floor: F, rx, h, px: rx * 0.13, color: e.color, danger: 0, good: false, sinks: k < 1, t, i }), el = B.querySelector(`[data-e="${e.id}"]`); if (el) { const hop = k >= 1 && !still() ? Math.abs(Math.sin(t * 3)) * A * 0.06 : 0; el.style.cssText = `width:${A}px;height:${A}px;font-size:${A}px;transform:translate(${top.x - A / 2}px,${top.y + A * 0.03 - A - hop}px)`; }
      });
    };
    id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, []);
  return html`<div class="ped-stage rise" ref=${box}><canvas ref=${cv} aria-hidden="true"></canvas>${winners.map(e => html`<div class="ped-a" key=${e.id} data-e=${e.id}><${Avatar} p=${e} size=${100} ring="#fff" /><span class="ped-crown">👑</span></div>`)}</div>`;
}
