// The 1920s look: what cannot be done with CSS alone (towers, rays, the pearl necklace that shows the time).
import { html as h } from '/vendor/htm/preact/standalone.module.js';
import { theme } from './themes.js';

// Pearls hang in a soft curve and go dark one after the other, the pendant shows the seconds.
const neck = (n, W, H, sag, r) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), k = 1 - Math.abs(t - 0.5) * 2; return { x: +(r + 2 + t * (W - 2 * r - 4)).toFixed(1), y: +(r + 3 + sag * 4 * t * (1 - t)).toFixed(1), r: +(r * (0.72 + 0.28 * k)).toFixed(1) }; });
const TV = { W: 1200, H: 128, n: 37, r: 14, sag: 58, d: 50 }, PHONE = { W: 340, H: 52, n: 21, r: 6.6, sag: 18, d: 23 };
for (const S of [TV, PHONE]) { S.list = neck(S.n, S.W, S.H, S.sag, S.r); S.y = S.r + 3 + S.sag; }
export function Pearls({ pct, sec }) {
  const S = document.body.classList.contains('tv') ? TV : PHONE, lit = Math.max(0, Math.min(1, pct / 100)) * S.n, c = S.W / 2, mid = (S.n - 1) / 2, cy = Math.min(S.y, S.H - S.d - 3), a = S.list[0], z = S.list[S.n - 1], low = sec !== '' && sec <= 5;
  return h`<svg class=${'pearls' + (low ? ' low' : '')} viewBox=${`0 0 ${S.W} ${S.H}`} role="timer">
    <defs><radialGradient id="pe" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" /><stop offset=".6" stop-color="#efe6d6" /><stop offset="1" stop-color="#a99b86" /></radialGradient><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#8a6126" /><stop offset=".5" stop-color="#fbeec4" /><stop offset="1" stop-color="#8a6126" /></linearGradient></defs>
    <path d=${`M${a.x} ${a.y}Q${c} ${a.y + S.sag * 2} ${z.x} ${z.y}`} fill="none" stroke="#8a6126" stroke-width=${S === TV ? 2 : 1} />
    ${S.list.map((p, i) => (i === mid ? null : h`<circle key=${i} cx=${p.x} cy=${p.y} r=${p.r} fill="#263330" />${lit > i ? h`<circle key=${'l' + i} cx=${p.x} cy=${p.y} r=${p.r} fill="url(#pe)" opacity=${Math.min(1, lit - i)} />` : null}`))}
    <path class="pend" d=${`M${c} ${cy - S.d}L${c + S.d} ${cy}L${c} ${cy + S.d}L${c - S.d} ${cy}z`} fill="#070b0b" stroke="url(#pg)" stroke-width=${S === TV ? 6 : 3} />
    <text x=${c} y=${cy} dy=".35em" text-anchor="middle" font-size=${S.d * (String(sec).length > 2 ? 0.72 : 1.02)}>${sec}</text></svg>`;
}

const N = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const RAYS = N(39, i => { const a = Math.PI + Math.PI * (i + 1) / 40, c = Math.cos(a), s = Math.sin(a); return { d: `M${800 + c * 260} ${470 + s * 260}L${800 + c * 1200} ${470 + s * 1200}`, thin: i % 2 }; });
const STEP = [[0, 150], [70, 118], [150, 86], [240, 54]];
const Tower = ({ side }) => h`<svg class=${'tower ' + side} viewBox="0 0 150 900" preserveAspectRatio="none"><g transform=${side === 'r' ? 'translate(150 0) scale(-1 1)' : ''}>
  ${STEP.map(([y, w], k) => h`<path key=${y} d=${`M-4 ${y}H${w - 2}V904H-4z`} fill=${k % 2 ? '#0b1312' : '#12201d'} stroke="url(#tg)" stroke-width="3" vector-effect="non-scaling-stroke" />`)}${N(3, i => h`<path key=${i} d=${`M${12 + i * 13} 268V900`} stroke="url(#tg)" stroke-width="3" vector-effect="non-scaling-stroke" />`)}</g></svg>`;
export function Decor() {
  if (theme() !== 'gatsby') return null;
  return h`<div class="deco" aria-hidden="true"><svg class="deco-rays" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="tg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900"><stop offset="0" stop-color="#fbeec4" /><stop offset=".45" stop-color="#d3aa57" /><stop offset="1" stop-color="#8a6126" /></linearGradient></defs>${RAYS.map((r, i) => h`<path key=${i} d=${r.d} stroke="url(#tg)" stroke-width=${r.thin ? 1.5 : 3.5} opacity=${r.thin ? 0.3 : 0.42} />`)}</svg><${Tower} side="l" /><${Tower} side="r" /></div>`;
}
