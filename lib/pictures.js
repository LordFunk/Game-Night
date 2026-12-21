// Pictures for the "Blurry reveal" game, downloaded on demand from Wikipedia / Wikimedia Commons (free licences, credit: the article).
// [Wikipedia article, English name, German name, Swedish name] — the article's lead photo is used.
const LANDMARKS = [
  ['Eiffel Tower', 'Eiffel Tower', 'Eiffelturm', 'Eiffeltornet'], ['Statue of Liberty', 'Statue of Liberty', 'Freiheitsstatue', 'Frihetsgudinnan'], ['Taj Mahal', 'Taj Mahal', 'Taj Mahal', 'Taj Mahal'],
  ['Great Wall of China', 'Great Wall of China', 'Chinesische Mauer', 'Kinesiska muren'], ['Colosseum', 'Colosseum', 'Kolosseum', 'Colosseum'], ['Giza pyramid complex', 'Pyramids of Giza', 'Pyramiden von Gizeh', 'Pyramiderna i Giza'],
  ['Machu Picchu', 'Machu Picchu', 'Machu Picchu', 'Machu Picchu'], ['Christ the Redeemer (statue)', 'Christ the Redeemer', 'Christusstatue (Rio)', 'Kristusstatyn i Rio'], ['Sydney Opera House', 'Sydney Opera House', 'Sydney Opera House', 'Operahuset i Sydney'],
  ['Big Ben', 'Big Ben', 'Big Ben', 'Big Ben'], ['Tower Bridge', 'Tower Bridge', 'Tower Bridge', 'Tower Bridge'], ['Golden Gate Bridge', 'Golden Gate Bridge', 'Golden Gate Bridge', 'Golden Gate-bron'],
  ['Leaning Tower of Pisa', 'Leaning Tower of Pisa', 'Schiefer Turm von Pisa', 'Lutande tornet i Pisa'], ['Angkor Wat', 'Angkor Wat', 'Angkor Wat', 'Angkor Wat'], ['Petra', 'Petra', 'Petra', 'Petra'],
  ['Stonehenge', 'Stonehenge', 'Stonehenge', 'Stonehenge'], ['Parthenon', 'Parthenon', 'Parthenon', 'Parthenon'], ['Burj Khalifa', 'Burj Khalifa', 'Burj Khalifa', 'Burj Khalifa'],
  ['Sagrada Família', 'Sagrada Família', 'Sagrada Família', 'Sagrada Família'], ['Brandenburg Gate', 'Brandenburg Gate', 'Brandenburger Tor', 'Brandenburger Tor'], ['Mount Fuji', 'Mount Fuji', 'Fuji', 'Fuji'],
  ['Niagara Falls', 'Niagara Falls', 'Niagarafälle', 'Niagarafallen'], ['Grand Canyon', 'Grand Canyon', 'Grand Canyon', 'Grand Canyon'], ['Empire State Building', 'Empire State Building', 'Empire State Building', 'Empire State Building'],
  ['Arc de Triomphe', 'Arc de Triomphe', 'Triumphbogen (Paris)', 'Triumfbågen i Paris'], ['Notre-Dame de Paris', 'Notre-Dame', 'Notre-Dame', 'Notre-Dame'], ['Neuschwanstein Castle', 'Neuschwanstein Castle', 'Schloss Neuschwanstein', 'Slottet Neuschwanstein'],
  ['Hagia Sophia', 'Hagia Sophia', 'Hagia Sophia', 'Hagia Sofia'], ["Saint Basil's Cathedral", "Saint Basil's Cathedral", 'Basilius-Kathedrale', 'Sankt Basilius-katedralen'], ['Forbidden City', 'Forbidden City', 'Verbotene Stadt', 'Förbjudna staden'],
  ['Chichen Itza', 'Chichén Itzá', 'Chichén Itzá', 'Chichén Itzá'], ['Moai', 'Moai statues', 'Moai-Statuen', 'Moai-statyer'], ['Times Square', 'Times Square', 'Times Square', 'Times Square'],
  ['Space Needle', 'Space Needle', 'Space Needle', 'Space Needle'], ['CN Tower', 'CN Tower', 'CN Tower', 'CN Tower'], ['Mount Rushmore', 'Mount Rushmore', 'Mount Rushmore', 'Mount Rushmore'],
  ['Alhambra', 'Alhambra', 'Alhambra', 'Alhambra'], ['Buckingham Palace', 'Buckingham Palace', 'Buckingham Palace', 'Buckingham Palace'], ['Uluru', 'Uluru', 'Uluru', 'Uluru'],
  ['Matterhorn', 'Matterhorn', 'Matterhorn', 'Matterhorn'], ['Victoria Falls', 'Victoria Falls', 'Victoriafälle', 'Victoriafallen'], ['Petronas Towers', 'Petronas Towers', 'Petronas Towers', 'Petronas Towers'],
  ['Mont-Saint-Michel', 'Mont-Saint-Michel', 'Mont-Saint-Michel', 'Mont-Saint-Michel'], ['Cologne Cathedral', 'Cologne Cathedral', 'Kölner Dom', 'Kölnerdomen'], ['Atomium', 'Atomium', 'Atomium', 'Atomium'],
  ['Kinkaku-ji', 'Golden Pavilion (Kyoto)', 'Goldener Pavillon (Kyoto)', 'Guldpaviljongen i Kyoto'], ['Louvre', 'Louvre', 'Louvre', 'Louvren']
];
const ANIMALS = [
  ['Lion', 'Lion', 'Löwe', 'Lejon'], ['African elephant', 'Elephant', 'Elefant', 'Elefant'], ['Giraffe', 'Giraffe', 'Giraffe', 'Giraff'], ['Plains zebra', 'Zebra', 'Zebra', 'Zebra'], ['Tiger', 'Tiger', 'Tiger', 'Tiger'],
  ['Polar bear', 'Polar bear', 'Eisbär', 'Isbjörn'], ['Penguin', 'Penguin', 'Pinguin', 'Pingvin'], ['Kangaroo', 'Kangaroo', 'Känguru', 'Känguru'], ['Koala', 'Koala', 'Koala', 'Koala'], ['Giant panda', 'Panda', 'Panda', 'Panda'],
  ['Gorilla', 'Gorilla', 'Gorilla', 'Gorilla'], ['Chimpanzee', 'Chimpanzee', 'Schimpanse', 'Schimpans'], ['Hippopotamus', 'Hippo', 'Nilpferd', 'Flodhäst'], ['Rhinoceros', 'Rhinoceros', 'Nashorn', 'Noshörning'], ['Cheetah', 'Cheetah', 'Gepard', 'Gepard'],
  ['Leopard', 'Leopard', 'Leopard', 'Leopard'], ['Gray wolf', 'Wolf', 'Wolf', 'Varg'], ['Red fox', 'Fox', 'Fuchs', 'Räv'], ['Owl', 'Owl', 'Eule', 'Uggla'], ['Bald eagle', 'Bald eagle', 'Weißkopfseeadler', 'Vithövdad havsörn'],
  ['Flamingo', 'Flamingo', 'Flamingo', 'Flamingo'], ['Peafowl', 'Peacock', 'Pfau', 'Påfågel'], ['Parrot', 'Parrot', 'Papagei', 'Papegoja'], ['Toucan', 'Toucan', 'Tukan', 'Tukan'], ['Nile crocodile', 'Crocodile', 'Krokodil', 'Krokodil'],
  ['Sea turtle', 'Sea turtle', 'Meeresschildkröte', 'Havssköldpadda'], ['Bottlenose dolphin', 'Dolphin', 'Delfin', 'Delfin'], ['Humpback whale', 'Humpback whale', 'Buckelwal', 'Knölval'], ['Walrus', 'Walrus', 'Walross', 'Valross'],
  ['Dromedary', 'Camel', 'Kamel', 'Kamel'], ['Llama', 'Llama', 'Lama', 'Lama'], ['Sloth', 'Sloth', 'Faultier', 'Sengångare'], ['Meerkat', 'Meerkat', 'Erdmännchen', 'Surikat'], ['Chameleon', 'Chameleon', 'Chamäleon', 'Kameleont'],
  ['Octopus', 'Octopus', 'Oktopus', 'Bläckfisk'], ['Jellyfish', 'Jellyfish', 'Qualle', 'Manet'], ['European hedgehog', 'Hedgehog', 'Igel', 'Igelkott'], ['Squirrel', 'Squirrel', 'Eichhörnchen', 'Ekorre'], ['Beaver', 'Beaver', 'Biber', 'Bäver'],
  ['Moose', 'Moose', 'Elch', 'Älg'], ['Reindeer', 'Reindeer', 'Rentier', 'Ren'], ['American bison', 'Bison', 'Bison', 'Bison'], ['Orangutan', 'Orangutan', 'Orang-Utan', 'Orangutang'], ['Red panda', 'Red panda', 'Kleiner Panda', 'Röd panda'],
  ['Platypus', 'Platypus', 'Schnabeltier', 'Näbbdjur'], ['Ostrich', 'Ostrich', 'Strauß', 'Struts'], ['Pelican', 'Pelican', 'Pelikan', 'Pelikan'], ['Seahorse', 'Seahorse', 'Seepferdchen', 'Sjöhäst'], ['Hummingbird', 'Hummingbird', 'Kolibri', 'Kolibri']
];
const THINGS = [
  ['Aerial tramway', 'Cable car', 'Seilbahn', 'Linbana'], ['Funicular', 'Funicular', 'Standseilbahn', 'Bergbana'], ['Windmill', 'Windmill', 'Windmühle', 'Väderkvarn'], ['Lighthouse', 'Lighthouse', 'Leuchtturm', 'Fyr'],
  ['Igloo', 'Igloo', 'Iglu', 'Igloo'], ['Skyscraper', 'Skyscraper', 'Wolkenkratzer', 'Skyskrapa'], ['Tree house', 'Tree house', 'Baumhaus', 'Trädkoja'], ['Houseboat', 'Houseboat', 'Hausboot', 'Husbåt'],
  ['Log cabin', 'Log cabin', 'Blockhütte', 'Timmerstuga'], ['Pagoda', 'Pagoda', 'Pagode', 'Pagod'], ['Tipi', 'Tipi', 'Tipi', 'Tipi'], ['Yurt', 'Yurt', 'Jurte', 'Yurta'], ['Gondola', 'Gondola', 'Gondel', 'Gondol'],
  ['Hot-air balloon', 'Hot-air balloon', 'Heißluftballon', 'Luftballong'], ['Ferris wheel', 'Ferris wheel', 'Riesenrad', 'Pariserhjul'], ['Roller coaster', 'Roller coaster', 'Achterbahn', 'Berg-och-dalbana'],
  ['Double-decker bus', 'Double-decker bus', 'Doppeldeckerbus', 'Dubbeldäckare'], ['Auto rickshaw', 'Tuk-tuk', 'Tuk-Tuk', 'Tuk-tuk'], ['Steam locomotive', 'Steam locomotive', 'Dampflok', 'Ånglok'], ['Submarine', 'Submarine', 'U-Boot', 'Ubåt'],
  ['Helicopter', 'Helicopter', 'Hubschrauber', 'Helikopter'], ['Carousel', 'Carousel', 'Karussell', 'Karusell'], ['Greenhouse', 'Greenhouse', 'Gewächshaus', 'Växthus'], ['Barn', 'Barn', 'Scheune', 'Lada'],
  ['Suspension bridge', 'Suspension bridge', 'Hängebrücke', 'Hängbro'], ['Chalet', 'Chalet', 'Chalet', 'Chalet'], ['Stilt house', 'Stilt house', 'Pfahlbau', 'Pålhus'], ['Water tower', 'Water tower', 'Wasserturm', 'Vattentorn'],
  ['Drawbridge', 'Drawbridge', 'Zugbrücke', 'Vindbrygga'], ['Snowmobile', 'Snowmobile', 'Schneemobil', 'Snöskoter'], ['Tram', 'Tram', 'Straßenbahn', 'Spårvagn'], ['Castle', 'Castle', 'Burg', 'Borg']
];
const PLACES = [
  ['Manhattan', 'Manhattan', 'Manhattan', 'Manhattan'], ['Paris', 'Paris', 'Paris', 'Paris'], ['London', 'London', 'London', 'London'], ['Tokyo', 'Tokyo', 'Tokio', 'Tokyo'], ['Dubai', 'Dubai', 'Dubai', 'Dubai'],
  ['Venice', 'Venice', 'Venedig', 'Venedig'], ['Rome', 'Rome', 'Rom', 'Rom'], ['Hong Kong', 'Hong Kong', 'Hongkong', 'Hongkong'], ['Singapore', 'Singapore', 'Singapur', 'Singapore'], ['Sydney', 'Sydney', 'Sydney', 'Sydney'],
  ['Rio de Janeiro', 'Rio de Janeiro', 'Rio de Janeiro', 'Rio de Janeiro'], ['Istanbul', 'Istanbul', 'Istanbul', 'Istanbul'], ['Barcelona', 'Barcelona', 'Barcelona', 'Barcelona'], ['Amsterdam', 'Amsterdam', 'Amsterdam', 'Amsterdam'], ['Berlin', 'Berlin', 'Berlin', 'Berlin'],
  ['Moscow', 'Moscow', 'Moskau', 'Moskva'], ['San Francisco', 'San Francisco', 'San Francisco', 'San Francisco'], ['Las Vegas', 'Las Vegas', 'Las Vegas', 'Las Vegas'], ['Chicago', 'Chicago', 'Chicago', 'Chicago'], ['Los Angeles', 'Los Angeles', 'Los Angeles', 'Los Angeles'],
  ['Miami', 'Miami', 'Miami', 'Miami'], ['Shanghai', 'Shanghai', 'Schanghai', 'Shanghai'], ['Beijing', 'Beijing', 'Peking', 'Peking'], ['Seoul', 'Seoul', 'Seoul', 'Seoul'], ['Bangkok', 'Bangkok', 'Bangkok', 'Bangkok'],
  ['Mumbai', 'Mumbai', 'Mumbai', 'Mumbai'], ['Cairo', 'Cairo', 'Kairo', 'Kairo'], ['Cape Town', 'Cape Town', 'Kapstadt', 'Kapstaden'], ['Santorini', 'Santorini', 'Santorin', 'Santorini'], ['Monaco', 'Monaco', 'Monaco', 'Monaco'],
  ['Prague', 'Prague', 'Prag', 'Prag'], ['Vienna', 'Vienna', 'Wien', 'Wien'], ['Budapest', 'Budapest', 'Budapest', 'Budapest'], ['Stockholm', 'Stockholm', 'Stockholm', 'Stockholm'], ['Copenhagen', 'Copenhagen', 'Kopenhagen', 'Köpenhamn'],
  ['Oslo', 'Oslo', 'Oslo', 'Oslo'], ['Helsinki', 'Helsinki', 'Helsinki', 'Helsingfors'], ['Lisbon', 'Lisbon', 'Lissabon', 'Lissabon'], ['Madrid', 'Madrid', 'Madrid', 'Madrid'], ['Athens', 'Athens', 'Athen', 'Aten'],
  ['Florence', 'Florence', 'Florenz', 'Florens'], ['Marrakesh', 'Marrakesh', 'Marrakesch', 'Marrakech'], ['Havana', 'Havana', 'Havanna', 'Havanna'], ['Mexico City', 'Mexico City', 'Mexiko-Stadt', 'Mexico City'], ['Toronto', 'Toronto', 'Toronto', 'Toronto'],
  ['Vancouver', 'Vancouver', 'Vancouver', 'Vancouver'], ['Buenos Aires', 'Buenos Aires', 'Buenos Aires', 'Buenos Aires'], ['Dubrovnik', 'Dubrovnik', 'Dubrovnik', 'Dubrovnik'], ['Edinburgh', 'Edinburgh', 'Edinburgh', 'Edinburgh'], ['Zürich', 'Zurich', 'Zürich', 'Zürich'],
  ['Brussels', 'Brussels', 'Brüssel', 'Bryssel'], ['Munich', 'Munich', 'München', 'München'], ['Hamburg', 'Hamburg', 'Hamburg', 'Hamburg'], ['Palm Jumeirah', 'Palm Jumeirah', 'Palm Jumeirah', 'Palm Jumeirah'], ['Doha', 'Doha', 'Doha', 'Doha'],
  ['Kuala Lumpur', 'Kuala Lumpur', 'Kuala Lumpur', 'Kuala Lumpur'], ['Shenzhen', 'Shenzhen', 'Shenzhen', 'Shenzhen'], ['Auckland', 'Auckland', 'Auckland', 'Auckland'], ['Reykjavík', 'Reykjavik', 'Reykjavík', 'Reykjavik']
];
const CATEGORIES = { places: { label: 'Cities and places from above (zoom out)', list: PLACES }, landmarks: { label: 'Famous landmarks', list: LANDMARKS }, animals: { label: 'Animals', list: ANIMALS }, things: { label: 'Houses, vehicles & things', list: THINGS } };
const UA = 'GameNightPlatform/0.9 (private game night with friends; Wikipedia article lead photos)';
const API = 'https://en.wikipedia.org/w/api.php';

// Resolve article -> lead photo (JPEG only: logos, maps and drawings are skipped).
async function lookup(titles, fetchImpl) {
  const found = new Map();
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40), u = new URL(API);
    for (const [k, v] of Object.entries({ action: 'query', format: 'json', redirects: '1', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '1000', titles: batch.join('|') })) u.searchParams.set(k, v);
    const r = await fetchImpl(u, { headers: { 'user-agent': UA } }); if (!r.ok) throw new Error('Wikipedia answered ' + r.status);
    const q = (await r.json()).query || {}, map = {}; for (const x of [...(q.normalized || []), ...(q.redirects || [])]) map[x.from] = x.to;
    const byTitle = {}; for (const p of Object.values(q.pages || {})) byTitle[p.title] = p;
    for (const t of batch) { let to = t, n = 0; while (map[to] && n++ < 4) to = map[to]; const p = byTitle[to]; if (p?.thumbnail?.source && /\.jpe?g$/i.test(p.pageimage || '') && p.thumbnail.width >= 500) found.set(t, { url: p.thumbnail.source, article: p.title, w: p.thumbnail.width, h: p.thumbnail.height }); }
  }
  return found;
}
async function download(url, fetchImpl) {
  const r = await fetchImpl(url, { headers: { 'user-agent': UA } }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length < 15000 || buf.length > 4e6) throw new Error('odd size'); return buf;
}
// -> { rows: [{category, article, names:{en,de,sv}, buf, source}], skipped: [article titles] }
async function fetchPictures(categories, fetchImpl = fetch) {
  const picked = categories.filter(c => CATEGORIES[c]); const entries = picked.flatMap(c => CATEGORIES[c].list.map(e => ({ category: c, e })));
  const found = await lookup(entries.map(x => x.e[0]), fetchImpl), rows = [], skipped = []; let idx = 0;
  const work = async () => { for (;;) { const x = entries[idx++]; if (!x) return; const f = found.get(x.e[0]); if (!f) { skipped.push(x.e[0]); continue; } try { rows.push({ category: x.category, article: f.article, names: { en: x.e[1], de: x.e[2], sv: x.e[3] }, buf: await download(f.url, fetchImpl), source: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(f.article.replace(/ /g, '_')) }); } catch { skipped.push(x.e[0]); } } };
  await Promise.all([work(), work(), work(), work()]);
  return { rows, skipped };
}
module.exports = { CATEGORIES, fetchPictures, lookup };
