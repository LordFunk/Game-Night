// Every game in which you type: the question and the time on top, the writing field always directly above the keyboard. Nobody has to scroll.
import { html, clock, conn, useEffect, useRef, useState, useTick, holding, TimerBar, tt, usePress, earlyBird } from './lib.js';

// The part of the screen that is really visible: iPhones and Android phones lay the keyboard over the page.
function useVisible() {
  const box = useRef(null);
  useEffect(() => {
    const vv = window.visualViewport, root = document.documentElement; root.classList.add('typing'); scrollTo(0, 0);
    const fit = () => { const e = box.current; if (!e) return; const h = Math.round(vv ? vv.height : innerHeight); e.style.top = Math.max(0, Math.round(vv ? vv.offsetTop : 0)) + 'px'; e.style.height = h + 'px'; const off = Math.round(e.getBoundingClientRect().top - (vv ? vv.offsetTop : 0)); if (Math.abs(off) > 1) e.style.top = parseFloat(e.style.top) - off + 'px'; e.classList.toggle('low', h < 330); e.classList.toggle('tall', h > 540); };
    const opens = () => { let n = 0; const go = () => { if (root.scrollTop || document.body.scrollTop) scrollTo(0, 0); fit(); if (++n < 30) setTimeout(go, 60); }; go(); };   // the keyboard slides in: Android tells its size late, above all the first time
    opens(); const t = setInterval(fit, 400); addEventListener('focusin', opens); for (const o of [vv, window]) for (const k of ['resize', 'scroll']) o?.addEventListener(k, fit);
    return () => { root.classList.remove('typing'); clearInterval(t); removeEventListener('focusin', opens); for (const o of [vv, window]) for (const k of ['resize', 'scroll']) o?.removeEventListener(k, fit); };
  }, []);
  return box;
}
// top = the question, sent = what the laptop has, same = nothing new to send, body = shown in the middle before anything was sent
export function TypePad({ r, s, top, body, field, el, value, onInput: input, onSend, sent, same, disabled, placeholder, maxlength, inputmode, err, note, list, send = 'Send', change = 'Change', who }) {
  useTick(80); const wait = holding(r), early = clock(r).sinceStart < 0 && !earlyBird(r), box = useVisible(), paused = s.phase === 'paused', [busy, setBusy] = useState(false), off = !!disabled || !!same || busy;
  const go = async () => { if (off) return; setBusy(true); try { await onSend(); } finally { setBusy(false); } }, press = usePress(go);
  const onInput = e => { if (early) e.target.value = value; else input(e); };   // nobody writes before the answers count; the keyboard may be open already
  const mid = err ? html`<div class="err" key=${err}>${err}</div>` : conn.status === 'offline' ? html`<div class="warn-t">Reconnecting… your answers are safe.</div>` : paused ? html`<div class="warn-t">⏸ <span>Short break. The clock has stopped.</span></div>`
    : sent && !same ? html`<div class="warn-t"><b>Your change is not sent yet!</b></div>` : sent ? html`<div class="ok-t"><b>✓ <span>Your answer is in</span>${list ? '' : html`: <q>${sent}</q>`}</b><small>You can still change it. The last one counts.</small></div>` : wait ? null : r.hearing ? html`<div>🎧 <span>${tt('Listen! You can already write and send.')}</span></div>` : body || null;
  return html`<div class=${'type' + (list ? ' many' : '')} ref=${box}><div class="card type-top">${wait ? null : top}<${TimerBar} round=${r} /></div>${s.practice && html`<div class="type-note">🧪 <span>Test round: no points yet!</span></div>`}${list ? html`<div class=${'type-note' + (mid ? '' : ' hint')}>${mid || (wait ? null : html`<div>${note}</div>`)}</div>` : html`<div class="type-mid">${mid}</div>`}${who && !list && sent && same && html`<div class="type-who">${who}</div>`}
    <form onSubmit=${e => { e.preventDefault(); go(); }}>${list
      ? html`<textarea ref=${el} readonly=${paused} value=${value} onInput=${onInput} autocapitalize="words" autocomplete="off" spellcheck="false" placeholder=${tt(placeholder)}></textarea>`
      : html`<input ref=${el} value=${value} onInput=${onInput} maxlength=${maxlength} placeholder=${tt(placeholder)} inputmode=${inputmode || 'text'} readonly=${paused} autocomplete="off" enterkeyhint="send" />`}
      <button type="button" class="good" aria-disabled=${off} ...${press}>${tt(busy ? 'Sending…' : sent ? same ? 'Sent ✓' : change : send)}</button></form></div>`;
}
