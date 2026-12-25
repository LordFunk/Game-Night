// What is it called? Everybody invents a title for a strange painting, then all look for the real one.
import { html, useState, useEffect, useRef, useTick, now, clock, Avatar, TimerBar, fmtPts, sounds, vibrate, Confetti, rpc, tt, bluffPlan, bluffMs, useDraft, useKeyboard } from './lib.js';

const Art = ({ r, className = '' }) => html`<div class=${'art ' + className}><img src=${r.mediaUrl} alt="" /></div>`;
const LET = i => String.fromCharCode(65 + i);

export function BluffTV({ s }) {
  const r = s.round;
  return html`<div class="tv-main art-tv"><${Art} r=${r} /><div class="art-side"><div class="tv-prompt">${r.prompt}</div><div class="tv-sub">${tt('✍️ Invent a title that sounds real. Fool the others!')}</div>
    <div style="width:100%"><${TimerBar} round=${r} /></div>
    <div class="tv-players">${s.players.map(p => { const d = r.answeredIds.includes(p.id); return html`<div class=${'tv-pl ' + (d ? 'done' : '')} key=${p.id} style=${'font-size:clamp(12px,1.3vw,22px)' + (d ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${s.players.length > 10 ? 38 : 48} />${p.name}</div>`; })}</div></div></div>`;
}
export function BluffVoteTV({ s }) {
  const r = s.round, b = r.bluff;
  return html`<div class=${'tv-main art-tv' + (b.opts.length > 8 ? ' wide' : '')}><${Art} r=${r} /><div class="art-side"><div class="tv-title small">${tt('Which title is real?')}</div>
    <div class=${'art-opts' + (b.opts.length > 8 ? ' many' : '')}>${b.opts.map((o, i) => html`<div key=${o.id} style=${`animation-delay:${i * 0.12}s`}><b>${LET(i)}</b><span>${o.text}</span></div>`)}</div>
    <div class="tv-sub">🗳 <b style="color:#fff">${b.votedIds.length}/${s.players.length}</b> ${tt('have voted')}</div></div></div>`;
}
// The fakes are exposed one by one (the ones that fooled somebody), then the real title.
export function BluffReveal({ s }) {
  useTick(120); const r = s.round, by = Object.fromEntries(s.players.map(p => [p.id, p])), plan = bluffPlan(r), ms = bluffMs(r), many = r.bluff.opts.length > 8, t = r.revealedAt ? now() - r.revealedAt : 1e9, step = Math.floor((t - 900) / ms), last = plan.length - 1, open = id => plan.findIndex(x => x.includes(id)) <= step, done = step > last || t > 900 + last * ms + 2200;
  useEffect(() => { if (step >= 0 && step < last) sounds.pop(); if (step === last) { const real = r.bluff.opts.find(o => o.truth); if (real.votes.length) sounds.reveal(); else sounds.nobody(); } }, [Math.min(step, last)]);
  const res = [...r.results].sort((a, b) => (b.points || 0) - (a.points || 0));
  const points = html`<div class=${'art-info' + (done ? ' in' : '')}><div class="tv-players">${res.map(a => html`<div class="tv-pl" key=${a.playerId} style="font-size:clamp(12px,1.3vw,22px)"><${Avatar} p=${by[a.playerId]} size=${many ? 32 : 40} />${by[a.playerId]?.name} <b style=${'color:' + (a.points ? '#4ade80' : 'var(--muted)')}>${a.points ? '+' + fmtPts(a.points) : 0}</b></div>`)}</div></div>`;
  return html`<div class=${'tv-main art-tv' + (many ? ' wide' : '')}><div class="art-left">${many && points}<${Art} r=${r} /></div><div class="art-side">${!many && points}<div class=${'art-opts rev' + (r.bluff.opts.length > 8 ? ' many' : r.bluff.opts.length > 5 ? ' mid' : '')}>${r.bluff.opts.map((o, i) => { const on = open(o.id), cur = plan[step]?.includes(o.id);
      return html`<div key=${o.id} class=${on ? (o.truth ? 'real' : 'fake') + (cur && !done ? ' cur' : '') : 'shut'}><b>${on ? (o.truth ? '✓' : '✗') : LET(i)}</b><span>${o.text}${on ? html`<small>${o.truth ? html`<span>${tt('The real title')}</span>${r.explanation ? html` · <span>${r.explanation}</span>` : ''}` : o.by.length ? html`${tt('invented by')} ${o.by.map(x => by[x]?.name).join(' & ')}` : tt('from another painting')}</small>` : ''}</span>
        ${on && html`<span class="who">${o.votes.map(v => html`<${Avatar} key=${v} p=${by[v]} size=${s.players.length > 9 ? 32 : 42} />`)}</span>`}</div>`; })}</div></div></div>`;
}

export function BluffPad({ s, Thinking }) {
  const r = s.round, mine = r.myAnswers?.[0], [t, setT] = useState(r.draft?.text || ''), [edit, setEdit] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false); useTick(250);
  const wait = clock(r).sinceStart < 0, lock = s.phase === 'paused' || wait || !r.canAnswer;
  const send = async e => { e.preventDefault(); if (!t.trim() || busy || lock) return; setBusy(true); setErr(''); try { await rpc('answer', { text: t }); vibrate(30); setEdit(false); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const form = !mine || edit; useDraft(r, form && t.trim() ? { text: t } : null); const el = useKeyboard(form && !!r.canAnswer && s.phase !== 'paused' ? r.id : '');
  return html`<div class="card art-ph"><div class="tv-only"><span>📺</span><b>The picture is only on the TV!</b></div><h2 class="mt" style="font-size:1.15rem">${r.prompt}</h2><${TimerBar} round=${r} />
      ${form ? html`<form class="mt" onSubmit=${send}><input ref=${el} value=${t} onInput=${e => { setT(e.target.value); setErr(''); }} maxlength="60" placeholder=${tt('Your invented title')} readonly=${s.phase === 'paused'} autocomplete="off" enterkeyhint="send" />
        <button class="block good mt" disabled=${lock || busy || !t.trim()}>Send my title</button></form><p class="small muted center mt">Make it sound real. You get 2 points for everybody who falls for it.</p>`
        : html`<div class="result good mt">“${mine.text}”</div>${r.canAnswer && html`<button class="block ghost mt" onClick=${() => { setT(mine.text); setEdit(true); }}>Change my title</button>`}`}
      ${err && html`<div class="err center">${err}</div>`}</div>
    ${mine && !edit && html`<${Thinking} s=${s} />`}`;
}
export function BluffVote({ s }) {
  const r = s.round, b = r.bluff, [err, setErr] = useState(''), [pick, setPick] = useState(null), cur = pick || b?.myVote; if (!b) return null;
  const vote = async id => { setPick(id); vibrate(20); try { setErr(''); await rpc('bluffVote', { id }); } catch (e) { setErr(e.message); setPick(null); } };
  return html`<div class="card art-ph"><h3 class="mb0">🗳 Which title is real?</h3><p class="small muted">3 points if you find it.</p>
    <div class="stack">${b.opts.map((o, i) => html`<button key=${o.id} type="button" disabled=${o.own} class=${'quip-opt ' + (cur === o.id ? 'picked' : '') + (o.own ? ' own' : '')} onClick=${() => vote(o.id)}><span class="medal">${o.own ? '✍️' : cur === o.id ? '✓' : LET(i)}</span><span>${o.text}${o.own ? html` <span class="small muted">(your title)</span>` : ''}</span></button>`)}</div>
    <p class="small muted center mt">${cur ? tt('You can still change your vote.') + ' ' : ''}${b.votedIds.length}/${s.players.length} ${tt('have voted')}</p>${err && html`<div class="err center">${err}</div>`}</div>`;
}
export function BluffResult({ s }) {
  const r = s.round, m = r.results.find(a => a.playerId === s.me.id), by = Object.fromEntries(s.players.map(p => [p.id, p])), real = r.bluff.opts.find(o => o.truth), my = r.bluff.opts.find(o => o.by.includes(s.me.id)), fell = r.bluff.opts.find(o => !o.truth && o.votes.includes(s.me.id));
  useEffect(() => { vibrate(m?.points > 0 ? [50, 50, 50, 50, 120] : m ? 80 : 0); }, [r.id]);
  return html`<div class="card center"><div class=${'result pop ' + (m?.found ? 'good' : fell ? 'bad' : 'neutral')}>${m?.found ? 'You found the real title! 🎯' : fell ? 'You fell for a fake! 😅' : 'You did not vote'}</div>
    ${m?.found && m.fooled > 0 && html`<${Confetti} power=${1} />`}<p class="mid mt">${m?.points ? '+' : ''}${fmtPts(m?.points || 0)} <span>points</span></p>
    ${fell && fell.by.length > 0 && html`<p class="muted">“${fell.text}” · <span>invented by</span> ${fell.by.map(x => by[x]?.name).join(' & ')}</p>`}
    ${my && html`<p>${my.votes.length ? html`<span>Your title fooled</span> <b>${my.votes.map(x => by[x]?.name).join(', ')}</b> 😈` : html`<span class="muted">Nobody fell for your title.</span>`}</p>`}
    <p class="small muted mt">The real title</p><h2 style="margin:.1em 0">${real.text}</h2><p class="muted small" style="margin-bottom:10px">${r.explanation}</p></div>
    <div class="card"><h3>What everybody wrote</h3>${[...r.bluff.opts].sort((a, b) => (b.truth ? 1 : 0) - (a.truth ? 1 : 0) || b.votes.length - a.votes.length).map(o => html`<div class="wrote" key=${o.id}><b>${o.truth ? '✓ ' : ''}${o.text}</b><small>${o.truth ? tt('The real title') : o.by.length ? html`${tt('invented by')} ${o.by.map(x => by[x]?.name).join(' & ')}` : tt('from another painting')}</small>${o.votes.length > 0 && html`<small>🗳 ${o.votes.map(x => by[x]?.name).join(', ')}</small>`}</div>`)}</div>`;
}
export const BluffHost = ({ s }) => html`<div class="card" style="background:var(--bg)"><b>🖼 <span>Which title is real?</span></b><p class="small">🗳 <b>${s.round.bluff.votedIds.length}/${s.players.length}</b> <span>have voted</span></p><div class="list mt">${s.round.bluff.opts.map((o, i) => html`<div class="small" key=${o.id}><b>${LET(i)}</b> ${o.text}</div>`)}</div></div>`;
