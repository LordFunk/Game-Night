import { html as baseHtml, render, useState, useEffect, useRef, useMemo } from '/vendor/htm/preact/standalone.module.js';
import { DICT } from './i18n-dict.js';
import { NEW } from './i18n-new.js';
for (const [en, de, sv] of NEW) { DICT.de[en] ??= de; DICT.sv[en] ??= sv; }
import { sounds, soundUnlocked } from './sounds.js';
import { Outline } from './map.js';
import { theme, applyTheme, confettiColors } from './themes.js';
import { Clock } from './looks.js';
export { sounds, soundUnlocked };
export { render, useState, useEffect, useRef, useMemo };

// ---------- interface language ----------
// Every html`...` template passes through here: the fixed texts in it are looked up in the dictionary (English stays as is).
let LANG = 'en'; try { LANG = localStorage.getItem('gn.lang') || 'en'; } catch {}
if (!DICT[LANG]) LANG = 'en';
const trCache = { de: new WeakMap(), sv: new WeakMap() };
function translateStrings(strings, d) {
  let inTag = false, tag = '', buf = '';
  const out = []; out.slot = [];   // slot[i]: may the value after text i be translated? (never class names, ids …)
  const fixRun = run => { const t = run.replace(/\s+/g, ' ').trim(); const tr = t && d[t]; return tr ? run.replace(t, tr) : run; };
  const fixTag = tg => tg.replace(/((?:placeholder|title|aria-label|alt)=")([^"]*)(")/g, (m, a, v, b) => (d[v.trim()] ? a + d[v.trim()] + b : m));
  for (const s of strings) {
    let res = '';
    const flush = () => { res += fixRun(buf); buf = ''; };
    for (const c of s) {
      if (!inTag) { if (c === '<') { flush(); inTag = true; tag = '<'; } else buf += c; }
      else { tag += c; if (c === '>') { inTag = false; res += fixTag(tag); tag = ''; } }
    }
    out.slot.push(!inTag || /(?:placeholder|title|aria-label|alt)=["']?$/.test(tag));
    if (!inTag) flush(); else { res += tag; tag = ''; }
    out.push(res);
  }
  return out;
}
export function html(strings, ...vals) {
  const d = DICT[LANG];
  if (!d) return baseHtml(strings, ...vals);
  let t = trCache[LANG].get(strings);
  if (!t) { t = translateStrings(strings, d); t.raw = t; trCache[LANG].set(strings, t); }
  return baseHtml(t, ...vals.map((v, i) => (typeof v === 'string' && t.slot[i] && d[v]) || v));
}
export const getLang = () => LANG;
export const tt = s => DICT[LANG]?.[s] || s;   // for texts that are not inside an html template
export const nightName = n => String(n || '').replace(/^Game night(?= \d{4}-)/, () => tt('Game night'));   // the name an evening gets by itself
// "Look at the TV!" is wrong when the picture is on the laptop.
const LAPTOP = { en: [[/\bTV\b/g, 'laptop']], de: [[/\b[Aa]uf dem (TV|Fernseher)\b/g, 'auf dem Laptop'], [/\bauf den (TV|Fernseher)\b/g, 'auf den Laptop'], [/\b[Ii]m TV\b/g, 'auf dem Laptop'], [/\b[Aa]m TV\b/g, 'am Laptop'], [/\bVom TV\b/g, 'Vom Laptop'], [/\b(TV|Fernseher)\b/g, 'Laptop']], sv: [[/\bTV:n/gi, 'datorn'], [/\bTV\b/gi, 'dator']] };
export const screenText = s => { const t = tt(s), st = conn.state; return !st || !st.displays || st.tvs !== 0 ? t : LAPTOP[LANG].reduce((x, [a, b]) => x.replace(a, b), t); };
export function setLang(l) {
  if (!['en', 'de', 'sv'].includes(l) || l === LANG) return false;
  LANG = l; try { localStorage.setItem('gn.lang', l); } catch {}
  try { document.documentElement.lang = l; } catch {}
  return true;
}

// ---------- connection ----------
const listeners = new Set();
export const conn = { state: null, offset: 0, status: 'connecting', ws: null, pending: new Map(), n: 0, hello: null, denied: false, samples: {}, fx: new Set(), lib: null };
const notify = () => listeners.forEach(f => f());
export const now = () => Date.now() + conn.offset;

export function connect(hello, onDenied) {
  conn.hello = hello; let timer = 0, hiddenAt = 0;
  const lost = () => { conn.status = conn.denied ? 'denied' : 'offline'; for (const p of conn.pending.values()) p.rej(new Error('Connection lost')); conn.pending.clear(); notify(); };
  const open = () => {
    clearTimeout(timer); const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    conn.ws = ws; conn.samples = {}; conn.heard = Date.now();   // old clock questions must never be answered on a new connection
    ws.onopen = () => { if (conn.ws !== ws) return; conn.heard = Date.now(); ws.send(JSON.stringify({ type: 'hello', delta: true, why: conn.why || undefined, ...conn.hello })); conn.why = ''; syncClock(); };
    ws.onmessage = e => {
      if (conn.ws !== ws) return; conn.heard = Date.now();
      const m = JSON.parse(e.data);
      if (m.type === 'state') { for (const k of m.keep || []) m.state[k] = conn.state?.[k]; if (m.state.items) { if (!(m.keep || []).includes('library') || !conn.lib || conn.lib.items !== m.state.items) conn.lib = { ...m.state.library, items: m.state.items }; m.state.library = conn.lib; } conn.state = m.state; conn.status = 'online'; notify(); }
      else if (m.type === 'fx') { for (const f of conn.fx) f(m); }
      else if (m.type === 'res') { const p = conn.pending.get(m.id); conn.pending.delete(m.id); if (p) m.ok ? p.res(m.data) : p.rej(new Error(m.error)); }
      else if (m.type === 'time') {
        const s = conn.samples[m.id]; if (!s) return; delete conn.samples[m.id];
        const rtt = Math.max(performance.now() - s.t0, Date.now() - s.d0); if (rtt > 3000) return;   // the phone was asleep in between (a call): this answer is too old to set the clock
        const off = m.t + rtt / 2 - Date.now();
        if (!conn.best || rtt < conn.best.rtt) { conn.best = { rtt, off }; conn.offset = off; }
      } else if (m.type === 'denied') { conn.denied = true; conn.status = 'denied'; ws.close(); notify(); onDenied && onDenied(); }
    };
    ws.onclose = () => { if (conn.ws !== ws) return; lost(); if (!conn.denied) timer = setTimeout(open, 800); };
  };
  // After a call or a locked screen the old connection often looks alive but is dead: always start a fresh one.
  const again = why => { if (conn.denied) return; conn.why = why || 'the page woke up'; const old = conn.ws; conn.ws = null; try { old?.close(); } catch { /* gone */ } lost(); open(); };
  open();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; } if (conn.ws?.readyState !== 1 || (hiddenAt && Date.now() - hiddenAt > 2500)) again(); hiddenAt = 0; });
  addEventListener('pageshow', e => { if (e.persisted) again(); });
  addEventListener('online', () => { if (conn.ws?.readyState !== 1) again(); });
  let n = 0;
  setInterval(() => {
    if (document.visibilityState === 'hidden') { conn.heard = Date.now(); return; }
    // The laptop answers a question from this page every two seconds. Silence = the connection is dead, even if it looks alive: start a fresh one at once.
    const big = conn.hello.role !== 'player' || conn.ws?.bufferedAmount > 0; if (Date.now() - conn.heard > (big ? 12000 : 5000)) return again('no reply from the laptop');
    if (conn.ws?.readyState === 1) { if (++n % 15 === 0) syncClock(); else ask(); }
  }, 2000);
  conn.again = again;
  const tell = t => { try { if (conn.ws?.readyState === 1) conn.ws.send(JSON.stringify({ type: 'oops', text: `${t} · ${conn.state?.phase} ${conn.state?.round?.kind || ''} ${conn.state?.round?.no || ''}` })); } catch { /* no connection */ } };
  addEventListener('error', e => e.message && tell(`${e.message} ${(e.error?.stack || '').split('\n').slice(1, 3).join(' ')}`)); addEventListener('unhandledrejection', e => tell(`promise: ${e.reason?.message || e.reason}`));
}
function ask() { if (conn.ws?.readyState !== 1) return; const id = 't' + Math.random(); conn.samples[id] = { t0: performance.now(), d0: Date.now() }; conn.ws.send(JSON.stringify({ type: 'time', id })); }
function syncClock() { conn.best = null; for (let i = 0; i < 6; i++) setTimeout(ask, i * 120); }
// Answers and votes must arrive: without a reply within three seconds the phone connects again and sends the same thing once more (the laptop recognises it).
const SURE = new Set(['answer', 'draft', 'quipVote', 'bluffVote', 'voteGame', 'profile']);
const LIVE = [[/^(.+) already has that buzzer\.$/, { de: '$1 hat diesen Buzzer schon.', sv: '$1 har redan den buzzern.' }], [/^Not enough unplayed questions — (.+)\. Add new questions in the Library.*$/, { de: 'Nicht genug ungespielte Fragen: $1. Füge in der Bibliothek neue hinzu, nimm weniger Runden oder hol gespielte Fragen zurück (Knopf „↩ gespielt“ im Programm).', sv: 'Inte tillräckligt med ospelade frågor: $1. Lägg till nya i biblioteket, välj färre rundor eller hämta tillbaka spelade frågor (knappen ”↩ spelade” i programmet).' }]];
const sayIn = m => { const t = tt(m); if (t === m) for (const [re, to] of LIVE) if (to[LANG] && re.test(m)) return m.replace(re, to[LANG]); return t; };
export async function rpc(op, args = {}) { try { return await send(op, args); } catch (e) { e.message = sayIn(e.message); throw e; } }   // messages come in English and are shown in the language of the game
async function send(op, args) {
  if (conn.hello?.role !== 'player' || !SURE.has(op) || args.party) return once(op, args);
  const cid = Math.random().toString(36).slice(2) + Date.now().toString(36);
  for (let k = 0; ; k++) try { return await once(op, args, cid); } catch (e) { if (k >= 4 || !/^(Connection lost|Not connected)$/.test(e.message)) throw e; }
}
async function once(op, args, cid) {
  // a phone that is just reconnecting: wait a moment instead of losing the answer
  if (conn.hello?.role === 'player') for (let i = 0; i < 80 && (conn.ws?.readyState !== 1 || conn.status !== 'online'); i++) await new Promise(r => setTimeout(r, 100));
  return new Promise((res, rej) => {
    if (conn.ws?.readyState !== 1) return rej(new Error('Not connected'));
    const id = ++conn.n; conn.pending.set(id, { res, rej });
    const ws = conn.ws; ws.send(JSON.stringify({ type: 'rpc', id, op, args, cid }));
    if (cid) { const look = () => { if (!conn.pending.has(id) || conn.ws !== ws) return; if (ws.bufferedAmount > 0) return setTimeout(look, 1500); conn.again('an answer got no reply'); }; setTimeout(look, 3000); }
    setTimeout(() => { if (conn.pending.has(id)) { conn.pending.delete(id); rej(new Error('Timed out')); } }, 15000);
  });
}
// Sends what is on the screen to the laptop all the time. If a call comes in or the time runs out, it still counts.
export function useDraft(r, payload) {
  const key = payload ? JSON.stringify(payload) : '', ref = useRef({ sent: '' }); ref.current.key = key; ref.current.id = r.id;
  const push = () => { const R = ref.current, k = R.key; if (R.sent === k || conn.ws?.readyState !== 1) return; R.sent = k; rpc('draft', { roundId: R.id, ...(k ? JSON.parse(k) : { text: '' }) }).catch(() => { if (R.sent === k) R.sent = null; }); };
  useEffect(() => { const t = setTimeout(push, 250); return () => clearTimeout(t); }, [key, r.id, conn.status]);
  useEffect(() => { const f = () => { if (document.visibilityState === 'hidden') push(); }; document.addEventListener('visibilitychange', f); addEventListener('pagehide', push); return () => { document.removeEventListener('visibilitychange', f); removeEventListener('pagehide', push); }; }, []);
}
// Opens the keyboard by itself where the phone allows it; otherwise the first tap anywhere does it.
export function useKeyboard(on) {
  const el = useRef(null);
  useEffect(() => {
    if (!on) return; const go = () => el.current?.focus({ preventScroll: true }); go(); let y = 0;
    const down = e => { y = e.touches?.[0]?.clientY || 0; }, up = e => { if (document.activeElement === el.current || e.target.closest?.('button,input,textarea,a,label') || Math.abs((e.changedTouches?.[0]?.clientY || 0) - y) > 12) return; go(); };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); return () => { document.removeEventListener('touchstart', down); document.removeEventListener('touchend', up); };
  }, [on]);
  return el;
}
// A button next to an open keyboard. iPhones close the keyboard on the first tap, the page jumps and the tap is lost.
// So the finger itself counts, not the "click" that comes after it, and the keyboard stays where it is.
export function usePress(fn) {
  const R = useRef({ t: 0 }); R.current.fn = fn; const fire = () => { if (Date.now() - R.current.t < 500) return; R.current.t = Date.now(); R.current.fn(); }, stay = e => { if (e.cancelable) e.preventDefault(); };
  return { onMouseDown: stay, onTouchEnd: e => { stay(e); const t = e.changedTouches[0], b = e.currentTarget.getBoundingClientRect(); if (t && t.clientX > b.left - 24 && t.clientX < b.right + 24 && t.clientY > b.top - 24 && t.clientY < b.bottom + 24) fire(); }, onClick: e => { e.preventDefault(); fire(); } };
}
// George is reading and typed answers count already (engine.js, earlyBird)
export const earlyBird = (r, c = clock(r)) => !!r?.read && !r.flashSec && r.kind === 'text' && c.countdown <= 0;
export function useGame() {
  const [, set] = useState(0);
  if (conn.state?.settings?.lang) setLang(conn.state.settings.lang);
  if (conn.hello?.role !== 'host' && conn.state?.settings?.theme) applyTheme(conn.state.settings.theme);
  useEffect(() => { const f = () => set(x => x + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return conn.state;
}
export function useTick(ms = 100) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

// Round clock, derived from server timestamps (never ticks on the server side per client).
export function clock(r, n = now()) {
  if (!r || !r.startAt) return { sinceStart: 0, countdown: 0, sinceZero: null, remaining: null, wait: false, reading: false };
  const end = r.pausedAt ?? n;
  const sinceStart = end - r.startAt - r.pausedTotalMs;
  const sinceZero = r.zeroAt == null ? null : end - r.zeroAt - r.pausedTotalMs;
  // open: from when on answers count. Until then the clock stands still at the full time.
  const R = r.read, open = r.flashSec ? R?.to ?? r.flashSec * 1000 : 0, first = R && !r.flashSec ? R.from : 0, total = r.timeLimitSec ? r.timeLimitSec * 1000 - open : null;
  const remaining = sinceZero == null || !r.timeLimitSec ? null : Math.max(0, Math.min(total, r.timeLimitSec * 1000 - sinceZero));
  return { sinceStart, countdown: Math.max(0, first - sinceStart), sinceZero, remaining, total, wait: sinceStart < open, reading: !!R && sinceStart >= R.from && sinceStart < R.to };
}

// ---------- tiny helpers ----------
export const fmtSec = ms => (Math.max(0, ms) / 1000).toFixed(ms < 10000 ? 1 : 0);
export const fmtPts = n => (n === undefined || n === null ? '–' : (Math.round(n * 100) / 100).toString());
export const sgn = n => (n > 0 ? '+' : '') + fmtPts(n);
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
export function Avatar({ p: p0, size = 40, ring }) {
  const known = p0?.id && p0.emoji === undefined ? conn.state?.players?.find(x => x.id === p0.id) : null, p = known ? { ...known, ...p0, emoji: known.emoji, photo: p0.photo ?? known.photo } : p0;   // result rows only carry name and photo
  const st = `width:${size}px;height:${size}px;font-size:${size * (p?.emoji ? 0.58 : 0.42)}px;${ring ? `box-shadow:0 0 0 3px ${ring}` : ''}`;
  if (p?.photo) return html`<img class="avatar" style=${st} src=${p.photo} alt="" loading="lazy" />`;
  return html`<span class="avatar" style=${st + `;background:${p?.color || `hsl(${hue(p?.name || '?')} 55% 42%)`}`}>${p?.emoji || (p?.name || '?').trim().slice(0, 1).toUpperCase()}</span>`;
}
export function ConnBadge() { useGame(); return html`<span class=${'dot ' + conn.status} title=${conn.status}></span>`; }
export function Toast({ msg }) { return msg ? html`<div class="toast">${msg}</div>` : null; }
export function useToast() {
  const [msg, set] = useState('');
  const t = useRef();
  return [msg, m => { set(tt(m)); clearTimeout(t.current); t.current = setTimeout(() => set(''), 3000); }];
}
// Scoreboard rows with shared places: the same score = the same place.
const withRank = rows => rows.map(r => ({ ...r, rank: 1 + rows.filter(o => o.score > r.score).length }));
export const rankPlayers = state => withRank(state.players.filter(p => p.score !== undefined).sort((a, b) => b.score - a.score));
export const rankTeams = state => withRank(state.teams.filter(t => t.score !== undefined).sort((a, b) => b.score - a.score));
// What to do in this round, in one line (some games show nothing but emojis or letters).
const TASK = { 'game-knew': '😩 You know this one! Type the answer!', 'game-write': '💡 Nothing to choose from: type the answer!', 'game-emoji': '🎬 Which movie is this?', 'game-anagram': '🔤 Which word do these letters make?', 'game-music': '🎵 What is the name of this song?', 'game-spotify': '🎵 What is the name of this song?', 'game-reverse': '⏪ Which song is playing backwards?', 'game-lying': '🤥 Tap the lie!', 'game-intruder': '🧩 Tap the word that does not belong!', 'game-first': '📜 Tap what came first!', 'game-blur': '🖼️ What is in the picture? Faster = more points!', 'game-majority': '🤫 What will most of us pick?', 'game-sound': '👂 Listen closely! Faster = more points!', 'game-doodle': '✏️ Faster = more points!', 'game-timeline': '⏳ Oldest at the top, newest at the bottom!', 'game-outline': '🏳️ Type the name of the country!', 'game-map': '📍 Put your pin on the map on your phone!', 'game-cards': '🃏 Play your funniest card!', 'game-stop': '⏱️ Press STOP at the target time!', 'game-countries': '📝 Write down as many as you can!' };
const TASK_KIND = { text: '⌨️ Type your answer on your phone!', choice: '👆 Tap the right answer on your phone!', guess: '🎯 Type a number — the closest wins!', majority: TASK['game-majority'], list: TASK['game-countries'], stopclock: TASK['game-stop'], reaction: '⚡ Tap as soon as the screen turns green!', order: '⏳ Oldest at the top, newest at the bottom!', pin: '📍 Put your pin on the map on your phone!' };
const SAID = ['game-music', 'game-spotify', 'game-reverse'];   // here the question says it all
export const taskText = r => (r && !(r.prompt && SAID.includes(r.gameId)) ? TASK[r.gameId] || TASK_KIND[r.kind] || '' : '');
// Every game has its own colours.
const HUES = { 'game-knew': 330, 'game-chairs': 28, 'game-light': 150, 'game-croc': 120, 'game-music': 285, 'game-spotify': 145, 'game-darts': 355, 'game-countries': 195, 'game-anagram': 38, 'game-relay': 20, 'game-padel': 75, 'game-blur': 215, 'game-reverse': 310, 'game-emoji': 48, 'game-stop': 175, 'game-lying': 340, 'game-cups': 12, 'game-intruder': 128, 'game-first': 30, 'game-flash': 205, 'game-sound': 165, 'game-doodle': 45, 'game-timeline': 265, 'game-art': 18, 'game-map': 185, 'game-outline': 105, 'game-hilo': 155, 'game-cards': 300, 'game-majority': 255, 'game-gk': 225, 'game-write': 95, 'game-chop': 5, 'game-quip': 52, 'game-draw': 325 };
export const gameHue = id => (id ? HUES[id] ?? hue(id) : 250);
export const vibrate = p => { try { navigator.vibrate?.(p); } catch { /* iPhones cannot do this in the browser */ } };
export const AWARDS = {
  answer: { icon: '💬', title: 'Answer of the night', text: 'It was wrong. But it was an answer.', unit: '' }, survivor: { icon: '🛋️', title: 'The survivor', text: 'Was there the whole time', unit: '' },
  fastest: { icon: '⚡', title: 'Fastest finger', text: 'The quickest right answers', unit: 's on average' }, wrong: { icon: '🙈', title: 'Worst guesser', text: 'Very brave. Very wrong.', unit: 'wrong answers' }, comeback: { icon: '🚀', title: 'Biggest comeback', text: 'Climbed the most in the second half', unit: 'places up' },
  streak: { icon: '🔥', title: 'On fire', text: 'The longest winning streak', unit: 'right in a row' }, funny: { icon: '😂', title: 'Comedian of the night', text: 'The funniest answers', unit: 'laugh points' }, artist: { icon: '🎨', title: 'The Picasso', text: 'The best drawings', unit: 'art points' }, clock: { icon: '⏱️', title: 'Human stopwatch', text: 'Closest when stopping the clock', unit: 's off on average' },
  liar: { icon: '🦊', title: 'The master liar', text: 'Fooled the most people with invented titles', unit: 'people fooled' },
  map: { icon: '🧭', title: 'The navigator', text: 'The best pins on the map', unit: 'km away on average' },
  professor: { icon: '🎓', title: 'The Professor', text: '10 right answers in a row, and more', unit: 'extra points' }, dominator: { icon: '👑', title: 'The Dominator', text: 'Won 3 games in a row, and more', unit: 'extra points' },
  breaker: { icon: '🔨', title: 'The streak breaker', text: 'Ended the streaks of the others', unit: 'streaks broken' }, gambler: { icon: '🎲', title: 'The Secret gambler', text: 'Got the most out of the double points', unit: 'extra points' },
  brain: { icon: '🧠', title: 'The brain', text: 'The most right answers', unit: 'right answers' }, herd: { icon: '🐑', title: 'Herd animal', text: 'Always with the majority', unit: 'times in the majority' }, slow: { icon: '🐌', title: 'Sleepyhead', text: 'Took the longest to answer', unit: 's on average' }
};

const heard = () => conn.state?.sound !== false;   // is this the screen that plays the sound? Phones of the players do not get this answer
// ---------- synchronised media (video / audio / image) ----------
// Reversed playback: decode once, reverse the samples, start at the matching position.
const revCache = new Map();
let actx = null;
async function reversedBuffer(url) {
  if (!revCache.has(url)) revCache.set(url, (async () => {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const buf = await actx.decodeAudioData(await (await fetch(url)).arrayBuffer());
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).reverse();
    return buf;
  })());
  return revCache.get(url);
}
function useReverse(round, phase, on) {
  const src = useRef(null), buf = useRef(null), sig = useRef('');
  useEffect(() => {
    if (!on || !round?.mediaUrl) return;
    let dead = false; reversedBuffer(round.mediaUrl).then(b => { if (!dead) buf.current = b; }).catch(() => {});
    const stop = () => { try { src.current?.stop(); } catch {} src.current = null; sig.current = ''; };
    const loop = () => {
      const c = clock(round), b = buf.current; if (!b || !actx) return;
      if (phase === 'playing' && c.sinceStart >= 0 && soundUnlocked()) {
        if (actx.state === 'suspended') actx.resume();
        if (src.gain) src.gain.gain.value = heard() ? 1 : 0; const key = round.id + ':' + round.startAt + ':' + round.pausedTotalMs;
        if (sig.current !== key) {
          stop(); sig.current = key;
          const tau = Math.min(b.duration, (round.mediaOffsetSec || 0) + c.sinceStart / 1000), from = b.duration - tau;
          if (from > 0) { const s = actx.createBufferSource(); s.buffer = b; const g = actx.createGain(); g.gain.value = heard() ? 1 : 0; s.connect(g); g.connect(actx.destination); s.start(0, from); src.gain = g; src.current = s; }
        }
      } else stop();
    };
    loop(); const t = setInterval(loop, 200); return () => { dead = true; clearInterval(t); try { src.current?.stop(); } catch {} src.current = null; sig.current = ''; };
  }, [round?.id, round?.startAt, round?.pausedAt, round?.pausedTotalMs, phase, on]);
}

export function Media({ round, phase, className = '', reversible = false }) {
  const ref = useRef();
  useTick(150);
  const rev = !!(reversible && round?.reverse && round?.mediaType !== 'image');
  useReverse(round, phase, rev);
  useEffect(() => {
    if (!round?.mediaUrl || ['image', 'doodle', 'outline'].includes(round.mediaType) || rev) return;
    const off = round.mediaOffsetSec || 0;
    const loop = () => {
      const v = ref.current; if (!v) return;
      const c = clock(round); v.muted = !soundUnlocked() || !heard();
      const target = Math.max(0, c.sinceStart / 1000) + off;
      if (phase === 'playing' && c.sinceStart >= 0) {
        if (v.paused) v.play().catch(() => {});
        if (Math.abs(v.currentTime - target) > 0.7 && target < (v.duration || 1e9)) v.currentTime = target;
      } else if (phase === 'paused') { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - target) > 0.3) v.currentTime = target; }
      else if (phase === 'ready' || (phase === 'playing' && c.sinceStart < 0)) { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - off) > 0.05) v.currentTime = off; }
      else if (phase === 'closed') { if (!v.paused) v.pause(); }
    };
    loop(); const t = setInterval(loop, 250); return () => clearInterval(t);
  }, [round?.id, round?.startAt, round?.pausedAt, round?.pausedTotalMs, phase, rev]);
  if (!round?.mediaUrl) return null;
  if (round.mediaType === 'doodle') return html`<${Doodle} round=${round} live=${['playing', 'paused'].includes(phase)} className=${className} />`;
  if (round.mediaType === 'outline') return html`<${Outline} round=${round} live=${['playing', 'paused'].includes(phase)} className=${'media ' + className} />`;
  if (round.mediaType === 'image') {
    const c = clock(round), live = phase === 'playing' || phase === 'paused';
    if (live && round.flashSec) {
      if (c.sinceStart < 0) return html`<div class=${'media flashgap ' + className}>Get ready…</div>`;
      if (phase === 'paused' && c.sinceStart < round.flashSec * 1000) return html`<div class=${'media flashgap ' + className}>⏸</div>`;   // nobody studies the picture during a break
      if (c.sinceStart >= round.flashSec * 1000) return c.sinceStart < round.flashSec * 1000 + 1000 ? html`<div class=${'media flashgap ' + className}>🙈</div>` : null;
    }
    if (live && round.revealStyle) return html`<${RevealImage} round=${round} className=${className} />`;
    let st = '';
    if (live && round.blurStepSec) {
      const total = Math.max(2, Math.ceil((round.timeLimitSec || 20) / round.blurStepSec)), n = Math.floor(Math.max(0, c.sinceStart) / (round.blurStepSec * 1000));
      st = `filter:blur(${(40 * Math.max(0, (total - 1 - n) / (total - 1))).toFixed(1)}px);transition:filter .5s`;
    }
    return html`<img class=${'media ' + className} style=${st} src=${round.mediaUrl} alt="" />`;
  }
  if (rev) return null;   // the big ⏪ and the question already say that the song plays backwards
  if (round.mediaType === 'audio') return html`<audio ref=${ref} src=${round.mediaUrl} preload="auto" playsinline></audio>`;
  return html`<video ref=${ref} class=${'media ' + className} src=${round.mediaUrl} preload="auto" playsinline muted disablepictureinpicture></video>`;
}


// ---- smooth picture reveal (blur / pixelate / mosaic / zoom-out) drawn on a canvas, progress follows the round clock ----
const hashStr = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6D2B79F5) >>> 0; return seed / 4294967296; };
export function revealProgress(round) { const c = clock(round); return Math.min(1, Math.max(0, c.sinceStart / ((round.timeLimitSec || 10) * 1000))); }
export function pointsNow(round) {
  const cfg = round.pointsCfg; if (!cfg) return null; const c = clock(round); if (c.sinceStart < 0) return cfg.maxPoints;
  const el = Math.max(0, c.sinceStart / 1000 - (cfg.graceSec || 0)), steps = cfg.intervalSec > 0 ? Math.floor(el / cfg.intervalSec) : 0;
  return Math.max(cfg.minPoints || 0, cfg.maxPoints - steps * (cfg.deduction || 0));
}
// The picture gets clearer evenly: most people know it somewhere between a third and two thirds of the time, not only at the very end.
export function drawReveal(cv, img, style, p, seed) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), R = rng(seed), iw = img.naturalWidth, ih = img.naturalHeight;
  // "cover" crop of the picture to the canvas shape
  const sw = iw, sh = ih, sx = 0, sy = 0;   // the whole picture is always used (canvas has the picture's own shape — nothing is cropped)
  g.imageSmoothingEnabled = true; g.clearRect(0, 0, W, H);
  if (style === 'blur') {
    const px = 42 * Math.exp(-3.7 * p) * (1 - p ** 6) * (W / 640), pad = px * 2;
    g.filter = `blur(${px.toFixed(1)}px)`; g.drawImage(img, sx, sy, sw, sh, -pad, -pad, W + 2 * pad, H + 2 * pad); g.filter = 'none';
  } else if (style === 'pixel') {
    const cell = p > 0.97 ? 1 : W / (6 * Math.pow(W / 18, p)), cw = Math.max(1, Math.round(W / cell)), ch = Math.max(1, Math.round(H / cell));
    const t = document.createElement('canvas'); t.width = cw; t.height = ch; const tg = t.getContext('2d'); tg.imageSmoothingEnabled = true; tg.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    g.imageSmoothingEnabled = p > 0.97; g.drawImage(t, 0, 0, cw, ch, 0, 0, W, H);
  } else if (style === 'mosaic') {
    const cols = 16, rows = Math.max(1, Math.round(cols * H / W)), t = document.createElement('canvas'); t.width = cols; t.height = rows;
    const tg = t.getContext('2d'); tg.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    const order = Array.from({ length: cols * rows }, (_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const tw = W / cols, th = H / rows, shown = Math.floor(order.length * Math.min(1, p * 1.15));
    g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, cols, rows, 0, 0, W, H);   // every tile starts as one flat colour
    for (let k = 0; k < shown; k++) { const i = order[k], cx = i % cols, cy = Math.floor(i / cols); g.imageSmoothingEnabled = true; g.drawImage(img, sx + cx * sw / cols, sy + cy * sh / rows, sw / cols, sh / rows, Math.floor(cx * tw), Math.floor(cy * th), Math.ceil(tw), Math.ceil(th)); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (let k = shown; k < order.length; k++) { const i = order[k]; g.strokeRect((i % cols) * tw + .5, Math.floor(i / cols) * th + .5, tw, th); }
  } else {  // zoom: start deep inside the picture at a random spot, zoom out to the full view
    const z = 1 + 5 * Math.pow(1 - p, 2.2), fx = .33 + R() * .34, fy = .33 + R() * .34, vw = sw / z, vh = sh / z;
        const x = Math.min(sx + sw - vw, Math.max(sx, (sw * fx - vw / 2) * (1 - p) + (sw - vw) / 2 * p + sx)), y = Math.min(sy + sh - vh, Math.max(sy, (sh * fy - vh / 2) * (1 - p) + (sh - vh) / 2 * p + sy));
    g.drawImage(img, x, y, vw, vh, 0, 0, W, H);
  }
}
function RevealImage({ round, className }) {
  const cv = useRef(null), im = useRef(null), [ready, setReady] = useState(0);
  useEffect(() => { const i = new Image(); i.onload = () => { im.current = i; setReady(x => x + 1); }; i.src = round.mediaUrl; return () => { i.onload = null; }; }, [round.mediaUrl]);
  useEffect(() => {
    let raf, alive = true; const seed = hashStr(round.id || round.mediaUrl);
    const frame = () => {
      if (!alive) return; const c = cv.current, i = im.current;
      if (c && i) { const w = 800, h = Math.round(w * i.naturalHeight / i.naturalWidth); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } drawReveal(c, i, round.revealStyle, revealProgress(round), seed); }
      raf = requestAnimationFrame(frame);
    };
    frame(); return () => { alive = false; cancelAnimationFrame(raf); };
  }, [ready, round.id, round.revealStyle, round.startAt, round.pausedAt, round.pausedTotalMs, round.timeLimitSec]);
  const tick = useTick(200); void tick; const pts = pointsNow(round);
  return html`<div class=${'media reveal-wrap ' + className} style=${im.current ? `aspect-ratio:${im.current.naturalWidth}/${im.current.naturalHeight};--ar:${(im.current.naturalWidth / im.current.naturalHeight).toFixed(3)}` : '--ar:1.5'}><canvas ref=${cv} class="reveal-cv"></canvas>${clock(round).sinceStart < 0 && html`<div class="reveal-get">Get ready… ${Math.ceil(clock(round).countdown / 1000) || ''}</div>`}${pts !== null && clock(round).sinceStart >= 0 && html`<div class="reveal-pts"><b>${pts}</b><small>points</small></div>`}</div>`;
}

// ---- Guess the doodle: a real Quick, Draw! drawing (public/doodles.json) that draws itself in DOODLE_SEC seconds ----
const DOODLE_SEC = 12; let doodles = null, doodlesP = null;
const loadDoodles = () => (doodlesP ||= fetch('/doodles.json').then(r => r.json()).then(d => { doodles = Object.fromEntries(Object.entries(d).map(([k, [country, strokes]]) => [k, prepDoodle(country, strokes)])); }).catch(() => { doodlesP = null; }));
function prepDoodle(country, raw) {
  let total = 0; const strokes = raw.map(q => {
    const p = []; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]);
    let len = 0; const at = p.map((b, i) => (len += i ? Math.hypot(b[0] - p[i - 1][0], b[1] - p[i - 1][1]) : 0));
    let d = `M${p[0]}`; if (p.length === 1) d += 'l.1 .1'; else { for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`; d += `L${p[p.length - 1]}`; }
    const s = { d, p, at, len: Math.max(len, 8), from: total }; total += s.len + 14; return s;   // 14: the pen moves to the next line
  });
  return { country, strokes, total };
}
const OWN_NAMES = { CG: ['Republic of the Congo', 'Republik Kongo', 'Kongo-Brazzaville'], CD: ['DR Congo', 'DR Kongo', 'Kongo-Kinshasa'], PS: ['Palestine', 'Palästina', 'Palestina'], TL: ['East Timor', 'Osttimor', 'Östtimor'], MM: ['Myanmar', 'Myanmar', 'Myanmar'], CI: ['Ivory Coast', 'Elfenbeinküste', 'Elfenbenskusten'], BA: ['Bosnia and Herzegovina', 'Bosnien und Herzegowina', 'Bosnien och Hercegovina'] };
export const countryName = c => { if (OWN_NAMES[c]) return OWN_NAMES[c][['en', 'de', 'sv'].indexOf(LANG)] || OWN_NAMES[c][0]; try { return !c || c === 'ZZ' ? '' : new Intl.DisplayNames([LANG], { type: 'region', fallback: 'none' }).of(c) || ''; } catch { return ''; } };
export function Doodle({ round, live, className = '', caption = false }) {
  const [, redraw] = useState(0); useEffect(() => { if (!doodles) loadDoodles().then(() => redraw(x => x + 1)); }, []);
  useTick(live ? 45 : 1000);
  const D = doodles?.[round.mediaUrl.split('#')[1]], t = live ? Math.max(0, clock(round).sinceStart / 1000) / DOODLE_SEC : 1, pos = D ? D.total * Math.min(1, t) : 0;
  let tip = null;
  const lines = D && D.strokes.map((s, i) => {
    const done = Math.min(1, (pos - s.from) / s.len); if (done <= 0) return null;
    if (done < 1) { const want = done * s.at[s.at.length - 1], k = Math.max(1, s.at.findIndex(a => a >= want)), a = s.p[k - 1], b = s.p[k] || a, f = (want - s.at[k - 1]) / Math.max(0.01, s.at[k] - s.at[k - 1]); tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    return html`<path key=${i} d=${s.d} pathLength="1" stroke-dasharray=${done < 1 ? `${done} 2` : 'none'} />`;
  });
  const land = caption && D ? countryName(D.country) : '';
  return html`<div class=${'media doodle ' + className}><svg viewBox="-14 -14 284 284">${lines}${tip && live && html`<g transform=${`translate(${tip[0]} ${tip[1]})`}><g transform="rotate(35)"><rect x="-6" y="-52" width="12" height="38" rx="2" fill="#f6b73c" /><rect x="-6" y="-60" width="12" height="10" rx="3" fill="#ef7d8e" /><path class="nib" d="M-6 -14 L6 -14 L0 0 Z" /></g></g>`}</svg>
    ${land && html`<div class="doodle-by"><span>Drawn by somebody in:</span> <b>${land}</b></div>`}</div>`;
}

// ---- Timeline ----
export const yearText = y => (y < 0 ? `${-y} ${tt('BC')}` : String(y));

// Blink quiz: the question only appears once the picture is gone.
// Before the start only the seconds are shown, on every screen. At zero the question appears everywhere at the same moment, so nobody can read ahead.
// Word scramble: wooden tiles. The first letter is right and golden; from the tenth second on, one more after the other hops into its place.
export function Scramble({ round, className = '' }) {
  const S = [...String(round.prompt || '').split(': ').pop().trim()], K = (round.letters || []).map(x => (x === '_' ? '' : x.replace('ß', 'ẞ').toUpperCase())), fix = i => (i === 0 ? S[0] : K[i] || ''), rest = [...S]; S.forEach((_, i) => { const f = fix(i), at = f ? rest.indexOf(f) : -1; if (at >= 0) rest.splice(at, 1); });
  const n = K.filter(Boolean).length; useEffect(() => { if (n > 1 && document.body.classList.contains('tv')) sounds.pop(); }, [n]);
  return html`<div class=${'tiles ' + className} translate="no" style=${`--n:${S.length}`}>${S.map((_, i) => { const f = fix(i); return html`<b key=${i + (f ? 'f' : '')} class=${f ? 'fix' : ''}>${f || rest.shift() || ''}</b>`; })}</div>`;
}
// Emoji movies: the pictures come one after the other, from the last to the first, because the first one often gives it away.
const parts = s => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(String(s))].map(x => x.segment) : [...String(s)]).filter(x => x.trim());
export function EmojiRow({ round, live, className = '' }) {
  useTick(200); const E = parts(round.prompt), n = E.length, step = Math.min(1600, 15000 / Math.max(1, n - 1)), k = live ? Math.min(n, 1 + Math.floor(Math.max(0, clock(round).sinceStart) / step)) : n; useEffect(() => { if (live && k > 1 && document.body.classList.contains('tv')) sounds.pop(); }, [k]);
  return html`<div class=${'emo-row ' + className} translate="no">${E.map((e, i) => html`<span key=${i} class=${i >= n - k ? 'on' : ''}>${i >= n - k ? e : ''}</span>`)}</div>`;
}
// (Stop the clock, reaction and the party games have no question to read.) <Hold/> goes in front: styles.css hides everything that follows it,
// but it is there already, so pictures are loaded and nothing has to be drawn when it starts.
export const holding = r => !!r?.startAt && clock(r).countdown > 0 && !['reaction', 'stopclock', 'manual', 'party'].includes(r.kind);
export function Hold({ round, tv, quiet }) {   // quiet: hides, but shows no number of its own
  useTick(50); if (!holding(round)) return !quiet && clock(round).reading ? html`<i class="reading"></i>` : null; if (quiet) return html`<i class="hold"></i>`;
  const n = Math.ceil(clock(round).countdown / 1000); return html`<div class=${'hold' + (tv ? ' tv' : ' card')}><div class="countdown" key=${n}>${n}</div></div>`;
}
export function AfterFlash({ round, phase, children }) {
  useTick(80); const c = clock(round); if (['playing', 'paused'].includes(phase) && holding(round)) return null;
  return round.flashSec && ['playing', 'paused'].includes(phase) && c.sinceStart < round.flashSec * 1000 ? null : children;
}

export function TimerBar({ round }) {
  useTick(80);
  const c = clock(round);
  if (round.kind === 'stopclock') return null; // a running timer on the phones would let people time their stop
  if (c.countdown > 0 && !round.pausedAt) return html`<div class="countdown">${Math.ceil(c.countdown / 1000)}</div>`;
  if (c.remaining == null) return null;
  if (c.reading && !document.body.classList.contains('tv')) return html`<div class="reads">🎙 <span>George is reading…</span></div>`;
  const pct = c.total ? (c.remaining / c.total) * 100 : 0;
  return html`<${Bar} pct=${pct} label=${fmtSec(c.remaining) + 's'} sec=${c.remaining / 1000} />`;
}
// The time that is left: a bar, or whatever the look makes of it
export function Bar({ pct, label, sec }) {
  if (theme() !== 'classic') return html`<${Clock} pct=${pct} sec=${label ? Math.ceil(sec) : ''} />`;
  return html`<div class="timer"><div class="bar"><i style=${`width:${pct}%`}></i></div><span>${label}</span></div>`;
}

// How far from the target: "0.43 s too late"
export const offBy = (r, a, short) => { const d = Math.round((Number(a.text) - Number(r.answer)) * 100) / 100; return !Number.isFinite(d) ? '' : short ? `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(2)} s` : d === 0 ? tt('Exactly!') : `${Math.abs(d).toFixed(2)} s ${tt(d > 0 ? 'too late' : 'too early')}`; };
// Stop-the-clock display: the running clock is visible only for the first hideAfterSec seconds.
export function StopClock({ round, big }) {
  useTick(50);
  const c = clock(round), sec = Math.max(0, c.sinceStart) / 1000, shown = c.sinceStart < 0 || sec < (round.hideAfterSec ?? 3);
  return html`<div class=${'stopclock ' + (big ? 'big' : '')}><div class="tgt">Stop at <b>${round.target} s</b></div><div class="num">${c.sinceStart < 0 ? '0.00' : shown ? sec.toFixed(2) : '? ? ?'}</div></div>`;
}

export const OPT_COLORS = ['#e5484d', '#3e63dd', '#f5b324', '#30a46c', '#8e4ec6', '#12a594'].map((c, i) => `var(--c${i},${c})`);   // a look may bring its own colours
// Answer button colours; if the answers are colours themselves, every button has its own colour (dark text on light ones).
export const optStyle = (r, i) => { const t = r.tints?.[i]; if (!t) return `background:var(--o,${OPT_COLORS[i]})`; const n = parseInt(t.slice(1), 16), light = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; return `--tint:${t};background:${t};color:${light ? '#1b1d2a' : '#fff'}${light ? ';text-shadow:none' : ''}`; };
export const OPT_SHAPES = ['▲', '◆', '●', '■', '★', '⬟'];
export const Shape = ({ i }) => html`<i class="shape">${OPT_SHAPES[i]}</i>`;
// Four short answers fit next to each other in some looks
export const optClass = r => (r.options.length === 4 && r.options.every(o => String(o).length <= 15 && !/\S{12}/.test(o)) ? ' short' + (r.options.some(o => String(o).length > 9 && /\s/.test(String(o).trim())) ? ' tall' : '') + (r.options.some(o => /\S{9}/.test(o)) ? ' long9' : '') : '') + (r.options.length > 4 ? ' six' : '') + (r.options.some(o => String(o).length > 24 || /\S{11}/.test(o)) ? ' wordy' : '') + (r.tints?.length ? ' tinted' : '');
export async function resizeImage(file, max = 480) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bmp) return file;
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', 0.85));
}

// Length of an audio/video file in seconds, measured in the browser (used for random music start points).
export function mediaDuration(file) {
  return new Promise(res => {
    if (!/^(audio|video)\//.test(file.type)) return res(null);
    const el = document.createElement(file.type.startsWith('audio') ? 'audio' : 'video'), u = URL.createObjectURL(file);
    const done = v => { URL.revokeObjectURL(u); res(v); };
    el.preload = 'metadata'; el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? Math.round(el.duration * 10) / 10 : null); el.onerror = () => done(null);
    el.src = u; setTimeout(() => done(null), 8000);
  });
}

export const medals = v => v ? ['🥇', '🥈', '🥉'].map((m, k) => (v[k] ? `${v[k]}×${m}` : '')).filter(Boolean).join('  ') || '–' : '–';

// ---------- ceremony: confetti, count-up ----------
export function Confetti({ power = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const c = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
    const colors = confettiColors(), P = [];
    const burst = (x, y, ang, n, speed) => { for (let i = 0; i < n; i++) { const a = ang + (Math.random() - 0.5) * 0.9, v = speed * (0.4 + Math.random() * 0.8); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: colors[i % colors.length], life: 1 }); } };
    const dur = [3500, 5500, 11000][power - 1], t0 = performance.now(); let last = 0, raf;
    if (power === 1) burst(W / 2, H * 0.35, -Math.PI / 2, 90, 16);
    if (power >= 2) { burst(0, H, -Math.PI / 3, 110, 30); burst(W, H, -Math.PI * 2 / 3, 110, 30); }
    const tick = now => {
      const el = now - t0; c.clearRect(0, 0, W, H);
      if (power === 3 && el < 8000 && now - last > 450) { last = now; burst(0, H, -Math.PI / 3, 40, 30); burst(W, H, -Math.PI * 2 / 3, 40, 30); for (let i = 0; i < 12; i++) P.push({ x: Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 4, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: colors[(Math.random() * colors.length) | 0], life: 1 }); }
      for (const p of P) { p.vy += 0.45; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.max(0, Math.min(1, (H + 40 - p.y) / 200)); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore(); }
      for (let i = P.length - 1; i >= 0; i--) if (P[i].y > H + 60) P.splice(i, 1);
      if (el < dur && (P.length || el < 8000)) raf = requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  return html`<canvas ref=${ref} class="confetti"></canvas>`;
}
export function CountUp({ to, ms = 1600 }) {
  const [v, setV] = useState(0);
  useEffect(() => { const t0 = performance.now(); let raf; const f = now => { const k = Math.min(1, (now - t0) / ms); setV(to * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [to]);
  return fmtPts(v !== to && Number.isInteger(to) ? Math.round(v) : Math.round(v * 100) / 100);
}

// ---------- photo cutout editor: shows exactly the circle that will be used; drag to move, slider to zoom ----------
export function PhotoCropper({ file, onDone, onCancel }) {
  const V = 280, cv = useRef(null), st = useRef({ bmp: null, zoom: 1, ox: 0, oy: 0 }), [ready, setReady] = useState(false), [zoom, setZoom] = useState(1), drag = useRef(null);
  const base = () => { const b = st.current.bmp; return b ? Math.max(V / b.width, V / b.height) : 1; };
  const clamp = () => { const s = st.current, k = base() * s.zoom, mx = Math.max(0, (s.bmp.width * k - V) / 2), my = Math.max(0, (s.bmp.height * k - V) / 2); s.ox = Math.min(mx, Math.max(-mx, s.ox)); s.oy = Math.min(my, Math.max(-my, s.oy)); };
  const draw = (ctx, size) => { const s = st.current, k = base() * s.zoom, f = size / V; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size); ctx.drawImage(s.bmp, (V / 2 + s.ox - s.bmp.width * k / 2) * f, (V / 2 + s.oy - s.bmp.height * k / 2) * f, s.bmp.width * k * f, s.bmp.height * k * f); };
  const paintNow = () => { const c = cv.current; if (c && st.current.bmp) draw(c.getContext('2d'), c.width); };
  useEffect(() => { let alive = true; createImageBitmap(file, { imageOrientation: 'from-image' }).then(b => { if (!alive) return; st.current = { bmp: b, zoom: 1, ox: 0, oy: 0 }; setReady(true); setTimeout(paintNow, 0); }).catch(() => onDone(file)); return () => { alive = false; }; }, [file]);
  const down = e => { drag.current = { x: e.clientX, y: e.clientY, ox: st.current.ox, oy: st.current.oy }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = e => { const d = drag.current; if (!d) return; const w = cv.current.getBoundingClientRect().width / V; st.current.ox = d.ox + (e.clientX - d.x) / w; st.current.oy = d.oy + (e.clientY - d.y) / w; clamp(); paintNow(); };
  const up = () => { drag.current = null; };
  const setZ = z => { st.current.zoom = z; setZoom(z); clamp(); paintNow(); };
  const ok = () => { const o = document.createElement('canvas'); o.width = o.height = 480; draw(o.getContext('2d'), 480); o.toBlob(b => onDone(b || file), 'image/jpeg', 0.85); };
  return html`<div style="position:fixed;inset:0;z-index:50;background:rgba(5,8,20,.94);display:flex;align-items:center;justify-content:center;padding:16px">
    <div class="card center" style="width:min(340px,100%)">
      <h3 class="mb0">Your photo</h3><p class="small muted">This is exactly how others will see you. Drag to move, use the slider to zoom.</p>
      <div style="position:relative;width:100%;aspect-ratio:1/1;max-width:300px;margin:0 auto;touch-action:none;border-radius:12px;overflow:hidden;background:#000">
        <canvas ref=${cv} width="560" height="560" style="width:100%;height:100%;display:block" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}></canvas>
        <div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at center, transparent 49.5%, rgba(8,10,24,.78) 50%);"></div>
        <div style="position:absolute;inset:0;pointer-events:none;border-radius:50%;box-shadow:inset 0 0 0 2px #fff8"></div>
        ${!ready && html`<div class="center muted" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">Loading…</div>`}
      </div>
      <input type="range" min="1" max="3" step="0.01" value=${zoom} onInput=${e => setZ(Number(e.target.value))} style="width:100%;margin-top:12px" aria-label="Zoom" />
      <div class="grid2 mt"><button type="button" class="ghost" onClick=${onCancel}>Cancel</button><button type="button" class="good" onClick=${ok} disabled=${!ready}>Use this photo</button></div>
    </div></div>`;
}

// ---------- TV helpers ----------
// Reveal on the TV: first what everybody picked, then the right answer, then the points. The phones wait until the TV shows the right answer.
export const REVEAL_ANSWER_MS = 1900, REVEAL_POINTS_MS = 3300;
export const hasSuspense = r => !!r && ['text', 'choice', 'guess', 'stopclock'].includes(r.kind) && (r.results || []).length > 0;
// The phones wait until the TV has shown the answer (the timeline shows one event after the other).
export const EVENT_MS = 1300;
export const pinGap = n => Math.min(700, 5200 / Math.max(1, n));   // map: time between two pins
// What is it called?: titles are opened in steps: each fake that fooled somebody, then all other fakes together, then the real one
export const BLUFF_MS = 2600;
export const bluffPlan = r => { const o = r.bluff?.opts || [], hit = o.filter(x => !x.truth && x.votes?.length).sort((a, b) => a.votes.length - b.votes.length).map(x => [x.id]), rest = o.filter(x => !x.truth && !x.votes?.length).map(x => x.id); return [...hit, ...(rest.length ? [rest] : []), o.filter(x => x.truth).map(x => x.id)]; };
// Many exposed fakes go faster, so the reveal never drags on.
export const bluffMs = r => Math.min(BLUFF_MS, 14000 / Math.max(1, bluffPlan(r).length - 1));
export const quipWin = r => (r?.kind === 'quip' ? (r.results || []).filter(a => a.rank === 1 && a.points > 0) : []);   // the funniest: first the joke alone, then who wrote it (at 4 s), then the list (at 7 s)
export const answerAfterMs = r => (r?.kind === 'quip' ? (quipWin(r).length ? 4000 : 0) : r?.kind === 'bluff' ? 900 + (bluffPlan(r).length - 1) * bluffMs(r) + 1200 : r?.kind === 'pin' ? 1700 + (r.results?.length || 0) * pinGap(r.results?.length || 0) : r?.kind === 'order' ? 700 + r.options.length * EVENT_MS : hasSuspense(r) ? REVEAL_ANSWER_MS : 0);
// How long the TV needs until everything is on the screen (the host's button waits for it)
export const showMs = r => (!r ? 0 : r.kind === 'pin' ? answerAfterMs(r) + 2400 : ['order', 'bluff'].includes(r.kind) ? answerAfterMs(r) + 1200 : hasSuspense(r) ? REVEAL_POINTS_MS : 0);
// How the round went: everybody with the points of this round, best first; the same points = the same place
export function roundRows(s) {
  const sum = {}; for (const a of s.round.results || []) sum[a.playerId] = (sum[a.playerId] || 0) + (a.points || 0);
  const rows = s.players.map(p => ({ p, pts: sum[p.id] || 0 })).sort((a, b) => b.pts - a.pts); for (const x of rows) x.rank = 1 + rows.filter(y => y.pts > x.pts).length; return rows;
}
// The extra points of one answer as little signs (lib/bonus.js)
export const EXTRA = { fast: '⚡', prof: '🎓', breaker: '🔨', gamble: '🎲', dom: '👑', reins: '🐎' };
export const exName = x => tt({ dom: 'The Dominator', breaker: 'Streak breaker', reins: 'Pulled along' }[x] || '');
// "1 wrong answer", "2 wrong answers"
const ONE = { 'wrong answers': 'wrong answer', 'places up': 'place up', 'laugh points': 'laugh point', 'art points': 'art point', 'people fooled': 'person fooled', 'extra points': 'extra point', 'streaks broken': 'streak broken', 'right answers': 'right answer', 'times in the majority': 'time in the majority' };
export const unitOf = a => tt((a.value === 1 && ONE[AWARDS[a.key]?.unit]) || AWARDS[a.key]?.unit || '');
export const Extras = ({ a, only }) => (a?.extra ? html`${Object.entries(a.extra).filter(([k]) => EXTRA[k] && (!only || only.includes(k))).map(([k, p]) => html` <i class=${'streak x-' + k} key=${k}>${EXTRA[k]}${k === 'gamble' ? '×2' : '+' + p}</i>`)}` : null);
// Always on top after a round: how it went.
export function RoundTable({ s }) {
  const rows = roundRows(s), n = rows.length;
  return html`<div class=${'rt' + (n > 12 ? ' many' : '')}>${rows.map((x, i) => html`<div key=${x.p.id} class=${x.pts > 0 ? (x.rank === 1 ? 'top' : '') : 'zero'} style=${`animation-delay:${Math.min(i * 0.05, 0.6)}s`}><span class="n">${x.pts > 0 ? x.rank : '–'}</span><${Avatar} p=${x.p} size=${n > 12 ? 30 : 40} /><span class="nm">${x.p.name}${['list', 'order'].includes(s.round.kind) && html`<${Extras} a=${s.round.results.find(a => a.playerId === x.p.id)} />`}</span><b>${x.pts > 0 ? '+' : ''}${fmtPts(x.pts)}</b></div>`)}</div>`;
}
export function revealStage(r) { if (!hasSuspense(r) || !r.revealedAt) return 2; const t = now() - r.revealedAt; return t < REVEAL_ANSWER_MS ? 0 : t < REVEAL_POINTS_MS ? 1 : 2; }
// Shrinks its content just enough to fit the space, so nothing is ever cut off with many players or a small TV.
export function Fit({ children, className = '' }) {
  const out = useRef(null), inn = useRef(null);
  useEffect(() => {
    const fit = () => {
      const o = out.current, i = inn.current; if (!o || !i) return; const was = i.style.zoom; i.style.zoom = 1;
      const z = Math.min(1, o.clientHeight / Math.max(1, i.scrollHeight), o.clientWidth / Math.max(1, i.scrollWidth));
      let v = z > 0.995 ? 1 : Math.max(0.3, z); if (was && Math.abs(Number(was) - v) < 0.012 && Number(was) <= v) v = Number(was); i.style.zoom = v;
      if (v < 1 && v > 0.3) { const rest = i.getBoundingClientRect().height / Math.max(1, o.getBoundingClientRect().height); if (rest > 1.01) i.style.zoom = Math.max(0.3, v / rest); }
    };
    fit(); const t = setInterval(fit, 350); addEventListener('resize', fit); return () => { clearInterval(t); removeEventListener('resize', fit); };
  }, []);
  return html`<div class=${'tv-fit ' + className} ref=${out}><div class="tv-fit-in" ref=${inn}>${children}</div></div>`;
}
