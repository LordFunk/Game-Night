// The snowball fight on the phone: one button for everybody else. The server says when there is snow on the TV and no game is running (s.snow, lib/show.js snowNow).
import { html, useState, useEffect, useRef, Avatar, conn, rpc, vibrate, getLang } from './lib.js';

const T3 = (en, de, sv) => ({ de, sv })[getLang()] || en, WAIT = 1200;
// Buried: enough hits within seven seconds, and from more than one person. hits = [{ from, t (seconds) }]. The TV and the phones count the same way
export const pileNeed = n => (n <= 4 ? 4 : 5), isBuried = (hits, t, n) => { const H = hits.filter(h => t - h.t < 7); return H.length >= pileNeed(n) && new Set(H.map(h => h.from)).size > 1; }, BURIED = 4.4;
export function SnowPad({ s }) {
  const [busy, setBusy] = useState(''), [hit, setHit] = useState(null), [deep, setDeep] = useState(false), all = useRef([]), count = useRef(0), on = !!s.snow, late = useRef([]); count.current = s.players.length;
  useEffect(() => {
    const f = m => { if (m.fx !== 'snow' || m.to !== s.me.id) return; late.current.push(setTimeout(() => { const t = Date.now() / 1000; if (!all.current.deep) { all.current = all.current.filter(h => t - h.t < 7); all.current.push({ from: m.from, t }); if (isBuried(all.current, t, count.current)) { all.current.deep = true; setDeep(true); vibrate([200, 60, 300]); late.current.push(setTimeout(() => { all.current = []; setDeep(false); }, BURIED * 1000)); } else vibrate([30, 40, 90]); } const k = Math.random(); setHit({ id: m.from, k }); late.current.push(setTimeout(() => setHit(h => (h?.k === k ? null : h)), 5000)); }, 950)); };   // the ball is in the air for a second
    conn.fx.add(f); return () => { conn.fx.delete(f); late.current.forEach(clearTimeout); };
  }, [s.me.id]);
  const my = s.players.find(p => p.id === s.me.id), others = s.players.filter(p => p.id !== s.me.id && !(s.settings.teamsEnabled && my?.teamId && p.teamId === my.teamId)); if (!on || !others.length) return null;
  const go = id => { if (busy) return; setBusy(id); vibrate(20); rpc('snow', { to: id }).catch(() => {}); late.current.push(setTimeout(() => setBusy(''), WAIT)); }, by = hit && s.players.find(p => p.id === hit.id);
  return html`<div class="card snow-pad"><h3 class="center">${deep ? '⛄' : '❄️'} ${deep ? T3('You are buried in snow!', 'Du bist eingeschneit!', 'Du är begravd i snö!') : by ? T3(`${by.name} hit you!`, `${by.name} hat dich getroffen!`, `${by.name} träffade dig!`) : T3('Throw a snowball at …', 'Wirf einen Schneeball auf …', 'Kasta en snöboll på …')}</h3>
    <div class="snow-list">${others.map(p => html`<button type="button" key=${p.id} class=${'sec' + (busy === p.id ? ' on' : '') + (by?.id === p.id ? ' back' : '')} disabled=${!!busy} onClick=${() => go(p.id)}><${Avatar} p=${p} size=${34} /><b>${p.name}</b></button>`)}</div></div>`;
}
