// Turns the word lists in tools/data/ into the files the game reads:  node tools/make-data.js
const fs = require('fs'), path = require('path');
const rows = f => fs.readFileSync(path.join(__dirname, 'data', f), 'utf8').split('\n').filter(l => l.trim() && l[0] !== '#').map(l => l.split('|').map(x => x.trim()));
const save = (f, list) => { fs.writeFileSync(path.join(__dirname, '../lib', f), '[\n' + list.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'); console.log(f, list.length); };
save('places.json', rows('places.txt').map(([scope, lat, lon, cc, ...t]) => ({ scope, lat: Number(lat), lon: Number(lon), cc, t })));
save('cards-prompts.json', rows('cards-prompts.txt').map(([a, ...t]) => ({ a: a === 'a' ? 1 : 0, t })));
save('cards-answers.json', rows('cards-answers.txt').map(([a, ...t]) => ({ a: a === 'a' ? 1 : 0, t })));
save('paintings.json', rows('paintings.txt').map(([n, , by, ...t]) => ({ n, by, t })));
