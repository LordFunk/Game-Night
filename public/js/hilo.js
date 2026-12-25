// Higher or lower: the two cards (TV and phones) and the buttons.
import { html, conn, useState, useEffect, useRef, useTick, now, countryName, getLang, Avatar, tt, rpc, vibrate, sounds } from './lib.js';

const fmt = (v, d) => { const D = Math.abs(v) >= 100 ? 0 : v % 1 === 0 && d < 1 ? 0 : d; return new Intl.NumberFormat(getLang() === 'en' ? 'en-GB' : getLang(), { maximumFractionDigits: D === 0 && v % 1 !== 0 ? 1 : D, minimumFractionDigits: 0 }).format(v); };
export const hiloName = x => (x?.cc ? countryName(x.cc) : x?.name || '');
const Face = ({ x }) => (x.cc ? html`<img class="flag" src=${`/flags/${x.cc.toLowerCase()}.svg`} alt="" />` : html`<div class="hl-emo">${x.e}</div>`);
// the secret number counts up when it is revealed
function Num({ v, d, u, run }) {
  const t0 = useRef(run ? performance.now() : 0); useTick(run ? 40 : 1000); const p = run ? Math.min(1, (performance.now() - t0.current) / 1100) : 1, e = 1 - (1 - p) ** 3;
  return html`<div class="hl-num">${p < 1 ? fmt(v >= 20 ? Math.round(v * e) : v * e, d) : fmt(v, d)}${u ? html` <small>${u}</small>` : ''}</div>`;
}
// Step 1: the first country with its number. Step 2: the second one and the question. Step 3: the answer.
const SHOW = 2800, total = h => h.total || (h.i === 0 ? 14500 : 11000), at = () => conn.state?.round?.pausedAt || now(), asking = h => h.stage !== 'ask' || h.until - at() < total(h) - SHOW;   // at(): the time, or the moment of the pause
export function HiloCards({ h, b = true }) {
  const up = h.open && h.b.v > h.a.v;
  return html`<div class="hl" key=${h.i}><div class="hl-card a"><${Face} x=${h.a} /><div class="hl-name">${hiloName(h.a)}</div><${Num} v=${h.a.v} d=${h.d} u=${h.u} /></div>
    ${h.open && html`<div class=${'hl-vs' + (up ? ' up' : ' down')}>${up ? '▲' : '▼'}</div>`}
    ${b ? html`<div class="hl-card b"><${Face} x=${h.b} /><div class="hl-name">${hiloName(h.b)}</div>${h.open ? html`<${Num} v=${h.b.v} d=${h.d} u=${h.u} run=${true} />` : html`<div class="hl-num q">?</div>`}</div>` : html`<div class="hl-card soon"></div>`}</div>`;
}
// Total of the country, or per person / share? Always written under the question.
export const HiloNote = ({ h }) => (h.note?.text ? html`<div class=${'hl-note ' + h.note.sort}>${h.note.sort === 'T' ? '🌍' : '⚖️'} ${h.note.text}</div>` : null);
export function HiloAsk({ h, b }) {
  if (!b) return html`<div class="hl-ask">${tt('Remember this number!')}</div>`;
  if (h.open) { const up = h.b.v > h.a.v; return html`<div class=${'hl-ask ' + (up ? 'up' : 'down')}><b>${hiloName(h.b)}</b>: ${up ? '▲ ' + tt('higher') : '▼ ' + tt('lower')}</div>`; }
  return html`<div class="hl-ask"><b>${hiloName(h.b)}</b>: <span>${tt('higher or lower than')}</span> <span class="nb">${hiloName(h.a)}?</span></div>`;
}
export function HiloBar({ h, startAt }) {
  useTick(60); const left = Math.max(0, h.until - at()), all = total(h) - SHOW; if (startAt && at() < startAt) return html`<div class="countdown">${Math.ceil((startAt - at()) / 1000)}</div>`;
  return html`<div class="timer"><div class="bar"><i style=${`width:${h.stage === 'ask' ? Math.min(100, left / all * 100) : 0}%`}></i></div><span>${h.stage === 'ask' && left < all ? Math.ceil(left / 1000) + 's' : ''}</span></div>`;
}
export function HiloTV({ s }) {
  useTick(150); const r = s.round, h = r.hilo, seen = useRef(''), b = asking(h) && now() >= r.startAt;
  useEffect(() => { const k = h.i + h.stage + b; if (seen.current === k) return; const first = !seen.current; seen.current = k; if (h.stage === 'show') { if (h.alive.length) sounds.reveal(); else sounds.nobody(); } else if (!first && b) sounds.ding(); }, [h.i, h.stage, b]);
  const n = s.players.length, size = n > 14 ? 40 : n > 8 ? 52 : 64;
  return html`<div class="tv-main hl-tv"><div class="tv-prompt">${h.icon} ${h.q}</div><${HiloNote} h=${h} /><${HiloCards} h=${h} b=${b} /><${HiloAsk} h=${h} b=${b} />
    <div style="width:min(900px,80vw)"><${HiloBar} h=${h} startAt=${r.startAt} /></div>
    <div class="hl-row"><span class="tv-sub">${tt('Question')} ${h.i + 1}/${h.n}</span><span class="tv-sub"><b style="color:#fff">${h.alive.length}</b> ${tt('still in')}</span></div>
    <div class="tv-players hl-alive">${s.players.map(p => { const inn = h.alive.includes(p.id), outNow = h.outAt[p.id] === h.i + 1 && h.open; return html`<div class=${'tv-pl' + (inn ? '' : ' out') + (outNow ? ' fall' : '') + (inn && h.stage === 'ask' && r.answeredIds.includes(p.id) ? ' set' : '')} key=${p.id}><${Avatar} p=${p} size=${size} /><span class="nm">${p.name}</span></div>`; })}</div>
    ${h.y && html`<div class="hl-src">World Bank, ${h.y}</div>`}</div>`;
}
export function HiloPad({ s }) {
  const r = s.round, h = r.hilo, me = s.me.id, inn = h.alive.includes(me), out = h.outAt[me], [err, setErr] = useState(''), [mine, setMine] = useState(h.mine); useTick(120);
  useEffect(() => { setMine(h.mine); setErr(''); }, [h.i, h.mine]);
  useEffect(() => { if (h.stage === 'show') vibrate(out === h.i + 1 ? 250 : inn ? 40 : 0); }, [h.i, h.stage]);
  const pick = async up => { setMine(up); vibrate(20); try { setErr(''); await rpc('answer', { up }); } catch (e) { setErr(e.message); setMine(h.mine); } };
  const wait = now() < r.startAt, b = asking(h) && !wait, lock = s.phase === 'paused' || h.stage !== 'ask' || !b, right = h.right?.[me] || 0;
  return html`<div class="card hl-ph"><div class="row"><span class="pill acc">${h.i + 1}/${h.n}</span><span class="grow"></span><span class="small muted">${h.alive.length} ${tt('still in')}</span></div><h2 class="mt" style="font-size:1.1rem">${h.icon} ${h.q}</h2><${HiloNote} h=${h} />
    <${HiloCards} h=${h} b=${b} /><${HiloAsk} h=${h} b=${b} /><${HiloBar} h=${h} startAt=${r.startAt} /></div>
    ${inn || (out === h.i + 1 && h.open) ? (h.open ? html`<div class=${'result pop ' + (inn ? 'good' : 'bad')}>${inn ? 'Correct! You are still in.' : 'Out! 😵'}</div>`
      : html`<div class="hl-btns"><button class=${'up' + (mine === 1 || mine === true ? ' picked' : '')} disabled=${lock} onClick=${() => pick(true)}><span>▲</span>${tt('Higher')}<small>${b ? hiloName(h.b) : ''}</small></button><button class=${'down' + (mine === 0 || mine === false ? ' picked' : '')} disabled=${lock} onClick=${() => pick(false)}><span>▼</span>${tt('Lower')}<small>${b ? hiloName(h.b) : ''}</small></button></div>`)
      : html`<div class="card center"><div class="mid">😵 ${out ? html`<span>You are out. Question</span> ${out}` : tt('You are not in this round')}</div><p class="muted">${tt('Watch who lasts the longest!')}</p></div>`}
    ${err && html`<div class="err center">${err}</div>`}${right > 0 && !h.open && html`<p class="small muted center mt">${right} ✓</p>`}`;
}
