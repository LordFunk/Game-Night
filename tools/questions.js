// Every English question that George can read: node tools/questions.js prints { key: spoken text }. The key comes from the text on the screen (lib/reading.js).
const { keyOf } = require('../lib/reading'), { ITEMS } = require('../lib/seed');
const FIXED = ['Which song is this?', 'Which song is playing backwards?', 'Which place is this?', 'What is this?'];   // questions that the game makes for your songs and for the pictures
const spoken = t => t.replace(/\s*\(points only if you are in the majority!\)/, '').replace(/_{2,}/g, 'blank').replace(/one km²|1 km²/g, 'one square kilometre').replace(/km²/g, 'square kilometres').replace(/m²/g, 'square metres').replace(/CO₂/g, 'C O two').replace(/₂/g, ' two')
  .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/\s+[–—]\s+/g, ', ').replace(/ & /g, ' and ').replace(/[“”"]/g, '').replace(/’/g, "'").replace(/(\d) ?%/g, '$1 percent').replace(/,\s*…(?=[)!?])/g, ' and so on').replace(/km\/h/g, 'kilometres per hour').replace(/(\d{4})\/(\d{2,4})/g, '$1 $2').replace(/ and\/or /g, ' or ').replace(/([a-z])\/([a-z])/gi, '$1 or $2').replace(/ \+ /g, ' plus ').replace(/…+$/, '.').replace(/…/g, ', ').replace(/\p{Extended_Pictographic}|[\u20e3\u200d\ufe0f]/gu, '').replace(/\s+/g, ' ').trim().replace(/([^.?!])$/, '$1.');
const out = {};
for (const i of ITEMS) {
  if (i.retired || i.langs && !i.langs.includes('en') || ['manual', 'party', 'reaction'].includes(i.kind) || /^(an|em)-/.test(i.id)) continue;
  for (const p of [i.prompt, ...(i.variants || []).map(v => v.prompt)]) if (p && /[a-z]{2}/i.test(p) && !/^Unscramble/.test(p)) out[keyOf(p)] = spoken(p);
}
for (const p of FIXED) out[keyOf(p)] = p;
module.exports = out; if (require.main === module) console.log(JSON.stringify(out, null, 1));
