// Higher or lower: the two cards (TV and phones) and the buttons.
import { html, useState, useEffect, useRef, useTick, now, countryName, getLang, Avatar, tt, rpc, vibrate, sounds } from './lib.js';

const fmt = (v, d) => { const D = Math.abs(v) >= 100 ? 0 : v % 1 === 0 && d < 1 ? 0 : d; return new Intl.NumberFormat(getLang() === 'en' ? 'en-GB' : getLang(), { maximumFractionDigits: D === 0 && v % 1 !== 0 ? 1 : D, minimumFractionDigits: 0 }).format(v); };
export const hiloName = x => (x?.cc ? countryName(x.cc) : x?.name || '');
const Face = ({ x }) => (x.cc ? html`<img class="flag" src=${`/flags/${x.cc.toLowerCase()}.svg`} alt="" />` : html`<div class="hl-emo">${x.e}</div>`);
// the secret number counts up when it is revealed
function Num({ v, d, u, run }) {
  const t0 = useRef(run ? performance.now() : 0); useTick(run ? 40 : 1000); const p = run ? Math.min(1, (performance.now() - t0.current) / 1100) : 1, e = 1 - (1 - p) ** 3;
  return html`<div class="hl-num">${p < 1 ? fmt(v >= 20 ? Math.round(v * e) : v * e, d) : fmt(v, d)}${u ? html` <small>${u}</small>` : ''}</div>`;
}
export function HiloCards({ h }) {
  const up = h.open && h.b.v > h.a.v;
  return html`<div class="hl" key=${h.i}><div class="hl-card a"><${Face} x=${h.a} /><div class="hl-name">${hiloName(h.a)}</div><${Num} v=${h.a.v} d=${h.d} u=${h.u} /></div>
    <div class=${'hl-vs' + (h.open ? (up ? ' up' : ' down') : '')}>${h.open ? (up ? '▲' : '▼') : 'VS'}</div>
    <div class="hl-card b"><${Face} x=${h.b} /><div class="hl-name">${hiloName(h.b)}</div>${h.open ? html`<${Num} v=${h.b.v} d=${h.d} u=${h.u} run=${true} />` : html`<div class="hl-num q">?</div>`}</div></div>`;
}
export function HiloBar({ h, startAt }) {
  useTick(60); const left = Math.max(0, h.until - now()), all = h.i === 0 ? 11000 : 8000; if (startAt && now() < startAt) return html`<div class="countdown">${Math.ceil((startAt - now()) / 1000)}</div>`;
  return html`<div class="timer"><div class="bar"><i style=${`width:${h.stage === 'ask' ? Math.min(100, left / all * 100) : 0}%`}></i></div><span>${h.stage === 'ask' ? Math.ceil(left / 1000) + 's' : ''}</span></div>`;
}
export function HiloTV({ s }) {
  const r = s.round, h = r.hilo, seen = useRef('');
  useEffect(() => { const k = h.i + h.stage; if (seen.current === k) return; const first = !seen.current; seen.current = k; if (h.stage === 'show') { if (h.alive.length) sounds.reveal(); else sounds.nobody(); } else if (!first) sounds.ding(); }, [h.i, h.stage]);
  const n = s.players.length, size = n > 14 ? 40 : n > 8 ? 52 : 64;
  return html`<div class="tv-main hl-tv"><div class="tv-prompt">${h.icon} ${h.q}</div><${HiloCards} h=${h} />
    ${s.phase === 'paused' ? html`<div class="tv-title" style="color:var(--warn)">⏸ Paused</div>` : html`<div style="width:min(900px,80vw)"><${HiloBar} h=${h} startAt=${r.startAt} /></div>`}
    <div class="hl-row"><span class="tv-sub">${tt('Question')} ${h.i + 1}/${h.n}</span><span class="tv-sub"><b style="color:#fff">${h.alive.length}</b> ${tt('still in')}</span></div>
    <div class="tv-players hl-alive">${s.players.map(p => { const inn = h.alive.includes(p.id), outNow = h.outAt[p.id] === h.i + 1 && h.open; return html`<div class=${'tv-pl' + (inn ? '' : ' out') + (outNow ? ' fall' : '') + (inn && h.stage === 'ask' && r.answeredIds.includes(p.id) ? ' set' : '')} key=${p.id}><${Avatar} p=${p} size=${size} />${p.name}</div>`; })}</div>
    ${h.y && html`<div class="hl-src">World Bank, ${h.y}</div>`}</div>`;
}
export function HiloPad({ s }) {
  const r = s.round, h = r.hilo, me = s.me.id, inn = h.alive.includes(me), out = h.outAt[me], [err, setErr] = useState(''), [mine, setMine] = useState(h.mine); useTick(120);
  useEffect(() => { setMine(h.mine); setErr(''); }, [h.i, h.mine]);
  useEffect(() => { if (h.stage === 'show') vibrate(out === h.i + 1 ? 250 : inn ? 40 : 0); }, [h.i, h.stage]);
  const pick = async up => { setMine(up); vibrate(20); try { setErr(''); await rpc('answer', { up }); } catch (e) { setErr(e.message); setMine(h.mine); } };
  const wait = now() < r.startAt, lock = s.phase === 'paused' || h.stage !== 'ask' || wait, right = h.right?.[me] || 0;
  return html`<div class="card hl-ph"><div class="row"><span class="pill acc">${h.i + 1}/${h.n}</span><span class="grow"></span><span class="small muted">${h.alive.length} ${tt('still in')}</span></div><h2 class="mt" style="font-size:1.15rem">${h.icon} ${h.q}</h2>
    <${HiloCards} h=${h} /><${HiloBar} h=${h} startAt=${r.startAt} /></div>
    ${inn || (out === h.i + 1 && h.open) ? (h.open ? html`<div class=${'result pop ' + (inn ? 'good' : 'bad')}>${inn ? 'Correct! You are still in.' : 'Out! 😵'}</div>`
      : html`<div class="hl-btns"><button class=${'up' + (mine === 1 || mine === true ? ' picked' : '')} disabled=${lock} onClick=${() => pick(true)}><span>▲</span>${tt('Higher')}</button><button class=${'down' + (mine === 0 || mine === false ? ' picked' : '')} disabled=${lock} onClick=${() => pick(false)}><span>▼</span>${tt('Lower')}</button></div>`)
      : html`<div class="card center"><div class="mid">😵 ${out ? html`<span>You are out. Question</span> ${out}` : tt('You are not in this round')}</div><p class="muted">${tt('Watch who lasts the longest!')}</p></div>`}
    ${err && html`<div class="err center">${err}</div>`}${right > 0 && !h.open && html`<p class="small muted center mt">${right} ✓</p>`}`;
}
