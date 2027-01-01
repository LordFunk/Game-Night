// Starter pack: scoring presets, original questions and the game programme. All questions are original wording.
// Games that need your own media (songs, flyover videos, pictures) are empty shells until you add content.
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuf = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const S = (o) => ({ maxPoints: 100, graceSec: 0, intervalSec: 0.2222, deduction: 1, minPoints: 10, timeLimitSec: 20, ...o });   // 100 points falling to 10 at the end of the time

const PRESETS = [
  { id: 'preset-flyover', name: 'Flyover 20 s (100 → 10)', scoring: S({ intervalSec: 0.2222, timeLimitSec: 20 }) },
  { id: 'preset-quick', name: 'Quick quiz 10 s', scoring: S({ intervalSec: 0.1111, timeLimitSec: 10 }) },
  { id: 'preset-slow', name: 'Take your time 20 s', scoring: S({ intervalSec: 0.2222, timeLimitSec: 20 }) },
  { id: 'preset-guess', name: 'Closest guess / stop the clock (100, −30 per place)', scoring: S({ intervalSec: 1, deduction: 30, timeLimitSec: 30 }) },
  { id: 'preset-reaction', name: 'Reaction test', scoring: S({ intervalSec: 0.0278, timeLimitSec: 5 }) },
  { id: 'preset-write', name: 'Write the answer (30 s, 100 → 10)', scoring: S({ graceSec: 3, intervalSec: 0.2967, timeLimitSec: 30 }) },
  { id: 'preset-knew', name: 'Crap, I knew that (15 s, 100 → 10)', scoring: S({ graceSec: 1.5, intervalSec: 0.1483, timeLimitSec: 15 }) },
  { id: 'preset-emoji', name: 'Emoji movies (30 s, one emoji after the other)', scoring: S({ graceSec: 1, intervalSec: 0.3187, timeLimitSec: 30 }) },
  { id: 'preset-anagram', name: 'Anagram 30 s', scoring: S({ intervalSec: 0.3333, timeLimitSec: 30 }) },
  { id: 'preset-list', name: 'List answers (10 points per correct item, 60 s)', scoring: S({ maxPoints: 10, deduction: 0, minPoints: 0, timeLimitSec: 60 }) },
  { id: 'preset-majority', name: 'Secret majority (50 points, 20 s)', scoring: S({ maxPoints: 50, deduction: 0, minPoints: 0, timeLimitSec: 20 }) },
  { id: 'preset-music', name: 'Song quiz 45 s', scoring: S({ intervalSec: 0.4945, timeLimitSec: 45 }) },
  { id: 'preset-quip', name: 'Funniest answer (write 60 s, then vote)', scoring: S({ maxPoints: 100, deduction: 0, timeLimitSec: 60 }) },
  { id: 'preset-draw', name: 'Draw it! (draw 120 s, then vote)', scoring: S({ maxPoints: 100, deduction: 0, timeLimitSec: 120 }) },
  { id: 'preset-blur', name: 'Picture reveal (unblur every 2 s)', scoring: S({ intervalSec: 0.2222, timeLimitSec: 20 }) },
  { id: 'preset-sound', name: 'Guess the sound (20 s, 100 → 10)', scoring: S({ graceSec: 1, intervalSec: 0.2088, timeLimitSec: 20 }) },
  { id: 'preset-doodle', name: 'Guess the doodle (18 s, 100 → 10)', scoring: S({ graceSec: 1, intervalSec: 0.1868, timeLimitSec: 18 }) },
  { id: 'preset-art', name: 'What is it called? (invent a title in 75 s, then vote)', scoring: S({ maxPoints: 100, deduction: 0, timeLimitSec: 75 }) },
  { id: 'preset-map', name: 'Pin it on the map (40 s, closer = more points)', scoring: S({ deduction: 0, timeLimitSec: 40 }) },
  { id: 'preset-outline', name: 'Guess the country (30 s, 100 → 10)', scoring: S({ graceSec: 1, intervalSec: 0.3187, timeLimitSec: 30 }) },
  { id: 'preset-hilo', name: 'Higher or lower (100 for 15 right answers)', scoring: S({ deduction: 0, timeLimitSec: 0 }) },
  { id: 'preset-cards', name: 'Fill in the blank (write in 60 s, then vote)', scoring: S({ maxPoints: 100, deduction: 0, timeLimitSec: 60 }) },
  { id: 'preset-order', name: 'Timeline (60 s, 100 points for the right order)', scoring: S({ deduction: 0, timeLimitSec: 60 }) },
  { id: 'preset-pictures', name: 'Picture reveal (10 s, 100 points counting down to 10)', scoring: S({ intervalSec: 0.1111, timeLimitSec: 10 }) }
];

const ITEMS = [];
const add = (id, o) => ITEMS.push({ id, kind: 'text', title: '', category: '', tags: [], prompt: '', answer: '', accepted: [], country: false, strictness: 'normal', mediaId: null, options: [], correctIndex: 0, presetId: 'preset-quick', videoOnPhones: false, explanation: '', flashSec: 0, blurStepSec: 0, startMode: 'start', startSec: 0, reverse: false, lowerIsBetter: false, needsMedia: false, readAloud: '', hideAfterSec: 3, ...o });
const choice = (id, o, correct, r) => { const order = shuf(o.options.map((_, k) => k), r); add(id, { ...o, kind: 'choice', options: order.map(k => o.options[k]), correctIndex: order.indexOf(correct) }); };

// --- warm-up samples (kept first, handy for rehearsal) ---
add('s-italy', { title: 'Sample: country (Italien)', category: 'Sample', prompt: 'Which country is this?', answer: 'Italien', country: true, presetId: 'preset-flyover' });
add('s-planet', { kind: 'choice', title: 'Sample: multiple choice', category: 'Sample', prompt: 'Which planet is closest to the sun?', options: ['Venus', 'Mercury', 'Mars', 'Earth'], correctIndex: 1, answer: 'Mercury' });
add('s-guess', { kind: 'guess', title: 'Sample: closest guess', category: 'Sample', prompt: 'How tall is the Eiffel Tower in metres?', answer: '330', presetId: 'preset-guess', explanation: 'Including its antenna' });
add('s-reaction', { kind: 'reaction', title: 'Sample: reaction test', category: 'Sample', prompt: 'Wait for GO — then tap as fast as you can!', presetId: 'preset-reaction' });

// --- 3 / 6 / 7 / 13: real-world games, you enter the points ---
add('m-darts', { kind: 'manual', title: 'Darts with the weak hand', category: 'Live', prompt: 'Darts with your weak hand — 6 throws, add up your points!' });
add('m-relay', { kind: 'manual', timed: true, lowerIsBetter: true, title: 'Three in a row relay', category: 'Live', prompt: 'Run back and forth, three in a row — one teammate must always run backwards!' });
add('m-padel', { kind: 'manual', timed: true, title: 'Padel ball rally', category: 'Live', prompt: 'Pass the padel ball back and forth, 5 m apart, without it touching the ground!', explanation: 'Enter each team\'s time in seconds — longest rally wins (untick "lower is better"). If you play for the fastest time instead, tick it in the question editor.' });
add('m-chop', { kind: 'manual', timed: true, lowerIsBetter: true, title: 'Chopstick run', category: 'Live', prompt: 'Carry 10 peanuts with chopsticks from point A to point B. Drop one and you go back for a new peanut. Fastest time wins!' });
add('m-cups', { kind: 'manual', timed: true, lowerIsBetter: true, title: 'Cup pyramid', category: 'Live', prompt: 'Build a cup pyramid — then take it down. Fastest team wins!' });

// --- 2: world flyover (attach your own NASA clips in Library → Media, then pick the clip in each question) ---
[['fl-1', 'Italy', 'Italia', 'Italy flyover', []], ['fl-2', 'United Kingdom', 'Storbritannien', 'England flyover', ['England', 'UK', 'Great Britain', 'Britain', 'Storbritannien', 'Vereinigtes Königreich', 'Großbritannien', 'Grossbritannien']],
 ['fl-3', 'Madagascar', 'Madagaskar', 'Madagascar flyover', ['Madagaskar']], ['fl-4', 'Iceland', 'Island', 'Iceland flyover', ['Island', 'Ísland']], ['fl-5', 'Japan', 'Japan', 'Japan flyover', ['Nippon']]].forEach(([id, a, , t, acc]) =>
  add(id, { title: t, category: 'World flyover', prompt: 'Which country are we flying over?', answer: a, accepted: acc, country: true, presetId: 'preset-flyover', needsMedia: true, explanation: id === 'fl-2' ? 'England — United Kingdom is also correct' : '' }));

// --- 4: write down countries & other lists (items l-eu, l-roman, l-viking first, then the extra lists) ---
const C = require('./seed-content');
const EU = 'Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Ireland, Italy, Latvia, Lithuania, Luxembourg, Malta, Netherlands, Poland, Portugal, Romania, Slovakia, Slovenia, Spain, Sweden';
const ROMAN = 'Italy, France, Spain, Portugal, United Kingdom, Belgium, Luxembourg, Netherlands, Switzerland, Austria, Germany, Hungary, Romania, Bulgaria, Greece, Turkey, Cyprus, Syria, Lebanon, Israel, Jordan, Egypt, Libya, Tunisia, Algeria, Morocco, Croatia, Slovenia, Serbia, Bosnia and Herzegovina, Montenegro, Albania, North Macedonia, Malta';
const VIKING = 'United Kingdom, Ireland, France, Germany, Netherlands, Belgium, Spain, Portugal, Italy, Morocco, Russia, Ukraine, Estonia, Latvia, Lithuania, Poland, Finland, Turkey';
add('l-eu', { kind: 'list', title: 'Countries in the EU', category: 'Lists', prompt: 'Write down as many EU member countries as you can!', answer: EU, country: true, presetId: 'preset-list', explanation: 'There are 27 member states.' });
add('l-roman', { kind: 'list', title: 'Countries that were part of the Roman Empire', category: 'Lists', prompt: 'Write down modern countries that were (partly) in the Roman Empire!', answer: ROMAN, country: true, presetId: 'preset-list', explanation: 'Borderline cases — judge unclear answers yourself in the host review.' });
add('l-viking', { kind: 'list', title: 'Countries raided by the Vikings', category: 'Lists', prompt: 'Write down modern countries that the Vikings raided!', answer: VIKING, country: true, presetId: 'preset-list', explanation: 'Borderline cases — judge unclear answers yourself in the host review.' });
C.LISTS.forEach(([title, prompt, answer, country, note], i) => add('l-' + (i + 4), { kind: 'list', title, category: 'Lists', prompt, answer, country, presetId: 'preset-list', explanation: note }));

// --- 5: Word scramble (English words, scrambled automatically) ---
{ const r = rng(7); C.ANAGRAMS.forEach((w, i) => {
  let sc = w.toUpperCase(); for (let k = 0; k < 40 && sc === w.toUpperCase(); k++) sc = w[0].toUpperCase() + shuf([...w.slice(1).toUpperCase()], r).join('');
  add('an-' + (i + 1), { title: 'Anagram: ' + w, category: 'Word scramble', prompt: 'Unscramble: ' + sc, answer: w, accepted: C.ANAGRAM_ALTS[w] || [], presetId: 'preset-anagram' }); }); }

// --- misheard phrases: players READ the funny phrase on their phone/TV and type what is really meant ---
C.MISHEARD.forEach(([heard, real], i) => add('mh-' + (i + 1), { title: 'Misheard: ' + real, category: 'Misheard phrases', prompt: `📖 Read it carefully: “${heard}” — what normal word or phrase is hiding in it?`, answer: real, strictness: 'generous', presetId: 'preset-slow', explanation: `${heard} → ${real}` }));

// --- 10: emoji movies ---
const twelve = e => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(e)].slice(0, 12).map(x => x.segment).join('');   // never more than 12 emojis
C.EMOJI.forEach(([e, t, alt], i) => add('e-' + (i + 1), { title: 'Emoji: ' + t, category: 'Emoji movies', prompt: twelve(e), answer: t, accepted: alt ? alt.split(', ') : [], presetId: 'preset-emoji' }));

// --- 11: stop the clock (c-1..c-4 keep their targets; the rest are generated) ---
{ const first = [7, 10, 13, 17], rest = []; for (let t = 5; t <= 30; t++) if (!first.includes(t)) rest.push(t); for (let t = 5.5; t <= 29.5; t += 1) rest.push(t);
  const r = rng(11), targets = [...first, ...shuf(rest, r)].slice(0, 50);
  targets.forEach((t, i) => add('c-' + (i + 1), { kind: 'stopclock', title: `Stop the clock at ${t} s`, category: 'Stop the clock', prompt: `Stop the clock at exactly ${t} seconds!`, answer: String(t), presetId: 'preset-guess', hideAfterSec: 3 })); }

// --- 14: word intruder ---
{ const r = rng(14); C.INTRUDERS.forEach((w, i) => choice('o-' + (i + 1), { title: 'Odd one out: ' + w[4], category: 'Word intruder', prompt: 'Which word does not belong?', options: w, explanation: 'The intruder: ' + w[4], presetId: 'preset-slow' }, 4, r)); }

// --- 17: secret majority ---
C.VOTES.forEach(([q, ...o], i) => add('v-' + (i + 1), { kind: 'majority', title: q, category: 'Secret majority', prompt: q, options: o, presetId: 'preset-majority' }));

// --- 18: triangle test (set the odd cup before you pour) ---
C.TRIANGLES.forEach((n, i) => add('t-' + (i + 1), { kind: 'choice', title: `Triangle test ${i + 1} (odd cup: ${n})`, category: 'Triangle test', prompt: 'Three cups: two are the same drink, one is different. Which cup is the odd one?', options: ['Cup 1', 'Cup 2', 'Cup 3'], correctIndex: n - 1, answer: `Cup ${n}`, presetId: 'preset-slow', explanation: `The odd cup was Cup ${n}. (Pour it that way — or edit the question to match.)` }));

// --- 19: general knowledge (original, international) ---
{ const r = rng(19); C.GK.forEach(([q, c, w1, w2, w3, cat], i) => choice('gq-' + (i + 1), { title: q.slice(0, 60), category: 'General knowledge', tags: [cat], prompt: q, options: [c, w1, w2, w3], presetId: 'preset-quick', level: 1 }, 0, r)); }

// --- 21: funniest answer (Quiplash style) ---
C.QUIPS.forEach((q, i) => add('q-' + (i + 1), { kind: 'quip', title: q, category: 'Funniest answer', prompt: q + '…', presetId: 'preset-quip' }));

// --- 22: Draw it! (draw in 120 s, then everyone ranks their top 3). Some prompts come with a rule that levels the field between good and bad drawers. ---
const DRAW = [
  ['A cat that is late for work', 'Eine Katze, die zu spät zur Arbeit kommt', 'En katt som är sen till jobbet', ''],
  ['The world\'s worst superhero', 'Der schlechteste Superheld der Welt', 'Världens sämsta superhjälte', 'mono'],
  ['A dinosaur at a birthday party', 'Ein Dinosaurier auf einer Geburtstagsparty', 'En dinosaurie på kalas', ''],
  ['A pirate on holiday', 'Ein Pirat im Urlaub', 'En pirat på semester', 'oneline'],
  ['A very tired robot', 'Ein sehr müder Roboter', 'En mycket trött robot', ''],
  ['A snowman in the desert', 'Ein Schneemann in der Wüste', 'En snögubbe i öknen', 'thick'],
  ['The monster under the bed on a bad day', 'Das Monster unter dem Bett an einem schlechten Tag', 'Monstret under sängen en dålig dag', ''],
  ['A fish riding a bicycle', 'Ein Fisch auf einem Fahrrad', 'En fisk på en cykel', 'twocolors'],
  ['An alien trying to cook dinner', 'Ein Außerirdischer, der Abendessen kocht', 'En utomjording som lagar middag', ''],
  ['A king who lost his crown', 'Ein König, der seine Krone verloren hat', 'En kung som tappat bort sin krona', 'oneline'],
  ['A penguin at the beach', 'Ein Pinguin am Strand', 'En pingvin på stranden', ''],
  ['A haunted sofa', 'Ein verhextes Sofa', 'En hemsökt soffa', 'mono'],
  ['A chicken with a plan', 'Ein Huhn mit einem Plan', 'En höna med en plan', ''],
  ['The worst haircut ever', 'Die schlimmste Frisur aller Zeiten', 'Den värsta frisyren någonsin', 'thick'],
  ['A giraffe in a small car', 'Eine Giraffe in einem kleinen Auto', 'En giraff i en liten bil', ''],
  ['A snail winning a race', 'Eine Schnecke, die ein Rennen gewinnt', 'En snigel som vinner ett lopp', 'oneline'],
  ['A vampire at the dentist', 'Ein Vampir beim Zahnarzt', 'En vampyr hos tandläkaren', ''],
  ['A dragon with a cold', 'Ein Drache mit Schnupfen', 'En drake med snuva', 'twocolors'],
  ['Grandma as a rock star', 'Oma als Rockstar', 'Mormor som rockstjärna', ''],
  ['A cow on the moon', 'Eine Kuh auf dem Mond', 'En ko på månen', 'mono'],
  ['A shark that is afraid of water', 'Ein Hai, der Angst vor Wasser hat', 'En haj som är rädd för vatten', ''],
  ['A very fancy potato', 'Eine sehr vornehme Kartoffel', 'En mycket fin potatis', 'thick'],
  ['A wizard stuck in traffic', 'Ein Zauberer im Stau', 'En trollkarl i trafikstockning', ''],
  ['A sleepy octopus', 'Ein müder Oktopus', 'En sömnig bläckfisk', 'twocolors']
];
DRAW.forEach(([en, de, sv, rule], i) => {
  add('dr-' + (i + 1), { kind: 'quip', draw: true, drawRule: rule, title: 'Draw: ' + en, category: 'Draw it!', prompt: en, presetId: 'preset-draw', i18n: { de: { title: 'Zeichnen: ' + de, prompt: de }, sv: { title: 'Rita: ' + sv, prompt: sv } } });
});

// ---------- translations (German, Swedish): attached by index to the English items above ----------
const { findCountries } = require('./answers');
const LANGDATA = { de: Object.assign({}, require('./i18n/de-a'), require('./i18n/de-b'), require('./i18n/de-c')), sv: Object.assign({}, require('./i18n/sv-a'), require('./i18n/sv-b'), require('./i18n/sv-c')) };
const byId = id => ITEMS.find(i => i.id === id);
const setI18n = (id, lang, o) => { const it = byId(id); if (it) { it.i18n = it.i18n || {}; it.i18n[lang] = o; } };
const mapOpts = (en, enSrc, trSrc) => en.map(o => trSrc[enSrc.indexOf(o)]);
const countryNames = (str, lang) => { const dn = new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' }); return str.split(',').map(x => x.trim()).filter(Boolean).map(n => { const code = [...findCountries(n)][0]; return (code && dn.of(code)) || n; }).join(', '); };
for (const lang of ['de', 'sv']) {
  const D = LANGDATA[lang], T = D.TXT;
  C.INTRUDERS.forEach((w, i) => { const tr = D.INTRUDERS[i], it = byId('o-' + (i + 1)); setI18n('o-' + (i + 1), lang, { prompt: T.odd, options: mapOpts(it.options, w, tr), explanation: T.oddExpl + tr[4] }); });
  C.VOTES.forEach(([q, ...o], i) => { const tr = D.VOTES[i]; setI18n('v-' + (i + 1), lang, { prompt: tr[0], options: tr.slice(1) }); });
  C.GK.forEach(([q, c, w1, w2, w3], i) => { const tr = D.GK[i], it = byId('gq-' + (i + 1)); setI18n('gq-' + (i + 1), lang, { prompt: tr[0], options: mapOpts(it.options, [c, w1, w2, w3], tr.slice(1)) }); });
  C.EMOJI.forEach((e, i) => { const [title, alt] = D.EMOJI[i]; setI18n('e-' + (i + 1), lang, { answer: title, accepted: alt ? alt.split(', ') : [] }); });
  D.QUIPS.forEach((q, i) => setI18n('q-' + (i + 1), lang, { prompt: q }));
  ['l-eu', 'l-roman', 'l-viking'].forEach(id => { const it = byId(id), key = { 'l-eu': 'eu', 'l-roman': 'roman', 'l-viking': 'viking' }[id]; setI18n(id, lang, { prompt: T[key], answer: countryNames(it.answer, lang), explanation: id === 'l-eu' ? T.euExpl : T.borderline }); });
  C.LISTS.forEach(([title, prompt, answer, country], i) => { const [t, p, note, manual] = D.LISTS[i]; setI18n('l-' + (i + 4), lang, { title: t, prompt: p, answer: country ? countryNames(answer, lang) : manual, explanation: note }); });
  for (let n = 1; n <= 5; n++) setI18n('fl-' + n, lang, { prompt: T.flyover, explanation: n === 2 ? T.flyoverUk : '' });
  ITEMS.filter(i => i.id.startsWith('c-')).forEach(i => setI18n(i.id, lang, { prompt: T.stop(i.answer) }));
  for (const [id, text] of Object.entries(T.manual)) if (!id.endsWith('Expl')) setI18n(id, lang, { prompt: text, explanation: id === 'm-padel' ? T.manual['m-padelExpl'] : '' });
  setI18n('s-italy', lang, { prompt: T.samples.italy }); setI18n('s-planet', lang, { prompt: T.samples.planet, options: T.samples.planetOpts, answer: T.samples.planetOpts[1] });
  setI18n('s-guess', lang, { prompt: T.samples.guess, explanation: T.samples.guessExpl }); setI18n('s-reaction', lang, { prompt: T.samples.reaction });
  ITEMS.filter(i => i.id.startsWith('t-')).forEach(i => setI18n(i.id, lang, { prompt: T.triangle, options: [1, 2, 3].map(n => `${T.cup} ${n}`) }));
  // sets that only make sense in one language: own anagram words and own misheard phrases
  const r = rng(lang === 'de' ? 17 : 23);
  D.ANAGRAMS.forEach((w, i) => { let sc = w.toUpperCase(); for (let k = 0; k < 40 && sc === w.toUpperCase(); k++) sc = w[0].toUpperCase() + shuf([...w.slice(1).toUpperCase()], r).join('');
    add(`an-${lang}-${i + 1}`, { title: 'Anagram: ' + w, category: 'Word scramble', prompt: T.unscramble + sc, answer: w, accepted: lang === 'de' ? { Insel: ['Linse'], Nebel: ['Leben'], Ferien: ['Reifen'], Ampel: ['Palme'] }[w] || [] : [], presetId: 'preset-anagram', langs: [lang] }); });
  D.MISHEARD.forEach(([heard, real], i) => add(`mh-${lang}-${i + 1}`, { title: 'Misheard: ' + real, category: 'Misheard phrases', prompt: `${T.misheard} „${heard}“`, answer: real, strictness: 'generous', presetId: 'preset-slow', explanation: `${heard} → ${real}`, langs: [lang] }));
}
// ---------- v0.9.43: more of everything (tools/data/*.txt → tools/make-more.js → lib/more.json), at least 250 per game ----------
{ const M = require('./more.json'), TT = { de: LANGDATA.de.TXT, sv: LANGDATA.sv.TXT }, L2 = ['de', 'sv'], TOP = { de: LANGDATA.de.TOPIC, sv: LANGDATA.sv.TOPIC };
  // t = [English, German, Swedish], each [right answer or first option, …]; the options are shuffled the same way in all languages
  const tri = (id, o, t, correct, r, i18n) => { const order = shuf(t[0].map((_, k) => k), r); add(id, { ...o, kind: 'choice', options: order.map(k => t[0][k]), correctIndex: order.indexOf(correct), i18n: Object.fromEntries(L2.map((l, k) => [l, { ...i18n(l, k + 1), options: order.map(j => t[k + 1][j]) }])) }); };
  const n0 = pfx => ITEMS.filter(i => new RegExp('^' + pfx + '-\\d+$').test(i.id)).length;
  { const alt = { teacher: ['cheater'], Insel: ['Linse'], Nebel: ['Leben'], Ferien: ['Reifen'], Ampel: ['Palme'], bedroom: ['boredom'], bowling: ['blowing'], castle: ['cleats'], dessert: ['deserts'], forest: ['foster', 'fortes'], insect: ['incest'], ladder: ['larded'], theatre: ['theater'], ghost: ['goths'], soldier: ['solider'] };
    for (const l of ['en', 'de', 'sv']) { const r = rng(2412 + l.charCodeAt(0)), pre = l === 'en' ? 'an' : 'an-' + l, base = l === 'en' ? C.ANAGRAMS.length : LANGDATA[l].ANAGRAMS.length;
      M.anagrams[l].forEach((w, i) => { const U = w.replace(/ß/g, 'ẞ').toUpperCase(); let sc = U; for (let k = 0; k < 60 && (sc === U || sc[1] === U[1] && k < 30); k++) sc = U[0] + shuf([...U.slice(1)], r).join('');
        add(`${pre}-${base + i + 1}`, { title: 'Anagram: ' + w, category: 'Word scramble', prompt: (l === 'en' ? 'Unscramble: ' : TT[l].unscramble) + sc, answer: w, accepted: alt[w] || [], presetId: 'preset-anagram', langs: [l] }); }); } }
  { const cut = s => { const k = s.search(/( –|:|, | \()/); return k > 3 ? [s.slice(0, k)] : []; }, n = n0('e'); M.emoji.forEach(([e, ...t], i) => { const all = [...new Set([...t, ...t.flatMap(cut)])];
    add('e-' + (n + i + 1), { title: 'Emoji: ' + t[0], category: 'Emoji movies', prompt: twelve(e), answer: t[0], accepted: all.filter(x => x !== t[0]), presetId: 'preset-emoji', i18n: Object.fromEntries(L2.map((l, k) => [l, { answer: t[k + 1], accepted: all.filter(x => x !== t[k + 1]) }])) }); }); }
  // Who is lying? (tools/data/lies4.txt) and What came first? (tools/data/first4.txt), v1.6: harder, four answers, and the truth at the end
  { const r = rng(2613); require('./lies.json').forEach((t, i) => { const topic = t[3][0]; tri('li-' + (i + 1), { title: 'Lie: ' + topic + ' ' + (i + 1), category: 'Who is lying', prompt: `Who is lying? One of these facts about ${topic.toLowerCase()} is a lie.`, explanation: t[0][4], presetId: 'preset-slow' }, t.slice(0, 3).map(x => x.slice(0, 4)), 3, r, (l, k) => ({ prompt: TT[l].lie(TOP[l][topic]), explanation: t[k][4] })); }); }
  { const r = rng(2615); require('./four.json').forEach((t, i) => tri('ff-' + (i + 1), { title: `First: ${t[0][0]}`, category: 'What came first', prompt: 'Which came first?', explanation: t[0][4], presetId: 'preset-quick' }, t.map(x => x.slice(0, 4)), 0, r, (l, k) => ({ prompt: TT[l].first, explanation: t[k][4] }))); }
  { const n = n0('o'), r = rng(2414), w = (y, k) => (y ? ' (' + y[k] + ')' : ''); M.intruders.forEach(({ t, why }, i) => tri('o-' + (n + i + 1), { title: 'Odd one out: ' + t[0][4], category: 'Word intruder', prompt: 'Which word does not belong?', explanation: 'The intruder: ' + t[0][4] + w(why, 0), presetId: 'preset-slow' }, t, 4, r, (l, k) => ({ prompt: TT[l].odd, explanation: TT[l].oddExpl + t[k][4] + w(why, k) }))); }
  { const n = n0('v'); M.votes.forEach((t, i) => add('v-' + (n + i + 1), { kind: 'majority', title: (t[0][0] + ' ' + t[0].slice(1).join(' / ')).slice(0, 80), category: 'Secret majority', prompt: t[0][0], options: t[0].slice(1), presetId: 'preset-majority', i18n: Object.fromEntries(L2.map((l, k) => [l, { prompt: t[k + 1][0], options: t[k + 1].slice(1) }])) })); }
  require('./who.json').forEach((t, i) => add('vw-' + (i + 1), { kind: 'majority', who: true, title: t[0], category: 'Secret majority', prompt: t[0], options: ['?', '??'], presetId: 'preset-majority', i18n: Object.fromEntries(L2.map((l, k) => [l, { prompt: t[k + 1] }])) }));   // Which of us …? The players are the answers
  { const n = n0('q'); M.quips.forEach((t, i) => add('q-' + (n + i + 1), { kind: 'quip', title: t[0], category: 'Funniest answer', prompt: t[0] + '…', presetId: 'preset-quip', i18n: Object.fromEntries(L2.map((l, k) => [l, { prompt: t[k + 1] + '…' }])) })); }
  { const n = n0('dr'); M.draw.forEach(([en, de, sv, rule], i) => add('dr-' + (n + i + 1), { kind: 'quip', draw: true, drawRule: rule, title: 'Draw: ' + en, category: 'Draw it!', prompt: en, presetId: 'preset-draw', i18n: { de: { title: 'Zeichnen: ' + de, prompt: de }, sv: { title: 'Rita: ' + sv, prompt: sv } } })); }
  { const n = n0('l') + 3; M.lists.forEach(({ country, t }, i) => add('l-' + (n + i + 1), { kind: 'list', title: t[0][0], category: 'Lists', prompt: t[0][1], answer: t[0][2], country, presetId: 'preset-list', explanation: t[0][3], i18n: Object.fromEntries(L2.map((l, k) => [l, { title: t[k + 1][0], prompt: t[k + 1][1], answer: t[k + 1][2], explanation: t[k + 1][3] }])) })); }
}
ITEMS.filter(i => /^(an|mh)-\d+$/.test(i.id)).forEach(i => { i.langs = ['en']; });
// majority prompt for English items stays as is; manual/other neutral items without text are covered above

// Picture quiz: 50 drawn pictures (tools/make-pictures.js), each with several questions; one of them is drawn at random every time.
// Numbers stay in their order, but the right one stands anywhere in the row (it used to be the second one nearly always).
const slide = (() => { const r = rng(2612); return q => { const n = q.en.slice(1).map(Number); if (!n.every((v, i) => Number.isInteger(v) && (!i || v === n[i - 1] + 1))) return q; const right = n[q.correct], at = Math.min(Math.floor(r() * 4), right), row = n.map((_, i) => String(right - at + i)); return { ...q, correct: at, ...Object.fromEntries(['en', 'de', 'sv'].map(l => [l, [q[l][0], ...row]])) }; }; })();
for (const pic of require('./picture-quiz.json')) {
  const v = pic.q.map(slide).map(q => ({ prompt: q.en[0], options: q.en.slice(1), correctIndex: q.correct, tints: q.tints || null, i18n: Object.fromEntries(['de', 'sv'].map(l => [l, { prompt: q[l][0], options: q[l].slice(1) }])) }));
  add(pic.id, { kind: 'choice', title: 'Picture: ' + pic.title, category: 'Picture quiz', ...v[0], variants: v, art: pic.file, flashSec: 5, countdownSec: 3, videoOnPhones: true, presetId: 'preset-quick', tags: ['picture'] });
}
// 1,000 trivia questions in English and 1,000 in German (open-quiz-bank by Tamino Martinius, public domain / CC0).
const CATS = { popculture: 'Pop culture', videogames: 'Video games' };
// A row that was taken out stays in the file as null, so that the numbers (and with them the "already played" marks) never move. level: 1 easy, 2 medium, 3 hard.
const levelTag = { 1: 'easy', 2: 'medium', 3: 'hard' };
// The English questions again in German and Swedish (lib/trivia-translated.json: item id → { de: [question, right, wrong, wrong, wrong], sv: … }); the answers stand in the same places as in English.
const TRANSLATED = require('./trivia-translated.json');
const inOther = (id, order) => { const T = TRANSLATED[id]; return T ? { langs: ['en', ...Object.keys(T)], i18n: Object.fromEntries(Object.entries(T).map(([l, t]) => [l, { title: t[0].slice(0, 60), prompt: t[0], options: order.map(k => t[k + 1]) }])) } : {}; };
for (const [lang, sd] of [['en', 77], ['de', 78], ['sv', 79]]) { const rq = rng(sd); require(`./trivia-${lang}.json`).forEach((row, i) => { if (!row) return; const [q, a, b, c2, d, cat, level] = row, order = shuf([0, 1, 2, 3], rq), o = order.map(k => [a, b, c2, d][k]), id = `tq-${lang}-${i + 1}`; add(id, { kind: 'choice', title: q.slice(0, 60), category: 'General knowledge', tags: [cat, levelTag[level]], prompt: q, options: o, correctIndex: o.indexOf(a), presetId: 'preset-quick', langs: [lang], level, ...inOther(id, order) }); }); }
{ const rq = rng(80); require('./trivia-own.json').forEach((row, i) => { if (!row) return; const { l, en, de, sv } = row; const order = shuf([1, 2, 3, 4], rq), op = t => order.map(k => t[k]); add('to-' + (i + 1), { kind: 'choice', title: en[0].slice(0, 60), category: 'General knowledge', tags: ['own', levelTag[l]], prompt: en[0], options: op(en), correctIndex: order.indexOf(1), presetId: 'preset-quick', level: l, i18n: { de: { prompt: de[0], options: op(de) }, sv: { prompt: sv[0], options: op(sv) } } }); }); }

// More questions, picked from Quizify (MIT licence, see docs/SOUND-CREDITS.md), each one checked, with a fourth answer written for this game.
{ const rq = rng(81); require('./trivia-more-en.json').forEach((row, i) => { if (!row) return; const [q, a, b, c, d, cat, level] = row, order = shuf([0, 1, 2, 3], rq), o = order.map(k => [a, b, c, d][k]), id = 'tx-' + (i + 1); add(id, { kind: 'choice', title: q.slice(0, 60), category: 'General knowledge', tags: [cat, levelTag[level]], prompt: q, options: o, correctIndex: o.indexOf(a), presetId: 'preset-quick', langs: ['en'], level, ...inOther(id, order) }); }); }

// Guess the sound (tools/data/sounds.txt) and Guess the doodle (tools/data/doodles.txt): 4 answers, three of the four wrong ones; the recording or drawing is picked at random.
const PICK4 = (a, wrong, r) => { const w = shuf(wrong, r).slice(0, 3), o = shuf([a, ...w], r), i = o.indexOf(a); return { options: o.map(x => x[0]), correctIndex: i, L: Object.fromEntries(['de', 'sv'].map((l, k) => [l, o.map(x => x[k + 1])])) }; };
{ const P = { en: 'What do you hear?', de: 'Was hörst du?', sv: 'Vad hör du?' }, r = rng(330);
  // Every recording is a round of its own; group keeps two rounds with the same answer out of one evening.
  const quiz = require('./sound-quiz.json'), one = (id, s, f) => { const v = Array.from({ length: 4 }, () => { const o = PICK4(s.a, s.wrong, r); return { options: o.options, correctIndex: o.correctIndex, sound: f[0], soundSec: f[1], i18n: { de: { prompt: P.de, options: o.L.de }, sv: { prompt: P.sv, options: o.L.sv } } }; });
    add(id, { kind: 'choice', title: 'Sound: ' + s.a[0], category: 'Guess the sound', prompt: P.en, icon: s.icon, ...v[0], variants: v, presetId: 'preset-sound', tags: ['sound'], group: 'sound:' + s.a[0] }); };
  quiz.forEach((s, n) => one('sn-' + (n + 1), s, s.files[0]));
  let k = quiz.length; for (const s of quiz) for (const f of [...s.files.slice(1), ...(s.more || [])]) one('sn-' + (++k), s, f);
}
{ const P = { en: 'What is being drawn?', de: 'Was wird hier gezeichnet?', sv: 'Vad ritas här?' }, r = rng(331);
  require('./doodle-quiz.json').forEach((s, n) => {
    const v = Array.from({ length: Math.max(3, s.d.length) }, (_, k) => { const o = PICK4(s.a, s.wrong, r); return { options: o.options, correctIndex: o.correctIndex, doodle: String(s.d[k % s.d.length]), i18n: { de: { prompt: P.de, options: o.L.de }, sv: { prompt: P.sv, options: o.L.sv } } }; });
    add('dd-' + (n + 1), { kind: 'choice', title: 'Doodle: ' + s.a[0], category: 'Guess the doodle', prompt: P.en, ...v[0], variants: v, videoOnPhones: true, countdownSec: 3, presetId: 'preset-doodle', tags: ['doodle'] });
  }); }
// Timeline: put five events in order (tools/make-timeline.js)
require('./timeline-quiz.json').forEach((s, n) => add('tl-' + (n + 1), { kind: 'order', title: 'Timeline ' + (n + 1), category: 'Timeline', prompt: 'Put these events in order!', answer: s.en, presetId: 'preset-order', i18n: { de: { title: 'Zeitstrahl ' + (n + 1), prompt: 'Bringt sie in die richtige Reihenfolge!', answer: s.de }, sv: { title: 'Tidslinje ' + (n + 1), prompt: 'Sätt händelserna i rätt ordning!', answer: s.sv } } }));

// Pin it on the map (tools/data/places.txt)
require('./places.json').forEach((p, n) => { const T = /^the (pyramids|(Niagara|Victoria|Iguazú) Falls|Galápagos|white cliffs|chalk cliffs|Shetland|Cliffs|Faroe)/.test(p.t[0]) ? ['Where are', 'Wo sind', 'Var ligger'] : ['Where is', 'Wo ist', 'Var ligger'], cap = s => s[0].toUpperCase() + s.slice(1);
  add('pn-' + (n + 1), { kind: 'pin', title: 'Map: ' + p.t[0], category: 'Pin it on the map', prompt: `${T[0]} ${p.t[0]}?`, answer: `${p.lat}, ${p.lon}`, place: cap(p.t[0]), scope: p.scope, cc: p.cc, presetId: 'preset-map', tags: [p.scope === 'E' ? 'europe' : 'world'], i18n: Object.fromEntries(['de', 'sv'].map((l, k) => [l, { title: ['Karte: ', 'Karta: '][k] + p.t[k + 1], prompt: `${T[k + 1]} ${p.t[k + 1]}?`, place: cap(p.t[k + 1]) }])) }); });
// Guess the country: the outline comes from public/map.json. All countries of the world except tiny ones without a shape (Monaco, Vatican City) and small islands far from everything.
{ const { nameOf, ACCEPT } = require('./countries');
  require('./country-quiz.json').forEach(([idx, cc]) => add('co-' + cc, { title: 'Country: ' + nameOf(cc, 'en'), category: 'Guess the country', prompt: 'Which country is this?', answer: nameOf(cc, 'en'), accepted: ACCEPT[cc] || [], country: true, outline: idx, videoOnPhones: false, countdownSec: 3, presetId: 'preset-outline', tags: ['geography'], i18n: { de: { title: 'Land: ' + nameOf(cc, 'de'), prompt: 'Welches Land ist das?', answer: nameOf(cc, 'de') }, sv: { title: 'Land: ' + nameOf(cc, 'sv'), prompt: 'Vilket land är det här?', answer: nameOf(cc, 'sv') } } })); }
// Games without questions: every round is one whole game, so the same ones can come back every evening
[['pc', 'chairs', 5, '🪑', 'Musical chairs', 'Reise nach Jerusalem', 'Hela havet stormar'], ['pl', 'light', 10, '🚦', 'Red light, green light', 'Rotes Licht, grünes Licht', 'Rött ljus, grönt ljus'], ['pt', 'croc', 8, '🐊', 'Bad tooth', 'Fauler Zahn', 'Den onda tanden']].forEach(([k, party, n, icon, en, de, sv]) => { for (let i = 1; i <= n; i++) add(`${k}-${i}`, { kind: 'party', party, title: en, category: en, prompt: '', icon, countdownSec: 3, presetId: 'preset-hilo', i18n: { de: { title: de, prompt: '' }, sv: { title: sv, prompt: '' } } }); });
// Higher or lower: every round is one topic with a new chain each time
require('./hilo').SETS.forEach(s => add('hl-' + s.id, { kind: 'hilo', title: 'Higher or lower: ' + require('./hilo').topic(s, 0), category: 'Higher or lower', prompt: require('./hilo').topic(s, 0), setId: s.id, group: 'hilo:' + s.id, icon: s.icon, countdownSec: 3, presetId: 'preset-hilo', i18n: { de: { title: 'Höher oder tiefer: ' + require('./hilo').topic(s, 1), prompt: require('./hilo').topic(s, 1) }, sv: { title: 'Högre eller lägre: ' + require('./hilo').topic(s, 2), prompt: require('./hilo').topic(s, 2) } } }));
// Fill in the blank (tools/data/cards-*.txt)
require('./cards-prompts.json').forEach((c, n) => add('fb-' + (n + 1), { kind: 'quip', cards: true, adult: !!c.a, title: c.t[0].slice(0, 70), category: 'Fill in the blank', prompt: c.t[0], presetId: 'preset-cards', tags: c.a ? ['adult'] : [], i18n: { de: { title: c.t[1].slice(0, 70), prompt: c.t[1] }, sv: { title: c.t[2].slice(0, 70), prompt: c.t[2] } } }));
// Crap, I knew that: questions everybody should know, the answer is typed. lib/knew.json: q/a/why in English, German, Swedish; ok = what counts too; n = the answer is a number
const knewItem = k => { const N = k.n !== undefined, A = l => (N ? String(k.n).replace('-', '−') : k.a[l]), t = l => ({ title: k.q[l].slice(0, 70), prompt: k.q[l], answer: A(l), explanation: k.why?.[l] || '' });
  return { ...t(0), category: 'Crap, I knew that', accepted: N ? k.ok || [] : [...new Set([...k.a, ...k.ok])], country: true, presetId: 'preset-knew', typed: { n: N ? k.n : null, wrong: k.wrong, by: { own: k.wrong } }, i18n: { de: t(1), sv: t(2) } }; };
require('./knew.json').forEach(k => add('kn-' + k.id, knewItem(k)));
// What is it called? (tools/data/paintings.txt, pictures public/pictures/pNNN.jpg)
require('./paintings.json').forEach(p => add('art-' + p.n, { kind: 'bluff', title: 'Painting: ' + p.t[0], category: 'What is it called?', prompt: 'What is this picture called?', answer: p.t[0], accepted: p.t, art: `p${p.n}.jpg`, videoOnPhones: true, countdownSec: 1, presetId: 'preset-art', explanation: p.by, fun: +p.n <= 134 || +p.n >= 293 || [168, 186, 285, 286].includes(+p.n) ? 1 : 0, tags: ['art'], i18n: { de: { title: 'Gemälde: ' + p.t[1], prompt: 'Wie heißt dieses Bild?', answer: p.t[1] }, sv: { title: 'Målning: ' + p.t[2], prompt: 'Vad heter den här tavlan?', answer: p.t[2] } } }));

// From memory (lib/shapes.js)
require('./shapes').LIST.forEach(x => add('me-' + x.id, { kind: 'party', party: 'memory', shape: x.id, title: 'From memory: ' + x.names[0], category: 'From memory', prompt: '', answer: x.names[0], icon: '🖍️', countdownSec: 3, presetId: 'preset-hilo', i18n: { de: { title: 'Aus dem Gedächtnis: ' + x.names[1], prompt: '', answer: x.names[1] }, sv: { title: 'Ur minnet: ' + x.names[2], prompt: '', answer: x.names[2] } } }));

const ids = pfx => ITEMS.filter(i => i.id.startsWith(pfx)).map(i => i.id);
// Content games shuffle and play a default number of rounds; the host changes that before the evening.
const G = (id, name, icon, rules, hostNote, itemIds, o = {}) => ({ id, name, icon, rules, hostNote, itemIds, roundsToPlay: 0, shuffle: false, enabled: itemIds.length > 0, ...o });
const RANDOM = n => ({ roundsToPlay: n, shuffle: true });
const GAMES = [
  G('game-music', 'Music quiz', '🎵', 'Name the song! Every clip starts at a different place in the song.', 'Music quiz, {rounds} songs. You have 45 seconds. Every clip starts at a different place in the song. Type the song title on your phone. Faster means more points. You can change your answer until the round ends, the last one counts.', [], RANDOM(10)),
  G('game-flyover', 'World flyover', '🌍', 'Watch the flyover and write down the country — the faster, the more points!', 'World flyover, {rounds} clips. You fly over a country. Type its name as soon as you know it. Points drop from 10 to 0 over 20 seconds; a wrong answer locks you out.', ids('fl-'), { enabled: false }),
  G('game-darts', 'Darts (weak hand)', '🎯', 'Throw 6 darts with your weak hand — add up your points.', 'Darts with your weak hand. First find out which hand is weaker. Everyone throws six darts; we add up the points. In teams the team total counts. I type in the scores.', ['m-darts']),
  G('game-countries', 'Write down countries & lists', '🗺️', 'Write down as many matching answers as you can before time runs out. Every right answer counts.', 'Lists. I give a topic and you have 60 seconds. Type as many answers as you can, separated by Enter or a space. Every right answer gives points, duplicates count once. Small typos are fine. Only words in the language of the game count.', ids('l-'), RANDOM(3)),
  G('game-anagram', 'Word scramble', '🔤', 'Unscramble the letters to find the English word. The first letter is already right.', 'Word scramble. The letters of an English word are scrambled, only the first letter is in the right place. Type the word. Faster means more points.', ids('an-'), RANDOM(10)),
  G('game-misheard', 'Misheard phrases', '🙉', 'Read the funny phrase — what normal word or phrase is hiding in it?', 'Misheard phrases. A funny phrase appears on the TV and on your phone. Read it — the way it sounds, a normal word or phrase is hiding in it. Write down what is really meant. No help from your neighbours!', ids('mh-'), RANDOM(10)),
  G('game-relay', 'Three in a row relay', '🏃', 'Run back and forth, three in a row. One teammate must always run backwards. Fastest team wins.', 'Relay: three in a row. Teams run back and forth, three in a row. One teammate must always run backwards. I time each team; fastest wins. I enter the times in seconds.', ['m-relay']),
  G('game-padel', 'Padel rally', '🎾', 'Pass the padel ball back and forth, 5 m apart, without it touching the ground. Team time counts.', 'Padel rally. Two teammates stand 5 metres apart and pass the ball back and forth without it touching the ground. We measure the time; the longest rally wins. I enter the seconds.', ['m-padel']),
  G('game-blur', 'Picture reveal', '🖼️', 'The picture slowly becomes clear — pick the right one of 4 as early as you can!', 'Picture reveal. A picture slowly becomes clear — sometimes blurred, sometimes pixelated, sometimes a mosaic, sometimes zooming out. You have 10 seconds and 4 answers on your phone. The sooner you pick the right one, the more points: 100 at the start, 10 at the end. A wrong answer gives nothing. The first tap counts, you cannot change it.', [], RANDOM(10)),
  G('game-reverse', 'Reverse music quiz', '⏪', 'The song plays backwards — name it!', 'Reverse music quiz. A famous refrain plays backwards on the TV. Type the song title. Faster means more points.', [], RANDOM(10)),
  G('game-emoji', 'Emoji movies', '🎬', 'Which movie is hiding behind the emojis?', 'Emoji movies. The emojis on the TV hide the title of a film. Type the movie title. Swedish and German titles count too.', ids('e-'), RANDOM(10)),
  G('game-stop', 'Stop the clock', '⏱️', 'Stop the clock as close to the target time as you can. The timer disappears after 3 seconds!', 'Stop the clock. The target time is shown, then the clock starts. After three seconds the clock disappears. Press STOP when you think the target time is reached. Closest wins.', ids('c-'), RANDOM(4)),
  G('game-lying', 'Who is lying?', '🤥', 'Four facts — one is a lie. Spot it!', 'Who is lying? You see four statements on one topic. Three are true, even if they sound invented, and one is a lie. Pick the lie.', ids('li-'), RANDOM(6)),
  G('game-cups', 'Cup pyramid', '🥤', 'Build a cup pyramid — then take it down. Fastest team wins.', 'Cup pyramid. Each team builds a pyramid from cups and then takes it apart again. I time it; the fastest team wins. I enter the times in seconds.', ['m-cups']),
  G('game-intruder', 'Word intruder', '🧩', 'Five words — one does not belong. Which one?', 'Word intruder. Five words, and one of them does not belong to the group. Pick the intruder.', ids('o-'), RANDOM(8)),
  G('game-first', 'What came first?', '📜', 'Four things from the past — which one came first?', 'What came first? You see four things from the past. Pick the one that is the oldest.', ids('ff-'), RANDOM(8)),
  G('game-spotify', 'Music quiz (Spotify)', '🟢', 'Name the song! The music plays from Spotify, always from the same place in the song.', 'Music quiz, {rounds} songs. You have 45 seconds. Type the song title on your phone. Faster means more points. You can change your answer until the round ends, the last one counts.', [], RANDOM(10)),
  G('game-flash', 'Blink quiz', '👀', 'A picture is shown very briefly, then comes a question about it. Look closely!', 'Blink quiz. A picture is shown for five seconds. Then it is gone and a question about it appears. Before every round I decide how long you can look.', ids('pz-'), RANDOM(8)),
  G('game-sound', 'Guess the sound', '👂', 'Listen! What makes this noise? The faster you know, the more points.', 'Guess the sound, {rounds} noises. The TV plays a noise and you see four answers on your phone. What is it? The faster you tap, the more points. Careful: some noises sound almost the same.', ids('sn-'), RANDOM(8)),
  G('game-doodle', 'Guess the doodle', '✏️', 'A doodle draws itself, line by line. What will it be? Faster means more points.', 'Guess the doodle, {rounds} drawings. A drawing appears line by line on the TV and on your phone. Real people from all over the world drew it in less than 20 seconds. Tap what you think it is. The first tap counts, you cannot change it. The earlier you are right, the more points.', ids('dd-'), RANDOM(8)),
  G('game-timeline', 'Timeline', '⏳', 'Put five events in the right order. The more in the right order, the more points.', 'Timeline, {rounds} rounds. You get five events on your phone. Drag them into the right order: the oldest at the top, the newest at the bottom. You have 60 seconds. The more of them stand in the right order, the more points.', ids('tl-'), RANDOM(5)),
  G('game-art', 'What is it called?', '🖼️', 'You see a strange old picture. Invent a title that sounds real, then find the real one among all the fakes!', 'What is it called, {rounds} pictures. You see a strange old picture from a museum. Everybody invents a title for it on the phone. Then all titles appear on the TV, and one of them is the real one. Find it and you get points. For everybody who falls for your title, you get points too.', ids('art-'), RANDOM(5)),
  G('game-map', 'Pin it on the map', '📍', 'Where is it? Put your pin on the map. The closest gets the most points, the farthest the fewest.', 'Pin it on the map, {rounds} places. I name a place and you put your pin on the map on your phone. Move the map with one finger, zoom with two. The closest pin gets the most points, the farthest one the fewest. Being fast does not help. You have 40 seconds.', ids('pn-'), RANDOM(8)),
  G('game-outline', 'Guess the country', '🏳️', '📺 Look at the TV, the country is only there! First the outline, then the neighbours one by one. Type the name as early as you can. At the end the name appears letter by letter.', 'Guess the country, {rounds} countries. Look at the TV, not at your phone: the country is only on the TV. First you only see the outline. Then the neighbours appear one by one. Type the name on your phone, in English, German or Swedish. The faster, the more points. You can change your answer until everybody has answered; the last one counts. Your phone does not tell you whether it is right. If somebody has not answered at the end, the name appears letter by letter, one every two seconds. When it is complete, the round is over.', ids('co-'), RANDOM(8)),
  G('game-hilo', 'Higher or lower', '📈', 'First you see one country and its number. Then a second one appears: is ITS number higher or lower? 10 questions, and they get closer and closer.', 'Higher or lower, {rounds} rounds with 10 questions each. First you see one thing with its number, for example Sweden: 10.6 million inhabitants. Then a second one appears, for example Austria. The question is always about the second one: is its number higher or lower than the first one? A mistake costs nothing, you simply play on, but half right is worth almost nothing. The countries come from all over the world, and the numbers get closer and closer to each other.', ids('hl-'), RANDOM(2)),
  G('game-cards', 'Fill in the blank', '✍️', 'A sentence has a gap. Write the funniest words you can think of. Then everybody votes for places 1 to 3.', 'Fill in the blank, {rounds} rounds. A sentence with a gap appears. Write your own words into the gap on your phone, as funny as you can. Then we read out all the sentences and everybody picks their three favourites. The favourite gets the most points, the others their share.', ids('fb-'), RANDOM(5)),
  G('game-majority', 'Secret majority', '🤫', 'Choose an answer — you only score if you are in the majority!', 'Secret majority. I ask an opinion question. Pick an answer secretly. You only score if your answer is the one most people pick.', [...ids('v-'), ...ids('vw-')], RANDOM(6)),
  G('game-triangle', 'Triangle test (Coke or Pepsi)', '🥤', 'Three cups, two are the same. Taste and find the odd one out!', 'Triangle test. Three cups: two hold the same drink, one a different one. Taste and pick the odd cup. Pour them so the odd cup matches the question title.', ids('t-'), RANDOM(3)),
  G('game-gk', 'General knowledge', '🧠', 'Multiple-choice general knowledge. Faster correct answers earn more points.', 'General knowledge. Multiple choice questions. A faster correct answer earns more points; a wrong answer gives nothing. You can change your answer until the round ends, the last one counts.', [...ids('gq-'), ...ids('to-'), ...ids('tq-'), ...ids('tx-')], RANDOM(10)),
  G('game-write', 'Write the answer', '💡', 'A question without answers to choose from. Type the right one. Faster means more points.', 'Write the answer, {rounds} questions. This time there is nothing to choose from: type the answer on your phone. Faster means more points. Small spelling mistakes are fine, and you can answer in English, German or Swedish. You can change your answer until the round ends, the last one counts.', Object.keys(require('./typed').LIST).map(id => 'w:' + id), RANDOM(10)),
  G('game-knew', 'Crap, I knew that', '😩', 'Things everybody should know, and everybody forgets. Type the answer. Faster means more points.', 'Crap, I knew that, {rounds} questions. You really should know all of these. There is nothing to choose from: type the answer on your phone. Faster means more points. Small spelling mistakes are fine, and you can answer in English, German or Swedish. You can change your answer until the round ends, the last one counts.', ids('kn-'), RANDOM(8)),
  G('game-chop', 'Chopstick run', '🥢', 'Carry 10 peanuts with chopsticks from A to B. Drop one and you go back for a new peanut. Fastest wins!', 'Chopstick run. Carry ten peanuts with chopsticks from point A to point B. If you drop one, go back and take a new one. I time it; the fastest team wins. I enter the times in seconds.', ['m-chop']),
  G('game-quip', 'Funniest answer', '😂', 'Write the funniest answer! Then we read them all out and you vote for your top 3.', 'Funniest answer. I show a question like "the worst place for a first date". Everyone writes their funniest answer on their phone. Then the answers appear on the TV one by one, without names. When all are shown, you pick your three favourites on your phone. The favourite gets the most points, the others their share. You cannot vote for your own.', ids('q-'), RANDOM(5)),
  G('game-chairs', 'Musical chairs', '🪑', 'The music plays. When it stops, grab a chair! There is always one too few.', 'Musical chairs. Before the start I choose: on the phones or for real in the room. On the phones: as soon as the music stops, chairs appear on your phone. Tap a free one. There are never enough chairs, and whoever does not get one is out. If you tap while the music is still playing, you start later than the others. For real: put the chairs in a circle, one fewer than players. The TV plays the music and stops it after 10 to 30 seconds. I enter the places at the end.', ids('pc-'), RANDOM(1)),
  G('game-light', 'Red light, green light', '🚦', '📺 Look at the TV! Hold the button to run. When the butler turns around, let go at once. If he sees you move, you are out.', 'Red light, green light, {rounds} races. Look at the TV, not at your phone. Hold your finger on the button and you run. The longer you hold, the faster you get. When the butler turns around, let go. Whoever is still moving is out. The first one at the finish wins. If nobody gets there, the one who got the farthest wins.', ids('pl-'), RANDOM(3)),
  G('game-croc', 'Bad tooth', '🐊', 'One after the other presses a tooth. One tooth hurts. Press that one and the jaws snap shut: you are out!', 'Bad tooth. The crocodile opens its mouth. One after the other, you choose a tooth on your phone and press it down. One of them is the bad tooth. Press it, the jaws snap shut, and you are out. Then the mouth opens again with new teeth, until only one is left. You have 8 seconds, then a tooth is chosen for you.', ids('pt-'), RANDOM(1)),
  G('game-memory', 'From memory', '🖍️', 'A shape appears on the TV for 5 seconds. Then draw it from memory on your phone. The closer you get, the more points.', 'From memory, {rounds} shapes. Look at the TV: a shape appears for five seconds, for example Italy or a cat. Then it is gone, and you draw it on your phone, in 30 seconds. The program lays your drawing over the original and measures it. How big you draw does not matter.', ids('me-'), RANDOM(6)),
  G('game-draw', 'Draw it!', '🎨', 'Draw the prompt in 120 seconds, then everybody ranks their top 3 favourite drawings.', 'Draw it! Everybody gets the same prompt on their phone and has 120 seconds to draw it with their finger. Some prompts have a rule, for example only one colour or one single line — that makes it fair for everyone, so don\'t grumble. When time is up the drawings appear on the TV one by one, without names. Then everybody picks their three favourites on the phone. The favourite gets the most points, the others their share. Vote for the best IDEA and the funniest picture, not just the prettiest one. You cannot vote for your own drawing.', ids('dr-'), RANDOM(3)),
];
for (const g of GAMES) { const de = LANGDATA.de.GAMES[g.id], sv = LANGDATA.sv.GAMES[g.id]; if (de && sv) g.i18n = { de: { name: de[0], rules: de[1], hostNote: de[2] }, sv: { name: sv[0], rules: sv[1], hostNote: sv[2] } }; }
const RETIRED = [...Array.from({ length: 10 }, (_, i) => 'a-' + (i + 1)), ...Array.from({ length: 12 }, (_, i) => 'f-' + (i + 1)), ...Array.from({ length: 64 }, (_, i) => 'gk-' + (i + 1)), 'co-GL', ...require('./hilo').SETS.filter(s => s.land).flatMap(s => ['eu', 'as', 'am'].map(r => `hl-${s.id}-${r}`)), ...require('./trivia-own.json').flatMap((row, i) => (row ? [] : ['to-' + (i + 1)])), ...['en', 'de', 'sv'].flatMap(l => require(`./trivia-${l}.json`).flatMap((row, i) => (row ? [] : [`tq-${l}-${i + 1}`])))];
// v0.9.17: Triangle test and Misheard phrases were removed from the starter pack (the loader also deletes them from existing libraries).
// v1.4: the party games on the phone rest. Their code, pictures, sounds and tests stay; PARTY_GAMES=1 (or RESTING = []) brings them back.
const RESTING = process.env.PARTY_GAMES ? [] : ['game-chairs', 'game-light', 'game-croc', 'game-stop'];
const RETIRED_GAMES = ['game-triangle', 'game-misheard', 'game-samples', 'game-flyover', ...RESTING], RETIRED_ITEM = RESTING.length ? /^(t-\d+|(?:w|fr)-\d+|fl-\d+|mh-(?:[a-z]{2}-)?\d+|(?:pc|pl|pt|c)-\d+)$/ : /^(t-\d+|(?:w|fr)-\d+|fl-\d+|mh-(?:[a-z]{2}-)?\d+)$/;
for (let i = ITEMS.length - 1; i >= 0; i--) if (RETIRED_ITEM.test(ITEMS[i].id)) ITEMS.splice(i, 1);
for (let i = GAMES.length - 1; i >= 0; i--) if (RETIRED_GAMES.includes(GAMES[i].id)) GAMES.splice(i, 1);
module.exports = { PRESETS, ITEMS, GAMES, RETIRED, RETIRED_GAMES, RETIRED_ITEM, RESTING };
