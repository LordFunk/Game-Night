import { html, render } from './lib.js';
import { keepAwake } from './wake.js';
keepAwake();
document.getElementById('app').innerHTML = '';
let view = new URLSearchParams(location.search).get('view') || 'home';
try { if (view === 'home' && localStorage.getItem('gn-player')) view = 'player'; } catch {}   // a phone that already joined goes straight back to its game
const mods = { join: './player.js', player: './player.js', host: './host.js', display: './display.js' };
const NAMES = { host: 'Host – Game Night', display: 'TV – Game Night' }; if (NAMES[view]) document.title = NAMES[view];   // two browser tabs can be told apart
if (mods[view]) import(mods[view]).then(m => m.start());
else import('./home.js').then(m => m.start());
