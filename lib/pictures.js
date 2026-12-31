// Pictures for the "Picture reveal" game, downloaded on demand from Wikipedia / Wikimedia Commons (free licences, credit: the article).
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
  ['Kinkaku-ji', 'Golden Pavilion (Kyoto)', 'Goldener Pavillon (Kyoto)', 'Guldpaviljongen i Kyoto'], ['Louvre', 'Louvre', 'Louvre', 'Louvren'],
  ["Milan Cathedral", "Milan Cathedral", "Mailänder Dom", "Milanos katedral"], ["St. Peter's Basilica", "St. Peter's Basilica", "Petersdom", "Peterskyrkan"], ["Trevi Fountain", "Trevi Fountain", "Trevi-Brunnen", "Fontana di Trevi"], ["Edinburgh Castle", "Edinburgh Castle", "Edinburgh Castle", "Edinburgh Castle"],
  ["Palace of Versailles", "Palace of Versailles", "Schloss Versailles", "Slottet i Versailles"], ["Potala Palace", "Potala Palace", "Potala-Palast", "Potalapalatset"], ["Lotus Temple", "Lotus Temple", "Lotustempel", "Lotustemplet"], ["Marina Bay Sands", "Marina Bay Sands", "Marina Bay Sands", "Marina Bay Sands"],
  ["Tokyo Tower", "Tokyo Tower", "Tokyo Tower", "Tokyo Tower"], ["Oriental Pearl Tower", "Oriental Pearl Tower", "Oriental Pearl Tower", "Oriental Pearl Tower"], ["Monument Valley", "Monument Valley", "Monument Valley", "Monument Valley"], ["Flatiron Building", "Flatiron Building", "Flatiron Building", "Flatiron Building"],
  ["Chrysler Building", "Chrysler Building", "Chrysler Building", "Chrysler Building"], ["Brooklyn Bridge", "Brooklyn Bridge", "Brooklyn Bridge", "Brooklyn Bridge"], ["White House", "White House", "Weißes Haus", "Vita huset"], ["Hollywood Sign", "Hollywood Sign", "Hollywood-Schriftzug", "Hollywoodskylten"],
  ["Gateway Arch", "Gateway Arch", "Gateway Arch", "Gateway Arch"], ["Rialto Bridge", "Rialto Bridge (Venice)", "Rialtobrücke (Venedig)", "Rialtobron i Venedig"], ["Turning Torso", "Turning Torso", "Turning Torso", "Turning Torso"], ["Øresund Bridge", "Öresund Bridge", "Öresundbrücke", "Öresundsbron"],
  ["Globen", "Globe Arena (Stockholm)", "Globen (Stockholm)", "Globen"], ["Tower of London", "Tower of London", "Tower of London", "Towern i London"], ["Manneken Pis", "Manneken Pis", "Manneken Pis", "Manneken Pis"], ["London Eye", "London Eye", "London Eye", "London Eye"],
  ["The Shard", "The Shard", "The Shard", "The Shard"], ["Giant's Causeway", "Giant's Causeway", "Giant’s Causeway", "Giant's Causeway"], ["Preikestolen", "Preikestolen (Norway)", "Preikestolen (Norwegen)", "Preikestolen"], ["Mount Everest", "Mount Everest", "Mount Everest", "Mount Everest"],
  ["Mount Kilimanjaro", "Kilimanjaro", "Kilimandscharo", "Kilimanjaro"], ["Mount Vesuvius", "Mount Vesuvius", "Vesuv", "Vesuvius"], ["Old Faithful", "Old Faithful geyser", "Geysir Old Faithful", "Gejsern Old Faithful"], ["Horseshoe Bend (Arizona)", "Horseshoe Bend", "Horseshoe Bend", "Horseshoe Bend"],
  ["Pamukkale", "Pamukkale", "Pamukkale", "Pamukkale"], ["Table Mountain", "Table Mountain", "Tafelberg", "Taffelberget"], ["Sugarloaf Mountain", "Sugarloaf Mountain (Rio)", "Zuckerhut (Rio)", "Sockertoppen (Rio)"], ["Bran Castle", "Bran Castle (Dracula)", "Schloss Bran (Dracula)", "Slottet Bran (Dracula)"],
  ["Hohenzollern Castle", "Hohenzollern Castle", "Burg Hohenzollern", "Borgen Hohenzollern"], ["Reichstag building", "Reichstag", "Reichstagsgebäude", "Riksdagshuset i Berlin"], ["Elbphilharmonie", "Elbphilharmonie", "Elbphilharmonie", "Elbphilharmonie"], ["Allianz Arena", "Allianz Arena", "Allianz Arena", "Allianz Arena"]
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
  ['Platypus', 'Platypus', 'Schnabeltier', 'Näbbdjur'], ['Ostrich', 'Ostrich', 'Strauß', 'Struts'], ['Pelican', 'Pelican', 'Pelikan', 'Pelikan'], ['Seahorse', 'Seahorse', 'Seepferdchen', 'Sjöhäst'], ['Hummingbird', 'Hummingbird', 'Kolibri', 'Kolibri'],
  ["Lynx", "Lynx", "Luchs", "Lodjur"], ["Brown bear", "Brown bear", "Braunbär", "Brunbjörn"], ["Raccoon", "Raccoon", "Waschbär", "Tvättbjörn"], ["Skunk", "Skunk", "Stinktier", "Skunk"],
  ["European badger", "Badger", "Dachs", "Grävling"], ["Wild boar", "Wild boar", "Wildschwein", "Vildsvin"], ["Alpaca", "Alpaca", "Alpaka", "Alpacka"], ["Donkey", "Donkey", "Esel", "Åsna"],
  ["Highland cattle", "Highland cattle", "Hochlandrind", "Höglandsboskap"], ["Komodo dragon", "Komodo dragon", "Komodowaran", "Komodovaran"], ["Green iguana", "Iguana", "Leguan", "Leguan"], ["Axolotl", "Axolotl", "Axolotl", "Axolotl"],
  ["Emperor scorpion", "Scorpion", "Skorpion", "Skorpion"], ["Tarantula", "Tarantula", "Vogelspinne", "Fågelspindel"], ["Coccinellidae", "Ladybird", "Marienkäfer", "Nyckelpiga"], ["Western honey bee", "Bee", "Biene", "Bi"],
  ["Dragonfly", "Dragonfly", "Libelle", "Trollslända"], ["Mantis", "Praying mantis", "Gottesanbeterin", "Bönsyrsa"], ["Great white shark", "Great white shark", "Weißer Hai", "Vithaj"], ["Hammerhead shark", "Hammerhead shark", "Hammerhai", "Hammarhaj"],
  ["Manta ray", "Manta ray", "Mantarochen", "Manta"], ["Ocellaris clownfish", "Clownfish", "Clownfisch", "Clownfisk"], ["Pterois", "Lionfish", "Rotfeuerfisch", "Drakfisk"], ["Lobster", "Lobster", "Hummer", "Hummer"],
  ["Starfish", "Starfish", "Seestern", "Sjöstjärna"], ["Sea otter", "Sea otter", "Seeotter", "Havsutter"], ["Harbor seal", "Seal", "Seehund", "Knubbsäl"], ["Orca", "Orca", "Orca", "Späckhuggare"],
  ["Narwhal", "Narwhal", "Narwal", "Narval"], ["Ring-tailed lemur", "Ring-tailed lemur", "Katta", "Kattlemur"], ["Mandrill", "Mandrill", "Mandrill", "Mandrill"], ["Phacochoerus", "Warthog", "Warzenschwein", "Vårtsvin"],
  ["Giant anteater", "Anteater", "Ameisenbär", "Myrslok"], ["Armadillo", "Armadillo", "Gürteltier", "Bälta"], ["Pangolin", "Pangolin", "Schuppentier", "Myrkott"], ["Tasmanian devil", "Tasmanian devil", "Tasmanischer Teufel", "Tasmansk djävul"],
  ["Porcupine", "Porcupine", "Stachelschwein", "Piggsvin"], ["Capybara", "Capybara", "Capybara", "Kapybara"], ["Guinea pig", "Guinea pig", "Meerschweinchen", "Marsvin"], ["Mute swan", "Swan", "Schwan", "Svan"],
  ["White stork", "Stork", "Storch", "Stork"], ["Atlantic puffin", "Puffin", "Papageientaucher", "Lunnefågel"], ["Vulture", "Vulture", "Geier", "Gam"], ["Turkey (bird)", "Turkey", "Truthahn", "Kalkon"],
  ["Dachshund", "Dachshund", "Dackel", "Tax"], ["Dalmatian dog", "Dalmatian", "Dalmatiner", "Dalmatiner"], ["Sphynx cat", "Sphynx cat", "Sphynx-Katze", "Sfinxkatt"]
];
const THINGS = [
  ['Aerial tramway', 'Cable car', 'Seilbahn', 'Linbana'], ['Funicular', 'Funicular', 'Standseilbahn', 'Bergbana'], ['Windmill', 'Windmill', 'Windmühle', 'Väderkvarn'], ['Lighthouse', 'Lighthouse', 'Leuchtturm', 'Fyr'],
  ['Igloo', 'Igloo', 'Iglu', 'Igloo'], ['Skyscraper', 'Skyscraper', 'Wolkenkratzer', 'Skyskrapa'], ['Tree house', 'Tree house', 'Baumhaus', 'Trädkoja'], ['Houseboat', 'Houseboat', 'Hausboot', 'Husbåt'],
  ['Log cabin', 'Log cabin', 'Blockhütte', 'Timmerstuga'], ['Pagoda', 'Pagoda', 'Pagode', 'Pagod'], ['Tipi', 'Tipi', 'Tipi', 'Tipi'], ['Yurt', 'Yurt', 'Jurte', 'Yurta'], ['Gondola', 'Gondola', 'Gondel', 'Gondol'],
  ['Hot-air balloon', 'Hot-air balloon', 'Heißluftballon', 'Luftballong'], ['Ferris wheel', 'Ferris wheel', 'Riesenrad', 'Pariserhjul'], ['Roller coaster', 'Roller coaster', 'Achterbahn', 'Berg-och-dalbana'],
  ['Double-decker bus', 'Double-decker bus', 'Doppeldeckerbus', 'Dubbeldäckare'], ['Auto rickshaw', 'Tuk-tuk', 'Tuk-Tuk', 'Tuk-tuk'], ['Steam locomotive', 'Steam locomotive', 'Dampflok', 'Ånglok'], ['Submarine', 'Submarine', 'U-Boot', 'Ubåt'],
  ['Helicopter', 'Helicopter', 'Hubschrauber', 'Helikopter'], ['Carousel', 'Carousel', 'Karussell', 'Karusell'], ['Greenhouse', 'Greenhouse', 'Gewächshaus', 'Växthus'], ['Barn', 'Barn', 'Scheune', 'Lada'],
  ['Suspension bridge', 'Suspension bridge', 'Hängebrücke', 'Hängbro'], ['Chalet', 'Chalet', 'Chalet', 'Chalet'], ['Stilt house', 'Stilt house', 'Pfahlbau', 'Pålhus'], ['Water tower', 'Water tower', 'Wasserturm', 'Vattentorn'],
  ['Drawbridge', 'Drawbridge', 'Zugbrücke', 'Vindbrygga'], ['Snowmobile', 'Snowmobile', 'Schneemobil', 'Snöskoter'], ['Tram', 'Tram', 'Straßenbahn', 'Spårvagn'], ['Castle', 'Castle', 'Burg', 'Borg'],
  ["Accordion", "Accordion", "Akkordeon", "Dragspel"], ["Bagpipes", "Bagpipes", "Dudelsack", "Säckpipa"], ["Harp", "Harp", "Harfe", "Harpa"], ["Tuba", "Tuba", "Tuba", "Tuba"],
  ["Grand piano", "Piano", "Klavier", "Piano"], ["Violin", "Violin", "Geige", "Fiol"], ["Typewriter", "Typewriter", "Schreibmaschine", "Skrivmaskin"], ["Sewing machine", "Sewing machine", "Nähmaschine", "Symaskin"],
  ["Chainsaw", "Chainsaw", "Kettensäge", "Motorsåg"], ["Wheelbarrow", "Wheelbarrow", "Schubkarre", "Skottkärra"], ["Lawn mower", "Lawn mower", "Rasenmäher", "Gräsklippare"], ["Excavator", "Excavator", "Bagger", "Grävmaskin"],
  ["Forklift", "Forklift", "Gabelstapler", "Gaffeltruck"], ["Tractor", "Tractor", "Traktor", "Traktor"], ["Combine harvester", "Combine harvester", "Mähdrescher", "Skördetröska"], ["Tower crane", "Crane", "Kran", "Lyftkran"],
  ["Container ship", "Container ship", "Containerschiff", "Containerfartyg"], ["Cruise ship", "Cruise ship", "Kreuzfahrtschiff", "Kryssningsfartyg"], ["Oil platform", "Oil platform", "Bohrinsel", "Oljeplattform"], ["Wind turbine", "Wind turbine", "Windrad", "Vindkraftverk"],
  ["Lunar Roving Vehicle", "Moon rover", "Mondauto", "Månbil"], ["Space Shuttle", "Space Shuttle", "Space Shuttle", "Rymdfärja"], ["Bobsleigh", "Bobsleigh", "Bob", "Bob"], ["Ice resurfacer", "Ice resurfacer", "Eismaschine (Eishalle)", "Ismaskin"],
  ["Segway", "Segway", "Segway", "Segway"], ["Tandem bicycle", "Tandem", "Tandem", "Tandemcykel"], ["Penny-farthing", "Penny-farthing", "Hochrad", "Höghjuling"], ["Hourglass", "Hourglass", "Sanduhr", "Timglas"],
  ["Chandelier", "Chandelier", "Kronleuchter", "Ljuskrona"], ["Rocking chair", "Rocking chair", "Schaukelstuhl", "Gungstol"], ["Hammock", "Hammock", "Hängematte", "Hängmatta"], ["Scarecrow", "Scarecrow", "Vogelscheuche", "Fågelskrämma"],
  ["Snowman", "Snowman", "Schneemann", "Snögubbe"], ["Phonograph", "Gramophone", "Grammofon", "Grammofon"], ["Slot machine", "Slot machine", "Spielautomat", "Spelautomat"], ["Fire hydrant", "Fire hydrant", "Hydrant", "Brandpost"],
  ["Nutcracker", "Nutcracker", "Nussknacker", "Nötknäckare"], ["Swiss Army knife", "Swiss Army knife", "Schweizer Taschenmesser", "Schweizisk armékniv"], ["Totem pole", "Totem pole", "Totempfahl", "Totempåle"], ["Sauna", "Sauna", "Sauna", "Bastu"]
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
const FOOD = [
  ["Pizza", "Pizza", "Pizza", "Pizza"], ["Hamburger", "Hamburger", "Hamburger", "Hamburgare"], ["Sushi", "Sushi", "Sushi", "Sushi"], ["Taco", "Taco", "Taco", "Taco"],
  ["Croissant", "Croissant", "Croissant", "Croissant"], ["Pretzel", "Pretzel", "Brezel", "Kringla (Brezel)"], ["Waffle", "Waffle", "Waffel", "Våffla"], ["Pancake", "Pancakes", "Pfannkuchen", "Pannkakor"],
  ["Paella", "Paella", "Paella", "Paella"], ["Lasagna", "Lasagne", "Lasagne", "Lasagne"], ["Ramen", "Ramen", "Ramen", "Ramen"], ["Fried chicken", "Fried chicken", "Brathähnchen (frittiert)", "Friterad kyckling"],
  ["Hot dog", "Hot dog", "Hotdog", "Varmkorv med bröd"], ["Doner kebab", "Kebab", "Döner", "Kebab"], ["Falafel", "Falafel", "Falafel", "Falafel"], ["Cheesecake", "Cheesecake", "Käsekuchen", "Cheesecake"],
  ["Tiramisu", "Tiramisu", "Tiramisu", "Tiramisu"], ["Doughnut", "Doughnut", "Donut", "Munk"], ["Macaron", "Macarons", "Macarons", "Macarons"], ["Popcorn", "Popcorn", "Popcorn", "Popcorn"],
  ["Cotton candy", "Candy floss", "Zuckerwatte", "Sockervadd"], ["Gummy bear", "Gummy bears", "Gummibärchen", "Gummibjörnar"], ["Cinnamon roll", "Cinnamon bun", "Zimtschnecke", "Kanelbulle"], ["Meatball", "Meatballs", "Fleischbällchen", "Köttbullar"],
  ["Currywurst", "Currywurst", "Currywurst", "Currywurst"], ["Sauerkraut", "Sauerkraut", "Sauerkraut", "Surkål"], ["Surströmming", "Surströmming", "Surströmming", "Surströmming"], ["Caviar", "Caviar", "Kaviar", "Kaviar"],
  ["Oyster", "Oyster", "Auster", "Ostron"], ["Pineapple", "Pineapple", "Ananas", "Ananas"], ["Pomegranate", "Pomegranate", "Granatapfel", "Granatäpple"], ["Pitaya", "Dragon fruit", "Drachenfrucht", "Drakfrukt"],
  ["Kiwifruit", "Kiwi", "Kiwi", "Kiwi"], ["Durian", "Durian", "Durian", "Durian"], ["Artichoke", "Artichoke", "Artischocke", "Kronärtskocka"], ["Broccoli", "Broccoli", "Brokkoli", "Broccoli"],
  ["Asparagus", "Asparagus", "Spargel", "Sparris"], ["Beetroot", "Beetroot", "Rote Bete", "Rödbeta"], ["Pumpkin", "Pumpkin", "Kürbis", "Pumpa"], ["Chili pepper", "Chili pepper", "Chili", "Chili"]
];
const CATEGORIES = { places: { label: 'Cities and places from above (zoom out)', list: PLACES }, landmarks: { label: 'Famous landmarks', list: LANDMARKS }, animals: { label: 'Animals', list: ANIMALS }, things: { label: 'Houses, vehicles & things', list: THINGS }, food: { label: 'Food', list: FOOD } };
const idOf = article => 'pic-' + article.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// The photos are part of the game (public/photos). Who took them, the licence and the page they come from: photos.json. A few names have no photo, they are only wrong answers.
const PHOTOS = require('./photos.json'), creditOf = p => `📷 ${p.by} · ${p.lic}`;
const namesIn = category => (CATEGORIES[category]?.list || []).map(e => ({ en: e[1], de: e[2], sv: e[3] }));
// What can be mixed up: the wrong answers come from the same group.
const GROUPS = `Eiffel Tower, Burj Khalifa, Empire State Building, Space Needle, CN Tower, Petronas Towers, Tokyo Tower, Oriental Pearl Tower, Flatiron Building, Chrysler Building, Turning Torso, The Shard, Marina Bay Sands
Tower Bridge, Golden Gate Bridge, Brooklyn Bridge, Rialto Bridge (Venice), Öresund Bridge
Sagrada Família, Notre-Dame, Hagia Sophia, Saint Basil's Cathedral, Cologne Cathedral, Milan Cathedral, St. Peter's Basilica
Taj Mahal, Angkor Wat, Petra, Golden Pavilion (Kyoto), Potala Palace, Lotus Temple, Forbidden City, Chichén Itzá, Machu Picchu, Pyramids of Giza, Parthenon, Colosseum, Stonehenge, Moai statues
Neuschwanstein Castle, Edinburgh Castle, Bran Castle (Dracula), Hohenzollern Castle, Mont-Saint-Michel, Tower of London, Alhambra, Palace of Versailles, Buckingham Palace, Louvre, White House, Reichstag
Mount Fuji, Matterhorn, Mount Everest, Kilimanjaro, Mount Vesuvius, Table Mountain, Sugarloaf Mountain (Rio), Uluru, Preikestolen (Norway)
Niagara Falls, Victoria Falls, Grand Canyon, Monument Valley, Giant's Causeway, Old Faithful geyser, Horseshoe Bend, Pamukkale
Sydney Opera House, Elbphilharmonie, Allianz Arena, Globe Arena (Stockholm), Atomium, London Eye, Gateway Arch
Statue of Liberty, Christ the Redeemer, Manneken Pis, Mount Rushmore, Brandenburg Gate, Arc de Triomphe, Trevi Fountain, Big Ben, Leaning Tower of Pisa
Lion, Tiger, Cheetah, Leopard, Lynx
Elephant, Hippo, Rhinoceros, Bison, Walrus, Highland cattle, Warthog, Wild boar
Giraffe, Zebra, Camel, Llama, Alpaca, Donkey, Moose, Reindeer, Ostrich
Polar bear, Panda, Koala, Brown bear, Red panda, Raccoon, Tasmanian devil
Gorilla, Chimpanzee, Orangutan, Mandrill, Ring-tailed lemur, Sloth
Wolf, Fox, Badger, Skunk, Beaver, Dachshund, Dalmatian, Sphynx cat
Meerkat, Squirrel, Hedgehog, Porcupine, Guinea pig, Capybara, Platypus, Armadillo, Pangolin, Anteater, Sea otter
Owl, Bald eagle, Vulture, Turkey, Puffin, Penguin, Hummingbird
Flamingo, Pelican, Swan, Stork, Peacock, Parrot, Toucan
Crocodile, Komodo dragon, Iguana, Chameleon, Axolotl, Sea turtle
Dolphin, Humpback whale, Orca, Narwhal, Seal, Great white shark, Hammerhead shark, Manta ray
Octopus, Jellyfish, Seahorse, Clownfish, Lionfish, Lobster, Starfish
Scorpion, Tarantula, Ladybird, Bee, Dragonfly, Praying mantis
Windmill, Lighthouse, Water tower, Wind turbine, Oil platform, Crane, Skyscraper
Igloo, Tree house, Houseboat, Log cabin, Tipi, Yurt, Greenhouse, Barn, Chalet, Stilt house, Sauna, Pagoda, Castle
Cable car, Funicular, Gondola, Hot-air balloon, Ferris wheel, Roller coaster, Carousel, Suspension bridge, Drawbridge
Double-decker bus, Tuk-tuk, Steam locomotive, Tram, Snowmobile, Segway, Tandem, Penny-farthing, Bobsleigh, Ice resurfacer
Submarine, Helicopter, Container ship, Cruise ship, Moon rover, Space Shuttle
Accordion, Bagpipes, Harp, Tuba, Piano, Violin, Gramophone
Chainsaw, Wheelbarrow, Lawn mower, Excavator, Forklift, Tractor, Combine harvester
Typewriter, Sewing machine, Hourglass, Chandelier, Rocking chair, Hammock, Slot machine, Fire hydrant, Swiss Army knife
Scarecrow, Snowman, Nutcracker, Totem pole
Pizza, Hamburger, Taco, Lasagne, Paella, Hot dog, Kebab, Fried chicken, Falafel, Ramen, Sushi, Currywurst, Meatballs, Sauerkraut
Croissant, Pretzel, Waffle, Pancakes, Cheesecake, Tiramisu, Doughnut, Macarons, Cinnamon bun, Popcorn, Candy floss, Gummy bears
Surströmming, Caviar, Oyster
Pineapple, Pomegranate, Dragon fruit, Kiwi, Durian, Artichoke, Broccoli, Asparagus, Beetroot, Pumpkin, Chili pepper`.split('\n').map(l => l.split(', '));
const alike = en => GROUPS.find(g => g.includes(en)) || [];
module.exports = { alike, CATEGORIES, PHOTOS, creditOf, idOf, namesIn };
