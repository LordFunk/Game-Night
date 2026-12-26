'use strict';
// Questions that you only know if you grew up in the USA or the UK. Picked by hand (December 2026).
// They stay in the library, in a box of their own (Library → Questions), and are only played when the host wants that.
const T = '13 166 167 181 188 251 272 315 318 343 363 397 402 408 430 437 470 509 538 596 640 645 674 711 760 764 807 812 814 816 857 872 882 925 936 967 972 1059 1065 1081 1118 1119 1121 1123 1132 1293 1294 1318 1327 1331 1351 1352 1358 1594'.split(' ').map(n => 'tq-en-' + n);
const X = '44 47 52 64 67 69 73 81 91 99 139 140 143 145 146 149 161 195 244 245 254 257 258 261 262 316 322 363'.split(' ').map(n => 'tx-' + n);
const REST = ['gq-78', 'to-29', 'to-41', 'to-235', 'l-48', 'l-75', 'l-91', 'l-135', 'l-188'];
const US_UK = [...T, ...X, ...REST];
// Questions that are downloaded later (Open Trivia DB) are sorted by words: politics, home sports and geography of the two countries.
const POLITICS = /\b(U\.?S\.?|American|United States|British|UK|United Kingdom|Britain)\b.*\b(president|vice president|prime minister|party|senat\w+|congress|supreme court|amendment|governor|first lady|election|parliament|chancellor of the exchequer)\b|\b(president|vice president|prime minister|first lady|supreme court|amendment|election)\b.*\b(U\.?S\.?|United States|USA|UK|United Kingdom|Britain|British|American)\b/i;
const HOME = /\b(NFL|MLB|NBA|NCAA|Super Bowl|World Series|Heisman|touchdowns?|quarterback|state (capital|bird|flower|motto|nickname)|capital of the (U\.?S\.?|American) state|which (U\.?S\.?|American) state|Saturday Night Live|EastEnders|Coronation Street|Blue Peter|Emmerdale)\b/i;
const isUsUk = q => { const t = String(q || ''); return POLITICS.test(t) || HOME.test(t); };
module.exports = { US_UK, isUsUk };
