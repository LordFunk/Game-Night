// The introduction of a game on the TV: the little film (scenes.js) and below it the sentence George is saying right now.
import { html, now, useEffect, useRef, useState } from './lib.js';
import { says, AnyLang } from './about.js';
import { kit, T3 } from './scenes-kit.js';
import { SCENES, hasScene } from './scenes.js';
import { JOKES } from './scenes-jokes.js';
export { hasScene };

const TYPED = ['write', 'knew', 'emoji', 'outline', 'quip', 'cards'];   // here answers in every language count
const TIMES = await fetch('/george-times.json').then(r => r.json()).catch(() => ({})), split = s => s.match(/[^.!?…]+[.!?…]+["”“]?/g)?.map(x => x.trim()) || [s], FRIENDS = [{ name: 'A', color: '#e5484d', emoji: '🦊' }, { name: 'B', color: '#0ea5e9', emoji: '🐼' }, { name: 'C', color: '#30a46c', emoji: '🐸' }, { name: 'D', color: '#f5b324', emoji: '🦄' }];
// what is said when: [{ at, text }]; the sentence about speed follows the text of the game
function lines(id, pace) {
  const one = (k, t0) => { const at = TIMES[k] || [0, 20000], L = split(says(k)), n = at.length - 1; return { L: L.map((text, i) => ({ text, at: t0 + (L.length === n ? at[i] : at[at.length - 1] * i / L.length) })), end: t0 + at[at.length - 1] }; };
  const a = one(id, 0), b = pace ? one('_' + pace, a.end + 400) : { L: [], end: a.end }; return { L: [...a.L, ...b.L], end: b.end };
}
// What a game can bring, the same for everybody: on the TV, the phones and the host page
export const Worth = ({ c }) => (c?.worth && (c.mult || 1) !== 1 || c?.worth >= 700 ? html`<small class="worth">🏆 ${T3(`up to ${c.worth} points`, `bis zu ${c.worth} Punkte`, `upp till ${c.worth} poäng`)}${c.mult > 1 && c.rounds > 1 ? T3(` · every round ×${c.mult}`, ` · jede Runde ×${String(c.mult).replace('.', ',')}`, ` · varje runda ×${String(c.mult).replace('.', ',')}`) : ''}</small>` : '');
// for the pictures: always the times of the English recording
// before the first game: how the evening works. The server says when every sentence begins (lib/show.js, startGuide)
export function GuideTV({ s }) {
  const S = s.show, cv = useRef(null), ref = useRef(null), [i, setI] = useState(''); ref.current = { L: S.lines, players: s.players };
  useEffect(() => {
    let raf, last = '', bad = 0; const frame = () => {
      raf = requestAnimationFrame(frame); const C = cv.current, { L, players } = ref.current; if (!C || !L.length) return; const T = now(), l = L.findLast(x => T >= x.at - 700) || L[0], id = l.id.replace('x-', ''), at = TIMES[l.id] || [0, l.ms], t = T - l.at, n = Math.max(0, at.slice(0, -1).findLastIndex(q => q <= t)), key = l.id + '|' + n; if (key !== last) { last = key; setI(key); }
      paint(C, id, at, Math.max(0, t), players, e => { if (!bad++) console.error('scene ' + id, e); });
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, []);
  const [id, n] = i.split('|'), k = S.lines.findIndex(l => l.id === id);
  return html`<div class="scene" data-scene="guide"><canvas ref=${cv} aria-hidden="true"></canvas><div class="sc-top"><span class="sc-ico">🧭</span><b>${T3('How it works', 'So geht’s', 'Så funkar det')}</b><small>${k + 1}/${S.lines.length}</small></div><div class="sc-say">${k >= 0 ? html`<p key=${i}>${split(S.lines[k].text)[n] || ''}</p>` : ''}</div></div>`;
}
const stage = (C, players) => { const W = C.clientWidth, H = C.clientHeight; if (!W || !H) return null; const R = Math.min(1.5, devicePixelRatio || 1); if (C.width !== Math.round(W * R) || C.height !== Math.round(H * R)) { C.width = Math.round(W * R); C.height = Math.round(H * R); } const x = C.getContext('2d'), k = Math.max(W / 1600, H / 900) * R; x.setTransform(k, 0, 0, k, (W * R - 1600 * k) / 2, (H * R - 900 * k) / 2); return { x, list: [...players, ...FRIENDS].slice(0, Math.max(players.length, 4)) }; };
function paint(C, id, at, t, players, oops, mult = 1) {
  const q = stage(C, players); if (!q) return; const { x, list } = q, d = kit(x, at, t, list); d.mult = mult; d.friend = i => list[i % list.length]; d.at2 = at[2]; d.at3 = at[3]; d.pix = C.pix ||= document.createElement('canvas');
  try { x.save(); SCENES[id](d); if (d.paper) JOKES[id === 'spotify' ? 'music' : id]?.(d); x.restore(); } catch (e) { oops(e); }
}
export function SceneTV({ s }) {
  const c = s.evening.current, id = c.id.replace(/^game-/, ''), cv = useRef(null), t0 = useRef(performance.now() + 900), ref = useRef(null), [i, setI] = useState(0), P = lines(c.id, c.pace); ref.current = { P, players: s.players, mult: c.mult };
  useEffect(() => {
    const at = TIMES[c.id] || Array.from({ length: 11 }, (_, k) => k * 2500), voice = e => { if (e.detail === c.id) t0.current = performance.now(); }; addEventListener('gn-voice', voice); let raf, last = -1, bad = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame); const C = cv.current; if (!C) return; const { P, players, mult } = ref.current, t = performance.now() - t0.current, n = P.L.findLastIndex(l => l.at <= t); if (n !== last) { last = n; setI(n); }
      paint(C, id, at, Math.max(0, t), players, e => { if (!bad++) console.error('scene ' + id, e); }, mult);
    };
    raf = requestAnimationFrame(frame); return () => { cancelAnimationFrame(raf); removeEventListener('gn-voice', voice); };
  }, [c.id]);
  return html`<div class="scene" data-scene=${id}><canvas ref=${cv} aria-hidden="true"></canvas><div class="sc-top"><span class="sc-ico">${c.icon}</span><b>${c.name}</b><small>${s.evening.gi + 1}/${s.evening.total} · ${c.rounds} <span>${c.rounds === 1 ? 'round' : 'rounds'}</span></small><${Worth} c=${c} />${TYPED.includes(id) ? html`<small class="sc-lang">🌍 English · Deutsch · Svenska</small>` : id === 'countries' ? html`<${AnyLang} g=${c} />` : ''}</div>
    <div class="sc-say">${i >= 0 && P.L[i] ? html`<p key=${i}>${P.L[i].text}</p>` : ''}</div></div>`;
}
