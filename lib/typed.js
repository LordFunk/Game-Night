// "Write the answer": the questions of General knowledge, but the players type the answer.
// lib/typed.json holds, for every question that works that way, all answers that count (English, German and Swedish) or the number.
// The questions themselves stay in the library once. In this game they carry the same id with "w:" in front, so "played" and "bad" count for both games.
const LIST = require('./typed.json');
const { validateAnswer, variants, distance } = require('./answers');

const baseId = id => String(id ?? '').replace(/^w:/, '');
const key = s => variants(s)[0] || '';
const ART = /^(?:the|an?|in|on|at|from|by|with|to|into|of|der|die|das|den|dem|des|ein|eine[nmr]?|im|ins|am|auf|aus|mit|von|vom|zum|zur|nach|vor|unter|en|ett|det|de|i|på|från|av|med|till|genom)\s+(?=\S)/i;

// ---------- numbers: "8", "eight", "acht" and "åtta" are the same, but 7 is never a typing mistake for 8 ----------
const NUMBERS = (() => {
  const m = new Map(), put = (w, n) => m.set(key(w), n);
  const en = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), enT = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const de = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split(' '), deT = ['zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  const sv = 'noll ett två tre fyra fem sex sju åtta nio tio elva tolv tretton fjorton femton sexton sjutton arton nitton'.split(' '), svT = ['tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio'];
  const two = (n, l) => { if (n < 20) return [en, de, sv][l][n]; const t = Math.floor(n / 10) - 2, u = n % 10; return l === 1 ? (u ? (u === 1 ? 'ein' : de[u]) + 'und' : '') + deT[t] : [enT, null, svT][l][t] + (u ? [en, null, sv][l][u] : ''); };
  for (let n = 0; n < 200; n++) for (let l = 0; l < 3; l++) {
    if (n < 100) { put(two(n, l), n); continue; }
    const r = n % 100, tail = r ? two(r, l) : ''; for (const h of [['onehundred', 'ahundred', 'hundred'], ['hundert', 'einhundert'], ['hundra', 'etthundra']][l]) { put(h + tail, n); if (r && l === 0) put(h + 'and' + tail, n); }
  }
  for (const w of ['en', 'ein', 'eine', 'einer', 'einen', 'once', 'einmal']) put(w, 1); for (const w of ['twice', 'zweimal']) put(w, 2);
  for (const w of ['onemillion', 'amillion', 'million', 'einemillion', 'enmiljon', 'miljon', '1million', '1miljon', '1mio']) put(w, 1e6);
  return m;
})();
// The one number in what somebody typed: null = none, NaN = more than one ("7 or 8")
function numberIn(text) {
  const t = String(text ?? '').replace(/(\d)[ .,'’](?=\d{3}(?!\d))/g, '$1'), found = [], mio = t.match(/^\D*(\d+)\s*(?:mio|mill?ion|miljon)/i); if (mio) return Number(mio[1]) * 1e6;
  for (const m of t.matchAll(/\d+(?:[.,]\d+)?/g)) found.push(Number(m[0].replace(',', '.')));
  if (!found.length) {
    const w = t.split(/[\s\-–]+/).map(key).filter(Boolean);
    for (let i = 0; i < w.length; i++) for (let j = Math.min(w.length, i + 5); j > i; j--) { const n = NUMBERS.get(w.slice(i, j).join('')); if (n !== undefined) { found.push(n); i = j - 1; break; } }
  }
  return !found.length ? null : new Set(found).size > 1 ? NaN : found[0];
}

// Below zero: "-40", "minus forty", "40 below zero"
const BELOW = /(?:^|[^\d\p{L}])[-−–]\s*\d|(?:^|\s)(?:minus|negative|below|unter|under)(?:\s|$)/iu;
const signedIn = text => { const n = numberIn(text); return n && BELOW.test(String(text)) ? -n : n; };

// ---------- the question of the other game, made from a multiple-choice question ----------
const right = i => i.options?.[i.correctIndex] || '';
// Only as long as the right answer is still the one the list was made for: a question the host has changed stays multiple choice.
function canType(item) { const L = item && LIST[item.id]; if (L === undefined || item.kind !== 'choice') return false; return typeof L === 'number' ? numberIn(right(item)) === L : L.some(a => key(a) === key(right(item))); }
const MADE = new WeakMap();   // the library asks for all of them after every change
function typedItem(item) {
  if (!item || LIST[item.id] === undefined) return undefined;
  const c = MADE.get(item), sig = [item.options, item.correctIndex, item.i18n, item.langs, item.prompt, item.level, item.explanation, item.kind]; if (c && c.sig.every((x, i) => x === sig[i])) return c.out;
  const out = makeTyped(item); MADE.set(item, { sig, out }); return out;
}
function makeTyped(item) {
  if (!canType(item)) return undefined;
  const L = LIST[item.id], all = [item, ...Object.values(item.i18n || {})].filter(x => x.options?.length), pick = x => ({ title: x.title, prompt: x.prompt, answer: x.options?.[item.correctIndex], explanation: x.explanation });
  const bad = x => x.options.filter((_, k) => k !== item.correctIndex), wrong = [...new Set(all.flatMap(bad).flatMap(o => TWINS.find(t => t.includes(o.toLowerCase())) || [o]))], by = { own: bad(item), ...Object.fromEntries(Object.entries(item.i18n || {}).filter(([, x]) => x.options?.length).map(([l, x]) => [l, bad(x)])) };
  const out = { ...item, id: 'w:' + item.id, kind: 'text', presetId: 'preset-write', ...pick(item), options: [], correctIndex: 0, accepted: typeof L === 'number' ? [] : L, country: true, strictness: item.strictness || 'normal', typed: { n: typeof L === 'number' ? L : null, wrong, by } };
  if (item.i18n) out.i18n = Object.fromEntries(Object.entries(item.i18n).map(([l, x]) => [l, pick(x)]));
  return out;
}

// ---------- is it right? ----------
// "Vitamin C" is not a typing mistake for "Vitamin D", and "Sputnik 2" not for "Sputnik 1"
const tail = s => (String(s).trim().toLowerCase().match(/(?:^|\s)(\d+|[ivx]+|[a-z])[.!]?$/) || [])[1] || '';
const ROMAN = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10' };
const sameTail = (a, b) => { const x = tail(a), y = tail(b); return x === y || (ROMAN[x] || x) === (ROMAN[y] || y); };
const TWINS = [['stalactites', 'stalaktiten', 'stalaktiter'], ['stalagmites', 'stalagmiten', 'stalagmiter']];   // the wrong one in every language, although the question is only there in one
const RANK = { correct: 2, review: 1, incorrect: 0 };
function judgeTyped(text, { answer, accepted = [], typed, strictness = 'normal' }) {
  const t = String(text ?? '').trim(); if (!key(t)) return { status: 'incorrect', method: 'empty' };
  const num = typed.n < 0 ? signedIn : numberIn;
  if (typed.n !== null && num(answer) === typed.n) {
    if (num(t) === typed.n) return { status: 'correct', method: 'exact', matched: answer };
    if (accepted.some(a => num(a) === num(t) && num(t) !== null)) return { status: 'correct', method: 'exact', matched: answer };   // 89 is 1989
    return strictness === 'manual' ? { status: 'review', method: 'manual', note: 'Manual approval is on for this round' } : { status: 'incorrect', method: 'number' };
  }
  const forms = [t]; for (let s = t; ART.test(s);) { s = s.replace(ART, ''); forms.push(s); }
  for (const s of [...forms]) { const x = s.replace(/\s+(?:river|city|fluss|floden|staden|island)$/i, ''), w = s.match(/^(.+\s)(\S+)$/), n = w && !/\d/.test(w[2]) ? NUMBERS.get(key(w[2])) : undefined; if (x !== s) forms.push(x); if (n !== undefined) forms.push(w[1] + n); }   // "the Volga river", "Voyager one"
  const ks = [...new Set(forms.flatMap(variants))], good = new Set([answer, ...accepted].flatMap(variants)), bad = typed.wrong.flatMap(w => [w, w.replace(ART, '')]).flatMap(variants).filter(w => !good.has(w));
  if (!ks.some(k => good.has(k)) && ks.some(k => bad.includes(k))) return { status: 'incorrect', method: 'wrong-option' };
  let best = null; for (const f of forms) { const v = validateAnswer(f, { answer, accepted, country: true, strictness }); if (!best || RANK[v.status] > RANK[best.status]) best = v; }
  if (!best.distance || best.status === 'incorrect') return best;
  if (best.matched && !forms.some(f => sameTail(f, best.matched))) return { status: 'incorrect', method: 'other-number', distance: best.distance };
  // a typing mistake has to be closer to the right answer than to one of the wrong ones (stalactite, stalagmite)
  let d = Infinity, near = ''; for (const w of typed.wrong) for (const a of variants(w.replace(ART, ''))) for (const k of ks) { const x = distance(a, k); if (x < d) { d = x; near = w; } }
  if (d < best.distance) return { status: 'incorrect', method: 'closer-to-other', distance: best.distance };
  if (d === best.distance) return { ...best, status: 'review', method: 'ambiguous', note: `Could also be "${near}"` };
  return best;
}

module.exports = { LIST, baseId, canType, typedItem, judgeTyped, numberIn };
