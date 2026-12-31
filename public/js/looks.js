// The looks that are more than colours: what stands behind everything on the TV, and what the clock looks like.
// tux = the quiz show in a tuxedo, seventies, steampunk, cyberpunk, grid. (The 1920s have their own file: gatsby.js)
import { html as h } from '/vendor/htm/preact/standalone.module.js';
import { theme } from './themes.js';
import { Camp } from './camp.js';
import { Pearls, Decor as Twenties } from './gatsby.js';

const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)), P2 = Math.PI * 2;
const BACK = {
  tux: () => h`<svg viewBox="0 0 1600 900" preserveAspectRatio="none"><defs><linearGradient id="tx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".17" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient></defs>${[-3, -2, -1, 1, 2, 3].map(i => h`<path key=${i} d=${`M${786 + i * 200} 0h28L${930 + i * 330} 700h-260z`} fill="url(#tx)" />`)}</svg><div class="stage-floor"></div>`,
  seventies: () => h`<svg class="arch" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${[[780, '#cf5429'], [706, '#e0992f'], [632, '#ecd3a0'], [558, '#25827b'], [484, '#125a60'], [410, 'var(--bg)']].map(([r, c]) => h`<circle key=${r} cx="800" cy="930" r=${r} fill=${c} />`)}</svg>`,
  steampunk: () => null, cyberpunk: () => null,
  grid: () => h`<svg viewBox="0 0 1600 900" preserveAspectRatio="none"><defs><radialGradient id="gh"><stop offset="0" stop-color="#bfeefa" stop-opacity=".8" /><stop offset=".25" stop-color="#2f8fb8" stop-opacity=".5" /><stop offset="1" stop-color="#062236" stop-opacity="0" /></radialGradient><linearGradient id="gf" gradientUnits="userSpaceOnUse" x1="0" y1="560" x2="0" y2="900"><stop offset="0" stop-color="#7fd4ea" stop-opacity=".12" /><stop offset=".5" stop-color="#7fd4ea" stop-opacity=".8" /></linearGradient></defs><ellipse cx="800" cy="560" rx="1000" ry="130" fill="url(#gh)" /><path d="M0 560H1600V900H0z" fill="#01070e" />${N(41, i => h`<path key=${'v' + i} d=${`M${800 + (i - 20) * 44} 560L${800 + (i - 20) * 260} 900`} stroke="url(#gf)" stroke-width="2" opacity=".5" />`)}${N(10, i => h`<path key=${'h' + i} d=${`M0 ${560 + 340 * (i / 9) ** 2.1}H1600`} stroke="#8fe9ff" stroke-width=${1 + i * .2} opacity=${.2 + i * .04} />`)}<path d="M0 560H1600" stroke="#cdf3ff" stroke-width="3" /></svg>`
};
export function Decor() { const t = theme(); if (t === 'gatsby') return h`<${Twenties} />`; if (t === 'expedition') return h`<${Camp} />`; return BACK[t] ? h`<div class="deco" aria-hidden="true">${BACK[t]()}<i class="veil"></i></div>` : null; }

const arc = (R, f) => { const a = Math.min(.9999, Math.max(.0001, f)) * P2; return `M125 ${125 - R}A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${125 + Math.sin(a) * R} ${125 - Math.cos(a) * R}`; };
const num = (sec, y, big = 104) => h`<text x="125" y=${y} text-anchor="middle" font-size=${big * (String(sec).length > 2 ? .68 : 1)}>${sec}</text>`;
// The big clock next to the question
const RING = {
  expedition: (f, s) => h`<circle cx="125" cy="125" r="118" fill="#fff6e2" stroke="#1c1408" stroke-width="10" /><circle cx="125" cy="125" r="50" fill="none" stroke=${f > 0.5 ? '#4ade80' : f > 0.25 ? '#f5b324' : '#e5484d'} stroke-width="100" stroke-dasharray=${`${f * 314.16} 400`} transform="rotate(-90 125 125)" /><circle cx="125" cy="125" r="62" fill="#fff6e2" />${num(s, 158, 92)}`,
  tux: (f, s) => h`<circle class="face" cx="125" cy="125" r="119" />${N(24, i => h`<circle key=${i} class=${i < f * 24 ? 'lit' : 'dark'} cx=${125 + Math.sin(i / 24 * P2) * 99} cy=${125 - Math.cos(i / 24 * P2) * 99} r="7" />`)}${num(s, 162)}`,
  steampunk: (f, s) => h`<circle class="case" cx="125" cy="125" r="121" /><circle class="face" cx="125" cy="125" r="99" />${N(16, i => { const a = (-130 + i * 260 / 15) * Math.PI / 180, r = i % 5 ? 80 : 73; return h`<path key=${i} class=${i < 4 ? 'red' : 'tick'} d=${`M${125 + Math.sin(a) * 92} ${125 - Math.cos(a) * 92}L${125 + Math.sin(a) * r} ${125 - Math.cos(a) * r}`} stroke-width=${i % 5 ? 3 : 5} />`; })}${N(8, i => h`<circle key=${'r' + i} class="rivet" cx=${125 + Math.sin(i * Math.PI / 4 + .39) * 110} cy=${125 - Math.cos(i * Math.PI / 4 + .39) * 110} r="5" />`)}${num(s, 205, 54)}<g transform=${`rotate(${-130 + 260 * f} 125 125)`}><path class="hand" d="M119 140L125 44L131 140z" /></g><circle class="hub" cx="125" cy="125" r="11" />`,
  cyberpunk: (f, s) => h`<text class="glow" x="125" y="176" text-anchor="middle" font-size=${String(s).length > 2 ? 116 : 172}>${s}</text>${num(s, 176, 172)}<path class="track" d="M35 208H215" /><path class="fill" d=${`M35 208H${35 + 180 * f}`} />`,
  grid: (f, s) => h`<circle class="face" cx="125" cy="125" r="106" /><path class="soft" d=${arc(106, f)} /><path class="fill" d=${arc(106, f)} /><circle class="thin" cx="125" cy="125" r="84" />${num(s, 162)}`
};
// The small one: phones, maps and everything where a big clock has no room
const LINE = {
  expedition: (f, s) => h`<span class="ln"><i style=${`width:${f * 100}%;background:${f > 0.5 ? '#4ade80' : f > 0.25 ? '#f5b324' : '#e5484d'}`}></i></span><b>${s}</b>`,
  tux: (f, s) => h`<span class="ln"><i style=${`width:${f * 100}%`}></i></span><b>${s}</b>`,
  seventies: (f, s) => h`<span class="bulbs">${N(15, i => h`<i key=${i} class=${i < f * 15 ? 'on' : ''}></i>`)}</span><b>${s}</b>`,
  steampunk: (f, s) => h`<span class="tube"><i style=${`width:${f * 100}%`}></i></span><b>${s}</b>`,
  cyberpunk: (f, s) => h`<span class="segs">${N(20, i => h`<i key=${i} class=${i < f * 20 ? 'on' : ''}></i>`)}</span><b>${s}</b>`,
  grid: (f, s) => h`<span class="ln"><i style=${`width:${f * 100}%`}></i></span><b>${s}</b>`
};
// null = this look has no clock of its own
export function Clock({ pct, sec }) {
  const t = theme(), f = Math.max(0, Math.min(1, pct / 100)), low = sec !== '' && sec <= 5 ? ' low' : '';
  if (t === 'gatsby') return h`<${Pearls} pct=${pct} sec=${sec} />`; if (!LINE[t]) return null;
  return h`<div class=${'dial' + low} role="timer">${RING[t] && h`<svg class="ring" viewBox="0 0 250 250">${RING[t](f, sec)}</svg>`}<div class="line">${LINE[t](f, sec)}</div></div>`;
}
