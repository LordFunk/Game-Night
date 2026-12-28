import { byCategory } from './categories.js';
import { WorldMap } from './map.js';
import { html, useState, useEffect, useRef, rpc, tt, fmtPts, Toast, mediaDuration } from './lib.js';

const KIND = { text: '⌨️ Written answer', choice: '🔤 Multiple choice', reaction: '⚡ Reaction', guess: '🎯 Closest guess', manual: '🎲 Live game (you score it)', list: '📝 Write a list', majority: '🤫 Secret majority', party: '🪑 Party game', stopclock: '⏱️ Stop the clock', quip: '😂 Funniest answer (players vote)', order: '⏳ Timeline (put in order)', pin: '📍 Pin on the map', hilo: '📈 Higher or lower', bluff: '🖼 Invent a title' };
export function ScoringEditor({ value, onChange, reaction }) {
  const v = value; const set = (k, x) => onChange({ ...v, [k]: x });
  const [bands, setBands] = useState([]);
  useEffect(() => { const t = setTimeout(() => rpc('scoring.preview', { scoring: v }).then(setBands).catch(() => {}), 250); return () => clearTimeout(t); }, [JSON.stringify(v)]);
  const F = (k, label, step = 'any') => html`<div><label>${label}</label><input type="number" inputmode="decimal" step=${step} value=${v[k] ?? ''} onInput=${e => set(k, e.target.value)} /></div>`;
  return html`<div>
    <div class="grid2">${F('maxPoints', 'Max points')}${F('minPoints', 'Min points (correct)')}${F('intervalSec', 'Drop every (sec)')}${F('deduction', 'Points lost per drop')}${F('graceSec', 'Grace before drops (sec)')}${F('timeLimitSec', 'Time limit (sec, 0 = none)')}${F('wrongPenalty', 'Wrong answer penalty')}${F('maxAttempts', 'Tries per player', '1')}</div>
    ${(reaction === true || (reaction === undefined && v.falseStartPenalty !== undefined)) && html`<div class="grid2">${F('falseStartPenalty', 'False-start penalty')}</div>`}
    ${bands.length > 0 && html`<details class="mt"><summary class="small muted">Points table preview</summary><table class="bands">${bands.map(b => html`<tr key=${b.from}><td>${+b.from.toFixed(2)}–${+b.to.toFixed(2)} s</td><td>${fmtPts(b.points)} pts</td></tr>`)}</table></details>`}
  </div>`;
}


const blank = lib => ({ kind: 'text', title: '', category: '', tags: '', prompt: '', answer: '', accepted: '', country: true, strictness: 'normal', mediaId: '', options: ['', '', '', '', '', ''], correctIndex: 0, presetId: lib.presets[0]?.id, videoOnPhones: false, explanation: '', flashSec: 0, blurStepSec: 0, startMode: 'start', startSec: 0, reverse: false, hideAfterSec: 3, lowerIsBetter: false, readAloud: '' });

function ItemEditor({ s, act, item, onDone }) {
  const lib = s.library;
  const [d, setD] = useState(() => item ? { ...item, tags: item.tags.join(', '), accepted: item.accepted.join(', '), options: [...item.options, '', '', '', '', '', ''].slice(0, 6), mediaId: item.mediaId || '' } : blank(lib));
  const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const save = async e => { e.preventDefault(); const ok = await act('item.save', { item: { ...d, mediaId: d.mediaId || null } }, 'Saved'); if (ok !== undefined) onDone(); };
  return html`<form class="card" onSubmit=${save}><h3>${item ? 'Edit' : 'New'} question</h3>
    <label>Type</label><div class="seg wrap">${Object.entries(KIND).filter(([k]) => !['hilo', 'party'].includes(k) || d.kind === k).map(([k, l]) => html`<button type="button" key=${k} class=${d.kind === k ? 'on' : ''} onClick=${() => { set('kind', k); if (k === 'bluff') setD(x => ({ ...x, videoOnPhones: true, prompt: x.prompt || tt('What is this picture called?'), presetId: lib.presets.find(p => p.id === 'preset-art')?.id || x.presetId })); }}>${l.split(' ')[0]}</button>`)}</div><p class="small muted">${KIND[d.kind]}</p>
    <label>Title (only you see this until the reveal)</label><input value=${d.title} onInput=${e => set('title', e.target.value)} required />
    <label>Question shown to players</label><textarea value=${d.prompt} onInput=${e => set('prompt', e.target.value)} placeholder=${d.kind === 'reaction' ? 'Wait for GO — then tap!' : d.kind === 'guess' ? 'How tall is the Eiffel Tower in metres?' : 'Which country is this?'}></textarea>
    <label>Read aloud by the host (optional — players don't see it)</label><input value=${d.readAloud || ''} onInput=${e => set('readAloud', e.target.value)} placeholder="e.g. a sentence that sounds like something else" />
    ${d.kind === 'quip' && html`<p class="small muted">Players write a funny answer to the question above. The answers are shown on the TV one by one (no names), then everyone votes for their 3 favourites. 🥇 = 3 points, 🥈 = 2, 🥉 = 1 per vote. Write the question so it can be completed, e.g. “The worst place for a first date…”.</p>`}
    ${d.kind === 'manual' && html`<p class="small muted">A real-world game (darts, a challenge…). Players just watch; you type each player's or team's result afterwards — points, or seconds for a timed game. The best result gets the 10 placement points.</p>
      <label class="inl"><input type="checkbox" checked=${!!d.lowerIsBetter} onChange=${e => set('lowerIsBetter', e.target.checked)} /> Timed game — lower is better (fastest wins)</label>`}
    <label>Video / picture / sound</label><select value=${d.mediaId} onChange=${e => set('mediaId', e.target.value)}><option value="">None</option>${lib.media.map(m => html`<option value=${m.id}>${({ video: '🎞', image: '🖼', audio: '🎵' })[m.type]} ${m.name}</option>`)}</select>
    ${d.mediaId && d.kind !== 'reaction' && html`<label class="inl"><input type="checkbox" checked=${d.videoOnPhones} onChange=${e => set('videoOnPhones', e.target.checked)} /> Also play on phones (default: TV only)</label>`}
    ${d.kind === 'stopclock' && html`<label>Target time (seconds)</label><input value=${d.answer} onInput=${e => set('answer', e.target.value)} required inputmode="decimal" placeholder="10" />
      <label>Hide the running clock after (seconds)</label><input type="number" min="0" step="any" value=${d.hideAfterSec} onInput=${e => set('hideAfterSec', e.target.value)} /><p class="small muted">Players see the clock for the first seconds, then must feel the time. Closest to the target wins.</p>`}
    ${d.kind === 'order' && html`<label>Events, one per line: year | event</label><textarea style="min-height:140px" value=${d.answer} onInput=${e => set('answer', e.target.value)} required placeholder=${'1969 | The first people on the Moon\n1989 | The Berlin Wall falls\n2007 | The first iPhone'}></textarea><p class="small muted">3 to 8 events. The players get them mixed up. Years before Christ get a minus, for example -776.</p>`}
    ${d.kind === 'bluff' && html`<p class="small muted">Choose a strange picture above and write its real title here. Players invent titles, then everybody looks for the real one.</p><label>The real title</label><input value=${d.answer} onInput=${e => set('answer', e.target.value)} required maxlength="60" />`}
    ${d.kind === 'pin' && html`<label>Name of the place</label><input value=${d.place || ''} onInput=${e => set('place', e.target.value)} placeholder="Grandma's house" /><label>Tap the right place on the map</label>
      <div class="pin-pad"><${WorldMap} key=${d.scope || 'W'} scope=${d.scope === 'E' ? 'E' : 'W'} onPin=${(la, lo) => set('answer', `${la.toFixed(4)}, ${(lo > 180 ? lo - 360 : lo).toFixed(4)}`)} pin=${d.answer?.includes(',') ? { lat: Number(d.answer.split(',')[0]), lon: Number(d.answer.split(',')[1]) } : null} /></div>
      <label class="inl"><input type="checkbox" checked=${d.scope === 'E'} onChange=${e => set('scope', e.target.checked ? 'E' : 'W')} /> Show the players the map of Europe (stricter points)</label>`}
    ${d.kind === 'quip' && html`<label class="inl"><input type="checkbox" checked=${!!d.cards} onChange=${e => set('cards', e.target.checked)} /> 🃏 Players fill a gap in the sentence. Write ____ where the gap is.</label>
      ${d.cards && html`<label class="inl"><input type="checkbox" checked=${!!d.adult} onChange=${e => set('adult', e.target.checked)} /> 🔞 Only when the adult sentences are switched on</label>`}`}
    ${d.kind === 'list' && html`<label>All correct answers (comma separated)</label><textarea value=${d.answer} onInput=${e => set('answer', e.target.value)} required placeholder="Sweden, Norway, Denmark"></textarea>
      <p class="small muted">Use / for alternatives, e.g. <code>Czechia/Czech Republic</code>. Each correct entry earns "Max points" (set in the scoring preset); wrong ones can cost the "wrong answer penalty". You can approve or reject unclear entries on the Live tab.</p>
      <label class="inl"><input type="checkbox" checked=${d.country} onChange=${e => set('country', e.target.checked)} /> Entries are countries — accept Swedish, English and German names</label>`}
    ${d.kind === 'majority' && html`<label>Answers to choose from (2–6)</label>${d.options.map((o, i) => html`<input style="margin-bottom:6px" key=${i} value=${o} onInput=${e => set('options', d.options.map((x, j) => j === i ? e.target.value : x))} placeholder=${'Answer ' + (i + 1)} />`)}<p class="small muted">Everyone votes secretly. Only players who picked the most-chosen answer score (ties: all top answers score).</p>`}
    ${d.mediaId && d.kind !== 'reaction' && html`<div class="card" style="background:var(--bg)"><b class="small">Picture & sound tricks</b>
      <div class="grid2"><div><label>Show picture only for (sec, 0 = always)</label><input type="number" min="0" step="any" value=${d.flashSec} onInput=${e => set('flashSec', e.target.value)} /></div>
        <div><label>Unblur every (sec, 0 = off)</label><input type="number" min="0" step="any" value=${d.blurStepSec} onInput=${e => set('blurStepSec', e.target.value)} /></div></div>
      <div class="grid2"><div><label>Smooth reveal style (pictures)</label><select value=${d.revealStyle || ''} onChange=${e => set('revealStyle', e.target.value)}><option value="">Off</option><option value="mix">Mixed (random each round)</option><option value="blur">Blur</option><option value="pixel">Pixelated</option><option value="mosaic">Mosaic</option><option value="zoom">Zoom out</option></select></div>
        <div><label>Get-ready countdown (sec)</label><input type="number" min="0" max="10" value=${d.countdownSec || 0} onInput=${e => set('countdownSec', e.target.value)} /></div></div>
      <label>Song / clip starts…</label><select value=${d.startMode} onChange=${e => set('startMode', e.target.value)}><option value="start">At the beginning</option><option value="fixed">At a fixed time</option><option value="random">At a random time (after the time below)</option></select>
      ${d.startMode !== 'start' && html`<label>${d.startMode === 'fixed' ? 'Start at (sec)' : 'Not before (sec)'}</label><input type="number" min="0" step="any" value=${d.startSec} onInput=${e => set('startSec', e.target.value)} />`}
      <label class="inl"><input type="checkbox" checked=${d.reverse} onChange=${e => set('reverse', e.target.checked)} /> Play backwards (TV only, audio)</label></div>`}
    ${d.kind === 'guess' && html`<label>Correct number</label><input value=${d.answer} onInput=${e => set('answer', e.target.value)} required inputmode="decimal" placeholder="330" /><p class="small muted">Everyone guesses a number; the closest gets the most points.</p>`}
    ${d.kind === 'text' && html`<label>Correct answer</label><input value=${d.answer} onInput=${e => set('answer', e.target.value)} required placeholder="Italien" />
      <label>Other accepted answers (comma separated)</label><input value=${d.accepted} onInput=${e => set('accepted', e.target.value)} />
      <label class="inl"><input type="checkbox" checked=${d.country} onChange=${e => set('country', e.target.checked)} /> Country answer — accept Swedish, English and German names</label>
      <label>Typo tolerance</label><select value=${d.strictness} onChange=${e => set('strictness', e.target.value)}><option value="strict">Strict spelling</option><option value="normal">Normal (obvious typos)</option><option value="generous">Generous</option><option value="manual">Approve everything manually</option></select>`}
    ${d.kind === 'choice' && html`<label>Options (2–6; tap the circle for the correct one)</label>${d.options.map((o, i) => html`<div class="row gap" style="margin-bottom:6px" key=${i}><input type="radio" name="correct" checked=${d.correctIndex === i} onChange=${() => set('correctIndex', i)} /><input value=${o} onInput=${e => set('options', d.options.map((x, j) => j === i ? e.target.value : x))} placeholder=${'Option ' + (i + 1)} /></div>`)}`}
    ${d.kind !== 'manual' && html`<label>Scoring preset</label><select value=${d.presetId} onChange=${e => set('presetId', e.target.value)}>${lib.presets.map(p => html`<option value=${p.id}>${p.name}</option>`)}</select>`}
    <div class="grid2"><div><label>Category</label><input value=${d.category} onInput=${e => set('category', e.target.value)} /></div><div><label>Tags</label><input value=${d.tags} onInput=${e => set('tags', e.target.value)} /></div></div>
    <label>Fun fact shown at the reveal (optional)</label><input value=${d.explanation} onInput=${e => set('explanation', e.target.value)} />
    <div class="grid2 mt"><button class="sec" type="button" onClick=${onDone}>Cancel</button><button>Save</button></div></form>`;
}

function Import({ s, act }) {
  const [text, setText] = useState(''), [cat, setCat] = useState(''), [pre, setPre] = useState(s.library.presets[0]?.id), [res, setRes] = useState(null);
  const go = async () => { const r = await act('items.import', { text, category: cat, presetId: pre }); if (r) { setRes(r); if (!r.errors.length) setText(''); } };
  return html`<details class="card mt"><summary>Paste many questions at once</summary>
    <p class="small muted">One per line, separated by <b>;</b><br/>• <code>Question ; answer</code> (written)<br/>• <code>Question ; right ; wrong ; wrong ; wrong</code> (multiple choice, shuffled)<br/>• <code>funny: The worst place for a first date…</code> (funniest answer; players vote)<br/>• <code>guess: Question ; 330</code> (closest guess)<br/>• <code>anagram: Fahrrad</code> · <code>list: Name the EU countries ; Sweden ; Finland ; …</code><br/>• <code>vote: Best season? ; Spring ; Summer ; Autumn</code> (secret majority) · <code>stop: Stop at 10 s ; 10</code><br/>• <code>lie: Topic ; true fact ; true fact ; the LIE</code> · <code>first: earlier thing ; later thing</code> · <code>odd: word ; word ; word ; word ; the intruder</code></p>
    <textarea style="min-height:140px" value=${text} onInput=${e => setText(e.target.value)} placeholder="Which country has the city of Lyon? ; France"></textarea>
    <div class="grid2"><div><label>Category</label><input value=${cat} onInput=${e => setCat(e.target.value)} /></div><div><label>Scoring preset</label><select value=${pre} onChange=${e => setPre(e.target.value)}>${s.library.presets.map(p => html`<option value=${p.id}>${p.name}</option>`)}</select></div></div>
    <button class="block mt" disabled=${!text.trim()} onClick=${go}>Import</button>
    ${res && html`<p class="mt">✅ ${res.created} added</p>${res.errors.map(e => html`<p class="err">${e}</p>`)}`}</details>`;
}

function Trivia({ s, act }) {
  const [amount, setAmount] = useState(20), [diff, setDiff] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const go = async () => {
    setBusy(true); setMsg('');
    try { const r = await fetch('/api/host/trivia', { method: 'POST', headers: { 'content-type': 'application/json', 'x-host': '1' }, body: JSON.stringify({ amount: Number(amount), difficulty: diff || undefined }) }); const d = await r.json(); setMsg(r.ok ? `✅ ${d.added} questions added to the game "Trivia (downloaded)" — switch it on in the programme.` : 'Could not download: ' + (d.error || r.status)); }
    catch (e) { setMsg('Could not download: ' + e.message); }
    setBusy(false);
  };
  return html`<details class="card mt"><summary>More questions: starter pack & download</summary>
    <p class="small muted">The starter pack holds original questions for all your games (about 60 general-knowledge questions, anagrams, emoji movies, lists…). Loading it again never makes duplicates. <b>Needs internet:</b> the download below fetches free multiple-choice questions from Open Trivia DB (English, CC BY-SA licence) — only the laptop needs internet for that.</p>
    <button class="block sec" onClick=${() => act('library.starter', {}, 'Starter pack loaded')}>Load / refresh the starter pack</button>
    <div class="grid2 mt"><div><label>How many</label><input type="number" min="1" max="500" value=${amount} onInput=${e => setAmount(e.target.value)} /></div><div><label>Difficulty</label><select value=${diff} onChange=${e => setDiff(e.target.value)}><option value="">Any</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div></div>
    <button class="block mt" disabled=${busy} onClick=${go}>${busy ? 'Downloading…' : '⬇ Download trivia questions (500 takes about a minute)'}</button>${msg && html`<p class="small mt">${msg}</p>`}</details>`;
}

function Pictures({ s }) {
  const [cats, setCats] = useState({ places: true, landmarks: true, animals: true, things: true, food: true }), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const go = async () => {
    setBusy(true); setMsg('');
    try { const r = await fetch('/api/host/pictures', { method: 'POST', headers: { 'content-type': 'application/json', 'x-host': '1' }, body: JSON.stringify({ categories: Object.keys(cats).filter(k => cats[k]) }) }); const d = await r.json(); setMsg(r.ok ? `✅ ${d.added} pictures added to the game "Blurry reveal"${d.skipped ? ' (' + d.skipped + ' could not be loaded)' : ''}` : '⚠ ' + d.error); }
    catch (e) { setMsg('Could not download: ' + e.message); }
    setBusy(false);
  };
  return html`<details class="card mt"><summary>Pictures for the Blurry reveal game: download</summary>
    <p class="mt"><b>${s.items.filter(i => i.id.startsWith('pic-')).length}</b> pictures are ready.${s.info?.pictures?.busy ? html` <span>Downloading more: ${s.info.pictures.done} / ${s.info.pictures.total || '…'}</span>` : ''}</p>
    <p class="small muted">You do not have to do anything: as soon as the laptop has internet, the game fetches about 350 photos from Wikipedia by itself (cities, landmarks, animals, things and food). That takes a few minutes, once. Photos are free-licence Wikimedia pictures; the credit is stored in each question. If you delete one in the list below it stays deleted, unless you press this button.</p>
    ${[['places', 'Cities and places from above (zoom out)'], ['landmarks', 'Famous landmarks'], ['animals', 'Animals'], ['things', 'Houses, vehicles & things'], ['food', 'Food']].map(([k, l]) => html`<label class="inl"><input type="checkbox" checked=${cats[k]} onChange=${e => setCats({ ...cats, [k]: e.target.checked })} /> ${l}</label>`)}
    <button class="block mt" disabled=${busy} onClick=${go}>${busy ? 'Downloading… (about a minute)' : '⬇ Download pictures'}</button>${msg && html`<p class="small mt">${msg}</p>`}</details>`;
}

function Spotify({ s }) {
  const [st, setSt] = useState(null), [cid, setCid] = useState(''), [pl, setPl] = useState(''), [url, setUrl] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const call = async (path, body, method = 'POST') => {
    const r = await fetch('/api/host/spotify/' + path, { method, headers: { 'content-type': 'application/json', 'x-host': '1' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || r.status); return d;
  };
  const load = () => call('status', null, 'GET').then(d => { setSt(d); setCid(c => c || d.clientId); }).catch(() => {});
  useEffect(() => { load(); }, [s.info?.spotify?.connected]);
  const run = (fn, ok) => async () => { setBusy(true); setMsg(''); try { const d = await fn(); setMsg(ok ? ok(d) : ''); await load(); } catch (e) { setMsg('⚠ ' + e.message); } setBusy(false); };
  const connect = run(async () => { await call('setup', { clientId: cid }); const d = await call('login'); window.open(d.url, '_blank'); }, () => 'Log in at Spotify in the new tab, then come back here.');
  const connected = st?.connected;
  return html`<details class="card mt"><summary>🟢 Spotify: music quiz from Spotify ${connected ? '(connected)' : ''}</summary>
    <p class="small muted">Before the evening starts you choose: music from the folder GameNightSongs, or Spotify. With Spotify the clip always starts at the same place (0:30) and there is no reverse quiz. The Spotify app on this laptop plays the music, so it needs <b>Spotify Premium</b>, the Spotify app open on this laptop, internet, and a free developer app (one-time setup, 3 minutes). Allow a fraction of a second of delay at the start of each song.</p>
    <details><summary class="small">One-time setup</summary><ol class="small muted">
      <li>Open <b>developer.spotify.com/dashboard</b> on this laptop, log in with your Premium account and click <i>Create app</i>.</li>
      <li>As <b>Redirect URI</b> enter exactly: <code>${st?.redirectUri || 'http://127.0.0.1:3000/spotify/callback'}</code> and tick <i>Web API</i>.</li>
      <li>Open the app's settings, copy the <b>Client ID</b> and paste it below.</li>
      <li>Press <i>Connect Spotify</i> here — <b>on this laptop</b> — and agree at Spotify.</li></ol></details>
    <label>Client ID</label><input value=${cid} onInput=${e => setCid(e.target.value)} placeholder="32 letters and digits" />
    <div class="row gap mt"><button class="grow" disabled=${busy || !cid} onClick=${connect}>${connected ? '🔄 Connect again' : '🟢 Connect Spotify'}</button>${connected && html`<button class="sec" disabled=${busy} onClick=${run(() => call('logout'))}>Disconnect</button>`}</div>
    ${!connected && html`<details class="mt"><summary class="small muted">The page after login does not open?</summary><p class="small muted">Copy the whole address from the browser bar of that page and paste it here.</p>
      <div class="row gap"><input class="grow" value=${url} onInput=${e => setUrl(e.target.value)} placeholder="http://127.0.0.1:…/spotify/callback?code=…" /><button class="sec" disabled=${busy || !url} onClick=${run(() => call('finish', { url }), () => '✅ Connected')}>OK</button></div></details>`}
    ${connected && html`<div class="mt"><label>Playlist link (Spotify → ••• → Share → Copy link to playlist)</label><input value=${pl} onInput=${e => setPl(e.target.value)} placeholder="https://open.spotify.com/playlist/…" />
      <div class="row gap mt"><button class="grow" disabled=${busy || !pl} onClick=${run(() => call('import', { playlist: pl }), d => `✅ ${d.added} songs added (${d.total} in the Spotify quiz)`)}>${busy ? 'Working…' : '⬇ Import songs'}</button>
        <button class="sec" disabled=${busy} onClick=${run(() => call('test', {}), d => '▶ Playing on ' + (d.device || 'Spotify') + ' — press Stop when it works')}>▶ Test</button><button class="sec" onClick=${run(() => call('test', { action: 'stop' }))}>⏹ Stop</button></div>
      <p class="small muted mt">${s.spotifySongs || 0} unplayed Spotify songs ready.${st?.device ? ' Last player: ' + st.device + '.' : ''} <button class="xs ghost" onClick=${() => confirm('Remove all imported Spotify songs?') && run(() => call('clear'), d => d.removed + ' removed')()}>Remove all</button></p></div>`}
    ${msg && html`<p class="small mt">${msg}</p>`}</details>`;
}

// Two boxes: bad questions (never played) and questions only people from the USA or the UK know (played only if the host wants).
function Box({ s, act, setEdit, L, op, children, search }) {
  const [n, setN] = useState(30), [q, setQ] = useState(''), found = q.trim() ? L.filter(i => (i.title + ' ' + i.about + ' ' + i.category).toLowerCase().includes(q.trim().toLowerCase())) : L;
  return html`<details class="card mt">${children}
    ${search && L.length > 0 && html`<input class="mt" placeholder="Search in this box…" value=${q} onInput=${e => setQ(e.target.value)} />`}
    ${L.length === 0 && html`<p class="muted">The box is empty.</p>`}${L.length > 0 && !found.length && html`<p class="muted">Nothing found.</p>`}
    <div class="list">${found.slice(0, n).map(i => html`<div key=${i.id}><b>${i.title}</b><div class="small muted">${i.category}</div>${i.about && html`<div class="small">${i.about}</div>`}<div class="row gap mt" style="justify-content:flex-end">${setEdit && s.library.items.some(x => x.id === i.id) && html`<button class="xs sec" onClick=${() => setEdit(s.library.items.find(x => x.id === i.id))}>Edit</button>`}<button class="xs ghost" onClick=${() => act(op, { itemId: i.id, off: true }, 'It can come again')}>↩ <span>Let it back in</span></button></div></div>`)}</div>
    ${found.length > n && html`<button class="block sm sec mt" onClick=${() => setN(n + 100)}>Show more</button>`}</details>`;
}
const SongBox = ({ s, act }) => { const L = (s.badBox || []).filter(x => x.song); return html`<${Box} s=${s} act=${act} L=${L} op="item.flag" search=${true}><summary>🤷 <b>Songs nobody knew</b> <span class="muted small">(${L.length})</span></summary><p class="small muted">Nothing in this box is ever played again, also when you move the played songs back. Put a song in with the 🤷 button during the music quiz.</p><//>`; };
const BadBox = ({ s, act, setEdit }) => { const L = (s.badBox || []).filter(x => !x.song); return html`<${Box} s=${s} act=${act} setEdit=${setEdit} L=${L} op="item.flag"><summary>🚩 <b>Box for bad questions</b> <span class="muted small">(${L.length})</span></summary><p class="small muted">Nothing in this box is ever played again, also after an update. Put something in with the 🚩 button during the game or in the list of questions.</p><//>`; };
const UsUkBox = ({ s, act, setEdit }) => { const L = s.usukBox || [], on = !!s.settings.usuk; return html`<${Box} s=${s} act=${act} setEdit=${setEdit} L=${L} op="item.usuk" search=${true}><summary>🗽 <b>Only for people from the USA or the UK</b> <span class="muted small">(${L.length})</span></summary>
  <p class="small muted">Nobody else knows these, so they are not played. You can search them and let single ones back in. More go in with the 🗽 button in the list of questions.</p>
  <label class="inl"><input type="checkbox" checked=${on} onChange=${e => act('settings.set', { usuk: e.target.checked })} /> Play them anyway, for example with guests from there</label><//>`; };
// General knowledge by folder: look through the questions of one language, with the right answer.
const FOLDERS = [['🇬🇧', 'English questions', 'en', i => /^t[qx]-/.test(i.id) && i.langs?.includes('en')], ['📗', 'German questions: German collection', 'de', i => i.id.startsWith('tq-de-')], ['🌐', 'German questions: translated from English', 'de', i => /^t[qx]-/.test(i.id) && i.langs?.includes('en') && i.langs.includes('de')], ['🇸🇪', 'Swedish questions', 'sv', i => /^t[qx]-/.test(i.id) && i.langs?.includes('sv')], ['🌍', 'Questions in all three languages', '', i => /^(gq|to)-/.test(i.id)]];
function Folder({ s, act, setEdit, icon, name, lang, L }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [n, setN] = useState(30), l = lang || s.settings.lang, T = i => (l !== 'en' && i.i18n?.[l]) || i, f = q.trim().toLowerCase();
  const found = open ? L.filter(i => { const t = T(i); return !f || (t.prompt + ' ' + t.options.join(' ')).toLowerCase().includes(f); }) : [];
  return html`<details class="folder" onToggle=${e => e.target === e.currentTarget && setOpen(e.currentTarget.open)}><summary>${icon} <b>${name}</b> <span class="muted small">(${L.length})</span></summary>${open && html`<input class="mt" placeholder=${tt("Search in this folder…")} value=${q} onInput=${e => { setQ(e.target.value); setN(30); }} />
    ${!found.length && html`<p class="muted">Nothing found.</p>`}<div class="list">${found.slice(0, n).map(i => { const t = T(i), bad = !!s.library.flagged?.[i.id]; return html`<div key=${i.id}><b translate="no">${t.prompt}</b><div class="small">✅ ${t.options[i.correctIndex]}</div><div class="small muted">${t.options.filter((_, k) => k !== i.correctIndex).join(' · ')}</div>
      <div class="row gap mt" style="justify-content:flex-end">${s.library.usuk?.[i.id] && html`<span class="small muted grow">🗽 <span>Only for people from the USA or the UK</span></span>`}<button class=${'xs ' + (bad ? 'warn' : 'sec')} aria-label="Never play it again" onClick=${() => act('item.flag', { itemId: i.id, off: bad }, bad ? 'It can come again' : 'It is in the box for bad questions now')}>🚩</button></div></div>`; })}</div>
    ${found.length > n && html`<button class="block sm sec mt" onClick=${() => setN(n + 100)}>Show more</button>`}`}</details>`;
}
const Folders = ({ s, act }) => html`<details class="card mt"><summary>🧠 <b>General knowledge: look through the questions</b></summary><p class="small muted">Every folder with its questions and the right answers. 🚩 takes a bad one out for good, in every language.</p>${FOLDERS.map(([icon, name, lang, is]) => html`<${Folder} key=${name} s=${s} act=${act} icon=${icon} name=${name} lang=${lang} L=${s.library.items.filter(is)} />`)}</details>`;
function Items({ s, act }) {
  const [edit, setEdit] = useState(null); const [q, setQ] = useState('');
  if (s.libraryLocked) return html`<div><div class="card"><h3>🙈 Questions are hidden</h3><p>The game master plays along: while the programme runs, the host screen does not show questions or answers. Leave the programme (Live tab) or finish the evening to see and edit them again. Media, scoring and the other Library tabs still work.</p></div><${BadBox} s=${s} act=${act} /><${SongBox} s=${s} act=${act} /><${UsUkBox} s=${s} act=${act} /></div>`;
  if (edit) return html`<${ItemEditor} s=${s} act=${act} item=${edit === 'new' ? null : edit} onDone=${() => setEdit(null)} />`;
  const items = s.library.items.filter(i => !q || (i.title + i.category + i.tags.join(' ')).toLowerCase().includes(q.toLowerCase()));
  return html`<div><button class="block" onClick=${() => setEdit('new')}>+ New question</button>
    <${Import} s=${s} act=${act} /><${Trivia} s=${s} act=${act} /><${Pictures} s=${s} /><${Spotify} s=${s} />
    <${Folders} s=${s} act=${act} />
    <${BadBox} s=${s} act=${act} setEdit=${setEdit} /><${UsUkBox} s=${s} act=${act} setEdit=${setEdit} />
    <input class="mt" placeholder="Search…" value=${q} onInput=${e => setQ(e.target.value)} />
    <div class="card mt">${items.length > 80 && html`<p class="small muted">Showing 80 of ${items.length} questions. Search to find the others.</p>`}<div class="list">${items.slice(0, 80).map(i => html`<div key=${i.id}><div class="row"><div class="grow"><b>${i.title}</b><div class="small muted">${KIND[i.kind]}${i.category ? ' · ' + i.category : ''}${i.mediaId || i.art || i.sound || i.doodle ? ' · has media' : ''}</div></div></div>
      <div class="row gap mt" style="justify-content:flex-end"><button class="xs" disabled=${['playing', 'paused'].includes(s.phase)} onClick=${() => act('round.load', { itemId: i.id }, 'Loaded on the Live tab')}>Load</button><button class="xs sec" onClick=${() => setEdit(i)}>Edit</button><button class="xs sec" onClick=${() => act('item.duplicate', { id: i.id })}>Copy</button>${i.kind !== 'manual' && html`<button class=${'xs ' + (s.library.flagged?.[i.id] ? 'warn' : 'sec')} aria-label="Never play it again" onClick=${() => act('item.flag', { itemId: i.id, off: !!s.library.flagged?.[i.id] }, s.library.flagged?.[i.id] ? 'It can come again' : 'It is in the box for bad questions now')}>🚩</button><button class=${'xs ' + (s.library.usuk?.[i.id] ? 'warn' : 'sec')} aria-label="Only for people from the USA or the UK" onClick=${() => act('item.usuk', { itemId: i.id, off: !!s.library.usuk?.[i.id] }, s.library.usuk?.[i.id] ? 'It can come again' : 'It is in the box for the USA and the UK now')}>🗽</button>`}<button class="xs ghost" onClick=${() => confirm(`Delete "${i.title}"?`) && act('item.delete', { id: i.id })}>Delete</button></div></div>`)}
      ${items.length === 0 && html`<p class="muted">No questions yet.</p>`}</div></div>
    <details class="card mt"><summary>Credits</summary><p class="small muted"><b>Guess the doodle:</b> The Quick, Draw! Dataset, made available by Google under CC BY 4.0 (creativecommons.org/licenses/by/4.0). A selection, shown centred and with rounded lines.<br/><b>Guess the sound:</b> public domain recordings from freesound.org, collected in ESC-50 by Karol J. Piczak.<br/><b>General knowledge:</b> open-quiz-bank by Tamino Martinius (public domain); Quizify by Markus Holzhäuser (MIT); downloads from Open Trivia DB (CC BY-SA 4.0).<br/><b>Pin it on the map, Guess the country:</b> maps from Natural Earth (public domain). Neighbours: mledoze/countries (ODbL).<br/><b>What is it called?:</b> paintings from The Metropolitan Museum of Art, New York (Open Access, CC0).<br/><b>Higher or lower:</b> country numbers from the World Bank, World Development Indicators (CC BY 4.0), rounded.<br/><b>Flags:</b> flag-icons by Panayiotis Lipiridis (MIT licence).</p></details></div>`;
}

function Media({ s, act, toast }) {
  const [prog, setProg] = useState(null); const [err, setErr] = useState(''); const [tick, setTick] = useState({});
  const songs = s.library.media.filter(m => m.type === 'audio'), ticked = songs.filter(m => tick[m.id]).map(m => m.id);
  const make = (game, ids) => act('media.songs', { game, mediaIds: ids }, game === 'reverse' ? 'Added to the Reverse music quiz' : 'Music questions created');
  const up = file => new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/host/media'); x.setRequestHeader('x-host', '1');
    x.upload.onprogress = e => e.lengthComputable && setProg({ name: file.name, pct: Math.round(e.loaded / e.total * 100) });
    x.onload = () => x.status < 300 ? res() : rej(new Error((JSON.parse(x.responseText || '{}')).error || 'Upload failed'));
    x.onerror = () => rej(new Error('Upload failed')); mediaDuration(file).then(dur => { const fd = new FormData(); if (dur) fd.append('duration', String(dur)); fd.append('file', file); x.send(fd); });
  });
  const pick = async files => { setErr(''); try { for (const f of files) await up(f); toast('Uploaded'); } catch (e) { setErr(e.message); } setProg(null); };
  return html`<div><div class="card"><h3>Upload</h3><p class="small muted">Use MP4 (H.264) for videos — it plays on every device. You can upload straight from your phone.</p>
    <input type="file" multiple accept="video/*,audio/*,image/*" onChange=${e => pick([...e.target.files])} />
    ${prog && html`<div class="timer"><div class="bar"><i style=${`width:${prog.pct}%`}></i></div><span>${prog.pct}%</span></div><p class="small muted">${prog.name}</p>`}${err && html`<div class="err">${err}</div>`}</div>
    <div class="card"><h3>📁 GameNightSongs</h3>
      <p class="small muted">Your songs belong in this folder on the laptop. It has a sub-folder for the music quiz, the reverse music quiz and musical chairs. New songs appear in the game by themselves.</p>
      <p class="small"><code>${s.info?.songsDir || ''}</code></p>
      <button class="block" onClick=${() => act('songs.open', {}, 'The folder is open on the laptop. Put your songs in it.')}>🎵 <span>Add songs</span></button>
      <button class="sec block mt" onClick=${() => act('songs.rescan', {}, 'Looking for new songs…')}>🔄 <span>Look for new songs</span></button>
      ${s.info?.songs && html`<p class="small mt">${s.info.songs.error ? '⚠ ' + s.info.songs.error : `Last scan: ${s.info.songs.total} song file(s), ${s.info.songs.added} added, ${s.info.songs.removed} removed.`}</p>`}</div>
    ${songs.length > 0 && html`<div class="card"><h3>🎵 Music quizzes</h3>
      <p class="small muted">Every song you upload becomes a <b>Music quiz</b> question automatically: the answer is the song title taken from the file name (e.g. <i>Queen - Bohemian Rhapsody.m4a</i> → "Bohemian Rhapsody"), and the clip starts at a different place each time (45 seconds; the game master can add +30 s). Rename a file with ✎ if the title is wrong. For the <b>Reverse music quiz</b> (only your most famous songs) tick the songs below and press the second button — they move out of the normal quiz.</p>
      <button class="block sec" onClick=${() => make('music', [])}>Create questions for all songs that have none</button>
      <button class="block mt" disabled=${!ticked.length} onClick=${() => make('reverse', ticked)}>⏪ Put the ${ticked.length} ticked song(s) into the Reverse music quiz</button></div>`}
    <div class="card"><h3>Media library</h3><div class="list">${s.library.media.map(m => html`<div class="row gap" key=${m.id}>
      ${m.type === 'audio' && html`<input type="checkbox" checked=${!!tick[m.id]} onChange=${e => setTick({ ...tick, [m.id]: e.target.checked })} />`}${m.type === 'image' ? html`<img src=${m.url} style="width:54px;height:54px;object-fit:cover;border-radius:8px" />` : html`<span class="avatar" style="width:54px;height:54px;border-radius:8px">${m.type === 'video' ? '🎞' : '🎵'}</span>`}
      <div class="grow"><b>${m.name}</b><div class="small muted">${(m.size / 1048576).toFixed(1)} MB · used in ${s.library.items.filter(i => i.mediaId === m.id).length} question(s)</div></div>
      <button class="xs sec" onClick=${() => { const n = prompt('Rename', m.name); if (n) act('media.rename', { id: m.id, name: n }); }}>✎</button><button class="xs ghost" onClick=${() => confirm(`Remove "${m.name}"?`) && act('media.delete', { id: m.id })}>✕</button></div>`)}
      ${s.library.media.length === 0 && html`<p class="muted">No media uploaded yet.</p>`}</div></div></div>`;
}

function Playlists({ s, act }) {
  const [edit, setEdit] = useState(null); const items = s.library.items; const byId = Object.fromEntries(items.map(i => [i.id, i]));
  if (edit) {
    return html`<div class="card"><h3>${edit.id ? 'Edit' : 'New'} game</h3><div class="grid2"><div><label>Name</label><input value=${edit.name} onInput=${e => setEdit({ ...edit, name: e.target.value })} /></div><div><label>Icon</label><input value=${edit.icon || ''} onInput=${e => setEdit({ ...edit, icon: e.target.value })} maxlength="4" /></div></div>
      <label>Rules shown on the TV and phones before the game</label><textarea value=${edit.rules || ''} onInput=${e => setEdit({ ...edit, rules: e.target.value })}></textarea>
      <label>Read-aloud explanation (only you see it; {rounds} = number of rounds)</label><textarea value=${edit.hostNote || ''} onInput=${e => setEdit({ ...edit, hostNote: e.target.value })}></textarea>
      <div class="grid2"><div><label>Rounds to play (0 = all)</label><input type="number" min="0" value=${edit.roundsToPlay || 0} onInput=${e => setEdit({ ...edit, roundsToPlay: e.target.value })} /></div><p class="small muted" style="align-self:end">🎲 <span>The questions always come in a random order.</span></p></div>
      <label><span>Questions</span> (${edit.itemIds.length})</label><div class="list">${edit.itemIds.map((id, i) => html`<div class="row gap" key=${id + i}><span class="muted">${i + 1}.</span><span class="grow">${byId[id]?.title || '(deleted)'}</span><button class="xs ghost" onClick=${() => setEdit({ ...edit, itemIds: edit.itemIds.filter((_, j) => j !== i) })}>✕</button></div>`)}</div>
      <label>Add a question</label><select value="" onChange=${e => e.target.value && setEdit({ ...edit, itemIds: [...edit.itemIds, e.target.value] })}><option value="">Choose…</option>${items.map(i => html`<option value=${i.id}>${i.title}</option>`)}</select>
      <div class="grid2 mt"><button class="sec" onClick=${() => setEdit(null)}>Cancel</button><button onClick=${async () => { await act('playlist.save', edit, 'Saved'); setEdit(null); }}>Save</button></div></div>`;
  }
  return html`<div><button class="block" onClick=${() => setEdit({ name: '', itemIds: [], icon: '🎮', rules: '', roundsToPlay: 0, shuffle: false, enabled: true })}>+ New game</button>
    ${(() => { const n = (s.programme || []).reduce((a, g) => a + (g.played || 0), 0); return n > 0 && html`<div class="card mt"><b>🗄 Played questions: ${n}</b><p class="small muted">Questions that were played are kept out of the next rounds. When a game runs short, move them back.</p><button class="block sec" onClick=${() => confirm('Move all played questions back into their games?') && act('played.restore', {}, 'All played questions moved back')}>↩ Move all played questions back</button></div>`; })()}
    <div class="card mt">${byCategory(s.library.playlists).map(c => html`<h3 class="mt" key=${c.id}>${c.icon} <span>${c.name}</span></h3><div class="list">${c.games.map(p => html`<div key=${p.id}><div class="row"><div class="grow"><b>${p.name}</b><div class="small muted">${p.icon || ''} ${p.itemIds.length} rounds${p.enabled === false ? ' · switched off' : ''}</div></div></div>
      <div class="row gap mt" style="justify-content:flex-end"><button class="xs" disabled=${['playing', 'paused'].includes(s.phase) || !p.itemIds.length} onClick=${() => act('playlist.play', { playlistId: p.id, index: 0 }, 'First round loaded')}>▶ Start</button><button class="xs sec" onClick=${() => setEdit({ ...p })}>Edit</button><button class="xs ghost" onClick=${() => confirm(`Delete "${p.name}"?`) && act('playlist.delete', { id: p.id })}>Delete</button></div></div>`)}</div>`)}
      ${s.library.playlists.length === 0 && html`<p class="muted">Games are ordered sets of questions with rules. Switch them on or off on the Live tab.</p>`}</div></div>`;
}

function Presets({ s, act }) {
  const [edit, setEdit] = useState(null);
  if (edit) return html`<div class="card"><h3>${edit.id ? 'Edit' : 'New'} scoring preset</h3><label>Name</label><input value=${edit.name} onInput=${e => setEdit({ ...edit, name: e.target.value })} />
    <${ScoringEditor} value=${edit.scoring} onChange=${v => setEdit({ ...edit, scoring: v })} />
    <div class="grid2 mt"><button class="sec" onClick=${() => setEdit(null)}>Cancel</button><button onClick=${async () => { await act('preset.save', edit, 'Saved'); setEdit(null); }}>Save</button></div></div>`;
  return html`<div><button class="block" onClick=${() => setEdit({ name: '', scoring: { ...s.library.presets[0].scoring, falseStartPenalty: undefined } })}>+ New preset</button>
    <div class="card mt"><p class="small muted">Presets are starting points. You can still tweak the scoring of any round just before it starts.</p><div class="list">${s.library.presets.map(p => html`<div key=${p.id}><div class="row"><div class="grow"><b>${p.name}</b><div class="small muted">max ${fmtPts(p.scoring.maxPoints)} · −${fmtPts(p.scoring.deduction)} per ${fmtPts(p.scoring.intervalSec)}s · min ${fmtPts(p.scoring.minPoints)} · limit ${p.scoring.timeLimitSec || '∞'}s</div></div></div>
      <div class="row gap mt" style="justify-content:flex-end"><button class="xs sec" onClick=${() => setEdit({ ...p, scoring: { ...p.scoring } })}>Edit</button><button class="xs sec" onClick=${() => setEdit({ name: p.name + ' (copy)', scoring: { ...p.scoring } })}>Copy</button><button class="xs ghost" onClick=${() => confirm(`Delete "${p.name}"?`) && act('preset.delete', { id: p.id })}>Delete</button></div></div>`)}</div></div></div>`;
}

export function Library(props) {
  const [sub, setSub] = useState('items');
  const subs = [['items', 'Questions'], ['media', 'Media'], ['playlists', 'Games'], ['presets', 'Scoring']];
  return html`<div><div class="seg" style="margin-bottom:12px">${subs.map(([k, l]) => html`<button key=${k} class=${sub === k ? 'on' : ''} onClick=${() => setSub(k)}>${l}</button>`)}</div>
    ${sub === 'items' && html`<${Items} ...${props} />`}${sub === 'media' && html`<${Media} ...${props} />`}${sub === 'playlists' && html`<${Playlists} ...${props} />`}${sub === 'presets' && html`<${Presets} ...${props} />`}</div>`;
}
