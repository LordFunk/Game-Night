import { DrawingPad } from './draw.js';
import { html, render, useState, useEffect, useRef, connect, rpc, conn, useGame, Avatar, ConnBadge, Toast, useToast, TimerBar, Media, clock, useTick, fmtPts, medals, Confetti, rankPlayers, rankTeams, OPT_COLORS, OPT_SHAPES, resizeImage, StopClock, PhotoCropper } from './lib.js';

const KEY = 'gn-player';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

function Join({ onJoined }) {
  const params = new URLSearchParams(location.search);
  const [name, setName] = useState('');
  const [code, setCode] = useState(params.get('code') || '');
  const [needCode, setNeedCode] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [crop, setCrop] = useState(null);
  const pick = f => { if (f) setCrop(f); };
  const cropped = blob => { setCrop(null); setFile(blob); setPreview(URL.createObjectURL(blob)); };
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      let photo = null;
      if (file) {
        const blob = await resizeImage(file); const fd = new FormData(); fd.append('file', blob, 'photo.jpg');
        const r = await fetch('/api/photo', { method: 'POST', body: fd }); if (r.ok) photo = (await r.json()).url;
      }
      const r = await fetch('/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, photo, code }) });
      const d = await r.json(); if (!r.ok) { if (/code/i.test(d.error)) setNeedCode(true); throw new Error(d.error); }
      localStorage.setItem(KEY, JSON.stringify(d)); history.replaceState(null, '', '/?view=player'); onJoined(d);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  return html`<div class="wrap nonav">${crop && html`<${PhotoCropper} file=${crop} onDone=${cropped} onCancel=${() => setCrop(null)} />`}<form class="card" onSubmit=${submit}>
    <h1>Join the game</h1>
    <div class="center mt">${preview ? html`<img class="avatar" style="width:120px;height:120px" src=${preview} />` : html`<span class="avatar" style="width:120px;height:120px;font-size:3rem;background:var(--panel2)">${name.trim().slice(0, 1).toUpperCase() || '🙂'}</span>`}</div>
    <div class="grid2 mt">
      <label class="btn sec" style="margin:0;font-size:1rem;color:var(--text)">📷 Take photo<input hidden type="file" accept="image/*" capture="user" onChange=${e => pick(e.target.files[0])} /></label>
      <label class="btn sec" style="margin:0;font-size:1rem;color:var(--text)">🖼 Choose photo<input hidden type="file" accept="image/*" onChange=${e => pick(e.target.files[0])} /></label>
    </div>
    <label>Your name</label>
    <input value=${name} onInput=${e => setName(e.target.value)} maxlength="20" required autocomplete="off" placeholder="Whatever you like" />
    ${(needCode || code) && html`<label>Game code</label><input value=${code} onInput=${e => setCode(e.target.value.toUpperCase())} maxlength="8" autocapitalize="characters" />`}
    ${err && html`<div class="err">${err}</div>`}
    <button class="block mt" disabled=${busy || !name.trim()}>${busy ? 'Joining…' : "Let's go"}</button>
  </form></div>`;
}

function ScoreStrip({ s }) {
  const me = s.players.find(p => p.id === s.me.id);
  const team = s.teams.find(t => t.id === s.me.teamId);
  if (me?.score === undefined) return null;
  return html`<div class="card row" style="padding:10px 14px"><div class="grow muted small">Your score</div><div class="mid">${fmtPts(me.score)}</div>
    ${team && team.score !== undefined && html`<div class="muted small" style="margin-left:10px">${team.name}</div><div class="mid">${fmtPts(team.score)}</div>`}</div>`;
}

function Board({ s }) {
  const teams = s.settings.teamsEnabled && s.teams.some(t => t.score !== undefined);
  const rows = teams ? rankTeams(s) : rankPlayers(s);
  if (!rows.length || !s.settings.showTotals) return null;
  return html`<div class="card"><h3>Scoreboard</h3>${rows.map((r, i) => html`<div class="rank" key=${r.id}><span class="n">${i + 1}</span><${Avatar} p=${r} size=${34} /><span class="grow">${r.name}</span><span class="sc">${fmtPts(r.score)}</span></div>`)}</div>`;
}

function Lobby({ s }) {
  const [busy, setBusy] = useState(false);
  const team = s.teams.find(t => t.id === s.me.teamId);
  const [crop, setCrop] = useState(null);
  const change = f => { if (f) setCrop(f); };
  const upload = async f => {
    setCrop(null); setBusy(true);
    try { const blob = await resizeImage(f); const fd = new FormData(); fd.append('file', blob, 'photo.jpg'); fd.append('playerId', conn.hello.playerId); fd.append('secret', conn.hello.secret); await fetch('/api/player/photo', { method: 'POST', body: fd }); } finally { setBusy(false); }
  };
  return html`<div class="card center">
    ${crop && html`<${PhotoCropper} file=${crop} onDone=${upload} onCancel=${() => setCrop(null)} />`}
    <${Avatar} p=${s.me} size=${110} ring=${team?.color} />
    <h2 class="mt">${s.me.name}</h2>
    ${team ? html`<p>Team <b style=${'color:' + team.color}>${team.name}</b></p>` : s.settings.teamsEnabled ? html`<p class="muted">Waiting for a team…</p>` : null}
    <p class="muted">You're in! Waiting for the host to start.</p>
    <label class="btn sec sm" style="display:inline-flex;margin:8px 0 0;color:var(--text)">${busy ? 'Uploading…' : 'Change photo'}<input hidden type="file" accept="image/*" capture="user" onChange=${e => change(e.target.files[0])} /></label>
    <p class="mt small muted">${s.players.length} player${s.players.length === 1 ? '' : 's'} in the lobby</p>
    <div class="chips" style="justify-content:center">${s.players.map(p => html`<span class="chip" key=${p.id}><${Avatar} p=${p} size=${24} />${p.name}</span>`)}</div>
  </div>`;
}

const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\s]+$/u;
function Round({ s }) {
  const r = s.round, [text, setText] = useState(''), [sent, setSent] = useState(null), [err, setErr] = useState(''), [flash, setFlash] = useToast();
  useEffect(() => { setText(''); setSent(null); setErr(''); }, [r.id]);
  useTick(100);
  const c = clock(r);
  const paused = s.phase === 'paused';
  const before = c.countdown > 0;
  const mine = r.myAnswers || [];
  const falseStart = mine.some(a => a.status === 'falsestart');
  const answered = mine.some(a => a.status !== 'falsestart');

  const send = async payload => {
    try { setErr(''); if (payload.optionIndex !== undefined) setSent(payload.optionIndex); const res = await rpc('answer', payload); if (res?.status === 'falsestart') setErr('Too early! You are out for this round.'); }
    catch (e) { setErr(e.message); if (payload.optionIndex !== undefined) setSent(null); }
  };
  const submit = e => { e.preventDefault(); if (text.trim()) send({ text }); };
  const flashLeft = r.flashSec && c.sinceStart < r.flashSec * 1000;
  const lock = before || paused || flashLeft;
  const flashHide = !!(r.flashSec && s.phase === 'playing' && c.sinceStart < r.flashSec * 1000);   // 3-second quiz: no question until the picture is gone
  const compact = !!r.revealStyle;   // picture-reveal rounds: picture + 4 answers must fit on the screen without scrolling
  const lines = text.split(/\n/).map(x => x.trim()).filter(Boolean);

  return html`<div>
    ${r.mediaUrl && r.videoOnPhones && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} />`}
    ${r.mediaType === 'audio' && r.videoOnPhones && html`<${Media} round=${r} phase=${s.phase} />`}
    <div class=${'card' + (compact ? ' tight' : '')}>
      ${!compact && html`<div class="row"><span class="pill acc">Round ${r.no}</span><span class="grow"></span>${paused && html`<span class="pill warn">Paused</span>`}</div>`}
      ${r.prompt && !flashHide && html`<h2 class=${compact ? '' : 'mt'} style=${EMOJI_ONLY.test(r.prompt) ? 'font-size:2.1rem;line-height:1.35;letter-spacing:.04em' : compact ? 'font-size:1.15rem;margin:0' : ''}>${r.prompt}${compact && paused ? ' ⏸' : ''}</h2>`}
      ${flashHide && !before && html`<h2 class="mt">Look carefully!</h2>`}
      ${!compact && html`<${TimerBar} round=${r} />`}
    </div>
    ${!!flashLeft && !before && !r.videoOnPhones && html`<div class="card center"><b>Look at the TV now!</b></div>`}
    ${r.kind === 'quip' && r.draw && html`<${DrawingPad} round=${r} canAnswer=${r.canAnswer} sentCount=${mine.length} lock=${lock} setErr=${setErr} />`}
    ${!flashHide && (r.kind === 'text' || r.kind === 'guess' || (r.kind === 'quip' && !r.draw)) && html`<form class="card" onSubmit=${submit}>
      ${r.canAnswer
        ? html`<input value=${text} onInput=${e => setText(e.target.value)} maxlength=${r.kind === 'quip' ? 120 : undefined} placeholder=${before ? 'Get ready…' : r.kind === 'guess' ? 'Your guess (a number)' : r.kind === 'quip' ? 'Your funniest answer' : 'Type your answer'} inputmode=${r.kind === 'guess' ? 'decimal' : 'text'} disabled=${lock} autocomplete="off" enterkeyhint="send" />
          <button class="block mt" disabled=${lock || !text.trim()}>${mine.length > 0 ? 'Change my answer' : 'Send answer'}</button>`
        : mine.length > 0 ? html`<div class="result good">Answer received ✓</div>` : html`<div class="result neutral">You're out for this round</div>`}
      ${r.canAnswer && mine.length > 0 && html`<div class="result good mt">Answer received ✓</div><p class="small muted mt">You can still change it until time is up. Your latest answer counts.</p>`}
    </form>`}
    ${r.kind === 'manual' && html`<div class="card center"><div class="mid">🎲 Playing live!</div><p class="muted">Look up — no phone needed. The host will enter the scores.</p></div>`}
    ${r.kind === 'choice' && html`<div class=${'answers' + (compact ? ' compact' : '')}>${r.options.map((o, i) => html`<button key=${i} style=${'background:' + OPT_COLORS[i]} class=${((sent ?? mine[0]?.optionIndex) === i) ? 'picked' : ''} disabled=${lock || !r.canAnswer} onClick=${() => send({ optionIndex: i })}><span>${OPT_SHAPES[i]}</span>${o}</button>`)}</div>
      ${(mine.length > 0 || sent !== null) && html`<div class="result neutral mt">Answer received ✓ — you can still change it until time is up</div>`}`}
    ${r.kind === 'majority' && html`<div class="answers">${r.options.map((o, i) => html`<button key=${i} style=${'background:' + OPT_COLORS[i]} class=${((sent ?? mine[0]?.optionIndex) === i) ? 'picked' : ''} disabled=${lock || !r.canAnswer} onClick=${() => send({ optionIndex: i })}><span>${OPT_SHAPES[i]}</span>${o}</button>`)}</div>
      ${(mine.length > 0 || sent !== null) ? html`<div class="result neutral mt">Vote received 🤫 — you can still change it until time is up</div>` : html`<p class="center small muted mt">Pick what you think most people will pick!</p>`}`}
    ${r.kind === 'stopclock' && html`<div class="card center"><${StopClock} round=${r} />
      ${r.canAnswer ? html`<button class="buzz go stop" disabled=${before || paused} onPointerDown=${e => { e.preventDefault(); send({}); }}>STOP</button>` : mine.length > 0 ? html`<div class="result good mt">Stopped at ${mine[0].text} s ✓</div>` : html`<div class="result neutral mt">You're out for this round</div>`}</div>`}
    ${r.kind === 'list' && html`<form class="card" onSubmit=${e => { e.preventDefault(); if (lines.length) send({ items: lines }); }}>
      ${r.canAnswer ? html`<p class="small muted">One answer per line${r.listSize ? ` · ${r.listSize} are right` : ''}.</p>
        <textarea rows="8" value=${text} onInput=${e => setText(e.target.value)} disabled=${lock} placeholder=${'Sweden\nNorway\n…'} style="width:100%"></textarea>
        <p class="small muted">${lines.length} answer${lines.length === 1 ? '' : 's'}</p>
        <button class="block mt" disabled=${lock || !lines.length}>${mine.length > 0 ? 'Change my list' : 'Send my list'}</button>${mine.length > 0 && html`<div class="result good mt">List received ✓ — you can still change it until time is up</div>`}`
        : mine.length > 0 ? html`<div class="result good">List received ✓ (${mine[0].text.split(',').length} answers)</div>` : html`<div class="result neutral">You're out for this round</div>`}
    </form>`}
    ${r.kind === 'reaction' && html`<button class=${'buzz ' + (r.zeroAt ? 'go' : 'wait')} disabled=${paused} onPointerDown=${e => { e.preventDefault(); if (r.canAnswer) send({}); }}>
      ${falseStart ? 'TOO EARLY ✗' : answered ? 'GOT IT ✓' : before ? 'READY…' : r.zeroAt ? 'TAP!' : 'WAIT…'}</button>`}
    ${err && html`<div class="err center">${err}</div>`}
  </div>`;
}

function QuipVote({ s }) {
  const r = s.round, q = r.quip, [picks, setPicks] = useState([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { setPicks([]); setErr(''); }, [r.id]);
  if (!q) return html`<div class="card center"><h2>Time's up</h2><p class="muted">Get ready…</p></div>`;
  if (q.stage === 'show') { const last = q.items[q.items.length - 1]; return html`<div class="card center"><div class="small muted">${r.prompt}</div>${last ? (last.image ? html`<img key=${last.id} src=${last.image} class="draw-big" />` : html`<div class="quip-big" key=${last.id} style="font-size:1.6rem;margin:14px 0">“${last.text}”</div>`) : html`<h2>Get ready…</h2>`}<p class="muted small">${r.draw ? 'Drawing' : 'Answer'} ${q.shown} of ${q.total} · voting opens when they are all shown</p>${!r.draw && q.items.length > 1 && html`<div class="quip-chips">${q.items.slice(0, -1).map(i => html`<span key=${i.id}>${i.text}</span>`)}</div>`}</div>`; }
  if (q.myVote) return html`<div class="card center"><div class="result good">Votes locked in ✓</div><p class="muted mt">${q.votedIds.length} of ${s.players.length} have voted</p></div>`;
  if (q.need === 0) return html`<div class="card center"><h2>Nothing to vote on</h2><p class="muted">Only your own answer is in. Wait for the others.</p></div>`;
  const toggle = id => setPicks(p => p.includes(id) ? p.filter(x => x !== id) : p.length < q.need ? [...p, id] : p);
  const send = async () => { setBusy(true); setErr(''); try { await rpc('quipVote', { picks }); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return html`<div class="card"><h3 class="mb0">🗳 Vote!</h3><p class="small muted">${r.prompt}</p>
    ${r.draw && html`<p class="small"><b>Vote for the best IDEA and the funniest picture — not just the prettiest one!</b></p>`}
    <p class="small">Rank <b>all ${q.need}</b> entries: tap the ${r.draw ? 'best' : 'funniest'} first, then the next best … the weakest last. Tap again to undo.</p>
    <div class="stack">${q.items.map(i => { const k = picks.indexOf(i.id); return html`<button key=${i.id} type="button" disabled=${i.own} class=${'quip-opt ' + (k >= 0 ? 'picked' : '') + (i.own ? ' own' : '')} onClick=${() => toggle(i.id)}><span class="medal">${k >= 0 ? (['🥇', '🥈', '🥉'][k] || (k + 1) + '.') : i.own ? '✍️' : '○'}</span>${i.image ? html`<span style="flex:1"><img src=${i.image} class="draw-thumb" />${i.own ? html`<span class="small muted"> (yours or your team's)</span>` : ''}</span>` : html`<span>${i.text}${i.own ? ' (yours or your team\'s)' : ''}</span>`}</button>`; })}</div>
    <button class="block good mt" disabled=${busy || picks.length !== q.need} onClick=${send}>Lock in my ranking (${picks.length}/${q.need})</button>
    ${err && html`<div class="err center">${err}</div>`}</div>`;
}

function GameResultCard({ s }) {
  const g = s.gameResult, r = s.round; if (!g || g.roundNo !== r.no) return null;
  const id = g.byTeam ? s.me.teamId : s.me.id, me = g.rows.find(x => x.id === id);
  return html`<div class="card center"><div class="tv-sub small muted">Game result</div><h2>${g.name}</h2>
    ${me ? html`<div class="result good">You are #${me.rank}</div><p class="mid mt">+${fmtPts(me.points)} points</p>` : html`<div class="result neutral">No result</div>`}
    <div class="stack mt" style="text-align:left">${g.rows.slice(0, 10).map(x => html`<div class="rank" key=${x.id}><span class="n">${x.rank}</span><span class="grow">${x.name}${x.id === id ? ' ←' : ''}</span><span class="muted" style="margin-right:10px">${x.raw === null ? '' : fmtPts(x.raw) + (g.lower ? ' s' : '')}</span><b style="color:var(--good)">+${fmtPts(x.points)}</b></div>`)}</div></div>`;
}

function Results({ s }) {
  return html`<div><${GameResultCard} s=${s} /><${RoundResults} s=${s} /></div>`;
}

function RoundResults({ s }) {
  const r = s.round, mine = (r.myAnswers || []).filter(a => a.status !== 'received');
  const last = mine.find(a => a.status === 'correct' || a.status === 'scored') || mine[mine.length - 1];
  const guess = r.kind === 'guess' || r.kind === 'stopclock';
  if (r.kind === 'manual') {
    const mine = (r.awards || []).filter(a => a.playerId === s.me.id), team = (r.awards || []).find(a => a.teamId && a.teamId === s.me.teamId);
    const tot = mine.reduce((a, x) => a + x.points, 0);
    return html`<div class="card center"><div class="result neutral">Round complete</div>${mine.length > 0 && html`<p class="mid mt">${tot > 0 ? '+' : ''}${fmtPts(tot)} points for you</p>`}${team && html`<p class="muted">Your team: ${team.points > 0 ? '+' : ''}${fmtPts(team.points)}</p>`}</div>`;
  }
  if (r.kind === 'quip') {
    const rows = [...(r.results || [])].sort((a, b) => (a.rank || 99) - (b.rank || 99)), byId = Object.fromEntries(s.players.map(p => [p.id, p])), me = rows.find(x => x.playerId === s.me.id);
    return html`<div class="card"><div class=${'result ' + (me ? 'good' : 'neutral')}>${me ? (me.votes?.some(Boolean) ? 'Your answer got votes: ' + medals(me.votes) : 'No votes this time 😅') : 'You did not answer'}</div>
      <div class="stack mt">${rows.map(a => html`<div class=${'quip-res ' + (a.playerId === s.me.id ? 'me' : '')} key=${a.playerId}><div class="small muted">${byId[a.playerId]?.name} · ${medals(a.votes)}</div><div>${a.image ? html`<img src=${a.image} class="draw-thumb" />` : a.text}</div></div>`)}</div></div>`;
  }
  if (r.kind === 'majority') {
    const m = (r.results || []).find(x => x.playerId === s.me.id), tot = (r.votes || []).reduce((a, b) => a + b, 0);
    return html`<div class="card center"><div class=${'result ' + (!m ? 'neutral' : m.won ? 'good' : 'bad')}>${!m ? 'No vote' : m.won ? 'You are in the majority! 🎉' : 'Not the majority'}</div>
      ${m?.points > 0 && html`<p class="mid mt">+${fmtPts(m.points)} points</p>`}
      <div class="mt">${r.options.map((o, i) => html`<div class="bar-row" key=${i}><span>${o}</span><i style=${`width:${tot ? (r.votes[i] / tot) * 100 : 0}%;background:${OPT_COLORS[i]}`}></i><b>${r.votes[i]}</b></div>`)}</div></div>`;
  }
  if (r.kind === 'list') {
    const m = (r.results || []).find(x => x.playerId === s.me.id);
    return html`<div class="card center"><div class=${'result ' + (m ? 'good' : 'neutral')}>${m ? `${m.items.filter(i => i.status === 'correct').length} correct` : 'No list sent'}</div>
      ${m?.points > 0 && html`<p class="mid mt">+${fmtPts(m.points)} points</p>`}
      ${m && html`<div class="chips mt" style="justify-content:center">${m.items.map((i, k) => html`<span key=${k} class=${'chip ' + (i.status === 'correct' ? 'ok' : i.status === 'review' ? 'warn' : 'no')}>${i.status === 'correct' ? '✓' : i.status === 'duplicate' ? '=' : i.status === 'review' ? '?' : '✗'} ${i.text}</span>`)}</div>`}
      <p class="mt muted small">Possible answers</p><p class="small">${(r.answerList || []).join(', ')}</p></div>`;
  }
  const good = guess ? !!(last && last.points > 0) : last?.status === 'correct';
  const mineRes = (r.results || []).find(x => x.playerId === s.me.id);
  return html`<div class="card center">
    <div class=${'result ' + (!last ? 'neutral' : good ? 'good' : guess ? 'neutral' : 'bad')}>${!last ? 'No answer' : guess ? (mineRes?.rank ? `You were #${mineRes.rank}` : 'Guess in') : good ? 'Correct! 🎉' : last.status === 'review' ? 'Waiting for the host…' : last.status === 'falsestart' ? 'False start' : 'Not this time'}</div>
    ${last && last.points !== undefined && !(guess && !last.points && !mineRes?.rank) && html`<p class="mid mt">${last.points > 0 ? '+' : ''}${fmtPts(last.points)} points</p>`}
    ${guess && last && html`<p class="muted">${r.kind === 'stopclock' ? 'You stopped at' : 'You guessed'} ${last.text}${mineRes?.diff !== undefined ? ` — off by ${+mineRes.diff.toFixed(3)}` : ''}</p>`}
    ${r.kind !== 'reaction' && html`<p class="mt muted">${r.kind === 'stopclock' ? 'The target was' : 'The answer was'}</p><h2>${r.kind === 'choice' ? r.options[r.correctIndex] : r.answer}${r.kind === 'stopclock' ? ' s' : ''}</h2>`}
    ${r.explanation && html`<p class="muted">${r.explanation}</p>`}
  </div>`;
}

function Final({ s }) {
  const f = s.final; if (!f) return null;
  const won = f.revealed.some(r => r.rank === 1);
  return html`<div class="card center">${won && html`<${Confetti} power=${2} />`}<h2>${won ? '🏆 ' : ''}Final results</h2>${f.drumroll && html`<div class="banner">🥁 And the winner is…</div>`}
    ${s.tiebreak && html`<div class="banner">🍌 Tie-break: banana in the box! <b>${s.tiebreak.starter}</b> starts.</div>`}
    ${f.revealed.length === 0 && html`<p class="muted">The host is about to reveal the results…</p>`}
    ${[...f.revealed].sort((a, b) => a.rank - b.rank).map(r => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${36} /><span class="grow" style="text-align:left">${r.name}</span><span class="sc">${fmtPts(r.score)}</span></div>`)}</div>`;
}

function PlayerApp({ onLeave }) {
  const s = useGame();
  if (!s) return html`<p class="boot">${conn.status === 'denied' ? 'Session not found' : 'Connecting…'}</p>`;
  if (!s.me) return html`<p class="boot">Connecting…</p>`;
  const live = ['playing', 'paused', 'closed', 'revealed'].includes(s.phase) && s.round;
  return html`<div class="wrap nonav">
    <div class="top"><${ConnBadge} /><div class="grow"><b>${s.me.name}</b></div><span class="pill">${s.gameName.slice(0, 18)}</span></div>
    ${conn.status === 'offline' && html`<div class="banner">Reconnecting… your answers are safe.</div>`}
    <${ScoreStrip} s=${s} />
    ${s.phase === 'lobby' && html`<${Lobby} s=${s} />`}
    ${s.phase === 'intro' && s.evening?.current && html`<div class="card center"><div style="font-size:64px">${s.evening.current.icon}</div><h2>${s.evening.current.name}</h2><p>${s.evening.current.rules}</p><p class="muted small">Game ${s.evening.gi + 1} of ${s.evening.total} · ${s.evening.current.rounds} round${s.evening.current.rounds === 1 ? '' : 's'}</p></div>`}
    ${s.practice && html`<div class="banner">🧪 Practice round — no points count. Try your phone!</div>`}
    ${s.phase === 'ready' && html`<div class="card center"><h2>Round ${s.round?.no} is next</h2><p class="muted">Get ready!</p></div>`}
    ${live && ['playing', 'paused'].includes(s.phase) && html`<${Round} s=${s} />`}
    ${live && s.phase === 'closed' && (s.round.kind === 'quip' ? html`<${QuipVote} s=${s} />` : html`<div class="card center"><h2>Time's up</h2><p class="muted">Waiting for the host to reveal the answer…</p></div>`)}
    ${live && s.phase === 'revealed' && html`<${Results} s=${s} />`}
    ${s.phase === 'ended' && html`<${Final} s=${s} />`}
    <${Board} s=${s} />
  </div>`;
}

function Root() {
  const [sess, setSess] = useState(saved());
  const started = useRef(false);
  useEffect(() => {
    if (sess && !started.current) { started.current = true; connect({ role: 'player', playerId: sess.playerId, secret: sess.secret }, () => { localStorage.removeItem(KEY); started.current = false; setSess(null); }); }
  }, [sess]);
  if (!sess) return html`<${Join} onJoined=${d => { setSess(d); }} />`;
  return html`<${PlayerApp} />`;
}
export function start() { render(html`<${Root} />`, document.getElementById('app')); }
