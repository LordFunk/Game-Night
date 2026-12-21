import { html as baseHtml, render, useState, useEffect, useRef, useMemo } from '/vendor/htm/preact/standalone.module.js';
import { DICT } from './i18n-dict.js';
export { render, useState, useEffect, useRef, useMemo };

// ---------- interface language ----------
// Every html`...` template passes through here: the fixed texts in it are looked up in the dictionary (English stays as is).
let LANG = 'en'; try { LANG = localStorage.getItem('gn.lang') || 'en'; } catch {}
if (!DICT[LANG]) LANG = 'en';
const trCache = { de: new WeakMap(), sv: new WeakMap() };
function translateStrings(strings, d) {
  let inTag = false, tag = '', buf = '';
  const out = [];
  const fixRun = run => { const t = run.replace(/\s+/g, ' ').trim(); const tr = t && d[t]; return tr ? run.replace(t, tr) : run; };
  const fixTag = tg => tg.replace(/((?:placeholder|title|aria-label|alt)=")([^"]*)(")/g, (m, a, v, b) => (d[v.trim()] ? a + d[v.trim()] + b : m));
  for (const s of strings) {
    let res = '';
    const flush = () => { res += fixRun(buf); buf = ''; };
    for (const c of s) {
      if (!inTag) { if (c === '<') { flush(); inTag = true; tag = '<'; } else buf += c; }
      else { tag += c; if (c === '>') { inTag = false; res += fixTag(tag); tag = ''; } }
    }
    if (!inTag) flush(); else { res += tag; tag = ''; }
    out.push(res);
  }
  return out;
}
export function html(strings, ...vals) {
  const d = DICT[LANG];
  if (!d) return baseHtml(strings, ...vals);
  let t = trCache[LANG].get(strings);
  if (!t) { t = translateStrings(strings, d); t.raw = t; trCache[LANG].set(strings, t); }
  return baseHtml(t, ...vals.map(v => (typeof v === 'string' && d[v]) || v));
}
export const getLang = () => LANG;
export const tt = s => DICT[LANG]?.[s] || s;   // for texts that are not inside an html template
export function setLang(l) {
  if (!['en', 'de', 'sv'].includes(l) || l === LANG) return false;
  LANG = l; try { localStorage.setItem('gn.lang', l); } catch {}
  try { document.documentElement.lang = l; } catch {}
  return true;
}

// ---------- connection ----------
const listeners = new Set();
export const conn = { state: null, offset: 0, status: 'connecting', ws: null, pending: new Map(), n: 0, hello: null, denied: false, samples: {} };
const notify = () => listeners.forEach(f => f());
export const now = () => Date.now() + conn.offset;

export function connect(hello, onDenied) {
  conn.hello = hello;
  const open = () => {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    conn.ws = ws;
    ws.onopen = () => { ws.send(JSON.stringify({ type: 'hello', ...conn.hello })); syncClock(); };
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.type === 'state') { conn.state = m.state; conn.status = 'online'; notify(); }
      else if (m.type === 'res') { const p = conn.pending.get(m.id); conn.pending.delete(m.id); if (p) m.ok ? p.res(m.data) : p.rej(new Error(m.error)); }
      else if (m.type === 'time') {
        const s = conn.samples[m.id]; if (!s) return;
        const rtt = performance.now() - s.t0; const off = m.t + rtt / 2 - Date.now();
        if (!conn.best || rtt < conn.best.rtt) { conn.best = { rtt, off }; conn.offset = off; }
      } else if (m.type === 'denied') { conn.denied = true; conn.status = 'denied'; ws.close(); notify(); onDenied && onDenied(); }
    };
    ws.onclose = () => {
      conn.status = conn.denied ? 'denied' : 'offline'; notify();
      for (const p of conn.pending.values()) p.rej(new Error('Connection lost'));
      conn.pending.clear();
      if (!conn.denied) setTimeout(open, 1200);
    };
  };
  open();
  setInterval(() => conn.ws?.readyState === 1 && syncClock(), 30000);
}
function syncClock() {
  conn.best = null;
  for (let i = 0; i < 6; i++) setTimeout(() => {
    if (conn.ws?.readyState !== 1) return;
    const id = 't' + Math.random(); conn.samples[id] = { t0: performance.now() };
    conn.ws.send(JSON.stringify({ type: 'time', id }));
  }, i * 120);
}
export function rpc(op, args = {}) {
  return new Promise((res, rej) => {
    if (conn.ws?.readyState !== 1) return rej(new Error('Not connected'));
    const id = ++conn.n; conn.pending.set(id, { res, rej });
    conn.ws.send(JSON.stringify({ type: 'rpc', id, op, args }));
    setTimeout(() => { if (conn.pending.has(id)) { conn.pending.delete(id); rej(new Error('Timed out')); } }, 15000);
  });
}
export function useGame() {
  const [, set] = useState(0);
  if (conn.state?.settings?.lang) setLang(conn.state.settings.lang);
  useEffect(() => { const f = () => set(x => x + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return conn.state;
}
export function useTick(ms = 100) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

// Round clock, derived from server timestamps (never ticks on the server side per client).
export function clock(r, n = now()) {
  if (!r || !r.startAt) return { sinceStart: 0, countdown: 0, sinceZero: null, remaining: null };
  const end = r.pausedAt ?? n;
  const sinceStart = end - r.startAt - r.pausedTotalMs;
  const sinceZero = r.zeroAt == null ? null : end - r.zeroAt - r.pausedTotalMs;
  const remaining = sinceZero == null || !r.timeLimitSec ? null : Math.max(0, r.timeLimitSec * 1000 - sinceZero);
  return { sinceStart, countdown: Math.max(0, -sinceStart), sinceZero, remaining };
}

// ---------- tiny helpers ----------
export const fmtSec = ms => (Math.max(0, ms) / 1000).toFixed(ms < 10000 ? 1 : 0);
export const fmtPts = n => (n === undefined || n === null ? '–' : (Math.round(n * 100) / 100).toString());
export const sgn = n => (n > 0 ? '+' : '') + fmtPts(n);
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
export function Avatar({ p, size = 40, ring }) {
  const st = `width:${size}px;height:${size}px;font-size:${size * 0.42}px;${ring ? `box-shadow:0 0 0 3px ${ring}` : ''}`;
  if (p?.photo) return html`<img class="avatar" style=${st} src=${p.photo} alt="" loading="lazy" />`;
  return html`<span class="avatar" style=${st + `;background:hsl(${hue(p?.name || '?')} 55% 42%)`}>${(p?.name || '?').trim().slice(0, 1).toUpperCase()}</span>`;
}
export function ConnBadge() { useGame(); return html`<span class=${'dot ' + conn.status} title=${conn.status}></span>`; }
export function Toast({ msg }) { return msg ? html`<div class="toast">${msg}</div>` : null; }
export function useToast() {
  const [msg, set] = useState('');
  const t = useRef();
  return [msg, m => { set(tt(m)); clearTimeout(t.current); t.current = setTimeout(() => set(''), 3000); }];
}
export function rankPlayers(state) { return [...state.players].filter(p => p.score !== undefined).sort((a, b) => b.score - a.score); }
export function rankTeams(state) { return [...state.teams].filter(t => t.score !== undefined).sort((a, b) => b.score - a.score); }

// ---------- synchronised media (video / audio / image) ----------
let soundOn = false;
addEventListener('pointerdown', () => { soundOn = true; }, { once: true });
export const soundUnlocked = () => soundOn;
// Reversed playback: decode once, reverse the samples, start at the matching position.
const revCache = new Map();
let actx = null;
async function reversedBuffer(url) {
  if (!revCache.has(url)) revCache.set(url, (async () => {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const buf = await actx.decodeAudioData(await (await fetch(url)).arrayBuffer());
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).reverse();
    return buf;
  })());
  return revCache.get(url);
}
function useReverse(round, phase, on) {
  const src = useRef(null), buf = useRef(null), sig = useRef('');
  useEffect(() => {
    if (!on || !round?.mediaUrl) return;
    let dead = false; reversedBuffer(round.mediaUrl).then(b => { if (!dead) buf.current = b; }).catch(() => {});
    const stop = () => { try { src.current?.stop(); } catch {} src.current = null; sig.current = ''; };
    const loop = () => {
      const c = clock(round), b = buf.current; if (!b || !actx) return;
      if (phase === 'playing' && c.sinceStart >= 0 && soundOn) {
        if (actx.state === 'suspended') actx.resume();
        const key = round.id + ':' + round.startAt + ':' + round.pausedTotalMs;
        if (sig.current !== key) {
          stop(); sig.current = key;
          const tau = Math.min(b.duration, (round.mediaOffsetSec || 0) + c.sinceStart / 1000), from = b.duration - tau;
          if (from > 0) { const s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0, from); src.current = s; }
        }
      } else stop();
    };
    loop(); const t = setInterval(loop, 200); return () => { dead = true; clearInterval(t); try { src.current?.stop(); } catch {} src.current = null; sig.current = ''; };
  }, [round?.id, round?.startAt, round?.pausedAt, round?.pausedTotalMs, phase, on]);
}

export function Media({ round, phase, className = '', reversible = false }) {
  const ref = useRef();
  useTick(150);
  const rev = !!(reversible && round?.reverse && round?.mediaType !== 'image');
  useReverse(round, phase, rev);
  useEffect(() => {
    if (!round?.mediaUrl || round.mediaType === 'image' || rev) return;
    const off = round.mediaOffsetSec || 0;
    const loop = () => {
      const v = ref.current; if (!v) return;
      const c = clock(round); v.muted = !soundOn;
      const target = Math.max(0, c.sinceStart / 1000) + off;
      if (phase === 'playing' && c.sinceStart >= 0) {
        if (v.paused) v.play().catch(() => {});
        if (Math.abs(v.currentTime - target) > 0.7 && target < (v.duration || 1e9)) v.currentTime = target;
      } else if (phase === 'paused') { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - target) > 0.3) v.currentTime = target; }
      else if (phase === 'ready' || (phase === 'playing' && c.sinceStart < 0)) { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - off) > 0.05) v.currentTime = off; }
      else if (phase === 'closed') { if (!v.paused) v.pause(); }
    };
    loop(); const t = setInterval(loop, 250); return () => clearInterval(t);
  }, [round?.id, round?.startAt, round?.pausedAt, round?.pausedTotalMs, phase, rev]);
  if (!round?.mediaUrl) return null;
  if (round.mediaType === 'image') {
    const c = clock(round), live = phase === 'playing' || phase === 'paused';
    if (live && round.flashSec) {
      if (c.sinceStart < 0) return html`<div class=${'media flashgap ' + className}>Get ready…</div>`;
      if (c.sinceStart >= round.flashSec * 1000) return html`<div class=${'media flashgap ' + className}>🙈 It's gone — now answer!</div>`;
    }
    if (live && round.revealStyle) return html`<${RevealImage} round=${round} className=${className} />`;
    let st = '';
    if (live && round.blurStepSec) {
      const total = Math.max(2, Math.ceil((round.timeLimitSec || 20) / round.blurStepSec)), n = Math.floor(Math.max(0, c.sinceStart) / (round.blurStepSec * 1000));
      st = `filter:blur(${(40 * Math.max(0, (total - 1 - n) / (total - 1))).toFixed(1)}px);transition:filter .5s`;
    }
    return html`<img class=${'media ' + className} style=${st} src=${round.mediaUrl} alt="" />`;
  }
  if (rev) return html`<div class="media revbadge ${className}">⏪ Playing backwards…</div>`;
  if (round.mediaType === 'audio') return html`<audio ref=${ref} src=${round.mediaUrl} preload="auto" playsinline></audio>`;
  return html`<video ref=${ref} class=${'media ' + className} src=${round.mediaUrl} preload="auto" playsinline muted disablepictureinpicture></video>`;
}


// ---- smooth picture reveal (blur / pixelate / mosaic / zoom-out) drawn on a canvas, progress follows the round clock ----
const hashStr = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6D2B79F5) >>> 0; return seed / 4294967296; };
export function revealProgress(round) { const c = clock(round); return Math.min(1, Math.max(0, c.sinceStart / ((round.timeLimitSec || 10) * 1000))); }
export function pointsNow(round) {
  const cfg = round.pointsCfg; if (!cfg) return null; const c = clock(round); if (c.sinceStart < 0) return cfg.maxPoints;
  const el = Math.max(0, c.sinceStart / 1000 - (cfg.graceSec || 0)), steps = cfg.intervalSec > 0 ? Math.floor(el / cfg.intervalSec) : 0;
  return Math.max(cfg.minPoints || 0, cfg.maxPoints - steps * (cfg.deduction || 0));
}
export function drawReveal(cv, img, style, p, seed) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), R = rng(seed), iw = img.naturalWidth, ih = img.naturalHeight;
  // "cover" crop of the picture to the canvas shape
  const sw = iw, sh = ih, sx = 0, sy = 0;   // the whole picture is always used (canvas has the picture's own shape — nothing is cropped)
  g.imageSmoothingEnabled = true; g.clearRect(0, 0, W, H);
  if (style === 'blur') {
    const px = 70 * Math.pow(1 - p, 1.6) * (W / 640), pad = px * 2;
    g.filter = `blur(${px.toFixed(1)}px)`; g.drawImage(img, sx, sy, sw, sh, -pad, -pad, W + 2 * pad, H + 2 * pad); g.filter = 'none';
  } else if (style === 'pixel') {
    const cell = Math.max(1, 4 + (W / 4 - 4) * Math.pow(1 - p, 2.2)), cw = Math.max(1, Math.round(W / cell)), ch = Math.max(1, Math.round(H / cell));
    const t = document.createElement('canvas'); t.width = cw; t.height = ch; const tg = t.getContext('2d'); tg.imageSmoothingEnabled = true; tg.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    g.imageSmoothingEnabled = p > 0.97; g.drawImage(t, 0, 0, cw, ch, 0, 0, W, H);
  } else if (style === 'mosaic') {
    const cols = 16, rows = Math.max(1, Math.round(cols * H / W)), t = document.createElement('canvas'); t.width = cols; t.height = rows;
    const tg = t.getContext('2d'); tg.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    const order = Array.from({ length: cols * rows }, (_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const tw = W / cols, th = H / rows, shown = Math.floor(order.length * Math.min(1, p * 1.15));
    g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, cols, rows, 0, 0, W, H);   // every tile starts as one flat colour
    for (let k = 0; k < shown; k++) { const i = order[k], cx = i % cols, cy = Math.floor(i / cols); g.imageSmoothingEnabled = true; g.drawImage(img, sx + cx * sw / cols, sy + cy * sh / rows, sw / cols, sh / rows, Math.floor(cx * tw), Math.floor(cy * th), Math.ceil(tw), Math.ceil(th)); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (let k = shown; k < order.length; k++) { const i = order[k]; g.strokeRect((i % cols) * tw + .5, Math.floor(i / cols) * th + .5, tw, th); }
  } else {  // zoom: start deep inside the picture at a random spot, zoom out to the full view
    const z = 1 + 9 * Math.pow(1 - p, 2), fx = .25 + R() * .5, fy = .25 + R() * .5, vw = sw / z, vh = sh / z;
        const x = Math.min(sx + sw - vw, Math.max(sx, (sw * fx - vw / 2) * (1 - p) + (sw - vw) / 2 * p + sx)), y = Math.min(sy + sh - vh, Math.max(sy, (sh * fy - vh / 2) * (1 - p) + (sh - vh) / 2 * p + sy));
    g.drawImage(img, x, y, vw, vh, 0, 0, W, H);
  }
}
function RevealImage({ round, className }) {
  const cv = useRef(null), im = useRef(null), [ready, setReady] = useState(0);
  useEffect(() => { const i = new Image(); i.onload = () => { im.current = i; setReady(x => x + 1); }; i.src = round.mediaUrl; return () => { i.onload = null; }; }, [round.mediaUrl]);
  useEffect(() => {
    let raf, alive = true; const seed = hashStr(round.id || round.mediaUrl);
    const frame = () => {
      if (!alive) return; const c = cv.current, i = im.current;
      if (c && i) { const w = 800, h = Math.round(w * i.naturalHeight / i.naturalWidth); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } drawReveal(c, i, round.revealStyle, revealProgress(round), seed); }
      raf = requestAnimationFrame(frame);
    };
    frame(); return () => { alive = false; cancelAnimationFrame(raf); };
  }, [ready, round.id, round.revealStyle, round.startAt, round.pausedAt, round.pausedTotalMs, round.timeLimitSec]);
  const tick = useTick(200); void tick; const pts = pointsNow(round);
  return html`<div class=${'media reveal-wrap ' + className} style=${im.current ? `aspect-ratio:${im.current.naturalWidth}/${im.current.naturalHeight};--ar:${(im.current.naturalWidth / im.current.naturalHeight).toFixed(3)}` : '--ar:1.5'}><canvas ref=${cv} class="reveal-cv"></canvas>${clock(round).sinceStart < 0 && html`<div class="reveal-get">Get ready… ${Math.ceil(-clock(round).sinceStart / 1000)}</div>`}${pts !== null && clock(round).sinceStart >= 0 && html`<div class="reveal-pts"><b>${pts}</b><small>points</small></div>`}</div>`;
}

// 3-second quiz: the question only appears once the picture is gone.
export function AfterFlash({ round, phase, children }) {
  useTick(150); const c = clock(round);
  return round.flashSec && phase === 'playing' && c.sinceStart < round.flashSec * 1000 ? null : children;
}

export function TimerBar({ round }) {
  useTick(80);
  const c = clock(round);
  if (round.kind === 'stopclock') return null; // a running timer on the phones would let people time their stop
  if (c.countdown > 0 && !round.pausedAt) return html`<div class="countdown">${Math.ceil(c.countdown / 1000)}</div>`;
  if (c.remaining == null) return null;
  const pct = round.timeLimitSec ? (c.remaining / (round.timeLimitSec * 1000)) * 100 : 0;
  return html`<div class="timer"><div class="bar"><i style=${`width:${pct}%`}></i></div><span>${fmtSec(c.remaining)}s</span></div>`;
}

// Stop-the-clock display: the running clock is visible only for the first hideAfterSec seconds.
export function StopClock({ round, big }) {
  useTick(50);
  const c = clock(round), sec = Math.max(0, c.sinceStart) / 1000, shown = c.sinceStart < 0 || sec < (round.hideAfterSec ?? 3);
  return html`<div class=${'stopclock ' + (big ? 'big' : '')}><div class="tgt">Stop at <b>${round.target} s</b></div><div class="num">${c.sinceStart < 0 ? '0.00' : shown ? sec.toFixed(2) : '? ? ?'}</div></div>`;
}

export const OPT_COLORS = ['#e5484d', '#3e63dd', '#f5b324', '#30a46c', '#8e4ec6', '#12a594'];
export const OPT_SHAPES = ['▲', '◆', '●', '■', '★', '⬟'];
export async function resizeImage(file, max = 480) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bmp) return file;
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', 0.85));
}

// Length of an audio/video file in seconds, measured in the browser (used for random music start points).
export function mediaDuration(file) {
  return new Promise(res => {
    if (!/^(audio|video)\//.test(file.type)) return res(null);
    const el = document.createElement(file.type.startsWith('audio') ? 'audio' : 'video'), u = URL.createObjectURL(file);
    const done = v => { URL.revokeObjectURL(u); res(v); };
    el.preload = 'metadata'; el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? Math.round(el.duration * 10) / 10 : null); el.onerror = () => done(null);
    el.src = u; setTimeout(() => done(null), 8000);
  });
}

export const medals = v => v ? ['🥇', '🥈', '🥉'].map((m, k) => (v[k] ? `${v[k]}×${m}` : '')).filter(Boolean).join('  ') || '–' : '–';

// ---------- ceremony: sounds, confetti, count-up ----------
let sctx = null;
const sc = () => { sctx = sctx || new (window.AudioContext || window.webkitAudioContext)(); if (sctx.state === 'suspended') sctx.resume(); return sctx; };
function tone(freq, at, dur, { type = 'sawtooth', vol = 0.12, attack = 0.02 } = {}) {
  const c = sc(), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
  o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = 2600;
  const t = c.currentTime + at; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, dur - 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(at, dur, vol, hp = 800) {
  const c = sc(), len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start(c.currentTime + at);
}
const N = { C4: 262, E4: 330, G4: 392, C5: 523, D5: 587, E5: 659, G5: 784, C6: 1047, E6: 1319 };
export function sfxDing() { if (!soundOn) return; try { tone(N.E5, 0, 0.25, { type: 'triangle', vol: 0.18 }); tone(N.C6, 0.12, 0.45, { type: 'triangle', vol: 0.16 }); } catch {} }
// level 1 = 3rd place, 2 = 2nd place, 3 = the winner
export function sfxFanfare(level) {
  if (!soundOn) return;
  try {
    const seq = level === 1 ? [[N.G4, 0, .18], [N.C5, .18, .18], [N.E5, .36, .6]]
      : level === 2 ? [[N.G4, 0, .16], [N.C5, .16, .16], [N.E5, .32, .16], [N.G5, .48, .8]]
      : [[N.G4, 0, .15], [N.G4, .15, .15], [N.G4, .3, .15], [N.C5, .45, .5], [N.E5, .95, .22], [N.D5, 1.2, .22], [N.G5, 1.45, 1.4]];
    for (const [f, t, d] of seq) tone(f, t, d, { vol: 0.14 });
    if (level >= 2) { const t0 = level === 3 ? 1.45 : 0.48; for (const f of [N.C5, N.E5, N.G5, N.C6]) tone(f, t0, 1.3, { vol: 0.07, type: 'square' }); noise(t0, 1.2, 0.25, 4000); }
    if (level === 3) { noise(1.5, 3.5, 0.12, 1500); }
  } catch {}
}
export function sfxDrumroll(sec = 5) {
  if (!soundOn) return;
  try { for (let t = 0; t < sec; t += 0.06) noise(t, 0.09, 0.05 + 0.3 * (t / sec) ** 1.5, 200); noise(sec, 0.6, 0.35, 3000); tone(110, sec, 0.5, { type: 'sine', vol: 0.3 }); } catch {}
}
export function Confetti({ power = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const c = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
    const colors = ['#ffd24a', '#ff6b6b', '#4dd4ac', '#6c8cff', '#ff8be0', '#ffffff'], P = [];
    const burst = (x, y, ang, n, speed) => { for (let i = 0; i < n; i++) { const a = ang + (Math.random() - 0.5) * 0.9, v = speed * (0.4 + Math.random() * 0.8); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: colors[i % colors.length], life: 1 }); } };
    const dur = [3500, 5500, 11000][power - 1], t0 = performance.now(); let last = 0, raf;
    if (power === 1) burst(W / 2, H * 0.35, -Math.PI / 2, 90, 16);
    if (power >= 2) { burst(0, H, -Math.PI / 3, 110, 30); burst(W, H, -Math.PI * 2 / 3, 110, 30); }
    const tick = now => {
      const el = now - t0; c.clearRect(0, 0, W, H);
      if (power === 3 && el < 8000 && now - last > 450) { last = now; burst(0, H, -Math.PI / 3, 40, 30); burst(W, H, -Math.PI * 2 / 3, 40, 30); for (let i = 0; i < 12; i++) P.push({ x: Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 4, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: colors[(Math.random() * colors.length) | 0], life: 1 }); }
      for (const p of P) { p.vy += 0.45; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.max(0, Math.min(1, (H + 40 - p.y) / 200)); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore(); }
      for (let i = P.length - 1; i >= 0; i--) if (P[i].y > H + 60) P.splice(i, 1);
      if (el < dur && (P.length || el < 8000)) raf = requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  return html`<canvas ref=${ref} class="confetti"></canvas>`;
}
export function CountUp({ to, ms = 1600 }) {
  const [v, setV] = useState(0);
  useEffect(() => { const t0 = performance.now(); let raf; const f = now => { const k = Math.min(1, (now - t0) / ms); setV(to * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [to]);
  return fmtPts(Math.round(v * 100) / 100);
}

// ---------- photo cutout editor: shows exactly the circle that will be used; drag to move, slider to zoom ----------
export function PhotoCropper({ file, onDone, onCancel }) {
  const V = 280, cv = useRef(null), st = useRef({ bmp: null, zoom: 1, ox: 0, oy: 0 }), [ready, setReady] = useState(false), [zoom, setZoom] = useState(1), drag = useRef(null);
  const base = () => { const b = st.current.bmp; return b ? Math.max(V / b.width, V / b.height) : 1; };
  const clamp = () => { const s = st.current, k = base() * s.zoom, mx = Math.max(0, (s.bmp.width * k - V) / 2), my = Math.max(0, (s.bmp.height * k - V) / 2); s.ox = Math.min(mx, Math.max(-mx, s.ox)); s.oy = Math.min(my, Math.max(-my, s.oy)); };
  const draw = (ctx, size) => { const s = st.current, k = base() * s.zoom, f = size / V; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size); ctx.drawImage(s.bmp, (V / 2 + s.ox - s.bmp.width * k / 2) * f, (V / 2 + s.oy - s.bmp.height * k / 2) * f, s.bmp.width * k * f, s.bmp.height * k * f); };
  const paintNow = () => { const c = cv.current; if (c && st.current.bmp) draw(c.getContext('2d'), c.width); };
  useEffect(() => { let alive = true; createImageBitmap(file, { imageOrientation: 'from-image' }).then(b => { if (!alive) return; st.current = { bmp: b, zoom: 1, ox: 0, oy: 0 }; setReady(true); setTimeout(paintNow, 0); }).catch(() => onDone(file)); return () => { alive = false; }; }, [file]);
  const down = e => { drag.current = { x: e.clientX, y: e.clientY, ox: st.current.ox, oy: st.current.oy }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = e => { const d = drag.current; if (!d) return; const w = cv.current.getBoundingClientRect().width / V; st.current.ox = d.ox + (e.clientX - d.x) / w; st.current.oy = d.oy + (e.clientY - d.y) / w; clamp(); paintNow(); };
  const up = () => { drag.current = null; };
  const setZ = z => { st.current.zoom = z; setZoom(z); clamp(); paintNow(); };
  const ok = () => { const o = document.createElement('canvas'); o.width = o.height = 480; draw(o.getContext('2d'), 480); o.toBlob(b => onDone(b || file), 'image/jpeg', 0.85); };
  return html`<div style="position:fixed;inset:0;z-index:50;background:rgba(5,8,20,.94);display:flex;align-items:center;justify-content:center;padding:16px">
    <div class="card center" style="width:min(340px,100%)">
      <h3 class="mb0">Your photo</h3><p class="small muted">This is exactly how others will see you. Drag to move, use the slider to zoom.</p>
      <div style="position:relative;width:100%;aspect-ratio:1/1;max-width:300px;margin:0 auto;touch-action:none;border-radius:12px;overflow:hidden;background:#000">
        <canvas ref=${cv} width="560" height="560" style="width:100%;height:100%;display:block" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}></canvas>
        <div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at center, transparent 49.5%, rgba(8,10,24,.78) 50%);"></div>
        <div style="position:absolute;inset:0;pointer-events:none;border-radius:50%;box-shadow:inset 0 0 0 2px #fff8"></div>
        ${!ready && html`<div class="center muted" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">Loading…</div>`}
      </div>
      <input type="range" min="1" max="3" step="0.01" value=${zoom} onInput=${e => setZ(Number(e.target.value))} style="width:100%;margin-top:12px" aria-label="Zoom" />
      <div class="grid2 mt"><button type="button" class="ghost" onClick=${onCancel}>Cancel</button><button type="button" class="good" onClick=${ok} disabled=${!ready}>Use this photo</button></div>
    </div></div>`;
}
