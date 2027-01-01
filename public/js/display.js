import { T3 } from './scenes-kit.js';
import { JourneyTV, Say } from './journey.js';
import { GuideTV, SceneTV, Worth, hasScene } from './intro.js';
import { SummitTV } from './summit.js';
import { Explain, AnyLang } from './about.js';
import { ruleText } from './draw.js';
import { EmojiRow, Scramble, quipWin, screenText, Extras, EXTRA, exName, unitOf, html, render, offBy, nightName, useState, useEffect, useRef, connect, conn, useGame, Avatar, TimerBar, AfterFlash, Hold, Media, clock, useTick, fmtPts, medals, Confetti, CountUp, sounds, rankPlayers, rankTeams, OPT_COLORS, optStyle, Doodle, yearText, EVENT_MS, now, OPT_SHAPES, Shape, optClass, soundUnlocked, StopClock, Fit, taskText, gameHue, revealStage, hasSuspense, AWARDS, tt, RoundTable } from './lib.js';
import { Outline, Letters } from './map.js';
import { BluffTV, BluffVoteTV, BluffReveal } from './bluff.js';
import { HiloTV } from './hilo.js';
import { CAMP, CampTV, CampResultTV } from './camp-games.js';
import { PartyTV, PartyReadyTV, PartyResultTV, PartySound } from './party.js';
import { FinalTable } from './finaltable.js';
import { FinaleTV, Crown, DUEL, NAME as FINALE } from './finale.js';
import { Decor } from './looks.js';
import { w3 } from './w3.js';
import { PinTV, PinReveal, CardsTV, Fill, HiloResultTV } from './newgames.js';
import { makeDirector, probeSound, setOutput, hasOutput } from './sounds.js';

// In the lobby everybody stands there as a figure of the journey; without the paper world as a face
function Face({ p, no, size }) { const [, go] = useState(0); useEffect(() => { if (w3.Figure) return undefined; const id = setInterval(() => { if (w3.Figure) { clearInterval(id); go(1); } }, 200); return () => clearInterval(id); }, []); return w3.Figure ? html`<${w3.Figure} p=${p} no=${no} />` : html`<${Avatar} p=${p} size=${size} />`; }

function Lobby({ s }) {
  const info = s.info;
  const byTeam = s.settings.teamsEnabled && s.teams.length > 0;
  return html`<div class="tv-main">
    <div class="tv-title">${nightName(s.gameName)}</div>
    ${!s.settings.lobbyLocked && info && s.settings.wifi && html`<div class="tv-codes">
      <div><div class="tv-sub"><b class="hi">1</b> <span>Get on the Wi-Fi</span></div><img class="tv-qr" src=${'/api/wifi.png?v=' + s.settings.wifi.v} alt="" /><div class="tv-code">${s.settings.wifi.name}</div></div>
      <div><div class="tv-sub"><b class="hi">2</b> <span>Join the game</span></div><img class="tv-qr" src=${'/api/qr.png?u=' + encodeURIComponent(info.joinUrl)} alt="" /><div class="tv-code">${info.base.replace('http://', '')}${info.code ? ' · ' + info.code : ''}</div></div></div>`}
    ${!s.settings.lobbyLocked && info && !s.settings.wifi && html`<div class="row" style="gap:3vw;justify-content:center">
      <img class="tv-qr" src=${'/api/qr.png?u=' + encodeURIComponent(info.joinUrl)} alt="" />
      <div style="text-align:left"><div class="tv-sub">Scan to join</div><div class="tv-prompt" style="font-size:clamp(20px,3vw,52px)">${info.base.replace('http://', '')}</div>${info.code && html`<div class="tv-sub">Code <b class="hi">${info.code}</b></div>`}</div></div>`}
    ${s.settings.lobbyLocked && html`<div class="tv-sub">Lobby locked — game starting soon</div>`}
    ${byTeam ? html`<div class="row" style="gap:3vw;align-items:flex-start;flex-wrap:wrap;justify-content:center">${s.teams.map(t => html`<div key=${t.id}><div class="tv-sub" style=${'color:' + t.color}>${t.name}</div><div class="tv-players lob" style="max-width:40vw">${s.players.filter(p => p.teamId === t.id).map(p => html`<div class="tv-pl" key=${p.id}><${Face} p=${p} no=${s.players.indexOf(p)} size=${72} /><span class="nm">${p.name}</span></div>`)}</div></div>`)}</div>
      ${s.players.some(p => !p.teamId) && html`<div class="tv-players lob">${s.players.filter(p => !p.teamId).map(p => html`<div class="tv-pl" key=${p.id}><${Face} p=${p} no=${s.players.indexOf(p)} size=${72} /><span class="nm">${p.name}</span></div>`)}</div>`}`
      : html`<div class="tv-players lob">${s.players.map(p => html`<div class="tv-pl" key=${p.id}><${Face} p=${p} no=${s.players.indexOf(p)} size=${96} /><span class="nm">${p.name}</span></div>`)}</div>`}
  </div>`;
}

// Scoreboard that starts with the places from last time and then moves everybody to the new place.
let lastBoard = new Map();
function Board({ s }) {
  const byTeam = s.settings.teamsEnabled && s.teams.some(t => t.score !== undefined), rows = byTeam ? rankTeams(s) : rankPlayers(s);
  const before = useRef(new Map(lastBoard)), [moved, setMoved] = useState(false);
  const changed = rows.some((r, i) => before.current.has(r.id) && (before.current.get(r.id).i !== i || before.current.get(r.id).score !== r.score));
  useEffect(() => { const t = setTimeout(() => { setMoved(true); if (changed) sounds.climb(); }, changed ? 1300 : 0); return () => clearTimeout(t); }, []);
  useEffect(() => { if (moved || !changed) lastBoard = new Map(rows.map((r, i) => [r.id, { i, score: r.score }])); });
  const h = Math.min(11, 68 / Math.max(1, rows.length));   // row height in % of the screen height
  return html`<div class="tv-main"><div class="tv-title small">Scoreboard</div><div class="board-move" style=${`height:${h * rows.length}vh;--h:${h}vh`}>
    ${[...rows].map((r, i) => ({ r, i })).sort((x, y) => (x.r.id < y.r.id ? -1 : 1)).map(({ r, i }) => { const o = before.current.get(r.id), old = !moved && o, pos = old ? o.i : i, up = o ? o.i - i : 0;
      return html`<div class=${'brow' + (moved && up > 0 ? ' up' : '') + (pos === 0 ? ' lead' : '')} key=${r.id} style=${`transform:translateY(${pos * 100}%)`}><span class="n">${old ? '' : r.rank}</span><${Avatar} p=${r} size=${Math.round(innerHeight * h / 100 * 0.78)} /><span class="grow">${r.name}</span>${moved && up !== 0 && html`<span class=${'mv ' + (up > 0 ? 'pos' : 'neg')}>${up > 0 ? '▲' : '▼'} ${Math.abs(up)}</span>`}<span class="sc">${fmtPts(old ? o.score : r.score)}</span></div>`; })}</div></div>`;
}

// The question itself, inside the frame of the look; long ones get plain letters
const EMOJI = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\s]+$/u;
const askClass = r => 'tv-prompt ask' + (EMOJI.test(r.prompt) ? ' emo' : r.gameId === 'game-anagram' ? ' mid plain' : r.prompt.length > 95 ? ' long' : r.prompt.length > 48 ? ' mid' : '');
function Playing({ s }) {
  const r = s.round; useTick(100);
  const c = clock(r);
  const total = s.players.length, done = r.answeredIds.length;
  if (r.kind === 'reaction') {
    const go = !!r.zeroAt && c.countdown === 0;
    return html`<div class=${'tv-go ' + (c.countdown > 0 ? 'wait' : go ? 'go' : 'wait')}>${c.countdown > 0 ? Math.ceil(c.countdown / 1000) : go ? 'GO!' : 'WAIT…'}</div>
      <div class="tv-main"></div><div class="tv-sub" style="position:fixed;bottom:3vh;left:0;right:0;text-align:center;z-index:11">${done}/${total} reacted</div>`;
  }
  if (r.kind === 'pin') return html`<${PinTV} s=${s} />`;
  if (CAMP.includes(r.party?.game)) return html`<${CampTV} s=${s} />`;
  if (r.party) return html`<${PartyTV} s=${s} />`;
  if (r.kind === 'bluff') return html`<${BluffTV} s=${s} />`;
  if (r.hilo) return html`<${HiloTV} s=${s} />`;
  if (r.kind === 'manual') return html`<div class="tv-main"><div class="tv-sub">Live game</div>${r.mediaUrl && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} className="tv-media" />`}<div class="tv-prompt">${r.prompt || 'Get ready!'}</div></div>`;
  if (r.kind === 'stopclock') return html`<div class="tv-main">${r.gameName && html`<div class="tv-sub">${r.gameName}</div>`}<${StopClock} round=${r} big=${true} />
    
    <div class="tv-players">${s.players.map(p => html`<div class="tv-pl" key=${p.id} style=${'font-size:clamp(12px,1.4vw,24px)' + (r.answeredIds.includes(p.id) ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${44} />${p.name}${r.answeredIds.includes(p.id) ? ' ⏹' : ''}</div>`)}</div></div>`;
  return html`<div class=${'tv-main' + (r.mediaType === 'doodle' || (r.revealStyle && r.kind === 'choice') ? ' doodle-play' + (r.mediaType === 'doodle' ? '' : ' pic-play') : ' std' + (r.mediaUrl && r.mediaType !== 'audio' ? ' med' : ''))}>
    ${r.mediaUrl && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} className=${'tv-media' + (r.flashSec ? ' blink-media' : '')} reversible=${true} />`}${r.flashSec > 0 && c.countdown <= 0 && c.sinceStart < r.flashSec * 1000 ? html`<div class="blink-bar"><i style=${`width:${100 - c.sinceStart / r.flashSec / 10}%`}></i></div>` : ''}
    ${r.spotify && html`<div class="tv-title">🎵</div>`}
    ${r.mediaType === 'audio' && html`<${Media} round=${r} phase=${s.phase} reversible=${true} /><div class="tv-title">${r.reverse ? '⏪' : r.gameId === 'game-sound' ? html`<span class="listen"><i></i><i></i><i></i>👂</span>` : '🎵'}</div>`}
    ${r.letters && r.gameId !== 'game-anagram' && html`<${Letters} round=${r} />`}
    ${r.hearing && c.countdown <= 0 && html`<div class="tv-prompt ask">🎧 <span>${tt('Listen!')}</span></div><div class="tv-task">${tt('You can already write your answer.')}</div>`}
    ${r.gameId === 'game-emoji' && c.countdown <= 0 ? html`<${EmojiRow} round=${r} live=${true} />` : ''}${r.gameId === 'game-anagram' && html`<${Scramble} round=${r} />`}
    ${r.nasty && html`<div class="tv-sub hi nasty">😈 ${T3('Last question. This one is nasty.', 'Letzte Frage. Die ist gemein.', 'Sista frågan. Den är elak.')}</div>`}
    ${r.prompt && !r.cards && !r.letters && !['game-emoji', 'game-anagram'].includes(r.gameId) && html`<${AfterFlash} round=${r} phase=${s.phase}><div class=${askClass(r)}>${r.prompt}</div><//>`}
    ${r.cards && html`<${CardsTV} r=${r} /><div class="tv-sub">${tt('✍️ Write your funniest words on your phone!')}</div>`}
    ${r.kind === 'quip' && !r.cards && html`<div class="tv-sub">${r.draw ? html`🎨 <span>Draw it on your phone!</span>${r.drawRule ? ' · ' + ruleText(r.drawRule) : ''}` : 'Write your funniest answer on your phone!'}</div>`}
    ${(r.kind === 'choice' || r.kind === 'majority') && html`<div class=${'tv-opts' + optClass(r)}>${r.options.map((o, i) => html`<div class=${r.gameId === 'game-intruder' && !clock(r).reading && clock(r).sinceStart < i * 1100 ? 'later' : r.gameId === 'game-intruder' ? 'come' : ''} style=${optStyle(r, i)}><${Shape} i=${i} /> <span class="ot">${o}</span></div>`)}</div>`}
    ${r.kind === 'order' && html`<div class="tl-mix">${r.options.map((o, i) => html`<div key=${i} style=${'--c:' + OPT_COLORS[i % 6]}>${o}</div>`)}</div>`}
    ${r.kind !== 'quip' && !r.hearing && !r.flashSec && taskText(r) && html`<${AfterFlash} round=${r} phase=${s.phase}><div class=${'tv-task' + (r.prompt && !/[a-z]{3}/i.test(r.prompt) ? ' big' : '')}>${tt(taskText(r))}</div><//>`}
    <div class="tv-time"><${TimerBar} round=${r} /></div>
    
    <div class=${'tv-players desks' + (s.players.length > 8 ? ' many' : '')}>${s.players.map(p => html`<div class=${'tv-pl ' + (r.answeredIds.includes(p.id) ? 'done' : '')} key=${p.id} style=${'font-size:clamp(12px,1.4vw,24px)' + (r.answeredIds.includes(p.id) ? '' : ';opacity:.55')}><${Avatar} p=${p} size=${44} /><span class="nm">${p.name}</span></div>`)}</div>
  </div>`;
}

const two = n => (n > 6 ? { class: 'tv-board two', style: `grid-template-rows:repeat(${Math.ceil(n / 2)},auto)` } : { class: 'tv-board' });   // many rows: two columns, read from top to bottom
function Revealed({ s }) {
  const g0 = s.gameResult; useEffect(() => { if (!hasSuspense(s.round) && !['order', 'reaction', 'pin', 'bluff', 'party'].includes(s.round.kind) && !(g0?.shown && g0.roundNo === s.round.no)) sounds.reveal(); }, [s.round.id]);
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), tById = Object.fromEntries(s.teams.map(t => [t.id, t]));
  if (s.gameResult && s.gameResult.shown && s.gameResult.roundNo === r.no) {
    const g = s.gameResult;
    return html`<div class="tv-main table-in"><div class="tv-sub">Game result</div><div class="tv-title">${g.name}</div>
      <div ...${two(g.rows.length)}>${g.rows.map(x => html`<div class="rank" key=${x.id} style="font-size:clamp(18px,2.6vw,44px)"><span class="n">${x.rank}</span><${Avatar} p=${x} size=${56} /><span class="grow">${x.name}</span>${(g.extra || []).filter(q => q.id === x.id).map(q => html`<span class="streak" style="margin-right:1.5vw">${EXTRA[q.x]} ${exName(q.x)} +${q.p}</span>`)}<span class="muted" style="margin-right:2vw">${x.raw === null || !g.byPlace ? '' : fmtPts(x.raw) + (g.lower ? ' s' : '')}</span><span class="sc" style="color:var(--good)">+${fmtPts(x.points)}</span></div>`)}</div></div>`;
  }
  if (r.kind === 'manual') {
    const aw = [...(r.awards || [])].sort((a, b) => b.points - a.points);
    return html`<div class="tv-main"><div class="tv-sub">Round complete</div><div class="tv-title">${r.gameName || r.title}</div>
      ${aw.length > 0 && html`<div ...${two(aw.length)}>${aw.map((a, i) => { const x = a.playerId ? byId[a.playerId] : tById[a.teamId]; return html`<div class="rank" key=${i} style="font-size:clamp(18px,2.6vw,44px)"><${Avatar} p=${x} size=${56} /><span class="grow">${x?.name}</span><span class="sc" style=${'color:' + (a.points >= 0 ? 'var(--good)' : 'var(--bad)')}>${a.points > 0 ? '+' : ''}${fmtPts(a.points)}</span></div>`; })}</div>`}</div>`;
  }
  if (r.bluff) return html`<${BluffReveal} key=${r.id} s=${s} />`;
  if (r.kind === 'quip') return html`<${QuipReveal} key=${r.id} s=${s} />`;
  if (r.kind === 'majority') {
    const tot = (r.votes || []).reduce((a, b) => a + b, 0), top = Math.max(0, ...(r.votes || []));
    return html`<div class="tv-main"><${RoundTable} s=${s} /><div class=${askClass(r)}>${r.prompt}</div>
      <div class="tv-votes who">${r.options.map((o, i) => html`<div class=${'vrow ' + (r.votes[i] === top && top > 0 ? 'win' : '')} key=${i}><span class="vl"><${Shape} i=${i} /> ${o}</span><span class="vb"><i style=${`width:${tot ? (r.votes[i] / tot) * 100 : 0}%;background:${OPT_COLORS[i]}`}></i></span><b>${r.votes[i]}</b><span class="faces">${r.results.filter(a => a.optionIndex === i).map(a => html`<span class="fc" key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${38} /><small>${byId[a.playerId]?.name}</small></span>`)}</span></div>`)}</div></div>`;
  }
  if (r.kind === 'list') {
    const rows = [...r.results].map(a => ({ ...a, n: (a.items || []).filter(i => i.status === 'correct').length })).sort((a, b) => b.n - a.n);
    const say = new Map(); for (const a of rows) for (const i of a.items || []) if (i.status === 'correct') { const k = String(i.k ?? i.text).toLowerCase(); say.set(k, [...(say.get(k) || []), { a, i }]); } const solo = s.players.length > 1 ? [...say.values()].filter(v => v.length === 1).map(v => v[0]).slice(0, 3) : [];   // what only one of them knew
    return html`<div class="tv-main"><${RoundTable} s=${s} />${solo.length > 0 && html`<div class="tv-sub hi solo">💎 ${solo.map(({ a, i }) => `${T3('Only', 'Nur', 'Bara')} ${byId[a.playerId]?.name}: ${i.text}`).join(' · ')}</div>`}<div class="tv-sub">Possible answers</div><div class="tv-prompt" style=${'font-size:' + ((r.answerList || []).length > 40 ? 'clamp(12px,1.3vw,22px)' : 'clamp(14px,1.8vw,30px)')}>${(r.answerList || []).join(' · ')}</div>
      <div class=${'said' + (rows.length > 3 ? ' two' : '')}>${rows.map(a => html`<div key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${40} /><b>${byId[a.playerId]?.name} <small>${a.n} ✓</small></b><span>${(a.items || []).map((i, k) => html`<i key=${k} class=${i.status === 'correct' ? 'y' : i.status === 'duplicate' ? 'd' : 'n'}>${i.text}</i>`)}</span></div>`)}</div></div>`;
  }
  if (CAMP.includes(r.party?.game)) return html`<${CampResultTV} s=${s} />`;
  if (r.party) return html`<${PartyResultTV} key=${r.id} s=${s} />`;
  if (r.kind === 'pin') return html`<${PinReveal} key=${r.id} s=${s} />`;
  if (r.hilo) return html`<${HiloResultTV} s=${s} />`;
  if (r.kind === 'order') return html`<${TimelineTV} key=${r.id} s=${s} />`;
  return html`<${Suspense} key=${r.id} s=${s} />`;
}

// The funniest one: alone and big, then the face with the buzzer noise, then everybody's.
function QuipReveal({ s }) {
  useTick(150); const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), t = r.revealedAt ? now() - r.revealedAt : 1e9, rows = [...(r.results || [])].sort((a, b) => (a.rank || 99) - (b.rank || 99)), w = quipWin(r), texts = new Set(w.map(a => a.text)), one = r.draw ? w.length === 1 : texts.size === 1, st = !w.length || (!one && w.length > 2) ? 2 : t < 4000 ? 0 : t < 7000 ? 1 : 2, a = w[0];
  useEffect(() => { if (st === 0) sounds.suspense(3.6); if (st === 1) { sounds.reveal(); const b = byId[a.playerId]?.buzzer; if (b) setTimeout(() => sounds.buzz(b), 350); } if (st === 2 && t < 9000) sounds.points(); }, [st]);
  const joke = x => (x.image ? html`<figure class="q-pic"><img src=${x.image} alt="" />${x.title && html`<figcaption>“${x.title}”</figcaption>`}</figure>` : r.cards ? html`<div class="quip-big fb-big"><${Fill} prompt=${r.prompt} card=${x.text} /></div>` : html`<div class="quip-big">“${x.text}”</div>`);
  if (st < 2) return html`<div class="tv-main q-win">${!r.cards && html`<div class="tv-sub">${r.prompt}</div>`}<div class="q-jokes">${(one ? [a] : w).map(x => html`<div key=${x.playerId}>${joke(x)}</div>`)}</div>
    <div class="q-who">${st === 0 ? html`<div class="tv-title small pulse">${tt(r.draw ? 'Who drew this?' : 'Who wrote this?')}</div>` : w.map(x => html`<div class="q-face" key=${x.playerId}><${Avatar} p=${byId[x.playerId]} size=${110} ring="var(--gold)" /><b>${byId[x.playerId]?.name}</b></div>`)}</div>${st === 1 && one && w.length > 1 && html`<div class="tv-sub">🧠🧠 ${tt('Two brains, one thought')}</div>`}</div>`;
  if (r.draw) return html`<div class="tv-main"><div class="tv-sub">${r.prompt}</div><div class="tv-title small">The best drawings</div>
      <div class=${'gallery' + (rows.length < 7 ? ' big' : '')}>${rows.map((x, i) => html`<div key=${x.playerId} class=${x.rank === 1 ? 'best' : ''} style=${`animation-delay:${Math.min(i * 0.08, 0.9)}s`}><img src=${x.image} alt="" />${x.title && html`<i>“${x.title}”</i>`}<b>${x.rank}. ${byId[x.playerId]?.name}</b><span>+${fmtPts(x.points || 0)}</span></div>`)}</div></div>`;
  return html`<div class="tv-main"><div class="tv-sub">${r.cards ? html`<${Fill} prompt=${r.prompt} />` : r.prompt}</div>
      <div ...${two(rows.length)}>${rows.map(x => html`<div class="rank q-row" key=${x.playerId} style="font-size:clamp(16px,2.1vw,34px);padding:.6vh 0"><span class="n">${x.rank}</span><${Avatar} p=${byId[x.playerId]} size=${48} />
        <span class="grow"><div class="quip-text">${r.cards ? x.text : `“${x.text}”`}</div><small>${byId[x.playerId]?.name}</small></span><span style="margin-right:1.5vw">${medals(x.votes)}</span>${x.points !== undefined && html`<span class="sc" style="color:var(--good)">+${fmtPts(x.points)}</span>`}</div>`)}</div></div>`;
}

// Timeline: the events appear one after the other, oldest first; then everybody's result.
function TimelineTV({ s }) {
  useTick(120);
  const r = s.round, n = r.order.length, t = r.revealedAt ? now() - r.revealedAt : 1e9, shown = Math.min(n, Math.floor((t - 300) / EVENT_MS) + 1), done = t > 700 + n * EVENT_MS, byId = Object.fromEntries(s.players.map(p => [p.id, p]));
  useEffect(() => { if (shown > 0 && !done) sounds.ding(); }, [shown]);
  useEffect(() => { if (done) { if (r.results.some(a => a.perfect)) sounds.reveal(); else sounds.points(); } }, [done]);
  const rows = [...r.results].sort((a, b) => (b.points || 0) - (a.points || 0) || a.elapsedMs - b.elapsedMs);
  // how many players had this event in the right place
  const hit = k => r.results.filter(a => a.order?.[k] === r.order[k]).length;
  return html`<div class="tv-main">${done && html`<${RoundTable} s=${s} />`}<div class="tl-line">${r.order.map((o, k) => html`<div key=${o} class=${'tl-ev' + (k < shown ? ' in' : '')} style=${'--c:' + OPT_COLORS[o % 6]}><b>${k < shown ? yearText(r.years[o]) : '?'}</b><i></i><div>${k < shown ? r.options[o] : ''}</div><small>${done && r.results.length ? `${hit(k)}/${r.results.length} ✓` : ''}</small></div>`)}</div>
    ${done && html`<div class=${'tv-rows c' + (rows.length > 12 ? 3 : rows.length > 4 ? 2 : 1)}>${rows.map((a, i) => html`<div class=${'trow' + (a.perfect ? ' ok' : '')} key=${a.playerId} style=${`animation-delay:${Math.min(i * 0.05, 0.6)}s`}><${Avatar} p=${byId[a.playerId]} size=${44} /><span class="nm">${byId[a.playerId]?.name}${a.perfect ? ' ⭐' : ''}</span><span class="tx tl-dots">${(a.order || []).map((o, k) => html`<i key=${k} class=${r.order[k] === o ? 'y' : 'n'} style=${'--c:' + OPT_COLORS[o % 6]}>${yearText(r.years[o])}</i>`)}</span><b>${a.hit}/${r.order.length}</b></div>`)}</div>`}
    ${done && !rows.length && html`<div class="tv-sub">Nobody sent an order</div>`}</div>`;
}

const Pic = ({ r, className = '', caption }) => (r.mediaType === 'outline' ? html`<${Outline} round=${r} className=${className} flag=${true} />` : r.mediaType === 'doodle' ? html`<${Doodle} round=${r} className=${className} caption=${caption} />` : html`<img class=${className} src=${r.mediaUrl} alt="" />`);
// Guess the sound: with the answer everybody hears it once more
function Again({ url }) { useEffect(() => { const a = new Audio(url); a.volume = 0.7; a.muted = !hasOutput(); const t = setTimeout(() => a.play().catch(() => {}), 900), u = setTimeout(() => a.pause(), 5200); return () => { clearTimeout(t); clearTimeout(u); a.pause(); }; }, []); return null; }
// 1. what everybody picked  2. the right answer  3. the points
function Suspense({ s }) {
  useTick(120);
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), st = revealStage(r), guess = r.kind === 'guess' || r.kind === 'stopclock', unit = r.kind === 'stopclock' ? ' s' : '';
  const last = useRef(-1), nobody = !guess && !r.results.some(a => a.status === 'correct');
  useEffect(() => { if (last.current === st) return; const first = last.current < 0; last.current = st;
    if (st === 0) sounds.suspense(2.4); else if (st === 1 || (first && r.kind !== 'reaction')) { if (nobody && r.results.length > 1) sounds.nobody(); else sounds.reveal(); } else if (!nobody) sounds.points(); }, [st]);
  const faces = list => html`<span class=${'faces' + (list.length > 3 ? ' many' : '')}>${list.map(a => html`<${Avatar} key=${a.playerId} p=${byId[a.playerId]} size=${list.length > 3 ? 36 : 44} />`)}</span>`;
  const right = r.kind === 'choice' ? r.options[r.correctIndex] : r.answer, photo = r.mediaType === 'image' && /^📷/.test(r.explanation || ''), pic = ((r.flashSec > 0 || photo) && r.mediaType === 'image') || ['doodle', 'outline'].includes(r.mediaType) ? r.mediaUrl : '';   // blink quiz and blurry reveal: the picture comes back with the answer
  if (st < 2) {
    const groups = r.kind === 'choice' ? null : Object.values(r.results.reduce((o, a) => { const k = String(a.text || '').toLowerCase(); (o[k] ||= { text: a.text, list: [], ok: false }).list.push(a); if (a.status === 'correct') o[k].ok = true; return o; }, {})).sort((a, b) => (guess ? parseFloat(a.text) - parseFloat(b.text) : b.list.length - a.list.length));
    if (pic && r.kind === 'choice') return html`<div class="tv-main signs-end with-pic"><div class="pic-side">${st > 0 || r.mediaType === 'doodle' ? html`<${Pic} r=${r} />` : html`<div class="pic-wait">?</div>`}</div>${r.prompt && html`<div class=${askClass(r)}>${r.prompt}</div>`}
      <div class="tv-opts reveal pts one">${r.options.map((o, i) => { const v = r.results.filter(a => a.optionIndex === i); return html`<div key=${i} class=${st ? (i === r.correctIndex ? 'ok' : 'dim') : ''} style=${optStyle(r, i)}><span class="grow"><${Shape} i=${i} /> <span class="ot">${o}</span></span>${faces(v)}</div>`; })}</div></div>`;   // picture left, signs right, from the first moment to the points: nothing jumps
    return html`<div class="tv-main">${r.prompt && html`<div class=${askClass(r)}>${r.prompt}</div>`}
      ${pic && (st > 0 || r.mediaType === 'doodle') && html`<${Pic} r=${r} className="blink-pic" />`}
      ${r.icon && st > 0 && html`<div class="snd-icon emo">${r.icon}</div>`}
      ${r.kind !== 'choice' && html`<div class=${'tv-title answer-line ' + (st ? 'show' : '')}>${st ? html`${right}${unit}` : '? ? ?'}</div>`}
      ${r.kind === 'choice' ? html`<div class=${'tv-opts reveal' + optClass(r)}>${r.options.map((o, i) => { const v = r.results.filter(a => a.optionIndex === i); return html`<div key=${i} class=${(st ? (i === r.correctIndex ? 'ok' : 'dim') : '') + (v.length > (r.options.length > 4 ? 1 : 2) ? ' lng' : '')} style=${optStyle(r, i)}><span class="grow"><${Shape} i=${i} /> <span class="ot">${o}</span></span>${faces(v)}<b class="cnt">${v.length}</b></div>`; })}</div>`
        : html`<div class="picks">${groups.map((g, i) => html`<div key=${g.text} class=${'pick ' + (st && !guess ? (g.ok ? 'ok' : 'dim') : '')} style=${`animation-delay:${Math.min(i * 0.09, 1)}s`}><b>${g.text}${unit}</b>${faces(g.list)}</div>`)}</div>`}
    </div>`;
  }
  // Signs: they stay where they are. The right one shines, and everybody stands on the own sign with the points.
  if (r.kind === 'choice' && r.options.length > 1) {
    const none = s.players.filter(p => !r.results.some(a => a.playerId === p.id && a.optionIndex !== null)), pts = a => html`<span class=${'fp' + (a.status === 'correct' ? ' y' : '')} key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${44} /><small>${a.status === 'correct' ? html`+${fmtPts(a.points || 0)}` : byId[a.playerId]?.name}</small>${a.extra ? html`<i><${Extras} a=${a} /></i>` : (r.streaks?.[a.playerId] || 0) >= 3 ? html`<i>🔥${r.streaks[a.playerId]}</i>` : ''}</span>`;
    const Y = r.options.map(o => String(r.explanation || '').split(' · ').find(x => x.startsWith(o + ': '))?.slice(o.length + 2)), years = Y.every(y => /^\d{3,4}$/.test(y || ''));   // What came first?: the year stands on its sign
    const R0 = r.results.filter(x => x.optionIndex !== null), herd = R0.length >= 3 && R0.length === s.players.length && new Set(R0.map(x => x.optionIndex)).size === 1 && R0[0].optionIndex !== r.correctIndex;
    return html`<div class=${'tv-main signs-end' + (pic ? ' with-pic' : '')}><${RoundTable} s=${s} />
      ${pic && html`<div class=${'pic-side' + (photo ? ' photo' : '')}><${Pic} r=${r} caption=${true} />${photo && html`<div class="by" translate="no">${r.explanation}</div>`}</div>`}
      ${r.icon && html`<div class="snd-icon emo bounce-on">${r.icon}</div>`}${r.gameId === 'game-sound' && r.mediaUrl && html`<${Again} key=${r.id} url=${r.mediaUrl} />`}${r.prompt && html`<div class=${askClass(r)}>${r.prompt}</div>`}
      <div class=${'tv-opts reveal pts' + (pic ? ' one' : optClass(r))}>${r.options.map((o, i) => { const v = r.results.filter(a => a.optionIndex === i).sort((a, b) => a.elapsedMs - b.elapsedMs); return html`<div key=${i} class=${(i === r.correctIndex ? 'ok' : 'dim') + ((v.length > 1 && r.options.length > 4) || (v.length > 2 && (v.length > 4 || o.length > 14 || /\S{9}/.test(o))) ? ' lng' : '')} style=${optStyle(r, i)}><span class="grow"><${Shape} i=${i} /> <span class="ot">${o}${years && html`<b class="year">${Y[i]}</b>`}</span></span>${v.length > 0 && html`<span class=${'fps' + (v.length > 4 ? ' many' : '')}>${v.map(pts)}</span>`}</div>`; })}</div>
      ${r.explanation && !photo && !years && html`<div class="tv-sub why">${r.explanation}</div>`}
      ${herd && html`<div class="tv-sub hi">🐑 ${T3('All together. All wrong.', 'Alle zusammen. Alle falsch.', 'Alla tillsammans. Alla fel.')}</div>`}
      ${none.length > 0 && html`<div class="tv-sub none">${tt('no answer')}: ${none.map(p => p.name).join(', ')}</div>`}</div>`;
  }
  const all = [...r.results, ...s.players.filter(p => !r.results.some(x => x.playerId === p.id)).map(p => ({ playerId: p.id, text: tt('no answer'), status: 'none', elapsedMs: 1e12 }))];
  const rows = [...all].sort((a, b) => guess ? (a.rank || 99) - (b.rank || 99) : (a.status === 'correct' ? 0 : 1) - (b.status === 'correct' ? 0 : 1) || a.elapsedMs - b.elapsedMs);
  const fast = r.kind === 'reaction' && rows.filter(a => a.status === 'correct').length > 1 ? rows[0].playerId : null;
  return html`<div class=${'tv-main' + (pic ? ' with-pic' : '')}><${RoundTable} s=${s} />
    ${pic && html`<div class=${'pic-side' + (photo ? ' photo' : '')}><${Pic} r=${r} caption=${true} />${photo ? html`<div class="by" translate="no">${r.explanation}</div>` : html`<div class="tv-sub">${r.prompt}</div>`}</div>`}
    ${r.icon && html`<div class="snd-icon emo bounce-on">${r.icon}</div>`}${r.gameId === 'game-sound' && r.mediaUrl && html`<${Again} key=${r.id} url=${r.mediaUrl} />`}
    ${r.kind !== 'reaction' && html`<div class="tv-sub">${r.kind === 'stopclock' ? 'The target' : 'The answer'}</div><div class="tv-title" style="color:var(--good)">${right}${unit}</div>`}
    ${r.explanation && !photo && html`<div class="tv-sub" style="max-width:80vw;font-size:clamp(14px,1.7vw,30px)">${r.explanation}</div>`}
    <div class=${'tv-rows c' + (rows.length > 14 ? 3 : rows.length > 5 ? 2 : 1)}>${rows.map((a, i) => { const ok = a.status === 'correct' || (guess && a.points > 0), n = r.streaks?.[a.playerId] || 0; return html`<div class=${'trow' + (ok ? ' ok' : '')} key=${a.playerId} style=${`animation-delay:${Math.min(i * 0.05, 0.6)}s`}>
      <${Avatar} p=${byId[a.playerId]} size=${44} /><span class="nm">${byId[a.playerId]?.name}${a.extra ? html`<${Extras} a=${a} />` : a.playerId === fast ? ' ⚡' : ''}${ok && n >= 3 ? html` <i class="streak">🔥${n}</i>` : ''}</span>
      <span class="tx">${a.text || ''}${guess && a.text && a.status !== 'none' ? unit : ''}${r.kind === 'stopclock' && a.status !== 'none' ? html` <b class="off-by">${offBy(r, a, true)}</b>` : ''}</span><b>${guess ? (a.rank ? '#' + a.rank : '') : a.status === 'correct' ? '✓' : a.status === 'review' ? '…' : a.status === 'none' ? '–' : '✗'}</b></div>`; })}</div>
  </div>`;
}

function QuipTV({ s }) {
  const r = s.round, q = r.quip, items = q.items, last = items[items.length - 1];
  if (q.stage === 'show') return html`<div class="tv-main">${r.cards ? '' : html`<div class="tv-sub">${r.prompt}</div>`}
    ${last && r.cards ? html`<div class="quip-big fb-big" key=${last.id}><${Fill} prompt=${r.prompt} card=${last.text} /></div>` : last ? (last.image ? html`<figure class="q-pic" key=${last.id}><img src=${last.image} class="draw-tv" />${last.title && html`<figcaption>“${last.title}”</figcaption>`}</figure>` : html`<div class="quip-big" key=${last.id}>“${last.text}”</div>`) : html`<div class="tv-title">Get ready…</div>`}
    <div class="tv-sub">${r.draw ? 'Drawing' : 'Answer'} ${q.shown} of ${q.total}</div>${last?.twice && html`<div class="tv-sub hi">🧠🧠 ${tt('Two brains, one thought')}</div>`}
    ${!r.draw && html`<div class="quip-chips">${items.slice(0, -1).map(i => html`<span key=${i.id}>${i.text}</span>`)}</div>`}</div>`;
  return html`<div class="tv-main"><div class=${r.cards ? 'tv-prompt' : 'tv-sub'}>${r.cards ? html`<${Fill} prompt=${r.prompt} />` : r.prompt}</div><div class="tv-title">🗳 Vote on your phones!</div>
    ${r.draw ? html`<div class="draw-grid">${items.map(i => html`<img key=${i.id} src=${i.image} />`)}</div>` : html`<div class="quip-grid">${items.map(i => html`<div key=${i.id}>${i.text}</div>`)}</div>`}
    <div class="tv-sub">${q.votedIds.length} of ${s.players.length} have voted</div></div>`;
}

function AwardTV({ s, a, no, total }) {
  const A = AWARDS[a.key] || {}, who = a.ids.map(id => s.players.find(p => p.id === id)).filter(Boolean);
  useEffect(() => { sounds.fanfare(1); }, [a.key]);
  return html`<div class="tv-main award" key=${a.key}><div class="tv-sub"><span>Award no.</span> ${no}/${total}</div><div class="aw-icon">${A.icon}</div><div class="tv-title">${tt(A.title)}</div><div class="tv-sub">${tt(A.text)}</div>
    <div class="aw-who">${who.map(p => html`<div class="spot" key=${p.id}><${Avatar} p=${p} size=${150} ring="var(--gold)" /><div class="spot-name" style="font-size:clamp(28px,4.6vw,84px)">${p.name}</div></div>`)}</div>
    ${a.show ? html`<div class="aw-show">${a.show.image ? html`<img src=${a.show.image} alt="" />` : ''}<div><small>${a.show.prompt}</small>${a.show.text && html`<b>“${a.show.text}”</b>`}</div></div>` : a.value !== '' && html`<div class="aw-val"><b>${a.value}</b> ${unitOf(a)}</div>`}</div>`;
}

function Final({ s }) { return s.final?.table && s.final.tableOn ? html`<${FinalTable} s=${s} />` : html`<${Podium} s=${s} />`; }
function Podium({ s }) {
  const f = s.final; if (!f) return null;
  const shown = [...f.revealed].sort((a, b) => a.rank - b.rank), r = shown[0]?.rank, tops = shown.filter(x => x.rank === r), others = shown.filter(x => x.rank !== r), key = tops.map(t => t.id).join(), MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };
  useEffect(() => { if (f.drumroll) sounds.drumroll(5); }, [f.drumroll]);
  useEffect(() => { if (!tops.length || f.drumroll) return; if (r === 1) sounds.fanfare(3); else if (r === 2) sounds.fanfare(2); else if (r === 3) sounds.fanfare(1); else sounds.ding(); }, [key, f.drumroll]);
  const rest = (list, dim, small) => html`<div class=${'rest ' + (list.length > 5 || small ? 'two' : '') + (dim ? ' dim' : '') + (small ? ' small' : '')}>${list.map(x => html`<div class="rest-row" key=${x.id}><span class="n">${x.rank}</span><${Avatar} p=${x} size=${40} /><span class="nm">${x.name}</span><b>${f.finale ? (x.lasted ? tt('Question') + ' ' + x.lasted : '') : fmtPts(x.score)}</b></div>`)}</div>`;
  if (f.finale ? f.award : !tops.length && !f.drumroll && f.awardStep > 0) { const a = f.awards[f.awardStep - 1]; if (a) return html`<${AwardTV} key=${a.key} s=${s} a=${a} no=${f.awardStep} total=${f.awardsTotal} />`; }
  if (!tops.length && !f.drumroll) return html`<div class="tv-main"><div class="trophy">🏆</div><div class="tv-title">The final results</div><div class="tv-sub pulse">${f.awardsTotal > 0 ? 'First: the awards of the night!' : 'Who will it be…?'}</div></div>`;
  if (f.drumroll) return html`<div class="tv-main drum"><div class="tv-sub">And the winner is…</div><div class="drum-box"><span>🥁</span><span>🥁</span><span>🥁</span></div>${rest(shown, true)}</div>`;
  const big = r === 1, many = tops.length > 1;
  return html`<div class=${'tv-main ceremony c' + Math.min(r, 4)}>${big && html`<div class="rays"></div>`}
    <div class="spot" key=${key}>
      ${big && html`<div class="trophy bounce">🏆</div>`}
      <div class="spot-place">${MEDAL[r] && !big ? MEDAL[r] + ' ' : ''}${big ? (many ? 'WINNERS' : 'WINNER') : r + (r === 2 ? 'nd' : r === 3 ? 'rd' : 'th') + ' place'}</div>
      <div class="tops">${tops.map(t => html`<div class="spot-one" key=${t.id}><${Avatar} p=${t} size=${many ? 120 : big ? 150 : 170} ring=${t.color} /><div class=${'spot-name' + (many ? ' many' : '')}>${t.name}</div></div>`)}</div>
      <div class="spot-pts">${f.finale ? (big ? html`👑 <small>${FINALE()}</small>` : html`<small>${tt('out in question')}</small> ${tops[0].lasted}`) : html`<${CountUp} to=${tops[0].score} /> <small>points</small>`}</div>
      ${big && html`<${Crown} c=${f.crown} size=${64} />`}
      ${big && f.topTied && html`<div class="tv-sub" style="color:var(--warn)">🍌 Tie for first! ${s.tiebreak ? html`Banana in the box — <b class="hi">${s.tiebreak.starter}</b> starts` : 'Banana in the box decides'}</div>`}
    </div>
    ${big && html`<${FavTV} f=${f} />`}${others.length > 0 && rest(others, false, big)}${f.souvenir && html`<div class="tv-sub" style="font-size:clamp(14px,1.8vw,32px)">📸 Get the picture of the night on your phone!</div>`}</div>`;
}

// ---- things that lie on top of everything: joining players, flying emojis ----
function JoinSplash({ s }) {
  const seen = useRef(null), [q, setQ] = useState([]);
  useEffect(() => {
    const ids = new Set(s.players.map(p => p.id)); if (!seen.current) { seen.current = ids; return; }
    const fresh = s.players.filter(p => !seen.current.has(p.id)); seen.current = ids; if (fresh.length) setQ(x => [...x, ...fresh.map(p => p.id)].slice(-6));
  });
  useEffect(() => { if (!q.length) return; const t = setTimeout(() => setQ(x => x.slice(1)), q.length > 3 ? 900 : 1900); return () => clearTimeout(t); }, [q[0], q.length > 3]);
  const p = q.length && s.players.find(x => x.id === q[0]); if (!p || !['lobby', 'intro', 'ready'].includes(s.phase)) return null;
  return html`<div class="splash" key=${p.id}><${Avatar} p=${p} size=${Math.round(innerHeight * 0.3)} ring="#fff" /><div class="tv-title">${p.name}</div><div class="tv-sub">is in the game!</div></div>`;
}
function Flying() {
  const [list, setList] = useState([]);
  useEffect(() => { let n = 0; const f = m => { if (m.fx === 'narrate') return director.tell(0, true); if (m.fx !== 'react') return; const id = ++n; sounds.pop(); setList(l => [...l.slice(-40), { id, e: m.e, name: m.name, x: 4 + Math.random() * 88, d: 3 + Math.random() * 1.4, w: (Math.random() - 0.5) * 14 }]); setTimeout(() => setList(l => l.filter(x => x.id !== id)), 4600); }; conn.fx.add(f); return () => conn.fx.delete(f); }, []);
  return html`<div class="flying">${list.map(x => html`<div key=${x.id} style=${`left:${x.x}vw;--w:${x.w}vw;animation-duration:${x.d}s`}><span>${x.e}</span><small>${x.name}</small></div>`)}</div>`;
}
const director = makeDirector();
function TickSound({ s }) { useTick(100); const r = s.round; if (r && s.phase === 'playing') { const c = clock(r); if (!c.wait) director.clock(s, c.remaining); }; return null; }
const IntroTV = ({ s }) => { const c = s.evening.current; return html`<div class="tv-main intro-in" key=${c.id + s.evening.gi}><div class="tv-sub"><span>Game</span> ${s.evening.gi + 1} <span>of</span> ${s.evening.total}</div><div class="intro-icon">${c.icon}</div><div class="tv-title">${c.name}</div><div class="tv-prompt intro-about">${c.film ? html`<${Explain} players g=${c} />` : screenText(c.short || '')}</div><${AnyLang} g=${c} /><div class="tv-sub">${c.rounds} <span>${c.rounds === 1 ? 'round' : 'rounds'}</span> <${Worth} c=${c} /></div></div>`; };

function AllTimeTV({ t }) {
  const rows = t.rows.slice(0, 12), two = rows.length > 6;
  return html`<div class="tv-main alltime-tv"><div class="tv-title">🏅 <span>All-time table</span></div><div class="tv-sub">${t.evenings} <span>${t.evenings === 1 ? 'evening' : 'evenings'}</span></div>
    <div class=${'at' + (two ? ' two' : '')} style=${two ? `grid-template-rows:repeat(${Math.ceil(rows.length / 2)},auto)` : ''}>${rows.map(r => html`<div class=${'at-row' + (r.rank === 1 ? ' first' : '')} key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${Math.round(innerHeight * 0.065)} /><div class="nm"><b>${r.name}</b><small>${r.evenings} <span>${r.evenings === 1 ? 'evening' : 'evenings'}</span> · ${fmtPts(r.points)} <span>points</span></small></div><span class="w">🏆 ${r.wins}</span></div>`)}</div></div>`;
}
const FavTV = ({ f }) => { const best = f.fav?.result?.[0]; if (!best) return null; const all = f.fav.result.filter(x => x.votes === best.votes); return html`<div class="tv-sub fav-tv">❤️ <span>Best game of the evening</span>: <b>${all.map(x => x.icon + ' ' + x.name).join(' & ')}</b></div>`; };

// The usual question with everybody behind their desks (some looks have a floor for that)
const isShow = s => { const r = s.round; return ['playing', 'paused'].includes(s.phase) && !!r && !r.party && !r.hilo && r.mediaType !== 'doodle' && !['pin', 'bluff', 'reaction', 'manual', 'stopclock'].includes(r.kind); };
// Which screens need the whole width? (some looks have towers or curtains at the sides)
function isWide(s, table, board) {
  if (table) return s.allTime.rows.length > 6; if (board) return false;
  const r = s.round, k = r?.kind, n = s.players.length;
  if (s.phase !== 'finale' && (['lobby', 'intro', 'ready'].includes(s.phase) || !r)) return s.phase === 'lobby' && n > 10;
  if (s.phase === 'ended') return false; if (s.phase === 'finale') return true;
  if (s.phase === 'revealed') return s.gameResult?.shown && s.gameResult.roundNo === r.no ? n > 6 : n > 6 || !['text', 'choice', 'guess', 'stopclock', 'reaction', 'manual'].includes(k) || !!r.mediaUrl;
  return ['pin', 'bluff', 'order', 'reaction'].includes(k) || !!r.hilo || !!r.party || ['doodle', 'outline'].includes(r.mediaType) || (s.phase === 'closed' && k === 'quip' && r.quip?.stage !== 'show');
}
function Display() {
  const s = useGame();
  const [, setSnd] = useState(0);
  useEffect(() => { document.body.classList.add('tv'); probeSound(); const f = () => setSnd(x => x + 1); addEventListener('pointerdown', f, { once: true }); }, []);
  useEffect(() => { if (s) { setOutput(s.sound); director.state(s); } }, [s]);
  if (!s) return html`<p class="boot">Connecting to the game…</p>`;
  const inGame = !s.show && !['lobby', 'ended', 'finale'].includes(s.phase), gid = inGame ? (s.phase !== 'intro' && s.round?.gameId) || s.evening?.current?.id || '' : '', icon = inGame ? s.evening?.current?.icon : s.phase === 'finale' ? '👑' : s.phase === 'ended' ? '🏆' : '🎲';
  const f = s.final, winTop = f && !f.drumroll && f.revealed.length ? Math.min(...f.revealed.map(r => r.rank)) : 0, party = winTop > 0 && winTop <= 3 ? 4 - winTop : 0;
  const table = s.phase !== 'finale' && s.tvTable && s.allTime && !['playing', 'paused'].includes(s.phase);
  const showBoard = s.settings.showTotals && !['playing', 'paused', 'ended', 'intro', 'finale'].includes(s.phase);
  const film = s.phase === 'intro' && !s.show && !table && s.evening?.current && s.evening.current.film && !s.evening.current.own && hasScene(s.evening.current.id);
  const summit = s.phase === 'ended' && !table && s.final && !s.final.tableOn && !s.final.award && (s.final.drumroll || (s.final.revealed.length && s.final.revealed.some(x => x.rank === 1)));
  const says = s.phase === 'revealed' && s.round?.react && !table && !showBoard && !(s.gameResult?.shown && s.gameResult.roundNo === s.round.no);   // room for his sentence from the start, so nothing jumps
  return html`<div class=${'tv-stage' + (says ? ' has-say' : '') + (s.phase === 'ended' && s.final?.tableOn && s.final.line ? ' has-say' : '') + (isWide(s, table, showBoard) ? ' wide-stage' : '') + (isShow(s) ? ' show-stage' : '')} data-phase=${s.phase} data-summit=${summit ? (s.final.drumroll ? 'climb' : 'top') : undefined} data-show=${film || (s.show?.stage === 'guide' && !table) ? 'film' : s.show && !table ? s.show.stage : undefined} style=${`--hue:${gameHue(gid)}`}>
    <${Decor} />
    <div class="backdrop" key=${gid + icon}>${Array.from({ length: 14 }, (_, i) => html`<span key=${i} style=${`left:${(i * 37 + 5) % 96}%;font-size:${4 + (i * 7) % 7}vh;animation-duration:${26 + (i * 11) % 22}s;animation-delay:-${(i * 17) % 40}s`}>${icon || '🎲'}</span>`)}</div>
    <div class="tv-head"><b>GAME NIGHT</b>${s.practice && html`<span class="practice-pill">🧪 PRACTICE — no points count</span>`}<span>${nightName(s.gameName)}</span><span class="grow"></span>${s.finale ? s.finale.q > 0 && s.finale.stage !== 'over' && html`<span>${s.finale.duel ? DUEL() : FINALE()} · ${s.finale.q}</span>` : (s.roundNo > 0 || s.phase === 'ready') && html`<span>Round ${s.phase === 'ready' && s.round?.no || s.roundNo}</span>`}<span class=${'dot ' + conn.status}></span></div>
    ${(s.phase === 'paused' || s.finale?.pausedAt) && html`<div class="tv-paused">${tt('⏸ Paused')}</div>`}
    ${s.show && !table ? s.show.stage === 'guide' ? html`<${GuideTV} s=${s} />` : html`<${JourneyTV} s=${s} />` : ''}
    ${film ? html`<${SceneTV} key=${s.evening.current.id + s.evening.gi} s=${s} />` : ''}
    ${summit ? html`<${SummitTV} s=${s} />` : ''}
    <${Fit}>${film || (s.show && !table) ? '' : table ? html`<${AllTimeTV} t=${s.allTime} />` : showBoard ? html`<${Board} s=${s} />`
      : s.phase === 'finale' ? html`<${FinaleTV} s=${s} />`
      : s.phase === 'lobby' ? html`<${Lobby} s=${s} />`
      : s.phase === 'intro' && s.evening?.current ? html`<${IntroTV} s=${s} />`
      : s.phase === 'ready' && s.round?.flashSec > 0 ? html`<div class="tv-main"><div class="tv-sub">Round ${s.round.no}</div><div class="blink-tv">👀</div><div class="tv-title">${s.round.flashSec} <span>${s.round.flashSec === 1 ? 'second' : 'seconds'}</span></div><div class="tv-sub">That is how long you will see the picture!</div></div>`
      : s.phase === 'ready' && s.round?.party?.game === 'chairs' ? html`<${PartyReadyTV} s=${s} />`
      : s.phase === 'ready' ? html`<div class="tv-main"><div class="tv-sub">Up next</div><div class="tv-title">Round ${s.round?.no}</div><div class="tv-sub">${({ text: 'Type your answer', cards: 'Fill the gap with your funniest words', quip: 'Write the funniest answer', choice: 'Pick the right answer', reaction: 'Tap as fast as you can', guess: 'Guess the number — closest wins', manual: 'A live game!', majority: 'Choose secretly — only the majority scores', list: 'Write down as many as you can', order: 'Put five events in the right order', pin: 'Find the place on the map', hilo: 'Is the next number higher or lower?', bluff: 'Invent a title for the painting', stopclock: 'Stop the clock at the target time', light: 'Run, but never when he looks', croc: 'Press a tooth, but not the bad one' })[s.round?.cards ? 'cards' : s.round?.party?.game || s.round?.kind]}</div></div>`
      : ['playing', 'paused'].includes(s.phase) ? html`<${Hold} round=${s.round} tv=${true} /><${Playing} s=${s} />`
      : s.phase === 'closed' ? (s.round?.kind === 'quip' && s.round.quip ? html`<${QuipTV} s=${s} />` : s.round?.bluff ? html`<${BluffVoteTV} s=${s} />` : s.round?.hilo || s.round?.party ? html`<div class="tv-main"><div class="tv-title">And the winner is…</div></div>` : html`<div class="tv-main"><div class="tv-title">Time's up!</div><div class="tv-sub">Checking the answers…</div></div>`)
      : s.phase === 'revealed' ? html`<${Revealed} s=${s} />`
      : s.phase === 'ended' ? html`<${Final} s=${s} />` : null}<//>
    ${s.phase === 'ended' && !table && !s.final?.tableOn && party > 0 && html`<${Confetti} key=${winTop} power=${party} />`}
    ${says ? html`<${Say} line=${s.round.react} s=${s} />` : s.phase === 'ended' && !summit && s.final?.line ? html`<${Say} line=${s.final.line} s=${s} late=${3500} />` : ''}
    <${PartySound} s=${s} /><${JoinSplash} s=${s} /><${Flying} /><${TickSound} s=${s} />
    ${!soundUnlocked() && s.sound !== false && html`<div class="tv-sound">Click once anywhere to enable sound</div>`}
  </div>`;
}
export function start() { connect({ role: 'display', stage: new URLSearchParams(location.search).has('stage') }); render(html`<${Display} />`, document.getElementById('app')); }
