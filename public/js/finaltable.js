// The last page of the evening: every place, every game, all points, the finale and the winner of the winners.
import { html, Avatar, fmtPts, tt, Fit, AWARDS } from './lib.js';
import { Crown, NAME } from './finale.js';

const end = r => (r.lasted ? `${tt('Question')} ${r.lasted}` : '👑');
const Who = ({ r }) => (r.who?.length > 1 ? html`<small>${r.who.map((p, i) => html`${i ? ', ' : ''}${p.rank === 1 ? '👑 ' : ''}${p.name}`)}</small>` : null);
export function FinalTable({ s }) {
  const f = s.final, t = f.table, n = t.rows.length, cols = t.cols.length + (t.rest ? 1 : 0), fs = Math.min(5, 62 / (n * 2 + 2)), wide = Math.min(fs * 0.5625, 92 / (16 + cols * 2.5));   // vh and vw: it must fit with many players and with many games
  const best = f.fav?.result?.filter(x => x.votes === f.fav.result[0].votes) || [], aw = (f.awards || []).map(a => ({ a, A: AWARDS[a.key] })).filter(x => x.A);
  return html`<div class="tv-main ftab-tv"><div class="tv-title small">🏆 ${tt('Final table')}</div>
    <table class="ftab" style=${`font-size:min(${fs}vh,${wide}vw)`}><thead><tr><th></th><th></th>${t.cols.map(c => html`<th key=${c.key} title=${c.name}>${c.icon}</th>`)}${t.rest && html`<th>±</th>`}<th>${tt('All points')}</th>${t.finale && html`<th>${NAME()}</th>`}</tr></thead>
      <tbody>${t.rows.map(r => html`<tr key=${r.id} class=${r.rank === 1 ? 'first' : ''}><td class="n">${r.rank}</td><td class="nm"><div><${Avatar} p=${r} size=${Math.round(innerHeight * fs / 100 * 1.5)} /><span><b>${r.name}</b><${Who} r=${r} /></span></div></td>${t.cols.map(c => html`<td key=${c.key}>${r.by[c.key] === undefined ? '–' : fmtPts(r.by[c.key])}</td>`)}${t.rest && html`<td>${r.rest ? fmtPts(r.rest) : ''}</td>`}<td class="sum">${fmtPts(r.total)}</td>${t.finale && html`<td class="fin">${end(r)}</td>`}</tr>`)}</tbody></table>
    <${Crown} c=${f.crown} size=${44} />
    <div class="tv-sub ftab-more">${aw.map(({ a, A }) => html`<span key=${a.key}>${A.icon} ${tt(A.title)}: <b>${a.ids.map(id => s.players.find(p => p.id === id)?.name).filter(Boolean).join(' & ')}</b></span>`)}${best.length > 0 && html`<span>❤️ <b>${best.map(x => x.icon + ' ' + x.name).join(' & ')}</b></span>`}</div></div>`;
}
export function FinalCard({ s }) {
  const f = s.final, t = f.table;
  return html`<div class="card"><h2 class="center">🏆 ${tt('Final table')}</h2><${Crown} c=${f.crown} />
    ${t.rows.map(r => html`<div class=${'ftab-ph' + ([s.me.id, s.me.teamId].includes(r.id) ? ' me' : '')} key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${36} /><div class="grow"><b>${r.name}</b><${Who} r=${r} />${t.cols.length > 0 && html`<div class="ftab-chips">${t.cols.filter(c => r.by[c.key] !== undefined).map(c => html`<span key=${c.key}>${c.icon} ${fmtPts(r.by[c.key])}</span>`)}</div>`}</div><div class="ftab-end"><b>${fmtPts(r.total)}</b>${t.finale && html`<small>${end(r)}</small>`}</div></div>`)}</div>`;
}
