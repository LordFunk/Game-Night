// Forgiving check for song titles. "Sk8er Boi" = "skater boy", and years, (brackets), "feat. …", "Pt. 2" and "- Remastered" are optional.
const { distance } = require('./answers');

const NUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TENS = { 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'hundred', 1000: 'thousand' };
const numberWord = n => NUM[n] || TENS[n] || (n > 20 && n < 100 ? TENS[n - (n % 10)] ? TENS[n - (n % 10)] + NUM[n % 10] : NUM[20] + NUM[n % 10] : String(n));
// Words that sound the same or are often written short in song titles. Both sides are translated, so the direction does not matter.
const SAME = Object.assign(Object.create(null), {
  u: 'you', ya: 'you', yu: 'you', r: 'are', ur: 'your', youre: 'your', b: 'be', n: 'and', da: 'the', tha: 'the', dat: 'that', dem: 'them', dis: 'this',
  two: 'to', too: 'to', four: 'for', fore: 'for', won: 'one', luv: 'love', lov: 'love', thru: 'through', threw: 'through', tho: 'though', nite: 'night', tonite: 'tonight', lite: 'light', rite: 'right', write: 'right',
  boi: 'boy', boyz: 'boys', bois: 'boys', gurl: 'girl', grl: 'girl', gurls: 'girls', grls: 'girls', girlz: 'girls', phat: 'fat', gonna: 'goingto', gunna: 'goingto', wanna: 'wantto', gotta: 'gotto',
  cuz: 'because', coz: 'because', cause: 'because', cos: 'because', til: 'until', till: 'until', em: 'them', pls: 'please', plz: 'please', ppl: 'people', whats: 'what', wat: 'what', wot: 'what', kno: 'know',
  gr8: 'great', l8: 'late', l8r: 'later', m8: 'mate', h8: 'hate', w8: 'wait', str8: 'straight', b4: 'before', '2nite': 'tonight', '2night': 'tonight', '2day': 'today', '2gether': 'together', '4ever': 'forever', '4eva': 'forever', '1st': 'first', '2nd': 'second', '3rd': 'third', '1ce': 'once', sum1: 'someone', any1: 'anyone', no1: 'noone', every1: 'everyone',
  mr: 'mister', mrs: 'missus', dr: 'doctor', st: 'saint', okay: 'ok', xmas: 'christmas', alright: 'allright', number: 'no', nr: 'no', nummer: 'no', num: 'no'
});
const LEET = { 0: 'o', 1: 'i', 3: 'e', 5: 's', 7: 't', 8: 'ate' };

const plain = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd');
function words(s) {
  return plain(s).replace(/(\p{L})!(?=\p{L})/gu, '$1i').replace(/(\p{L})\$|\$(?=\p{L})/gu, '$1s').replace(/(\p{L})@|@(?=\p{L})/gu, '$1a')
    .replace(/[^a-z0-9]n'(?=[^a-z0-9]|$)|'n'?(?=[^a-z0-9])(?<=[^a-z0-9]'n'?)/g, ' and ').replace(/([a-z])'n'([a-z])/g, '$1 and $2').replace(/[&+]/g, ' and ')
    .replace(/in'(?![a-z])/g, 'ing').replace(/\b((?:[a-z]\.){2,})/g, m => m.replace(/\./g, ''))   // S.O.S. = SOS
    .replace(/'/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}
// How a word sounds, written roughly.
const sound = w => w.replace(/ph/g, 'f').replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/^wh/, 'w').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c(?!h)/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/ie\b|ey\b|y/g, 'i').replace(/(.)\1+/g, '$1');
function wordForm(w) {
  if (SAME[w]) w = SAME[w];
  else if (/^\d+$/.test(w)) w = w.length < 4 ? numberWord(Number(w)) : w;
  else if (/\d/.test(w) && /[a-z]/.test(w) && !/^\d+(k|s|th|st|nd|rd)$/.test(w)) w = w.replace(/\d/g, d => LEET[d] || numberWord(Number(d)));
  return sound(SAME[w] || w);
}
const key = s => { const ws = words(s); return { flat: ws.join(''), sound: ws.map(wordForm).join('').replace(/(.)\1+/g, '$1'), n: ws.length }; };

const YEAR = /(^|[^\p{L}\p{N}])(?:(?:19|20)\d\d|['’‘]\d\d)(?:'?s)?(?![\p{L}\p{N}])/gu;
const noYear = s => s.replace(YEAR, '$1 ');
const noBrackets = s => s.replace(/\([^()]*\)?|\[[^[\]]*\]?|\{[^{}]*\}?/g, ' ').replace(/[)\]}]/g, ' ');
const VERSION = 'remaster(?:ed)?|live|mono|stereo|single|radio|album|original|extended|acoustic|unplugged|instrumental|remix|mix|edit|version|bonus|demo|deluxe|explicit|clean|club|dance|karaoke|from|theme|soundtrack|recorded|official';
const noTail = s => s.replace(new RegExp(`\\s+[-–—]\\s+(?:[^-–—]*\\b)?(?:${VERSION})\\b.*$`, 'i'), '').replace(/[\s,]+(?:feat|ft|featuring)\b\.?\s.*$/i, '').replace(/[\s,–—-]+(?:pt|part|parts|teil|del)\b\.?\s*(?:\d+|[ivx]+|one|two|three)\s*$/i, '');
const noArticle = s => s.replace(/^\s*(?:the|a|an|der|die|das|ein|eine|en|ett|den|det|le|la|les|el|los)\s+(?=\S)/i, '');

// Every way to write a title: with or without each optional part. What is left must still be a title ("1999" by Prince needs its year).
function forms(title) {
  let out = [String(title || '')];
  if (!/[a-z0-9]/.test(plain(noBrackets(out[0])))) out.push(...[...out[0].matchAll(/[([]([^()[\]]+)/g)].map(m => m[1]));   // "강남스타일 (Gangnam Style)"
  for (const f of [noBrackets, noTail, noYear, noArticle]) out = [...new Set(out.flatMap(s => [s, f(s)]))];
  return out.filter(s => words(s).length);
}
const keysOf = title => { const m = new Map(); for (const f of forms(title)) { const k = key(f); if (!m.has(k.sound + '|' + k.flat)) m.set(k.sound + '|' + k.flat, k); } return [...m.values()]; };

// "Avril Lavigne - skater boy" or "skater boy by Avril Lavigne": take the artist away from what the player wrote.
function withoutArtist(input, artist) {
  const a = words(artist).join(' '), w = words(input).join(' '), out = [];
  for (const name of new Set([a, a.replace(/^the /, ''), ...String(artist || '').split(/,|&|\bfeat\b|\bft\b/i).map(x => words(x).join(' '))])) {
    if (name.length < 2) continue;
    if (w.startsWith(name + ' ')) out.push(w.slice(name.length + 1));
    if (w.endsWith(' ' + name)) out.push(w.slice(0, -name.length - 1).replace(/ (?:by|von|av|from|mit|med)(?: the)?$/, ''));
  }
  return out.filter(Boolean);
}
// How many wrong letters are fine for a title of this length.
const allowed = len => (len < 4 ? 0 : len < 7 ? 1 : len < 13 ? 2 : len < 20 ? 3 : 4);
const digits = s => /^\d+$/.test(s);

function validateSong(input, { answer = '', accepted = [], artist = '', strictness = 'generous', others = [] } = {}) {
  const typed = [input, ...withoutArtist(input, artist)].flatMap(keysOf);
  if (!typed.length) return { status: 'incorrect', method: 'empty' };
  const titles = [answer, ...accepted].filter(Boolean), exact = strictness === 'strict';
  for (const t of titles) for (const k of keysOf(t)) if (typed.some(x => x.flat === k.flat)) return { status: 'correct', method: t === answer ? 'exact' : 'alias', matched: t };
  if (strictness === 'manual') return { status: 'review', method: 'manual', note: 'Manual approval is on for this round' };
  if (exact) return { status: 'incorrect', method: 'strict' };
  let near = null;
  for (const t of titles) for (const k of keysOf(t)) for (const x of typed) {
    if (digits(k.flat) || digits(x.flat)) { if (k.sound === x.sound) return { status: 'correct', method: 'sounds the same', matched: t }; continue; }   // "1999" is not "1989"
    if (k.sound === x.sound) return { status: 'correct', method: 'sounds the same', matched: t };
    const d = Math.min(distance(x.flat, k.flat), distance(x.sound, k.sound)), len = Math.min(k.flat.length, Math.max(k.sound.length, 3)), over = d - allowed(len);
    if (!near || over < near.over) near = { over, d, t, len };
  }
  // A typo must not be the correct title of another song in the library ("Ride" when "Rise" is playing).
  if (near && near.over <= 1 && others.some(o => key(o).sound === typed[0].sound)) return { status: 'incorrect', method: 'other-song' };
  if (near && near.over <= 0) return { status: 'correct', method: 'typo', matched: near.t, distance: near.d };
  if (near && near.over === 1 && near.len >= 3) return { status: 'review', method: 'uncertain', matched: near.t, distance: near.d, note: `Close to "${near.t}"` };
  // A few words too many ("Hit me baby one more time") are fine around a long title. Half a title, or only the words in brackets: the host decides.
  const review = t => ({ status: 'review', method: 'uncertain', matched: t, note: `Close to "${t}"` });
  for (const t of titles) for (const k of keysOf(t)) if (k.n >= 4 && typed.some(x => x.n > k.n && x.n <= k.n + 3 && (x.sound.startsWith(k.sound) || x.sound.endsWith(k.sound)))) return { status: 'correct', method: 'extra words', matched: t };
  for (const t of titles) {
    for (const k of keysOf(t)) if (typed.some(x => (x.n >= 2 && k.n > x.n && k.sound.startsWith(x.sound) && x.sound.length >= k.sound.length / 2) || (k.n >= 2 && x.n > k.n && x.n <= k.n + 3 && k.sound.length >= 6 && (x.sound.startsWith(k.sound) || x.sound.endsWith(k.sound))))) return review(t);
    for (const m of t.matchAll(/[([]([^()[\]]+)[)\]]/g)) for (const k of keysOf(m[1])) if (k.n >= 2 && k.flat.length >= 8 && typed.some(x => x.sound === k.sound)) return review(t);
  }
  return { status: 'incorrect', method: 'no-match' };
}
module.exports = { validateSong, forms, key };
