// Musical chairs, Red light green light, Bad tooth: TV, phones and the host's card. The rules are in lib/party.js.
import { html, conn, rpc, useState, useEffect, useRef, useTick, now, Avatar, tt, vibrate, sounds, fmtPts, Bar, RoundTable, Confetti, soundUnlocked, screenText } from './lib.js';

const at = s => s.round.pausedAt || now(), byId = s => Object.fromEntries(s.players.map(p => [p.id, p])), rand = seed => { let x = 0; for (const c of String(seed)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return () => { x = Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; }; };
const wait = (s, r = s.round) => Math.max(0, r.startAt - at(s));
const names = (ids, P) => ids.map(id => P[id]?.name).filter(Boolean).join(' & ');
const send = party => rpc('answer', { party });

// ---------- sound: only where the TV is (or on the host's device without a TV) ----------
export function PartySound({ s }) {
  useTick(200); const r = s.round, p = r?.party, on = !!p && s.phase === 'playing' && now() >= r.startAt, song = useRef(null), tip = useRef(null), last = useRef('');
  const music = on && p.game === 'chairs' && p.stage === 'music' && p.song, walk = on && p.game === 'light' && p.stage === 'green';
  useEffect(() => { song.current = new Audio(); tip.current = new Audio('/sounds/party/tiptoe.mp3'); tip.current.preload = 'auto'; ['snap', 'turn', 'caught', 'tooth-1', 'tooth-2', 'tooth-3'].forEach(sounds.party.load); return () => { song.current.pause(); tip.current.pause(); }; }, []);
  useEffect(() => { song.current.muted = tip.current.muted = s.sound === false; }, [s.sound]);
  // the song: starts somewhere in the middle and is cut off the moment the server says stop
  const key = music ? p.stop + '|' + p.song.url : '';
  useEffect(() => { const a = song.current; if (!key) { a.pause(); return; } const go = () => { const want = p.song.at + Math.max(0, now() - p.from) / 1000; a.loop = !!p.song.loop; try { a.currentTime = a.duration && want > a.duration - 1 ? want % Math.max(1, a.duration) : want; } catch { /* not loaded yet */ } a.play().catch(() => {}); }; if (a.dataset.k !== p.song.url) { a.dataset.k = p.song.url; a.src = p.song.url; a.onloadedmetadata = go; } else go(); return () => a.pause(); }, [key]);
  useEffect(() => { const a = tip.current; if (!walk) { a.pause(); return; } if (a.ended || a.currentTime > 48) a.currentTime = 0; a.play().catch(() => {}); return () => a.pause(); }, [walk]);
  const vol = s.settings.sfxMuted ? 0 : Math.min(1, (s.settings.sfxVolume ?? 70) / 100 + 0.1); useEffect(() => { tip.current.volume = vol; }, [vol]);
  const seats = p?.seats?.filter(Boolean).length || 0, k = p ? [r.id, p.stop, p.stage, p.jaw, p.tooth, (p.lastOut || []).length, (p.done || []).length, seats].join('|') : '';
  useEffect(() => {
    const o = last.current; last.current = { k, p, seats, id: r?.id }; if (!on || !o || !o.p || o.k === k || o.id !== r?.id || o.p.game !== p?.game) return; const q = { ...o.p, lastOut: o.p.lastOut || [], done: o.p.done || [] };   // before the start there is nobody out or done yet
    if (p.game === 'chairs') { if (p.stage === 'grab' && seats > o.seats && q.stage === 'grab') sounds.pop(); if (p.stage === 'show' && q.stage !== 'show') { if (p.lastOut.length) sounds.party.play('caught'); else sounds.nobody(); } }
    if (p.game === 'light') { if (p.stage === 'turn' && q.stage !== 'turn') sounds.party.play('turn'); if (p.lastOut.length > q.lastOut.length || (p.lastOut.length && q.stage !== 'red')) sounds.party.play('caught'); if (p.done.length > q.done.length) sounds.ding(); }
    if (p.game === 'croc') { if (p.stage === 'press' && q.stage !== 'press') sounds.party.play('tooth-' + (1 + p.tooth % 3)); if (p.stage === 'snap' && q.stage !== 'snap') sounds.party.play('snap'); }
  }, [k, on]);
  return null;
}

// ---------- drawings ----------
export const Chair = ({ className = '' }) => html`<svg class=${'chair ' + className} viewBox="0 0 100 130"><path class="w" d="M20 8Q50 -6 80 8L77 66H23z" /><path class="s" d="M31 18Q50 8 69 18L67 56H33z" /><path class="w" d="M14 66H86L90 82H10zM14 82H22L20 128H13zM78 82H86L87 128H80zM33 82H39L38 118H33zM61 82H67L67 118H62z" /><path class="s" d="M17 62H83L87 74H13z" /></svg>`;
// The butler: his back, then his face. When he looks, his eyes wander.
function Butler({ stage }) {
  const front = ['turn', 'red'].includes(stage);
  return html`<div class=${'butler ' + (front ? 'front' : 'back')}><svg viewBox="0 0 220 520">
    ${!front ? html`<g class="bk"><ellipse cx="110" cy="512" rx="70" ry="7" fill="#0006" /><path d="M78 300H106V498H72zM114 300H142L148 498H114z" fill="#15171c" /><path d="M66 496H106V508H60zM114 496H154L160 508H114z" fill="#050607" /><path d="M62 128Q110 108 158 128L172 300L150 392L112 322L108 322L70 392L48 300z" fill="#1f232b" /><path d="M110 122V322" stroke="#0d0f13" stroke-width="3" /><path d="M60 130Q40 150 38 210L44 292L66 290L70 200zM160 130Q180 150 182 210L176 292L154 290L150 200z" fill="#191c23" /><circle cx="86" cy="296" r="13" fill="#f4efe2" /><circle cx="134" cy="296" r="13" fill="#f4efe2" /><circle cx="98" cy="292" r="3" fill="var(--gold)" /><circle cx="122" cy="292" r="3" fill="var(--gold)" /><path d="M94 100H126V124H94z" fill="#d9a988" /><path d="M86 118Q110 130 134 118L132 108H88z" fill="#f4efe2" /><ellipse cx="110" cy="66" rx="40" ry="46" fill="#2b2320" /><path d="M71 74Q66 60 70 88zM149 74Q154 60 150 88z" fill="#d9a988" /><ellipse cx="70" cy="74" rx="6" ry="11" fill="#d9a988" /><ellipse cx="150" cy="74" rx="6" ry="11" fill="#d9a988" /></g>`
    : html`<g class="fr"><ellipse cx="110" cy="512" rx="70" ry="7" fill="#0006" /><path d="M78 300H106V498H72zM114 300H142L148 498H114z" fill="#15171c" /><path d="M58 496H106V510H54zM114 496H162L166 510H114z" fill="#050607" /><path d="M62 128Q110 108 158 128L170 300H50z" fill="#1f232b" /><path d="M92 120H128L122 300H98z" fill="#f4efe2" /><path d="M84 122L98 300H70zM136 122L122 300H150z" fill="#12141a" /><path d="M110 128L88 117V143zM110 128L132 117V143z" fill="#0b0c0f" /><circle cx="110" cy="170" r="3" fill="#333" /><circle cx="110" cy="200" r="3" fill="#333" /><circle cx="110" cy="230" r="3" fill="#333" /><path d="M60 130Q36 150 34 214L42 300L64 298L70 200zM160 130Q196 144 204 190L206 214L186 220L150 196z" fill="#191c23" /><circle cx="53" cy="304" r="14" fill="#f4efe2" /><path d="M186 214L208 208L216 150Q214 142 207 144L200 176L192 176z" fill="#f4efe2" /><path d="M94 98H126V122H94z" fill="#cf9d7c" /><ellipse cx="110" cy="66" rx="40" ry="46" fill="#e3b594" /><path d="M69 60Q66 18 110 16Q154 18 151 60Q146 36 126 34Q98 44 78 36Q72 44 69 60z" fill="#2b2320" /><ellipse cx="69" cy="72" rx="6" ry="11" fill="#e3b594" /><ellipse cx="151" cy="72" rx="6" ry="11" fill="#e3b594" /><path d="M80 52L102 57M140 52L118 57" stroke="#2b2320" stroke-width="5" stroke-linecap="round" /><ellipse cx="92" cy="67" rx="10" ry="7" fill="#fff" /><ellipse cx="128" cy="67" rx="10" ry="7" fill="#fff" /><g class="eyes"><circle cx="92" cy="67" r="4.4" fill="#111" /><circle cx="128" cy="67" r="4.4" fill="#111" /></g><circle cx="128" cy="67" r="14" fill="none" stroke="var(--gold)" stroke-width="3" /><path d="M141 72Q150 100 140 130" fill="none" stroke="var(--gold)" stroke-width="1.6" /><path d="M110 70L104 86H114" fill="none" stroke="#b98363" stroke-width="3" stroke-linecap="round" /><path d="M110 90Q92 84 82 94Q96 100 110 94Q124 100 138 94Q128 84 110 90z" fill="#2b2320" /><path d="M100 103H121" stroke="#7d4a3a" stroke-width="3.5" stroke-linecap="round" /></g>`}</svg></div>`;
}
// The crocodile from the front: head and lower jaw are separate, the teeth stand in the lower jaw.
function Croc({ p }) {
  const n = p.down?.length || 8, snap = p.stage === 'snap', W = Math.min(58, 640 / n);
  const T = Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0.5 : i / (n - 1), u = t * 2 - 1; return { i, x: 500 + u * 352, y: 470 + 58 * (1 - u * u), h: 92 + 16 * (1 - u * u), r: u * 7 }; });
  return html`<svg class=${'croc' + (snap ? ' shut' : '')} viewBox="0 0 1000 660">
    <path class="c-throat" d="M120 250Q500 180 880 250L880 520Q500 640 120 520z" /><path class="c-tongue" d="M300 520Q340 380 500 376Q660 380 700 520Q500 590 300 520z" /><path d="M500 400V545" stroke="#0003" stroke-width="7" stroke-linecap="round" />
    <g class="teeth">${T.map(t => html`<g key=${p.jaw + '-' + t.i} transform=${`translate(${t.x} ${t.y}) rotate(${t.r})`}><g class=${'tooth' + (p.down?.[t.i] ? ' down' : '') + (snap && p.bad === t.i ? ' bad' : '') + (p.tooth === t.i ? ' now' : '')}><path d=${`M${-W / 2 + 2} 20Q${-W / 2} ${-t.h * .55} ${-W * .16} ${-t.h}Q0 ${-t.h - 9} ${W * .16} ${-t.h}Q${W / 2} ${-t.h * .55} ${W / 2 - 2} 20z`} /></g></g>`)}</g>
    <path class="c-skin" d="M84 420Q60 620 300 646Q500 664 700 646Q940 620 916 420Q900 500 760 540Q500 600 240 540Q100 500 84 420z" /><path class="c-gum" d="M100 462Q130 520 250 545Q500 602 750 545Q870 520 900 462" /><g class="c-spots"><circle cx="250" cy="606" r="13" /><circle cx="330" cy="622" r="9" /><circle cx="690" cy="616" r="12" /><circle cx="760" cy="596" r="8" /></g><path class="c-bow" d="M500 636L416 604V672zM500 636L584 604V672z" /><circle class="c-bow2" cx="500" cy="637" r="15" />
    <g class="head"><path class="c-skin" d="M84 300Q70 170 210 140Q230 60 310 62Q380 64 400 120Q500 104 600 120Q620 64 690 62Q770 60 790 140Q930 170 916 300Q900 330 830 318Q500 256 170 318Q100 330 84 300z" /><path class="c-gum" d="M104 304Q300 246 500 246Q700 246 896 304" />
      ${Array.from({ length: 10 }, (_, i) => { const u = (i + .5) / 10 * 2 - 1, x = 500 + u * 370, y = 262 + 40 * u * u; return html`<path key=${i} class="up" d=${`M${x - 17} ${y - 8}L${x} ${y + 40}L${x + 17} ${y - 8}z`} />`; })}
      <circle class="c-eye" cx="310" cy="118" r="40" /><circle class="c-eye" cx="690" cy="118" r="40" /><g class="pup"><ellipse cx="316" cy="122" rx="9" ry="25" /><ellipse cx="684" cy="122" rx="9" ry="25" /></g><path class="c-lid" d="M266 108Q310 62 354 108Q310 84 266 108zM646 108Q690 62 734 108Q690 84 646 108z" /><ellipse cx="450" cy="190" rx="15" ry="9" fill="#0007" /><ellipse cx="550" cy="190" rx="15" ry="9" fill="#0007" /><g class="c-spots"><circle cx="230" cy="220" r="13" /><circle cx="300" cy="238" r="8" /><circle cx="766" cy="226" r="12" /><circle cx="706" cy="206" r="8" /><circle cx="500" cy="150" r="9" /></g></g></svg>`;
}

// ---------- TV ----------
const Strip = ({ s, p, P }) => html`<div class="tv-players pt-strip">${(p.all.length ? p.all : s.players.map(x => x.id)).map(id => { const inn = p.alive.includes(id); return P[id] && html`<div class=${'tv-pl' + (inn ? '' : ' out') + (p.turn === id && p.stage === 'pick' ? ' done' : '')} key=${id}><${Avatar} p=${P[id]} size=${p.all.length > 12 ? 36 : 46} /><span class="nm">${P[id].name}</span></div>`; })}</div>`;
const Count = ({ s }) => html`<div class="countdown">${Math.ceil(wait(s) / 1000)}</div>`;

function ChairsTV({ s }) {
  useTick(40); const p = s.round.party, P = byId(s), w = wait(s), box = useRef({ a: 0, t: 0, seat: {} }), B = box.current, t = performance.now(), dt = Math.min(200, t - (B.t || t)); B.t = t;
  const walking = !w && p.stage === 'music' && s.phase === 'playing'; if (walking) B.a += dt / 1000 * 0.62;
  const ids = p.stage === 'show' ? [...p.alive, ...p.lastOut] : p.alive, ring = p.all.filter(id => ids.includes(id)), n = ring.length, k = p.seats ? p.seats.length : p.chairs, cw = Math.min(9, 62 / Math.max(4, k)), spot = i => { const cols = k > 7 ? Math.ceil(k / 2) : k, row = Math.floor(i / cols), inRow = row === 0 ? cols : k - cols; return [50 + (i % cols - (inRow - 1) / 2) * (cw + 2.4), k > 7 ? 38 + row * 31 : 52]; };
  const live = p.mode === 'live', msg = w ? '' : p.stage === 'music' ? tt('The music is playing. Walk!') : p.stage === 'stopped' ? tt('STOP! Sit down!') : p.stage === 'grab' ? tt('STOP! Grab a chair on your phone!') : p.lastOut.length ? html`${names(p.lastOut, P)} ${tt(p.lastOut.length > 1 ? 'are out!' : 'is out!')}` : tt('Nobody sat down. Once more!');
  return html`<div class="tv-main pt chairs"><div class=${'tv-title small pt-msg' + (['grab', 'stopped'].includes(p.stage) && !w ? ' alarm' : '')} key=${p.stage}>${w ? html`<${Count} s=${s} />` : msg}</div>
    ${live ? html`<div class=${'pt-live' + (walking ? ' on' : '')}>${walking ? html`<div class="disc"><i></i></div>` : html`<${Chair} />`}</div><div class="tv-sub">${p.stage === 'stopped' ? tt('Whoever has no chair is out. Take one chair away!') : tt('One chair fewer than players. Nobody knows when it stops …')}</div>`
      : html`<div class="floor">${Array.from({ length: k }, (_, i) => { const [x, y] = spot(i); return html`<div class="fl-chair" key=${'c' + i} style=${`left:${x}%;top:${y}%;width:${cw}%`}><${Chair} /></div>`; })}
      ${ring.map((id, i) => { const seat = p.seats?.indexOf(id) ?? -1, a = B.a + i / n * Math.PI * 2; let x = 50 + Math.cos(a) * 45, y = 52 + Math.sin(a) * 40; if (seat >= 0) { [x, y] = spot(seat); y -= 1; } const out = p.stage === 'show' && p.lastOut.includes(id);
        return P[id] && html`<div class=${'walker' + (seat >= 0 ? ' sits' : '') + (out ? ' out' : '')} key=${id} style=${`left:${x}%;top:${y}%`}><${Avatar} p=${P[id]} size=${Math.round(innerHeight * (n > 10 ? 0.07 : 0.085))} /><small>${P[id].name}</small></div>`; })}</div>
      ${p.stage === 'grab' && !w ? html`<div class="tv-time"><${Left} s=${s} /></div>` : html`<div class="tv-sub">${p.alive.length} <span>${tt('players')}</span> · ${p.stage === 'show' ? p.chairs : k} <span>${tt((p.stage === 'show' ? p.chairs : k) === 1 ? 'chair' : 'chairs')}</span></div>`}`}</div>`;
}
function Left({ s }) { useTick(80); const p = s.round.party, l = Math.max(0, p.until - at(s)); return html`<${Bar} pct=${Math.min(100, l / p.total * 100)} label=${Math.ceil(l / 1000) + 's'} sec=${l / 1000} />`; }

function LightTV({ s }) {
  useTick(200); const p = s.round.party, P = byId(s), w = wait(s), [run, setRun] = useState({ pos: p.pos || {}, hold: [] });
  useEffect(() => { const f = m => { if (m.fx === 'run') setRun(m); }; conn.fx.add(f); return () => conn.fx.delete(f); }, []);
  const n = p.all.length, pos = id => (p.stage === 'over' || s.phase === 'paused' ? p.pos : run.pos)?.[id] ?? 0, red = p.stage === 'red' || p.stage === 'turn', lane = Math.min(9, 66 / Math.max(1, n));
  return html`<div class=${'tv-main pt light st-' + (w ? 'wait' : p.stage)}><div class="pt-lamp"><i class=${p.stage === 'green' && !w ? 'on g' : 'g'}></i><i class=${red ? 'on r' : 'r'}></i><b>${w ? Math.ceil(w / 1000) : p.stage === 'over' ? tt('The race is over!') : p.stage === 'green' ? tt('Run!') : p.stage === 'turn' ? tt('Let go!') : tt('Freeze!')}</b></div>
    <div class="race"><div class="lanes" style=${`--lane:${lane}vh`}>${p.all.map(id => { const out = !p.alive.includes(id), there = p.done.includes(id); return P[id] && html`<div class=${'lane' + (out ? ' out' : '') + (there ? ' there' : '')} key=${id}><div class=${'runner' + (run.hold.includes(id) && !w && !out && p.stage !== 'over' ? ' go' : '')} style=${`left:${pos(id) * 0.9}%`}><${Avatar} p=${P[id]} size=${Math.round(innerHeight * lane / 100 * 0.8)} /><span>${P[id].name}${there ? ` ${p.done.indexOf(id) + 1}.` : ''}</span></div></div>`; })}<div class="finish"></div>${p.stage === 'red' && html`<div class="beam"></div>`}</div><${Butler} stage=${p.stage} /></div></div>`;
}

function CrocTV({ s }) {
  useTick(100); const p = s.round.party, P = byId(s), w = wait(s), who = P[p.turn], snap = p.stage === 'snap';
  return html`<div class=${'tv-main pt crocodile st-' + p.stage}><div class="croc-top">${w ? html`<${Count} s=${s} />` : snap ? html`<div class="tv-title small alarm">${names(p.lastOut, P)} ${tt('is out!')}</div>` : who && html`<div class="croc-who" key=${p.turn + p.jaw}><${Avatar} p=${who} size=${Math.round(innerHeight * 0.11)} /><div><div class="tv-title small">${who.name}</div><div class="tv-sub">${p.stage === 'press' ? tt('Oh, oh …') : tt('Choose a tooth on your phone!')}</div></div></div>`}</div>
    <${Croc} p=${p} />${p.stage === 'pick' && !w ? html`<div class="tv-time"><${Left} s=${s} /></div>` : html`<div class="tv-time hush"><${Bar} pct=${0} label="" sec=${0} /></div>`}<${Strip} s=${s} p=${p} P=${P} /></div>`;
}
export function PartyTV({ s }) { const g = s.round.party.game; return g === 'chairs' ? html`<${ChairsTV} s=${s} />` : g === 'light' ? html`<${LightTV} s=${s} />` : html`<${CrocTV} s=${s} />`; }
export function PartyReadyTV({ s }) {
  const p = s.round.party; if (p.game !== 'chairs') return null; const n = s.players.length;
  return html`<div class="tv-main pt"><div class="ready-chair"><${Chair} /></div><div class="tv-title">${tt('Musical chairs')}</div><div class="tv-sub">${!p.mode ? tt('On the phones or for real? The game master chooses.') : p.mode === 'live' ? html`${tt('For real! Chairs you need in the circle:')} <b class="hi">${Math.max(1, n - 1)}</b>` : tt('On the phones: when the music stops, tap a free chair!')}</div></div>`;
}
export function PartyResultTV({ s }) {
  const r = s.round, p = r.party, P = byId(s), rows = [...r.results].sort((a, b) => a.rank - b.rank), win = rows.filter(a => a.rank === 1);
  useEffect(() => { if (win.length) sounds.reveal(); else sounds.nobody(); }, [r.id]);
  return html`<div class="tv-main"><${RoundTable} s=${s} /><div class="tv-title small">${tt(p.game === 'light' && p.done.length ? 'First at the finish!' : p.game === 'light' && /✗/.test(win[0]?.text) ? 'The farthest of all!' : 'Last one standing!')}</div>
    <div class="aw-who hl-win">${win.slice(0, 6).map(a => html`<div class="spot" key=${a.playerId}><${Avatar} p=${P[a.playerId]} size=${win.length > 3 ? 90 : 170} ring="var(--gold)" /><div class="spot-name">${P[a.playerId]?.name}</div></div>`)}</div>
    ${p.game === 'light' && rows.length > 1 && html`<div class=${'tv-rows c' + (rows.length > 6 ? 2 : 1)}>${rows.map((a, i) => html`<div class=${'trow pts' + (a.text === '🏁' ? ' ok' : '')} key=${a.playerId} style=${`animation-delay:${Math.min(i * 0.05, 0.6)}s`}><span class="n">${a.rank}</span><${Avatar} p=${P[a.playerId]} size=${44} /><span class="nm">${P[a.playerId]?.name}</span><span class="tx">${a.text}</span></div>`)}</div>`}</div>`;
}

// ---------- phones ----------
function ChairsPad({ s }) {
  useTick(120); const r = s.round, p = r.party, me = s.me.id, P = byId(s), w = wait(s), inn = p.alive.includes(me), [err, setErr] = useState(''), [mine, setMine] = useState(false), t0 = useRef(0);
  useEffect(() => { setErr(''); setMine(false); if (inn && p.stage === 'grab') vibrate(60); if (p.stage === 'show' && p.lastOut.includes(me)) vibrate(300); }, [p.stage, p.stop]);
  if (p.mode === 'live') return html`<div class="card center"><div class="ph-chair"><${Chair} /></div><h2>${tt('For real, in the room!')}</h2><p class="muted">${tt('Put your phone away and listen to the music.')}</p></div>`;
  if (!inn && !p.lastOut.includes(me)) return html`<${OutCard} s=${s} p=${p} />`;
  const seats = p.seats || [], seat = seats.indexOf(me), held = p.stage === 'grab' && p.early && at(s) < p.from + p.earlyMs;
  // The same places from the first second to the last: outlines while the music plays, then chairs appear in some of them. They fill the phone, and they stand somewhere else on every phone.
  const k = seats.length || p.chairs, cols = k < 4 ? 2 : 3, all = Math.max(cols * 3, Math.ceil((k + 1) / cols) * cols), rnd = rand(me + p.stop), cells = Array.from({ length: all }, (_, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(x => x[1]);
  const tap = async i => { if (seat >= 0 || (mine && Date.now() - t0.current < 400)) return; t0.current = Date.now(); vibrate(15); try { const x = await send({ seat: i }); setErr(x?.status === 'taken' ? 'Taken! Quick, another one!' : ''); if (x?.status === 'sitting') setMine(true); } catch (e) { setErr(e.message); } };
  const music = w > 0 || p.stage === 'music', early = () => { if (w || p.stage !== 'music') return; vibrate(200); send({ seat: 0 }).catch(() => {}); };
  if (!music && p.stage !== 'grab') return html`<div>${inn && p.lastOut.length > 0 && html`<div class="ph-chair sat"><${Chair} /><${Avatar} p=${P[me]} size=${64} /></div>`}<div class=${'result pop ' + (inn ? 'good' : 'bad')}>${inn ? tt(p.lastOut.length ? 'You have a chair!' : 'Nobody sat down. Once more!') : tt('No chair for you. You are out!')}</div></div>`;
  return html`<${FullPad} className=${(music && p.early) || held ? 'early' : ''} onPointerDown=${early}>
    <div class="chair-msg">${w > 0 ? html`<b class="n">${Math.ceil(w / 1000)}</b>` : music ? html`<span class="notes"><i>♪</i><i>♫</i><i>♪</i></span><div><b>${p.early ? tt('Too early! You start later now.') : tt('Listen … do not tap yet!')}</b><small>${p.alive.length} ${tt('players')} · ${p.chairs} ${tt(p.chairs === 1 ? 'chair' : 'chairs')}</small></div>` : html`<b>${seat >= 0 ? tt('You have a chair!') : held ? tt('Too early! You start later now.') : err ? tt(err) : tt('Tap a free chair!')}</b>`}</div>
    <div class=${'chair-grid' + (held ? ' held' : '')} style=${`--c:${cols};--r:${all / cols}`}>${Array.from({ length: all }, (_, c) => { const i = music ? -1 : cells.indexOf(c), x = i >= 0 ? seats[i] : null; return i < 0 ? html`<span key=${c} class="place">${music && html`<${Chair} className="line" />`}</span>` : html`<button type="button" key=${c} class=${x ? 'taken' : ''} disabled=${!!x || held || seat >= 0} onPointerDown=${() => tap(i)}><${Chair} />${x && html`<${Avatar} p=${P[x]} size=${56} />`}</button>`; })}</div><//>`;
}
// As high as the screen below the name: nobody has to scroll, whatever the phone
function FullPad({ children, className, onPointerDown }) {
  const box = useRef(null);
  useEffect(() => { scrollTo(0, 0); const fit = () => { const e = box.current; if (e) e.style.height = Math.max(300, innerHeight - e.getBoundingClientRect().top - scrollY - 12) + 'px'; }; fit(); const t = setInterval(fit, 700); addEventListener('resize', fit); return () => { clearInterval(t); removeEventListener('resize', fit); }; }, []);
  return html`<div ref=${box} class=${'chair-pad ' + className} onPointerDown=${onPointerDown}>${children}</div>`;
}
function OutCard({ s, p, title }) { return html`<div class="card center"><div class="result bad">${title || tt('You are out')}</div><p class="muted">${tt('Watch who lasts the longest!')}</p><p class="small muted">${p.alive.length} ${tt('still in')}</p></div>`; }

function LightPad({ s }) {
  useTick(150); const p = s.round.party, me = s.me.id, w = wait(s), inn = p.alive.includes(me), there = p.done.includes(me), can = !w && inn && !there && s.phase === 'playing' && p.stage !== 'over', [on, setOn] = useState(false), ref = useRef(false);
  const set = v => { if (ref.current === v) return; ref.current = v; setOn(v); if (v) vibrate(15); send({ hold: v }).catch(() => {}); };
  useEffect(() => { const off = () => set(false); addEventListener('blur', off); addEventListener('pagehide', off); document.addEventListener('visibilitychange', off); addEventListener('pointerup', off); addEventListener('pointercancel', off); return () => { off(); removeEventListener('blur', off); removeEventListener('pagehide', off); document.removeEventListener('visibilitychange', off); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; }, []);
  useEffect(() => { if (!can) set(false); }, [can]);
  useEffect(() => { if (!inn) vibrate(350); }, [inn]);
  if (there) return html`<div class="result pop good">${tt('You made it!')} 🏁</div>`;
  if (!inn) return html`<${OutCard} s=${s} p=${p} title=${tt('He saw you! You are out.')} />`;
  return html`<div class="card tv-only"><span>📺</span><b>${screenText('Watch the butler on the TV!')}</b></div>
    <button type="button" class=${'run-pad' + (on ? ' on' : '')} disabled=${!can} onContextMenu=${e => e.preventDefault()} onPointerDown=${e => { e.preventDefault(); if (can) set(true); }}><b>${w ? Math.ceil(w / 1000) : on ? tt('Running!') : tt('Hold to run')}</b><small>${on ? tt('Let go when he turns around') : tt('The longer you hold, the faster you get')}</small></button>`;
}

function CrocPad({ s }) {
  useTick(150); const p = s.round.party, me = s.me.id, P = byId(s), w = wait(s), my = p.turn === me && p.stage === 'pick' && !w, inn = p.alive.includes(me), n = p.down?.length || 0, [err, setErr] = useState(''), [hit, setHit] = useState(null);
  useEffect(() => { setHit(null); setErr(''); if (my) vibrate([60, 60, 60]); }, [my, p.jaw]); useEffect(() => { if (p.stage === 'snap' && p.lastOut.includes(me)) vibrate([400, 80, 400]); }, [p.stage]);
  if (!inn && !(p.stage === 'snap' && p.lastOut.includes(me))) return html`<${OutCard} s=${s} p=${p} />`;
  if (p.stage === 'snap') return html`<div class=${'result pop ' + (inn ? 'neutral' : 'bad')}>${inn ? html`${names(p.lastOut, P)} ${tt('is out!')}` : tt('Snap! That was the bad tooth. You are out!')}</div>${inn && html`<p class="center muted">${p.alive.length} ${tt('still in')}</p>`}`;
  // the jaw from above: down the left side, round the front, up the right side, in the same order as on the TV from left to right
  const spots = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, L = 300, A = Math.PI * 118, all = 2 * L + A, d = t * all; if (d < L) return [44, 40 + d, -90]; if (d > L + A) return [276, 40 + (all - d), 90]; const a = Math.PI - (d - L) / 118; return [160 + Math.cos(a) * 116, 340 + Math.sin(a) * 104, 90 - a * 180 / Math.PI - 0]; }), size = Math.min(62, 900 / n);
  const press = async i => { if (!my || p.down[i] || hit !== null) return; setHit(i); vibrate(25); try { await send({ tooth: i }); } catch (e) { setErr(e.message); setHit(null); } };
  return html`<div class=${'card center croc-ph' + (my ? ' my' : '')}><div class="mid">${w ? Math.ceil(w / 1000) : my ? tt('Your turn! Press a tooth') : p.turn === me ? tt('Oh, oh …') : html`<span>${tt('Next:')}</span> ${P[p.turn]?.name || ''}`}</div>${my ? html`<${Left} s=${s} />` : html`<p class="small muted">${p.alive.length} ${tt('still in')}</p>`}
    <svg class="jaw" viewBox="0 0 320 480"><path class="c-skin" d="M8 20Q6 4 30 6H70Q84 8 84 24V330Q90 398 160 400Q230 398 236 330V24Q236 8 250 6H290Q314 4 312 20V340Q306 470 160 474Q14 470 8 340z" /><path class="c-throat" d="M84 10H236V330Q230 398 160 400Q90 398 84 330z" /><path class="c-tongue" d="M112 60Q160 30 208 60V310Q204 366 160 368Q116 366 112 310z" />
      ${spots.map(([x, y], i) => html`<g key=${p.jaw + '-' + i} class=${'jt' + (p.down[i] || hit === i ? ' down' : '')} onPointerDown=${() => press(i)}><circle cx=${x} cy=${y} r=${Math.max(26, size / 2)} fill="transparent" /><ellipse cx=${x} cy=${y} rx=${Math.min(24, size * .4)} ry=${Math.min(24, size * .4)} /><ellipse class="tip" cx=${x} cy=${y - 3} rx=${Math.min(11, size * .19)} ry=${Math.min(11, size * .19)} /></g>`)}</svg>${err && html`<div class="err">${tt(err)}</div>`}</div>`;
}
export function PartyPad({ s }) {
  const p = s.round.party; if (!p.all.includes(s.me.id) && p.all.length) return html`<${OutCard} s=${s} p=${p} />`;
  return p.game === 'chairs' ? html`<${ChairsPad} s=${s} />` : p.game === 'light' ? html`<${LightPad} key=${s.round.id} s=${s} />` : html`<${CrocPad} s=${s} />`;
}
export function PartyResult({ s }) {
  const m = (s.round.results || []).find(x => x.playerId === s.me.id), top = m?.rank === 1;
  useEffect(() => { vibrate(top ? [50, 50, 50, 50, 120] : m ? 80 : 0); }, [s.round.id]);
  return html`<div class="card center"><div class=${'result pop ' + (!m ? 'neutral' : top ? 'good' : 'neutral')}>${!m ? tt('You were not in this round') : top ? tt('You won!') + ' 👑' : html`<span>${tt('Place')}</span> ${m.rank}`}</div>${top && html`<${Confetti} power=${1} />`}${m && html`<p class="mid mt">+${fmtPts(m.points || 0)} <span>points</span></p>`}</div>`;
}

// ---------- host ----------
export function PartyAsk({ s, act }) {
  const p = s.round.party; if (p.game !== 'chairs') return null; const set = mode => act('party.mode', { mode });
  return html`<div class="pt-ask"><b>🪑 <span>${tt('How do you want to play?')}</span></b><div class="grid2 mt"><button class=${p.mode === 'phone' ? '' : 'sec'} aria-pressed=${p.mode === 'phone'} onClick=${() => set('phone')}>📱 <span>${tt('On the phones')}</span></button><button class=${p.mode === 'live' ? '' : 'sec'} aria-pressed=${p.mode === 'live'} onClick=${() => set('live')}>🪑 <span>${tt('For real, with chairs')}</span></button></div>
    <p class="small muted">${p.mode === 'live' ? tt('The TV plays the music and stops it by chance after 10 to 30 seconds. When a chair is gone, tap for the next song. At the end you enter who came first to last.') : p.mode === 'phone' ? tt('When the music stops, chairs appear on the phones. Whoever gets none is out.') : tt('Choose first, then you can start.')}</p>
    <p class="small muted">🎵 ${p.songs ? html`<b>${p.songs}</b> <span>${tt('songs in the folder “Musical chairs music”')}</span>` : tt('The folder “Musical chairs music” is empty: the built-in piano music plays.')}</p></div>`;
}
export function PartyHost({ s, act }) {
  useTick(500); const p = s.round.party, P = byId(s), [order, setOrder] = useState([]), open = ['playing', 'paused'].includes(s.phase); useEffect(() => setOrder([]), [s.round.id]);
  if (p.mode !== 'live') return html`<p class="small"><b>${p.alive.length}</b> <span>${tt('still in')}</span>${p.game === 'croc' && open && p.turn ? html` · <b>${P[p.turn]?.name}</b>` : ''}</p>${s.displays === 0 && html`<div class="banner">📺 ${tt('This game needs a big screen: a TV, or this page on a laptop.')}</div>`}`;
  if (!open) return null; const tap = id => setOrder(o => (o.includes(id) ? o.filter(x => x !== id) : [...o, id]));
  return html`<div class="pt-rank"><b>${p.stage === 'music' ? '🎵 ' + tt('The music is playing …') : '✋ ' + tt('Stopped! Take a chair away.')}</b><h3 class="mt">${tt('Who came first, second, third …?')}</h3><p class="small muted">${tt('Tap the names: the winner first, the first one out last. Tap again to undo.')}</p>
    <div class="rank-grid">${s.players.map(x => { const i = order.indexOf(x.id); return html`<button type="button" key=${x.id} class=${i >= 0 ? '' : 'sec'} onClick=${() => tap(x.id)}><i>${i >= 0 ? i + 1 : ''}</i><${Avatar} p=${x} size=${30} /><span>${x.name}</span></button>`; })}</div>
    ${order.length > 0 && order.length < s.players.length && html`<p class="small muted">${s.players.length - order.length} ${tt('without a place. They get no points.')}</p>`}
    <button class="block good mt" disabled=${order.length < 2} onClick=${() => act('party.rank', { order }, 'Saved')}>✔ ${tt('Save the places and finish')}</button></div>`;
}
