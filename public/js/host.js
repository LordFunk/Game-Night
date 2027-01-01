import { JourneyHost, JourneySwitch } from './journey.js';
import { Worth } from './intro.js';
import { NAME, DUEL, Crown, FinaleHost, VersionLine, finaleAction } from './finale.js';
import { html, render, nightName, useState, useEffect, useRef, useMemo, connect, rpc, conn, useGame, useTick, useToast, Toast, Avatar, ConnBadge, Media, AfterFlash, Hold, clock, fmtSec, fmtPts, sgn, rankPlayers, rankTeams , tt, sounds, AWARDS, vibrate, now, showMs, screenText } from './lib.js';
import { BluffHost } from './bluff.js';
import { HiloHost } from './newgames.js';
import { byCategory } from './categories.js';
import { useAbout, AskCard, Explain, AnyLang } from './about.js';
import { useStage, Stage, StageHint } from './stage.js';
import { Welcome, welcomeFirst } from './welcome.js';
import { Letters } from './map.js';
import { makeDirector, narrate, music } from './sounds.js';
import { THEMES } from './themes.js';
import { PartyAsk, PartyHost, PartySound } from './party.js';
import { SouvenirCard } from './souvenir.js';
import { Library, ScoringEditor } from './host-library.js';

const KIND = { text: '⌨️ Written', choice: '🔤 Multiple choice', reaction: '⚡ Reaction', guess: '🎯 Closest guess', manual: '🎲 Live game (you score it)', list: '📝 Write a list', majority: '🤫 Secret majority', party: '🪑 Party game', stopclock: '⏱️ Stop the clock', quip: '😂 Funniest answer (players vote)', order: '⏳ Timeline (put in order)', pin: '📍 Pin on the map', hilo: '📈 Higher or lower', bluff: '🖼 Invent a title' };
const PHASE = { lobby: 'Lobby', ready: 'Ready', intro: 'Game intro', playing: 'Playing', paused: 'Paused', closed: 'Closed', revealed: 'Revealed', ended: 'Game over' };

function Picker({ s, act }) {
  const [q, setQ] = useState(''); const lib = s.library;
  const [pl, setPl] = useState(lib.playlists[0]?.id || '');
  const items = lib.items.filter(i => !q || (i.title + i.category + i.tags.join(' ')).toLowerCase().includes(q.toLowerCase()));
  return html`<div class="card"><h3>Pick the next round</h3>
    ${lib.playlists.length > 0 && html`<div class="row gap"><select value=${pl} onChange=${e => setPl(e.target.value)}>${lib.playlists.map(p => html`<option value=${p.id}>▶ ${p.name} (${p.itemIds.length})</option>`)}</select><button class="sm" disabled=${!pl} onClick=${() => act('playlist.play', { playlistId: pl, index: 0 })}>Start</button></div>`}
    <input class="mt" placeholder="Search the library…" value=${q} onInput=${e => setQ(e.target.value)} />
    <div class="list mt" style="max-height:340px;overflow:auto">${items.length === 0 && html`<p class="muted">Nothing yet — add questions in the Library tab.</p>`}
      ${items.slice(0, 60).map(i => html`<div class="row" key=${i.id}><div class="grow"><b>${i.title}</b><div class="small muted">${tt(KIND[i.kind])}${i.category ? ' · ' + i.category : ''}${i.mediaId ? ' · 🎞' : ''}</div></div><button class="sm" onClick=${() => act('round.load', { itemId: i.id })}>Load</button></div>`)}</div></div>`;
}

function RoundSetup({ s, act }) {
  const r = s.round; const [sc, setSc] = useState(r.scoring); const [dirty, setDirty] = useState(false);
  useEffect(() => { setSc(r.scoring); setDirty(false); }, [r.id]);
  return html`<details class="card"><summary>Scoring & rules <span class="muted small">· ${r.presetName}</span></summary>
    <${ScoringEditor} value=${sc} reaction=${r.kind === 'reaction'} onChange=${v => { setSc(v); setDirty(true); }} />
    ${r.kind === 'guess' && html`<p class="small muted mt">Closest guess gets max points; each place after loses "points lost per drop". Ties share a place. Scored when the round closes.</p>`}
    <div class="grid2 mt"><div><label>Typo tolerance</label><select value=${r.strictness} onChange=${e => act('round.update', { strictness: e.target.value })}>
      <option value="strict">Strict spelling</option><option value="normal">Normal</option><option value="generous">Generous</option><option value="manual">Approve everything manually</option></select></div>
      <div><label>Countdown (sec)</label><input type="number" value=${r.countdownSec} onChange=${e => act('round.update', { countdownSec: e.target.value })} /></div></div>
    <label class="inl"><input type="checkbox" checked=${r.firstWins} onChange=${e => act('round.update', { firstWins: e.target.checked })} /> First correct answer ends the round for everyone</label>
    <label class="inl"><input type="checkbox" checked=${r.autoClose} onChange=${e => act('round.update', { autoClose: e.target.checked })} /> Close automatically when everyone has answered</label>
    <label class="inl"><input type="checkbox" checked=${r.videoOnPhones} onChange=${e => act('round.update', { videoOnPhones: e.target.checked })} /> Also show the clip on phones</label>
    <button class="block mt" disabled=${!dirty} onClick=${async () => { await act('round.update', { scoring: sc }, 'Scoring applied'); setDirty(false); }}>Apply scoring to this round</button></details>`;
}

function Answers({ s, act }) {
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p]));
  const answered = new Set(r.answers.filter(a => a.status !== 'voided').map(a => a.playerId));
  const waiting = s.players.filter(p => !answered.has(p.id));
  const list = [...r.answers].filter(a => a.status !== 'voided').sort((a, b) => (a.status === 'review' ? -1 : 0) - (b.status === 'review' ? -1 : 0) || a.submittedAt - b.submittedAt);
  const team = id => s.teams.find(t => t.id === byId[id]?.teamId);
  if (list.length && list.every(a => a.hidden)) return html`<div class="card"><h3>Answers <span class="muted small">${answered.size}/${s.players.length}</span></h3>
    <div class="thinking"><div class="who">${s.players.map(p => html`<span key=${p.id} class=${answered.has(p.id) ? 'done' : 'wait'}><${Avatar} p=${p} size=${40} /><small>${p.name}</small></span>`)}</div></div>
    <p class="small muted mt">🙈 You are playing along, so the answers stay hidden until the reveal. You can correct them afterwards.</p></div>`;
  return html`<div class="card"><div class="row"><h3 class="grow mb0">Answers <span class="muted small">${answered.size}/${s.players.length}</span></h3>${s.pendingReviews > 0 && html`<span class="pill warn">${s.pendingReviews} to review</span>`}</div>
    <div class="list mt">${list.map(a => html`<div key=${a.id}>
      <div class="row"><${Avatar} p=${byId[a.playerId]} size=${32} ring=${team(a.playerId)?.color} /><div class="grow"><b>${byId[a.playerId]?.name || '?'}</b> <span class=${'badge b-' + a.status}>${tt(a.status)}</span>
        <div>${a.text ?? (r.kind === 'reaction' ? 'reaction' : '')}${a.matched && a.matched !== a.text ? html` <span class="muted small">→ ${a.matched}</span>` : ''}</div>
        <div class="small muted">${fmtSec(Math.max(0, a.elapsedMs))}s${a.rank && a.diff !== undefined ? ' · place ' + a.rank + ' (off by ' + +a.diff.toFixed(3) + ')' : ''}${a.method && a.method !== 'bluff' ? ' · ' + a.method : ''}${a.note ? ' · ' + a.note : ''} · ${a.points ? '+' + fmtPts(a.points) : '0'} pts</div></div></div>
      ${a.items && html`<div class="chips mt">${a.items.map((it, k) => html`<span key=${k} class=${'chip ' + (it.status === 'correct' ? 'ok' : it.status === 'review' ? 'warn' : 'no')} style="cursor:pointer" title="Tap to switch right/wrong" onClick=${() => act('answer.reviewItem', { answerId: a.id, index: k, correct: it.status !== 'correct' })}>${it.status === 'correct' ? '✓' : it.status === 'duplicate' ? '=' : it.status === 'review' ? '?' : '✗'} ${it.text}</span>`)}</div><p class="small muted">Tap an item to switch it between right and wrong.</p>`}
      ${['text', 'choice', 'reaction'].includes(r.kind) && html`<div class="row gap mt" style="justify-content:flex-end">
        <button class=${'sm ' + (a.status === 'correct' ? 'good' : 'sec')} onClick=${() => act('answer.review', { answerId: a.id, correct: true })}>✓ Correct</button>
        <button class=${'sm ' + (a.status === 'incorrect' ? 'bad' : 'sec')} onClick=${() => act('answer.review', { answerId: a.id, correct: false })}>✗ Wrong</button>
        ${['playing'].includes(s.phase) && html`<button class="sm ghost" onClick=${() => act('answer.reset', { playerId: a.playerId }, 'Player can answer again')}>↺</button>`}</div>`}</div>`)}</div>
    ${waiting.length > 0 && html`<p class="small muted mt">Waiting for: ${waiting.map(p => p.name + (p.connected === false && !p.bot ? ' 📵' : '')).join(', ')}</p>`}</div>`;
}

function ManualPanel({ s, act }) {
  const r = s.round, byTeam = s.settings.teamsEnabled && s.teams.length > 0;
  const [mode, setMode] = useState(byTeam ? 'team' : 'player'); const [vals, setVals] = useState({});
  useEffect(() => setVals({}), [r.id, mode]);
  const timedMode = !!(r.timed || r.lower);
  const [run, setRun] = useState(null), [, tick] = useState(0);
  useEffect(() => { if (!run) return; const i = setInterval(() => tick(x => x + 1), 50); return () => clearInterval(i); }, [run]);
  useEffect(() => setRun(null), [r.id, mode]);
  const targets = mode === 'team' ? s.teams.map(t => ({ ...t, key: 't:' + t.id })) : s.players.map(p => ({ ...p, key: 'p:' + p.id }));
  const sofar = k => { const [kind, id] = k.split(':'); return Math.round(s.ledger.filter(e => e.roundNo === r.no && !e.placement && (kind === 'p' ? e.playerId === id : !e.playerId && e.teamId === id)).reduce((a, e) => a + e.points, 0) * 100) / 100; };
  const toScore = (k, v) => ({ [k[0] === 'p' ? 'playerId' : 'teamId']: k.slice(2), points: timedMode ? Math.round((Number(v) - sofar(k)) * 100) / 100 : Number(v) });
  const stopRun = async () => { const k = run.key, sec = Math.round((performance.now() - run.t0) / 10) / 100; setRun(null); await act('round.manualScores', { scores: [toScore(k, sec)] }, sec.toFixed(2) + ' s saved'); };
  const save = async () => {
    const scores = Object.entries(vals).filter(([, v]) => Number(v)).map(([k, v]) => toScore(k, v)).filter(x => x.points);
    if (await act('round.manualScores', { scores }, 'Scores saved') !== undefined) setVals({});
  };
  return html`<div class="card"><h3>Enter the results</h3>
    ${r.inGame ? html`<p class="small"><b>${r.lower ? '⏱ Timed game: enter each ' + (byTeam && mode === 'team' ? 'team' : 'player') + '\'s time in seconds — the fastest gets the most points.' : 'Enter each result as points (e.g. darts total). A team\'s result is the sum of its members\'. The best result gets 100 points.'}</b> The points for the places are added automatically when the game ends.</p>` : html`<p class="small muted">Points you enter are added on top of what's already there (use a minus to take points away). Everything shows up in the Scores ledger.</p>`}
    ${byTeam && html`<div class="seg"><button class=${mode === 'team' ? 'on' : ''} onClick=${() => setMode('team')}>Per team</button><button class=${mode === 'player' ? 'on' : ''} onClick=${() => setMode('player')}>Per player</button></div>`}
    ${timedMode && html`<p class="small muted mt">One stopwatch per ${byTeam && mode === 'team' ? 'team' : 'player'}, one after another: tap ▶ Start when they go and ⏹ Stop when they finish — the time is saved right away. Tap Start again to redo a time.</p>`}
    <div class="list mt">${targets.map(t => { const mine = run?.key === t.key, saved = sofar(t.key); return html`<div class="row gap" key=${t.key}><${Avatar} p=${t} size=${34} ring=${t.color} /><div class="grow"><b>${t.name}</b><div class="small muted">${timedMode ? (saved ? 'saved: ' + fmtPts(saved) + ' s' : 'no time yet') : 'this round: ' + fmtPts(saved)}</div></div>
      ${timedMode && html`${mine && html`<b style="font-size:1.5rem;font-variant-numeric:tabular-nums">${((performance.now() - run.t0) / 1000).toFixed(2)}</b>`}<button class=${mine ? 'bad' : 'good'} style="min-width:92px;min-height:48px" disabled=${!!run && !mine} onClick=${() => mine ? stopRun() : setRun({ key: t.key, t0: performance.now() })}>${mine ? '⏹ Stop' : saved ? '↺ Again' : '▶ Start'}</button>`}
      <input type="number" step="any" inputmode="decimal" style="width:112px" placeholder=${timedMode ? 'seconds' : '+ pts'} value=${vals[t.key] ?? ''} onInput=${e => setVals({ ...vals, [t.key]: e.target.value })} /></div>`; })}</div>
    <button class="block good mt" disabled=${!Object.values(vals).some(v => Number(v))} onClick=${save}>Save scores</button></div>`;
}


// Number of rounds: the screen follows your finger at once, the laptop is told when you are done.
function Rounds({ g, act }) {
  const saved = g.roundsToPlay > 0 ? Math.min(g.roundsToPlay, g.rounds) : g.rounds, [v, setV] = useState(String(saved)), ref = useRef({});
  useEffect(() => { if (!ref.current.busy) setV(String(saved)); }, [saved]);
  const save = async x => { clearTimeout(ref.current.t); const n = Math.min(g.rounds, Math.max(1, Math.round(Number(x)) || 0)); if (!Number(x)) { ref.current.busy = false; setV(String(saved)); return; } setV(String(n)); if (n !== saved) await act('game.configure', { id: g.id, roundsToPlay: n >= g.rounds ? 0 : n }); ref.current.busy = false; };
  const set = (x, ms) => { ref.current.busy = true; setV(String(x)); clearTimeout(ref.current.t); ref.current.t = setTimeout(() => save(x), ms); };
  const step = d => { vibrate(10); set(Math.min(g.rounds, Math.max(1, (Number(v) || saved) + d)), 500); };
  return html`<span class="step"><button type="button" class="sec" aria-label="Fewer" disabled=${Number(v) <= 1} onClick=${() => step(-1)}>−</button><input inputmode="numeric" pattern="[0-9]*" value=${v} aria-label="Rounds" onFocus=${e => { ref.current.busy = true; e.target.select(); }} onInput=${e => set(e.target.value.replace(/\D/g, '').slice(0, 4), 1500)} onBlur=${() => save(v)} onKeyDown=${e => { if (e.key === 'Enter') e.target.blur(); }} /><button type="button" class="sec" aria-label="More" disabled=${Number(v) >= g.rounds} onClick=${() => step(1)}>+</button></span>`;
}
// Games in a list: drag them by the handle or use the arrows.
function SortList({ list, onChange }) {
  const [drag, setDrag] = useState(null), box = useRef(null), R = useRef({}), L = useRef(list); L.current = list;
  const move = (from, to) => { if (to < 0 || to >= L.current.length) return false; const l = [...L.current]; l.splice(to, 0, l.splice(from, 1)[0]); L.current = l; onChange(l); vibrate(12); return true; };
  const step = () => {
    const r = R.current; if (!r.id) return; let dy = r.y + scrollY - r.y0; const i = L.current.findIndex(g => g.key === r.id), to = Math.max(0, Math.min(L.current.length - 1, i + Math.round(dy / r.h)));
    if (to !== i && move(i, to)) { r.y0 += (to - i) * r.h; dy = r.y + scrollY - r.y0; }
    setDrag({ id: r.id, dy });
  };
  const end = () => { clearInterval(R.current.t); R.current.stop?.(); R.current = {}; }, up = () => { end(); setDrag(null); };
  const down = (e, g) => { e.preventDefault(); end(); const c = box.current.children, id = e.pointerId, mv = x => { if (x.pointerId === id) { R.current.y = x.clientY; step(); } }, off = x => { if (x.pointerId === id) up(); };
    // the row itself moves around in the page, so the finger is followed on the whole window
    addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); const stop = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
    R.current = { id: g.key, stop, y: e.clientY, y0: e.clientY + scrollY, h: c.length > 1 ? c[1].offsetTop - c[0].offsetTop : 60 }; setDrag({ id: g.key, dy: 0 });
    R.current.t = setInterval(() => { const y = R.current.y, v = y < 110 ? -9 : y > innerHeight - 190 ? 9 : 0; if (v) { const b = scrollY; scrollBy(0, v); if (scrollY !== b) step(); } }, 16); };   // a long list scrolls along
  useEffect(() => end, []);
  return html`<div class="sort" ref=${box}>${list.map((g, i) => html`<div key=${g.key} class=${'sort-it' + (drag?.id === g.key ? ' drag' : '')} style=${drag?.id === g.key ? `transform:translateY(${drag.dy}px) scale(1.02)` : ''}>
    <span class="grip" aria-label="Drag" onPointerDown=${e => down(e, g)}>⠿</span><b class="no">${i + 1}</b><span class="ico">${g.icon}</span>
    <div class="grow"><b>${g.name}</b><div class="small muted">${g.rounds} <span>${g.rounds === 1 ? 'round' : 'rounds'}</span>${g.live ? html` · <span>☀️ real-life game</span>` : ''} <${AskCard} g=${g} /></div></div>
    <span class="arrows"><button type="button" aria-label="Up" disabled=${i === 0} onClick=${() => move(i, i - 1)}>▲</button><button type="button" aria-label="Down" disabled=${i === list.length - 1} onClick=${() => move(i, i + 1)}>▼</button></span></div>`)}</div>`;
}
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SortButtons = ({ list, onChange }) => html`<div class="grid2 mt"><button type="button" class="sec" onClick=${() => { vibrate(20); let l = mix(list); for (let i = 0; i < 9 && list.length > 1 && l.every((g, k) => g === list[k]); i++) l = mix(list); onChange(l); }}>🎲 <span>Shuffle</span></button>
  ${list.some(g => g.live) && html`<button type="button" class="sec" onClick=${() => onChange([...list.filter(g => g.live), ...list.filter(g => !g.live)])}>☀️ <span>Real-life games first</span></button>`}</div>`;
// v1.5: only the expedition is ready. The other looks and their button come back with their own journeys (lib/themes.js: LOOKS)
export const chosenGames = s => (s.gameOrder || []).map(id => (s.programme || []).find(p => p.id === id)).filter(g => g?.enabled && g.rounds > 0).map(g => ({ ...g, key: g.id, rounds: g.roundsToPlay > 0 ? Math.min(g.roundsToPlay, g.rounds) : g.rounds }));

// Second step before the evening starts: the order of the chosen games.
function SortGames({ s, act, ask, setAsk, close }) {
  const now = chosenGames(s), [ids, setIds] = useState(() => now.map(g => g.id)), t = useRef(0), list = [...ids.map(id => now.find(g => g.id === id)).filter(Boolean), ...now.filter(g => !ids.includes(g.id))];
  const change = l => { const x = l.map(g => g.id); setIds(x); clearTimeout(t.current); t.current = setTimeout(() => act('game.order', { ids: x }), 400); };
  useEffect(() => { scrollTo(0, 0); return () => clearTimeout(t.current); }, []); SORTED.ids = list.map(g => g.id);
  return html`<div class="card planner"><h3 class="mb0">↕️ <span>In which order do you want to play?</span></h3><p class="small muted">Drag the games by the dots or use the arrows.</p>
    <${SortButtons} list=${list} onChange=${change} /><${SortList} list=${list} onChange=${change} />
      ${ask && html`<div class="card mt music-ask" style="border:1px solid var(--accent,#7c6cff)"><b>Where does the music come from tonight?</b><div class="row gap mt">
        <button class="grow" onClick=${() => { setAsk(false); act('evening.start', { source: 'folder', order: SORTED.ids }); }}>🎵 Music from the folders<div class="small">Music quiz + reverse quiz</div></button>
        <button class="grow" disabled=${!s.info?.spotify?.connected} onClick=${() => { setAsk(false); act('evening.start', { source: 'spotify', order: SORTED.ids }); }}>🟢 Spotify<div class="small">${s.info?.spotify?.connected ? 'No reverse quiz, same start place' : 'not connected'}</div></button></div>
        <button class="xs ghost mt" onClick=${() => setAsk(false)}>Cancel</button></div>`}
    <button class="block ghost mt" onClick=${() => { act('game.order', { ids: SORTED.ids }); setAsk(false); close(); }}>◀ <span>Back to the choice of games</span></button></div>`;
}
const SORTED = { ids: [] };

const OPEN = (() => { try { return JSON.parse(sessionStorage.getItem('gn-cats') || '{}'); } catch { return {}; } })();
function Category({ c, act, children }) {
  const n = c.games.filter(g => g.enabled !== false && (g.rounds === undefined || g.rounds > 0)).length, keep = e => { OPEN[c.id] = e.currentTarget.open; try { sessionStorage.setItem('gn-cats', JSON.stringify(OPEN)); } catch { /* private window */ } };
  return html`<details class="cat" open=${OPEN[c.id] !== false} onToggle=${keep}><summary><span class="ico">${c.icon}</span><div class="grow"><b>${c.name}</b><div class="small muted">${n} <span>of</span> ${c.games.length} <span>switched on</span></div></div><label class="switch" onClick=${e => e.stopPropagation()}><input type="checkbox" aria-label=${tt(c.name)} checked=${n > 0} onChange=${e => act('game.all', { ids: c.games.map(g => g.id), enabled: e.target.checked })} /><i></i></label></summary><div>${children}</div></details>`;
}

// German general knowledge: the German collection, the questions translated from English, or both. Asked once, changed in the row of the game.
const DE_Q = [['own', '📗', 'German collection'], ['translated', '🌐', 'Translated from English'], ['both', '📚', 'Both']];
const DePick = ({ s, act, small }) => html`<div class=${'de-pick' + (small ? ' small' : '')}>${DE_Q.map(([k, i, n]) => html`<button type="button" key=${k} aria-pressed=${(s.settings.deQuestions || 'both') === k} class=${small ? 'xs ' + ((s.settings.deQuestions || 'both') === k ? '' : 'sec') : k === 'both' ? '' : 'sec'} onClick=${() => act('settings.set', { deQuestions: k })}>${i} <span>${n}</span><small>${s.deCounts[k].toLocaleString('de-DE')} <span>questions</span></small></button>`)}</div>`;
const askDe = s => !!s.deCounts && !s.settings.deQuestions && s.phase === 'lobby' && !(s.evening && !s.evening.done) && s.programme?.some(p => ['game-gk', 'game-write'].includes(p.id) && p.enabled);
const DeAsk = ({ s, act }) => html`<div class="sheet" role="dialog" aria-label=${tt('Which questions do you want?')}><div class="card de-ask"><h2>🧠 <span>Which questions do you want?</span></h2><p>There are two folders for General knowledge in German.</p><${DePick} s=${s} act=${act} />
  <p class="small muted"><b>German collection:</b> <span>written in German, also about Germany.</span><br/><b>Translated from English:</b> <span>translated by an AI, more about the whole world.</span></p><p class="small muted">You can change this at any time next to General knowledge. In the Library you can look through both folders.</p></div></div>`;

const SONG_GAMES = ['game-music', 'game-reverse', 'game-chairs'];   // they play songs from the folder GameNightSongs
// One game in tonight's programme: switch, name, explanation, number of rounds
function GameRow({ g, act, s }) {
  const about = useAbout(g);
  return html`<div class=${'gm ' + (g.enabled && g.rounds ? '' : 'off')}>
        <label class="switch"><input type="checkbox" checked=${g.enabled && g.rounds > 0} disabled=${g.rounds === 0} onChange=${e => act('game.configure', { id: g.id, enabled: e.target.checked })} /><i></i></label>
        <span class="ico">${g.icon}</span><div class="grow gname"><b>${g.name}</b>${g.hearts > 0 && html` <span class="small" title="Votes for best game">❤️ ${g.hearts}</span>`}<div class="small muted">${g.rounds === 0 ? (g.played > 0 ? `All ${g.played} questions have been played` : SONG_GAMES.includes(g.id) ? 'No songs yet' : 'No questions yet — add media or questions in the Library') : g.played > 0 ? html`${g.rounds} <span>unplayed</span> · ${g.played} played` : ''}${g.missingMedia ? html` · <b style="color:var(--warn)">⚠ ${g.missingMedia} still need a video/picture</b>` : ''}</div></div>
        ${about.button}${about.text}
        <div class="gctl">${SONG_GAMES.includes(g.id) && html`<button class=${'xs ' + (g.rounds === 0 && !g.played ? '' : 'ghost')} onClick=${() => act('songs.open', { game: g.id }, 'The folder is open on the laptop. Put your songs in it.')}>🎵 <span>Add songs</span></button>`}${g.enabled && g.rounds > 0 && html`<span class="small muted">Rounds</span><${Rounds} g=${g} act=${act} />`}<span class="grow"></span>${g.played > 0 && html`<button class=${'xs ' + (g.rounds === 0 || (g.roundsToPlay > 0 && g.rounds < g.roundsToPlay) ? 'warn' : 'ghost')} title="Put the played questions of this game back into the game" onClick=${() => act('played.restore', { gameId: g.id }, 'Played questions moved back')}>↩ ${g.played} played</button>`}</div>${(g.id === 'game-gk' || (g.id === 'game-write' && !s.programme.some(p => p.id === 'game-gk' && p.enabled))) && g.enabled && s.deCounts && html`<div class="de-row"><span class="small muted">Which questions?</span><${DePick} s=${s} act=${act} small /></div>`}</div>`;
}
function RunningRow({ g, i, ev, s, act }) {
  const about = useAbout(g);
  return html`<div class=${'gm ' + (i < ev.gi ? 'off' : '')}><span class="ico">${g.icon}</span><div class="grow gname"><b>${g.name}</b>${i === ev.gi ? html` <span class="pill good">now</span>` : ''}<div class="small muted">${g.rounds} <span>${g.rounds === 1 ? 'round' : 'rounds'}</span></div></div>
        ${about.button}${about.text}${i !== ev.gi && !['playing', 'paused'].includes(s.phase) && html`<div class="gctl"><button class="xs sec" onClick=${() => act('evening.jump', { index: i })}>Jump here</button></div>`}</div>`;
}
function Planner({ s, act, openSort }) {
  const [srt, setSrt] = useState(null);
  const pr = s.programme || [], ev = s.evening;
  const on = pr.filter(g => g.enabled && g.rounds > 0), short = pr.filter(g => g.enabled && g.played > 0 && ((g.roundsToPlay > 0 && g.rounds < g.roundsToPlay) || g.rounds === 0)), rounds = on.reduce((a, g) => a + (g.roundsToPlay > 0 ? Math.min(g.roundsToPlay, g.rounds) : g.rounds), 0);
  const active = ev && !ev.done;
  return html`<div class="card planner"><div class="row"><h3 class="grow mb0">🎲 <span>${active ? "Tonight's programme" : 'Choose the games'}</span></h3>${active && html`<span class="pill acc">Game ${ev.gi + 1}/${ev.total}</span>`}</div>
    ${active ? html`<div class="mt">${ev.games.map((g, i) => srt && i > ev.gi ? null : html`<${RunningRow} key=${g.key || i} g=${g} i=${i} ev=${ev} s=${s} act=${act} />`)}</div>
      ${ev.total - ev.gi > 2 && !['playing', 'paused'].includes(s.phase) && html`<button class="block sec mt" onClick=${() => setSrt(srt ? null : 1)}>${srt ? html`✔ <span>Done</span>` : html`↕️ <span>Change the order of the next games</span>`}</button>`}
      ${srt && !['playing', 'paused'].includes(s.phase) && (() => { const next = ev.games.slice(ev.gi + 1).map(g => ({ ...g, live: pr.find(p => p.id === g.id)?.live })), save = l => act('evening.reorder', { keys: l.map(g => g.key) }); return html`<${SortButtons} list=${next} onChange=${save} /><${SortList} list=${next} onChange=${save} />`; })()}
      <button class="block ghost mt" disabled=${['playing', 'paused'].includes(s.phase)} onClick=${() => confirm('Leave the programme? Points are kept.') && act('evening.stop')}>Leave programme</button>`
    : html`<p class="small muted">Switch on what you want to play. Tap a row to see its games. ${ev?.done ? 'The last programme is finished — pick again to start a new one.' : ''}</p>
      <div class="mt">${byCategory(pr).map(c => html`<${Category} key=${c.id} c=${c} act=${act}>${c.games.map(g => html`<${GameRow} key=${g.id} g=${g} act=${act} s=${s} />`)}<//>`)}</div>
      ${s.quickTest && html`<button class="block sm warn mt" onClick=${() => act('game.quickTestOff', {}, 'Normal lengths restored')}>↩ Back to normal lengths</button>`}
      ${openSort && on.length > 1 && html`<button class="block sm sec mt" onClick=${openSort}>↕️ <span>Order of the games</span></button>`}
      ${short.length > 0 && html`<div class="banner">⚠ Not enough unplayed questions left: ${short.map(g => `${g.icon} ${g.name} (${g.rounds} left${g.roundsToPlay > 0 ? ', ' + g.roundsToPlay + ' needed' : ''})`).join(' · ')}. Add questions in the Library, lower the rounds, or move the played ones back with the ↩ button.</div>`}
      <div class="row gap mt"><span class="grow small muted">${on.length} game${on.length === 1 ? '' : 's'} · ${rounds} rounds · roughly ${Math.round(rounds * 1.5)} min of quiz time</span></div>`}</div>`;
}

function GameResult({ s, act }) {
  const g = s.gameResult;
  return html`<div class="card"><div class="row"><h3 class="grow mb0">🏁 ${g.name}: <span>${tt('points')}</span></h3><button class="xs sec" onClick=${() => act('game.settle', {}, 'Recalculated')}>Recalculate</button></div>
    <div class="list mt">${g.rows.map(r => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${30} ring=${r.color} /><span class="grow">${r.name} <span class="muted small">${r.raw === null ? '–' : fmtPts(r.raw) + (g.lower ? ' s' : ' pts')}</span></span><span class="sc">+${fmtPts(r.points)}</span></div>`)}</div>
    <p class="small muted mt">Ties share the better place; the next one skips ahead. Fix a result and these update by themselves (the ledger shows the difference).</p></div>`;
}

// The evening is over: the result stays in Game → History, and Live is ready for the next one with the same people.
const closeCeremony = act => confirm(tt('Close the ceremony?') + '\n\n' + tt('The result stays in Game → History. Players and teams stay too. The picture of the night disappears from the TV and the phones, so save it first if you want to keep it.')) && act('game.new', { keepPlayers: true }, 'Ready for the next evening');
function Ceremony({ s, act }) {
  const f = s.final, done = f && f.step >= f.total;
  const inAwards = f?.next === 'award';
  return html`<div>${f?.finale ? html`<p class="muted">${tt('Everybody has seen who won. Now the awards, then the final table.')}</p>` : html`<p class="muted">First the awards, then the podium: 3rd, 2nd and the winner. One more tap shows the whole table. The TV and phones show only what you've revealed.</p>`}
    ${f?.awardsTotal > 0 && html`<p class="small">🏅 <span>Awards shown:</span> <b>${f.awardStep}/${f.awardsTotal}</b>${f.awardStep > 0 && inAwards ? html` · ${AWARDS[f.awards[f.awardStep - 1].key]?.icon} ${tt(AWARDS[f.awards[f.awardStep - 1].key]?.title)}` : ''}</p>`}
    ${inAwards && html`<button class="block ghost" onClick=${() => act('awards.skip')}>Skip the awards</button>`}
    <div class="grid2 mt"><button class=${f?.auto ? 'warn' : 'sec'} disabled=${done && !f?.auto} onClick=${() => act('game.autoReveal')}>🎬 Play automatically</button><button class="sec" onClick=${() => act('game.revealReset')}>Hide all / restart</button></div>
    ${f?.table && html`<div class="grid2 mt"><button class=${f.tableOn ? 'good' : 'sec'} onClick=${() => act('final.table', { on: true })}>📋 <span>${tt('Final table')}</span></button><button class=${f.tableOn ? 'sec' : 'good'} onClick=${() => act('final.table', { on: false })}>🏆 <span>${tt('The winner')}</span></button></div>`}
    <p class="small muted">Put the TV on the display page first and click it once so the fanfare can play.</p>
    ${f && html`<p class="small muted mt">${f.step}/${f.total} steps</p><${Crown} c=${f.crown} /><div class="list">${f.revealed.map(r => html`<div class="row" key=${r.id}><b>${r.rank}.</b><span class="grow">${r.name}</span><b>${f.finale ? (r.lasted ? tt('Question') + ' ' + r.lasted : '👑') : fmtPts(r.score)}</b></div>`)}</div>`}
    ${!done && html`<button class="block ghost mt" onClick=${() => closeCeremony(act)}>✕ <span>Close the ceremony</span></button>`}</div>`;
}

// The films before the games: always, only the ones nobody has seen here, or none
const Films = ({ s, act }) => html`<div class="seg films mt" role="group" aria-label=${tt('Films before the games')}>${[['all', '🎬 ' + tt('All films')], ['new', tt('Only new ones')], ['off', tt('No films')]].map(([k, t]) => html`<button type="button" key=${k} class=${s.settings.films === k ? 'on' : ''} aria-pressed=${s.settings.films === k} onClick=${() => act('settings.set', { films: k })}>${t}</button>`)}</div>`;
function Intro({ s, act }) {
  const c = s.evening?.current; if (!c) return null;
  return html`<div class="card center"><div style="font-size:56px">${c.icon}</div><h2>${c.name}</h2><div class="intro-about"><${Explain} g=${c} /></div><${AnyLang} g=${c} /><p class="mb0"><${Worth} c=${c} /></p><p class="small muted">${c.rounds} <span>${c.rounds === 1 ? 'round' : 'rounds'}</span> · <span>${screenText('everyone sees the text above on the TV and their phone')}</span></p>
    ${s.settings.timeMode !== 'normal' && html`<p class="small">⏱ <b>${tt(s.settings.timeMode === 'off' ? 'No timer' : 'More time than usual')}</b></p>`}
    ${c.film && s.skip && html`<button class="block sec mt" onClick=${() => act('film.skip')}>⏩ <span>${tt('Skip the film')}</span></button>`}<${Films} s=${s} act=${act} />
    ${s.settings.narrator !== 'off' && html`<button class="block sec mt" onClick=${() => act('narrator.again')}>🎙 <span>Read the rules aloud again</span></button>`}
    ${c.canTest && html`<button class="block sec mt" onClick=${() => act('practice.start')}>🧪 Play a test round first (no points)</button>`}
    ${c.hostNote && html`<div class="card" style="background:var(--bg);text-align:left;border:1px solid var(--accent,#7c6cff)"><b class="small">📣 Read aloud (only you see this)</b><p style="font-size:1.05rem;line-height:1.5;margin:6px 0 0">${c.hostNote}</p></div>`}
    ${s.canBack && html`<button class="block ghost mt" onClick=${() => act('step.back', {}, 'Went back one step')}>◀ Back one step (undo)</button>`}</div>`;
}

function Tiebreak({ s, act }) {
  if (s.phase !== 'ended') return null;
  if (!(s.tied?.length > 1) && !s.tiebreak) return null;
  return html`<div class="card"><h3>🍌 Tie for first place</h3>
    ${s.tied?.length > 1 && html`<p>${s.tied.join(' & ')} have the same score. Decider: <b>banana in the box</b>. Flip a coin to decide who starts.</p>`}
    ${s.tiebreak ? html`<div class="result good">🪙 ${s.tiebreak.starter} starts!</div><p class="small muted">Tied: ${s.tiebreak.names.join(', ')}. Add the winner's bonus point in the Scores tab afterwards if you like.</p>
      <div class="grid2 mt"><button class="sec" onClick=${() => act('tiebreak.flip')} disabled=${!(s.tied?.length > 1)}>Flip again</button><button class="ghost" onClick=${() => act('tiebreak.clear')}>Clear</button></div>`
      : html`<button class="block mt" onClick=${() => act('tiebreak.flip')}>🪙 Flip the coin</button>`}</div>`;
}

function QuipControls({ s, act }) {
  const r = s.round, q = r.quip, by = Object.fromEntries(s.players.map(p => [p.id, p.name])), byA = Object.fromEntries((r.answers || []).map(a => [a.id, a]));
  const list = q.order || [];
  return html`<div class="card" style="background:var(--bg)"><b>${r.draw ? '🎨 Drawings' : '😂 Funniest answer'}</b>
    ${q.stage === 'show' && html`<p class="small muted">Answer ${q.shown} of ${q.total} is on the TV.</p>
      ${q.shown < q.total && html`<button class="block ghost mt" onClick=${() => act('quip.open')}>Skip: show all and open voting</button>`}`}
    ${q.stage === 'vote' && html`<p class="small">🗳 Voting is open · <b>${q.votedIds.length} of ${s.players.length}</b> have voted</p>`}
    <div class="list mt">${list.map((id, k) => html`<div class="small" key=${id}>${k < q.shown || q.stage !== 'show' ? '📺' : '⬜'} <b>${by[byA[id]?.playerId] || '?'}</b>: ${byA[id]?.image ? '🎨' : byA[id]?.text}</div>`)}</div></div>`;
}

// The one big button: always at the same place, always the next step.
function nextAction(s, act, openAsk, sort) {
  const r = s.round, ph = s.phase, ev = s.evening, left = r ? s.players.length - new Set(r.answeredIds).size : 0, go = (label, op, args, cls = 'good') => ({ label, cls, run: () => act(op, args || {}) });
  const pl = s.playlist.id ? s.library.playlists.find(p => p.id === s.playlist.id) : null, nextItem = pl && s.library.items.find(i => i.id === (s.playlist.order || pl.itemIds)[s.playlist.index + 1]);
  const start = () => {
    const on = chosenGames(s); if (!on.length) return ph === 'lobby' ? { label: '🎲 ' + tt('Choose at least one game'), cls: 'sec', wait: true, run: () => {} } : null;
    return { label: '▶ ' + tt('Start the evening'), cls: 'good', sure: !s.players.length, sureText: 'Nobody has joined yet. Tap again to start anyway', run: () => { if (s.spotifySongs > 0) { sort.open(); openAsk(); } else act('evening.start', { order: sort.on ? SORTED.ids : on.map(g => g.id) }); } };
  };
  if (ph === 'finale') return finaleAction(s, act);
  if (s.show) return { ...go(s.show.stage === 'trail' && s.show.choose ? '▶ ' + tt('Next') : '⏩ ' + tt('Skip'), 'show.next'), cls: 'sec' };
  if (ph === 'intro') return go('▶ ' + tt('Start') + ' ' + (ev?.current?.name || ''), 'evening.next');
  if (ph === 'ready' && r.party && !r.party.mode) return { label: '👆 ' + tt('Choose: on the phones or for real?'), cls: 'sec', wait: true, run: () => {} };
  if (ph === 'ready') return go('▶ ' + tt('Start round'), 'round.start');
  if (ph === 'paused') return go('▶ ' + tt('Resume'), 'round.resume');
  if (ph === 'playing' && r.party?.mode === 'live') return r.party.stage === 'stopped' ? go('🎵 ' + tt('Next song'), 'party.next') : { label: '🎵 ' + tt('It stops by itself …'), cls: 'sec', wait: true, run: () => {} };
  if (ph === 'playing' && r.party) return { ...go('■ ' + tt('Close round'), 'round.close', {}, 'bad'), sure: true };
  if (ph === 'playing') return { ...go('■ ' + tt(r.kind === 'manual' ? 'Finish game' : 'Close round') + (r.kind !== 'manual' && left > 0 ? ` (${s.players.length - left}/${s.players.length})` : ''), 'round.close', {}, 'bad'), sure: r.kind !== 'manual' && left > 0 };
  if (ph === 'closed') {
    if (r.kind === 'quip' && r.quip?.stage === 'show') return go(r.quip.shown < r.quip.total ? `▶ ${tt(r.draw ? 'Show drawing' : 'Show answer')} ${r.quip.shown + 1}/${r.quip.total}` : '🗳 ' + tt('Open voting'), 'quip.next');
    return go('📺 ' + tt(r.kind === 'manual' ? 'Show results' : r.kind === 'quip' ? 'Reveal votes & results' : r.kind === 'bluff' ? 'Reveal the real title' : 'Reveal answer & results') + (s.pendingReviews ? ` (${s.pendingReviews} ?)` : ''), 'round.reveal');
  }
  if (ph === 'revealed') {
    if (s.displays > 0 && r?.revealedAt && now() - r.revealedAt < showMs(r)) return { label: '👀 ' + screenText('Look at the TV!'), cls: 'sec', wait: true, run: () => {} };   // nobody skips the answers by accident
    const gr = s.gameResult;
    if (s.practice) return go('✔ ' + tt(ev && !ev.done ? 'Test done, now for real' : 'Finish practice'), 'practice.end');
    if (gr && r && gr.roundNo === r.no && !gr.shown) return go('🏁 ' + tt('Show the game table'), 'game.showResult');
    if (ev && !ev.done) return go((ev.ii + 1 < ev.games[ev.gi].rounds ? `${tt('Next round')} (${ev.ii + 2}/${ev.games[ev.gi].rounds})` : ev.gi + 1 < ev.total ? `${tt('Next game')}: ${ev.games[ev.gi + 1].name}` : tt('Finish the programme')) + ' →', 'evening.next');
    if (!ev && nextItem) return go(tt('Next round') + ' →', 'playlist.next');
    return start();
  }
  if (ph === 'ended') { const f = s.final; if (f && !f.next && f.table && !f.tableOn) return go('📋 ' + tt('Show the final table'), 'final.table', { on: true }); if (!f || !f.next) return { label: '✔ ' + tt('Close the ceremony'), cls: 'good', run: () => closeCeremony(act) }; return go(f.next === 'award' ? `🏅 ${tt('Next award')} (${f.awardStep + 1}/${f.awardsTotal})` : f.next === 'winner' ? '🥁 ' + tt('Reveal the winner!') : f.next === 'more' ? '▶ ' + tt('Next') : f.next === 'table' ? '📋 ' + tt('Show the rest of the table') : `▶ ${tt('Reveal')} ${tt(f.next)}`, 'game.revealNext'); }
  return start();
}
function ActionBar({ s, act, openAsk, sort }) {
  const a = nextAction(s, act, openAsk, sort), [block, setBlock] = useState(false), [sure, setSure] = useState(false), key = `${s.phase}|${s.round?.id}|${s.round?.party?.mode}|${s.round?.party?.mode === 'live' && s.round.party.stage}|${s.evening?.gi}|${s.final?.step}|${s.final?.awardStep}|${s.round?.quip?.shown}|${s.gameResult?.shown}|${s.finale?.stage}|${!!s.finale?.pausedAt}|${sort.on}|${s.show?.stage}`;
  // a second tap right after the screen changed is almost always an accident
  useEffect(() => { setBlock(true); setSure(false); const t = setTimeout(() => setBlock(false), s.phase === 'playing' ? 1500 : 600); return () => clearTimeout(t); }, [key]);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  if (!a) return null;
  if (a.two) return html`<div class="action two even">${a.two.map(x => html`<button key=${x.label} class=${x.cls} disabled=${block} onClick=${x.run}>${x.label}</button>`)}</div>`;
  const alone = (s.phase === 'revealed' && s.autoContinueAt) || (s.phase === 'closed' && s.round?.alone);
  if (alone && !a.wait) return html`<div class="action two"><button class="warn pause" onClick=${() => act('round.hold')}>✋ <span>${tt('Hold')}</span></button><button class=${'block ' + a.cls} disabled=${block} onClick=${() => a.run()}>${a.label}</button></div>`;
  const pause = s.phase === 'playing' && !['reaction', 'manual'].includes(s.round?.kind);
  return html`<div class=${'action' + (pause ? ' two' : '')}>${pause && html`<button class="warn pause" onClick=${() => act('round.pause')}>⏸ <span>Pause</span></button>`}<button class=${'block ' + (sure ? 'warn' : a.cls)} disabled=${block || a.wait} onClick=${() => { if (a.sure && !sure) { setSure(true); return; } a.run(); }}>${sure ? a.sureText ? tt(a.sureText) : s.round?.party ? 'The game is still running. Tap again to end it' : 'Not everybody has answered. Tap again to close' : a.label}</button></div>`;
}

// Blink quiz: how long the picture is shown, decided before every round.
function BlinkSlider({ r, act }) {
  const [v, setV] = useState(r.flashSec); useEffect(() => setV(r.flashSec), [r.flashSec, r.id]);
  const set = n => { setV(n); act('round.update', { flashSec: n }); };
  return html`<div class="blink"><b>👀 How long is the picture shown?</b><div class="blink-now">${v} <small>${v === 1 ? 'second' : 'seconds'}</small></div>
    <input type="range" min="1" max="5" step="1" value=${v} aria-label="Seconds" onInput=${e => setV(Number(e.target.value))} onChange=${e => set(Number(e.target.value))} />
    <div class="blink-marks">${[[1, 'hard'], [3, 'medium'], [5, 'easy']].map(([n, t]) => html`<button type="button" key=${n} class=${v === n ? 'on' : ''} onClick=${() => set(n)}><b>${n} s</b> <span>${t}</span></button>`)}</div></div>`;
}

function Live({ s, act, st, step, setStep }) {
  useTick(200); const [ask, setAsk] = useState(false), [sorting, setSorting] = useState(false);
  const r = s.round, ph = s.phase, c = r ? clock(r) : null;
  const pl = s.playlist.id ? s.library.playlists.find(p => p.id === s.playlist.id) : null;
  const nextItem = pl && s.library.items.find(i => i.id === (s.playlist.order || pl.itemIds)[s.playlist.index + 1]);
  const ev = s.evening, gr = s.gameResult, needTable = ph === 'revealed' && !!gr && !!r && gr.roundNo === r.no && !gr.shown;
  const running = !!ev && !ev.done, sort = { on: sorting && !running, open: () => setSorting(true) };
  useEffect(() => { if (running) { setSorting(false); setAsk(false); } }, [running]);
  if (ph === 'lobby' && !running && !s.practice && step !== 'games') return step === 'join' ? html`<div><${JoinStep} s=${s} act=${act} /><${MoreOptions} s=${s} act=${act} /><div class="action"><button class="block good" disabled=${!s.players.length} onClick=${() => { vibrate(20); setStep('games'); scrollTo(0, 0); }}>${s.players.length ? html`${tt('Everybody is in')} →` : tt('Waiting for the first player …')}</button></div></div>` : html`<${StartHere} setStep=${setStep} />`;
  if (sort.on) return html`<div><${SortGames} s=${s} act=${act} ask=${ask} setAsk=${setAsk} close=${() => setSorting(false)} /><${ActionBar} s=${s} act=${act} sort=${sort} openAsk=${() => { setAsk(true); setTimeout(() => document.querySelector('.music-ask')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }} /></div>`;
  return html`<div>
    ${s.practice && html`<div class="card" style="border:2px solid var(--warn)"><b>${s.evening && !s.evening.done ? '🧪 Test round — no points are awarded.' : '🧪 Practice round — no points are awarded.'}</b><p class="small muted">Use the big button at the bottom (start, close, reveal). When everybody knows how it works:</p>
      <div class="grid2"><button class="sec" onClick=${() => act('practice.start')}>${s.evening && !s.evening.done ? '🔁 Another test round' : '🔁 Another practice round'}</button><button class="good" onClick=${() => act('practice.end', {}, 'Practice finished — points count again')}>✔ <span>${s.evening && !s.evening.done ? 'Test done, now for real' : 'Finish practice'}</span></button></div></div>`}
    <${StageHint} st=${st} />
    ${ph === 'lobby' && !s.practice && html`<${StepHead} n=${2} title="Let's choose today's games" /><button type="button" class="xs ghost" onClick=${() => setStep('join')}>◀ ${s.players.length} <span>${s.players.length === 1 ? 'player' : 'players'}</span></button>`}
    ${!s.practice && !s.evening && ph === 'revealed' && html`<div class="card"><b>🧪 Practice round</b><p class="small muted">Let everybody test their phone before the real game starts. Nothing is scored.</p><button class="block sec" onClick=${() => act('practice.start')}>▶ Play a practice round (no points)</button></div>`}
    ${ph === 'finale' && html`<${FinaleHost} s=${s} act=${act} />`}
    ${ph === 'intro' && (s.show ? html`<${JourneyHost} s=${s} act=${act} />` : html`<${Intro} s=${s} act=${act} />`)}
    ${!['intro', 'lobby', 'finale'].includes(ph) && html`<div class="card">
      <div class="row"><span class=${'pill ' + (ph === 'playing' ? 'good' : ph === 'paused' ? 'warn' : 'acc')}>${PHASE[ph]}</span><span class="grow"></span><span class="muted small">${s.players.length} players${s.settings.lobbyLocked ? ' · 🔒 locked' : ''}</span></div>
      ${r && ph !== 'lobby' && ph !== 'ended' && html`<div class="mt"><div class="muted small">Round ${r.no} · ${tt(KIND[r.kind])}</div><h2>${/^Round \d+$/.test(r.title) ? html`Round ${r.no}` : r.title}</h2>
        ${r.prompt && html`<${AfterFlash} round=${r} phase=${ph}><p>${r.prompt}</p><//>`}
        ${r.hilo && !c.reading && html`<${AfterFlash} round=${r} phase=${ph}><${HiloHost} h=${r.hilo} /><//>`}
        ${r.party && ph === 'ready' && html`<${PartyAsk} s=${s} act=${act} />`}${r.party && ph !== 'ready' && html`<${PartyHost} s=${s} act=${act} />`}
        ${r.flashSec > 0 && ph === 'ready' && html`<${BlinkSlider} r=${r} act=${act} />`}
        ${r.flashSec > 0 && ['playing', 'paused'].includes(ph) && html`<div class="small muted">🖼️ The picture is shown to the players only (not on this screen). The question appears after ${r.flashSec} seconds.</div>`}
        ${r.readAloud && html`<div class="card" style="background:var(--bg);border:1px solid var(--accent,#7c6cff)"><b class="small">📣 Read this out loud (players don't see it)</b><p style="font-size:1.5rem;font-weight:700;margin:6px 0 0">${r.readAloud}</p></div>`}
        ${r.spotify && html`<div class="small muted">🟢 The music plays from Spotify on this laptop.</div>`}
        ${s.musicError && html`<div class="banner">⚠ Spotify: ${s.musicError}</div>`}
        ${s.displays === 0 && r.mediaUrl && ['audio', 'video', 'image', 'doodle', 'outline'].includes(r.mediaType) && html`<div class="small muted">📺 No TV screen is connected — the ${r.mediaType === 'audio' ? 'sound' : r.mediaType === 'video' ? 'video' : 'picture'} shows on this device.</div><div><${Hold} round=${r} quiet=${true} /><${Media} round=${r} phase=${s.phase} className="tv-media" reversible=${true} /><${Letters} round=${r} /></div>`}
        ${!['manual', 'quip', 'hilo', 'party'].includes(r.kind) && !(s.settings.hostBlind && ['ready', 'playing', 'paused', 'closed'].includes(ph) && !r.practice) && html`<p class="small"><span class="muted">Answer:</span> <b>${r.kind === 'choice' ? r.options[r.correctIndex] : r.kind === 'reaction' || r.kind === 'majority' ? '—' : r.kind === 'stopclock' ? r.answer + ' s' : r.answer}</b></p>`}
        ${['playing', 'paused'].includes(ph) && !['manual', 'hilo', 'party'].includes(r.kind) && html`<div class="big center">${c.countdown > 0 ? 'Starts in ' + Math.ceil(c.countdown / 1000) : c.reading ? html`<span class="reads">🎙 <span>George is reading…</span></span>` : c.remaining != null ? fmtSec(c.remaining) + 's' : r.kind === 'reaction' ? 'Waiting for signal…' : fmtSec(Math.max(0, c.sinceStart)) + 's'}</div>`}
        ${r.note && html`<p class="small muted">${r.note}</p>`}</div>`}
      ${r?.hasVoice && html`<${ReadSwitch} s=${s} act=${act} />`}
      <div class="stack mt">
        ${['playing', 'paused'].includes(ph) && r.kind !== 'reaction' && r.kind !== 'manual' && html`<div class="grid2">${ph === 'paused' && html`<button class="sec" onClick=${() => act('round.close')}>■ Close round</button>`}
          ${r.timeLimitSec > 0 && html`<button class="sec" onClick=${() => act('round.extend', { sec: 30 })}>⏱ +30 s</button>`}</div>`}
        ${ph === 'closed' && r.bluff && html`<${BluffHost} s=${s} />`}
        ${ph === 'closed' && r.kind === 'quip' && r.quip && html`<${QuipControls} s=${s} act=${act} />`}
        ${s.canBack && html`<button class="block ghost" onClick=${() => act('step.back', {}, 'Went back one step')}>◀ Back one step (undo)</button>`}
        ${ph === 'ready' && ev && html`<button class="block ghost" onClick=${() => act('evening.next')}>Skip this round</button>`}
        ${needTable && html`<p class="small muted center">Everybody sees the answers now. The button below shows the game table on the TV and the phones.</p>`}
        ${ph === 'revealed' && s.autoContinueAt && html`<${AutoNext} at=${s.autoContinueAt} act=${act} table=${needTable} />`}
        ${ph === 'revealed' && ev?.done && html`<p class="muted center">🎉 Programme finished — go to the Game tab to end the game.</p>`}
        ${ph === 'revealed' && !ev && pl && !nextItem && html`<p class="muted center">End of "${pl.name}"</p>`}
        ${ph === 'ended' && html`<h3>🏆 Final ceremony</h3><${Ceremony} s=${s} act=${act} />`}
      </div>
    </div>`}
    ${['ready', 'playing', 'paused', 'closed', 'revealed'].includes(ph) && html`<${BadQuestion} s=${s} act=${act} />`}
    ${!s.practice && ['intro', 'ready', 'playing', 'paused', 'closed', 'revealed'].includes(ph) && html`<${MoreRounds} s=${s} act=${act} />`}
    ${ph === 'ended' && s.final?.fav && html`<div class="card"><h3>❤️ <span>Best game of the evening</span></h3><p class="small muted">Everybody votes on the phone.</p><p>${s.final.fav.voted}/${s.players.filter(p => !p.bot).length} <span>votes</span></p>
      ${s.final.fav.result.map(x => html`<div class="row" key=${x.key}><span>${x.icon}</span><span class="grow">${x.name}</span><b>❤️ ${x.votes}</b></div>`)}</div>`}
    ${ph === 'ended' && html`<${SouvenirCard} s=${s} />`}
    ${ph !== 'finale' && (!ev || ev.done || ['lobby', 'ended'].includes(ph)) && html`<${Planner} s=${s} act=${act} openSort=${!running && ph === 'lobby' ? sort.open : null} />`}
    ${ev && !ev.done && !['lobby', 'ended', 'finale'].includes(ph) && html`<details class="card"><summary>Programme (${ev.gi + 1}/${ev.total})</summary><${Planner} s=${s} act=${act} /></details>`}
    <${Tiebreak} s=${s} act=${act} />
    ${s.gameResult && (ph === 'intro' || (ph === 'revealed' && r && s.gameResult.roundNo === r.no)) && html`<${GameResult} s=${s} act=${act} />`}
    ${ph === 'ready' && r && !['manual', 'party'].includes(r.kind) && html`<${RoundSetup} s=${s} act=${act} />`}
    ${r && r.kind === 'manual' && ['playing', 'paused', 'closed', 'revealed'].includes(ph) && html`<${ManualPanel} s=${s} act=${act} />`}
    ${r && r.kind !== 'manual' && !(r.party) && !(r.hilo && ph !== 'revealed') && ['playing', 'paused', 'closed', 'revealed'].includes(ph) && html`<${Answers} s=${s} act=${act} />`}
    ${ph === 'lobby' && html`<${MoreOptions} s=${s} act=${act} />`}
    ${['ready', 'revealed', 'closed', 'intro'].includes(ph) && html`<details class="card"><summary>Pick a single round by hand</summary><${Picker} s=${s} act=${act} /></details>`}
    <${ActionBar} s=${s} act=${act} sort=${sort} openAsk=${() => { setAsk(true); setTimeout(() => document.querySelector('.music-ask')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }} />
  </div>`;
}

// The Wi-Fi code on the TV: guests scan it first, then the code of the game.
function WifiCard({ s, act }) {
  const w = s.settings.wifi, [open, setOpen] = useState(false), [name, setName] = useState(''), [pass, setPass] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState('');
  const edit = () => { setErr(''); setName(w?.name || ''); setPass(w?.pass || ''); setShow(false); setOpen(true); };
  const save = async e => { e.preventDefault(); setErr(''); try { await rpc('settings.set', { wifi: { name, pass } }); setOpen(false); } catch (x) { setErr(x.message); } };
  return html`<div class="wifi mt">${!open ? html`<div class="row gap"><div class="grow">📶 ${w ? html`<b>${w.name}</b> <span class="small muted">The Wi-Fi code is on the TV.</span>` : html`<b>Wi-Fi code on the TV</b><div class="small muted">Guests scan it and are on your Wi-Fi.</div>`}</div><button class="sm sec" onClick=${edit}>${tt(w ? 'Change' : 'Set up')}</button></div>`
    : html`<form onSubmit=${save}><label>Name of your Wi-Fi<input value=${name} maxlength="32" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck=${false} onInput=${e => setName(e.target.value)} /></label>
      <label class="mt">Password<div class="row gap"><input class="grow" type=${show ? 'text' : 'password'} value=${pass} maxlength="63" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck=${false} onInput=${e => setPass(e.target.value)} /><button type="button" class="sm sec" onClick=${() => setShow(!show)}>${tt(show ? 'Hide' : 'Show')}</button></div></label>
      <p class="small muted">Use the Wi-Fi this computer is in. The password stays on this computer, but everybody who scans the code gets on your Wi-Fi.</p>${err && html`<div class="err">${tt(err)}</div>`}
      <div class="row gap"><button class="grow good" disabled=${!name.trim()}>Show it on the TV</button>${w && html`<button type="button" class="sec" onClick=${async () => { await act('settings.set', { wifi: null }); setOpen(false); }}>Remove</button>`}<button type="button" class="sec" onClick=${() => setOpen(false)}>Cancel</button></div></form>`}</div>`;
}
// Before the evening, one thing at a time: start here -> everybody joins -> choose the games -> go
function StartHere({ setStep, info }) {
  return html`<div class="starter"><div class="st-ico">🎲</div><h1>${tt('Game Night')}</h1><button type="button" class="big good" onClick=${() => { vibrate(20); setStep('join'); }}>▶ ${tt('Start game here')}</button></div>`;
}
const StepHead = ({ n, title, sub }) => html`<div class="st-head"><span>${n}/2</span><h1>${tt(title)}</h1>${sub && html`<p class="muted">${sub}</p>`}</div>`;
function JoinStep({ s, act }) {
  const n = s.players.length, here = !s.settings.stage && !s.displays;
  return html`<div class="starter join"><${StepHead} n=${1} title="Everybody joins first" sub=${tt(here ? 'Scan this code with the phone camera and tap the link.' : 'Scan the code on the big screen with the phone camera and tap the link.')} />
    ${here && html`<img class="qr" src=${'/api/qr.png?u=' + encodeURIComponent(s.info.joinUrl)} alt="QR" /><p class="mt mb0"><b>${s.info.joinUrl}</b></p>`}
    <div class="st-count"><b>${n}</b> <span>${n === 1 ? 'player' : 'players'}</span></div>
    <div class="st-names">${s.players.map(p => html`<span key=${p.id} class=${p.connected === false && !p.bot ? 'gone' : ''}><${Avatar} p=${p} size=${58} /><b>${p.name}</b></span>`)}</div></div>`;
}
function MoreOptions({ s, act }) {
  const free = !s.evening || s.evening.done;
  return html`<details class="more"><summary>⚙️ <span>More options</span></summary>
    <${Codes} s=${s} act=${act} />
    ${free && html`<div class="card"><${HostPlays} s=${s} act=${act} /></div>`}
    ${free && !s.practice && html`<div class="card"><b>🧪 Practice round</b><p class="small muted">Let everybody test their phone before the real game starts. Nothing is scored.</p><button class="block sec" onClick=${() => act('practice.start')}>▶ Play a practice round (no points)</button></div>`}
    ${free && !s.quickTest && html`<div class="card"><b>⚡ <span>Short evening</span></b><p class="small muted">Every game has only 2 rounds. Good for a first try.</p><button class="block sec" onClick=${() => act('game.quickTest', { rounds: 2 }, 'Quick test: 2 rounds per game')}>⚡ <span>2 rounds per game</span></button></div>`}
    <div class="card"><b>📺 <span>With a TV</span></b><p class="small muted mb0">Connect the TV, press F2, move the new window to the TV and press F11. Without a TV, this screen is enough.</p></div>
    <details class="card"><summary>Pick a single round by hand</summary><${Picker} s=${s} act=${act} /></details></details>`;
}
function Codes({ s, act }) {
  const [k, setK] = useState(''), url = k === 'host' ? s.info.base + '/?view=host' : s.info.joinUrl;
  return html`<div class="card center codes"><h3>📱 <span>QR codes</span></h3><div class="grid2"><button class=${k === 'player' ? '' : 'sec'} aria-pressed=${k === 'player'} onClick=${() => setK(k === 'player' ? '' : 'player')}>👥 <span>For the players</span></button><button class=${k === 'host' ? '' : 'sec'} aria-pressed=${k === 'host'} onClick=${() => setK(k === 'host' ? '' : 'host')}>🎛 <span>For the game master</span></button></div>
    ${k && html`<div key=${k}><img class="qr" src=${'/api/qr.png?u=' + encodeURIComponent(url)} alt="QR" /><p class="mt mb0"><b>${url}</b></p><p class="small muted">${k === 'host' ? 'Scan it with your phone or tablet and you control the game from there. The laptop can stay in the background.' : 'Scan it to join the game. The same code is on the TV.'}</p></div>`}<${WifiCard} s=${s} act=${act} /></div>`;
}
function People({ s, act, toast }) {
  const [n, setN] = useState(2), [edit, setEdit] = useState(null), [name, setName] = useState('');
  const unassigned = s.players.filter(p => !p.teamId);
  const teamPhoto = async (teamId, f) => { if (!f) return; const fd = new FormData(); fd.append('file', f); fd.append('teamId', teamId); const r = await fetch('/api/host/team-photo', { method: 'POST', headers: { 'x-host': '1' }, body: fd }); if (!r.ok) toast('Upload failed'); };
  const PRow = p => html`<div class="row gap" key=${p.id}><${Avatar} p=${p} size=${36} /><div class="grow">${edit === p.id
      ? html`<input value=${name} onInput=${e => setName(e.target.value)} onKeyDown=${e => e.key === 'Enter' && (act('player.rename', { playerId: p.id, name }), setEdit(null))} />`
      : html`<b>${p.name}</b> ${p.bot ? '🤖' : ''} ${!p.connected && !p.bot && html`<span class="muted small">offline</span>`}`}</div>
    ${s.teams.length > 0 && html`<select style="width:auto;min-height:36px;padding:4px" value=${p.teamId || ''} onChange=${e => act('team.assign', { playerId: p.id, teamId: e.target.value || null })}><option value="">No team</option>${s.teams.map(t => html`<option value=${t.id}>${t.name}</option>`)}</select>`}
    ${edit === p.id ? html`<button class="xs" onClick=${() => { act('player.rename', { playerId: p.id, name }); setEdit(null); }}>Save</button>` : html`<button class="xs sec" onClick=${() => { setEdit(p.id); setName(p.name); }}>✎</button>`}
    <button class="xs ghost" onClick=${() => confirm(`Remove ${p.name}?`) && act('player.remove', { playerId: p.id })}>✕</button></div>`;
  return html`<div>
    <${Codes} s=${s} act=${act} />
    <div class="card center"><p class="small muted mb0">TV: <b>${s.info.base}/?view=display</b></p>
      <div class="grid2 mt"><button class=${s.settings.lobbyLocked ? 'warn' : 'sec'} onClick=${() => act('settings.set', { lobbyLocked: !s.settings.lobbyLocked })}>${s.settings.lobbyLocked ? '🔒 Lobby locked' : '🔓 Lobby open'}</button>
        <button class="sec" onClick=${() => act('settings.set', { joinCode: s.joinCode ? '' : String(Math.floor(1000 + Math.random() * 9000)) })}>${s.joinCode ? `Code ${s.joinCode} ✕` : 'Require join code'}</button></div></div>
    <div class="card"><div class="row"><h3 class="grow mb0">Teams</h3><label class="inl" style="margin:0"><input type="checkbox" checked=${s.settings.teamsEnabled} onChange=${e => act('settings.set', { teamsEnabled: e.target.checked })} />Team mode</label></div>
      ${s.settings.teamsEnabled && html`<div class="stack mt"><label class="small">Team result<select value=${s.settings.teamScoring} onChange=${e => act('settings.set', { teamScoring: e.target.value })}><option value="avg">Average of its members (fair for different team sizes)</option><option value="sum">Sum of its members</option></select></label>
        <label class="inl small" style="margin:0"><input type="checkbox" checked=${s.settings.blockTeamVotes} onChange=${e => act('settings.set', { blockTeamVotes: e.target.checked })} />Funniest answer: block votes for teammates' answers</label></div>`}
      ${s.settings.teamsEnabled && html`<div class="row gap mt"><input type="number" min="1" max="20" value=${n} onInput=${e => setN(+e.target.value)} style="width:80px" />
        <button class="sm grow" onClick=${() => act('team.create', { count: 1 })}>+ Add team</button>
        <button class="sm sec grow" onClick=${() => confirm(`Shuffle all players into ${n} teams?`) && act('team.random', { teamCount: n })}>🎲 Random ${n}</button></div>
        <div class="list mt">${s.teams.map(t => html`<div key=${t.id}><div class="row gap"><${Avatar} p=${t} size=${36} ring=${t.color} />
          <div class="grow">${edit === t.id ? html`<input value=${name} onInput=${e => setName(e.target.value)} />` : html`<b style=${'color:' + t.color}>${t.name}</b> <span class="muted small">${s.players.filter(p => p.teamId === t.id).length} players</span>`}</div>
          ${edit === t.id ? html`<button class="xs" onClick=${() => { act('team.update', { teamId: t.id, name }); setEdit(null); }}>Save</button>` : html`<button class="xs sec" onClick=${() => { setEdit(t.id); setName(t.name); }}>✎</button>`}
          <label class="btn xs sec" style="margin:0;color:var(--text)">📷<input hidden type="file" accept="image/*" onChange=${e => teamPhoto(t.id, e.target.files[0])} /></label>
          <button class="xs ghost" onClick=${() => confirm(`Delete ${t.name}?`) && act('team.delete', { teamId: t.id })}>✕</button></div>
          <div class="chips mt">${s.players.filter(p => p.teamId === t.id).map(p => html`<span class="chip" key=${p.id}><${Avatar} p=${p} size=${22} />${p.name}</span>`)}</div></div>`)}</div>`}</div>
    <div class="card"><h3>Language</h3><p class="small muted">Interface and all questions use this language. It can only be changed between programmes.</p>
      <div class="grid3 mt">${[['en', '🇬🇧 English'], ['de', '🇩🇪 Deutsch'], ['sv', '🇸🇪 Svenska']].map(([k, n]) => html`<button key=${k} class=${s.settings.lang === k ? '' : 'sec'} onClick=${() => act('settings.set', { lang: k })}>${n}</button>`)}</div></div>
    <div class="card"><h3>Rehearsal mode</h3><p class="small muted">Practice alone: test players join and answer by themselves (and never show a photo). Remove them before the real evening.</p>
      <div class="grid2"><button class="sec" onClick=${() => act('bots.add', { count: 4 }, '4 test players added')}>🤖 Add 4 test players</button><button class="sec" disabled=${!s.players.some(p => p.bot)} onClick=${() => act('bots.remove', {}, 'Test players removed')}>Remove test players</button></div></div>
    <div class="card"><h3>Players (${s.players.length})</h3>${s.players.length === 0 && html`<p class="muted">Nobody yet — show the QR code.</p>`}
      <div class="list">${s.settings.teamsEnabled ? [...unassigned, ...s.players.filter(p => p.teamId)].map(PRow) : s.players.map(PRow)}</div></div></div>`;
}

// Does the game master play too? Asked before the evening starts.
function HostPlays({ s, act }) {
  const on = s.settings.hostBlind !== false;
  if (s.settings.stage) return html`<div class="hostplays"><b>🙈 <span>The answers stay hidden here</span></b><p class="small muted">Everybody looks at this laptop. If you only host and want to see the answers, open the host page on your phone (QR codes → For the game master).</p></div>`;
  return html`<div class="hostplays"><b>🎮 <span>Does the game master play too?</span></b>
    <div class="grid2 mt"><button class=${on ? '' : 'sec'} aria-pressed=${on} onClick=${() => act('settings.set', { hostBlind: true })}>${on ? '✓ ' : ''}<span>Yes, I play too</span></button><button class=${on ? 'sec' : ''} aria-pressed=${!on} onClick=${() => act('settings.set', { hostBlind: false })}>${on ? '' : '✓ '}<span>No, I only host</span></button></div>
    <p class="small muted">${on ? 'Every round starts 2 seconds after you tap, so you can grab your own phone. The answers stay hidden on this screen.' : 'Every round starts at once. You see the answers on this screen.'}</p></div>`;
}
function AutoNext({ at, act, table }) {
  useTick(500);
  const left = Math.max(0, Math.ceil((at - Date.now() - conn.offset) / 1000));
  return html`<div class="card" style="border-color:var(--warn,#f5b942)"><div class="row"><div class="grow"><span>${table ? 'The game table comes in' : 'Next question starts in'}</span> <b>${left}</b> s</div></div></div>`;
}

function ReviewAnswers({ s, act }) {
  const [onlyOpen, setOnlyOpen] = useState(false), [vals, setVals] = useState({});
  const byId = Object.fromEntries(s.players.map(p => [p.id, p]));
  const rounds = (s.reviewRounds || []).map(r => ({ ...r, shown: r.answers.filter(a => !onlyOpen || !a.points) })).filter(r => r.shown.length);
  return html`<div class="card"><div class="row"><h3 class="grow mb0">Review all answers</h3><label class="inl small"><input type="checkbox" checked=${onlyOpen} onChange=${e => setOnlyOpen(e.target.checked)} /> only answers without points</label></div>
    <p class="small muted">Every answer of this game, newest round first. Misspelled or misunderstood? Accept it, or award any number of points yourself. Earlier points are corrected in the ledger and the placement points update by themselves.</p>
    ${rounds.length === 0 && html`<p class="muted mt">No answers yet.</p>`}
    ${rounds.map(r => html`<details key=${r.no} class="mt"><summary><b>Round ${r.no}</b> ${r.game ? '· ' + r.game : ''} <span class="muted small">· ${r.shown.length} answers</span></summary>
      <div class="small muted mt">${r.prompt || r.title}</div><div class="small mb0">Correct: <b>${r.kind === 'list' ? (r.answerList || []).join(', ') : (r.answer ?? '–')}</b></div>
      <div class="list mt">${r.shown.map(a => { const k = r.no + ':' + a.id, v = vals[k] ?? ''; return html`<div key=${a.id}>
        <div><b>${byId[a.playerId]?.name || '?'}</b> <span class=${'badge b-' + a.status}>${tt(a.status)}</span> <span class="muted small">${a.points ? '+' + fmtPts(a.points) : '0'} pts</span>
 ${a.items ? html`<div class="chips mt">${a.items.map((it, k) => html`<button key=${k} class=${'chip ' + (it.status === 'correct' ? 'ok' : it.status === 'review' ? 'warn' : 'no')} onClick=${() => act('answer.reviewItem', { roundNo: r.no, answerId: a.id, index: k, correct: it.status !== 'correct' })}>${it.status === 'correct' ? '✓' : it.status === 'review' ? '?' : '✗'} ${it.text}</button>`)}</div><div class="small muted">Tap an item to switch it between right and wrong.</div>` : html`<div>${a.text ?? ''}${a.matched && a.matched !== a.text ? html` <span class="muted small">→ ${a.matched}</span>` : ''}</div>`}</div>
        <div class="row gap mt" style="justify-content:flex-end">${r.kind !== 'list' && html`<button class="sm good" onClick=${() => act('answer.review', { roundNo: r.no, answerId: a.id, correct: true }, 'Accepted')}>✓ Accept</button>`}
        <input type="number" step="any" style="width:70px" placeholder=${r.max ?? 'pts'} value=${v} onInput=${e => setVals({ ...vals, [k]: e.target.value })} />
        <button class="sm" disabled=${v === ''} onClick=${async () => { await act('answer.award', { roundNo: r.no, answerId: a.id, points: v }, 'Points set'); setVals({ ...vals, [k]: '' }); }}>Award</button>
        <button class="sm bad" onClick=${() => act('answer.review', { roundNo: r.no, answerId: a.id, correct: false }, 'Set to 0')}>✗ 0</button></div></div>`; })}</div></details>`)}</div>`;
}

function RoundsTonight({ s, act }) {
  if (!s.rounds.length) return null; const now = ['playing', 'paused', 'closed'].includes(s.phase) ? s.round?.no : null;
  return html`<details class="card"><summary><b>Rounds of tonight</b> <span class="muted small">(${s.rounds.length})</span></summary><p class="small muted">🚩 = this question never comes back. 🗑 = the round and all its points are gone.</p>
    <div class="list">${[...s.rounds].reverse().map(r => { const bad = !!s.library.flagged?.[String(r.itemId || '').replace(/^w:/, '')]; return html`<div key=${r.no}><div class="row gap"><div class="grow"><b>${r.no}.</b> ${r.title}<div class="small muted">${r.game || ''}</div></div>
      ${r.kind !== 'manual' && html`<button class=${'xs ' + (bad ? 'warn' : 'ghost')} aria-label="Bad question" onClick=${() => act('item.flag', { itemId: r.itemId, off: bad }, bad ? 'It can come again' : 'This question never comes back')}>🚩</button>`}
      <button class="xs ghost" aria-label="Remove" disabled=${r.no === now} onClick=${() => confirm(tt('Remove this round and all its points?') + '\n' + r.no + '. ' + r.title) && act('round.remove', { no: r.no }, 'Round removed')}>🗑</button></div></div>`; })}</div></details>`;
}

function Scores({ s, act, toast }) {
  const [target, setTarget] = useState(''), [pts, setPts] = useState(''), [why, setWhy] = useState(''), [rn, setRn] = useState('');
  const byTeam = s.settings.teamsEnabled && s.teams.length > 0;
  const teams = rankTeams(s), players = rankPlayers(s);
  const groups = useMemo(() => { const g = {}; for (const e of s.ledger) (g[e.roundNo] ||= []).push(e); return Object.entries(g).sort((a, b) => b[0] - a[0]); }, [s.ledger]);
  const submit = async e => {
    e.preventDefault(); const [kind, id] = target.split(':'); if (!id) return toast('Pick who gets the points');
    await act('score.adjust', { [kind === 'team' ? 'teamId' : 'playerId']: id, points: pts, reason: why, roundNo: rn === '' ? undefined : Number(rn) }, 'Recorded'); setPts(''); setWhy('');
  };
  const nameOf = e => e.playerId ? (s.players.find(p => p.id === e.playerId)?.name || e.playerName + ' (removed)') : (s.teams.find(t => t.id === e.teamId)?.name || 'Team');
  const Row = (r, i) => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${34} ring=${r.color} /><span class="grow">${r.name}${r.teamId && !byTeam ? '' : ''}</span><span class="sc">${fmtPts(r.score)}</span></div>`;
  return html`<div>
    <div class="card"><h3>Scoreboard <span class="muted small">(host view)</span></h3>
      ${byTeam && html`<div class="list">${teams.map(Row)}</div><details class="mt"><summary class="muted small">Individual scores</summary><div class="list mt">${players.map((p, i) => html`<div class="rank" key=${p.id}><span class="n">${p.rank}</span><${Avatar} p=${p} size=${30} /><span class="grow">${p.name} <span class="muted small">${s.teams.find(t => t.id === p.teamId)?.name || ''}</span></span><span class="sc">${fmtPts(p.score)}${s.settings.placementMode && p.raw !== p.score ? html` <span class="muted small">(raw ${fmtPts(p.raw)})</span>` : ''}</span></div>`)}</div></details>`}
      ${!byTeam && html`<div class="list">${players.map(Row)}</div>`}${!players.length && html`<p class="muted">No players yet.</p>`}</div>
    <${ReviewAnswers} s=${s} act=${act} />
    <${RoundsTonight} s=${s} act=${act} />
    <${AllTime} s=${s} act=${act} />
    <form class="card" onSubmit=${submit}><h3>Adjust points</h3>
      <select value=${target} onChange=${e => setTarget(e.target.value)}><option value="">Who?</option>${byTeam && html`<optgroup label="Teams">${s.teams.map(t => html`<option value=${'team:' + t.id}>${t.name} (whole team)</option>`)}</optgroup>`}<optgroup label="Players">${s.players.map(p => html`<option value=${'player:' + p.id}>${p.name}</option>`)}</optgroup></select>
      <div class="row gap mt">${[-5, -1, 1, 5].map(n => html`<button type="button" class="sm sec grow" onClick=${() => setPts(String((Number(pts) || 0) + n))}>${n > 0 ? '+' : ''}${n}</button>`)}</div>
      <div class="grid2"><div><label>Points (+ or −)</label><input type="number" step="any" inputmode="decimal" value=${pts} onInput=${e => setPts(e.target.value)} /></div>
        <div><label>Round</label><select value=${rn} onChange=${e => setRn(e.target.value)}><option value="">Current (${s.roundNo})</option>${s.rounds.map(r => html`<option value=${r.no}>${r.no}. ${r.title}</option>`)}</select></div></div>
      <label>Reason</label><input value=${why} onInput=${e => setWhy(e.target.value)} placeholder="Bonus, penalty, correction…" />
      <button class="block mt" disabled=${!target || !Number(pts)}>Record</button></form>
    <div class="card"><h3>Ledger</h3><p class="small muted">Nothing is ever overwritten. Undo adds a correcting entry.</p>
      ${groups.length === 0 && html`<p class="muted">No points yet.</p>`}
      ${groups.map(([no, es]) => html`<details open=${Number(no) === s.roundNo} key=${no} class="card" style="background:var(--bg)"><summary>Round ${no} ${es[0].roundTitle && '· ' + es[0].roundTitle} <span class="muted small">(${fmtPts(es.reduce((a, e) => a + e.points, 0))})</span></summary>
        ${[...es].reverse().map(e => html`<div key=${e.id} class=${'led ' + (e.reversed ? 'rev' : '')}><div><b>${nameOf(e)}</b> <span class="badge b-voided">${e.kind}</span><div class="small muted">${e.reason}</div></div>
          <div class=${'pts ' + (e.points >= 0 ? 'pos' : 'neg')}>${sgn(e.points)}</div>
          ${!e.reversed && !e.reverses && html`<div></div><div class="right"><button class="xs ghost" onClick=${() => confirm('Undo this entry?') && act('score.reverse', { entryId: e.id })}>Undo</button></div>`}</div>`)}</details>`)}</div></div>`;
}

function SoundCard({ s, act }) {
  const [v, setV] = useState(s.settings.sfxVolume); useEffect(() => setV(s.settings.sfxVolume), [s.settings.sfxVolume]);
  return html`<div class="card"><h3>🔊 Sound effects</h3><p class="small muted">They play on the TV. Your songs and clips keep their own volume.</p>
    <div class="row gap mt"><button class=${'sm ' + (s.settings.sfxMuted ? 'warn' : 'sec')} onClick=${() => act('settings.set', { sfxMuted: !s.settings.sfxMuted })}>${s.settings.sfxMuted ? '🔇 Muted' : '🔊 On'}</button>
      <input type="range" min="0" max="100" step="5" value=${v} aria-label="Volume" style="padding:0" onInput=${e => setV(Number(e.target.value))} onChange=${e => act('settings.set', { sfxVolume: Number(e.target.value), sfxMuted: false })} /><b style="min-width:3em;text-align:right">${v}%</b></div>
    <label class="inl"><input type="checkbox" checked=${s.settings.gameMusic} onChange=${e => act('settings.set', { gameMusic: e.target.checked })} /> Relaxed music while people think (different in every game)</label>
    <label class="inl"><input type="checkbox" checked=${s.settings.buzzers} onChange=${e => act('settings.set', { buzzers: e.target.checked })} /> Play everybody's buzzer when they answer (soft pling during songs)</label>
    <label class="inl"><input type="checkbox" checked=${s.settings.reactions} onChange=${e => act('settings.set', { reactions: e.target.checked })} /> Emoji reactions from the phones fly across the TV</label></div>`;
}

const TIME = [['normal', '⏱ Normal'], ['relaxed', '🐢 Relaxed'], ['off', '∞ No timer']];
function TimeCard({ s, act }) {
  const m = s.settings.timeMode;
  return html`<div class="card"><h3>⏱ <span>Time for all games</span></h3><div class="grid3">${TIME.map(([k, n]) => html`<button key=${k} class=${m === k ? '' : 'sec'} onClick=${() => act('settings.set', { timeMode: k })}>${n}</button>`)}</div>
    <p class="small muted mt">${tt(m === 'normal' ? 'Every game has its own time.' : m === 'relaxed' ? 'Half as much time again in every game. Points also drop more slowly.' : 'No clock: a round ends when everybody has answered or when you close it. Being slow costs no points. Games where a picture appears bit by bit are played relaxed instead.')}</p><p class="small muted">It counts from the next round on.</p></div>`;
}
// The look of the evening: TV and phones change at once, this page stays as it is.
function LookCard({ s, act, onClose }) {
  return html`<div class="card"><div class="row"><h3 class="grow mb0">🎨 <span>Look of the evening</span></h3><button class="xs" aria-label="Close" onClick=${onClose}>✕</button></div><p class="small muted">The TV and all phones change at once. This screen stays as it is.</p>
    <div class="themes">${THEMES.map(t => html`<button type="button" key=${t.id} class=${s.settings.theme === t.id ? 'on' : ''} aria-pressed=${s.settings.theme === t.id} onClick=${() => act('settings.set', { theme: t.id })}><img src=${`/themes/${t.id}.jpg`} alt="" /><b>${s.settings.theme === t.id ? '✓ ' : ''}<span>${t.name}</span></b><small>${t.about}</small></button>`)}</div></div>`;
}
// George reads the English questions: on or off at any time, also in the middle of a round
function ReadSwitch({ s, act }) {
  if (s.settings.narrator === 'off' || s.settings.lang !== 'en') return null; const on = s.settings.readQuestions;
  return html`<label class="inl small mt readsw"><input type="checkbox" checked=${on} onChange=${e => act('settings.set', { readQuestions: e.target.checked }, e.target.checked ? 'George reads the questions, from the next one on' : 'George does not read the questions')} /> <span>🎙 George reads the questions</span></label>`;
}
function NarratorCard(p) { return html`<${VoiceCard} ...${p} /><${JourneySwitch} ...${p} />`; }
function VoiceCard({ s, act }) {
  const on = s.settings.narrator !== 'off';
  return html`<div class="card"><h3>🎙 <span>Narrator</span></h3><p class="small muted">Before every game the TV reads the rules aloud, always in English.</p>
    <div class="grid2"><button class=${on ? '' : 'sec'} onClick=${() => { act('settings.set', { narrator: on ? 'off' : 'on' }); if (on) narrate(null); }}>${on ? html`🔊 <span>Narrator is on</span>` : html`🔇 <span>Narrator is off</span>`}</button><button class="sec" onClick=${() => narrate('game-gk', { force: true })}>▶ <span>Listen</span></button></div><${ReadSwitch} s=${s} act=${act} />${s.settings.lang === 'en' && html`<p class="small muted">With a tick he also reads the questions in General knowledge, Pin it on the map, Funniest answer, Draw it! and Fill in the blank. The answers and the clock wait until he is done. Your own questions are not read.</p>`}</div>`;
}
function AllTime({ s, act }) {
  const t = s.allTime; if (!t) return null;
  return html`<div class="card alltime"><h3>🏅 <span>All-time table</span></h3>${!t.rows.length ? html`<p class="muted">The table fills up after your first finished evening. Test evenings do not count.</p>` : html`
    <p class="small muted">${t.evenings} <span>${t.evenings === 1 ? 'evening' : 'evenings'}</span> · <span>sorted by evenings won</span></p>
    <div class="list">${t.rows.map(r => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${32} /><span class="grow"><b>${r.name}</b><div class="small muted">${r.evenings} <span>${r.evenings === 1 ? 'evening' : 'evenings'}</span> · ${fmtPts(r.points)} <span>points</span></div></span><span class="sc">🏆 ${r.wins}</span></div>`)}</div>
    <button class=${'block mt ' + (s.tvTable ? 'warn' : 'sec')} disabled=${['playing', 'paused'].includes(s.phase)} onClick=${() => act('table.show', { on: !s.tvTable })}>${s.tvTable ? html`📺 <span>Take it off the TV</span>` : html`📺 <span>Show it on the TV</span>`}</button>`}</div>`;
}
function History({ s, act }) {
  const [open, setOpen] = useState(null);
  return html`<div class="card"><h3>History</h3>${s.history.length === 0 && html`<p class="muted">Finished games are saved here.</p>`}
    <div class="list">${s.history.map(h => html`<div key=${h.id}><div class="row" onClick=${() => setOpen(open === h.id ? null : h.id)}><div class="grow"><b>${nightName(h.name)}</b><div class="small muted">${new Date(h.endedAt).toLocaleString()} · ${h.rounds} <span>${h.rounds === 1 ? 'round' : 'rounds'}</span> · <span>winner:</span> ${(h.teams.length ? h.teams : h.players)[0]?.name || '–'}</div>${!h.counts && html`<div class="small" style="color:var(--warn)">Not in the all-time table</div>`}</div><span class="muted">${open === h.id ? '▴' : '▾'}</span></div>
      ${open === h.id && html`<div class="mt">${(h.teams.length ? h.teams : []).map((t, i) => html`<div class="row" key=${t.id}><b>${i + 1}.</b><span class="grow">${t.name}</span><b>${fmtPts(t.score)}</b></div>`)}${h.players.map((p, i) => html`<div class="row small muted" key=${p.id}><span>${i + 1}.</span><span class="grow">${p.name} ${p.team ? '· ' + p.team : ''}</span><span>${fmtPts(p.score)}</span></div>`)}
        ${h.games.length > 0 && html`<p class="small mt"><b>Games of this evening</b></p>${h.games.map(g => html`<div class="row small" key=${g.key}><span class="grow">${g.name} <span class="muted">(${g.rounds})</span></span><button class="xs ghost" aria-label="Remove" onClick=${() => confirm(tt('Remove this game and its points from the evening?') + '\n' + g.name) && act('history.removeGame', { id: h.id, key: g.key }, 'Removed')}>🗑</button></div>`)}`}
        <label class="inl small mt"><input type="checkbox" checked=${h.counts} onChange=${e => act('history.count', { id: h.id, on: e.target.checked })} /> <span>Counts for the all-time table</span></label>
        <button class="block sm bad mt" onClick=${() => confirm(tt('Delete this evening for good?') + '\n' + h.name) && act('history.delete', { id: h.id }, 'Removed')}>🗑 <span>Delete this evening</span></button></div>`}</div>`)}</div></div>`;
}
// "Never play this again": always there, before, during and after a round. The question goes into the box for bad questions (Library).
function BadQuestion({ s, act }) {
  const r = s.round, ev = s.evening && !s.evening.done; if (!r || ['manual', 'party'].includes(r.kind) || (r.practice && !ev)) return null;
  const song = r.song, bad = !!r.bad, open = s.phase !== 'revealed', there = s.rounds.some(x => x.no === r.no);
  if (!bad) return html`<button class="block ghost badq" onClick=${() => act('item.flag', s.phase === 'ready' ? { swap: true } : {}, song ? 'It is in the box for songs nobody knew' : 'It is in the box for bad questions now')}>${song ? html`🤷 <span>Nobody knew this song? Never play it again</span>` : html`🚩 <span>Bad one? Never play it again</span>`}</button>`;
  return html`<div class="card" style="border:1px solid var(--warn)"><p class="mb0">${song ? '🤷' : '🚩'} <b>This one never comes back.</b></p><p class="small muted">${song ? 'It is in the box for songs nobody knew (Library).' : 'It is in the box for bad questions (Library).'}</p>
    ${open && html`<button class="block mt" onClick=${() => act('round.swap', {}, 'Round cancelled, no points')}>⏭ <span>Stop this round and play a different one</span></button>`}
    ${!open && there && html`<button class="block sm sec mt" onClick=${() => confirm(tt('Remove this round and all its points?')) && act('round.remove', { no: r.no }, 'Round removed')}>🗑 <span>Take this round's points away too</span></button>`}
    <button class="block sm ghost mt" onClick=${() => act('item.flag', { off: true }, 'It can come again')}>↩ <span>Undo</span></button></div>`;
}
// "One more!": the running game gets longer.
function MoreRounds({ s, act }) {
  const c = s.evening && !s.evening.done ? s.evening.current : null; if (!c || c.spare === undefined || s.phase === 'ended') return null;
  return html`<div class="card more"><b>➕ <span>More rounds of this game?</span></b><p class="small muted">${c.icon} ${c.name}: ${c.rounds} <span>${c.rounds === 1 ? 'round' : 'rounds'}</span> · ${c.spare} <span>unplayed left</span></p>
    ${c.spare > 0 ? html`<div class="grid3">${[1, 3, 5].filter(n => n === 1 || c.spare >= n).map(n => html`<button key=${n} class="sec" onClick=${() => act('evening.addRounds', { n }, 'Rounds added')}>+${n}</button>`)}</div>` : html`<p class="small">No unplayed questions left in this game.</p>`}</div>`;
}

function Game({ s, act, toast, go }) {
  const [nm, setNm] = useState(s.gameName);
  useEffect(() => setNm(s.gameName), [s.gameName]);
  const logFile = async () => { const b = await (await fetch('/api/host/log', { headers: { 'x-host': '1' } })).blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `game-night-log-${new Date().toISOString().slice(0, 10)}.txt`; a.click(); };
  const exportAll = async () => { const r = await fetch('/api/host/export', { headers: { 'x-host': '1' } }); const b = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'game-night-export.json'; a.click(); };
  return html`<div>
    <div class="card"><h3>This game</h3><label>Name</label><div class="row gap"><input value=${nm} onInput=${e => setNm(e.target.value)} /><button class="sm" onClick=${() => act('settings.set', { name: nm })}>Save</button></div></div>
    <div class="card"><h3>Points per game</h3>
      <label class="inl"><input type="checkbox" checked=${s.settings.placementMode} onChange=${e => act('settings.set', { placementMode: e.target.checked })} /> <span>${tt('Only the place in every game counts: 100 points for the winner, fewer for the others')}</span></label>
      <p class="small muted">${tt(s.settings.placementMode ? 'On: the points of the rounds only decide who wins the game.' : 'Off: the points of every round are added up. In games played for real the place counts: 100 points for the winner.')}</p>
      ${s.placementTable?.length > 0 && html`<p class="small">With ${s.placementTable.length} ${s.placementWho}: <b>${s.placementTable.join(' · ')}</b></p>`}</div>
    <div class="card"><h3>Finish the evening</h3>
      ${s.phase !== 'ended' ? html`<button class="block bad" onClick=${() => confirm('End the game and archive the results?') && act('game.end')}>End game</button>`
        : html`<p class="muted">The ceremony is on the Live tab.</p>`}
      <button class="block sec mt" onClick=${() => confirm('Start a new game? Players and teams are kept, scores reset.') && act('game.new', { keepPlayers: true })}>New game (keep players & teams)</button>
      <button class="block ghost mt" onClick=${() => confirm('Start a new game and remove everyone?') && act('game.new', { keepPlayers: false })}>New game (empty lobby)</button></div>
    <${History} s=${s} act=${act} />
    <${TimeCard} s=${s} act=${act} />
    <${NarratorCard} s=${s} act=${act} />
    <${SoundCard} s=${s} act=${act} />
    <div class="card"><h3>Automatic flow</h3><p class="small muted">Answers are always scored automatically. Show the correct answer this many seconds after the last answer, and carry on to the next question after this many seconds unless you press “Hold” or an answer needs your judgement. 0 = off.</p>
      <${HostPlays} s=${s} act=${act} />
      <div class="grid2 mt"><label class="small">Show the answer after (s)<input type="number" min="0" max="60" value=${s.settings.autoRevealSec} onChange=${e => act('settings.set', { autoRevealSec: e.target.value })} /></label>
      <label class="small">Wait after the last answer (s)<input type="number" min="0" max="30" value=${s.settings.changeGraceSec} onChange=${e => act('settings.set', { changeGraceSec: e.target.value })} /></label>
      <label class="small">Next question after (s)<input type="number" min="0" max="120" value=${s.settings.autoContinueSec} onChange=${e => act('settings.set', { autoContinueSec: e.target.value })} /></label></div></div>
    <div class="card"><h3>🃏 Fill in the blank</h3><label class="inl"><input type="checkbox" checked=${s.settings.adultCards} onChange=${e => act('settings.set', { adultCards: e.target.checked })} /> 🔞 Also use the adult sentences (sex, alcohol, rude words)</label></div>
    <div class="card"><h3>Safety</h3><p class="small muted">Everything saves automatically. ${s.backups} automatic backups are kept on the laptop.</p>
      <div class="grid2"><button class="sec" onClick=${() => act('backup.now', {}, 'Backup saved')}>Back up now</button><button class="sec" onClick=${exportAll}>Download export</button></div></div>
    <div class="card"><h3>🔎 <span>Something went wrong?</span></h3><p class="small muted">The laptop writes down what happens in every round: answers, times, lost connections and errors. Download the file and send it along with a short description. It contains the names and answers of the players and your notes.</p>
      <button class="block sec" onClick=${logFile}>⬇ <span>Download the log</span></button><${VersionLine} s=${s} act=${act} go=${go} /></div></div>`;
}

// Notepad for the game master: saved on the laptop (survives closing the program).
function Notes({ s, onClose }) {
  const [text, setText] = useState(s.library?.notes || ''), [saved, setSaved] = useState(true), timer = useRef(null), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setSaved(false); clearTimeout(timer.current); timer.current = setTimeout(async () => { try { await rpc('notes.save', { text }); setSaved(true); } catch { /* retried at the next keystroke */ } }, 600); return () => clearTimeout(timer.current); }, [text]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); } catch { const t = document.querySelector('.notes-box'); t?.select(); document.execCommand?.('copy'); } };
  const stamp = () => setText(t => (t && !t.endsWith('\n') ? t + '\n' : t) + '• ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (s.round ? ` (round ${s.roundNo})` : '') + ' — ');
  return html`<div class="notes-wrap"><div class="notes-card"><div class="row"><h3 class="grow">📝 Notes</h3><span class="small muted">${saved ? 'saved ✓' : 'saving…'}</span><button class="xs" onClick=${onClose}>✕</button></div>
    <textarea class="notes-box" placeholder="Things to fix, ideas, who won what… (saved on this laptop)" value=${text} onInput=${e => setText(e.target.value)}></textarea>
    <div class="grid2 mt"><button class="sec" onClick=${stamp}>🕒 New note with time</button><button class="sec" onClick=${copy}>📋 Copy all</button></div></div></div>`;
}

function HostApp() {
  const s = useGame(); const [tab, setTab] = useState(() => { try { return sessionStorage.getItem('gn-tab') || 'live'; } catch { return 'live'; } });
  const [msg, toast] = useToast(); const [sheet, setSheet] = useState(''), dir = useRef(null);
  // no TV connected: the sound effects come from this device
  useEffect(() => { if (!s || s.role !== 'host' || s.displays > 0 || s.sound === false) { dir.current?.d.stop(); dir.current = null; return; } const was = dir.current?.phase; if (!dir.current) dir.current = { d: makeDirector() }; dir.current.d.state(s); if (s.phase === 'revealed' && was && was !== 'revealed') sounds.reveal(); dir.current.phase = s.phase; }, [s]);
  useEffect(() => { const f = m => { if (m.fx === 'narrate') dir.current?.d.tell(0, true); }; conn.fx.add(f); return () => conn.fx.delete(f); }, []);
  const go = t => { setTab(t); try { sessionStorage.setItem('gn-tab', t); } catch {} window.scrollTo(0, 0); };
  const act = async (op, args = {}, ok) => { try { const r = await rpc(op, args); if (ok) toast(ok); return r; } catch (e) { toast(e.message); } };
  useEffect(() => { if (s?.gameResult?.key) toast('🏁 ' + tt('Game finished') + ': ' + s.gameResult.name); }, [s?.gameResult?.key]);
  const [step, setS] = useState(() => { try { return sessionStorage.getItem('gn-step') || 'start'; } catch { return 'start'; } }), setStep = x => { setS(x); try { sessionStorage.setItem('gn-step', x); } catch { /* only for now */ } };
  useEffect(() => { if (s && s.phase !== 'lobby' && step !== 'start') setStep('start'); }, [s?.phase]);
  const st = useStage(s), [help, setHelp] = useState(null);   // null = not decided yet
  useEffect(() => { if (s && help === null) setHelp(welcomeFirst(s)); }, [!!s]);
  useEffect(() => { if (st.big && tab !== 'live') go('live'); }, [st.big]);
  if (!s || s.role !== 'host') return html`<p class="boot">${conn.status === 'denied' ? 'Session expired' : 'Connecting…'}</p>`;
  const tabs = [['live', '🎮', 'Live'], ['people', '👥', 'People'], ['library', '📚', 'Library'], ['scores', '🏆', 'Scores'], ['game', '⚙️', 'Game']];
  const props = { s, act, toast, st, go, step, setStep }, snd = !s.settings.sfxMuted, voice = s.settings.narrator !== 'off';
  return html`<div class=${'host-wide' + (st.show ? ' staged' : '') + (st.big ? ' big' : '')}>${st.show && html`<${Stage} st=${st} />`}<div class=${"wrap" + (tab === "live" ? " has-action" : "")}>
    <div class="sticky headbar"><div class="top"><${ConnBadge} /><div class="grow"><b>${s.phase === 'finale' ? `👑 ${s.finale?.duel ? DUEL() : NAME()}` : s.evening?.current && !s.evening.done && s.phase !== 'ended' ? `${s.evening.current.icon} ${s.evening.current.name}` : nightName(s.gameName)}</b><span class="muted small">${s.phase !== 'finale' && s.roundNo > 0 ? html`<span>Round</span> ${s.roundNo} · ` : ''}${s.phase === 'finale' ? '' : tt(PHASE[s.phase])}</span></div><button type="button" class="askb" aria-label=${tt('How it works')} title=${tt('How it works')} onClick=${() => setHelp(true)}>?</button></div>
    <div class="tools">
      ${s.settings.looks && html`<button class=${sheet === 'look' ? 'on' : ''} onClick=${() => setSheet(sheet === 'look' ? '' : 'look')}>🎨<small>Look</small></button>`}
      <button class=${snd ? '' : 'off'} aria-pressed=${snd} title="Buzzers and sound effects on or off" onClick=${() => act('settings.set', { sfxMuted: snd }, snd ? 'Sounds off' : 'Sounds on')}>${snd ? '🔊' : '🔇'}<small>${snd ? 'Sounds on' : 'Sounds off'}</small></button>
      <button class=${voice ? '' : 'off'} aria-pressed=${voice} title="The narrator on or off" onClick=${() => { act('settings.set', { narrator: voice ? 'off' : 'on' }, voice ? 'Narrator off' : 'Narrator on'); if (voice) narrate(null); }}>${voice ? '🎙' : '🤐'}<small>${voice ? 'Voice on' : 'Voice off'}</small></button>
      <button class=${s.settings.showTotals ? 'on' : ''} title="Totals are hidden from players and the TV until you show them" onClick=${() => act('settings.set', { showTotals: !s.settings.showTotals }, s.settings.showTotals ? 'Totals hidden' : 'Totals visible to everyone')}>${s.settings.showTotals ? '👁' : '🙈'}<small>${s.settings.showTotals ? 'Totals on' : 'Totals off'}</small></button>
      <button class=${sheet === 'notes' ? 'on' : ''} onClick=${() => setSheet(sheet === 'notes' ? '' : 'notes')}>📝<small>Notes</small></button></div></div>
    ${help && html`<${Welcome} s=${s} act=${act} first=${s.phase === 'lobby' && welcomeFirst(s)} onClose=${() => setHelp(false)} />`}
    ${help === false && !sheet && step === 'games' && askDe(s) && html`<${DeAsk} s=${s} act=${act} />`}
    ${sheet === 'notes' && html`<${Notes} s=${s} onClose=${() => setSheet('')} />`}
    ${sheet === 'look' && html`<div class="sheet" onClick=${e => e.target === e.currentTarget && setSheet('')}><div><${LookCard} s=${s} act=${act} onClose=${() => setSheet('')} /></div></div>`}
    ${conn.status === 'offline' && html`<div class="banner">Reconnecting to the laptop…</div>`}
    ${s.saveProblem && html`<div class="banner danger"><b>⚠️ The game cannot be saved right now!</b><br /><span>Is the disk of the laptop full? You can go on playing, but do not close the program until this message is gone.</span></div>`}
    ${s.test && html`<div class="banner">🧪 <span>Test evening: nothing is saved. No history, no played questions.</span></div>`}
    ${tab === 'live' && html`<${Live} ...${props} />`}${tab === 'people' && html`<${People} ...${props} />`}${tab === 'library' && html`<${Library} ...${props} />`}
    ${tab === 'scores' && html`<${Scores} ...${props} />`}${tab === 'game' && html`<${Game} ...${props} />`}
  </div>
  ${s.closeCall && html`<div class="card" style="border:2px solid var(--warn,#f5b942);margin:8px"><b>⚠ Close call in "${s.closeCall.game}"</b><p class="small"><span>${s.closeCall.names.join(' / ')}</span> <span>finished within</span> <span>${s.closeCall.gap}</span> <span>s of each other.</span><br/><span>Consider a decider round (e.g. banana in the box). Then add a bonus point in Scores → Adjust points if you like.</span></p><button class="sm" onClick=${() => act('closecall.dismiss')}>OK, no decider</button></div>`}
  ${s.displays === 0 && s.sound !== false && html`<${PartySound} s=${s} />`}
  <nav class="tabs">${tabs.map(([k, i, l]) => html`<button key=${k} class=${tab === k ? 'on' : ''} onClick=${() => go(k)}><b>${i}</b>${tt(l)}${k === 'live' && s.pendingReviews > 0 ? ' •' : ''}</button>`)}</nav><${Toast} msg=${msg} /></div>`;
}

export function start() { connect({ role: 'host' }); render(html`<${HostApp} />`, document.getElementById('app')); }
