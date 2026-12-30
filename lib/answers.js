// Answer checking: known-answer database + conservative typo matching. No guessing.
const CODES = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');

// Extra common names / alternative spellings (sv / en / de) on top of the CLDR names.
const EXTRA = {
  US: ['USA', 'America', 'Amerika', 'United States of America', 'Förenta staterna', 'Vereinigte Staaten von Amerika'],
  GB: ['UK', 'Great Britain', 'Britain', 'England', 'Storbritannien', 'Großbritannien', 'Grossbritannien', 'Vereinigtes Königreich'],
  NL: ['Holland', 'Nederländerna', 'Nederland', 'Niederlande'],
  CZ: ['Czech Republic', 'Czechia', 'Tjeckien', 'Tjeckiska republiken', 'Tschechien', 'Tschechische Republik'],
  MM: ['Burma', 'Myanmar'], CI: ['Ivory Coast', 'Cote d\'Ivoire', 'Elfenbenskusten', 'Elfenbeinküste'],
  CD: ['DR Congo', 'DR Kongo', 'DRC', 'Congo-Kinshasa', 'Democratic Republic of the Congo', 'Kongo-Kinshasa', 'Demokratiska republiken Kongo'],
  CG: ['Republic of the Congo', 'Republik Kongo', 'Republiken Kongo', 'Congo', 'Kongo', 'Kongo-Brazzaville', 'Congo-Brazzaville'],
  SZ: ['Swaziland', 'Eswatini'], MK: ['North Macedonia', 'Macedonia', 'Makedonien', 'Nordmakedonien'],
  TR: ['Turkey', 'Turkiye', 'Türkiye', 'Turkiet', 'Türkei'], AE: ['UAE', 'United Arab Emirates', 'Emiraten', 'Förenade Arabemiraten'],
  KR: ['South Korea', 'Sydkorea', 'Südkorea'], KP: ['North Korea', 'Nordkorea'],
  CV: ['Cape Verde', 'Kap Verde', 'Kapverden'], TL: ['East Timor', 'Osttimor', 'Östtimor'],
  PS: ['Palestine', 'Palestina', 'Palästina'], TT: ['Trinidad', 'Trinidad and Tobago'], CF: ['Central African Republic', 'CAR', 'ZAR'], VA: ['Vatican', 'Vatican City', 'Vatikanen', 'Vatikan'],
  BA: ['Bosnia', 'Bosnia and Herzegovina', 'Bosnien', 'Bosnien och Hercegovina', 'Bosnien und Herzegowina', 'Bosnien-Herzegowina'],
  HK: ['Hong Kong'], MO: ['Macao', 'Macau'], RU: ['Russia', 'Ryssland', 'Russland'],
  SE: ['Sverige', 'Sweden', 'Schweden'], DE: ['Germany', 'Tyskland', 'Deutschland'], CH: ['Switzerland', 'Schweiz', 'Schweiz'],
  AT: ['Österreich', 'Österrike'], DK: ['Dänemark'], FI: ['Suomi'], IS: ['Island'], IE: ['Irland', 'Eire'],
  GR: ['Grekland', 'Griechenland'], PL: ['Polen'], HR: ['Kroatien'], SK: ['Slovakien', 'Slowakei'],
  VN: ['Viet Nam'], LA: ['Laos'], ST: ['Sao Tome and Principe'], FM: ['Micronesia'],
  IT: ['Italia'], ES: ['España', 'Espana', 'Spanien'], PT: ['Portugal'], FR: ['Frankrike', 'Frankreich'], BE: ['België', 'Belgique', 'Belgien'],
  NO: ['Norge', 'Norwegen'], AU: ['Australien'], NZ: ['New Zealand', 'Nya Zeeland', 'Neuseeland'], ZA: ['South Africa', 'Sydafrika', 'Südafrika']
};

function variants(input) {
  const raw = String(input ?? '').toLowerCase().replace(/&/g, ' and ');
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd');
  const expanded = raw.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ø/g, 'oe').replace(/å/g, 'aa');
  const clean = s => s.replace(/[^a-z0-9]/g, '');
  return [...new Set([clean(strip(raw)), clean(strip(expanded))].filter(Boolean))];
}

// Optimal-string-alignment distance: a swapped pair of letters ("Itlay") counts as 1 edit.
function distance(a, b) {
  const al = a.length, bl = b.length;
  if (!al) return bl; if (!bl) return al;
  const d = Array.from({ length: al + 1 }, (_, i) => { const r = new Array(bl + 1).fill(0); r[0] = i; return r; });
  for (let j = 0; j <= bl; j++) d[0][j] = j;
  for (let i = 1; i <= al; i++) for (let j = 1; j <= bl; j++) {
    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[al][bl];
}
const minDist = (A, B) => { let m = Infinity; for (const a of A) for (const b of B) m = Math.min(m, distance(a, b)); return m; };
const share = (A, B) => A.some(a => B.includes(a));

// ---- country database built from the runtime's CLDR data (sv / en / de) ----
const COUNTRIES = (() => {
  const dn = ['en', 'sv', 'de'].map(l => { try { return new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }); } catch { return null; } });
  const list = [];
  for (const code of CODES) {
    const names = new Set(EXTRA[code] || []);
    for (const d of dn) { try { const n = d && d.of(code); if (n) names.add(n); } catch { /* ignore */ } }
    if (!names.size) continue;
    list.push({ code, names: [...names].map(n => ({ display: n, v: variants(n) })) });
  }
  return list;
})();
const INDEX = new Map();
for (const c of COUNTRIES) for (const n of c.names) for (const v of n.v) { if (!INDEX.has(v)) INDEX.set(v, new Set()); INDEX.get(v).add(c.code); }
function findCountries(str) {
  const out = new Set();
  for (const v of variants(str)) for (const c of INDEX.get(v) || []) out.add(c);
  return out;
}
const countryNames = code => COUNTRIES.find(c => c.code === code)?.names.map(n => n.display) || [];

// Decide what a given edit distance means. len = length of the expected name.
function classify(d, len, strictness) {
  if (strictness === 'generous') {
    if (d === 1) return len >= 4 ? 'auto' : len === 3 ? 'review' : 'no';
    if (d === 2) return len >= 7 ? 'auto' : len >= 4 ? 'review' : 'no';
    if (d === 3) return len >= 9 ? 'review' : 'no';
    return 'no';
  }
  if (d === 1) return len >= 5 ? 'auto' : len === 4 ? 'review' : 'no';
  if (d === 2) return len >= 6 ? 'review' : 'no';
  return 'no';
}

/**
 * validateAnswer(input, { answer, accepted, country, strictness })
 * strictness: 'strict' | 'normal' | 'generous' | 'manual'
 * Returns { status: 'correct' | 'incorrect' | 'review', method, matched?, distance?, note? }
 */
function validateAnswer(input, { answer = '', accepted = [], country = true, strictness = 'normal', anagram = false } = {}) {
  const cv = variants(input);
  if (!cv.length) return { status: 'incorrect', method: 'empty' };
  const expected = [];
  const add = (display, primary) => { const v = variants(display); if (v.length) expected.push({ display, v, primary }); };
  add(answer, true); for (const a of accepted) add(a, false);
  const codes = new Set();
  if (country) for (const e of [...expected]) for (const c of findCountries(e.display)) codes.add(c);
  for (const c of codes) for (const n of countryNames(c)) add(n, false);

  for (const e of expected) if (share(cv, e.v)) return { status: 'correct', method: e.primary ? 'exact' : 'alias', matched: e.display };
  if (anagram) { const key = x => [...x].sort().join(''), want = variants(answer).map(key); if (cv.some(c => c.length >= 3 && want.includes(key(c)))) return { status: 'review', method: 'anagram', note: 'Uses exactly the same letters — maybe another real word? Check it.' }; }
  if (strictness === 'manual') return { status: 'review', method: 'manual', note: 'Manual approval is on for this round' };

  if (country && codes.size) {
    const hit = findCountries(input);
    if ([...hit].some(c => !codes.has(c))) return { status: 'incorrect', method: 'other-country' };
  }
  if (strictness === 'strict') return { status: 'incorrect', method: 'strict' };

  let dE = Infinity, best = null;
  for (const e of expected) { const d = minDist(cv, e.v); if (d < dE) { dE = d; best = e; } }
  if (!best) return { status: 'incorrect', method: 'no-match' };
  const len = Math.max(...best.v.map(x => x.length));
  const verdict = classify(dE, len, strictness);
  if (verdict === 'no') return { status: 'incorrect', method: 'no-match', distance: dE };

  // A typo must be clearly closer to the right answer than to any other known country.
  let dO = Infinity, other = null;
  if (country && codes.size) for (const c of COUNTRIES) if (!codes.has(c.code)) for (const n of c.names) { const d = minDist(cv, n.v); if (d < dO) { dO = d; other = n.display; } }
  if (dO < dE) return { status: 'incorrect', method: 'closer-to-other', distance: dE };
  if (dO === dE) return { status: 'review', method: 'ambiguous', matched: best.display, distance: dE, note: `Could also be "${other}"` };
  if (verdict === 'auto') return { status: 'correct', method: 'typo', matched: best.display, distance: dE };
  return { status: 'review', method: 'uncertain', matched: best.display, distance: dE, note: `Close to "${best.display}"` };
}

module.exports = { validateAnswer, variants, distance, findCountries, countryNames, COUNTRIES };
