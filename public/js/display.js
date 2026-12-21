import { ruleText } from './draw.js';
import { html, render, useState, useEffect, connect, conn, useGame, Avatar, TimerBar, AfterFlash, Media, clock, useTick, fmtPts, medals, Confetti, CountUp, sfxDing, sfxFanfare, sfxDrumroll, rankPlayers, rankTeams, OPT_COLORS, OPT_SHAPES, soundUnlocked, StopClock } from './lib.js';

function Lobby({ s }) {
  const info = s.info;
  const byTeam = s.settings.teamsEnabled && s.teams.length > 0;
  return html`<div class="tv-main">
    <div class="tv-title">${s.gameName}</div>
    ${!s.settings.lobbyLocked && info && html`<div class="row" style="gap:3vw;justify-content:center">
      <img class="tv-qr" src=${'/api/qr.png?u=' + encodeURIComponent(info.joinUrl)} alt="" />
      <div style="text-align:left"><div class="tv-sub">Scan to join</div><div class="tv-prompt" style="font-size:clamp(20px,3vw,52px)">${info.base.replace('http://', '')}</div>${info.code && html`<div class="tv-sub">Code <b style="color:#fff">${info.code}</b></div>`}</div></div>`}
    ${s.settings.lobbyLocked && html`<div class="tv-sub">Lobby locked — game starting soon</div>`}
    ${byTeam ? html`<div class="row" style="gap:3vw;align-items:flex-start;flex-wrap:wrap;justify-content:center">${s.teams.map(t => html`<div key=${t.id}><div class="tv-sub" style=${'color:' + t.color}>${t.name}</div><div class="tv-players" style="max-width:40vw">${s.players.filter(p => p.teamId === t.id).map(p => html`<div class="tv-pl" key=${p.id}><${Avatar} p=${p} size=${72} />${p.name}</div>`)}</div></div>`)}</div>
      ${s.players.some(p => !p.teamId) && html`<div class="tv-players">${s.players.filter(p => !p.teamId).map(p => html`<div class="tv-pl" key=${p.id}><${Avatar} p=${p} size=${72} />${p.name}</div>`)}</div>`}`
      : html`<div class="tv-players">${s.players.map(p => html`<div class="tv-pl" key=${p.id}><${Avatar} p=${p} size=${96} />${p.name}</div>`)}</div>`}
  </div>`;
}

function Board({ s }) {
  const byTeam = s.settings.teamsEnabled && s.teams.some(t => t.score !== undefined);
  const rows = byTeam ? rankTeams(s) : rankPlayers(s);
  return html`<div class="tv-main"><div class="tv-title">Scoreboard</div><div class="tv-board">
    ${rows.slice(0, 10).map((r, i) => html`<div class="rank" key=${r.id}><span class="n">${i + 1}</span><${Avatar} p=${r} size=${64} /><span class="grow">${r.name}</span><span class="sc">${fmtPts(r.score)}</span></div>`)}</div></div>`;
}

function Playing({ s }) {
  const r = s.round; useTick(100);
  const c = clock(r);
  const total = s.players.length, done = r.answeredIds.length;
  if (r.kind === 'reaction') {
    const go = !!r.zeroAt && c.countdown === 0;
    return html`<div class=${'tv-go ' + (c.countdown > 0 ? 'wait' : go ? 'go' : 'wait')}>${c.countdown > 0 ? Math.ceil(c.countdown / 1000) : go ? 'GO!' : 'WAIT…'}</div>
      <div class="tv-main"></div><div class="tv-sub" style="position:fixed;bottom:3vh;left:0;right:0;text-align:center;z-index:11">${done}/${total} reacted</div>`;
  }
  if (r.kind === 'manual') return html`<div class="tv-main"><div class="tv-sub">Live game</div>${r.mediaUrl && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} className="tv-media" />`}<div class="tv-prompt">${r.prompt || 'Get ready!'}</div>${s.phase === 'paused' && html`<div class="tv-title" style="color:var(--warn)">⏸ Paused</div>`}</div>`;
  if (r.kind === 'stopclock') return html`<div class="tv-main">${r.gameName && html`<div class="tv-sub">${r.gameName}</div>`}<${StopClock} round=${r} big=${true} />
    ${s.phase === 'paused' && html`<div class="tv-title" style="color:var(--warn)">⏸ Paused</div>`}
    <div class="tv-players">${s.players.map(p => html`<div class="tv-pl" key=${p.id} style=${'font-size:clamp(12px,1.4vw,24px)' + (r.answeredIds.includes(p.id) ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${44} />${p.name}${r.answeredIds.includes(p.id) ? ' ⏹' : ''}</div>`)}</div></div>`;
  return html`<div class="tv-main">
    ${r.mediaUrl && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} className="tv-media" reversible=${true} />`}
    ${r.spotify && html`<div class="tv-title">🎵</div>`}
    ${r.mediaType === 'audio' && html`<${Media} round=${r} phase=${s.phase} reversible=${true} /><div class="tv-title">${r.reverse ? '⏪' : '🎵'}</div>`}
    ${r.prompt && html`<${AfterFlash} round=${r} phase=${s.phase}><div class="tv-prompt">${r.prompt}</div><//>`}
    ${r.kind === 'quip' && html`<div class="tv-sub">${r.draw ? '🎨 Draw it on your phone!' + (r.drawRule ? ' · ' + ruleText(r.drawRule) : '') : 'Write your funniest answer on your phone!'}</div>`}
    ${r.kind === 'list' && r.listSize && html`<div class="tv-sub">${r.listSize} correct answers exist — write them down on your phone!</div>`}
    ${(r.kind === 'choice' || r.kind === 'majority') && html`<div class="tv-opts">${r.options.map((o, i) => html`<div style=${'background:' + OPT_COLORS[i]}>${OPT_SHAPES[i]}  ${o}</div>`)}</div>`}
    <div style="width:min(900px,80vw)"><${TimerBar} round=${r} /></div>
    ${s.phase === 'paused' && html`<div class="tv-title" style="color:var(--warn)">⏸ Paused</div>`}
    <div class="tv-players">${s.players.map(p => html`<div class=${'tv-pl ' + (r.answeredIds.includes(p.id) ? 'done' : '')} key=${p.id} style=${'font-size:clamp(12px,1.4vw,24px)' + (r.answeredIds.includes(p.id) ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${44} />${p.name}</div>`)}</div>
  </div>`;
}

function Revealed({ s }) {
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), tById = Object.fromEntries(s.teams.map(t => [t.id, t]));
  if (s.gameResult && s.gameResult.shown && s.gameResult.roundNo === r.no) {
    const g = s.gameResult;
    return html`<div class="tv-main"><div class="tv-sub">Game result</div><div class="tv-title">${g.name}</div>
      <div class="tv-board">${g.rows.slice(0, 10).map(x => html`<div class="rank" key=${x.id} style="font-size:clamp(18px,2.6vw,44px)"><span class="n">${x.rank}</span><${Avatar} p=${x} size=${56} /><span class="grow">${x.name}</span><span class="muted" style="margin-right:2vw">${x.raw === null ? '' : fmtPts(x.raw) + (g.lower ? ' s' : '')}</span><span class="sc" style="color:var(--good)">+${fmtPts(x.points)}</span></div>`)}</div></div>`;
  }
  if (r.kind === 'manual') {
    const aw = [...(r.awards || [])].sort((a, b) => b.points - a.points);
    return html`<div class="tv-main"><div class="tv-sub">Round complete</div><div class="tv-title">${r.title}</div>
      ${aw.length > 0 && html`<div class="tv-board">${aw.slice(0, 8).map((a, i) => { const x = a.playerId ? byId[a.playerId] : tById[a.teamId]; return html`<div class="rank" key=${i} style="font-size:clamp(18px,2.6vw,44px)"><${Avatar} p=${x} size=${56} /><span class="grow">${x?.name}</span><span class="sc" style=${'color:' + (a.points >= 0 ? 'var(--good)' : 'var(--bad)')}>${a.points > 0 ? '+' : ''}${fmtPts(a.points)}</span></div>`; })}</div>`}</div>`;
  }
  if (r.kind === 'quip') {
    const rows = [...(r.results || [])].sort((a, b) => (a.rank || 99) - (b.rank || 99));
    return html`<div class="tv-main"><div class="tv-sub">${r.prompt}</div><div class="tv-title">${r.draw ? 'The best drawings' : 'The funniest answers'}</div>
      <div class="tv-board" style="max-height:62vh;overflow:hidden">${rows.slice(0, 7).map(a => html`<div class="rank" key=${a.playerId} style="font-size:clamp(16px,2.1vw,34px);padding:.6vh 0"><span class="n">${a.rank}</span><${Avatar} p=${byId[a.playerId]} size=${48} />
        <span class="grow"><b>${byId[a.playerId]?.name}</b>${a.image ? html`<img src=${a.image} class="draw-row" />` : html`<div class="quip-text">“${a.text}”</div>`}</span><span style="margin-right:1.5vw">${medals(a.votes)}</span>${a.points !== undefined && html`<span class="sc" style="color:var(--good)">+${fmtPts(a.points)}</span>`}</div>`)}</div></div>`;
  }
  if (r.kind === 'majority') {
    const tot = (r.votes || []).reduce((a, b) => a + b, 0), top = Math.max(0, ...(r.votes || []));
    return html`<div class="tv-main"><div class="tv-sub">Secret majority — the results</div><div class="tv-prompt">${r.prompt}</div>
      <div class="tv-votes">${r.options.map((o, i) => html`<div class=${'vrow ' + (r.votes[i] === top && top > 0 ? 'win' : '')} key=${i}><span class="vl">${OPT_SHAPES[i]} ${o}</span><span class="vb"><i style=${`width:${tot ? (r.votes[i] / tot) * 100 : 0}%;background:${OPT_COLORS[i]}`}></i></span><b>${r.votes[i]}</b></div>`)}</div>
      <div class="tv-players">${r.results.filter(a => a.won).map(a => html`<div class="tv-pl" key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${56} />${byId[a.playerId]?.name} ✓</div>`)}</div></div>`;
  }
  if (r.kind === 'list') {
    const rows = [...r.results].map(a => ({ ...a, n: (a.items || []).filter(i => i.status === 'correct').length })).sort((a, b) => b.n - a.n);
    return html`<div class="tv-main"><div class="tv-sub">Possible answers</div><div class="tv-prompt" style="font-size:clamp(14px,1.8vw,30px)">${(r.answerList || []).join(' · ')}</div>
      <div class="tv-board" style=${"max-height:55vh;overflow:hidden;" + (rows.length > 6 ? "columns:2;column-gap:4vw" : "")}>${rows.map(a => html`<div class="rank" key=${a.playerId} style="font-size:clamp(16px,2.2vw,36px)"><${Avatar} p=${byId[a.playerId]} size=${44} /><span class="grow">${byId[a.playerId]?.name}</span><span>${a.n} ✓</span></div>`)}</div></div>`;
  }
  const guess = r.kind === 'guess' || r.kind === 'stopclock';
  const results = [...r.results, ...s.players.filter(p => !r.results.some(x => x.playerId === p.id)).map(p => ({ playerId: p.id, text: 'no answer', status: 'none', elapsedMs: 1e12 }))];
  const rows = [...results].sort((a, b) => guess ? (a.rank || 99) - (b.rank || 99) : (a.status === 'correct' ? 0 : 1) - (b.status === 'correct' ? 0 : 1) || a.elapsedMs - b.elapsedMs);
  return html`<div class="tv-main">
    ${r.kind !== 'reaction' && html`<div class="tv-sub">${r.kind === 'stopclock' ? 'The target' : 'The answer'}</div><div class="tv-title" style="color:var(--good)">${r.kind === 'choice' ? r.options[r.correctIndex] : r.answer}${r.kind === 'stopclock' ? ' s' : ''}</div>`}
    ${r.kind === 'choice' && html`<div class="tv-opts">${r.options.map((o, i) => html`<div class=${i === r.correctIndex ? 'ok' : 'dim'} style=${'background:' + OPT_COLORS[i]}>${OPT_SHAPES[i]}  ${o}</div>`)}</div>`}
    ${r.explanation && html`<div class="tv-sub">${r.explanation}</div>`}
    <div class="tv-board" style=${"max-height:62vh;overflow:hidden;" + (rows.length > 6 ? "columns:2;column-gap:4vw" : "")}>${rows.map(a => html`<div class="rank" key=${a.playerId} style=${'font-size:clamp(16px,2.2vw,36px);padding:.6vh 0'}>
      <${Avatar} p=${byId[a.playerId]} size=${44} /><span class="grow">${byId[a.playerId]?.name}</span>
      <span class="muted" style="margin-right:2vw">${a.text || ''}</span><span style=${'min-width:3.5em;text-align:right;color:' + (a.status === 'correct' || a.status === 'scored' ? 'var(--good)' : 'var(--bad)')}>${guess ? '#' + a.rank + (a.points ? '  +' + fmtPts(a.points) : '') : a.status === 'correct' ? (a.points !== undefined ? '+' + fmtPts(a.points) : '✓') : a.status === 'review' ? '…' : '✗'}</span></div>`)}</div>
  </div>`;
}

function QuipTV({ s }) {
  const r = s.round, q = r.quip, items = q.items, last = items[items.length - 1];
  if (q.stage === 'show') return html`<div class="tv-main"><div class="tv-sub">${r.prompt}</div>
    ${last ? (last.image ? html`<img key=${last.id} src=${last.image} class="draw-tv" />` : html`<div class="quip-big" key=${last.id}>“${last.text}”</div>`) : html`<div class="tv-title">Get ready…</div>`}
    <div class="tv-sub">${r.draw ? 'Drawing' : 'Answer'} ${q.shown} of ${q.total}</div>
    ${!r.draw && html`<div class="quip-chips">${items.slice(0, -1).map(i => html`<span key=${i.id}>${i.text}</span>`)}</div>`}</div>`;
  return html`<div class="tv-main"><div class="tv-sub">${r.prompt}</div><div class="tv-title">🗳 Vote on your phones!</div>
    ${r.draw ? html`<div class="draw-grid">${items.map(i => html`<img key=${i.id} src=${i.image} />`)}</div>` : html`<div class="quip-grid">${items.map(i => html`<div key=${i.id}>${i.text}</div>`)}</div>`}
    <div class="tv-sub">${q.votedIds.length} of ${s.players.length} have voted</div></div>`;
}

function Final({ s }) {
  const f = s.final; if (!f) return null;
  const shown = [...f.revealed].sort((a, b) => a.rank - b.rank), top = shown[0], MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };
  useEffect(() => { if (f.drumroll) sfxDrumroll(5); }, [f.drumroll]);
  useEffect(() => { if (!top || f.drumroll) return; if (top.rank === 1) sfxFanfare(3); else if (top.rank === 2) sfxFanfare(2); else if (top.rank === 3) sfxFanfare(1); else sfxDing(); }, [top?.id, f.drumroll]);
  const rest = (list, dim, small) => html`<div class=${'rest ' + (list.length > 5 || small ? 'two' : '') + (dim ? ' dim' : '') + (small ? ' small' : '')}>${list.map(r => html`<div class="rest-row" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${40} /><span class="grow">${r.name}</span><b>${fmtPts(r.score)}</b></div>`)}</div>`;
  if (!top && !f.drumroll) return html`<div class="tv-main"><div class="trophy">🏆</div><div class="tv-title">The final results</div><div class="tv-sub pulse">Who will it be…?</div></div>`;
  if (f.drumroll) return html`<div class="tv-main drum"><div class="tv-sub">And the winner is…</div><div class="drum-box"><span>🥁</span><span>🥁</span><span>🥁</span></div>${rest(shown, true)}</div>`;
  const r = top.rank, big = r === 1;
  return html`<div class=${'tv-main ceremony c' + Math.min(r, 4)}>
    ${r <= 3 && html`<${Confetti} key=${top.id} power=${4 - r} />`}${big && html`<div class="rays"></div>`}
    <div class="spot" key=${top.id}>
      ${big && html`<div class="trophy bounce">🏆</div>`}
      <div class="spot-place">${MEDAL[r] && !big ? MEDAL[r] + ' ' : ''}${big ? 'WINNER' : r + (r === 2 ? 'nd' : r === 3 ? 'rd' : 'th') + ' place'}</div>
      <${Avatar} p=${top} size=${big ? 150 : r <= 3 ? 170 : 120} ring=${top.color} />
      <div class="spot-name">${top.name}</div>
      <div class="spot-pts"><${CountUp} to=${top.score} /> <small>points</small></div>
      ${big && f.topTied && html`<div class="tv-sub" style="color:var(--warn)">🍌 Tie for first! ${s.tiebreak ? html`Banana in the box — <b style="color:#fff">${s.tiebreak.starter}</b> starts` : 'Banana in the box decides'}</div>`}
    </div>
    ${shown.length > 1 && rest(shown.slice(1), false, big)}</div>`;
}

function Display() {
  const s = useGame();
  const [, setSnd] = useState(0);
  useEffect(() => { document.body.classList.add('tv'); const f = () => setSnd(x => x + 1); addEventListener('pointerdown', f, { once: true }); }, []);
  if (!s) return html`<p class="boot">Connecting to the game…</p>`;
  const showBoard = s.settings.showTotals && !['playing', 'paused', 'ended', 'intro'].includes(s.phase);
  return html`<div class="tv-stage">
    <div class="tv-head"><b>GAME NIGHT</b>${s.practice && html`<span class="practice-pill">🧪 PRACTICE — no points count</span>`}<span>${s.gameName}</span><span class="grow"></span>${s.roundNo > 0 && html`<span>Round ${s.roundNo}</span>`}<span class=${'dot ' + conn.status}></span></div>
    ${showBoard ? html`<${Board} s=${s} />`
      : s.phase === 'lobby' ? html`<${Lobby} s=${s} />`
      : s.phase === 'intro' && s.evening?.current ? html`<div class="tv-main"><div class="tv-sub">Game ${s.evening.gi + 1} of ${s.evening.total}</div><div style="font-size:14vh;line-height:1">${s.evening.current.icon}</div><div class="tv-title">${s.evening.current.name}</div><div class="tv-prompt" style="font-size:clamp(18px,2.6vw,46px);max-width:70vw">${s.evening.current.rules}</div><div class="tv-sub">${s.evening.current.rounds} round${s.evening.current.rounds === 1 ? '' : 's'}</div></div>`
      : s.phase === 'ready' ? html`<div class="tv-main"><div class="tv-sub">Up next</div><div class="tv-title">Round ${s.round?.no}</div><div class="tv-sub">${({ text: 'Type your answer', quip: 'Write the funniest answer', choice: 'Pick the right answer', reaction: 'Tap as fast as you can', guess: 'Guess the number — closest wins', manual: 'A live game!', majority: 'Choose secretly — only the majority scores', list: 'Write down as many as you can', stopclock: 'Stop the clock at the target time' })[s.round?.kind]}</div></div>`
      : ['playing', 'paused'].includes(s.phase) ? html`<${Playing} s=${s} />`
      : s.phase === 'closed' ? (s.round?.kind === 'quip' && s.round.quip ? html`<${QuipTV} s=${s} />` : html`<div class="tv-main"><div class="tv-title">Time's up!</div><div class="tv-sub">Checking the answers…</div></div>`)
      : s.phase === 'revealed' ? html`<${Revealed} s=${s} />`
      : s.phase === 'ended' ? html`<${Final} s=${s} />` : null}
    ${!soundUnlocked() && html`<div class="tv-sound">Click once anywhere to enable sound</div>`}
  </div>`;
}
export function start() { connect({ role: 'display' }); render(html`<${Display} />`, document.getElementById('app')); }
