// Swedish content, part C: emoji, funniest-answer prompts, lists, own anagram + misheard sets, game texts, seed text templates.
const EMOJI = [
  ['Lejonkungen', 'Lion King, Der König der Löwen'], ['Frost', 'Frozen'], ['Titanic', ''], ['Hajen', 'Jaws'], ['Spider-Man', 'Spiderman'], ['Råttatouille', 'Ratatouille'], ['Hitta Nemo', 'Finding Nemo'], ['Sagan om ringen', 'Härskarringen, Sagan om Ringen'],
  ['E.T.', 'ET'], ['Jurassic Park', ''], ['Toy Story', ''], ['Interstellar', ''], ['Matrix', 'The Matrix'], ['Harry Potter', ''], ['Dumbo', ''], ['Aladdin', ''], ['Ghostbusters', 'Spökjägarna'],
  ['The Dark Knight', 'Batman, Mörkrets riddare'], ['Apollo 13', ''], ['Thor', ''], ['Kalle och chokladfabriken', 'Willy Wonka'], ['King Kong', ''], ['Prinsessan och grodan', ''], ['Skönheten och odjuret', ''], ['Kung Fu Panda', ''], ['Bilar', 'Cars'],
  ['WALL-E', 'Wall E'], ['Zombieland', ''], ['Star Wars', 'Stjärnornas krig'], ['Star Trek', ''], ['Ensam hemma', 'Home Alone'], ['Bohemian Rhapsody', ''], ['Happy Feet', ''], ['Pirates of the Caribbean', 'Pirates, Pirates of the Caribbean: Svarta Pärlans förbannelse'],
  ['Vaiana', 'Moana'], ['Sherlock Holmes', 'Sherlock'], ['La La Land', ''], ['Black Swan', 'Svart svan'], ['Dracula', ''], ['Tillbaka till framtiden', ''], ['Bee Movie', ''], ['Upp', 'Up'], ['Rocky', ''], ['Inception', ''],
  ['Joker', ''], ['The Wolf of Wall Street', 'Wolf of Wall Street'], ['Babe', 'Babe - den modiga lilla grisen'], ['Trollkarlen från Oz', ''], ['Mardrömmen före jul', 'The Nightmare Before Christmas'], ['Berättelsen om Narnia', 'Narnia'], ['Paddington', ''], ['Zootropolis', 'Zootopia'],
  ['Ice Age', 'Istid'], ['Hur man tränar sin drake', ''], ['Guardians of the Galaxy', 'Galaxens väktare'], ['Fast & Furious', 'The Fast and the Furious']
];
const QUIPS = [
  'Den sämsta platsen för en första dejt…', 'Det konstigaste att viska i mormors öra…', 'Ett hemskt namn på en guldfisk…', 'Det värsta man kan säga när man träffar sin partners föräldrar…',
  'En refuserad glassmak…', 'Det sista man vill höra från sin pilot…', 'Något ovanligt man hittar i sin macka…', 'Den sämsta superkraften…', 'En dålig slogan för en begravningsbyrå…',
  'Vad hunden egentligen tänker…', 'Det värsta man kan ropa på ett tyst bibliotek…', 'Ett fruktansvärt bandnamn…', 'Något man aldrig ska ta med på en anställningsintervju…', 'Den sämsta presenten till ettårsdagen…',
  'Något pinsamt att säga till chefen vid pissoaren…', 'Ett namn på ett mycket olyckligt spöke…', 'Det sämsta sättet att väcka någon…', 'Vad din katt gör när du inte är hemma…', 'En dålig titel på en barnbok…',
  'Det värsta man kan höra från en kirurg mitt under operationen…', 'En refuserad olympisk gren…', 'Vad månen i hemlighet tänker…', 'Något oönskat man hittar i sin hotellsäng…', 'Den sämsta ursäkten för att komma för sent till jobbet…',
  'Ett hemskt pizzatillbehör…', 'Vad man aldrig ska säga i flygplatssäkerheten…', 'Något konstigt att samla på…', 'Den sämsta öppningsraden till ett bröllopstal…', 'Ett dåligt namn på en restaurang…',
  'Vad din morfar skulle säga efter tre öl…', 'Det sämsta man kan ta med till ett knytkalas…', 'Ett överraskande användningsområde för en banan…', 'Vad meteorologen egentligen menade…', 'Ett dåligt namn på en bebis…',
  'Det värsta man kan hitta i sin soppa…', 'En pinsam ringsignal…', 'En refuserad Disneyfilm…', 'Vad duvan sa till turisten…', 'Det sämsta rådet till en fallskärmshoppare på sitt första hopp…',
  'En hemsk tatuering i pannan…', 'Något man aldrig ska googla på jobbet…', 'Det värsta man kan säga under en tyst minut…', 'Ett refuserat namn på en parfym…', 'Vad en fiskmås skulle skriva i sin dejtingprofil…',
  'Det värsta man kan höra när man öppnar kylskåpet mitt i natten…', 'En konstig regel på en väldigt dålig internatskola…', 'En föga övertygande orsak att sjukanmäla sig…', 'Det värsta man kan säga när planet har landat…', 'Ett dåligt motto för en tandläkare…',
  'Något som låter oanständigt men är helt oskyldigt…', 'Den värsta personen att sitta fast i en hiss med…', 'En meningslös app som ingen bett om…', 'Det värsta man kan göra på en främlings bröllop…', 'Vad sfinxen skulle fråga om den bara hade några minuter…',
  'Ett hemskt tema för ett barnkalas…', 'Det mest värdelösa man kan packa med till en öde ö…', 'Vad GPS:en egentligen vill säga…', 'Något dåligt att skrika i berg-och-dalbanan…', 'Något man skulle ångra att man frågade spåkvinnan…',
  'Det värsta man kan säga till bartendern…', 'Ett hemskt namn på ett sportlag…', 'Vad Mona Lisa ler åt…', 'Något man aldrig ska slicka på…'
];
const LISTS = [
  ['Länder i Sydamerika', 'Skriv ner alla länder i Sydamerika!', '12 länder (Franska Guyana är inte ett land).'], ['Länder i Centralamerika', 'Skriv ner länderna i Centralamerika!', '7 länder.'],
  ['Länder som gränsar till Tyskland', 'Skriv ner alla länder som har gräns mot Tyskland!', '9 grannländer.'], ['Länder som gränsar till Frankrike (fastlandet)', 'Skriv ner länderna som gränsar till franska fastlandet!', '8 länder på fastlandet.'],
  ['Länder i Europa utan kust', 'Skriv ner europeiska länder som saknar kust!', 'Kosovo är en bedömningsfråga – godkänn det eller inte.'], ['Permanenta medlemmar i FN:s säkerhetsråd', 'Nämn de fem permanenta medlemmarna i FN:s säkerhetsråd!', 'USA, Ryssland, Kina, Frankrike, Storbritannien.'],
  ['G7-länderna', 'Skriv ner G7-länderna!', '7 länder.'], ['Solsystemets planeter', 'Skriv ner alla åtta planeter!', '8 planeter (Pluto är en dvärgplanet).', 'Merkurius, Venus, Jorden/Tellus, Mars, Jupiter, Saturnus, Uranus, Neptunus'],
  ['Kontinenterna', 'Skriv ner alla sju kontinenter!', 'Australien eller Oceanien räknas båda.', 'Afrika, Antarktis, Asien, Australien/Oceanien, Europa, Nordamerika, Sydamerika'],
  ['Oceanerna', 'Skriv ner de fem oceanerna!', '5 oceaner.', 'Stilla havet/Stilla oceanen/Pacifiska oceanen, Atlanten/Atlantiska oceanen, Indiska oceanen, Norra ishavet/Arktiska oceanen, Södra ishavet/Antarktiska oceanen'],
  ['Regnbågens färger', 'Skriv ner regnbågens sju färger!', '7 färger.', 'Röd, Orange, Gul, Grön, Blå, Indigo, Violett/Lila'], ['Nordiska länder', 'Skriv ner de fem nordiska länderna!', '5 länder.'],
  ['Länder i Nordafrika', 'Skriv ner länder i Nordafrika!', 'Sudan och Mauretanien är gränsfall – du avgör.']
];
const ANAGRAMS = ['elefant', 'choklad', 'tangentbord', 'paraply', 'cykel', 'solros', 'pingvin', 'dinosaurie', 'kalender', 'pyramid', 'fyrtorn', 'expedition', 'sjukhus', 'fotboll', 'skattkista', 'bibliotek', 'kaffekopp', 'blixt', 'potatis', 'klippa',
  'brandbil', 'lokomotiv', 'tandborste', 'vattenfall', 'helikopter', 'gitarr', 'sovrum', 'strand', 'dator', 'kompis', 'hallon', 'segelfartyg', 'lykta', 'julgran', 'television', 'brasa', 'brevlada', 'orkester', 'garage', 'apelsin',
  'ficklampa', 'promenad', 'julafton', 'honungsbi', 'cirkus', 'planet', 'krokodil', 'kanin', 'jordgubbe', 'snickare', 'lastbil', 'trumpet'];
const MISHEARD = [
  ['Fyr Verkeri', 'Fyrverkeri'], ['Ap Elsin', 'Apelsin'], ['Tur Ister', 'Turister'], ['Ko Rv', 'Korv'], ['Fis Kar', 'Fiskar'], ['Mat Ta', 'Matta'], ['Hon Ung', 'Honung'], ['Par Aply', 'Paraply'], ['Sy Ster', 'Syster'], ['Hall On', 'Hallon'],
  ['Kall Songer', 'Kalsonger'], ['Tå Rta', 'Tårta'], ['Mor Ot', 'Morot'], ['Bro Der', 'Broder'], ['Pann Kaka', 'Pannkaka'], ['Fan Tastisk', 'Fantastisk'], ['Kan Ske', 'Kanske'], ['Kar Tong', 'Kartong'], ['Fika Rummet', 'Fikarummet'], ['Ål Dern', 'Åldern']
];
const TXT = {
  unscramble: 'Ordna bokstäverna: ', lie: t => `Vem ljuger? Ett av dessa påståenden om ${t} är en lögn.`, lieExpl: 'Lögnen: ', odd: 'Vilket ord hör inte hemma?', oddExpl: 'Det udda ordet: ', first: 'Vilket kom först?',
  majority: ' (Poäng bara om du är med i majoriteten!)', misheard: '📖 Läs noga – vad döljer sig egentligen bakom?', flyover: 'Vilket land flyger vi över?', flyoverUk: 'England – Storbritannien är också rätt',
  stop: t => `Stoppa klockan på exakt ${String(t).replace('.', ',')} sekunder!`, triangle: 'Tre muggar: två innehåller samma dryck, en en annan. Vilken mugg är den udda?', cup: 'Mugg',
  eu: 'Skriv ner så många EU-länder du kan!', euExpl: 'Det finns 27 medlemsstater.', roman: 'Skriv ner dagens länder som (delvis) var en del av Romarriket!', viking: 'Skriv ner dagens länder som vikingarna gjorde räder mot!',
  borderline: 'Gränsfall – bedöm oklara svar själv i värdgranskningen.',
  samples: { italy: 'Vilket land är det här?', planet: 'Vilken planet ligger närmast solen?', planetOpts: ['Venus', 'Merkurius', 'Mars', 'Jorden'], guess: 'Hur hög är Eiffeltornet i meter?', guessExpl: 'Inklusive antennen', reaction: 'Vänta på GO – tryck sedan så snabbt du kan!' },
  manual: {
    'm-darts': 'Darts med svaga handen – 6 kast, räkna ihop poängen!', 'm-relay': 'Spring fram och tillbaka, tre gånger i rad – en lagkamrat måste alltid springa baklänges!',
    'm-padel': 'Passa padelbollen fram och tillbaka, 5 m ifrån varandra, utan att den nuddar marken!', 'm-padelExpl': 'Skriv in varje lags tid i sekunder – längsta bollväxlingen vinner (avmarkera "lägre är bättre"). Om snabbaste tiden ska vinna kryssar du i det i frågeredigeraren.',
    'm-chop': 'Bär 10 jordnötter med ätpinnar från punkt A till punkt B. Tappar du en går du tillbaka och hämtar en ny jordnöt. Snabbast tid vinner!', 'm-cups': 'Bygg en mugg-pyramid – och riv den sedan. Snabbaste laget vinner!'
  }
};
const GAMES = {
  'game-spotify': ['Musikquiz (Spotify)', 'Gissa låten! Musiken kommer från Spotify och startar alltid på samma ställe.', 'Musikquiz, {rounds} låtar. Ni har 45 sekunder. Skriv låtens titel på din telefon. Snabbare ger mer poäng, och ett fel svar låser dig för den låten.'],
  'game-music': ['Musikquiz', 'Gissa låten! Varje klipp startar på ett nytt ställe.', 'Musikquiz, {rounds} låtar. Ni har 45 sekunder. Varje klipp startar på ett nytt ställe i låten. Skriv låtens titel på din telefon. Snabbare ger mer poäng, och ett fel svar låser dig för den låten.'],
  'game-flyover': ['Världsöverflygning', 'Titta på överflygningen och skriv landet – ju snabbare, desto mer poäng!', 'Världsöverflygning, {rounds} klipp. Ni flyger över ett land. Skriv landets namn så fort ni vet det. Poängen sjunker från 10 till 0 på 20 sekunder; ett fel svar låser er.'],
  'game-darts': ['Darts (svaga handen)', 'Kasta 6 pilar med din svaga hand – räkna ihop poängen.', 'Darts med svaga handen. Ta först reda på vilken hand som är svagast. Alla kastar sex pilar; vi räknar ihop poängen. I lag räknas lagets summa. Jag skriver in poängen.'],
  'game-countries': ['Skriv ner länder & listor', 'Skriv ner så många matchande svar du kan innan tiden är slut. En poäng per rätt svar.', 'Listor. Jag ger ett ämne och ni har 60 sekunder. Skriv ett svar per rad och skicka bara en gång. Varje rätt svar ger 1 poäng, dubbletter räknas en gång. Stavfel samt svenska, engelska eller tyska landsnamn går bra.'],
  'game-anagram': ['Bokstavssallad', 'Ordna bokstäverna och hitta det svenska ordet.', 'Bokstavssallad. Bokstäverna i ett svenskt ord är blandade. Ordna dem och skriv ordet. Snabbare ger mer poäng.'],
  'game-misheard': ['Felhörningar', 'Läs den roliga frasen – vad döljer sig bakom den?', 'Felhörningar. En rolig fras visas på tv:n och på er telefon. Läs den – som den låter döljer sig ett helt vanligt ord eller en vanlig fras. Skriv ner vad som egentligen menas. Ingen fusk från grannen!'],
  'game-relay': ['Stafett tre gånger i rad', 'Spring fram och tillbaka, tre gånger i rad. En lagkamrat måste alltid springa baklänges. Snabbaste laget vinner.', 'Stafett: tre gånger i rad. Lagen springer fram och tillbaka tre gånger. En lagkamrat måste alltid springa baklänges. Jag tar tid på varje lag; snabbast vinner. Jag skriver in tiderna i sekunder.'],
  'game-padel': ['Padelbollväxling', 'Passa padelbollen fram och tillbaka på 5 m avstånd utan att den nuddar marken. Lagets tid räknas.', 'Padelbollväxling. Två lagkamrater står 5 meter från varandra och passar bollen fram och tillbaka utan att den nuddar marken. Vi mäter tiden; längsta växlingen vinner. Jag skriver in sekunderna.'],
  'game-blur': ['Suddig bild', 'Bilden blir långsamt tydlig – välj rätt av 4 svar så tidigt du kan!', 'Suddig bild. En bild blir långsamt tydlig – ibland suddig, ibland pixlig, ibland ett mosaikmönster, ibland zoomas den ut. Ni har 10 sekunder och 4 svar på telefonen. Ju tidigare ni väljer rätt, desto mer poäng: 10 i början, 1 på slutet. Ett fel svar ger ingenting. Före varje bild är det en nedräkning på 3 sekunder.'],
  'game-reverse': ['Baklänges-musikquiz', 'Låten spelas baklänges – gissa vilken!', 'Baklänges-musikquiz. En känd refräng spelas baklänges på tv:n. Skriv låtens titel. Snabbare ger mer poäng.'],
  'game-emoji': ['Emoji-filmer', 'Vilken film gömmer sig bakom emojierna?', 'Emoji-filmer. Emojierna på tv:n döljer titeln på en film. Skriv filmens titel. Svenska, engelska och tyska titlar räknas.'],
  'game-stop': ['Stoppa klockan', 'Stoppa klockan så nära måltiden du kan. Klockan försvinner efter 3 sekunder!', 'Stoppa klockan. Måltiden visas, sedan startar klockan. Efter tre sekunder försvinner den. Tryck STOP när ni tror att måltiden är nådd. Närmast vinner.'],
  'game-lying': ['Vem ljuger?', 'Fyra påståenden – ett är en lögn. Hitta det!', 'Vem ljuger? Ni ser fyra påståenden om ett ämne. Tre stämmer och ett är en lögn. Välj lögnen.'],
  'game-cups': ['Mugg-pyramid', 'Bygg en mugg-pyramid – och riv den sedan. Snabbaste laget vinner.', 'Mugg-pyramid. Varje lag bygger en pyramid av muggar och river den sedan. Jag tar tid; snabbaste laget vinner. Jag skriver in tiderna i sekunder.'],
  'game-intruder': ['Udda ordet', 'Fem ord – ett hör inte hemma. Vilket?', 'Udda ordet. Fem ord, och ett av dem hör inte till gruppen. Välj det udda ordet.'],
  'game-first': ['Vilket kom först?', 'Två uppfinningar, händelser eller personer – vilken kom först?', 'Vilket kom först? Två uppfinningar, händelser eller personer. Välj det som hände tidigare.'],
  'game-flash': ['3-sekundersquiz', 'En bild visas i tre sekunder – sedan kommer en fråga om den.', '3-sekundersquiz. En bild visas i tre sekunder, sedan kommer frågan. Ni kan bara svara när bilden är borta.'],
  'game-majority': ['Hemlig majoritet', 'Välj ett svar – du får poäng bara om du är med i majoriteten!', 'Hemlig majoritet. Jag ställer en åsiktsfråga. Välj ett svar i hemlighet. Ni får bara poäng om ert svar är det som flest väljer.'],
  'game-triangle': ['Triangeltestet (Cola eller Pepsi)', 'Tre muggar, två är lika. Smaka och hitta den udda!', 'Triangeltestet. Tre muggar: två innehåller samma dryck, en en annan. Smaka och välj den udda muggen. Häll upp så att den udda muggen stämmer med frågans titel.'],
  'game-gk': ['Allmänbildning', 'Allmänbildning med flervalsfrågor. Snabbare rätta svar ger mer poäng.', 'Allmänbildning. Flervalsfrågor. Ett snabbare rätt svar ger mer poäng; ett fel svar låser er.'],
  'game-chop': ['Ätpinnelöpning', 'Bär 10 jordnötter med ätpinnar från A till B. Tappar du en går du tillbaka och hämtar en ny. Snabbast vinner!', 'Ätpinnelöpning. Bär tio jordnötter med ätpinnar från punkt A till punkt B. Tappar ni en går ni tillbaka och tar en ny. Jag tar tid; snabbaste laget vinner. Jag skriver in tiderna i sekunder.'],
  'game-draw': ['Rita det!', 'Rita motivet på 120 sekunder, sedan rankar alla sina 3 favoriter.', 'Rita det! Alla får samma motiv på telefonen och har 120 sekunder på sig att rita det med fingret. Vissa motiv har en regel, till exempel bara en färg eller bara en enda linje – det gör det rättvist för alla, så ingen gnäller. När tiden är slut visas teckningarna på tv:n en i taget, utan namn. Sedan rankar alla sina 3 favoriter på telefonen. Rösta på den bästa IDÉN och den roligaste bilden, inte bara den snyggaste. Du kan inte rösta på din egen teckning.'],
  'game-quip': ['Roligaste svaret', 'Skriv det roligaste svaret! Sedan läser vi upp alla och ni röstar på era tre favoriter.', 'Roligaste svaret. Jag visar en fråga som "den sämsta platsen för en första dejt". Alla skriver sitt roligaste svar på telefonen. Sedan dyker svaren upp på tv:n ett i taget, utan namn. När alla är visade röstar ni på telefonen på det roligaste, näst roligaste och tredje roligaste svaret. Man kan inte rösta på sitt eget. Roligare svar ger mer poäng.'],
};
module.exports = { EMOJI, QUIPS, LISTS, ANAGRAMS, MISHEARD, TXT, GAMES };
