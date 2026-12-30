# Where the sounds, pictures, maps and numbers come from

[← Back to the start page](../README.md)

## Drawings

**Guess the doodle** uses a selection from [The Quick, Draw! Dataset](https://github.com/googlecreativelab/quickdraw-dataset), made available by Google, Inc. under the [Creative Commons Attribution 4.0 International license](https://creativecommons.org/licenses/by/4.0/). Changes: drawings were selected, centred and get rounded lines.

## English questions

366 of the English general knowledge questions are based on the packs of [Quizify](https://github.com/mholzi/quizify) by Markus Holzhäuser ([MIT licence](licenses/quizify.txt)). Changes: picked by hand, some reworded, and each one got a fourth answer.

## Narrator

The rules are read by a computer voice, with the model files from [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). No real person's voice was copied by us.

- [Kokoro 82M](https://github.com/hexgrad/kokoro) (Apache 2.0), voice George

The texts are in [`tools/narration.js`](../tools/narration.js); `tools/make-voices.py` turns them into sound files.

## Paintings

**What is it called?** uses 303 public domain pictures from [The Metropolitan Museum of Art](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access) (Open Access, CC0). Changes: cut to size, printed titles removed, dark ones made brighter. A few long titles are shortened; the German and Swedish titles are our own translations. The full list with the museum's numbers: [`tools/data/paintings.txt`](../tools/data/paintings.txt).

## Maps, flags and numbers

- **Maps** (Pin it on the map, Guess the country): [Natural Earth](https://www.naturalearthdata.com), public domain, through [world-atlas](https://github.com/topojson/world-atlas). Which countries are neighbours: [mledoze/countries](https://github.com/mledoze/countries), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- **Country numbers** (Higher or lower): The World Bank, World Development Indicators, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: a selection of countries, latest year, rounded. The other numbers (animals, planets, buildings …) are rounded, commonly quoted values.
- **Flags:** [flag-icons](https://github.com/lipis/flag-icons) by Panayiotis Lipiridis, MIT licence.
- **Lists of countries** (Countries & lists): facts from [mledoze/countries](https://github.com/mledoze/countries), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- **Cards** (Fill in the blank): written for this game.
- **Emojis on Windows:** [Noto Color Emoji](https://github.com/googlefonts/noto-emoji) by Google, SIL Open Font License 1.1 ([text](../public/fonts/LICENSE.txt)).
- **Photos of Picture reveal:** 330 photos from Wikimedia Commons. Who took them and their licences: [PHOTO-CREDITS.md](PHOTO-CREDITS.md).

## Buzzers

All recordings are public domain (CC0), so no credit is needed. Thanks anyway! The sounds were cut, cleaned and made equally loud.

| Buzzer | Recording |
|---|---|
| 💨 Fart | 2022-09-28 Two Prayers to the Wind Goddess - More Fart.wav by Ben Burnes, via [CC0 Public Domain Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds) |
| 🍺 Burp | burp_02.ogg from "80 CC0 creature SFX", via [CC0 Public Domain Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds) |
| 🎢 Slide whistle | Fast Rise Fall 2.wav by Ben Burnes, via [CC0 Public Domain Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds) |
| 🌀 Wobbly whistle | Wobble Drop.wav by Ben Burnes, via [CC0 Public Domain Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds) |
| 🥳 Party horn | fail-party-horn-wah-wah.wav, [Soundza Soundkit](https://github.com/soundza/soundkit) |
| 🎺 Sad trombone | horn-fail-wah-wah-low.wav, [Soundza Soundkit](https://github.com/soundza/soundkit) |
| 🐶 Dog | [Dog Barks.wav](http://www.freesound.org/people/UnderlinedDesigns/sounds/191687/) by UnderlinedDesigns, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐱 Cat | [Cat meowing x5](http://www.freesound.org/people/peridactyloptrix/sounds/214759/) by peridactyloptrix, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐄 Cow | [Distressed Mother Cow and Calves.wav](http://www.freesound.org/people/lolamadeus/sounds/194899/) by lolamadeus, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐷 Screaming pig | [Pig - Scream 5 - 96kHz.wav](http://www.freesound.org/people/JarredGibb/sounds/233151/) by JarredGibb, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐑 Sheep | [A herd of sheep are bleating, some dogs are barking and the horses are neighing... in a field in patagonia (Tierra del Fuego, Argentina).](http://www.freesound.org/people/felix.blume/sounds/140199/) by felix.blume, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐓 Rooster | [Rooster - Crow 2 - 96kHz.wav](http://www.freesound.org/people/JarredGibb/sounds/233160/) by JarredGibb, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🐔 Chicken | [Chickens in the hen house, in a farm in the south of Patagonia](http://www.freesound.org/people/felix.blume/sounds/187549/) by felix.blume, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🤧 Sneeze | [Mark sneezing.wav](http://www.freesound.org/people/Electron%20John/sounds/82538/) by Electron John, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 😂 Crazy laugh | [laugh5_woman.wav](http://www.freesound.org/people/sagetyrtle/sounds/72695/) by sagetyrtle, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 😴 Snore | [Snoring](http://www.freesound.org/people/Erik%20Pritzens/sounds/151557/) by Erik Pritzens, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🚗 Car horn | [honk2.mp3](http://www.freesound.org/people/genel/sounds/178402/) by genel, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 👶 Crying baby | [More baby noises...](http://www.freesound.org/people/k3pp/sounds/187207/) by k3pp, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 😈 Evil laugh | [evil-laugh.wav](http://www.freesound.org/people/dlovere/sounds/167571/) by dlovere, via [ESC-50](https://github.com/karolpiczak/ESC-50) |
| 🚽 Toilet flush | [Toilet Flush](http://www.freesound.org/people/LanDub/sounds/182404/) by LanDub, via [ESC-50](https://github.com/karolpiczak/ESC-50) |

## Guess the sound

Recordings from freesound.org, public domain (CC0) unless another licence is named, collected in [ESC-50](https://github.com/karolpiczak/ESC-50) by Karol J. Piczak. Only recordings that every test listener recognised are used.

| Sound | File | Recording |
|---|---|---|
| ✈️ A plane | s001.mp3 | [Airplane Pass.wav](http://www.freesound.org/people/zolopher/sounds/74361/) by zolopher |
| ✈️ A plane | s002.mp3 | [ps_fast_flighby_01.wav](http://www.freesound.org/people/laribum/sounds/215447/) by laribum |
| 😮‍💨 Somebody breathing | s003.mp3 | [Breath Human Sci.wav](http://www.freesound.org/people/cidchili/sounds/54961/) by cidchili |
| 😮‍💨 Somebody breathing | s004.mp3 | [breathing_female.wav](http://www.freesound.org/people/Kuroseishin/sounds/95567/) by Kuroseishin |
| 😮‍💨 Somebody breathing | s005.mp3 | [Breath_Woman.wav](http://www.freesound.org/people/audione/sounds/108160/) by audione |
| 😮‍💨 Somebody breathing | s006.mp3 | [Frightened Breathing.aiff](http://www.freesound.org/people/nickrave/sounds/112557/) by nickrave |
| 🪥 Brushing teeth | s007.mp3 | [brushingteeth.mp3](http://www.freesound.org/people/stomachache/sounds/45641/) by stomachache |
| 🪥 Brushing teeth | s008.mp3 | [brushing teeth.wav](http://www.freesound.org/people/cognito%20perceptu/sounds/61534/) by cognito perceptu |
| 🪥 Brushing teeth | s009.mp3 | [brushing teeth with noise in background.wav](http://www.freesound.org/people/bwav/sounds/68628/) by bwav |
| 🪥 Brushing teeth | s010.mp3 | [Teeth brushing.mp3](http://www.freesound.org/people/bsumusictech/sounds/83536/) by bsumusictech |
| 🥫 Opening a can | s011.mp3 | [openning can.wav](http://www.freesound.org/people/Nic3_one/sounds/166546/) by Nic3_one |
| 🥫 Opening a can | s012.mp3 | [cansound.wav](http://www.freesound.org/people/BranRainey/sounds/69165/) by BranRainey |
| 🥫 Opening a can | s013.mp3 | [Soda Can Open.aif](http://www.freesound.org/people/timgormly/sounds/144031/) by timgormly |
| 🥫 Opening a can | s014.mp3 | [12 soda can TLM_05 -AIFF 48:24.aiff](http://www.freesound.org/people/Josh%20Herman/sounds/81112/) by Josh Herman |
| 🚗 A car horn | s015.mp3 | [honk2.mp3](http://www.freesound.org/people/genel/sounds/178402/) by genel |
| 🚗 A car horn | s016.mp3 | [car-horn.wav](http://www.freesound.org/people/krissyeliot/sounds/125520/) by krissyeliot |
| 🚗 A car horn | s017.mp3 | [horn.wav](http://www.freesound.org/people/guitarguy1985/sounds/54086/) by guitarguy1985 |
| 🚗 A car horn | s018.mp3 | [140619_Bike_06_R.wav](http://www.freesound.org/people/blaukreuz/sounds/243726/) by blaukreuz |
| 🐱 A cat | s019.mp3 | [MAD CAT !.wav](http://www.freesound.org/people/temawas/sounds/133047/) by temawas |
| 🐱 A cat | s020.mp3 | [cat meow II](http://www.freesound.org/people/tuberatanka/sounds/110010/) by tuberatanka |
| 🐱 A cat | s021.mp3 | [catHowling2.wav](http://www.freesound.org/people/Zabuhailo/sounds/146965/) by Zabuhailo |
| 🐱 A cat | s022.mp3 | [catAttack.wav](http://www.freesound.org/people/Zabuhailo/sounds/146972/) by Zabuhailo |
| 🪚 A chainsaw | s023.mp3 | [Chainsaw - Tree cases.WAV](http://www.freesound.org/people/Ohrwurm/sounds/68391/) by Ohrwurm |
| 🪚 A chainsaw | s024.mp3 | [Chainsaw.wav](http://www.freesound.org/people/esperri/sounds/118972/) by esperri |
| 🪚 A chainsaw | s025.mp3 | [chainsaw_cutting01.wav](http://www.freesound.org/people/Vocalphobic/sounds/149294/) by Vocalphobic |
| 🪚 A chainsaw | s026.mp3 | [cutting_tree.wav](http://www.freesound.org/people/fkurz/sounds/169127/) by fkurz |
| 🐦 Birds singing | s027.mp3 | [Song thrush (pevchiy drozd)](http://www.freesound.org/people/urupin/sounds/122616/) by urupin |
| 🐦 Birds singing | s028.mp3 | [bird chirps.wav](http://www.freesound.org/people/keweldog/sounds/181132/) by keweldog |
| 🐦 Birds singing | s029.mp3 | [bird chirps4.wav](http://www.freesound.org/people/keweldog/sounds/182795/) by keweldog |
| 🐦 Birds singing | s030.mp3 | [binaural-birds-06-05-2013.flac](http://www.freesound.org/people/dwareing/sounds/187769/) by dwareing |
| ⛪ Church bells | s031.mp3 | [Bells inside Church.mp3](http://www.freesound.org/people/melarancida/sounds/48298/) by melarancida |
| ⛪ Church bells | s032.mp3 | [DentStAndrews ChurchBells Binaural.wav](http://www.freesound.org/people/waterpump/sounds/56907/) by waterpump |
| ⛪ Church bells | s033.mp3 | [All bells ringing at Notre-Dame in Paris](http://www.freesound.org/people/Mxsmanic/sounds/139109/) by Mxsmanic |
| ⛪ Church bells | s034.mp3 | [Church bells.wav](http://www.freesound.org/people/Ohrwurm/sounds/87936/) by Ohrwurm |
| 👏 People clapping | s035.mp3 | [Clap_ses2.wav](http://www.freesound.org/people/freesound/sounds/25293/) by freesound |
| 👏 People clapping | s036.mp3 | [Clap.mp3](http://www.freesound.org/people/therabidfrog/sounds/76408/) by therabidfrog |
| 👏 People clapping | s037.mp3 | [Small Crowd Clapping 2](http://www.freesound.org/people/snakebarney/sounds/138114/) by snakebarney |
| 👏 People clapping | s038.mp3 | [clapping.wav](http://www.freesound.org/people/Clagnut/sounds/149465/) by Clagnut |
| ⏰ An alarm clock | s039.mp3 | [alarm clock.aif](http://www.freesound.org/people/hookhead/sounds/13613/) by hookhead |
| ⏰ An alarm clock | s040.mp3 | [alarm_clock.wav](http://www.freesound.org/people/xyzr_kx/sounds/14262/) by xyzr_kx |
| ⏰ An alarm clock | s041.mp3 | [outro-dia-mais.wav](http://www.freesound.org/people/galeku/sounds/74517/) by galeku |
| ⏰ An alarm clock | s042.mp3 | [alarm beep electronic.wav](http://www.freesound.org/people/reecord2/sounds/96063/) by reecord2 |
| 🕰️ A ticking clock | s043.mp3 | [clock.wav](http://www.freesound.org/people/cynical/sounds/48413/) by cynical |
| 🕰️ A ticking clock | s044.mp3 | [clock_tick_close.wav](http://www.freesound.org/people/life_interconnected/sounds/62849/) by life_interconnected |
| 🕰️ A ticking clock | s045.mp3 | [Wind up clock with twin bell alarm](http://www.freesound.org/people/AngryAdam/sounds/131943/) by AngryAdam |
| 🕰️ A ticking clock | s046.mp3 | [Plastic Quartz Clock Tick](http://www.freesound.org/people/MentalSanityOff/sounds/141584/) by MentalSanityOff |
| 😷 Somebody coughing | s047.mp3 | [1125coughing.wav](http://www.freesound.org/people/sagetyrtle/sounds/63679/) by sagetyrtle |
| 😷 Somebody coughing | s048.mp3 | [cough.wav](http://www.freesound.org/people/Sempoo/sounds/123896/) by Sempoo |
| 😷 Somebody coughing | s049.mp3 | [Man Coughing.wav](http://www.freesound.org/people/jyoung20/sounds/125418/) by jyoung20 |
| 😷 Somebody coughing | s050.mp3 | [cough1.mp3](http://www.freesound.org/people/loisgwenllian/sounds/142604/) by loisgwenllian |
| 🐄 A cow | s051.mp3 | [ambience-Blaafarveverket 02-090721.wav](http://www.freesound.org/people/ra_gun/sounds/81269/) by ra_gun |
| 🐄 A cow | s052.mp3 | [Cows muing.wav](http://www.freesound.org/people/Kulanen/sounds/104877/) by Kulanen |
| 🐄 A cow | s053.mp3 | [Cows moo at 10m in an estancia of Tierra del fuego (Argentina).](http://www.freesound.org/people/felix.blume/sounds/117795/) by felix.blume |
| 🐄 A cow | s054.mp3 | [Stockyard 1.wav](http://www.freesound.org/people/ecfike/sounds/160993/) by ecfike |
| 🔥 A crackling fire | s055.mp3 | [crackling_fire_021012.wav](http://www.freesound.org/people/sagetyrtle/sounds/145774/) by sagetyrtle |
| 🔥 A crackling fire | s056.mp3 | [Burning Fire](http://www.freesound.org/people/Vurca/sounds/189212/) by Vurca |
| 🦗 Crickets | s057.mp3 | [crickets](http://www.freesound.org/people/FreethinkerAnon/sounds/129678/) by FreethinkerAnon |
| 🦗 Crickets | s058.mp3 | [Crickets](http://www.freesound.org/people/thedogryan420/sounds/146033/) by thedogryan420 |
| 🦗 Crickets | s059.mp3 | [Crickets Orchestra.flac](http://www.freesound.org/people/Znalac/sounds/163697/) by Znalac |
| 🦗 Crickets | s060.mp3 | [meadow, fly, horse, crickets.wav](http://www.freesound.org/people/cosmician/sounds/194246/) by cosmician |
| 🐦‍⬛ A crow | s061.mp3 | [Crows_01.wav](http://www.freesound.org/people/Q.K./sounds/56233/) by Q.K. |
| 🐦‍⬛ A crow | s062.mp3 | [Crows_02.wav](http://www.freesound.org/people/Q.K./sounds/56234/) by Q.K. |
| 🐦‍⬛ A crow | s063.mp3 | [crow.wav](http://www.freesound.org/people/nigelcoop/sounds/75162/) by nigelcoop |
| 🐦‍⬛ A crow | s064.mp3 | [Birds-Crow & Song Birds.wav](http://www.freesound.org/people/Bansemer/sounds/117293/) by Bansemer |
| 👶 A crying baby | s065.mp3 | [Crying newborn baby child 3.WAV](http://www.freesound.org/people/the_yura/sounds/211527/) by the_yura |
| 👶 A crying baby | s066.mp3 | [01 baby with hiccups.wav](http://www.freesound.org/people/PickleJones/sounds/151079/) by PickleJones |
| 👶 A crying baby | s067.mp3 | [crying baby merged.wav](http://www.freesound.org/people/bonehead/sounds/66637/) by bonehead |
| 👶 A crying baby | s068.mp3 | [01 baby crying hard and long.wav](http://www.freesound.org/people/PickleJones/sounds/151080/) by PickleJones |
| 🐶 A dog | s069.mp3 | [Dog barking at night (nice reflection).wav](http://www.freesound.org/people/rickyjezz/sounds/122104/) by rickyjezz |
| 🐶 A dog | s070.mp3 | [MABEL 1.aif](http://www.freesound.org/people/Bobby%20Beck/sounds/32318/) by Bobby Beck |
| 🐶 A dog | s071.mp3 | [Blaffende hond2.wav](http://www.freesound.org/people/zeshoog/sounds/59513/) by zeshoog |
| 🐶 A dog | s072.mp3 | [Buddy Bark.wav](http://www.freesound.org/people/InDaHouse20/sounds/114587/) by InDaHouse20 |
| 🚪 A creaking door | s073.mp3 | [door hinge squeak creak o,c.aiff](http://www.freesound.org/people/kyles/sounds/51805/) by kyles |
| 🚪 A creaking door | s074.mp3 | [creaking-wood-screws.AIF](http://www.freesound.org/people/alienistcog/sounds/123712/) by alienistcog |
| 🚪 A creaking door | s075.mp3 | [Dock,Wood,Creak,Water,Laping.wav](http://www.freesound.org/people/Filipe%20Chagas/sounds/91912/) by Filipe Chagas |
| 🚪 A creaking door | s076.mp3 | [kast_extreem_kraken.mp3](http://www.freesound.org/people/stijnjobse/sounds/103401/) by stijnjobse |
| ✊ Knocking on a door | s077.mp3 | [Bassdrum_Shell_Ticks.aif](http://www.freesound.org/people/RutgerMuller/sounds/103995/) by RutgerMuller |
| ✊ Knocking on a door | s078.mp3 | [door knock.wav](http://www.freesound.org/people/XxBirdoxX/sounds/52290/) by XxBirdoxX |
| ✊ Knocking on a door | s079.mp3 | [Knocking.wav](http://www.freesound.org/people/GodofPH/sounds/114254/) by GodofPH |
| ✊ Knocking on a door | s080.mp3 | [Door Open and Close - Close Mic.wav](http://www.freesound.org/people/E-Audio/sounds/118624/) by E-Audio |
| 🥤 Somebody drinking | s081.mp3 | [Water_Drink.wav](http://www.freesound.org/people/Q.K./sounds/56270/) by Q.K. |
| 🥤 Somebody drinking | s082.mp3 | [gulps.wav](http://www.freesound.org/people/SGAK/sounds/87565/) by SGAK |
| 🥤 Somebody drinking | s083.mp3 | [gurgles.aif](http://www.freesound.org/people/alienistcog/sounds/122763/) by alienistcog |
| 🥤 Somebody drinking | s084.mp3 | [Gulp.mp3](http://www.freesound.org/people/Alvinwhatup2/sounds/133977/) by Alvinwhatup2 |
| 🚙 A car engine | s085.mp3 | [Renault 19 underhood acceleration](http://www.freesound.org/people/lovretta/sounds/141240/) by lovretta |
| 🚙 A car engine | s086.mp3 | [Car Engine Idling.wav](http://www.freesound.org/people/jpkweli/sounds/154758/) by jpkweli |
| 🚙 A car engine | s087.mp3 | [engine2_idle_loop2.wav](http://www.freesound.org/people/ReadeOnly/sounds/186936/) by ReadeOnly |
| 🚙 A car engine | s088.mp3 | [engine2_down.wav](http://www.freesound.org/people/ReadeOnly/sounds/186938/) by ReadeOnly |
| 🎆 Fireworks | s089.mp3 | [Fireworks - explode and fizz.wav](http://www.freesound.org/people/soundmary/sounds/117615/) by soundmary |
| 🎆 Fireworks | s090.mp3 | [Fireworks July 4, 2012](http://www.freesound.org/people/daveincamas/sounds/160614/) by daveincamas |
| 👣 Footsteps | s091.mp3 | [Fotsteg p\xe5 asfalt.wav](http://www.freesound.org/people/Ryding/sounds/94343/) by Ryding |
| 👣 Footsteps | s092.mp3 | [Fotsteg p\xe5 grus.wav](http://www.freesound.org/people/Ryding/sounds/94344/) by Ryding |
| 👣 Footsteps | s093.mp3 | [footsteps woodland.wav](http://www.freesound.org/people/soundmary/sounds/117630/) by soundmary |
| 👣 Footsteps | s094.mp3 | [footsteps on wood](http://www.freesound.org/people/Mydo1/sounds/198962/) by Mydo1 |
| 🪟 Breaking glass | s095.mp3 | [Window breaking.MP3](http://www.freesound.org/people/m1a2t3z4/sounds/112213/) by m1a2t3z4 |
| 🪟 Breaking glass | s096.mp3 | [Glass Break](http://www.freesound.org/people/avrahamy/sounds/141563/) by avrahamy |
| 🪟 Breaking glass | s097.mp3 | [002.wav](http://www.freesound.org/people/gevaroy/sounds/173559/) by gevaroy |
| 🪟 Breaking glass | s098.mp3 | [009.wav](http://www.freesound.org/people/gevaroy/sounds/173607/) by gevaroy |
| 🪵 A hand saw | s099.mp3 | [WoodSaw2.wav](http://www.freesound.org/people/Pingel/sounds/9887/) by Pingel |
| 🪵 A hand saw | s100.mp3 | [Scie.aif](http://www.freesound.org/people/jcarrascovazquez/sounds/184077/) by jcarrascovazquez |
| 🪵 A hand saw | s101.mp3 | [saw_lumber.wav](http://www.freesound.org/people/vibe_crc/sounds/59321/) by vibe_crc |
| 🪵 A hand saw | s102.mp3 | [Wood saw.wav](http://www.freesound.org/people/Ohrwurm/sounds/96606/) by Ohrwurm |
| 🚁 A helicopter | s103.mp3 | [Helicopter landing](http://www.freesound.org/people/peridactyloptrix/sounds/188822/) by peridactyloptrix |
| 🚁 A helicopter | s104.mp3 | [helicopters2.mp3](http://www.freesound.org/people/mw_1984/sounds/37806/) by mw_1984 |
| 🚁 A helicopter | s105.mp3 | [helicopter.wav](http://www.freesound.org/people/soundingoffagain/sounds/150979/) by soundingoffagain |
| 🚁 A helicopter | s106.mp3 | [helicopter-construction.aif](http://www.freesound.org/people/alienistcog/sounds/125929/) by alienistcog |
| 🐔 Chickens | s107.mp3 | [hen and rooster](http://www.freesound.org/people/signorvaso/sounds/171281/) by signorvaso |
| 🐔 Chickens | s108.mp3 | [Chickens & Hens](http://www.freesound.org/people/musicradiocreative/sounds/197103/) by musicradiocreative |
| 🐔 Chickens | s109.mp3 | [chicken_chatter.aif](http://www.freesound.org/people/jsbarrett/sounds/200330/) by jsbarrett |
| 🪰 A buzzing fly | s110.mp3 | [flys-I.wav](http://www.freesound.org/people/galeku/sounds/46938/) by galeku |
| 🪰 A buzzing fly | s111.mp3 | [momoscas 1.flac](http://www.freesound.org/people/galeku/sounds/104761/) by galeku |
| 🪰 A buzzing fly | s112.mp3 | [Fly_versus_Lamp.wav](http://www.freesound.org/people/1pjladd2/sounds/143118/) by 1pjladd2 |
| 🪰 A buzzing fly | s113.mp3 | [110703_05 blue bottle fly.WAV](http://www.freesound.org/people/toiletrolltube/sounds/191246/) by toiletrolltube |
| ⌨️ Typing on a keyboard | s114.mp3 | [Keyboard.wav](http://www.freesound.org/people/bsumusictech/sounds/62594/) by bsumusictech |
| ⌨️ Typing on a keyboard | s115.mp3 | [typing.wav](http://www.freesound.org/people/krissyeliot/sounds/125548/) by krissyeliot |
| ⌨️ Typing on a keyboard | s116.mp3 | [Typing.MP3](http://www.freesound.org/people/yiannoui/sounds/132830/) by yiannoui |
| ⌨️ Typing on a keyboard | s117.mp3 | [Keyboard Typing.wav](http://www.freesound.org/people/jpkweli/sounds/154781/) by jpkweli |
| 😂 Somebody laughing | s118.mp3 | [laugh5_woman.wav](http://www.freesound.org/people/sagetyrtle/sounds/72695/) by sagetyrtle |
| 😂 Somebody laughing | s119.mp3 | [0524laugh.wav](http://www.freesound.org/people/sagetyrtle/sounds/73123/) by sagetyrtle |
| 😂 Somebody laughing | s120.mp3 | [FemaleLaughing.wav](http://www.freesound.org/people/morningfrost/sounds/118487/) by morningfrost |
| 😂 Somebody laughing | s121.mp3 | [Male Laughter.wav](http://www.freesound.org/people/Eneasz/sounds/119459/) by Eneasz |
| 🖱️ A mouse click | s122.mp3 | [clics.ogg](http://www.freesound.org/people/aneolus/sounds/81851/) by aneolus |
| 🖱️ A mouse click | s123.mp3 | [mouse.wav](http://www.freesound.org/people/j1987/sounds/95563/) by j1987 |
| 🖱️ A mouse click | s124.mp3 | [Mouse Clicking.wav](http://www.freesound.org/people/esperri/sounds/119139/) by esperri |
| 🖱️ A mouse click | s125.mp3 | [Mouse clicks and scroll wheel](http://www.freesound.org/people/tgfcoder/sounds/146877/) by tgfcoder |
| 🐷 A pig | s126.mp3 | [Pig Squealing.mp3](http://www.freesound.org/people/TheAcidRomance/sounds/260640/) by TheAcidRomance |
| 🐷 A pig | s127.mp3 | [Pigs in a farm (10 pigs inside a French farm)](http://www.freesound.org/people/felix.blume/sounds/166644/) by felix.blume |
| 🐷 A pig | s128.mp3 | [Pig - Scream 5 - 96kHz.wav](http://www.freesound.org/people/JarredGibb/sounds/233151/) by JarredGibb |
| 🐷 A pig | s129.mp3 | [Black_Pigs_Fighting_Alentejo_Portugal_2011.wav](http://www.freesound.org/people/ideiasemvideo/sounds/132383/) by ideiasemvideo |
| 🫗 Pouring water | s130.mp3 | [pouring_water_4.wav](http://www.freesound.org/people/vibe_crc/sounds/51433/) by vibe_crc |
| 🫗 Pouring water | s131.mp3 | [Pouring Into Glass.wav](http://www.freesound.org/people/Swoboman87/sounds/108451/) by Swoboman87 |
| 🫗 Pouring water | s132.mp3 | [Pouring sounds](http://www.freesound.org/people/BranRainey/sounds/142349/) by BranRainey |
| 🫗 Pouring water | s133.mp3 | [pouring water into a cup.wav](http://www.freesound.org/people/Zabuhailo/sounds/145719/) by Zabuhailo |
| 🌧️ Rain | s134.mp3 | [rain_session_27sec_2006.wav](http://www.freesound.org/people/vibe_crc/sounds/50060/) by vibe_crc |
| 🌧️ Rain | s135.mp3 | [rain.ogg](http://www.freesound.org/people/thammo/sounds/54958/) by thammo |
| 🌧️ Rain | s136.mp3 | [Rain_06.wav](http://www.freesound.org/people/Q.K./sounds/56311/) by Q.K. |
| 🌧️ Rain | s137.mp3 | [rain.mp3](http://www.freesound.org/people/liliangorini/sounds/63871/) by liliangorini |
| 🐓 A rooster | s138.mp3 | [Animal Conversation.mp3](http://www.freesound.org/people/fauxpress/sounds/44831/) by fauxpress |
| 🐓 A rooster | s139.mp3 | [birmingham-nechells-rooster.wav](http://www.freesound.org/people/keithpeter/sounds/107219/) by keithpeter |
| 🐓 A rooster | s140.mp3 | [Rooster and chicks.mp3](http://www.freesound.org/people/Barbamiz/sounds/116135/) by Barbamiz |
| 🐓 A rooster | s141.mp3 | [rooster cock-a-doodle-doo](http://www.freesound.org/people/videog/sounds/149189/) by videog |
| 🌊 Waves at the beach | s142.mp3 | [Waves in sea.wav](http://www.freesound.org/people/Ryding/sounds/125966/) by Ryding |
| 🌊 Waves at the beach | s143.mp3 | [EXT RED SEA.wav](http://www.freesound.org/people/vhlam/sounds/133863/) by vhlam |
| 🌊 Waves at the beach | s144.mp3 | [CFX-20130331-UK-DorsetSeaBeach02.wav](http://www.freesound.org/people/Carlvus/sounds/182613/) by Carlvus |
| 🌊 Waves at the beach | s145.mp3 | [8am.wav](http://www.freesound.org/people/jareilly/sounds/204618/) by jareilly |
| 🐑 Sheep | s146.mp3 | [Sheep Herd](http://www.freesound.org/people/swiftoid/sounds/182508/) by swiftoid |
| 🐑 Sheep | s147.mp3 | [A herd of sheep are bleating, some dogs are barking and the horses are neighing... in a field in patagonia (Tierra del Fuego, Argentina).](http://www.freesound.org/people/felix.blume/sounds/140199/) by felix.blume |
| 🐑 Sheep | s148.mp3 | [ A herd of sheep are bleating, some dogs are barking and the horses are neighing... in a field in patagonia (Tierra del Fuego, Argentina)](http://www.freesound.org/people/felix.blume/sounds/197408/) by felix.blume |
| 🐑 Sheep | s149.mp3 | [Sheep_in_field.aiff](http://www.freesound.org/people/zwier/sounds/200329/) by zwier |
| 🚨 A siren | s150.mp3 | [civildefense.wav](http://www.freesound.org/people/guitarguy1985/sounds/54084/) by guitarguy1985 |
| 🚨 A siren | s151.mp3 | [police.wav](http://www.freesound.org/people/guitarguy1985/sounds/70936/) by guitarguy1985 |
| 🚨 A siren | s152.mp3 | [police2.wav](http://www.freesound.org/people/guitarguy1985/sounds/70938/) by guitarguy1985 |
| 🚨 A siren | s153.mp3 | [police3.wav](http://www.freesound.org/people/guitarguy1985/sounds/70939/) by guitarguy1985 |
| 🤧 A sneeze | s154.mp3 | [sneeze3.mp3](http://www.freesound.org/people/loisgwenllian/sounds/142605/) by loisgwenllian |
| 🤧 A sneeze | s155.mp3 | [Sneeze AC 2.wav](http://www.freesound.org/people/oldedgar/sounds/130978/) by oldedgar |
| 🤧 A sneeze | s156.mp3 | [sneeze.wav](http://www.freesound.org/people/sagetyrtle/sounds/54505/) by sagetyrtle |
| 🤧 A sneeze | s157.mp3 | [Sneeze.wav](http://www.freesound.org/people/transitking/sounds/59324/) by transitking |
| 😴 Somebody snoring | s158.mp3 | [Snorking#05.aif](http://www.freesound.org/people/scarfield/sounds/52001/) by scarfield |
| 😴 Somebody snoring | s159.mp3 | [Snoring](http://www.freesound.org/people/Erik%20Pritzens/sounds/151557/) by Erik Pritzens |
| 😴 Somebody snoring | s160.mp3 | [snoring 04.01.11.wav](http://www.freesound.org/people/toiletrolltube/sounds/183882/) by toiletrolltube |
| 😴 Somebody snoring | s161.mp3 | [Man Snoring - Freesound.wav](http://www.freesound.org/people/trentbh/sounds/233312/) by trentbh |
| ⛈️ Thunder | s162.mp3 | [20120202 Bangkok Thunderstorm](http://www.freesound.org/people/kijjaz/sounds/144891/) by kijjaz |
| ⛈️ Thunder | s163.mp3 | [Thunder.wav](http://www.freesound.org/people/chrscrwfrd18/sounds/156993/) by chrscrwfrd18 |
| ⛈️ Thunder | s164.mp3 | [20120720Thunder.wav](http://www.freesound.org/people/daveincamas/sounds/161519/) by daveincamas |
| 🚽 A flushing toilet | s165.mp3 | [Toilet Flushed.wav](http://www.freesound.org/people/RutgerMuller/sounds/51170/) by RutgerMuller |
| 🚽 A flushing toilet | s166.mp3 | [toilet_flush_twice.wav](http://www.freesound.org/people/j1987/sounds/72677/) by j1987 |
| 🚽 A flushing toilet | s167.mp3 | [ToiletFlush.wav](http://www.freesound.org/people/Hotlavaman/sounds/108677/) by Hotlavaman |
| 🚽 A flushing toilet | s168.mp3 | [TOILET FLUSH AND REFILLING ECHO HI PITCH.wav](http://www.freesound.org/people/mlsprovideos/sounds/135439/) by mlsprovideos |
| 🚆 A train | s169.mp3 | [chichibu.wav](http://www.freesound.org/people/Heigh-hoo/sounds/88409/) by Heigh-hoo |
| 🚆 A train | s170.mp3 | [Train passing by in the desert. Close recording. (California, USA)](http://www.freesound.org/people/felix.blume/sounds/136451/) by felix.blume |
| 🚆 A train | s171.mp3 | [Inside a train in Buenos Aires (regional train inside the city)](http://www.freesound.org/people/felix.blume/sounds/165606/) by felix.blume |
| 🚆 A train | s172.mp3 | [On a train, through the window, going from Slavutich to Chernobyl](http://www.freesound.org/people/felix.blume/sounds/188945/) by felix.blume |
| 🧹 A vacuum cleaner | s173.mp3 | [hoover.mp3](http://www.freesound.org/people/winsx87/sounds/152020/) by winsx87 |
| 🧹 A vacuum cleaner | s174.mp3 | [Vacuum Cleaner 02  - short ](http://www.freesound.org/people/Huminaatio/sounds/159346/) by Huminaatio |
| 🧹 A vacuum cleaner | s175.mp3 | [Vacuum Cleaner 01 - ](http://www.freesound.org/people/Huminaatio/sounds/159348/) by Huminaatio |
| 🧹 A vacuum cleaner | s176.mp3 | [Vacuum cleaner type Bomann 2300 Watt](http://www.freesound.org/people/ohrpilot/sounds/181999/) by ohrpilot |
| 🧺 A washing machine | s177.mp3 | [Operate a  washing machine](http://www.freesound.org/people/edhutschek/sounds/218199/) by edhutschek |
| 🧺 A washing machine | s178.mp3 | [Washing Machine Working](http://www.freesound.org/people/LanDub/sounds/181977/) by LanDub |
| 💧 Dripping water | s179.mp3 | [water_splash_10shots.wav](http://www.freesound.org/people/vibe_crc/sounds/50623/) by vibe_crc |
| 💧 Dripping water | s180.mp3 | [water-drip-rhythm.aif](http://www.freesound.org/people/alienistcog/sounds/124564/) by alienistcog |
| 💧 Dripping water | s181.mp3 | [water dripping 1](http://www.freesound.org/people/hybu/sounds/139748/) by hybu |
| 💧 Dripping water | s182.mp3 | [Water drop](http://www.freesound.org/people/Elfman-Rox/sounds/156907/) by Elfman-Rox |
| 🍺 A burp | s183.mp3 | same as the buzzer |
| 💨 A fart | s184.mp3 | same as the buzzer |
| 🎢 A slide whistle | s185.mp3 | same as the buzzer |
| 🎺 A trombone | s186.mp3 | same as the buzzer |
| ✈️ A plane | s187.mp3 | [20101012.passing.plane.pealing.bell.wav](http://www.freesound.org/people/dobroide/sounds/106849/) by dobroide (CC-BY, shortened and made louder) |
| 😮‍💨 Somebody breathing | s188.mp3 | [Breathing_scared.wav](http://www.freesound.org/people/Adam_N/sounds/166125/) by Adam_N |
| 🪥 Brushing teeth | s189.mp3 | [Brushing teeth.wav](http://www.freesound.org/people/Ohrwurm/sounds/96904/) by Ohrwurm |
| 🥫 Opening a can | s190.mp3 | [open_can.wav](http://www.freesound.org/people/fuzzpapi/sounds/147343/) by fuzzpapi |
| 🚗 A car horn | s191.mp3 | [110703_17 car horn.WAV](http://www.freesound.org/people/toiletrolltube/sounds/175845/) by toiletrolltube |
| 🐱 A cat | s192.mp3 | [Cat wants something](http://www.freesound.org/people/Jeanine2012/sounds/149940/) by Jeanine2012 |
| 🪚 A chainsaw | s193.mp3 | [Chainsaws (distant)](http://www.freesound.org/people/micadoe/sounds/170338/) by micadoe |
| 🐦 Birds singing | s194.mp3 | [general birdsong.wav](http://www.freesound.org/people/keweldog/sounds/223127/) by keweldog |
| ⛪ Church bells | s195.mp3 | [Bells of St Alkelda's Church, Giggleswick, England.flac](http://www.freesound.org/people/thaighaudio/sounds/125825/) by thaighaudio |
| 👏 People clapping | s196.mp3 | [applause 29.1.11.wav](http://www.freesound.org/people/toiletrolltube/sounds/181278/) by toiletrolltube |
| ⏰ An alarm clock | s197.mp3 | [Radio Alarm.wav](http://www.freesound.org/people/gerrygregory/sounds/117793/) by gerrygregory |
| 🕰️ A ticking clock | s198.mp3 | [Ticking.aif](http://www.freesound.org/people/timgormly/sounds/142593/) by timgormly |
| 😷 Somebody coughing | s199.mp3 | [Male sick cough](http://www.freesound.org/people/tgfcoder/sounds/146873/) by tgfcoder |
| 🐄 A cow | s200.mp3 | [Cow mooing in south of France (Limousin)](http://www.freesound.org/people/felix.blume/sounds/163727/) by felix.blume |
| 🔥 A crackling fire | s201.mp3 | [chimney fire.wav](http://www.freesound.org/people/reinsamba/sounds/18766/) by reinsamba (CC-BY, shortened and made louder) |
| 🦗 Crickets | s202.mp3 | [Night Crickets at Bosque Del Apache-2.wav](http://www.freesound.org/people/sunsinger/sounds/80841/) by sunsinger (CC-BY, shortened and made louder) |
| 🐦‍⬛ A crow | s203.mp3 | [Black Bird/Crow](http://www.freesound.org/people/stair/sounds/129264/) by stair |
| 👶 A crying baby | s204.mp3 | [01 baby crying winding down.wav](http://www.freesound.org/people/PickleJones/sounds/151081/) by PickleJones |
| 🐶 A dog | s205.mp3 | [angry_dogs.wav](http://www.freesound.org/people/polipa/sounds/117271/) by polipa |
| 🚪 A creaking door | s206.mp3 | [Knakande d\xf6rr.wav](http://www.freesound.org/people/Ryding/sounds/94355/) by Ryding |
| ✊ Knocking on a door | s207.mp3 | [Large wood door Knocking](http://www.freesound.org/people/aroth4/sounds/133889/) by aroth4 |
| 🥤 Somebody drinking | s208.mp3 | [Fast food soda with ice, sip slurp straw.wav](http://www.freesound.org/people/MentalSanityOff/sounds/188191/) by MentalSanityOff |
| 🚙 A car engine | s209.mp3 | [Diesel-drive2.wav](http://www.freesound.org/people/fastson/sounds/243773/) by fastson |
| 🎆 Fireworks | s210.mp3 | [Fireworks 3 16.wav](http://www.freesound.org/people/ramagochi/sounds/119648/) by ramagochi (CC-BY, shortened and made louder) |
| 👣 Footsteps | s211.mp3 | [01-21 Footsteps, sneakers on gravel and leaves.wav](http://www.freesound.org/people/MentalSanityOff/sounds/218304/) by MentalSanityOff |
| 🪟 Breaking glass | s212.mp3 | [027.wav](http://www.freesound.org/people/gevaroy/sounds/173618/) by gevaroy |
| 🪵 A hand saw | s213.mp3 | [Woodshop sawing planing.wav](http://www.freesound.org/people/BitsyMcNics/sounds/251645/) by BitsyMcNics |
| 🚁 A helicopter | s214.mp3 | [Helicopter Flyover](http://www.freesound.org/people/doctor567/sounds/161579/) by doctor567 |
| 🐔 Chickens | s215.mp3 | [20110503_clucking.04.wav](http://www.freesound.org/people/dobroide/sounds/120586/) by dobroide (CC-BY, shortened and made louder) |
| 🪰 A buzzing fly | s216.mp3 | [Foley Small Fly.WAV](http://www.freesound.org/people/jamesrodavidson/sounds/195517/) by jamesrodavidson |
| ⌨️ Typing on a keyboard | s217.mp3 | [Typing](http://www.freesound.org/people/DSPena/sounds/167155/) by DSPena |
| 😂 Somebody laughing | s218.mp3 | [Young girl laughing uncontrollably.mp3](http://www.freesound.org/people/caculo/sounds/164243/) by caculo |
| 🖱️ A mouse click | s219.mp3 | [CLICKING_MOUSE_1-2.aif](http://www.freesound.org/people/mistorcaveman/sounds/154688/) by mistorcaveman |
| 🐷 A pig | s220.mp3 | [Two pigs by the river, grunting and squealing. Iruya, Northwest Argentina. ](http://www.freesound.org/people/MatiasEzcurra/sounds/147240/) by MatiasEzcurra |
| 🫗 Pouring water | s221.mp3 | [Pouring water 1](http://www.freesound.org/people/DSPena/sounds/168868/) by DSPena |
| 🌧️ Rain | s222.mp3 | [rain, sm57.wav](http://www.freesound.org/people/nialldoran/sounds/101676/) by nialldoran |
| 🐓 A rooster | s223.mp3 | [rooster.wav](http://www.freesound.org/people/bob58/sounds/164859/) by bob58 |
| 🌊 Waves at the beach | s224.mp3 | [sea waves atmo.wav](http://www.freesound.org/people/monotraum/sounds/208810/) by monotraum |
| 🐑 Sheep | s225.mp3 | [flock of sheep - quad bike background .mp3](http://www.freesound.org/people/soundmary/sounds/196660/) by soundmary (CC-BY, shortened and made louder) |
| 🚨 A siren | s226.mp3 | [t128.wav](http://www.freesound.org/people/guitarguy1985/sounds/51909/) by guitarguy1985 |
| 🤧 A sneeze | s227.mp3 | [Sneeze; male_1-2.aif](http://www.freesound.org/people/domrodrig/sounds/119102/) by domrodrig |
| 😴 Somebody snoring | s228.mp3 | [human snore.wav](http://www.freesound.org/people/mffm/sounds/236288/) by mffm |
| ⛈️ Thunder | s229.mp3 | [2011julius1903.wav](http://www.freesound.org/people/csengeri/sounds/125072/) by csengeri (CC-BY, shortened and made louder) |
| 🚽 A flushing toilet | s230.mp3 | [Toilet Flush](http://www.freesound.org/people/cocaine/sounds/185908/) by cocaine |
| 🚆 A train | s231.mp3 | [06-2011 Freight Train Pass #2.wav](http://www.freesound.org/people/lonemonk/sounds/122067/) by lonemonk (CC-BY, shortened and made louder) |
| 🧹 A vacuum cleaner | s232.mp3 | [Vacuum cleaner Bomann 1600 Watt](http://www.freesound.org/people/ohrpilot/sounds/182007/) by ohrpilot |
| 💧 Dripping water | s233.mp3 | [Water splash 3.wav](http://www.freesound.org/people/Adam_N/sounds/164592/) by Adam_N |
| ✈️ A plane | s234.mp3 | [Plane pass w_Thunder w_cicadas.wav](http://www.freesound.org/people/patchen/sounds/78781/) by patchen (CC-BY, shortened and made louder) |
| 😮‍💨 Somebody breathing | s235.mp3 | [Breathing.mp3](http://www.freesound.org/people/movethemoon/sounds/205526/) by movethemoon |
| 🪥 Brushing teeth | s236.mp3 | [brushteeth.wav](http://www.freesound.org/people/ipears1/sounds/118069/) by ipears1 |
| 🥫 Opening a can | s237.mp3 | [Opening Soda Can](http://www.freesound.org/people/MrAuralization/sounds/179836/) by MrAuralization |
| 🚗 A car horn | s238.mp3 | [120213_01 car horn (3).wav](http://www.freesound.org/people/toiletrolltube/sounds/175846/) by toiletrolltube |
| 🐱 A cat | s239.mp3 | [Hungry cats](http://www.freesound.org/people/missozzy/sounds/169983/) by missozzy |
| 🪚 A chainsaw | s240.mp3 | [wood chipper and chainsaw](http://www.freesound.org/people/Darrenlibrarian/sounds/222524/) by Darrenlibrarian |
| 🐦 Birds singing | s241.mp3 | [Daintree Rainforrest Birds 1.wav](http://www.freesound.org/people/digifishmusic/sounds/38559/) by digifishmusic (CC-BY, shortened and made louder) |
| ⛪ Church bells | s242.mp3 | [Church Bells.wav](http://www.freesound.org/people/sarson/sounds/150364/) by sarson |
| 👏 People clapping | s243.mp3 | [cheering and clapping crowd 1](http://www.freesound.org/people/AlaskaRobotics/sounds/221568/) by AlaskaRobotics |
| ⏰ An alarm clock | s244.mp3 | [Alarm Clock's alarm on.wav](http://www.freesound.org/people/PlayPauseAndRewind/sounds/120526/) by PlayPauseAndRewind |
| 🕰️ A ticking clock | s245.mp3 | [clock.wav](http://www.freesound.org/people/wentzelj/sounds/143933/) by wentzelj |
| 😷 Somebody coughing | s246.mp3 | [Cough](http://www.freesound.org/people/poorenglishjuggler/sounds/155650/) by poorenglishjuggler |
| 🐄 A cow | s247.mp3 | [Cows herd walking in the bush in Africa (Mali)](http://www.freesound.org/people/felix.blume/sounds/174860/) by felix.blume |
| 🔥 A crackling fire | s248.mp3 | [FireBurning.wav](http://www.freesound.org/people/pcaeldries/sounds/28314/) by pcaeldries (CC-BY, shortened and made louder) |
| 🦗 Crickets | s249.mp3 | [crickets near ftn2.mp3](http://www.freesound.org/people/LS/sounds/9841/) by LS (CC-BY, shortened and made louder) |
| 🐦‍⬛ A crow | s250.mp3 | [crow.wav](http://www.freesound.org/people/UncleSigmund/sounds/138344/) by UncleSigmund |
| 👶 A crying baby | s251.mp3 | [babys crying.mp3](http://www.freesound.org/people/winsx87/sounds/152007/) by winsx87 |
| 🐶 A dog | s252.mp3 | [dogbark.wav](http://www.freesound.org/people/ipears1/sounds/118072/) by ipears1 |
| 🚪 A creaking door | s253.mp3 | [CrDr_002.wav](http://www.freesound.org/people/tec%20studios/sounds/107117/) by tec studios |
| ✊ Knocking on a door | s254.mp3 | [Knocking 2](http://www.freesound.org/people/barrygusey/sounds/134915/) by barrygusey |
| 🥤 Somebody drinking | s255.mp3 | [Sip of coffee, swallow then "ah"](http://www.freesound.org/people/odditonic/sounds/194808/) by odditonic |
| 🚙 A car engine | s256.mp3 | [Diesel-drive.wav](http://www.freesound.org/people/fastson/sounds/243783/) by fastson |
| 🎆 Fireworks | s257.mp3 | [fireworks.wav](http://www.freesound.org/people/ramagochi/sounds/119120/) by ramagochi (CC-BY, shortened and made louder) |
| 👣 Footsteps | s258.mp3 | [Footsteps_Carpet.wav](http://www.freesound.org/people/mlsulli/sounds/234855/) by mlsulli |

## Musical chairs, Red light green light, Bad tooth

- **Piano music** (`public/sounds/party/rag-1` to `rag-6`): The Entertainer, Original Rags, The Easy Winners, Peacherine Rag, Elite Syncopations and Pine Apple Rag by Scott Joplin (1868-1917). Notes typeset for the [Mutopia Project](https://www.mutopiaproject.org) (CC0), played by `tools/make-party-music.py`.
- **Tiptoe music:** "In the Hall of the Mountain King" by Edvard Grieg (1875), own arrangement.
- **Instruments and noises:** the soundfont FluidR3Mono (MIT licence). Copyright (c) 2000-2002, 2008 Frank Wen, mono conversion by Michael Cowgill, further samples by S. Christian Collins, Ethan Winer and Michael Schorsch.

## Music of the finale and of the games

- **Music** (`public/sounds/music/finale-s1…7.mp3` and `last-s1…6.mp3`): composed for this game with `tools/music/steps.py`.
- **Relaxed music of the games** (`public/sounds/music/game-*.mp3`): composed for this game with `tools/music/games.py`.
- **Instruments:** the soundfont Fluid R3 GM (MIT licence). Copyright (c) 2000-2002, 2008 Frank Wen, 2008 Toby Smithe.
