// No TV? The picture that belongs on the TV is shown on the host page of the laptop, next to the controls. It is the real TV page in a frame,
// so every game works, in every look. As soon as a TV connects, it goes away by itself.
import { html, useState, useEffect, useRef, conn, tt } from './lib.js';

const KEY = 'gn.stage', saved = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } }, WIDE = 1000;
export function useStage(s) {
  const [on, setOn] = useState(saved), [big, setBig] = useState(false), [wide, setWide] = useState(innerWidth >= WIDE);
  useEffect(() => { const f = () => setWide(innerWidth >= WIDE); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const free = !!s && s.role === 'host' && s.tvs === 0, show = free && on && wide;
  // the server leaves out the answers for this page; also after the connection was lost for a moment
  useEffect(() => { if (!s) return; conn.hello.stage = show; if (conn.ws?.readyState === 1) conn.ws.send(JSON.stringify({ type: 'stage', on: show })); }, [show, !!s]);
  const r = s?.round, needs = !!s && ((r?.party && !r.party.mode && s.phase === 'ready') || (r?.kind === 'manual' && ['playing', 'closed'].includes(s.phase)) || s.pendingReviews > 0 || ['offer', 'intro'].includes(s.finale?.stage) || !!s.closeCall);   // something to type or to choose
  return { show, free, wide, big: show && big && !needs, setBig, set: v => { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* only for now */ } setOn(v); setBig(false); } };
}
export function Stage({ st }) {
  const box = useRef(null), frame = useRef(null), [m, setM] = useState(null);
  useEffect(() => { const f = () => { const b = box.current?.getBoundingClientRect(); if (!b?.width) return; const w = Math.floor(Math.min(b.width, b.height * 16 / 9)), W = Math.max(1280, w); setM({ w, h: Math.round(w * 9 / 16), W, H: Math.round(W * 9 / 16), k: w / W }); }; f(); const o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect(); }, []);
  // one click anywhere on the host page is enough for the sound in the frame
  useEffect(() => { const f = () => { try { frame.current?.contentWindow?.dispatchEvent(new Event('pointerdown')); } catch { /* not loaded yet */ } }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, []);
  return html`<div class="stage"><div class="stage-bar"><button type="button" class="xs sec" onClick=${() => st.setBig(!st.big)}>${st.big ? '◧' : '⛶'} <span>${tt(st.big ? 'Show the controls' : 'Only the game')}</span></button>${!st.big && html`<button type="button" class="xs ghost" onClick=${() => st.set(false)}>✕ <span>${tt('Hide the picture')}</span></button>`}</div>
    <div class="stage-box" ref=${box}><div style=${m ? `width:${m.w}px;height:${m.h}px` : 'width:0;height:0'}><iframe ref=${frame} title="TV" src="/?view=display&stage" allow="autoplay; fullscreen" style=${m ? `width:${m.W}px;height:${m.H}px;transform:scale(${m.k})` : ''}></iframe></div></div></div>`;
}
// In the Live tab when the picture is not shown.
export function StageHint({ st }) {
  if (!st.free || st.show || (!st.wide && !matchMedia('(pointer:fine)').matches)) return null;
  return html`<div class="card row gap"><div class="grow"><b>💻 ${tt('No TV?')}</b><div class="small muted">${tt(st.wide ? 'Play all games with this laptop only.' : 'Make this window wider, then the game is shown here.')}</div></div>${st.wide && html`<button type="button" class="sm" onClick=${() => st.set(true)}>${tt('Show the game here')}</button>`}</div>`;
}
