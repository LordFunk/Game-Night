// The look "Expedition": behind every game lies the place on the trail where the group is right now. The same landscape as on the walk between the games (journey.js).
import { html, useEffect, useRef, useState, conn, now } from './lib.js';
import { w3 } from './w3.js';
import { LOOK, land } from './journey.js';

// The paper world, or the old painted landscape if it cannot start
export function Camp() {
  const [B, set] = useState(null); useEffect(() => { import('./paper-world.js').then(m => { w3.on = true; w3.Figure = m.Figure; set({ C: m.Backdrop }); }).catch(e => { console.error(e); set({ flat: true }); }); }, []);
  return !B ? null : B.flat ? html`<${Flat} />` : html`<${B.C} fail=${() => { w3.on = false; w3.Figure = null; set({ flat: true }); }} />`;
}
function Flat() {
  const cv = useRef(null);
  useEffect(() => {
    let raf, last = 0, cam = null; const frame = t => {
      raf = requestAnimationFrame(frame); if (t - last < 40) return; last = t; const C = cv.current, W = C?.clientWidth, H = C?.clientHeight; if (!W || !H) return; if (C.width !== W || C.height !== H) { C.width = W; C.height = H; }
      const ev = conn.state?.evening, camps = Math.max(1, ev?.total || 4), done = conn.state?.phase === 'finale' || conn.state?.phase === 'ended' ? camps : ev?.gi || 0, D = W * 0.8, to = done * D - W * 0.45; cam = cam === null ? to : cam + (to - cam) * 0.04;
      land(C.getContext('2d'), LOOK.expedition, W, H, cam + Math.sin(now() / 9000) * W * 0.012, D, camps, done, now(), done === camps);
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, []);
  return html`<div class="deco" aria-hidden="true"><canvas ref=${cv} style="position:absolute;inset:0;width:100%;height:100%"></canvas><i class="veil"></i></div>`;
}
