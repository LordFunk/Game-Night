// Last one standing, the end of the evening: pedestals on the TV, four answers on the phones, the start on the host's screen. The rules are in lib/finale.js.
import { html, rpc, useState, useEffect, useRef, useTick, now, Avatar, tt, vibrate, sounds, Confetti, Shape, optStyle, optClass, getLang } from './lib.js';

const T3 = (en, de, sv) => ({ de, sv })[getLang()] || en;
export const NAME = () => T3('Last one standing', 'Wer bleibt stehen?', 'Sist kvar');
// The winners' round: a team has won, and now its members play against each other
export const DUEL = () => T3('Winner of the winners', 'Sieger der Sieger', 'Vinnarnas vinnare');
const TEASE = () => T3('But I think we all want to know who the winner of the winners is!', 'Aber ich glaube, wir wollen alle wissen, wer der Sieger der Sieger ist!', 'Men jag tror att vi alla vill veta vem som är vinnarnas vinnare!');
const ALONE = f => T3(`${f.duel}: now it is everybody for themselves!`, `${f.duel}: Jetzt spielt jeder für sich!`, `${f.duel}: nu spelar alla för sig själva!`);
const DID = () => T3('The more you did for the win, the higher you stand.', 'Je mehr du zum Sieg beigetragen hast, desto höher stehst du.', 'Ju mer du bidrog till vinsten, desto högre står du.');
const toGo = f => Math.ceil((f.goAt - (f.pausedAt || now())) / 1000);   // more than 10: the sentence, then the seconds are counted
const WINS = f => (f.duel ? T3('is the winner of the winners!', 'ist Sieger der Sieger!', 'är vinnarnas vinnare!') : T3('wins the evening!', 'gewinnt den Abend!', 'vinner kvällen!'));
const RULES = f => [
  ['⬇️', T3('Your points are the height of your pedestal. While a question runs, it sinks until you (or your whole team) have answered.', 'Eure Punkte sind die Höhe eures Podests. Solange eine Frage läuft, sinkt es, bis ihr (oder euer ganzes Team) geantwortet habt.', 'Era poäng är höjden på er pelare. Medan en fråga är igång sjunker den tills ni (eller hela laget) har svarat.')],
  ['⚡', T3('A right answer lifts you up, a wrong one drops you. The faster you are, the less you sink.', 'Eine richtige Antwort hebt euch hoch, eine falsche lässt euch absacken. Je schneller ihr seid, desto weniger sinkt ihr.', 'Ett rätt svar lyfter er, ett fel svar sänker er. Ju snabbare ni är, desto mindre sjunker ni.')],
  f.ents.some(e => e.n > 1) ? ['👥', T3('Teams: all right = double plus. All wrong = double minus. One right, one wrong = nothing happens.', 'Teams: alle richtig = doppeltes Plus. Alle falsch = doppeltes Minus. Einer richtig, einer falsch = nichts passiert.', 'Lag: alla rätt = dubbelt plus. Alla fel = dubbelt minus. En rätt, en fel = inget händer.')] : ['☝️', T3('Your first tap counts. Nobody reads the question to you.', 'Der erste Tipp zählt. Niemand liest euch die Frage vor.', 'Första trycket räknas. Ingen läser frågan för er.')],
  ['👑', T3('Whoever touches the floor is out. The last one standing wins the evening.', 'Wer den Boden berührt, ist raus. Wer zuletzt steht, gewinnt den Abend.', 'Den som når golvet är ute. Den som står kvar sist vinner kvällen.')]
];
const ASK = () => T3('Ready for the real final?', 'Bereit für das echte Finale?', 'Redo för den riktiga finalen?');
const Rules = ({ f }) => html`<div class="fin-rules">${RULES(f).map(([i, t]) => html`<div key=${i}><span>${i}</span><p>${t}</p></div>`)}</div>`;

// What is left of a pedestal right now, in ms. After the answer is shown it first stays where it was, then it jumps.
const level = (f, e, moved) => { if (f.stage === 'show') return moved ? e.ms : e.from ?? e.ms; if (e.out || f.stage !== 'ask') return e.ms; const t = f.pausedAt || now(); return Math.max(0, e.ms - Math.max(0, Math.min(e.at ?? t, t, f.endAt) - f.askAt) * f.rate); };
const secs = ms => Math.ceil(ms / 1000);
function useMoved(f) { const [m, set] = useState(''); useEffect(() => { if (f.stage !== 'show') return; const t = setTimeout(() => set(f.id), 1300); return () => clearTimeout(t); }, [f.id, f.stage]); return m === f.id; }
const left = f => Math.max(0, f.endAt - Math.max(f.askAt, f.pausedAt || now()));

function Pedestals({ f, moved, className = '' }) {
  const list = f.ents.filter(e => !e.out || (e.out.q === f.q && f.stage !== 'over')), n = list.length, size = Math.round(innerHeight * (n > 10 ? 0.065 : n > 7 ? 0.08 : 0.1));
  return html`<div class=${'fin-stage ' + className + (n > 8 ? ' many' : '')} style=${`--n:${n}`}>${list.map(e => {
    const falls = !!e.out && (f.stage !== 'show' || moved || e.from === undefined || e.from === null || e.from <= 0), ms = falls ? 0 : level(f, e, moved), low = f.stage === 'ask' && ms < 10000 && !e.at, ch = f.stage === 'show' && moved ? e.change : 0;
    return html`<div key=${e.id} class=${'fin-p' + (falls ? ' fall' : '') + (low ? ' low' : '') + (e.at && f.stage === 'ask' ? ' set' : '') + (f.stage === 'show' && e.marks?.length && e.marks.every(Boolean) ? ' ok' : '')} style=${`--c:${e.color || 'var(--accent)'};--h:${Math.max(0, Math.min(1, ms / f.cap))}`}>
      <div class="fin-top">${ch ? html`<b class=${'fin-ch ' + (ch > 0 ? 'up' : 'down')}>${ch > 0 ? '▲' : '▼'} ${Math.abs(Math.round(ch / 1000))}</b>` : ''}<${Avatar} p=${e} size=${size} ring=${e.color} />${f.stage === 'show' && e.marks?.length ? html`<i class="fin-pick">${e.marks.map(x => (x ? '✓' : '✗')).join('')}</i>` : f.stage !== 'ask' ? '' : e.at ? html`<i class="fin-pick">✓</i>` : e.got ? html`<i class="fin-pick">${e.got}/${e.of}</i>` : ''}</div>
      <div class="fin-col"><b>${secs(ms)}</b></div><div class="fin-name">${e.name}</div></div>`; })}</div>`;
}

export function FinaleTV({ s }) {
  useTick(70); const f = s.finale, moved = useMoved(f), n = f.stage === 'ask' ? Math.ceil(left(f) / 1000) : 0;
  useEffect(() => { if (n > 0 && n <= 5 && !f.pausedAt) sounds.tick(n === 1); }, [n]);
  const fell = f.ents.filter(e => e.out?.q === f.q).length; useEffect(() => { if (fell && (f.stage !== 'show' || moved)) sounds.fall(); }, [fell, f.stage === 'show' && moved]);
  useEffect(() => { if (moved && f.stage === 'show' && f.ents.some(e => e.change > 0)) sounds.climb(); }, [moved]);
  const c10 = f.stage === 'tease' ? toGo(f) : 0; useEffect(() => { if (c10 > 0 && c10 <= 10 && !f.pausedAt) sounds.tick(c10 === 1); }, [c10]);
  if (f.stage === 'tease') return c10 > 10 ? html`<div class="tv-main" key="t1"><div class="trophy bounce">🤔</div><div class="tv-title fin-tease">${TEASE()}</div></div>`
    : html`<div class="tv-main fin" key="t2"><div class="fin-head"><div class="tv-sub">${ALONE(f)}<br />${DID()}</div><div class="tv-title fin-count">${Math.max(1, c10)}</div></div><${Pedestals} f=${f} /></div>`;
  if (f.stage === 'offer') return html`<div class="tv-main"><div class="trophy bounce">👑</div><div class="tv-title">${ASK()}</div><div class="tv-sub">${T3('All games are played.', 'Alle Spiele sind gespielt.', 'Alla spel är spelade.')}</div></div>`;
  if (f.stage === 'intro') return html`<div class="tv-main fin fin-intro"><div class="tv-sub">${T3('The finale', 'Das Finale', 'Finalen')}</div><div class="tv-title">${NAME()}</div><${Rules} f=${f} /><${Pedestals} f=${f} className="small" /></div>`;
  if (f.stage === 'count') { const c = Math.ceil((f.askAt - (f.pausedAt || now())) / 1000); return html`<div class="tv-main fin"><div class="fin-head"><div class="tv-title fin-count">${c > 0 ? c : ''}</div></div><${Pedestals} f=${f} /></div>`; }
  if (f.stage === 'over') { const w = f.ents.filter(e => !e.out); return html`<div class="tv-main fin fin-over"><${Confetti} power=${3} /><div class="trophy bounce">👑</div><div class="tv-sub">${f.duel ? f.duel : NAME()}</div><div class="tops">${w.map(e => html`<div class="spot-one" key=${e.id}><${Avatar} p=${e} size=${Math.round(innerHeight * 0.26)} ring=${e.color} /><div class="spot-name">${e.name}</div></div>`)}</div><div class="tv-sub">${WINS(f)}</div></div>`; }
  const r = { options: f.options };
  return html`<div class="tv-main fin"><div class="fin-head" key=${f.id}><div class="fin-ask"><div class=${'tv-prompt ask' + (f.prompt.length > 80 ? ' long' : ' mid')}>${f.prompt}</div><div class=${'fin-clock' + (f.stage === 'ask' ? n <= 5 ? ' low' : '' : ' off')} role="timer" style=${`--p:${left(f) / f.limit * 360}deg`}><b>${n}</b></div></div>
    <div class=${'tv-opts' + (f.stage === 'show' ? ' reveal' : '')}>${f.options.map((o, i) => html`<div key=${i} class=${f.stage === 'show' ? (i === f.right ? 'ok' : 'dim') : ''} style=${optStyle(r, i)}><span class="grow"><${Shape} i=${i} /> <span class="ot">${o}</span></span></div>`)}</div></div>
    <${Pedestals} f=${f} moved=${moved} /></div>`;
}

export function FinalePad({ s }) {
  useTick(100); const f = s.finale, m = f.mine || {}, e = f.ents.find(x => x.id === m.id), moved = useMoved(f), [sent, setSent] = useState(null), [err, setErr] = useState(''), out = !!e?.out && (f.stage !== 'show' || moved || e.out.q < f.q), was = useRef(false);
  useEffect(() => { setSent(null); setErr(''); }, [f.id]);
  useEffect(() => { if (out && !was.current) vibrate([200, 80, 300]); was.current = out; }, [out]);
  useEffect(() => { if (f.stage === 'ask') vibrate(25); }, [f.id, f.stage === 'ask']);
  const pick = m.pick ?? sent, tap = async i => { if (pick !== null && pick !== undefined) return; setSent(i); vibrate(30); try { await rpc('answer', { optionIndex: i, roundId: f.id }); } catch (x) { setSent(null); setErr(x.message); } };
  if (f.stage === 'offer') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${ASK()}</h2></div>`;
  if (f.stage === 'intro') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${NAME()}</h2><${Rules} f=${f} />${f.split && e?.team && html`<p><b>${T3('The teams are split: everybody for themselves!', 'Die Teams sind aufgelöst: jeder für sich!', 'Lagen är upplösta: alla för sig själva!')}</b></p>`}${e && html`<p class="muted">${T3('Your time', 'Deine Zeit', 'Din tid')}: <b>${secs(e.ms)} s</b></p>`}</div>`;
  if (f.stage === 'tease') { const c = toGo(f); return html`<div class="card center">${c > 10 ? html`<div style="font-size:56px">🤔</div><h2>${TEASE()}</h2>` : html`<div class="countdown">${Math.max(1, c)}</div><h2>${ALONE(f)}</h2>${e ? html`<p><b>${T3('You are in! Read fast, answer fast.', 'Du bist dabei! Lies schnell, antworte schnell.', 'Du är med! Läs snabbt, svara snabbt.')}</b></p><p class="muted">${T3('Your time', 'Deine Zeit', 'Din tid')}: <b>${secs(e.ms)} s</b></p><p class="small muted">${DID()}</p>` : html`<p class="muted">${T3('You are watching. Play along for fun!', 'Du schaust zu. Spiel zum Spaß mit!', 'Du tittar på. Spela med för skojs skull!')}</p>`}`}</div>`; }
  if (f.stage === 'over') { const w = f.ents.filter(x => !x.out), me = w.some(x => x.id === m.id); return html`<div class="card center">${me && html`<${Confetti} power=${2} />`}<div style="font-size:64px">👑</div><h2>${me ? f.duel ? T3('You are the winner of the winners!', 'Du bist Sieger der Sieger!', 'Du är vinnarnas vinnare!') : T3('You win the evening!', 'Du gewinnst den Abend!', 'Du vinner kvällen!') : w.map(x => x.name).join(' & ')}</h2>${!me && html`<p class="muted">${WINS(f)}</p>`}</div>`; }
  if (f.stage === 'count') return html`<div class="card center"><div class="countdown">${Math.max(1, Math.ceil((f.askAt - (f.pausedAt || now())) / 1000))}</div></div>`;
  const ms = e && !out ? level(f, e, moved) : 0, show = f.stage === 'show', r = { options: f.options };
  return html`<div class="fin-ph">${e && !out ? html`<div class=${'fin-me' + (ms < 10000 ? ' low' : '')}><div><i style=${`width:${Math.min(100, ms / f.cap * 100)}%`}></i></div><b>${secs(ms)} s</b></div>` : html`<div class="banner center">${e ? T3('You are out. Play on for fun!', 'Du bist raus. Spiel zum Spaß weiter!', 'Du är ute. Spela vidare för skojs skull!') : T3('You are watching. Play along for fun!', 'Du schaust zu. Spiel zum Spaß mit!', 'Du tittar på. Spela med för skojs skull!')}</div>`}
    <div class="card tight"><h2 class="q" style="margin:0">${f.prompt}</h2></div>
    <div class=${'answers' + optClass(r)}>${f.options.map((o, i) => html`<button key=${i} style=${optStyle(r, i) + (show ? `;opacity:${i === f.right ? 1 : pick === i ? 0.6 : 0.3}` : '')} class=${(show ? i === f.right : pick === i) ? 'picked' : ''} disabled=${show || !!f.pausedAt || (pick !== null && pick !== undefined)} onClick=${() => tap(i)}><span><${Shape} i=${i} /></span><em>${o}${show && pick === i ? (i === f.right ? ' ✓' : ' ✗') : ''}</em></button>`)}</div>
    ${show ? html`<div class=${'result mt ' + (pick === f.right ? 'good' : pick === null || pick === undefined ? 'neutral' : 'bad')}>${pick === null || pick === undefined ? T3('No answer', 'Keine Antwort', 'Inget svar') : pick === f.right ? T3('Right ✓', 'Richtig ✓', 'Rätt ✓') : T3('Wrong ✗', 'Falsch ✗', 'Fel ✗')}${e && !out && e.of > 1 ? ' · ' + (e.change > 0 ? T3('All right: double plus!', 'Alle richtig: doppeltes Plus!', 'Alla rätt: dubbelt plus!') : e.change < 0 ? T3('All wrong: double minus!', 'Alle falsch: doppeltes Minus!', 'Alla fel: dubbelt minus!') : T3('Your team stays put', 'Euer Team bleibt stehen', 'Ert lag står still')) : ''}</div>`
      : pick !== null && pick !== undefined ? html`<div class="result neutral mt">${m.wait?.length ? `${T3('You are still sinking! Waiting for', 'Ihr sinkt noch! Es fehlt', 'Ni sjunker fortfarande! Väntar på')} ${m.wait.join(', ')}` : T3('Answer locked ✓', 'Antwort steht ✓', 'Svaret är låst ✓')}</div>` : ''}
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
export function FinaleHost({ s, act }) {
  useTick(200); const f = s.finale, moved = useMoved(f), run = !['intro', 'over'].includes(f.stage);
  if (f.stage === 'offer') return html`<div class="card center"><div style="font-size:56px">👑</div><h2>${ASK()}</h2><p><b>${T3('Yes', 'Ja', 'Ja')}:</b> ${T3('the points become time, and the last one standing wins the evening.', 'Die Punkte werden zu Zeit, und wer zuletzt steht, gewinnt den Abend.', 'poängen blir tid, och den som står kvar sist vinner kvällen.')}</p><p><b>${T3('No', 'Nein', 'Nej')}:</b> ${T3('the points decide, and the awards start right away.', 'Die Punkte entscheiden, und die Siegerehrung beginnt sofort.', 'poängen avgör, och prisutdelningen börjar direkt.')}</p>${s.canBack && html`<button class="block ghost mt" onClick=${() => act('step.back', {}, 'Went back one step')}>◀ ${tt('Back one step (undo)')}</button>`}</div>`;
  return html`<div class="card"><div class="row"><h3 class="grow mb0">👑 ${f.duel ? DUEL() : NAME()}</h3>${f.test && html`<span class="pill warn">${T3('Test', 'Test', 'Test')}</span>`}${run && f.q > 0 && html`<span class="pill acc">${T3('Question', 'Frage', 'Fråga')} ${f.q}</span>`}</div>
    ${f.stage === 'intro' && html`${f.test && html`<p class="small muted">${T3('A test with made-up points. Nothing of it is saved.', 'Ein Test mit erfundenen Punkten. Nichts davon wird gespeichert.', 'Ett test med påhittade poäng. Inget sparas.')}</p>`}<${Rules} f=${f} />
      ${f.teams && html`<div class="fin-split mt"><b>${T3('How do the teams play?', 'Wie spielen die Teams?', 'Hur spelar lagen?')}</b><div class="grid2 mt">
        <button type="button" aria-pressed=${!f.split} class=${f.split ? 'sec' : ''} onClick=${() => act('finale.split', { on: false })}>👥 ${T3('Teams stay together', 'Teams bleiben zusammen', 'Lagen håller ihop')}</button><button type="button" aria-pressed=${f.split} class=${f.split ? '' : 'sec'} onClick=${() => act('finale.split', { on: true })}>👤 ${T3('Split the teams', 'Teams auflösen', 'Dela upp lagen')}</button></div>
        <p class="small muted">${f.split ? T3('Everybody for themselves, only one can win. Members of a team start with the same time.', 'Jeder für sich, nur einer kann gewinnen. Mitglieder eines Teams starten mit derselben Zeit.', 'Alla för sig själva, bara en kan vinna. Medlemmar i ett lag börjar med samma tid.') : T3('One pedestal per team. Everybody answers.', 'Ein Podest pro Team. Alle antworten.', 'En pelare per lag. Alla svarar.')}</p></div>`}`}
    ${f.stage === 'tease' && html`<p><b>${TEASE()}</b></p><p class="mid center">${Math.max(1, toGo(f))}</p>`}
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
