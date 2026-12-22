// Screens for "Pin it on the map" and "Fill in the blank" (TV and phones).
import { html, useState, useEffect, useRef, useTick, now, clock, Avatar, TimerBar, countryName, fmtPts, sounds, vibrate, Confetti, rpc, tt, getLang, pinGap } from './lib.js';
import { WorldMap, boxAround, viewBox } from './map.js';
import { hiloName } from './hilo.js';

export const kmText = v => (v < 1 ? '< 1' : v < 10 ? new Intl.NumberFormat(getLang(), { maximumFractionDigits: 1 }).format(v) : new Intl.NumberFormat(getLang() === 'en' ? 'en-GB' : getLang(), { useGrouping: 'always' }).format(Math.round(v))) + ' km';
const goal = (r, show = true) => ({ ...r.pin, show, name: r.answer });

// ---------- Pin it on the map ----------
export function PinTV({ s }) {
  const r = s.round;
  return html`<div class="tv-main pin-tv"><div class="tv-prompt">${r.prompt}</div><${WorldMap} scope=${r.scope} className="tv-map" />
    ${s.phase === 'paused' ? html`<div class="tv-title" style="color:var(--warn)">⏸ Paused</div>` : html`<div style="width:min(900px,80vw)"><${TimerBar} round=${r} /></div>`}
    <div class="tv-players">${s.players.map(p => html`<div class=${'tv-pl ' + (r.answeredIds.includes(p.id) ? 'done' : '')} key=${p.id} style=${'font-size:clamp(12px,1.4vw,24px)' + (r.answeredIds.includes(p.id) ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${44} />${p.name}</div>`)}</div></div>`;
}
// The pins drop one after the other, the farthest first. Then the right place, and the distances.
export function PinReveal({ s }) {
  useTick(120);
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), far = [...r.results].filter(a => a.pin).sort((a, b) => b.km - a.km), n = far.length, gap = pinGap(n), t = r.revealedAt ? now() - r.revealedAt : 1e9;
  const shown = Math.max(0, Math.min(n, Math.floor((t - 700) / gap) + 1)), target = t > 900 + n * gap + 700, list = t > 900 + n * gap + 2400;
  useEffect(() => { if (shown > 0 && !target) sounds.pop(); }, [shown]);
  useEffect(() => { if (target) { if (n && far[n - 1].points > 0) sounds.reveal(); else sounds.nobody(); } }, [target]);
  const marks = far.map((a, i) => ({ id: a.playerId, ...a.pin, p: byId[a.playerId], show: i < shown, size: n > 10 ? 36 : 46 })), near = [...far].reverse();
  const zoom = target ? boxAround([r.pin, ...(list ? near.filter((a, i) => i < 3 || a.km < 3 * near[Math.floor(n / 2)].km) : near).map(a => a.pin)], r.scope === 'E' ? 1500 : 4000) : n ? boxAround(far.map(a => a.pin), r.scope === 'E' ? 9000 : 42000) : viewBox(r.scope);
  const none = s.players.filter(p => !r.results.some(a => a.playerId === p.id));
  return html`<div class="tv-main pin-tv pin-rev"><div class="tv-prompt">${r.prompt}</div><div class="pin-grid"><${WorldMap} scope=${r.scope} className="tv-map" marks=${marks} target=${goal(r, target)} box=${zoom} />
    <div class="pin-side"><div class=${'pin-goal' + (target ? ' in' : '')}>${target ? html`${r.pin.cc && html`<img class="flag" src=${`/flags/${r.pin.cc.toLowerCase()}.svg`} alt="" onError=${e => { e.target.style.display = 'none'; }} />`}<div><b>${r.answer}</b><small>${countryName(r.pin.cc)}</small></div>` : html`<div><b>?</b></div>`}</div>
      <div class=${'pin-list' + (list ? ' in' : '') + (near.length > 9 ? ' tight' : '')}>${near.map((a, i) => html`<div class="trow" key=${a.playerId} style=${`animation-delay:${i * 0.06}s`}><span class="n">${a.rank}</span><${Avatar} p=${byId[a.playerId]} size=${36} /><span class="nm">${byId[a.playerId]?.name}</span><span class="tx">${kmText(a.km)}</span><b>${a.points ? '+' + fmtPts(a.points) : 0}</b></div>`)}
        ${none.map(p => html`<div class="trow off" key=${p.id}><span class="n">–</span><${Avatar} p=${p} size=${36} /><span class="nm">${p.name}</span><span class="tx">${tt('no answer')}</span><b>0</b></div>`)}</div></div></div></div>`;
}
export function PinPad({ r, paused, before, mine, send, remaining }) {
  const [pin, setPin] = useState(mine?.pin || null), ref = useRef({}), same = !!pin && !!mine?.pin && Math.abs(pin.lat - mine.pin.lat) < 0.02 && Math.abs(pin.lon - mine.pin.lon) < 0.02, lock = paused || before || !r.canAnswer;
  useEffect(() => { if (pin && !same && !lock && remaining != null && remaining < 900 && !ref.current.auto) { ref.current.auto = true; send(pin); } });
  const put = (lat, lon) => { ref.current.auto = false; setPin({ lat, lon: lon > 180 ? lon - 360 : lon }); vibrate(12); };
  return html`<div class="pin-pad"><${WorldMap} scope=${r.scope} onPin=${put} pin=${pin} lock=${lock} />
    <button class=${'block mt' + (same ? ' sec' : ' good')} disabled=${lock || !pin || same} onClick=${() => send(pin)}>${same ? 'Pin received ✓' : !pin ? 'Tap on the map 📍' : mine?.pin ? 'Move my pin here' : 'Set my pin here'}</button>
    <p class="small muted center mt">${same ? 'You can still move your pin until time is up.' : 'Zoom with two fingers or with + and −.'}</p></div>`;
}
export function PinResult({ s }) {
  const r = s.round, m = (r.results || []).find(x => x.playerId === s.me.id), n = r.results.length, top = m?.rank === 1;
  useEffect(() => { vibrate(top ? [50, 50, 50, 50, 120] : m ? 80 : 0); }, [r.id]);
  return html`<div class="card center"><div class=${'result pop ' + (!m ? 'neutral' : m.points > 0 ? 'good' : 'bad')}>${!m ? 'No answer' : top && n > 1 ? 'You were the closest! 🎯' : html`${kmText(m.km)} <span>away</span>`}</div>
    ${top && m.points > 0 && html`<${Confetti} power=${1} />`}${m && html`<p class="mid mt">${m.points ? '+' : ''}${fmtPts(m.points || 0)} <span>points</span></p>${top && n > 1 ? html`<p class="muted">${kmText(m.km)} <span>away</span></p>` : html`<p class="muted"><span>Place</span> ${m.rank}/${n}</p>`}`}
    <${WorldMap} scope=${r.scope} className="res" marks=${m ? [{ id: 'me', ...m.pin, p: s.me, show: true, size: 34 }] : []} target=${{ ...goal(r), name: '' }} box=${boxAround(m ? [r.pin, m.pin] : [r.pin], r.scope === 'E' ? 1500 : 5000)} />
    <h2 class="mt">${r.answer}</h2><p class="muted">${countryName(r.pin.cc)}</p></div>`;
}

// ---------- Fill in the blank ----------
// The sentence with the card in the gap.
export function Fill({ prompt, card }) { const [a, b] = String(prompt || '').split('____'); return html`<span>${a}<span class=${'gap' + (card ? ' full' : '')}>${card || '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0'}</span>${b || ''}</span>`; }
export function CardsTV({ r }) { return html`<div class="fb-tv"><${Fill} prompt=${r.prompt} /></div>`; }
export function CardHand({ r, mine, lock, send, setErr }) {
  const [pick, setPick] = useState(mine?.card || null), [sure, setSure] = useState(false), sent = !!mine && mine.card === pick, hand = r.hand || [], cur = hand.find(c => c.id === pick), open = r.canAnswer && !lock;
  useEffect(() => { if (pick && !hand.some(c => c.id === pick)) setPick(mine?.card || null); }, [hand.map(c => c.id).join()]);
  const swap = async () => { if (!sure) { setSure(true); return setTimeout(() => setSure(false), 2500); } setSure(false); setPick(null); try { setErr(''); await rpc('swapHand'); } catch (e) { setErr(e.message); } };
  return html`<div class="fb"><div class="card fb-prompt"><${Fill} prompt=${r.prompt} card=${cur?.text} /></div>
    <div class="fb-hand">${hand.map((c, i) => html`<button type="button" key=${c.id} class=${(pick === c.id ? 'on' : '') + (mine?.card === c.id ? ' sent' : '')} style=${`animation-delay:${i * 0.05}s`} disabled=${!open} onClick=${() => { setPick(c.id); vibrate(12); }}>${c.text}${mine?.card === c.id ? html`<i>✓</i>` : ''}</button>`)}</div>
    <button class=${'block mt' + (sent ? ' sec' : ' good')} disabled=${!open || !pick || sent} onClick=${() => send({ card: pick })}>${sent ? 'Card played ✓' : !pick ? 'Tap your funniest card' : mine ? 'Play this card instead' : 'Play this card'}</button>
    ${r.canSwap && !mine && html`<button type="button" class="block ghost mt" disabled=${!open} onClick=${swap}>${sure ? 'Tap again: seven new cards' : '🔄 Swap all my cards (once per game)'}</button>`}</div>`;
}

// ---------- Higher or lower: the result ----------
export function HiloResultTV({ s }) {
  const r = s.round, h = r.hilo, byId = Object.fromEntries(s.players.map(p => [p.id, p])), rows = [...r.results].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || (b.points || 0) - (a.points || 0)), last = rows.filter(a => a.alive), many = rows.length > 8;
  return html`<div class="tv-main"><div class="tv-sub">${h.icon} ${h.q}</div><div class="tv-title small">${last.length === 1 ? 'Last one standing!' : last.length ? 'They made it to the end!' : 'Everybody is out!'}</div>
    ${last.length > 0 && html`<div class="aw-who hl-win">${last.slice(0, 6).map(a => html`<div class="spot" key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${last.length > 3 ? 90 : 130} ring="#ffd24a" /><div class="spot-name" style="font-size:clamp(18px,2.8vw,52px)">${byId[a.playerId]?.name}</div></div>`)}</div>`}
    <div class=${'tv-rows c' + (rows.length > 14 ? 3 : many ? 2 : 1)}>${rows.map((a, i) => html`<div class=${'trow pts' + (a.alive ? ' ok' : '')} key=${a.playerId} style=${`animation-delay:${Math.min(i * 0.05, 0.6)}s`}><${Avatar} p=${byId[a.playerId]} size=${44} /><span class="nm">${byId[a.playerId]?.name}${a.alive ? ' 👑' : ''}</span><span class="tx">${a.text} ✓</span><b>${a.points ? '+' + fmtPts(a.points) : 0}</b></div>`)}</div></div>`;
}
export function HiloResult({ s }) {
  const r = s.round, h = r.hilo, m = (r.results || []).find(x => x.playerId === s.me.id), out = h.outAt[s.me.id];
  useEffect(() => { vibrate(m?.alive ? [50, 50, 50, 50, 120] : m ? 80 : 0); }, [r.id]);
  return html`<div class="card center"><div class=${'result pop ' + (!m ? 'neutral' : m.alive ? 'good' : m.points > 0 ? 'neutral' : 'bad')}>${!m ? 'You were not in this round' : m.alive ? 'Still standing! 👑' : html`<span>You were out in question</span> ${out}`}</div>
    ${m?.alive && html`<${Confetti} power=${1} />`}${m && html`<p class="mid mt">${m.points ? '+' : ''}${fmtPts(m.points || 0)} <span>points</span></p><p class="muted">${m.text} <span>right in a row</span></p>`}</div>`;
}
export const HiloHost = ({ h }) => html`<p><b>${hiloName(h.a)}</b> → <b>${hiloName(h.b)}</b> <span class="muted">· ${h.i + 1}/${h.n} · ${h.alive.length} <span>still in</span></span></p>`;
