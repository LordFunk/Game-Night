// Lists (Write down …!): a word counts in every language, whatever language the game is in. "Earth", "Erde" and "Jorden" are one answer.
// Most lists have the same order in every language, so the words belong together by their position. The others are paired here: English = German = Swedish.
const { variants } = require('./answers');
const PAIRS = {
  'l-30': 'Animal=Das Tier=Djuret|Swedish Chef=Der dänische Koch=Svenska kocken|Bunsen=Dr. Bunsen Honigtau-Bunsenbrenner=Bunsen|Big Bird=Bibo=Pippo|Cookie Monster=Krümelmonster=Kakmonstret|Grover=Grobi=Grover|Count von Count=Graf Zahl=Greven',
  'l-36': 'Madicken=Madita=Madicken|Jonathan=Jonathan=Jonatan|Skorpan=Krümel=Skorpan|Mr Nilsson=Herr Nilsson=Herr Nilsson|=Ferien auf Saltkrokan=Tjorven',
  'l-73': 'Edam=Edamer=Edamer|Cottage cheese=Hüttenkäse=Keso|Goat cheese=Ziegenkäse=Getost|Västerbotten==Västerbottensost|Tilsit=Tilsiter=Tilsiter',
  'l-117': "Romeo and Juliet=Romeo und Julia=Romeo och Julia|A Midsummer Night's Dream=Ein Sommernachtstraum=En midsommarnattsdröm|The Tempest=Der Sturm=Stormen|Antony and Cleopatra=Antonius und Cleopatra=Antonius och Cleopatra|Twelfth Night=Was ihr wollt=Trettondagsafton|Much Ado About Nothing=Viel Lärm um nichts=Mycket väsen för ingenting|As You Like It=Wie es euch gefällt=Som ni behagar|The Merchant of Venice=Der Kaufmann von Venedig=Köpmannen i Venedig|The Taming of the Shrew=Der Widerspenstigen Zähmung=Så tuktas en argbigga|Henry V=Heinrich V.=Henrik V|The Winter's Tale=Das Wintermärchen=En vintersaga|The Comedy of Errors=Die Komödie der Irrungen=Förvillelser|Measure for Measure=Maß für Maß=Lika för lika|All's Well That Ends Well=Ende gut alles gut=När slutet är gott är allting gott|The Merry Wives of Windsor=Die lustigen Weiber von Windsor=Muntra fruarna i Windsor",
  'l-128': 'Danube=Donau=Donau|Rhine=Rhein=Rhen|Volga=Wolga=Volga|Thames=Themse=Themsen|Vistula=Weichsel=Wisła|Dnieper=Dnepr=Dnepr|Dniester=Dnister=Dnestr|Tiber=Tiber=Tibern|Tagus=Tajo=Tajo|Moselle=Mosel=Mosel|Meuse=Maas=Maas|Dvina=Dwina=Daugava|Vltava=Moldau=|Drava=Drau=Drava|Sava=Save=Sava',
  'l-182': 'Skull=Schädel=Skalle|Jaw=Kiefer=Käke|Collarbone=Schlüsselbein=Nyckelben|Shoulder blade=Schulterblatt=Skulderblad|Rib=Rippe=Revben|Breastbone=Brustbein=Bröstben|Spine=Wirbel=Ryggkota|Upper arm bone=Oberarmknochen=Överarmsben|Radius=Speiche=Strålben|Ulna=Elle=Armbågsben|Pelvis=Becken=Bäcken|Thigh bone=Oberschenkelknochen=Lårben|Kneecap=Kniescheibe=Knäskål|Shin bone=Schienbein=Skenben|Fibula=Wadenbein=Vadben|Tailbone=Steißbein=Svanskota|Heel bone=Fersenbein=Hälben|Hammer=Hammer=Hammaren|Anvil=Amboss=Städet|Stirrup=Steigbügel=Stigbygeln|Ankle=Sprungbein=Språngben|Toe bones=Zehenknochen=Tåben|Cheekbone=Jochbein=Kindben|Sacrum=Kreuzbein=Korsben|=Nasenbein=Näsben',
  'l-186': 'Brussels=Brüssel=Bryssel|Bucharest=Bukarest=Bukarest|Belgrade=Belgrad=Belgrad|Baghdad=Bagdad=Bagdad|Bishkek=Bischkek=Bisjkek',
  'l-201': 'Waltz=Walzer=Vals|Foxtrot=Foxtrott=Foxtrot|Ballet=Ballett=Balett|Tap dance=Stepptanz=Stepp|Belly dance=Bauchtanz=Magdans',
  'l-222': 'Hansel and Gretel=Hänsel und Gretel=Hans och Greta|Snow White=Schneewittchen=Snövit|Cinderella=Aschenputtel=Askungen|Little Red Riding Hood=Rotkäppchen=Rödluvan|Sleeping Beauty=Dornröschen=Törnrosa|Rumpelstiltskin=Rumpelstilzchen=|The Frog Prince=Der Froschkönig=Grodprinsen|The Bremen Town Musicians=Die Bremer Stadtmusikanten=Stadsmusikanterna från Bremen|The Wolf and the Seven Young Goats=Der Wolf und die sieben Geißlein=Vargen och de sju killingarna|The Goose Girl=Die Gänsemagd=Gåsflickan|The Golden Goose=Die goldene Gans=Guldgåsen|Hans in Luck=Hans im Glück=Lyckans Hans|The Brave Little Tailor=Das tapfere Schneiderlein=Den tappra lilla skräddaren|Tom Thumb=Daumesdick=Tummeliten|Snow-White and Rose-Red=Schneeweißchen und Rosenrot=Snövit och Rosenröd|King Thrushbeard=König Drosselbart=Kung Trastskägg|The Star Money=Die Sterntaler=|The Hare and the Hedgehog=Der Hase und der Igel=Haren och igelkotten|=Der gestiefelte Kater=Mästerkatten i stövlar',
  'l-244': 'Rome=Rom=Rom|Milan=Mailand=Milano|Naples=Neapel=Neapel|Genoa=Genua=Genua|Florence=Florenz=Florens|Venice=Venedig=Venedig|Trieste=Triest=Trieste|Bolzano=Bozen=Bolzano',
  'l-245': 'Poodle=Pudel=Pudel|German Shepherd=Deutscher Schäferhund=Schäfer|Dachshund=Dackel=Tax|Bulldog=Bulldogge=Bulldogg|Pug=Mops=Mops|Dalmatian=Dalmatiner=Dalmatiner|Great Dane=Deutsche Dogge=Grand danois|Doberman=Dobermann=Dobermann|St Bernard=Bernhardiner=Sankt bernhardshund|Pomeranian=Zwergspitz=Pomeranian|Maltese=Malteser=Malteser|Newfoundland=Neufundländer=Newfoundlandshund|Bernese Mountain Dog=Berner Sennenhund=Berner sennenhund|Samoyed=Samojede=Samojedhund|Pekingese=Pekinese=Pekingese'
};
const ALONE = ['l-174'];             // the keyboard: German keys are in another order
const NOT_SAME = { 'l-169': ['Korn'] };   // spirits: the Swedish list has Punsch in its place
const LANGS = ['en', 'de', 'sv'];
const parse = str => String(str || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean).map(x => { const [main, ...alts] = x.split('/').map(y => y.trim()).filter(Boolean); return { main, alts }; }).filter(e => e.main);

// words: { en, de, sv } = the answers of the list in every language. Returns [{ main, alts, extra }]; extra: right, but only in the list of another language (not shown).
function listFor(id, words, lang) {
  const own = parse(words[lang]), all = e => [e.main, ...e.alts].flatMap(variants), taken = new Map(); own.forEach(e => all(e).forEach(v => taken.has(v) || taken.set(v, e)));
  if (ALONE.includes(id)) return own;
  const pairs = PAIRS[id]?.split('|').map(r => r.split('=')), extra = [];
  for (const l of LANGS) if (l !== lang && words[l]) parse(words[l]).forEach((f, k) => {
    let e = null; const same = parse(words[l]).length === own.length && !pairs;
    if (same && !NOT_SAME[id]?.some(x => [f.main, own[k].main].includes(x))) e = own[k];
    if (!e && pairs) { const row = pairs.find(r => r[LANGS.indexOf(l)] === f.main), m = row?.[LANGS.indexOf(lang)]; e = m ? own.find(x => x.main === m) : null; if (!e && row) e = extra.find(x => x.row === row); if (!e && row) { extra.push(e = { main: f.main, alts: [], extra: true, row }); } }
    if (!e) e = [f.main, ...f.alts].flatMap(variants).map(v => taken.get(v)).find(Boolean);
    if (!e) extra.push(e = { main: f.main, alts: [], extra: true });
    for (const w of [f.main, ...f.alts]) { const vs = variants(w); if (vs.some(v => taken.has(v) && taken.get(v) !== e)) continue; vs.forEach(v => taken.set(v, e)); if (w !== e.main && !e.alts.includes(w)) e.alts.push(w); }   // the language of the game comes first
  });
  return [...own, ...extra.map(({ row, ...e }) => e)];
}
module.exports = { listFor, parse, PAIRS };
