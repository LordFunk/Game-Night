// All sound effects. They come from the TV (or from the host's device when no TV is connected). Volume and mute are set by the host.
import { now as at } from './lib.js';
// The buzzers are real recordings in /sounds/buzzers (sources: docs/SOUND-CREDITS.md).
let ctx = null, master = null, voice = null, out = null, on = true, volume = 0.7, muted = false, tapped = false;
function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : volume;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; master.connect(lim); out = ctx.createGain(); out.gain.value = on ? 1 : 0; lim.connect(out); out.connect(ctx.destination); voice = ctx.createGain(); voice.gain.value = volume; voice.connect(lim);   // the narrator has its own switch
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
addEventListener('pointerdown', () => { tapped = true; try { ac(); } catch {} }, { once: true });
// The TV window of the Windows program may play sound at once; a browser needs one click first.
export const soundUnlocked = () => tapped || ctx?.state === 'running';
export function probeSound() { try { ac(); } catch {} }
// Only one screen is heard: the TV, or the laptop when there is no TV. The server decides (lib/speaker.js). Everything goes on silently here, so the sound can come back at any moment
export function setOutput(v) { on = v !== false; if (out) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.value = on ? 1 : 0; } }
export const hasOutput = () => on;
export function setSfx(vol, mute) { volume = Math.max(0, Math.min(1, (vol ?? 70) / 100)); muted = !!mute; if (master) { master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02); voice.gain.setTargetAtTime(volume, ctx.currentTime, 0.02); } }

function tone(freq, at, dur, { type = 'sawtooth', vol = 0.12, attack = 0.02, to = 0, cut = 2600 } = {}) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(at, dur, vol, hp = 800) {
  const c = ac(), len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(c.currentTime + at);
}
const safe = fn => (...a) => { if (!soundUnlocked()) return; try { fn(...a); } catch { /* never let a sound stop the game */ } };
const N = { G4: 392, C5: 523, D5: 587, E5: 659, G5: 784, C6: 1047, E6: 1319 };

// ---- buzzers: when several people answer at once they queue up, so every noise can be heard ----
const cache = new Map(), ready = new Map(); let nextFree = 0;
function load(id) {
  if (!cache.has(id)) cache.set(id, fetch(`/sounds/buzzers/${encodeURIComponent(id)}.mp3`).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(a => new Promise((ok, no) => ac().decodeAudioData(a, ok, no))).then(b => { ready.set(id, b); return b; }).catch(() => { cache.delete(id); return null; }));
  return cache.get(id);
}
// The TV fetches the noises of everybody in the game early, so they start without a delay.
export function preload(ids) { for (const id of ids) if (id && !cache.has(id)) { try { load(id); } catch { /* tried again when it is needed */ } } }
function buzz(id, opt) { const b = ready.get(id); if (b) return ring(b, opt); const asked = performance.now(); load(id).then(x => { if (x && performance.now() - asked < 1500) try { ring(x, opt); } catch { /* ignore */ } }); }
function ring(b, { vol = 0.9, queue = true } = {}) {
  const c = ac(), t = queue ? Math.max(c.currentTime, nextFree) : c.currentTime;
  if (queue && t - c.currentTime > 2.5) return;   // too many at once: skip instead of lagging behind
  if (queue) nextFree = t + Math.min(0.55, b.duration);
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(master); s.start(t);
  return s;
}

// ---- music: under the finale, and a relaxed piece for every game while people think. It runs in a loop until another piece (or nothing) is asked for. All of it is our own: tools/music/steps.py (finale), tools/music/games.py ----
const STEPS = {'finale-s1': 80.0, 'finale-s2': 76.8, 'finale-s3': 73.375796, 'finale-s4': 81.454545, 'finale-s5': 77.241379, 'finale-s6': 73.043478, 'finale-s7': 78.769231, 'last-s1': 75.505618, 'last-s2': 72.648649, 'last-s3': 80.0, 'last-s4': 76.8, 'last-s5': 73.492823, 'last-s6': 78.90411}, GAMES = {'game-knew': 125.217391, 'game-memory': 128.0, 'game-anagram': 113.898305, 'game-art': 120.0, 'game-blur': 114.285714, 'game-cards': 115.862069, 'game-chop': 130.909091, 'game-countries': 115.862069, 'game-croc': 129.230769, 'game-cups': 112.941176, 'game-darts': 120.0, 'game-doodle': 120.0, 'game-draw': 124.444444, 'game-emoji': 124.137931, 'game-first': 120.0, 'game-flash': 123.870968, 'game-gk': 120.0, 'game-hilo': 116.363636, 'game-intruder': 120.0, 'game-lying': 129.230769, 'game-majority': 125.217391, 'game-map': 121.904762, 'game-outline': 129.230769, 'game-padel': 128.0, 'game-quip': 121.904762, 'game-relay': 116.756757, 'game-stop': 133.333333, 'game-timeline': 115.2, 'game-write': 117.55102}, spot = new Map(), tunes = new Map(); let playing = null, wanted = '', later = 0;
const drop = keep => { for (const k of tunes.keys()) if (k !== keep && k !== wanted) tunes.delete(k); };   // music takes a lot of memory (25 MB a minute): only what plays and what comes next stays
const tune = n => { drop(n); if (!tunes.has(n)) tunes.set(n, fetch(`/sounds/music/${n}.mp3`).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then(a => ac().decodeAudioData(a)).catch(() => { tunes.delete(n); return null; })); return tunes.get(n); };
// name '' = silence; from = when it starts (the clock of the server); next = what will probably be needed after it
export async function music(name, { speed = 1, from = 0, next = '' } = {}) {
  clearTimeout(later); if (name && from > at()) { wanted = ''; hush(); try { tune(name); } catch { /* tried again */ } later = setTimeout(() => music(name, { speed, next }), from - at()); return; }
  wanted = name || ''; if (playing && playing.name === wanted) { playing.src.playbackRate.setTargetAtTime(speed, ctx.currentTime, 0.6); if (next && soundUnlocked()) tune(next); return; }
  if (!name || !soundUnlocked()) return hush(); const step = STEPS[name];
  try {
    if (!step) hush(); const b = await tune(name); if (!b || wanted !== name || playing?.name === name) return; hush();   // from step to step the old piece plays until the new one is ready
    const c = ac(), len = step || GAMES[name], off = spot.get(name) || 0, src = c.createBufferSource(), g = c.createGain(); src.buffer = b; src.loop = true; src.loopStart = 0.5; src.loopEnd = 0.5 + len; src.playbackRate.value = speed; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(step ? 0.58 : 0.25, c.currentTime + (step ? 0.06 : 0.25)); src.connect(g); g.connect(master); src.start(c.currentTime, 0.5 + off); playing = { name, src, g, len, off, t: c.currentTime }; if (next) tune(next);
  } catch { /* no music is no problem */ }
}
function hush() { const p = playing; playing = null; if (!p) return; if (GAMES[p.name]) spot.set(p.name, (p.off + ctx.currentTime - p.t) % p.len);   // the next question goes on where the music stopped
  try { p.g.gain.cancelScheduledValues(ctx.currentTime); p.g.gain.setTargetAtTime(0, ctx.currentTime, STEPS[p.name] ? 0.12 : 0.25); p.src.stop(ctx.currentTime + 1.6); } catch { /* had ended */ } }
export const musicNow = () => playing?.name || '';
export const musicState = () => playing && { name: playing.name, speed: playing.src.playbackRate.value };

// ---- the narrator: a recorded voice reads the rules before every game (always in English, files in /voice/<game>.mp3) ----
const clips = new Map(); let speech = null, turn = 0;
const clip = url => { if (!clips.has(url)) clips.set(url, fetch(url).then(r => { if (!r.ok || !/audio/.test(r.headers.get('content-type') || '')) throw new Error('missing'); return r.arrayBuffer(); }).then(a => ac().decodeAudioData(a)).catch(() => { clips.delete(url); return null; })); return clips.get(url); };
export async function narrate(id, { off = false, pace = '', wait = 0, force = false } = {}) {
  const my = ++turn; try { speech?.stop(); } catch { /* had ended */ } speech = null; if (!id || off || (!force && !soundUnlocked())) return;
  const dir = '/voice/', load = [clip(dir + encodeURIComponent(id) + '.mp3'), pace ? clip(`${dir}_${pace}.mp3`) : null], t0 = performance.now(), parts = (await Promise.all(load));
  if (!parts[0]) return;   // a game of your own has no recording
  await new Promise(r => setTimeout(r, Math.max(0, wait - (performance.now() - t0))));
  for (const b of parts.filter(Boolean)) { if (my !== turn) return; if (b === parts[0]) dispatchEvent(new CustomEvent('gn-voice', { detail: id })); await new Promise(done => { const s = ac().createBufferSource(), g = ac().createGain(); s.buffer = b; g.gain.value = 1.25; s.connect(g); g.connect(voice); s.onended = done; speech = s; s.start(); }); await new Promise(r => setTimeout(r, 350)); }
}
// The question of a round (English, one file each). Every new state of the game comes here: starts, stops, and after a break goes on where it stopped.
let q = { id: '', src: null, run: 0 };
function readQuestion(s) {
  const r = s.round, R = r?.read, now = at(), el = r?.startAt ? now - r.startAt - (r.pausedTotalMs || 0) : 0, on = s.phase === 'playing' && R && el < R.to - 150, id = on ? r.id + ':' + r.startAt + ':' + R.to : '';
  if (id === q.id) return; q.run++; q.id = id; try { q.src?.stop(); } catch { /* had ended */ } q.src = null; if (!on || !soundUnlocked()) return;
  const run = q.run; clip(R.url).then(b => {
    if (!b || run !== q.run) return; const wait = (R.from - (at() - r.startAt - (r.pausedTotalMs || 0))) / 1000, x = ac().createBufferSource(), g = ac().createGain(); x.buffer = b; g.gain.value = 1.25; x.connect(g); g.connect(voice);
    if (-wait < b.duration) x.start(ac().currentTime + Math.max(0, wait), Math.max(0, -wait)); q.src = x; clips.delete(R.url);   // thousands of them: they are not kept
  });
}
// Real recordings for the party games (/sounds/party)
const PF = new Map(), pfLoad = n => { if (!PF.has(n)) PF.set(n, fetch(`/sounds/party/${n}.mp3`).then(r => r.arrayBuffer()).then(a => ac().decodeAudioData(a)).catch(() => { PF.delete(n); return null; })); return PF.get(n); };
const party = { load: n => { try { pfLoad(n); } catch { /* later */ } }, play: n => { if (soundUnlocked()) pfLoad(n)?.then(b => { if (b) try { ring(b, { vol: 1, queue: false }); } catch { /* ignore */ } }); } };
let lastPop = 0;
export const sounds = {
  buzz: safe(buzz), party,
  pling: safe((quiet) => tone(N.E6, 0, 0.14, { type: 'sine', vol: quiet ? 0.05 : 0.16 })),
  tick: safe(last => tone(last ? 1500 : 1050, 0, 0.06, { type: 'square', vol: last ? 0.12 : 0.07, attack: 0.003, cut: 5000 })),
  ten: safe(() => [0, 0.2].forEach(t => tone(880, t, 0.28, { type: 'triangle', vol: 0.26 }))),
  five: safe(() => [0, 0.13, 0.26].forEach(t => tone(1320, t, 0.16, { type: 'triangle', vol: 0.28 }))),
  start: safe(() => { tone(260, 0, 0.28, { type: 'triangle', vol: 0.18, to: 1040 }); noise(0, 0.25, 0.05, 2500); }),
  timeUp: safe(() => { tone(330, 0, 0.22, { type: 'triangle', vol: 0.25 }); tone(220, 0.2, 0.55, { type: 'triangle', vol: 0.25 }); }),
  suspense: safe((sec = 2.2) => { for (let t = 0; t < sec; t += 0.075) noise(t, 0.08, 0.03 + 0.12 * (t / sec) ** 2, 250); tone(98, 0, sec, { type: 'sawtooth', vol: 0.05, to: 196, cut: 700 }); }),
  reveal: safe(() => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, i * 0.05, 0.75, { type: 'triangle', vol: 0.13 })); noise(0, 0.5, 0.1, 4500); }),
  points: safe(() => [N.G5, N.C6].forEach((f, i) => tone(f, i * 0.09, 0.22, { type: 'triangle', vol: 0.13 }))),
  nobody: safe(() => buzz('trombone', { vol: 0.5, queue: false })),
  step: safe(() => { noise(0, 0.05, 0.035, 1400); noise(0.045, 0.07, 0.022, 2600); }), skid: safe((k = 0.5) => noise(0, 0.32, 0.018 + 0.03 * k, 1800)), chop: safe(() => { noise(0, 0.05, 0.09, 2600); tone(1500, 0, 0.05, { type: 'triangle', vol: 0.03, to: 700 }); }), plop: safe(() => { noise(0, 0.28, 0.2, 180); tone(120, 0, 0.18, { type: 'sine', vol: 0.18, to: 55 }); }),   // boots, ice and snow in the 3D world
  climb: safe(() => tone(420, 0, 0.7, { type: 'triangle', vol: 0.12, to: 1250 })),
  rise: safe(() => { for (let i = 0; i < 14; i++) noise(i * 0.06, 0.1, 0.05 + i * 0.012, 500 + i * 420); tone(110, 0, 0.9, { type: 'sawtooth', vol: 0.05, to: 440 }); }),   // the speed goes up
  fall: safe(() => { tone(620, 0, 0.75, { type: 'triangle', vol: 0.2, to: 70 }); noise(0.72, 0.35, 0.35, 120); tone(62, 0.72, 0.4, { type: 'sine', vol: 0.4 }); }),
  ding: safe(() => { tone(N.E5, 0, 0.25, { type: 'triangle', vol: 0.18 }); tone(N.C6, 0.12, 0.45, { type: 'triangle', vol: 0.16 }); }),
  pop: safe(() => { const t = performance.now(); if (t - lastPop < 90) return; lastPop = t; tone(500 + Math.random() * 500, 0, 0.09, { type: 'sine', vol: 0.1, to: 1500, attack: 0.004 }); }),
  // level 1 = 3rd place, 2 = 2nd place, 3 = the winner
  fanfare: safe(level => {
    const seq = level === 1 ? [[N.G4, 0, .18], [N.C5, .18, .18], [N.E5, .36, .6]] : level === 2 ? [[N.G4, 0, .16], [N.C5, .16, .16], [N.E5, .32, .16], [N.G5, .48, .8]] : [[N.G4, 0, .15], [N.G4, .15, .15], [N.G4, .3, .15], [N.C5, .45, .5], [N.E5, .95, .22], [N.D5, 1.2, .22], [N.G5, 1.45, 1.4]];
    for (const [f, t, d] of seq) tone(f, t, d, { vol: 0.14 });
    if (level >= 2) { const t0 = level === 3 ? 1.45 : 0.48; for (const f of [N.C5, N.E5, N.G5, N.C6]) tone(f, t0, 1.3, { vol: 0.07, type: 'square' }); noise(t0, 1.2, 0.25, 4000); }
    if (level === 3) noise(1.5, 3.5, 0.12, 1500);
  }),
  drumroll: safe((sec = 5) => { for (let t = 0; t < sec; t += 0.06) noise(t, 0.09, 0.05 + 0.3 * (t / sec) ** 1.5, 200); noise(sec, 0.6, 0.35, 3000); tone(110, sec, 0.5, { type: 'sine', vol: 0.3 }); })
};

// ---- the director: compares the last screen with the new one and plays what happened ----
const musicRound = r => r && (r.spotify || ['audio', 'video'].includes(r.mediaType) || r.party?.game === 'chairs');
// Relaxed music while people think: never while George reads, never in rounds with their own sound
let bed = '';
function gameMusic(s) {
  if (s.show) { bed = 'game-map'; return music(s.settings.gameMusic ? 'game-map' : ''); }   // on the trail
  const r = s.round, id = s.phase === 'intro' ? s.evening?.current?.id : r?.gameId, on = s.settings.gameMusic && !!GAMES[id] && !(r && s.phase !== 'intro' && musicRound(r));
  if (on && s.phase === 'playing') { bed = id; const due = (r.startAt || 0) + (r.pausedTotalMs || 0) + (r.read?.to || 0); return music(id, { from: due }); }
  if (on && ['intro', 'ready'].includes(s.phase) && soundUnlocked()) tune(id);
  if (bed) { bed = ''; music(''); }
  if (s.phase === 'lobby') drop('');
}
function finaleMusic(f, was) {
  if (!f) { if (was) music(''); return; }
  const kind = f.duel || f.stage === 'over' ? 'last' : 'finale', most = kind === 'last' ? 6 : 7, k = ['offer', 'intro', 'tease', 'over'].includes(f.stage) ? 0 : f.speed || 0, piece = n => `${kind}-s${Math.min(most, n + 1)}`;
  if (f.pausedAt || ['offer', 'intro', 'over'].includes(f.stage)) { music(''); if (soundUnlocked()) tune(piece(k)); }
  else music(piece(k), { next: piece(k + 1), speed: Math.min(1.2, 1 + 0.04 * Math.max(0, k + 1 - most)) });   // every time the pedestals sink faster the next, more stressful piece starts
}
export function makeDirector() {
  let prev = null, tickKey = '', rang = { id: '', who: new Set() }; const settle = new Map(), cues = new Map();
  return {
    state(s) {
      const p = prev; prev = s; setSfx(s.settings.sfxVolume, s.settings.sfxMuted); readQuestion(s); preload(['trombone', ...s.players.map(x => x.buzzer)]); finaleMusic(s.finale, p?.finale); if (!s.finale) gameMusic(s); if (!p) return;
      const old = new Map(p.players.map(x => [x.id, x])), byId = new Map(s.players.map(x => [x.id, x]));
      if (['lobby', 'intro', 'ready'].includes(s.phase)) for (const q of s.players) {
        const o = old.get(q.id);
        if (!o) { if (q.buzzer) sounds.buzz(q.buzzer); }
        else if (s.phase === 'lobby' && o.buzzer !== q.buzzer && !q.bot) { clearTimeout(settle.get(q.id)); settle.set(q.id, setTimeout(() => sounds.buzz(q.buzzer), 900)); }   // somebody is trying buzzers: only the last pick is heard
      }
      const F = s.finale, G = p.finale;
      if (F && G) {
        if (F.stage === 'ask' && (G.stage !== 'ask' || G.id !== F.id)) sounds.start(); if (F.stage === 'show' && G.stage !== 'show') sounds.points(); if (F.speed > G.speed && ['ask', 'count'].includes(F.stage)) sounds.rise(); if (F.stage === 'over' && G.stage !== 'over') sounds.fanfare(3);
        if (F.stage === 'ask' && G.id === F.id) for (const e of F.ents) if (e.at && !G.ents.find(x => x.id === e.id)?.at) sounds.pling(true);
        if (F.stage !== G.stage) { if (F.stage === 'intro') this.tell(300); else if (F.stage === 'tease') narrate('duel', { off: s.settings.narrator === 'off', wait: 300 }); else if (['intro', 'tease'].includes(G.stage)) narrate(null); }
      } else if (F) { sounds.fanfare(2); if (F.stage === 'intro') this.tell(1500); else if (F.stage === 'tease') narrate('duel', { off: s.settings.narrator === 'off', wait: 900 }); }
      else if (G) narrate(null);
      const r = s.round, pr = p.round, same = r && pr && r.id === pr.id;
      this.lines(s);
      if (s.phase === 'intro' && s.show) { if (p.show && p.show.stage !== s.show.stage) { if (s.show.stage === 'reins') sounds.ding(); if (s.show.stage === 'tied') { narrate(null); sounds.reveal(); } } }
      else if (s.phase === 'intro' && (p.phase !== 'intro' || p.show || p.evening?.gi !== s.evening?.gi)) this.tell(400);   // only the voice, no tune before it
      else if (s.phase === 'intro' && p.evening?.current?.film && !s.evening?.current?.film) narrate(null);   // the film was skipped
      else if (p.phase === 'intro' && s.phase !== 'intro') narrate(null);
      if (p.phase === 'ended' && s.phase !== 'ended') narrate(null);
      if (s.phase === 'playing' && p.phase !== 'playing' && p.phase !== 'paused' && !musicRound(r)) sounds.start();
      if (same && s.phase !== 'revealed' && !['manual', 'stopclock'].includes(r.kind)) { const had = new Set(pr.answeredIds); if (rang.id !== r.id) rang = { id: r.id, who: new Set() }; for (const id of r.answeredIds) if (!had.has(id) && (r.hilo || !rang.who.has(id))) { rang.who.add(id); const q = byId.get(id); if (musicRound(r) || r.hilo) sounds.pling(true); else if (s.settings.buzzers && q?.buzzer) sounds.buzz(q.buzzer); else sounds.pling(); } }
      if (same && s.phase === 'closed' && ['playing', 'paused'].includes(p.phase) && r.kind !== 'manual' && !r.hilo && !r.party) sounds.timeUp();
      if (same && s.phase === 'closed' && r.quip && (r.quip.shown > (pr.quip?.shown || 0))) sounds.pop();
      if (s.gameResult?.shown && !(p.gameResult?.shown && p.gameResult.key === s.gameResult.key)) sounds.fanfare(1);
    },
    stop() { for (const h of [...cues.values()]) clearTimeout(h.t); for (const t of settle.values()) clearTimeout(t); cues.clear(); settle.clear(); music(''); narrate(null); readQuestion({ phase: '' }); prev = null; },
    // The sentences of the show and after a round: each one once, at its moment. In the opening everybody comes in with their own noise.
    lines(s) {
      const S = s.show, R = s.phase === 'revealed' && s.round?.react, all = [...(S ? S.lines : R ? [R] : s.final?.line ? [s.final.line] : []).map(l => ({ k: l.id + l.at, id: l.id, at: l.at, end: l.at + l.ms, run: () => narrate(l.id, { off: s.settings.narrator === 'off' }) })), ...(S?.stage === 'opening' ? S.who.map((w, i) => ({ k: w.id + S.at, at: S.enter + i * S.each + 150, end: S.enter + i * S.each + 700, run: () => { const q = s.players.find(p => p.id === w.id); if (q?.buzzer) sounds.buzz(q.buzzer, { queue: false }); } })) : [])];
      const keys = new Set(all.map(x => x.k)); for (const [k, h] of cues) if (!keys.has(k)) { clearTimeout(h.t); if (h.voice && performance.now() < h.until) narrate(null); cues.delete(k); }
      for (const x of all) if (!cues.has(x.k)) { const w = x.at - at(), late = -w > 1500; cues.set(x.k, { voice: x.k[0] === 'x', until: performance.now() + x.end - at(), t: late ? 0 : setTimeout(x.run, Math.max(0, w)) }); if (x.k[0] === 'x' && soundUnlocked()) clip('/voice/' + x.id + '.mp3'); }
    },
    tell(wait = 0, again = false) { const s = prev, c = s?.evening?.current; if (s?.finale?.stage === 'intro') return narrate('finale', { off: s.settings.narrator === 'off', wait }); if (s?.phase === 'intro' && !s.show && c && (c.film || again)) narrate(c.id, { off: s.settings.narrator === 'off', pace: c.pace, wait }); },
    // Rounds of 20 seconds and more: one signal at 10 seconds, another one at 5, then every second. During songs only the two signals.
    clock(s, remaining) {
      const r = s?.round; if (!r || s.phase !== 'playing' || remaining == null || remaining <= 0 || remaining > 10000 || r.kind === 'stopclock') return;
      const long = (r.timeLimitSec || 0) >= 20, n = Math.ceil(remaining / 1000); if (n > 5 && !(long && n === 10)) return;
      const key = r.id + ':' + n; if (key === tickKey) return; tickKey = key;
      if (n === 10) sounds.ten(); else if (n === 5 && long) sounds.five(); else if (!musicRound(r)) sounds.tick(n === 1);
    }
  };
}
