// The 20 buzzer noises, computed sample by sample (no sound files, works offline).
// Every function fills a Float32Array; makeBuzz() evens out the loudness and caches nothing (sounds.js does).
export const SR = 32000;
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
// curve([[t, v], …]) = value over time, straight lines in between
const curve = pts => t => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; return x + (y - x) * (t - a) / (b - a); } return pts[pts.length - 1][1]; };
const env = (dur, a = 0.01, r = 0.05) => t => clamp(t / a, 0, 1) * clamp((dur - t) / r, 0, 1);
// resonator whose pitch and width may change over time
function reson() { let y1 = 0, y2 = 0; return (x, f, bw) => { const r = Math.exp(-Math.PI * bw / SR), y = (1 - r) * x * 2 + 2 * r * Math.cos(TAU * f / SR) * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; }
function add(out, at, dur, fn) { const s = Math.floor(at * SR), n = Math.floor(dur * SR); for (let i = 0; i < n && s + i < out.length; i++) out[s + i] += fn(i / SR, i); }

// ---- voices ----
// Animal / throat voice: buzzy pulse through moving formants. f0, formants = curves over time.
function voice(out, at, dur, { f0, F, noise = 0, jitter = 0, rough = 0, roughHz = 30, vib = 0, vibHz = 6, sharp = 0.25, e = env(dur, 0.02, 0.08), seed = 5 }) {
  const R = seeded(seed), fs = F.map(() => reson()); let ph = 0, drift = 0;
  add(out, at, dur, t => {
    drift += (R() - 0.5) * jitter; drift *= 0.995;
    ph += f0(t) * (1 + drift + vib * Math.sin(TAU * vibHz * t)) / SR; const p = ph % 1;
    let src = p < sharp ? Math.sin(Math.PI * p / sharp) - 0.5 * sharp : -0.5 * sharp;   // throat pulse
    src = src * (1 - rough * (0.5 + 0.5 * Math.sin(TAU * roughHz * t + 3 * Math.sin(TAU * 7 * t)))) + noise * (R() * 2 - 1);
    let y = 0; F.forEach(([f, bw, g], i) => { y += fs[i](src, typeof f === 'function' ? f(t) : f, bw) * g; });
    return y * e(t);
  });
}
// Flapping lips / cheeks: irregular little bursts, each one rings through a few resonances.
function flap(out, at, dur, { rate, irregular = 0.25, F, wet = 0.25, tail = 0.5, soft = 1500, e, seed = 3 }) {
  const R = seeded(seed), fs = F.map(() => reson()); let next = 0, burst = 0, amp = 1, w = 0, l1 = 0, l2 = 0; const c = 1 - Math.exp(-TAU * soft / SR);
  add(out, at, dur, t => {
    if (t >= next) { const T = 1 / Math.max(15, rate(t)); next = t + T * (1 + (R() - 0.5) * 2 * irregular); burst = 1; amp = 0.55 + R() * 0.6; w = Math.exp(-1 / (SR * T * tail)); }
    burst *= w; const src = amp * burst * (1 - wet + wet * (R() * 2 - 1) * 2) - 0.25 * amp * wet;
    let y = 0; F.forEach(([f, bw, g], i) => { y += fs[i](src, typeof f === 'function' ? f(t) : f, bw) * g; });
    l1 += c * (Math.tanh(y * 1.6) - l1); l2 += c * (l1 - l2);   // soft flesh, not a machine gun
    return l2 * e(t);
  });
}
function whistle(out, at, dur, f, { breath = 0.05, vib = 0, vibHz = 6, h2 = 0.08, e = env(dur, 0.03, 0.06), seed = 9 } = {}) {
  const R = seeded(seed), rs = reson(); let ph = 0;
  add(out, at, dur, t => { const fr = f(t) * (1 + vib * Math.sin(TAU * vibHz * t)); ph += fr / SR; return (Math.sin(TAU * ph) + h2 * Math.sin(2 * TAU * ph) + breath * 6 * rs(R() * 2 - 1, fr, 300)) * e(t); });
}
const saw = p => 2 * (p % 1) - 1;
function horn(out, at, dur, f, { form = 900, bw = 500, e = env(dur, 0.02, 0.06), vib = 0, vibHz = 5, body = 0.35 } = {}) {
  const a = reson(), b = reson(); let ph = 0;
  add(out, at, dur, t => { ph += f(t) * (1 + vib * Math.sin(TAU * vibHz * t)) / SR; const s = Math.tanh(2.5 * saw(ph)); return (body * s * 0.5 + a(s, typeof form === 'function' ? form(t) : form, bw) + 0.5 * b(s, 2.3 * (typeof form === 'function' ? form(t) : form), bw)) * e(t); });
}
const k = v => () => v;

const MAKE = {
  fart: [0.95, o => flap(o, 0, 0.95, { rate: curve([[0, 95], [0.12, 125], [0.5, 100], [0.8, 72], [0.95, 48]]), irregular: 0.16, F: [[210, 120, 1.5], [430, 160, 1], [880, 300, 0.45]], wet: 0.22, e: t => env(0.95, 0.015, 0.12)(t) * (0.8 + 0.2 * Math.sin(TAU * 9 * t)) })],
  wetfart: [1.35, o => { const chop = curve([[0, 1], [0.28, 1], [0.32, 0.25], [0.38, 1], [0.62, 0.9], [0.66, 0.15], [0.74, 1], [0.95, 0.8], [1, 0.2], [1.06, 0.9], [1.35, 0]]); flap(o, 0, 1.35, { rate: curve([[0, 60], [0.3, 78], [0.7, 52], [1.35, 30]]), irregular: 0.55, tail: 0.35, F: [[170, 110, 1.5], [390, 180, 1.1], [1150, 500, 0.8], [2300, 900, 0.45]], wet: 0.6, soft: 2600, seed: 21, e: t => env(1.35, 0.02, 0.1)(t) * chop(t) }); }],
  squeakfart: [0.9, o => { voice(o, 0, 0.9, { f0: curve([[0, 260], [0.15, 420], [0.35, 360], [0.55, 610], [0.75, 760], [0.9, 980]]), F: [[700, 300, 1.2], [1500, 350, 1], [2700, 500, 0.5]], jitter: 0.012, rough: 0.55, roughHz: 34, sharp: 0.16, seed: 8, e: env(0.9, 0.015, 0.05) }); }],
  burp: [1.0, o => { voice(o, 0, 1.0, { f0: curve([[0, 70], [0.12, 105], [0.5, 88], [0.85, 74], [1, 55]]), F: [[curve([[0, 350], [0.15, 720], [0.6, 640], [1, 420]]), 110, 1.4], [curve([[0, 900], [0.15, 1180], [1, 850]]), 150, 1], [2500, 300, 0.35]], jitter: 0.09, rough: 0.6, roughHz: 27, noise: 0.05, sharp: 0.14, seed: 31, e: env(1.0, 0.04, 0.2) }); }],
  wolfwhistle: [1.15, o => { whistle(o, 0, 0.36, curve([[0, 900], [0.3, 2350], [0.36, 2400]])); whistle(o, 0.5, 0.62, curve([[0, 950], [0.2, 2050], [0.3, 2000], [0.62, 720]]), { e: env(0.62, 0.03, 0.15) }); }],
  slide: [1.1, o => whistle(o, 0, 1.1, curve([[0, 520], [0.55, 1900], [0.65, 1850], [1.1, 420]]), { vib: 0.018, vibHz: 7, h2: 0.22, breath: 0.03 })],
  referee: [1.0, o => { for (const [at, d] of [[0, 0.22], [0.32, 0.66]]) { let a = 0, b = 0; const R = seeded(4); add(o, at, d, t => { const tr = Math.sin(TAU * 42 * t); a += (2850 + 110 * tr) / SR; b += (3080 + 120 * tr) / SR; return (Math.sin(TAU * a) + 0.8 * Math.sin(TAU * b) + 0.25 * (R() * 2 - 1)) * (0.65 + 0.35 * tr) * env(d, 0.01, 0.04)(t); }); } }],
  boing: [1.0, o => { let ph = 0; add(o, 0, 1.0, t => { ph += 185 * (1 + 0.75 * Math.exp(-2.2 * t) * Math.sin(TAU * (15 * t - 3.5 * t * t))) * (1 + 0.5 * t) / SR; return (Math.sin(TAU * ph) + 0.5 * Math.sin(2 * TAU * ph) + 0.35 * Math.sin(3 * TAU * ph) + 0.2 * Math.sin(5 * TAU * ph)) * Math.exp(-3 * t) * env(1, 0.004, 0.1)(t); }); }],
  duck: [0.8, o => { for (const [at, d, p] of [[0, 0.2, 1], [0.27, 0.2, 1.02], [0.54, 0.26, 0.94]]) voice(o, at, d, { f0: curve([[0, 250 * p], [0.05, 300 * p], [d, 215 * p]]), F: [[1150, 160, 1.3], [2100, 220, 1.2], [3100, 400, 0.5]], sharp: 0.12, rough: 0.35, roughHz: 58, jitter: 0.01, e: env(d, 0.012, 0.07) }); }],
  cow: [1.45, o => voice(o, 0, 1.45, { f0: curve([[0, 105], [0.3, 155], [0.9, 145], [1.45, 95]]), F: [[curve([[0, 260], [0.35, 560], [1, 520], [1.45, 300]]), 90, 1.5], [curve([[0, 700], [0.4, 980], [1.45, 750]]), 130, 0.8], [2300, 300, 0.6]], jitter: 0.01, rough: 0.12, roughHz: 24, vib: 0.01, sharp: 0.3, e: env(1.45, 0.12, 0.3) })],
  cat: [0.95, o => voice(o, 0, 0.95, { f0: curve([[0, 480], [0.25, 760], [0.5, 720], [0.95, 430]]), F: [[curve([[0, 600], [0.35, 1250], [0.6, 1100], [0.95, 550]]), 150, 1.2], [curve([[0, 2600], [0.4, 2200], [0.95, 1300]]), 220, 1], [3600, 400, 0.35]], vib: 0.012, vibHz: 7, jitter: 0.004, sharp: 0.2, e: env(0.95, 0.09, 0.25) })],
  dog: [0.72, o => { for (const [at, p] of [[0, 1], [0.36, 0.93]]) voice(o, at, 0.24, { f0: curve([[0, 260 * p], [0.04, 480 * p], [0.24, 170 * p]]), F: [[curve([[0, 450], [0.05, 900], [0.24, 520]]), 160, 1.4], [curve([[0, 1100], [0.05, 1600], [0.24, 1100]]), 220, 0.9], [2700, 400, 0.4]], noise: 0.16, jitter: 0.03, sharp: 0.18, e: env(0.24, 0.008, 0.14) }); }],
  frog: [0.95, o => { for (const at of [0, 0.5]) { flap(o, at, 0.12, { rate: curve([[0, 55], [0.12, 75]]), irregular: 0.06, tail: 0.25, F: [[620, 90, 1.6], [1350, 160, 0.8]], wet: 0.08, soft: 3500, e: env(0.12, 0.01, 0.03) }); flap(o, at + 0.16, 0.24, { rate: curve([[0, 85], [0.24, 60]]), irregular: 0.05, tail: 0.25, F: [[curve([[0, 750], [0.1, 1050], [0.24, 850]]), 100, 1.8], [2100, 200, 0.7]], wet: 0.08, soft: 3500, e: env(0.24, 0.02, 0.06) }); } }],
  chicken: [1.25, o => { for (const at of [0, 0.2, 0.4]) voice(o, at, 0.11, { f0: curve([[0, 420], [0.03, 520], [0.11, 330]]), F: [[1000, 200, 1.3], [2000, 260, 0.8]], sharp: 0.2, jitter: 0.01, e: env(0.11, 0.008, 0.05) }); voice(o, 0.62, 0.62, { f0: curve([[0, 420], [0.1, 560], [0.22, 960], [0.4, 900], [0.62, 520]]), F: [[curve([[0, 900], [0.22, 1500], [0.62, 1000]]), 200, 1.3], [2700, 320, 1]], sharp: 0.18, rough: 0.35, roughHz: 48, jitter: 0.012, e: env(0.62, 0.02, 0.15) }); }],
  clown: [0.75, o => { for (const [at, f] of [[0, 330], [0.36, 262]]) horn(o, at, 0.3, curve([[0, f * 0.86], [0.04, f], [0.24, f * 0.97], [0.3, f * 0.8]]), { form: 1050, bw: 260, e: env(0.3, 0.02, 0.07) }); }],
  airhorn: [1.3, o => { for (const [at, d] of [[0, 0.14], [0.19, 0.14], [0.38, 0.9]]) for (const f of [466, 470.5, 588]) horn(o, at, d, curve([[0, f * 0.96], [0.03, f], [d - 0.1, f], [d, f * 0.93]]), { form: 1500, bw: 900, body: 0.6, e: env(d, 0.008, 0.05) }); }],
  trombone: [1.9, o => { [[0, 0.34, 233], [0.38, 0.34, 220], [0.76, 0.34, 208], [1.14, 0.76, 196]].forEach(([at, d, f], i) => horn(o, at, d, i < 3 ? k(f) : curve([[0, f], [0.4, f * 0.985], [0.76, f * 0.9]]), { form: t => 520 + 420 * Math.sin(Math.PI * clamp(t / (d * 0.8), 0, 1)), bw: 260, vib: i === 3 ? 0.035 : 0, vibHz: 5.5, e: env(d, 0.05, i === 3 ? 0.25 : 0.08) })); }],
  sneeze: [1.15, o => { voice(o, 0, 0.42, { f0: curve([[0, 190], [0.42, 300]]), F: [[curve([[0, 650], [0.42, 850]]), 120, 1], [1250, 160, 0.7], [2600, 300, 0.3]], noise: 0.22, sharp: 0.25, e: curve([[0, 0], [0.3, 0.45], [0.4, 0.6], [0.42, 0]]) }); const R = seeded(77), a = reson(), b = reson(); add(o, 0.52, 0.6, t => { const n = R() * 2 - 1; return (2.6 * a(n, curve([[0, 4800], [0.1, 3400], [0.6, 1900]])(t), 1500) + 1.2 * b(n, 7000, 3000)) * Math.min(1, t / 0.006) * Math.exp(-6.5 * t); }); voice(o, 0.58, 0.42, { f0: curve([[0, 330], [0.42, 150]]), F: [[curve([[0, 380], [0.42, 320]]), 100, 1.6], [950, 150, 0.7]], noise: 0.1, sharp: 0.25, e: env(0.42, 0.02, 0.28) }); }],
  laser: [0.85, o => { for (const at of [0, 0.22, 0.44]) { let ph = 0; add(o, at, 0.36, t => { ph += (170 + 2900 * Math.exp(-13 * t)) / SR; const s = Math.sin(TAU * ph); return (0.7 * s + 0.3 * Math.sign(s)) * Math.exp(-7 * t) * env(0.36, 0.003, 0.05)(t); }); } }],
  ahooga: [1.25, o => { horn(o, 0, 0.2, curve([[0, 170], [0.2, 260]]), { form: 800, bw: 260, e: env(0.2, 0.02, 0.02) }); horn(o, 0.18, 0.68, curve([[0, 280], [0.18, 520], [0.45, 540], [0.68, 390]]), { form: curve([[0, 800], [0.25, 1350], [0.68, 900]]), bw: 260, vib: 0.02, vibHz: 28, e: env(0.68, 0.02, 0.04) }); horn(o, 0.86, 0.38, curve([[0, 300], [0.38, 165]]), { form: 750, bw: 260, vib: 0.02, vibHz: 24, e: env(0.38, 0.01, 0.18) }); }]
};
export const BUZZ_IDS = Object.keys(MAKE);
export function makeBuzz(id) {
  const m = MAKE[id] || MAKE.boing, out = new Float32Array(Math.ceil(m[0] * SR) + 64); m[1](out);
  // remove rumble, then bring every noise to about the same loudness (peaks are rounded off softly)
  let lp = 0, sum = 0, n = 0, peak = 0; for (let i = 0; i < out.length; i++) { lp += (out[i] - lp) * 0.008; out[i] -= lp; peak = Math.max(peak, Math.abs(out[i])); }
  for (const x of out) if (Math.abs(x) > peak * 0.05) { sum += x * x; n++; }
  const g = 0.2 / (Math.sqrt(sum / Math.max(1, n)) || 1); for (let i = 0; i < out.length; i++) out[i] = 0.85 * Math.tanh(out[i] * g * 1.15);
  return out;
}
