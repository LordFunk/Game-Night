// The end of the evening: somebody climbs the mountain in the dark (the drumroll), then the light goes on and the winner stands at the flag. The others watch from below, and George says his last words.
import { html, useEffect, useRef, now } from './lib.js';
import { kit } from './scenes-kit.js';
import { Say } from './journey.js';
import { w3 } from './w3.js';

const PATH = [[250, 760], [470, 640], [640, 560], [780, 480], [900, 380], [1010, 290], [1100, 205]];   // the way up, in a picture of 1600 x 900
const way = p => { const q = Math.max(0, Math.min(0.9999, p)) * (PATH.length - 1), i = Math.floor(q), f = q - i, [a, b] = PATH[i], [c, d] = PATH[i + 1]; return [a + (c - a) * f, b + (d - b) * f]; };
export function SummitTV({ s }) {
  const cv = useRef(null), ref = useRef(null), t0 = useRef({ drum: 0, top: 0 }), f = s.final, up = !f.drumroll; ref.current = { s, up };
  useEffect(() => {
    let raf; const frame = () => {
      raf = requestAnimationFrame(frame); const C = cv.current, { s, up } = ref.current; if (!C) return; const W = C.clientWidth, H = C.clientHeight; if (!W || !H) return; const R = Math.min(1.5, devicePixelRatio || 1); if (C.width !== Math.round(W * R) || C.height !== Math.round(H * R)) { C.width = Math.round(W * R); C.height = Math.round(H * R); }
      const T = now(), z = t0.current; if (!up && !z.drum) z.drum = T; if (up && !z.top) z.top = T; const t = up ? T - z.top : T - z.drum, x = C.getContext('2d'), k = Math.max(W / 1600, H / 900) * R, team = s.final.mode === 'team', win = up ? s.final.revealed.filter(r => r.rank === 1) : [], ids = new Set(win.map(w => w.id));
      const heroes = win.flatMap(w => (team ? s.players.filter(p => p.teamId === w.id) : [w])).slice(0, 5), rest = s.players.filter(p => !ids.has(p.id) && !(team && ids.has(p.teamId))), list = [...heroes, ...rest]; x.setTransform(k, 0, 0, k, (W * R - 1600 * k) / 2, (H * R - 900 * k) / 2);
      const d = kit(x, [0, 1e9], t, list.length ? list : [{ name: '?', color: '#445' }]), c = d.c, on = up ? d.ease(t / 900) : 0; d.sky(1, { floor: 800 });
      // the mountain
      x.save(); x.translate(0, 80);
      const M = (P, col) => { x.fillStyle = col; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
      d.glow(1110, 200, 520, c[8], 0.12 + 0.5 * on); M([[120, 830], [430, 640], [560, 600], [700, 500], [800, 470], [930, 340], [1110, 190], [1250, 370], [1330, 430], [1440, 640], [1620, 800], [1620, 900], [120, 900]], d.mixc(c[3], c[4], 0.35)); M([[1110, 190], [1250, 370], [1330, 430], [1440, 640], [1620, 800], [1620, 900], [1180, 900], [1150, 420]], d.rgba('#000000', 0.18)); M([[1110, 190], [1015, 272], [1050, 268], [1085, 300], [1118, 270], [1160, 305], [1190, 292]], '#f4f7ff');
      d.line(PATH.map(([a, b]) => [a + 10, b + 12]), d.rgba(c[7], 0.55), 7, [4, 22]);
      x.fillStyle = c[7]; x.fillRect(1156, 40, 9, 170); const wv = Math.sin(d.T * 5) * 8; x.fillStyle = c[8]; x.beginPath(); x.moveTo(1165, 44); x.quadraticCurveTo(1215, 40 + wv, 1262, 66 + wv); x.quadraticCurveTo(1215, 86 - wv, 1165, 104); x.fill();
      if (!up) { const p = Math.min(0.93, t / 5400), [a, b] = way(p); d.glow(a, b - 60, 120, c[8], 0.4); d.save(() => d.guy(0, 0, 0, 110, { walk: true, face: '❓', col: '#0a1330' }), { x: a, y: b }); }
      heroes.forEach((p, i) => { const X = 1090 + (i - (heroes.length - 1) / 2) * 96; d.guy(i, X, 212, heroes.length > 1 ? 92 : 132, { hop: t < 9000 ? Math.abs(Math.sin(d.T * 5 + i)) * 0.3 : 0 }); });
      x.restore();
      const n = rest.length, gap = Math.min(130, 760 / Math.max(1, n)); rest.forEach((p, i) => d.guy(heroes.length + i, 1170 + i * gap - (n - 1) * gap / 2, 748, Math.min(104, gap * 0.8), { low: true, hop: up && t < 12000 ? Math.abs(Math.sin(d.T * 4 + i * 1.3)) * 0.16 : 0, look: up ? 0 : Math.sin(d.T * 2 + i) * 0.1 }));
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, []);
  return html`${w3.on ? '' : html`<div class="summit"><canvas ref=${cv} aria-hidden="true"></canvas></div>`}<div class="last-say"><${Say} line=${f.line} s=${s} late=${3500} /></div>`;
}
