// Every English question that George can read: node tools/questions.js prints { key: spoken text }. The key comes from the text on the screen (lib/reading.js).
const { keyOf } = require('../lib/reading'), { ITEMS, GAMES } = require('../lib/seed');
// George reads the games where every question is a new sentence. The others ask (nearly) the same in every round, there he is silent. (Write the answer has the questions of General knowledge.)
const READ = ['game-gk', 'game-knew', 'game-map', 'game-quip', 'game-draw', 'game-cards'], IDS = new Set(GAMES.filter(g => READ.includes(g.id)).flatMap(g => g.itemIds));
const EXTRA = require('./extra-questions.json');   // questions somebody downloaded from Open Trivia DB (https://opentdb.com, CC BY-SA 4.0)
const spoken = t => t.replace(/\s*…\s*\?/g, ' what?').replace(/\?([”"]), /g, '$1, ').replace(/\s+…/g, '…').replace(/\bmc²/g, 'M C squared').replace(/\b([a-cE]) = /g, '$1 equals ').replace(/([a-c])²/g, '$1 squared').replace(/ = /g, ' equals ').replace(/\bNaCl\b/g, 'N A C L').replace(/\bESC\b/g, 'E S C').replace(/\b221B\b/g, 'two two one B').replace(/\s*\(points only if you are in the majority!\)/, '').replace(/_{2,}/g, 'blank').replace(/one km²|1 km²/g, 'one square kilometre').replace(/km²/g, 'square kilometres').replace(/m²/g, 'square metres').replace(/CO₂/g, 'C O two').replace(/₂/g, ' two')
  .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/\s+[–—]\s+/g, ', ').replace(/ & /g, ' and ').replace(/[“”"]/g, '').replace(/’/g, "'").replace(/(\d) ?%/g, '$1 percent').replace(/,\s*…(?=[)!?])/g, ' and so on').replace(/km\/h/g, 'kilometres per hour').replace(/(\d{4})\/(\d{2,4})/g, '$1 $2').replace(/ and\/or /g, ' or ').replace(/([a-z])\/([a-z])/gi, '$1 or $2').replace(/ \+ /g, ' plus ').replace(/…+$/, '.').replace(/…/g, ', ').replace(/\p{Extended_Pictographic}|[\u20e3\u200d\ufe0f]/gu, '').replace(/\s+/g, ' ').trim().replace(/([^.?!])$/, '$1.');
const out = {};
for (const i of ITEMS) {
  if (!IDS.has(i.id) || i.retired || i.langs && !i.langs.includes('en') || ['manual', 'party', 'reaction'].includes(i.kind)) continue;
  for (const p of [i.prompt, ...(i.variants || []).map(v => v.prompt)]) if (p && /[a-z]{2}/i.test(p)) out[keyOf(p)] = spoken(p);
}
for (const p of EXTRA) out[keyOf(p)] ||= spoken(p);
module.exports = out; if (require.main === module) console.log(JSON.stringify(out, null, 1));
