// Builds the country lists (borders, letters, languages, seas …) from the open data set "world-countries" by mledoze (ODbL):
//   node tools/make-lists.js <countries.json>   →  tools/data/country-lists.json
const fs = require('fs'), path = require('path'), WC = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const LANGS = ['en', 'de', 'sv'], dn = Object.fromEntries(LANGS.map(l => [l, new Intl.DisplayNames([l], { type: 'region' })]));
const fixName = { en: { CZ: 'Czechia', TR: 'Turkey', MM: 'Myanmar', CD: 'DR Congo', CG: 'Republic of the Congo', PS: 'Palestine', CI: 'Ivory Coast', CV: 'Cape Verde' }, de: { CD: 'DR Kongo', CG: 'Republik Kongo', PS: 'Palästina', MM: 'Myanmar', CI: 'Elfenbeinküste' }, sv: { CD: 'Kongo-Kinshasa', CG: 'Kongo-Brazzaville', PS: 'Palestina', MM: 'Myanmar', CI: 'Elfenbenskusten' } };
const name = (cc, l) => fixName[l][cc] || dn[l].of(cc);
const by3 = new Map(WC.map(c => [c.cca3, c])), by2 = new Map(WC.map(c => [c.cca2, c]));
const STATES = WC.filter(c => c.unMember || ['VA', 'XK', 'TW'].includes(c.cca2)).map(c => c.cca2);   // 193 UN members + Vatican, Kosovo, Taiwan
const out = [], add = (key, t, ccs, note = ['', '', '']) => { const u = [...new Set(ccs)]; out.push({ key, ccs: u, t: LANGS.map((l, i) => [t[i][0], t[i][1], (Array.isArray(ccs[0]) ? ccs[i] : u).map(c => name(c, l)).join(', '), note[i] || '']) }); };
const NB = n => [`${n} countries.`, `${n} Länder.`, `${n} länder.`];
const W = (en, de, sv) => [[en, `Write down ${en[0].toLowerCase() + en.slice(1)}!`], [de, `Schreib auf: ${de}!`], [sv, `Skriv ner ${sv[0].toLowerCase() + sv.slice(1)}!`]];

// 1. neighbours
const MORE = { ES: ['GB'] }, NOT = { ES: ['GI'], MA: ['EH'], CN: [], DZ: ['EH'], MR: ['EH'] };
for (const cc of 'CN RU BR AT CH IT PL HU TR IR IQ ES BE CZ SK RO RS HR SI BG GR AL MK UA BY LT LV AR BO CO PE MX GT IN PK AF SA JO SY IL TH MM LA ZA KE TZ CD SD ET NG DZ LY ML NE TD ZM KZ GE AZ AM VN EG MA UG'.split(' ')) {
  let b = by2.get(cc).borders.map(x => by3.get(x)?.cca2 || (x === 'UNK' ? 'XK' : null)).filter(x => x && STATES.concat('PS').includes(x) && !(NOT[cc] || []).includes(x)); if (b.length < 3) continue;
  const n = LANGS.map(l => name(cc, l)), de = { CH: 'die Schweiz', TR: 'die Türkei', SK: 'die Slowakei', UA: 'die Ukraine', IR: 'den Iran', IQ: 'den Irak', SD: 'den Sudan', TD: 'den Tschad', CD: 'die DR Kongo' }[cc] || n[1], en = { CD: 'the DR Congo' }[cc] || n[0];
  add('nb-' + cc, [[`Neighbours of ${n[0]}`, `Write down the countries that share a border with ${en}!`], [`Nachbarn: ${n[1]}`, `Schreib die Länder auf, die an ${de} grenzen!`], [`Grannländer till ${n[2]}`, `Skriv ner länderna som gränsar till ${n[2]}!`]], b, NB(b.length));
}
// 2. letters, different in every language
const bare = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const perLang = (key, t, f, min = 5) => { const rows = LANGS.map((l, i) => { const c = STATES.filter(cc => f(l === 'sv' ? name(cc, l) : bare(name(cc, l)), l, i)); return c; }); if (rows.some(r => r.length < min)) return; out.push({ key, ccs: null, t: LANGS.map((l, i) => [t[i][0], t[i][1], rows[i].map(c => name(c, l)).join(', '), NB(rows[i].length)[i]]) }); };
for (const L of 'ABCDEFGIJKLMNPRSTUV') perLang('az-' + L, [[`Countries with ${L}`, `Write down countries that start with ${L}!`], [`Länder mit ${L}`, `Schreib Länder auf, die mit ${L} beginnen!`], [`Länder på ${L}`, `Skriv ner länder som börjar på ${L}!`]], n => n[0].toUpperCase() === L, 4);
perLang('end-land', [['Countries that end in -land', 'Write down countries whose name ends in -land!'], ['Länder auf -land', 'Schreib Länder auf, deren Name auf -land endet!'], ['Länder på -land', 'Skriv ner länder vars namn slutar på -land!']], n => /land$/.test(n));
perLang('end-ia', [['Countries that end in -ia', 'Write down countries whose name ends in -ia!'], ['Länder auf -ien', 'Schreib Länder auf, deren Name auf -ien endet!'], ['Länder på -ien', 'Skriv ner länder vars namn slutar på -ien!']], (n, l) => (l === 'en' ? /ia$/ : /ien$/).test(n));
perLang('len-4', [['Countries with four letters', 'Write down countries with exactly four letters!'], ['Länder mit vier Buchstaben', 'Schreib Länder mit genau vier Buchstaben auf!'], ['Länder med fyra bokstäver', 'Skriv ner länder med exakt fyra bokstäver!']], n => n.length === 4);
perLang('len-5', [['Countries with five letters', 'Write down countries with exactly five letters!'], ['Länder mit fünf Buchstaben', 'Schreib Länder mit genau fünf Buchstaben auf!'], ['Länder med fem bokstäver', 'Skriv ner länder med exakt fem bokstäver!']], n => n.length === 5);
perLang('len-6', [['Countries with six letters', 'Write down countries with exactly six letters!'], ['Länder mit sechs Buchstaben', 'Schreib Länder mit genau sechs Buchstaben auf!'], ['Länder med sex bokstäver', 'Skriv ner länder med exakt sex bokstäver!']], n => n.length === 6);
perLang('len-7', [['Countries with seven letters', 'Write down countries with exactly seven letters!'], ['Länder mit sieben Buchstaben', 'Schreib Länder mit genau sieben Buchstaben auf!'], ['Länder med sju bokstäver', 'Skriv ner länder med exakt sju bokstäver!']], n => n.length === 7);
perLang('two-words', [['Countries with two or more words', 'Write down countries whose name has at least two words!'], ['Länder aus mehreren Wörtern', 'Schreib Länder auf, deren Name aus mindestens zwei Wörtern besteht (oder einen Bindestrich hat)!'], ['Länder med flera ord', 'Skriv ner länder vars namn har minst två ord (eller bindestreck)!']], (n, l) => l === 'en' ? / /.test(n) : /[ -]/.test(n));
// 3. regions and groups
const reg = (r, s) => STATES.filter(cc => { const c = by2.get(cc); return c.region === r && (!s || [].concat(s).includes(c.subregion)); }), list = s => s.split(' ');
const deAuf = s => { const k = s.search(/, (die|deren) /); return k < 0 ? `Schreib ${s} auf!` : `Schreib ${s.slice(0, k)} auf${s.slice(k)}!`; };
const say = (en, de, sv) => [[en[0], `Write down ${en[1]}!`], [de[0], deAuf(de[1])], [sv[0], `Skriv ner ${sv[1]}!`]];
const grp = (key, en, de, sv, ccs, note) => add(key, say(en, de, sv), typeof ccs === 'string' ? list(ccs) : ccs, note || NB((typeof ccs === 'string' ? list(ccs) : ccs).length));
const low = s => (/^([A-ZÄÖ][A-Z]|Europas)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
const G = (key, en, de, sv, ccs, note) => grp(key, [en, low(en)], [de, /^(Die|Der|Das) /.test(de) ? low(de) : de], [sv, low(sv)], ccs, note);
const EU = [...reg('Europe'), 'CY'];
G('europe', 'Countries in Europe', 'Länder in Europa', 'Länder i Europa', [...EU, 'TR', 'KZ', 'GE', 'AM', 'AZ'].filter((x, i, a) => a.indexOf(x) === i), ['Countries that are only partly in Europe count too.', 'Länder, die nur teilweise in Europa liegen, zählen auch.', 'Länder som bara delvis ligger i Europa räknas också.']);
G('asia', 'Countries in Asia', 'Länder in Asien', 'Länder i Asien', [...reg('Asia'), 'PS', 'RU', 'EG'], ['Countries that are only partly in Asia count too.', 'Länder, die nur teilweise in Asien liegen, zählen auch.', 'Länder som bara delvis ligger i Asien räknas också.']);
G('africa', 'Countries in Africa', 'Länder in Afrika', 'Länder i Afrika', reg('Africa'));
G('northamerica', 'Countries in North and Central America', 'Länder in Nord- und Mittelamerika', 'Länder i Nord- och Centralamerika', reg('Americas').filter(cc => by2.get(cc).subregion !== 'South America'));
G('caribbean', 'Countries in the Caribbean', 'Länder in der Karibik', 'Länder i Karibien', reg('Americas', 'Caribbean'));
G('oceania', 'Countries in Oceania', 'Länder in Ozeanien', 'Länder i Oceanien', reg('Oceania'));
G('seasia', 'Countries in Southeast Asia', 'Länder in Südostasien', 'Länder i Sydostasien', reg('Asia', 'South-Eastern Asia'));
G('middleeast', 'Countries in the Middle East', 'Länder im Nahen Osten', 'Länder i Mellanöstern', 'SA AE QA BH KW OM YE IQ IR SY JO LB IL PS TR EG CY');
G('eastafrica', 'Countries in East Africa', 'Länder in Ostafrika', 'Länder i Östafrika', reg('Africa', 'Eastern Africa'));
G('westafrica', 'Countries in West Africa', 'Länder in Westafrika', 'Länder i Västafrika', reg('Africa', 'Western Africa'));
G('balkan', 'Countries on the Balkan Peninsula', 'Balkanländer', 'Länder på Balkan', 'GR AL MK BG XK ME RS BA HR SI RO TR', ['Slovenia, Romania and Turkey are only partly there.', 'Slowenien, Rumänien und die Türkei liegen nur teilweise dort.', 'Slovenien, Rumänien och Turkiet ligger bara delvis där.']);
G('stan', 'Countries that end in -stan', 'Länder mit der Endung -stan', 'Länder på -stan', 'KZ UZ TM KG TJ AF PK');
G('ussr', 'Countries that were part of the Soviet Union', 'Länder der ehemaligen Sowjetunion', 'Länder som var med i Sovjetunionen', 'RU UA BY MD EE LV LT GE AM AZ KZ UZ TM KG TJ');
G('yugoslavia', 'Countries that were part of Yugoslavia', 'Länder des ehemaligen Jugoslawien', 'Länder som var med i Jugoslavien', 'SI HR BA RS ME MK XK');
G('eu6', 'Founding members of the EU', 'Gründungsländer der EU', 'EU:s grundarländer', 'DE FR IT BE NL LU');
G('noteu', 'Countries in Europe that are not in the EU', 'Länder in Europa, die nicht in der EU sind', 'Länder i Europa som inte är med i EU', 'NO IS CH LI GB RU UA BY MD RS BA ME MK AL XK AD MC SM VA TR');
G('euro', 'EU countries that pay with the euro', 'EU-Länder mit dem Euro', 'EU-länder med euron', 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG');
G('nato', 'Countries in NATO', 'Länder in der NATO', 'Länder i Nato', 'AL BE BG CA HR CZ DK EE FI FR DE GR HU IS IT LV LT LU ME NL MK NO PL PT RO SK SI ES SE TR GB US');
G('nuclear', 'Countries with nuclear weapons', 'Länder mit Atomwaffen', 'Länder med kärnvapen', 'US RU GB FR CN IN PK KP IL');
G('monarchy', 'Countries in Europe with a king, queen, prince or duke', 'Länder in Europa mit König, Königin, Fürst oder Herzog', 'Länder i Europa med kung, drottning, furste eller storhertig', 'SE NO DK GB NL BE ES LU LI MC AD VA');
G('kingcharles', 'Countries with King Charles as head of state', 'Länder mit König Charles als Staatsoberhaupt', 'Länder med kung Charles som statschef', 'GB CA AU NZ JM BS GD PG SB TV LC VC BZ AG KN');
G('wcwinner', "Countries that have won the men's football World Cup", 'Fußball-Weltmeister der Männer', 'Länder som har vunnit fotbolls-VM för herrar', 'BR DE IT AR FR UY GB ES', ['England counts as the United Kingdom.', 'England zählt als Vereinigtes Königreich.', 'England räknas som Storbritannien.']);
G('wchost', "Countries that have hosted the men's football World Cup", 'Gastgeber der Fußball-WM der Männer', 'Värdländer för fotbolls-VM för herrar', 'UY IT FR BR CH SE CL GB MX DE AR ES US KR JP ZA RU QA CA');
G('emwinner', "Countries that have won the men's football Euros", 'Fußball-Europameister der Männer', 'Länder som har vunnit fotbolls-EM för herrar', 'RU ES IT CZ DE FR NL DK GR PT', ['Won by the Soviet Union (1960) and Czechoslovakia (1976), counted as Russia and Czechia.', 'Sowjetunion (1960) und Tschechoslowakei (1976) zählen als Russland und Tschechien.', 'Sovjetunionen (1960) och Tjeckoslovakien (1976) räknas som Ryssland och Tjeckien.']);
G('summerolympics', 'Countries that have hosted the Summer Olympics', 'Gastgeber der Olympischen Sommerspiele', 'Länder som har haft sommar-OS', 'GR FR US GB SE BE NL DE FI AU IT JP MX CA RU KR ES CN BR');
G('winterolympics', 'Countries that have hosted the Winter Olympics', 'Gastgeber der Olympischen Winterspiele', 'Länder som har haft vinter-OS', 'FR CH US DE NO IT AT JP BA CA RU KR CN');
G('esc', 'Countries that have won the Eurovision Song Contest', 'Gewinner des Eurovision Song Contest', 'Länder som har vunnit Eurovision Song Contest', 'IE SE FR GB LU NL IL IT ES DK NO UA AT CH DE MC BE EE LV TR GR FI RU RS AZ PT BG', ['Yugoslavia won too, in 1989.', '1989 gewann auch Jugoslawien.', '1989 vann även Jugoslavien.']);
G('big10', 'The ten largest countries by area', 'Die zehn flächengrößten Länder', 'De tio största länderna till ytan', 'RU CA CN US BR AU IN AR KZ DZ');
G('small10', 'The ten smallest countries of Europe by area', 'Die zehn flächenkleinsten Länder Europas', 'Europas tio minsta länder till ytan', 'VA MC SM LI MT AD LU CY XK ME');
G('pop100', 'Countries with more than 100 million people', 'Länder mit mehr als 100 Millionen Einwohnern', 'Länder med mer än 100 miljoner invånare', 'IN CN US ID PK NG BR BD RU ET MX JP PH EG CD VN');
G('island-eu', 'Island countries in Europe', 'Inselstaaten in Europa', 'Ö-länder i Europa', 'IS IE GB MT CY');
G('islands', 'Countries that are islands', 'Länder, die Inseln sind', 'Länder som är öar', STATES.filter(cc => { const c = by2.get(cc); return !c.landlocked && c.borders.length === 0 && !['AU', 'KR', 'DK'].includes(cc); }).concat('IE', 'GB', 'ID', 'PG', 'TL', 'HT', 'DO', 'BN').filter(x => x !== 'BN'), ['Countries made of several islands count too.', 'Länder aus mehreren Inseln zählen auch.', 'Länder med flera öar räknas också.']);
G('landlocked-africa', 'Countries in Africa without a coast', 'Länder in Afrika ohne Küste', 'Länder i Afrika utan kust', reg('Africa').filter(cc => by2.get(cc).landlocked));
G('landlocked-asia', 'Countries in Asia without a coast', 'Länder in Asien ohne Küste', 'Länder i Asien utan kust', reg('Asia').filter(cc => by2.get(cc).landlocked));
G('left', 'Countries that drive on the left', 'Länder mit Linksverkehr', 'Länder med vänstertrafik', 'GB IE MT CY AU NZ JP IN PK BD LK NP BT TH MY SG ID BN TL ZA NA BW ZW ZM MW MZ TZ KE UG LS SZ MU SC JM BB TT BS GD LC VC DM AG KN GY SR PG SB FJ TO WS TV KI NR MV');
G('cross', 'Countries with a cross on the flag', 'Länder mit einem Kreuz in der Flagge', 'Länder med ett kors i flaggan', 'SE NO DK FI IS CH GB GR SK GE MT AU NZ RS MD ME DM TO TV FJ ES PT SM VA', ['Small crosses in a coat of arms count too.', 'Kleine Kreuze im Wappen zählen auch.', 'Små kors i ett vapen räknas också.']);
G('moonflag', 'Countries with a crescent moon on the flag', 'Länder mit einem Halbmond in der Flagge', 'Länder med en halvmåne i flaggan', 'TR TN DZ PK MY MR AZ LY UZ TM KM MV SG NP MN BN HR');
G('redwhite', 'Countries with a flag in only red and white', 'Länder mit einer nur rot-weißen Flagge', 'Länder med en helt röd och vit flagga', 'AT DK CH PL MC ID JP CA TR TN GE BH QA SG PE LV TO MT', ['Qatar (maroon) and Latvia (dark red) count too.', 'Katar und Lettland (dunkelrot) zählen auch.', 'Qatar och Lettland (mörkröda) räknas också.']);
G('blackredyellow', 'Countries with black, red and yellow or gold on the flag', 'Länder mit Schwarz, Rot und Gelb oder Gold in der Flagge', 'Länder med svart, rött och gult eller guld i flaggan', 'DE BE UG PG AO TL ZW MZ ZA GH GY VU BN KN ST GW SZ TT EG AL ME AG CM', ['Other flags may count too: judge yourself.', 'Weitere Flaggen können zählen: bitte selbst bewerten.', 'Fler flaggor kan räknas: bedöm själv.']);
// 4. languages
const lang = (k, extra = [], minus = []) => STATES.filter(cc => by2.get(cc).languages && Object.keys(by2.get(cc).languages).includes(k) && !minus.includes(cc)).concat(extra);
G('spanish', 'Countries where Spanish is an official language', 'Länder mit der Amtssprache Spanisch', 'Länder där spanska är officiellt språk', lang('spa', [], ['BZ', 'US', 'EH']));
G('french', 'Countries where French is an official language', 'Länder mit der Amtssprache Französisch', 'Länder där franska är officiellt språk', lang('fra', [], ['LB', 'ML', 'BF', 'NE']), ['Mali, Burkina Faso and Niger dropped it recently.', 'Mali, Burkina Faso und Niger haben es kürzlich abgeschafft.', 'Mali, Burkina Faso och Niger har nyligen tagit bort det.']);
G('portuguese', 'Countries where Portuguese is an official language', 'Länder mit der Amtssprache Portugiesisch', 'Länder där portugisiska är officiellt språk', 'PT BR AO MZ CV GW ST TL GQ');
G('german', 'Countries where German is an official language', 'Länder mit der Amtssprache Deutsch', 'Länder där tyska är officiellt språk', 'DE AT CH LI LU BE');
G('arabic', 'Countries where Arabic is an official language', 'Länder mit der Amtssprache Arabisch', 'Länder där arabiska är officiellt språk', lang('ara', ['PS'], ['IL', 'ER', 'PS']));
G('english', 'Countries where English is an official language', 'Länder mit der Amtssprache Englisch', 'Länder där engelska är officiellt språk', lang('eng'), ['There are more than 50.', 'Es sind mehr als 50.', 'Det är fler än 50.']);
// 5. seas, rivers, mountains
const sea = (key, en, de, sv, ccs) => G('sea-' + key, `Countries on the ${en}`, `Länder ${de}`, `Länder vid ${sv}`, ccs);
sea('med', 'Mediterranean Sea', 'am Mittelmeer', 'Medelhavet', 'ES FR MC IT SI HR BA ME AL GR TR SY LB IL PS EG LY TN DZ MA MT CY GB');
sea('black', 'Black Sea', 'am Schwarzen Meer', 'Svarta havet', 'TR BG RO UA RU GE');
sea('baltic', 'Baltic Sea', 'an der Ostsee', 'Östersjön', 'SE FI RU EE LV LT PL DE DK');
sea('north', 'North Sea', 'an der Nordsee', 'Nordsjön', 'GB NO DK DE NL BE FR SE');
sea('red', 'Red Sea', 'am Roten Meer', 'Röda havet', 'EG SD ER DJ SA YE JO IL');
sea('caspian', 'Caspian Sea', 'am Kaspischen Meer', 'Kaspiska havet', 'RU KZ TM IR AZ');
sea('gulf', 'Persian Gulf', 'am Persischen Golf', 'Persiska viken', 'IR IQ KW SA BH QA AE OM');
sea('adria', 'Adriatic Sea', 'an der Adria', 'Adriatiska havet', 'IT SI HR BA ME AL');
const Rv = (key, en, de, sv, ccs) => G('river-' + key, `Countries on the ${en}`, `Länder ${de}`, `Länder längs ${sv}`, ccs);
Rv('danube', 'river Danube', 'an der Donau', 'Donau', 'DE AT SK HU HR RS RO BG MD UA');
Rv('rhine', 'river Rhine', 'am Rhein', 'Rhen', 'CH LI AT DE FR NL');
Rv('nile', 'river Nile and its sources', 'am Nil und seinen Quellflüssen', 'Nilen och dess källfloder', 'EG SD SS UG KE TZ RW BI ET ER CD');
Rv('mekong', 'river Mekong', 'am Mekong', 'Mekong', 'CN MM LA TH KH VN');
G('alps', 'Countries in the Alps', 'Länder in den Alpen', 'Länder i Alperna', 'FR CH IT AT DE SI LI MC');
G('andes', 'Countries in the Andes', 'Länder in den Anden', 'Länder i Anderna', 'VE CO EC PE BO CL AR');
G('sahara', 'Countries in the Sahara', 'Länder in der Sahara', 'Länder i Sahara', 'DZ TD EG LY ML MR MA NE SD TN');
G('equator', 'Countries on the equator', 'Länder am Äquator', 'Länder vid ekvatorn', 'EC CO BR ST GA CG CD UG KE SO MV ID KI');
G('arctic', 'Countries on or north of the Arctic Circle', 'Länder mit Land am oder nördlich vom Polarkreis', 'Länder med land vid eller norr om polcirkeln', 'NO SE FI RU US CA DK IS');
G('fjoin', 'Countries whose capital starts with the same letter as the country', 'Länder, deren Hauptstadt mit demselben Buchstaben beginnt', 'Länder vars huvudstad börjar på samma bokstav', 'DZ AD BR BZ BI GT GY KW LU MX MC PA SM SG DJ GW TN BS MV', ['For example Algeria and Algiers, in English names.', 'Zum Beispiel Algerien und Algier.', 'Till exempel Algeriet och Alger.']);
G('samecap', 'Countries with a capital of the same or nearly the same name', 'Länder, die (fast) so heißen wie ihre Hauptstadt', 'Länder som heter (nästan) som sin huvudstad', 'LU MC SM SG VA GT MX PA KW DJ BR DZ TN GW AD ST');
fs.writeFileSync(path.join(__dirname, 'data/country-lists.json'), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
const caps = r => STATES.filter(cc => by2.get(cc).region === r && by2.get(cc).capital?.[0]).map(cc => by2.get(cc).capital[0]);
console.log(out.length, 'lists;', out.filter(o => !o.t[0][2]).length, 'empty'); for (const o of out) console.log(o.key, '|', o.t.map(t => t[2].split(', ').length).join('/'), '|', o.t[0][1], '|', o.t[process.argv[3] || 0][2].slice(0, 200));
