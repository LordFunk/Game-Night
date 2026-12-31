// Drawing pad for the "Draw it!" game (phones). Strokes are kept in memory per round so a re-render never loses them.
import { html, useState, useEffect, useRef, rpc, clock, useTick, tt } from './lib.js';

const COLORS = ['#111111', '#e5484d', '#f5b324', '#30a46c', '#3e63dd', '#8e4ec6', '#8b5a2b', '#ffffff'];
const SIZES = [4, 9, 18];
const KEEP = { id: null, strokes: [], sent: 0 };
const RULE_TEXT = { mono: 'Rule: only black!', twocolors: 'Rule: only black and red!', oneline: 'Rule: ONE line — you cannot lift your finger!', thick: 'Rule: only the fat marker!' };
export const ruleText = r => (RULE_TEXT[r] ? tt(RULE_TEXT[r]) : '');

function paint(ctx, strokes, size) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const st of strokes) {
    ctx.strokeStyle = st.color; ctx.fillStyle = st.color; ctx.lineWidth = st.w * size / 320;
    if (st.pts.length === 1) { ctx.beginPath(); ctx.arc(st.pts[0][0] * size, st.pts[0][1] * size, ctx.lineWidth / 2, 0, 7); ctx.fill(); continue; }
    ctx.beginPath(); st.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * size, y * size) : ctx.moveTo(x * size, y * size))); ctx.stroke();
  }
}

const mark = () => KEEP.strokes.length + ':' + KEEP.strokes.reduce((n, s) => n + s.pts.length, 0) + ':' + KEEP.title;
export function DrawingPad({ round: r, canAnswer, sentCount, lock, setErr }) {
  const cv = useRef(null), drawing = useRef(null);
  if (KEEP.id !== r.id) { KEEP.id = r.id; KEEP.strokes = []; KEEP.sent = 0; KEEP.title = ''; }
  const rule = r.drawRule || '';
  const palette = rule === 'mono' ? [COLORS[0]] : rule === 'twocolors' ? [COLORS[0], COLORS[1]] : COLORS;
  const [color, setColor] = useState(palette[0]), [size, setSize] = useState(rule === 'thick' ? 2 : 1), [, bump] = useState(0), [busy, setBusy] = useState(false);
  const redraw = () => { const c = cv.current; if (c) paint(c.getContext('2d'), KEEP.strokes, c.width); };
  useEffect(redraw, [r.id]);
  const pos = e => { const b = cv.current.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))]; };
  const oneLineUsed = rule === 'oneline' && KEEP.strokes.length > 0;
  const down = e => {
    if (lock || !canAnswer || oneLineUsed) return; e.preventDefault(); cv.current.setPointerCapture?.(e.pointerId);
    const st = { color: rule === 'oneline' ? '#111111' : color, w: SIZES[rule === 'thick' ? 2 : size], pts: [pos(e)] }; KEEP.strokes.push(st); drawing.current = st; redraw(); bump(x => x + 1);
  };
  const move = e => { const st = drawing.current; if (!st) return; e.preventDefault(); st.pts.push(pos(e)); redraw(); };
  const up = () => { drawing.current = null; bump(x => x + 1); };
  const dataUrl = () => { const o = document.createElement('canvas'); o.width = o.height = 480; paint(o.getContext('2d'), KEEP.strokes, 480); return o.toDataURL('image/jpeg', 0.72); };
  const send = async (quiet) => {
    if (!KEEP.strokes.length || busy) return; if (!quiet) setBusy(true);
    try { setErr(''); KEEP.sent = mark(); await rpc('answer', { image: dataUrl(), text: KEEP.title }); } catch (e2) { KEEP.sent = 0; setErr(e2.message); } finally { setBusy(false); bump(x => x + 1); }
  };
  // send automatically two seconds before time is up, so a drawing that was never "sent" still counts
  useTick(250);
  const c = clock(r), dirty = KEEP.sent !== mark();
  useEffect(() => { if (canAnswer && !lock && c.remaining != null && c.remaining < 2200 && KEEP.strokes.length && dirty) send(true); });
  const undo = () => { drawing.current = null; KEEP.strokes.pop(); redraw(); bump(x => x + 1); };
  const clear = () => { KEEP.strokes = []; redraw(); bump(x => x + 1); };
  if (!canAnswer) return html`<div class="card center">${sentCount > 0 ? html`<div class="result good">Drawing received ✓</div>` : html`<div class="result neutral">You're out for this round</div>`}</div>`;
  return html`<div class="card dp" style="padding:10px">
    ${rule && html`<div class="result neutral" style="margin-bottom:8px"><b>${ruleText(rule)}</b></div>`}
    <canvas ref=${cv} width="560" height="560" class="drawpad" style="width:100%;max-width:min(420px,40dvh);aspect-ratio:1/1;background:#fff;border-radius:12px;touch-action:none;display:block;margin:0 auto;opacity:${lock ? 0.6 : 1}" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}></canvas>
    ${rule !== 'oneline' && html`<div class="row dp-col">${palette.map(col => html`<button type="button" key=${col} onClick=${() => setColor(col)} aria-label=${col === '#ffffff' ? 'eraser' : 'colour'} style=${`background:${col};border:${color === col ? '4px solid var(--accent)' : '2px solid #888'}`}>${col === '#ffffff' ? '🧽' : ''}</button>`)}</div>`}
    <div class="row gap" style="justify-content:center;margin-top:8px">
      ${rule !== 'thick' && rule !== 'oneline' && SIZES.map((w, i) => html`<button type="button" key=${w} class=${'sm ' + (size === i ? '' : 'ghost')} onClick=${() => setSize(i)}><span style=${`display:inline-block;border-radius:50%;background:currentColor;width:${6 + i * 6}px;height:${6 + i * 6}px`}></span></button>`)}
      <button type="button" class="sm ghost" onClick=${undo} disabled=${!KEEP.strokes.length}>↶ Undo</button>
      <button type="button" class="sm ghost" onClick=${clear} disabled=${!KEEP.strokes.length}>🗑</button>
    </div>
    <input class="mt" style="width:100%" maxlength="40" value=${KEEP.title} placeholder=${tt('Give it a title (if you like)')} onInput=${e => { KEEP.title = e.target.value; bump(x => x + 1); }} />
    <button type="button" class="block good dp-send" disabled=${lock || busy || !KEEP.strokes.length || !dirty} onClick=${() => send(false)}>${busy ? 'Sending…' : sentCount > 0 ? (dirty ? 'Send the changed drawing' : 'Drawing sent ✓') : 'Send drawing'}</button>
    ${sentCount > 0 && html`<p class="small muted center mt">Sent ✓ — you can still change it until time is up. It is also sent automatically at the end.</p>`}
  </div>`;
}
