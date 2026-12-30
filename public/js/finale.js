// Last one standing, the end of the evening: pedestals on the TV, four answers on the phones, the start on the host's screen. The rules are in lib/finale.js.
import { html, rpc, useState, useEffect, useRef, useTick, now, Avatar, tt, vibrate, sounds, Confetti, Shape, optStyle, optClass, getLang } from './lib.js';
import { Stage, Rise } from './pedestals.js';

const T3 = (en, de, sv) => ({ de, sv })[getLang()] || en;
export const NAME = () => T3('Last one standing', 'Wer bleibt stehen?', 'Sist kvar');
// The winners' round: a team has won, and now its members play against each other
export const DUEL = () => T3('Winner of the winners', 'Sieger der Sieger', 'Vinnarnas vinnare');
const TEASE = () => T3("But who's the winner of the winners?", 'Aber wer ist der Sieger der Sieger?', 'Men vem är vinnarnas vinnare?');
const ONLY = () => T3('Only the winning team answers.', 'Nur das Gewinnerteam antwortet.', 'Bara det vinnande laget svarar.');
const DID = () => T3('The more you did for the win, the higher you stand.', 'Je mehr du zum Sieg beigetragen hast, desto höher stehst du.', 'Ju mer du bidrog till vinsten, desto högre står du.');
const toGo = f => Math.max(1, Math.ceil((f.goAt - (f.pausedAt || now())) / 1000));
const WINS = f => (f.duel ? T3('is the winner of the winners!', 'ist Sieger der Sieger!', 'är vinnarnas vinnare!') : T3('wins the evening!', 'gewinnt den Abend!', 'vinner kvällen!'));
const RULES = f => [
  ['⬇️', T3('Your points are the height of your pedestal. While a question runs, it sinks until you (or your whole team) have answered. Every 3 questions it gets faster.', 'Eure Punkte sind die Höhe eures Podests. Solange eine Frage läuft, sinkt es, bis ihr (oder euer ganzes Team) geantwortet habt. Alle 3 Fragen wird es schneller.', 'Era poäng är höjden på er pelare. Medan en fråga är igång sjunker den tills ni (eller hela laget) har svarat. Var tredje fråga går det snabbare.')],
  ['⚡', T3('First right answer: +3 seconds. Second: +2. Third: +1. Everybody else who is right just stops. Wrong: −3.', 'Erste richtige Antwort: +3 Sekunden. Zweite: +2. Dritte: +1. Wer sonst richtig liegt, bleibt nur stehen. Falsch: −3.', 'Första rätta svaret: +3 sekunder. Andra: +2. Tredje: +1. Alla andra som har rätt stannar bara. Fel: −3.')],
  f.ents.some(e => e.n > 1) ? ['👥', T3('Teams: a team is right when all of you are right, and wrong when all are wrong. Mixed = nothing happens.', 'Teams: Ein Team liegt richtig, wenn alle richtig liegen, und falsch, wenn alle falsch liegen. Gemischt = nichts passiert.', 'Lag: ett lag har rätt när alla har rätt, och fel när alla har fel. Blandat = inget händer.')] : ['☝️', T3('Your first tap counts. Nobody reads the question to you.', 'Der erste Tipp zählt. Niemand liest euch die Frage vor.', 'Första trycket räknas. Ingen läser frågan för er.')],
  ['👀', T3('After every question, look up at the TV: the right answer, and how high you still stand. Then 3, 2, 1, and the next question.', 'Schaut nach jeder Frage hoch zum TV: die richtige Antwort und wie hoch ihr noch steht. Dann 3, 2, 1 und die nächste Frage.', 'Titta upp på TV:n efter varje fråga: rätt svar och hur högt ni står. Sedan 3, 2, 1 och nästa fråga.')],
  ['👑', T3('Whoever touches the floor is out. The last one standing wins the evening.', 'Wer den Boden berührt, ist raus. Wer zuletzt steht, gewinnt den Abend.', 'Den som når golvet är ute. Den som står kvar sist vinner kvällen.')]
];
const ASK = () => T3('Ready for the real final?', 'Bereit für das echte Finale?', 'Redo för den riktiga finalen?');
const Rules = ({ f }) => html`<div class="fin-rules">${RULES(f).map(([i, t]) => html`<div key=${i}><span>${i}</span><p>${t}</p></div>`)}</div>`;

// What is left of a pedestal right now, in ms. After the answer is shown it first stays where it was, then it jumps.
const level = (f, e, moved) => { if (f.stage === 'show') return moved ? e.ms : e.from ?? e.ms; if (e.out || f.stage !== 'ask') return e.ms; const t = f.pausedAt || now(); return Math.max(0, e.ms - Math.max(0, Math.min(e.at ?? t, t, f.endAt) - f.askAt) * f.rate); };
const secs = ms => Math.ceil(ms / 1000);
function useMoved(f) { const [m, set] = useState(''); useEffect(() => { if (f.stage !== 'show') return; const t = setTimeout(() => set(f.id), 1900); return () => clearTimeout(t); }, [f.id, f.stage]); return m === f.id; }
const left = f => Math.max(0, f.endAt - Math.max(f.askAt, f.pausedAt || now()));

const isOut = (f, e, moved) => !!e.out && (f.stage !== 'show' || moved || e.from === undefined || e.from === null || e.from <= 0);
const Pedestals = ({ f, moved, className }) => html`<${Stage} f=${f} moved=${moved} className=${className} level=${e => level(f, e, moved)} falls=${e => isOut(f, e, moved)} />`;
const PLACE = n => T3(`${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : n > 20 && n % 10 === 1 ? 'st' : 'th'} place`, `Platz ${n}`, `Plats ${n}`), OUT = () => T3('is out!', 'ist raus!', 'är ute!'), PAIR = () => T3('Only two are left!', 'Nur noch zwei!', 'Bara två kvar!');
// Goodbye to whoever is out, between the answer and the next question
function Bye({ f }) {
  const L = f.ents.filter(e => e.out?.q === f.q), size = Math.round(innerHeight * (L.length > 3 ? 0.17 : 0.3));
  return html`<div class="tv-main fin fin-bye"><div class="row">${L.map(e => html`<div key=${e.id} class="bye-one"><${Avatar} p=${e} size=${size} ring="#ff5b4b" /><b>${e.name}</b>${L.length > 1 && e.out.place ? html`<span class="muted" style="font-size:.8em">${PLACE(e.out.place)}</span>` : ''}</div>`)}</div><div class="tv-title">${L.length === 1 ? `${L[0].name} ${OUT()}` : T3('They are out!', 'Sie sind raus!', 'De är ute!')}</div>${L.length === 1 && L[0].out.place && html`<div class="tv-sub">${PLACE(L[0].out.place)}</div>`}</div>`;
}

export function FinaleTV({ s }) {
  useTick(70); const f = s.finale, moved = useMoved(f), c3 = f.stage === 'count' ? Math.ceil((f.askAt - (f.pausedAt || now())) / 1000) : 0, n = f.stage === 'ask' ? Math.ceil(left(f) / 1000) : 0;
  useEffect(() => { if (n > 0 && n <= 5 && !f.pausedAt) sounds.tick(n === 1); }, [n]);
  useEffect(() => { if (c3 > 0 && c3 <= 3 && !f.pausedAt) sounds.tick(c3 === 1); }, [c3]);
  const fell = f.ents.filter(e => e.out?.q === f.q).length; useEffect(() => { if (fell && (f.stage !== 'show' || moved)) sounds.fall(); }, [fell, f.stage === 'show' && moved]);
  useEffect(() => { if (moved && f.stage === 'show' && f.ents.some(e => e.change > 0)) sounds.climb(); }, [moved]);
  const c10 = f.stage === 'tease' ? toGo(f) : 0; useEffect(() => { if (c10 > 0 && c10 <= 10 && !f.pausedAt) sounds.tick(c10 === 1); }, [c10]);
  if (f.stage === 'tease') return html`<div class="tv-main fin"><div class="fin-head fin-who"><div class="tv-title fin-tease">${TEASE()}</div><div class="tv-sub">${ONLY()}</div><div class="tv-title fin-count">${c10}</div></div><${Pedestals} f=${f} className="small" /></div>`;
  if (f.stage === 'offer') return html`<div class="tv-main"><div class="trophy bounce">👑</div><div class="tv-title">${ASK()}</div><div class="tv-sub">${T3('All games are played.', 'Alle Spiele sind gespielt.', 'Alla spel är spelade.')}</div></div>`;
  if (f.stage === 'intro') return html`<div class="tv-main fin fin-intro"><div class="tv-sub">${T3('The finale', 'Das Finale', 'Finalen')}</div><div class="tv-title">${NAME()}</div><${Rules} f=${f} /><${Pedestals} f=${f} className="small" /></div>`;
  if (f.stage === 'count' && f.news) return html`<div class="tv-main fin"><div class="fin-head"><div class="tv-title fin-tease">${PAIR()}</div><div class="fin-vs">${f.ents.filter(e => !e.out).map((e, i) => html`${i ? html`<i>⚡</i>` : ''}<b>${e.name}</b>`)}</div></div><${Pedestals} f=${f} /></div>`;
  if (f.stage === 'count') { const c = Math.ceil((f.askAt - (f.pausedAt || now())) / 1000); return html`<div class="tv-main fin"><div class="fin-head"><div class="tv-title fin-count">${c > 0 ? c : ''}</div></div><${Pedestals} f=${f} /></div>`; }
  if (f.stage === 'over') { const w = f.ents.filter(e => !e.out); return html`<div class="tv-main fin fin-over"><${Confetti} power=${3} /><div class="tv-title">${w.map(e => e.name).join(' & ')}</div><div class="tv-sub">${WINS(f)}</div><${Rise} winners=${w} /></div>`; }
  if (f.byeAt && (f.pausedAt || now()) >= f.byeAt) return html`<${Bye} f=${f} />`;
  const r = { options: f.options };
  if (f.stage === 'show') return html`<div class="tv-main fin"><div class="fin-head fin-right" key=${f.id + 's'}><div class="tv-sub">${f.prompt}</div><div class="fin-answer">✓ ${f.options[f.right]}</div></div><${Pedestals} f=${f} moved=${moved} /></div>`;
  return html`<div class="tv-main fin"><div class="fin-head" key=${f.id}><div class="fin-ask"><div class=${'tv-prompt ask' + (f.prompt.length > 80 ? ' long' : ' mid')}>${f.prompt}</div><div class=${'fin-clock' + (f.stage === 'ask' ? n <= 5 ? ' low' : '' : ' off')} role="timer" style=${`--p:${left(f) / f.limit * 360}deg`}><b>${n}</b></div></div>
    <div class="tv-opts">${f.options.map((o, i) => html`<div key=${i} style=${optStyle(r, i)}><span class="grow"><${Shape} i=${i} /> <span class="ot">${o}</span></span></div>`)}</div></div>
    <${Pedestals} f=${f} moved=${moved} /></div>`;
}

export function FinalePad({ s }) {
  useTick(100); const f = s.finale, m = f.mine || {}, e = f.ents.find(x => x.id === m.id), moved = useMoved(f), [sent, setSent] = useState(null), [err, setErr] = useState(''), out = !!e?.out && (f.stage !== 'show' || moved || e.out.q < f.q), was = useRef(false);
  useEffect(() => { setSent(null); setErr(''); }, [f.id]);
  useEffect(() => { if (out && !was.current) vibrate([200, 80, 300]); was.current = out; }, [out]);
  useEffect(() => { if (f.stage === 'ask') vibrate(25); }, [f.id, f.stage === 'ask']);
  // Below ten seconds the phone beats like a heart, faster and faster (iPhones cannot vibrate, there it only pulses)
  const beat = f.stage === 'ask' && e && !e.at && !out && !f.pausedAt ? level(f, e, moved) : 0, hot = beat > 0 && beat < 10000, pace = !hot ? 0 : beat < 3000 ? 450 : beat < 6000 ? 700 : 950;
  useEffect(() => { if (!pace) return; const go = () => vibrate([45, 70, 45]); go(); const t = setInterval(go, pace); return () => clearInterval(t); }, [pace]);
  const pick = m.pick ?? sent, tap = async i => { if (pick !== null && pick !== undefined) return; setSent(i); vibrate(30); try { await rpc('answer', { optionIndex: i, roundId: f.id }); } catch (x) { setSent(null); setErr(x.message); } };
  if (f.stage === 'offer') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${ASK()}</h2></div>`;
  if (f.stage === 'intro') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${NAME()}</h2><${Rules} f=${f} />${e && html`<p class="muted">${T3('Your time', 'Deine Zeit', 'Din tid')}: <b>${secs(e.ms)} s</b></p>`}</div>`;
  if (f.stage === 'tease') return html`<div class="card center"><h2>${TEASE()}</h2><p class="muted">${ONLY()}</p><div class="countdown">${toGo(f)}</div>${e && html`<p><b>${T3('You are in! Read fast, answer fast.', 'Du bist dabei! Lies schnell, antworte schnell.', 'Du är med! Läs snabbt, svara snabbt.')}</b></p><p class="muted">${T3('Your time', 'Deine Zeit', 'Din tid')}: <b>${secs(e.ms)} s</b></p><p class="small muted">${DID()}</p>`}</div>`;
  if (f.stage === 'over') { const w = f.ents.filter(x => !x.out), me = w.some(x => x.id === m.id); return html`<div class="card center">${me && html`<${Confetti} power=${2} />`}<div style="font-size:64px">👑</div><h2>${me ? f.duel ? T3('You are the winner of the winners!', 'Du bist Sieger der Sieger!', 'Du är vinnarnas vinnare!') : T3('You win the evening!', 'Du gewinnst den Abend!', 'Du vinner kvällen!') : w.map(x => x.name).join(' & ')}</h2>${!me && html`<p class="muted">${WINS(f)}</p>`}</div>`; }
  if (f.stage === 'count') return html`<div class="card center">${f.news && html`<h2>${PAIR()}</h2>`}<div class="countdown">${Math.max(1, Math.ceil((f.askAt - (f.pausedAt || now())) / 1000))}</div></div>`;
  const ms = e && !out ? level(f, e, moved) : 0, show = f.stage === 'show', r = { options: f.options };
  if (show) { const none = pick === null || pick === undefined, good = pick === f.right, d = e && !out && e.change ? `${e.change > 0 ? '+' : '−'}${Math.abs(e.change / 1000)} s` : '';
    return html`<div class="fin-ph">${f.pausedAt ? html`<div class="banner center">⏸ ${T3('Paused. It goes on in a moment.', 'Pausiert. Gleich geht es weiter.', 'Pausat. Det fortsätter strax.')}</div>` : ''}<div class="card center fin-look"><div class="look-tv">📺</div><h2>${T3('Look up!', 'Schau hoch!', 'Titta upp!')}</h2>
      <div class=${'result mt ' + (none ? 'neutral' : good ? 'good' : 'bad')}>${none ? T3('No answer', 'Keine Antwort', 'Inget svar') : good ? T3('Right ✓', 'Richtig ✓', 'Rätt ✓') : T3('Wrong ✗', 'Falsch ✗', 'Fel ✗')}</div>${d ? html`<div class="fin-gain">${d}</div>` : e && !out && !none ? html`<p class="muted">${e.of > 1 ? T3('Your team just stops', 'Euer Team bleibt nur stehen', 'Ert lag stannar bara') : good ? T3('You just stop', 'Du bleibst nur stehen', 'Du stannar bara') : ''}</p>` : ''}
      <p class="muted">${T3('The right answer', 'Die richtige Antwort', 'Rätt svar')}</p><h3>${f.options[f.right]}</h3>${e && !out ? html`<div class=${'fin-me' + (ms < 10000 ? ' low' : '')}><div><i style=${`width:${Math.min(100, ms / f.cap * 100)}%`}></i></div><b>${secs(ms)} s</b></div>` : ''}</div></div>`; }
  return html`<div class=${'fin-ph' + (hot ? ' hot' : '')} style=${hot ? `--beat:${pace}ms` : ''}>${f.pausedAt ? html`<div class="banner center">⏸ ${T3('Paused. It goes on in a moment.', 'Pausiert. Gleich geht es weiter.', 'Pausat. Det fortsätter strax.')}</div>` : ''}${e && !out ? html`<div class=${'fin-me' + (ms < 10000 ? ' low' : '')}><div><i style=${`width:${Math.min(100, ms / f.cap * 100)}%`}></i></div><b>${secs(ms)} s</b></div>` : html`<div class="banner center">${e ? (e.out?.place ? PLACE(e.out.place) + '. ' : '') + T3('You are out. Play on for fun!', 'Du bist raus. Spiel zum Spaß weiter!', 'Du är ute. Spela vidare för skojs skull!') : f.duel ? ONLY() : T3('You are watching. Play along for fun!', 'Du schaust zu. Spiel zum Spaß mit!', 'Du tittar på. Spela med för skojs skull!')}</div>`}
    <div class="card tight"><h2 class="q" style="margin:0">${f.prompt}</h2></div>
    <div class=${'answers' + optClass(r)}>${f.options.map((o, i) => html`<button key=${i} style=${optStyle(r, i)} class=${pick === i ? 'picked' : ''} disabled=${!!f.pausedAt || (!!f.duel && !e) || (pick !== null && pick !== undefined)} onClick=${() => tap(i)}><span><${Shape} i=${i} /></span><em>${o}</em></button>`)}</div>
    ${pick !== null && pick !== undefined ? html`<div class="result neutral mt">${m.wait?.length ? `${T3('You are still sinking! Waiting for', 'Ihr sinkt noch! Es fehlt', 'Ni sjunker fortfarande! Väntar på')} ${m.wait.join(', ')}` : T3('Answer locked ✓ Look up!', 'Antwort steht ✓ Schau hoch!', 'Svaret är låst ✓ Titta upp!')}</div>` : ''}
    ${err && html`<div class="err center">${tt(err)}</div>`}</div>`;
}

// The final table after the winners' round
export const Crown = ({ c, size = 0 }) => (c ? html`<div class="fin-crown">👑 <span>${DUEL()}:</span> ${size ? html`<${Avatar} p=${c} size=${size} ring=${c.color} />` : ''} <b>${c.name}</b></div>` : null);

// ---- the host ----
export function finaleAction(s, act) {
  const f = s.finale, go = (label, op, cls = 'good') => ({ label, cls, run: () => act(op) });
  if (f.stage === 'offer') return { two: [go(T3('No', 'Nein', 'Nej'), 'finale.skip', 'sec'), go('👑 ' + T3('Yes', 'Ja', 'Ja'), 'finale.yes')] };
  if (f.stage === 'intro') return go('▶ ' + T3('Start the finale', 'Finale starten', 'Starta finalen'), 'finale.start');
  if (f.stage === 'over') return f.test ? go('✔ ' + T3('Test done', 'Test beenden', 'Testet är klart'), 'finale.skip') : f.duel ? go('📋 ' + T3('To the final table', 'Zur Schlusstabelle', 'Till sluttabellen'), 'finale.skip') : go('🏆 ' + T3('To the awards and the final table', 'Zu den Auszeichnungen und der Schlusstabelle', 'Till utmärkelserna och sluttabellen'), 'evening.next');
  return f.pausedAt ? go('▶ ' + tt('Resume'), 'finale.resume') : go('⏸ ' + tt('Pause'), 'finale.pause', 'warn');
}
// The test: how long should it be? The estimate comes from finales played by test players.
const ABOUT = v => Math.round((0.9 + v * 0.024) * 2) / 2;
function Length({ f, act }) {
  const [v, set] = useState(Math.round(f.top / 1000)), name = T3('Time of the leader', 'Zeit des Ersten', 'Ledarens tid'), n = getLang() === 'en' ? ABOUT(v) : String(ABOUT(v)).replace('.', ',');
  return html`<label class="mt">${name}: <b>${v} s</b> · ${T3(`about ${n} min`, `etwa ${n} Min.`, `cirka ${n} min`)}<input type="range" min="20" max="180" step="5" value=${v} aria-label=${name} onInput=${e => set(Number(e.target.value))} onChange=${e => act('finale.length', { sec: Number(e.target.value) })} /></label>`;
}
export function FinaleHost({ s, act }) {
  useTick(200); const f = s.finale, moved = useMoved(f), run = !['intro', 'over'].includes(f.stage);
  if (f.stage === 'offer') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${ASK()}</h2><p><b>${T3('Yes', 'Ja', 'Ja')}:</b> ${T3('the points become time, and the last one standing wins the evening.', 'Die Punkte werden zu Zeit, und wer zuletzt steht, gewinnt den Abend.', 'poängen blir tid, och den som står kvar sist vinner kvällen.')}</p><p><b>${T3('No', 'Nein', 'Nej')}:</b> ${T3('the points decide, and the awards start right away.', 'Die Punkte entscheiden, und die Siegerehrung beginnt sofort.', 'poängen avgör, och prisutdelningen börjar direkt.')}</p>${s.canBack && html`<button class="block ghost mt" onClick=${() => act('step.back', {}, 'Went back one step')}>◀ ${tt('Back one step (undo)')}</button>`}</div>`;
  return html`<div class="card"><div class="row"><h3 class="grow mb0">👑 ${f.duel ? DUEL() : NAME()}</h3>${f.test && html`<span class="pill warn">${T3('Test', 'Test', 'Test')}</span>`}${run && f.q > 0 && html`<span class="pill acc">${T3('Question', 'Frage', 'Fråga')} ${f.q}</span>`}</div>
    ${f.stage === 'intro' && html`${f.test && html`<p class="small muted">${T3('A test with made-up points. Nothing of it is saved.', 'Ein Test mit erfundenen Punkten. Nichts davon wird gespeichert.', 'Ett test med påhittade poäng. Inget sparas.')}</p>`}<${Rules} f=${f} />
      ${f.top && html`<${Length} f=${f} act=${act} />`}`}
    ${f.stage === 'tease' && html`<p><b>${TEASE()}</b></p><p class="mid center">${toGo(f)}</p>`}
    ${f.stage === 'intro' && s.settings.narrator !== 'off' && html`<button class="block sec mt" onClick=${() => act('narrator.again')}>🎙 <span>${tt('Read the rules aloud again')}</span></button>`}
    ${f.stage === 'intro' && f.test && html`<button class="block sec mt" onClick=${() => act('finale.testDuel')}>👑 ${T3("Test the winners' round", 'Siegerrunde testen', 'Testa vinnarrundan')}</button>`}
    ${run && f.prompt && html`<p>${f.prompt}</p>`}
    <div class="list mt">${f.ents.map(e => html`<div class="row" key=${e.id} style=${e.out ? 'opacity:.45' : ''}><${Avatar} p=${e} size=${30} ring=${e.color} /><span class="grow">${e.name}${e.team ? html` <small class="muted">${e.team}</small>` : ''}</span><b>${e.out ? T3('out', 'raus', 'ute') : secs(level(f, e, moved)) + ' s'}</b></div>`)}</div>
    ${s.canBack && html`<button class="block ghost mt" onClick=${() => act('step.back', {}, 'Went back one step')}>◀ ${tt('Back one step (undo)')}</button>`}
    ${f.stage !== 'over' && html`<button class="block ghost mt" onClick=${() => confirm(f.test ? T3('Stop the test?', 'Test abbrechen?', 'Avbryta testet?') : f.duel ? T3('Stop this round? Then the whole team wins.', 'Diese Runde abbrechen? Dann gewinnt das ganze Team.', 'Avbryta rundan? Då vinner hela laget.') : T3('Skip the finale? Then the points decide the evening.', 'Finale überspringen? Dann entscheiden die Punkte über den Abend.', 'Hoppa över finalen? Då avgör poängen kvällen.')) && act('finale.skip')}>${f.test ? T3('Stop the test', 'Test abbrechen', 'Avbryt testet') : f.duel ? T3('Stop this round', 'Runde abbrechen', 'Avbryt rundan') : T3('Skip the finale', 'Finale überspringen', 'Hoppa över finalen')}</button>`}</div>`;
}
// The way in for the owner of the game: five taps on the version number, then the password
export function VersionLine({ s, act, go }) {
  const n = useRef([]), [open, setOpen] = useState(false), [pass, setPass] = useState(''), tap = () => { const t = Date.now(); n.current = [...n.current.filter(x => t - x < 2500), t]; if (n.current.length >= 5) { n.current = []; setOpen(true); } };
  const send = async e => { e.preventDefault(); const r = await act('finale.test', { pass }); setPass(''); if (r) { setOpen(false); go('live'); } };
  return html`<div><p class="small muted center mt mb0" onClick=${tap}>Game Night v${s.info?.version || '?'}</p>${open && html`<form class="row gap mt" onSubmit=${send}><input type="password" inputmode="numeric" autocomplete="off" aria-label="Password" placeholder="••••" value=${pass} onInput=${e => setPass(e.target.value)} /><button class="sm">OK</button><button type="button" class="sm ghost" onClick=${() => { setOpen(false); setPass(''); }}>✕</button></form>`}</div>`;
}
