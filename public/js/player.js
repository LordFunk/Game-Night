import { JourneyPad, SkipVote } from './journey.js';
import { Worth } from './intro.js';
import { FinalePad, Crown } from './finale.js';
import { FinalCard } from './finaltable.js';
import { DrawingPad } from './draw.js';
import { BluffPad, BluffVote, BluffResult } from './bluff.js';
import { HiloPad } from './hilo.js';
import { TypePad } from './typing.js';
import { Explain, AnyLang } from './about.js';
import { CAMP, CampPad, CampResult } from './camp-games.js';
import { PartyPad, PartyResult } from './party.js';
import { Outline } from './map.js';
import { PinPad, PinResult, Fill, HiloResult, kmText } from './newgames.js';
import { EmojiRow, Scramble, unitOf, Extras, EXTRA, html, render, offBy, useState, useEffect, useRef, connect, rpc, conn, useGame, Avatar, ConnBadge, Toast, useToast, TimerBar, Hold, Media, Doodle, yearText, answerAfterMs, OPT_COLORS as OC, clock, useTick, fmtPts, medals, Confetti, rankPlayers, rankTeams, OPT_COLORS, optStyle, OPT_SHAPES, Shape, optClass, resizeImage, StopClock, PhotoCropper, sounds, taskText, vibrate, now, hasSuspense, REVEAL_ANSWER_MS, AWARDS, tt, useDraft, useKeyboard, roundRows, screenText, earlyBird } from './lib.js';
import { SouvenirCard } from './souvenir.js';

const BUZZERS = await fetch('/js/buzzer-list.json').then(r => r.json()).catch(() => []);
const COLORS = ['#e5484d', '#f76b15', '#f5b324', '#7cb518', '#30a46c', '#12a594', '#0ea5e9', '#3e63dd', '#7c6cff', '#8e4ec6', '#d6409f', '#a16b4a'];
const FACES = ['🦊', '🐼', '🐸', '🐙', '🦄', '🐷', '🐔', '🦖', '🦈', '🐝', '🐵', '🦉', '👻', '🤖', '👽', '💀', '🤡', '😎', '🥳', '🤠', '🧙', '🦸', '🧟', '🍕', '🍌', '🥑', '🌶️', '🍺', '🚀', '🐢'];
const REACT = ['😂', '🔥', '👏', '😱', '❤️', '💩', '🤔', '🎉'];

const KEY = 'gn-player';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

function Join({ onJoined }) {
  const params = new URLSearchParams(location.search);
  const [name, setName] = useState(() => { try { return localStorage.getItem('gn-name') || ''; } catch { return ''; } });   // the name of last time is already there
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
      localStorage.setItem(KEY, JSON.stringify(d)); localStorage.setItem('gn-name', name.trim()); history.replaceState(null, '', '/?view=player'); onJoined(d);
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
  return html`<div class="card"><h3>Scoreboard</h3>${rows.map(r => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${34} /><span class="grow">${r.name}</span><span class="sc">${fmtPts(r.score)}</span></div>`)}</div>`;
}

// Own colour, picture and buzzer noise.
function Look({ s }) {
  const me = s.players.find(p => p.id === s.me.id) || {}, [err, setErr] = useState('');
  const set = async patch => { try { setErr(''); await rpc('profile', patch); } catch (e) { setErr(e.message); } };
  const taken = Object.fromEntries(s.players.filter(p => p.id !== me.id && !p.bot).map(p => [p.buzzer, p.name]));
  return html`<div class="card"><h3>🔊 Your buzzer</h3><p class="small muted">Tap to listen. The TV plays it when you answer.</p>
      <div class="buzzers">${BUZZERS.map(b => html`<button type="button" key=${b.id} class=${me.buzzer === b.id ? 'on' : ''} disabled=${!!taken[b.id]} onClick=${() => { sounds.buzz(b.id, { queue: false }); vibrate(30); set({ buzzer: b.id }); }}><span>${b.icon}</span><small>${taken[b.id] || tt(b.name)}</small></button>`)}</div>${err && html`<div class="err">${err}</div>`}
      <p class="small muted mt">No sound? Turn off silent mode on your phone.</p></div>
    <div class="card"><h3>🎨 Your look</h3><div class="swatches">${COLORS.map(c => html`<button type="button" key=${c} aria-label="Colour" class=${me.color === c ? 'on' : ''} style=${'background:' + c} onClick=${() => set({ color: c })}></button>`)}</div>
      <p class="small muted mt">No photo? Pick a character:</p><div class="faces-pick">${FACES.map(e => html`<button type="button" key=${e} class=${me.emoji === e ? 'on' : ''} onClick=${() => set({ emoji: me.emoji === e ? '' : e })}>${e}</button>`)}</div>
      ${s.me.photo && html`<p class="small muted mt">Picking a character replaces your photo.</p>`}</div>`;
}

// Who has answered and who is still thinking.
function Thinking({ s }) {
  const done = new Set(s.round.answeredIds), wait = s.players.filter(p => !done.has(p.id));
  return html`<div class="card center thinking"><div class="small muted">${wait.length ? 'Still thinking…' : 'Everybody has answered!'}</div><div class="who">${s.players.map(p => html`<span key=${p.id} class=${done.has(p.id) ? 'done' : 'wait'}><${Avatar} p=${p} size=${44} /><small>${p.name}</small></span>`)}</div></div>`;
}

// What everybody else answered.
function Others({ s }) {
  const r = s.round, byId = Object.fromEntries(s.players.map(p => [p.id, p])), guess = r.kind === 'guess' || r.kind === 'stopclock';
  if (!['text', 'choice', 'guess', 'stopclock', 'reaction', 'order', 'pin', 'hilo', 'majority', 'list'].includes(r.kind) || !(r.results || []).length) return null;
  const silent = s.players.filter(p => !r.results.some(a => a.playerId === p.id));
  const rows = [...r.results].sort((a, b) => ['order', 'pin', 'hilo', 'list'].includes(r.kind) ? (b.points || 0) - (a.points || 0) || (a.km || 0) - (b.km || 0) : guess ? (a.rank || 99) - (b.rank || 99) : (a.status === 'correct' ? 0 : 1) - (b.status === 'correct' ? 0 : 1) || a.elapsedMs - b.elapsedMs);
  return html`<div class="card"><h3>What everybody answered</h3>${rows.map(a => { const ok = a.status === 'correct' || a.points > 0, n = r.streaks?.[a.playerId] || 0; return html`<div class=${'orow' + (a.playerId === s.me.id ? ' me' : '')} key=${a.playerId}><${Avatar} p=${byId[a.playerId]} size=${30} /><b>${byId[a.playerId]?.name}${n >= 3 && ok && !['order', 'pin', 'hilo'].includes(r.kind) ? ` 🔥${n}` : ''}</b><span>${r.kind === 'reaction' ? (a.status === 'correct' ? (a.elapsedMs / 1000).toFixed(2) + ' s' : '') : r.kind === 'order' ? html`<span class="tl-dots">${a.order.map((o, k) => html`<i key=${k} class=${r.order[k] === o ? 'y' : 'n'} style=${'--c:' + OC[o % 6]}>${yearText(r.years[o])}</i>`)}</span>` : r.kind === 'list' ? html`<span class="said-ph">${(a.items || []).map((i, k) => html`<i key=${k} class=${i.status === 'correct' ? 'y' : 'n'}>${i.text}</i> `)}</span>` : r.kind === 'pin' ? kmText(a.km) : r.kind === 'hilo' ? `${a.text} ✓${a.alive ? ' 👑' : ''}` : r.kind === 'stopclock' ? `${a.text} s · ${offBy(r, a)}` : a.text}</span><i class=${ok ? 'pos' : 'neg'}>${['pin', 'hilo'].includes(r.kind) ? '' : r.kind === 'order' ? `${a.hit}/${r.order.length}` : r.kind === 'list' ? (a.items || []).filter(i => i.status === 'correct').length : guess ? '#' + a.rank : ok ? '✓' : '✗'}</i></div>`; })}
    ${silent.map(p => html`<div class="orow" key=${p.id} style="opacity:.55"><${Avatar} p=${p} size=${30} /><b>${p.name}</b><span>${tt('no answer')}</span><i>–</i></div>`)}</div>`;
}

// Emojis that fly across the TV (never while a question is running).
function ReactBar({ s }) {
  const [hit, setHit] = useState(null);
  if (!s.settings.reactions || ['playing', 'paused'].includes(s.phase) || ['count', 'ask'].includes(s.finale?.stage)) return null;
  const go = e => { vibrate(15); setHit({ e, k: Math.random() }); rpc('react', { e }).catch(() => {}); };
  return html`<div class="react-bar">${REACT.map(e => html`<button type="button" key=${e} onClick=${() => go(e)}>${e}${hit?.e === e && html`<i key=${hit.k}>${e}</i>`}</button>`)}</div>`;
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
    <p class="mt small muted">${s.players.length} <span>${s.players.length === 1 ? 'player' : 'players'}</span> <span>in the lobby</span></p>
    <div class="lobby-grid">${s.players.map(p => html`<div key=${p.id}><${Avatar} p=${p} size=${52} /><span>${p.name}</span></div>`)}</div>
  </div><${Look} s=${s} />`;
}

const TYPED = r => !!r && (['text', 'guess', 'list', 'bluff'].includes(r.kind) || (r.kind === 'quip' && !r.draw));
const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\s]+$/u;
function Round({ s }) {
  const r = s.round, [text, setText] = useState(''), [sent, setSent] = useState(null), [err, setErr] = useState(''), [flash, setFlash] = useToast();
  useEffect(() => { setText(r.draft?.items?.join('\n') || r.draft?.text || (r.kind === 'list' ? '' : (r.myAnswers || []).filter(a => ['text', 'guess', 'quip'].includes(r.kind) && !r.draw && a.text).map(a => a.text)[0]) || ''); setSent(null); setErr(''); }, [r.id]);   // after a reload everything you wrote is back
  useTick(100);
  const c = clock(r);
  const paused = s.phase === 'paused';
  const before = c.sinceStart < 0 && !earlyBird(r, c);
  const mine = r.myAnswers || [];
  const falseStart = mine.some(a => a.status === 'falsestart');
  const answered = mine.some(a => a.status !== 'falsestart');

  const send = async payload => {
    try { setErr(''); if (payload.optionIndex !== undefined) setSent(payload.optionIndex); const res = await rpc('answer', payload); if (res?.status === 'falsestart') setErr('Too early! You are out for this round.'); }
    catch (e) { setErr(e.message); if (payload.optionIndex !== undefined) setSent(null); }
  };
  const flashLeft = r.flashSec && c.wait;
  const lock = before || paused || flashLeft;
  const flashHide = !!(r.flashSec && s.phase === 'playing' && c.sinceStart < r.flashSec * 1000);   // blink quiz: no question until the picture is gone
  const compact = !!r.revealStyle || (r.mediaType === 'doodle' || (r.mediaType === 'outline' && r.videoOnPhones)) || r.kind === 'pin';   // picture-reveal rounds: picture + 4 answers must fit on the screen without scrolling
  const buzzed = useRef(''), was = useRef({});
  useEffect(() => { if (mine.length && buzzed.current !== r.id) { buzzed.current = r.id; vibrate(40); } }, [mine.length, r.id]);
  useEffect(() => { vibrate(25); }, [r.id]);
  const lines = text.split(/\n/).map(x => x.trim()).filter(Boolean), typed = (r.kind === 'text' || r.kind === 'guess' || r.kind === 'list' || (r.kind === 'quip' && !r.draw));
  useDraft(r, typed ? (r.kind === 'list' ? { items: lines } : { text }) : null);
  const el = useKeyboard(typed && !flashHide && !paused && !!r.canAnswer && !mine.length ? r.id : '');

  if (typed && !flashHide && r.canAnswer) {
    const list = r.kind === 'list', emo = EMOJI_ONLY.test(r.prompt || ''), last = mine[0], flat = x => String(x ?? '').trim().replace(/\s+/g, ' ');
    if (last && was.current.id !== last.id) was.current = { id: last.id, text: list ? lines.join('\n') : text };   // the words as they were when they were sent
    const same = !!last && (list ? lines.join('\n') === was.current.text : flat(text) === flat(was.current.text) || flat(text) === flat(last.text));
    const task = taskText(r), top = r.cards ? html`<div class="fb-prompt"><${Fill} prompt=${r.prompt} card=${text.trim()} /></div>` : r.gameId === 'game-emoji' ? html`<${EmojiRow} round=${r} live=${true} className="ph" />` : r.gameId === 'game-anagram' ? html`<${Scramble} round=${r} className="ph" />` : html`${r.prompt && html`<h2 class=${'q' + (emo ? ' emo' : r.gameId === 'game-anagram' ? ' plain' : list || r.prompt.length > 80 ? ' long' : '')}>${r.prompt}</h2>`}${!list && !r.hearing && r.kind !== 'quip' && task && task !== r.prompt && r.mediaType !== 'outline' && html`<p class="task">${tt(task)}</p>`}`;
    const media = r.mediaUrl && r.videoOnPhones && html`<${Media} round=${r} phase=${s.phase} />`;
    return html`<${TypePad} r=${r} s=${s} top=${top} el=${el} value=${text} onInput=${e => { setText(e.target.value); setErr(''); }} onSend=${() => send(list ? { items: lines } : { text })} sent=${last && (last.text || ' ')} same=${same} err=${err} list=${list}
      disabled=${lock || (list ? !lines.length : text.trim().length < (r.cards ? 2 : 1))} maxlength=${r.cards ? 80 : r.kind === 'quip' ? 120 : undefined} inputmode=${r.kind === 'guess' ? 'decimal' : 'text'} body=${media || (r.mediaType === 'outline' ? html`<div>📺 <span>${screenText('The country is only on the TV!')}</span></div>` : r.mediaType && r.mediaType !== 'audio' ? html`<div>📺 <span>Look at the TV!</span></div>` : null)}
      placeholder=${before ? 'Get ready…' : list ? 'Sweden, Spain, France …' : r.kind === 'guess' ? 'Your guess (a number)' : r.cards ? 'Your funniest words' : r.kind === 'quip' ? 'Your funniest answer' : 'Type your answer'}
      note=${list && html`<span>Enter, space or comma between the answers.</span>`} who=${html`<${Thinking} s=${s} />`} />`;
  }
  return html`<div><${Hold} round=${r} />
    ${r.mediaUrl && r.videoOnPhones && r.mediaType !== 'audio' && html`<${Media} round=${r} phase=${s.phase} />`}
    ${r.mediaType === 'audio' && r.videoOnPhones && html`<${Media} round=${r} phase=${s.phase} />`}
    <div class=${'card' + (compact ? ' tight' : '')}>
      ${!compact && html`<div class="row"><span class="pill acc">Round ${r.no}</span><span class="grow"></span>${paused && html`<span class="pill warn">Paused</span>`}</div>`}
      ${r.prompt && !flashHide && !r.cards && html`<h2 class=${(compact ? 'q' : 'mt q') + (EMOJI_ONLY.test(r.prompt) ? ' emo' : r.gameId === 'game-anagram' ? ' plain' : '')} style=${EMOJI_ONLY.test(r.prompt) ? 'font-size:2.1rem;line-height:1.35;letter-spacing:.04em' : compact ? 'font-size:1.15rem;margin:0' : ''}>${r.prompt}${compact && paused ? ' ⏸' : ''}</h2>`}
      ${!flashHide && !compact && r.kind !== 'quip' && !['manual', 'order'].includes(r.kind) && taskText(r) && taskText(r) !== r.prompt && html`<p class="task">${tt(taskText(r))}</p>`}
      ${flashHide && !before && html`<h2 class="mt">Look carefully!</h2>`}
      ${(!compact || r.kind === 'pin') && html`<${TimerBar} round=${r} />`}
    </div>
    ${flashHide && !before && !r.videoOnPhones && html`<div class="card center"><b>${screenText('Look at the TV now!')}</b></div>`}
    ${r.kind === 'quip' && r.draw && html`<${DrawingPad} round=${r} canAnswer=${r.canAnswer} sentCount=${mine.length} lock=${lock} setErr=${setErr} />`}
    ${typed && !flashHide && !r.canAnswer && html`<div class="card">${mine.length > 0 ? html`<div class="result good">Answer received ✓</div>` : html`<div class="result neutral">You're out for this round</div>`}</div>`}
    ${r.kind === 'manual' && html`<div class="card center"><div class="mid">🎲 Playing live!</div><p class="muted">Look up — no phone needed. The host will enter the scores.</p></div>`}
    ${r.kind === 'choice' && html`<div class=${'answers' + optClass(r) + (compact ? ' compact' : '')}>${r.options.map((o, i) => html`<button key=${i} style=${optStyle(r, i)} class=${((sent ?? mine[0]?.optionIndex) === i) ? 'picked' : ''} disabled=${lock || !r.canAnswer} onClick=${() => send({ optionIndex: i })}><span><${Shape} i=${i} /></span><em>${o}</em></button>`)}</div>
      ${(mine.length > 0 || sent !== null) && html`<div class="result neutral mt">Answer received ✓ — you can still change it until time is up</div>`}`}
    ${r.kind === 'pin' && html`<${PinPad} key=${r.id} r=${r} paused=${paused} before=${before} mine=${mine[0]} send=${send} remaining=${c.remaining} />`}
    ${r.kind === 'order' && html`<${OrderPad} key=${r.id} r=${r} paused=${paused} before=${before} mine=${mine[0]} send=${send} remaining=${c.remaining} />`}
    ${r.kind === 'majority' && html`<div class=${'answers' + optClass(r)}>${r.options.map((o, i) => html`<button key=${i} style=${optStyle(r, i)} class=${((sent ?? mine[0]?.optionIndex) === i) ? 'picked' : ''} disabled=${lock || !r.canAnswer} onClick=${() => send({ optionIndex: i })}><span><${Shape} i=${i} /></span><em>${o}</em></button>`)}</div>
      ${(mine.length > 0 || sent !== null) ? html`<div class="result neutral mt">Vote received 🤫 — you can still change it until time is up</div>` : null}`}
    ${r.kind === 'stopclock' && html`<div class="card center"><${StopClock} round=${r} />
      ${r.canAnswer ? html`<button class="buzz go stop" disabled=${before || paused} onPointerDown=${e => { e.preventDefault(); send({}); }}>STOP</button>` : mine.length > 0 ? html`<div class="result good mt">Stopped at ${mine[0].text} s ✓</div>` : html`<div class="result neutral mt">You're out for this round</div>`}</div>`}
    ${r.kind === 'reaction' && html`<button class=${'buzz ' + (r.zeroAt ? 'go' : 'wait')} disabled=${paused} onPointerDown=${e => { e.preventDefault(); if (r.canAnswer) send({}); }}>
      ${falseStart ? 'TOO EARLY ✗' : answered ? 'GOT IT ✓' : before ? 'READY…' : r.zeroAt ? 'TAP!' : 'WAIT…'}</button>`}
    ${err && html`<div class="err center">${err}</div>`}
    ${(answered || falseStart) && !(r.kind === 'quip' && r.draw && r.canAnswer && r.answeredIds.length < s.players.length) && html`<${Thinking} s=${s} />`}
  </div>`;
}

// Timeline: drag the events into order (or use the arrows). Whatever is on the screen when time runs out is sent by itself.
function OrderPad({ r, paused, before, mine, send, remaining }) {
  const [list, setList] = useState(() => r.draft?.order || mine?.order || r.options.map((_, i) => i)), [drag, setDrag] = useState(null), [touched, setTouched] = useState(false), box = useRef(null), ref = useRef({});
  const lock = paused || before || !r.canAnswer, sent = !!mine?.order && mine.order.join() === list.join();
  const move = (from, to) => { if (to < 0 || to >= list.length) return; const l = [...list]; l.splice(to, 0, l.splice(from, 1)[0]); setList(l); setTouched(true); vibrate(12); };
  const down = (e, i) => { if (lock || e.target.closest('button')) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const c = box.current.children; ref.current = { y: e.clientY, h: c.length > 1 ? c[1].offsetTop - c[0].offsetTop : 70 }; setDrag({ id: list[i], dy: 0 }); };
  const go = e => {
    if (!drag) return; const R = ref.current; let dy = e.clientY - R.y; const i = list.indexOf(drag.id), step = Math.round(dy / R.h), to = Math.max(0, Math.min(list.length - 1, i + step));
    if (to !== i) { move(i, to); R.y += (to - i) * R.h; dy = e.clientY - R.y; }
    setDrag({ id: drag.id, dy });
  };
  const up = () => setDrag(null);
  useDraft(r, touched && !before ? { order: list } : null);
  return html`<div class="card tl-pad"><div class="tl-end">⬆ <span>oldest</span></div><div class="tl-list" ref=${box}>${list.map((o, i) => html`<div key=${o} class=${'tl-item' + (drag?.id === o ? ' drag' : '')} style=${`--c:${OC[o % 6]};` + (drag?.id === o ? `transform:translateY(${drag.dy}px) scale(1.03)` : '')} onPointerDown=${e => down(e, i)} onPointerMove=${go} onPointerUp=${up} onPointerCancel=${up}>
      <span class="grip">⠿</span><span class="grow">${r.options[o]}</span><span class="arrows"><button type="button" aria-label="Up" disabled=${lock || i === 0} onClick=${() => move(i, i - 1)}>▲</button><button type="button" aria-label="Down" disabled=${lock || i === list.length - 1} onClick=${() => move(i, i + 1)}>▼</button></span></div>`)}</div><div class="tl-end">⬇ <span>newest</span></div>
    <button class=${'block mt' + (sent ? ' sec' : ' good')} disabled=${lock || sent} onClick=${() => send({ order: list })}>${sent ? 'Order received ✓' : mine?.order ? 'Send the new order' : 'Send my order'}</button>
    ${sent && html`<p class="small muted center mt">You can still move the events until time is up.</p>`}</div>`;
}

// My order with the right years, then the right order.
function OrderResult({ s }) {
  const r = s.round, m = (r.results || []).find(x => x.playerId === s.me.id);
  useEffect(() => { vibrate(m?.perfect ? [50, 50, 50, 50, 120] : m ? 80 : 0); }, [r.id]);
  return html`<div class="card"><div class=${'result pop ' + (!m ? 'neutral' : m.perfect ? 'good' : m.points > 0 ? 'neutral' : 'bad')}>${!m ? 'No answer' : m.perfect ? 'Perfect order! 🎉' : html`<span>In the right order:</span> ${m.hit}/${r.order.length}`}</div>
    ${m?.perfect && html`<${Confetti} power=${1} />`}${m && html`<p class="mid mt center">${m.points ? '+' : ''}${fmtPts(m.points || 0)} points</p>`}<p class="small muted center">The more in the right order, the more points</p>
    <div class="tl-res mt">${r.order.map((o, k) => html`<div key=${o} class=${m ? (m.order[k] === o ? 'y' : 'n') : ''} style=${'--c:' + OC[o % 6]}><b>${yearText(r.years[o])}</b><span class="grow">${r.options[o]}</span>${m && html`<i>${m.order[k] === o ? '✓' : html`<span>your place:</span> ${m.order.indexOf(o) + 1}`}</i>`}</div>`)}</div></div>`;
}

function QuipVote({ s }) {
  const r = s.round, q = r.quip, [picks, setPicks] = useState([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { setPicks([]); setErr(''); }, [r.id]);
  if (!q) return html`<div class="card center"><h2>Time's up</h2><p class="muted">Get ready…</p></div>`;
  if (q.stage === 'show') { const last = q.items[q.items.length - 1]; return html`<div class="card center">${r.cards && last ? '' : html`<div class="small muted">${r.prompt}</div>`}${last && r.cards ? html`<div class="quip-big" key=${last.id} style="font-size:1.45rem;margin:14px 0"><${Fill} prompt=${r.prompt} card=${last.text} /></div>` : last ? (last.image ? html`<img key=${last.id} src=${last.image} class="draw-big" />` : html`<div class="quip-big" key=${last.id} style="font-size:1.6rem;margin:14px 0">“${last.text}”</div>`) : html`<h2>Get ready…</h2>`}<p class="muted small">${r.draw ? 'Drawing' : 'Answer'} ${q.shown} of ${q.total} · voting opens when they are all shown</p>${!r.draw && q.items.length > 1 && html`<div class="quip-chips">${q.items.slice(0, -1).map(i => html`<span key=${i.id}>${i.text}</span>`)}</div>`}</div>`; }
  if (q.myVote) return html`<div class="card center"><div class="result good">Votes locked in ✓</div><p class="muted mt">${q.votedIds.length} of ${s.players.length} have voted</p></div>`;
  if (q.need === 0) return html`<div class="card center"><h2>Nothing to vote on</h2><p class="muted">Only your own answer is in. Wait for the others.</p></div>`;
  const toggle = id => setPicks(p => p.includes(id) ? p.filter(x => x !== id) : p.length < q.need ? [...p, id] : p);
  const send = async () => { setBusy(true); setErr(''); try { await rpc('quipVote', { picks }); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return html`<div class="card"><h3 class="mb0">🗳 Vote!</h3><p class="small muted">${r.prompt}</p>
    ${r.draw && html`<p class="small"><b>Vote for the best IDEA and the funniest picture — not just the prettiest one!</b></p>`}
    <p class="small"><b>${r.draw ? 'Tap your favourites: 🥇 the best first, then 🥈 and 🥉.' : 'Tap your favourites: 🥇 the funniest first, then 🥈 and 🥉.'}</b> <span>Tap again to undo.</span></p>
    <div class="stack">${q.items.map(i => { const k = picks.indexOf(i.id); return html`<button key=${i.id} type="button" disabled=${i.own} class=${'quip-opt ' + (k >= 0 ? 'picked' : '') + (i.own ? ' own' : '')} onClick=${() => toggle(i.id)}><span class="medal">${k >= 0 ? (['🥇', '🥈', '🥉'][k] || (k + 1) + '.') : i.own ? '✍️' : '○'}</span>${i.image ? html`<span style="flex:1"><img src=${i.image} class="draw-thumb" />${i.own ? html`<span class="small muted">(yours or your team's)</span>` : ''}</span>` : html`<span>${i.text}${i.own ? html` <span class="small muted">(yours or your team's)</span>` : ''}</span>`}</button>`; })}</div>
    <button class="block good mt" disabled=${busy || picks.length !== q.need} onClick=${send}>Lock in my ranking (${picks.length}/${q.need})</button>
    ${err && html`<div class="err center">${err}</div>`}</div>`;
}

// Before a game with right answers: double points for this whole game, once an evening. Nobody else sees it.
function Gamble({ s }) {
  const q = s.me.gamble, [busy, setBusy] = useState(false); if (!q || (!q.ok && !q.used)) return null;
  if (q.used) return html`<p class="small muted mt">🎲 <span>You have already used the Secret gambler tonight.</span></p>`;
  return html`<div class=${'gamble' + (q.on ? ' on' : '')}><button type="button" class=${'block ' + (q.on ? 'good' : 'sec')} aria-pressed=${q.on} disabled=${busy} onClick=${async () => { setBusy(true); vibrate(q.on ? 20 : [40, 40, 80]); try { await rpc('gamble', { on: !q.on }); } catch { /* the game has started */ } setBusy(false); }}>🎲 <b>${tt(q.on ? 'You are the Secret gambler!' : 'Secret gambler')}</b></button>${q.last && !q.on && html`<p class="small center"><b>⏳ ${tt('Last chance tonight!')}</b></p>`}
    <p class="small muted">${tt(q.on ? 'Every right answer in this game counts double. Tap again to take it back.' : 'Double points for every right answer in this game. You can do this once an evening, and nobody sees it.')}</p></div>`;
}
function GameResultCard({ s }) {
  const g = s.gameResult, r = s.round; if (!g || g.roundNo !== r.no) return null;
  const id = g.byTeam ? s.me.teamId : s.me.id, me = g.rows.find(x => x.id === id);
  return html`<div class="card center"><div class="tv-sub small muted">Game result</div><h2>${g.name}</h2>
    ${me ? html`<div class="result good">You are #${me.rank}</div><p class="mid mt">+${fmtPts(me.points)} points</p>` : html`<div class="result neutral">No result</div>`}
    <div class="stack mt" style="text-align:left">${g.rows.slice(0, 10).map(x => html`<div class="rank" key=${x.id}><span class="n">${x.rank}</span><span class="grow">${x.name}${x.id === id ? ' ←' : ''}</span><span class="muted" style="margin-right:10px">${(g.extra || []).filter(q => q.id === x.id).map(q => `${EXTRA[q.x]}+${q.p} `)}${x.raw === null || !g.byPlace ? '' : fmtPts(x.raw) + (g.lower ? ' s' : '')}</span><b style="color:var(--good)">+${fmtPts(x.points)}</b></div>`)}</div></div>`;
}

// First of all: how the round went.
function RoundTableCard({ s }) {
  if (['manual', 'quip'].includes(s.round.kind)) return null;
  return html`<div class="card"><h3>This round</h3>${roundRows(s).map(x => html`<div class=${'orow rtp' + (x.p.id === s.me.id ? ' me' : '')} key=${x.p.id}><span class="n">${x.pts > 0 ? x.rank : '–'}</span><${Avatar} p=${x.p} size=${30} /><b>${x.p.name}</b><span></span><i class=${x.pts > 0 ? 'pos' : 'neg'}>${x.pts > 0 ? '+' : ''}${fmtPts(x.pts)}</i></div>`)}</div>`;
}
function Results({ s }) {
  useTick(200);
  // the TV shows the answer first, the phones follow
  if (s.displays > 0 && s.round.revealedAt && now() - s.round.revealedAt < answerAfterMs(s.round)) return html`<div class="card center"><div class="look-tv">📺</div><h2>${screenText('Look at the TV!')}</h2><p class="muted">The answer is coming…</p></div>`;
  return html`<div><${GameResultCard} s=${s} /><${RoundResults} s=${s} /><${RoundTableCard} s=${s} /><${Others} s=${s} /></div>`;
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
    return html`<div class="card"><div class=${'result ' + (me ? 'good' : 'neutral')}>${me ? (me.votes?.some(Boolean) ? tt('Your answer got votes:') + ' ' + medals(me.votes) : 'No votes this time 😅') : 'You did not answer'}</div>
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
    return html`<div class="card center"><div class=${'result ' + (m ? 'good' : 'neutral')}>${m ? html`${m.items.filter(i => i.status === 'correct').length} <span>correct</span>` : 'No list sent'}</div>
      ${m?.points > 0 && html`<p class="mid mt">+${fmtPts(m.points)} points</p>`}
      ${m && html`<div class="chips mt" style="justify-content:center">${m.items.map((i, k) => html`<span key=${k} class=${'chip ' + (i.status === 'correct' ? 'ok' : i.status === 'review' ? 'warn' : 'no')}>${i.status === 'correct' ? '✓' : i.status === 'duplicate' ? '=' : i.status === 'review' ? '?' : '✗'} ${i.text}</span>`)}</div>`}
      <p class="mt muted small">Possible answers</p><p class="small">${(r.answerList || []).join(', ')}</p></div>`;
  }
  if (r.bluff) return html`<${BluffResult} s=${s} />`;
  if (r.kind === 'pin') return html`<${PinResult} s=${s} />`;
  if (CAMP.includes(r.party?.game)) return html`<${CampResult} s=${s} />`;
  if (r.party) return html`<${PartyResult} s=${s} />`;
  if (r.hilo) return html`<${HiloResult} s=${s} />`;
  if (r.kind === 'order') return html`<${OrderResult} s=${s} />`;
  const good = guess ? !!(last && last.points > 0) : last?.status === 'correct';
  const mineRes = (r.results || []).find(x => x.playerId === s.me.id);
  const right = guess ? [] : (r.results || []).filter(a => a.status === 'correct').sort((a, b) => a.elapsedMs - b.elapsedMs), place = right.findIndex(a => a.playerId === s.me.id) + 1, streak = r.streaks?.[s.me.id] || 0;
  useEffect(() => { vibrate(good ? [50, 50, 50, 50, 120] : last ? 220 : 0); }, [r.id]);
  return html`<div class="card center">
    <div class=${'result pop ' + (!last ? 'neutral' : good ? 'good' : guess ? 'neutral' : 'bad')}>${!last ? 'No answer' : guess ? (mineRes?.rank ? `${tt('You were number')} ${mineRes.rank}` : 'Guess in') : good ? 'Correct! 🎉' : last.status === 'review' ? 'Waiting for the host…' : last.status === 'falsestart' ? 'False start' : 'Not this time'}</div>
    ${good && place > 0 && (mineRes?.fast || right.length > 1 && r.pointsCfg?.deduction > 0) && html`<div class="fast">${mineRes?.fast ? html`<span>⚡ First right answer!</span> +${mineRes.fast}` : place === 1 ? '⚡ You were the fastest!' : place === 2 ? 'You were the 2nd fastest' : place === 3 ? 'You were the 3rd fastest' : html`<span>You were number</span> ${place}`}</div>`}
    ${mineRes?.extra && Object.entries(mineRes.extra).filter(([k]) => k !== 'fast').map(([k, p]) => html`<div class="streak-card" key=${k}>${EXTRA[k]} <span>${{ prof: tt('The Professor: 10 or more right in a row!'), breaker: tt('You broke a streak!'), gamble: tt('Secret gambler: double points!') }[k]}</span> <b>+${p}</b></div>`)}
    ${good && streak >= 2 && html`<div class="streak-card">🔥 <b>${streak}</b> <span>right in a row!</span></div>`}
    ${good && (place === 1 || streak >= 3 || (guess && mineRes?.rank === 1)) && html`<${Confetti} power=${1} />`}
    ${last && last.points !== undefined && !(guess && !last.points && !mineRes?.rank) && html`<p class="mid mt">${last.points > 0 ? '+' : ''}${fmtPts(last.points)} points</p>`}
    ${guess && last && html`<p class="muted">${r.kind === 'stopclock' ? 'You stopped at' : 'You guessed'} ${last.text}${r.kind === 'stopclock' ? html` s<br /><b class="mid">${offBy(r, last)}</b>` : mineRes?.diff !== undefined ? ` — off by ${+mineRes.diff.toFixed(3)}` : ''}</p>`}
    ${r.icon && html`<div class="snd-icon emo">${r.icon}</div>`}
    ${r.kind !== 'reaction' && html`<p class="mt muted">${r.kind === 'stopclock' ? 'The target was' : 'The answer was'}</p><h2>${r.kind === 'choice' ? r.options[r.correctIndex] : r.answer}${r.kind === 'stopclock' ? ' s' : ''}</h2>`}
    ${r.explanation && html`<p class="muted">${r.explanation}</p>`}
    ${r.mediaType === 'outline' && html`<${Outline} round=${r} className="small" flag=${true} />`}
    ${r.mediaType === 'doodle' && html`<${Doodle} round=${r} className="small" caption=${true} />`}
    ${r.flashSec > 0 && r.mediaType === 'image' && r.mediaUrl && html`<img src=${r.mediaUrl} class="souvenir mt" alt="" />`}
  </div>`;
}

function Final({ s }) {
  const f = s.final; if (!f) return null;
  const won = f.revealed.some(r => r.rank === 1), aw = f.awards?.length && !f.revealed.length ? f.awards[f.awards.length - 1] : null, A = aw && (AWARDS[aw.key] || {}), mine = !!aw?.ids.includes(s.me.id);
  useEffect(() => { if (mine) vibrate([80, 60, 80, 60, 200]); }, [aw?.key]);
  if (aw) return html`<div class=${'card center award-ph' + (mine ? ' mine' : '')} key=${aw.key}>${mine && html`<${Confetti} power=${1} />`}<div class="ph-icon" style="font-size:72px;line-height:1.1">${A.icon}</div><h2>${tt(A.title)}</h2><p class="muted">${tt(A.text)}</p><div class="mid mt">${mine ? 'That is you! 🎉' : aw.ids.map(id => s.players.find(p => p.id === id)?.name).filter(Boolean).join(' & ')}</div><p class="small muted"><b>${aw.value}</b> ${unitOf(aw)}</p></div>`;
  if (f.table) return html`<div>${won && html`<${Confetti} power=${1} />`}${s.tiebreak && html`<div class="banner">🍌 Tie-break: banana in the box! <b>${s.tiebreak.starter}</b> starts.</div>`}<${FinalCard} s=${s} /></div>`;
  return html`<div><div class="card center">${won && html`<${Confetti} power=${2} />`}<h2>${won ? '🏆 ' : ''}Final results</h2>${f.drumroll && html`<div class="banner">🥁 And the winner is…</div>`}
    ${s.tiebreak && html`<div class="banner">🍌 Tie-break: banana in the box! <b>${s.tiebreak.starter}</b> starts.</div>`}
    <${Crown} c=${f.crown} />
    ${f.revealed.length === 0 && html`<p class="muted">The host is about to reveal the results…</p>`}
    ${[...f.revealed].sort((a, b) => a.rank - b.rank).map(r => html`<div class="rank" key=${r.id}><span class="n">${r.rank}</span><${Avatar} p=${r} size=${36} /><span class="grow" style="text-align:left">${r.name}</span><span class="sc">${f.finale ? (r.rank === 1 ? '👑' : html`<small>${tt('Question')} ${r.lasted}</small>`) : fmtPts(r.score)}</span></div>`)}</div></div>`;
}

// At the end every phone has one vote for the best game; it can be changed.
function FavVote({ s }) {
  const f = s.final?.fav; if (!f) return null;
  return html`<div class="card"><h3>❤️ <span>Which game was the best tonight?</span></h3>
    <div class="fav">${f.games.map(g => html`<button type="button" key=${g.key} class=${f.mine === g.key ? 'good' : 'sec'} onClick=${() => { vibrate(20); rpc('voteGame', { key: g.key }).catch(() => {}); }}><span>${g.icon}</span> <b>${g.name}</b>${f.mine === g.key ? ' ❤️' : ''}</button>`)}</div>
    ${f.mine && html`<p class="small muted center mt">Thank you! You can still change your vote.</p>`}</div>`;
}
function PlayerApp({ onLeave }) {
  const s = useGame(), [look, setLook] = useState(false), busy = ['playing', 'paused'].includes(s?.phase) || ['tease', 'count', 'ask', 'show'].includes(s?.finale?.stage);
  useEffect(() => { if (busy || s?.phase === 'lobby') setLook(false); }, [busy, s?.phase]);
  if (!s) return html`<p class="boot">${conn.status === 'denied' ? 'Session not found' : 'Connecting…'}</p>`;
  if (!s.me) return html`<p class="boot">Connecting…</p>`;
  const live = ['playing', 'paused', 'closed', 'revealed'].includes(s.phase) && s.round;
  return html`<div class=${"wrap nonav" + (busy || !s.settings.reactions ? "" : " has-react")}>
    <div class="top"><${Avatar} p=${s.players.find(p => p.id === s.me.id) || s.me} size=${38} /><div class="grow"><b>${s.me.name} <${ConnBadge} /></b></div>
      ${s.evening?.current && !s.show && !s.evening.done && !['ended', 'finale'].includes(s.phase) && html`<span class="pill">${s.evening.current.icon} ${s.evening.gi + 1}/${s.evening.total}</span>`}
      ${!busy && s.phase !== 'lobby' && html`<button class=${'xs ' + (look ? '' : 'sec')} onClick=${() => setLook(!look)}>${look ? '✕' : '🔊 Buzzer'}</button>`}</div>
    ${look && html`<${Look} s=${s} />`}
    ${conn.status === 'offline' && html`<div class="banner">Reconnecting… your answers are safe.</div>`}
    <${ScoreStrip} s=${s} />
    ${s.phase === 'lobby' && html`<${Lobby} s=${s} />`}
    ${s.phase === 'finale' && s.finale && html`<${FinalePad} s=${s} />`}
    ${s.show && html`<${JourneyPad} key=${s.show.stage} s=${s} />`}
    ${s.phase === 'intro' && !s.show && s.evening?.current && html`<div class="card center"><div class="ph-icon" style="font-size:64px">${s.evening.current.icon}</div><h2>${s.evening.current.name}</h2><p class="mb0"><${Worth} c=${s.evening.current} /></p><p class="muted">${screenText('Look at the TV!')}</p><${AnyLang} g=${s.evening.current} /><${Gamble} s=${s} /><${SkipVote} s=${s} /><p class="muted small">Game ${s.evening.gi + 1} of ${s.evening.total} · ${s.evening.current.rounds} <span>${s.evening.current.rounds === 1 ? 'round' : 'rounds'}</span></p></div>`}
    ${s.phase === 'paused' && html`<div class="ph-paused">⏸ <span>Short break. The clock has stopped.</span></div>`}
    ${s.practice && html`<div class="banner">🧪 <span>Test round: no points yet!</span></div>`}
    ${s.phase === 'ready' && html`<div class="card center"><h2>Round ${s.round?.no} is next</h2>${s.round?.flashSec > 0 && html`<p class="mid">👀 ${s.round.flashSec} <span>${s.round.flashSec === 1 ? 'second' : 'seconds'}</span></p>`}<p class="muted">Get ready!</p>${s.round?.gameId === 'game-outline' && html`<div class="tv-only mt"><span>📺</span><b>${screenText('Look at the TV! You see the country only there.')}</b></div>`}${TYPED(s.round) && html`<button type="button" class="block sec mt" onClick=${() => document.getElementById('kb')?.focus()}>⌨️ <span>Open my keyboard already</span></button>`}</div>`}
    <input id="kb" class="kb" aria-hidden="true" tabindex="-1" autocomplete="off" inputmode=${s.round?.kind === 'guess' ? 'decimal' : 'text'} />
    ${live && ['playing', 'paused'].includes(s.phase) && (CAMP.includes(s.round.party?.game) ? html`<${CampPad} s=${s} />` : s.round.party ? html`<${PartyPad} s=${s} />` : s.round.hilo ? html`<${HiloPad} s=${s} />` : s.round.kind === 'bluff' ? html`<${BluffPad} key=${s.round.id} s=${s} Thinking=${Thinking} />` : html`<${Round} s=${s} />`)}
    ${live && s.phase === 'closed' && (s.round.kind === 'quip' ? html`<${QuipVote} s=${s} />` : s.round.bluff ? html`<${BluffVote} key=${s.round.id} s=${s} />` : html`<div class="card center"><h2>${s.round.hilo || s.round.party ? 'The round is over' : 'Time\'s up'}</h2><p class="muted">Waiting for the host to reveal the answer…</p></div>`)}
    ${live && s.phase === 'revealed' && html`<${Results} s=${s} />`}
    ${s.phase === 'ended' && html`<${Final} s=${s} /><${FavVote} s=${s} />${s.final?.table && html`<${SouvenirCard} s=${s} />`}`}
    <${Board} s=${s} />
    <${ReactBar} s=${s} />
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
