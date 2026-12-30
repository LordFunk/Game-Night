// Lists (Write down …!): this game is played in one language, the language of the game. "Deutschland" is wrong in an English game, "Germany" is right.
const { variants, findCountries, countryNames } = require('./answers'), { ACCEPT, nameOf } = require('./countries'), LANGS = ['en', 'de', 'sv'];
const parse = str => String(str || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean).map(x => { const [main, ...alts] = x.split('/').map(y => y.trim()).filter(Boolean); return { main, alts }; }).filter(e => e.main);
// Names of countries that are not the usual ones: which language do they belong to? Whatever is missing here is fine in every language (USA, UK, Holland …).
const ONLY = {
  en: ['America', 'United States of America', 'Great Britain', 'Britain', 'Czech Republic', 'Democratic Republic of the Congo', 'Congo', 'DR Congo', 'Congo-Kinshasa', 'Congo-Brazzaville', 'Republic of the Congo', 'Swaziland', 'Macedonia', 'Emirates', 'UAE', 'Vatican', 'White Russia', 'CAR'],
  de: ['Amerika', 'Vereinigte Staaten von Amerika', 'Großbritannien', 'Grossbritannien', 'Tschechische Republik', 'Tschechei', 'Birma', 'Demokratische Republik Kongo', 'Kongo', 'DR Kongo', 'Republik Kongo', 'Swasiland', 'Mazedonien', 'Emirate', 'VAE', 'ZAR', 'Kapverden', 'Vatikan', 'Bosnien', 'Bosnien-Herzegowina', 'Weißrussland', 'Weissrussland', 'Osttimor'],
  sv: ['Amerika', 'Förenta staterna', 'Tjeckiska republiken', 'Demokratiska republiken Kongo', 'Kongo', 'Kongo-Kinshasa', 'Kongo-Brazzaville', 'Republiken Kongo', 'Swaziland', 'Makedonien', 'Emiraten', 'Vatikanen', 'Bosnien', 'Vitryssland', 'Östtimor']
};
const set = L => new Set(L.flatMap(variants)), NAMES = Object.fromEntries(LANGS.map(l => [l, set(ONLY[l])])), cache = new Map();
// The names of a country in one language, the usual one first
function namesIn(code, lang) {
  const key = code + lang; if (cache.has(key)) return cache.get(key);
  const usual = l => set([nameOf(code, l), new Intl.DisplayNames([l], { type: 'region' }).of(code)]), U = Object.fromEntries(LANGS.map(l => [l, usual(l)])), has = (S, n) => variants(n).some(v => S.has(v));
  const out = [nameOf(code, lang), ...countryNames(code), ...(ACCEPT[code] || [])].filter(n => { const at = LANGS.filter(l => has(U[l], n) || has(NAMES[l], n)); return !at.length || at.includes(lang); });
  cache.set(key, [...new Set(out)]); return cache.get(key);
}
// answers: { en, de, sv }. Returns { list: [{ main, alts, word }], foreign: words that only another language uses }
function oneLanguage(answers, lang, country) {
  const list = parse(answers[lang]); if (country) for (const e of list) for (const c of findCountries(e.main)) for (const n of namesIn(c, lang)) if (n !== e.main && !e.alts.includes(n)) e.alts.push(n);
  for (const e of list) e.word = true;
  const own = new Set(list.flatMap(e => [e.main, ...e.alts]).flatMap(variants)), foreign = new Set(LANGS.filter(l => l !== lang).flatMap(l => parse(answers[l])).flatMap(e => [e.main, ...e.alts, ...(country ? [...findCountries(e.main)].flatMap(countryNames) : [])]).flatMap(variants).filter(v => !own.has(v)));
  return { list, foreign: [...foreign] };
}
module.exports = { oneLanguage, namesIn, parse };
