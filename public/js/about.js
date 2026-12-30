// The explanation of every game. It is exactly what George says (public/george.json), in German and Swedish as a translation.
import { html, useState, getLang, tt, screenText } from './lib.js';

const GEORGE = await fetch('/george.json').then(r => r.json()).catch(() => ({}));
export const says = (id, l = Math.max(0, ['en', 'de', 'sv'].indexOf(getLang()))) => GEORGE[id]?.[l] || '';
// What has to be there. Only the host sees it.
export const NEED = {
  sound: ['Sound on the TV.', 'Ton am TV.', 'Ljud på TV:n.'],
  music: ['Your own songs in the folder "Songs" and sound on the TV.', 'Eigene Songs im Ordner „Songs“ und Ton am TV.', 'Egna låtar i mappen ”Songs” och ljud på TV:n.'],
  reverse: ['Your own songs in the folder "Songs" and sound on the TV.', 'Eigene Songs im Ordner „Songs“ und Ton am TV.', 'Egna låtar i mappen ”Songs” och ljud på TV:n.'],
  spotify: ['Spotify Premium, connected in the Library.', 'Spotify Premium, in der Bibliothek verbunden.', 'Spotify Premium, anslutet i Biblioteket.'],
  chairs: ['Sound on the TV. For real: chairs, one fewer than players.', 'Ton am TV. In echt: Stühle, einen weniger als Spieler.', 'Ljud på TV:n. På riktigt: stolar, en färre än spelare.'],
  darts: ['A dartboard and 6 darts.', 'Eine Dartscheibe und 6 Darts.', 'En darttavla och 6 pilar.'],
  relay: ['Space to run, best outside.', 'Platz zum Laufen, am besten draußen.', 'Plats att springa på, helst utomhus.'],
  padel: ['A padel ball, rackets and space.', 'Einen Padel-Ball, Schläger und Platz.', 'En padelboll, racketar och plats.'],
  cups: ['Plastic or paper cups, for example 10, and a table.', 'Plastik- oder Pappbecher, zum Beispiel 10, und einen Tisch.', 'Plast- eller pappmuggar, till exempel 10, och ett bord.'],
  chop: ['Chopsticks, peanuts and two bowls. Careful with nut allergies, small sweets work too.', 'Stäbchen, Erdnüsse und zwei Schalen. Achtung bei Nussallergie, kleine Bonbons gehen auch.', 'Ätpinnar, jordnötter och två skålar. Tänk på nötallergi, små godisar går också bra.']
};
// One game with its "?": the text slides open under the game and closes again.
const find = g => (g.own ? '' : says(String(g.id || ''))), lang = () => Math.max(0, ['en', 'de', 'sv'].indexOf(getLang()));
// The explanation itself: on the host page, on the phones and on the TV before every game. Without a clock, being fast does not count.
// Players do not need to know about the folder with the songs: `players` shows only real things (chairs, cups …).
export function Explain({ g, players }) {
  const text = find(g), need = NEED[String(g.id || '').replace(/^game-/, '')]?.[lang()]; if (!text) return html`<p>${g.rules || tt('No explanation yet. You can write one in Library → Games → Edit.')}</p>`;
  return html`<p class="says">${screenText(text)}${g.pace ? ' ' + says('_' + g.pace) : ''}</p>${need && !players && html`<p>🧺 <b><span>You need:</span></b> ${screenText(need)}</p>`}`;
}
// Games with typed answers in which every language counts. Shown before the game in all three languages, whatever language the game is in.
const ANY_LANG = ['game-write', 'game-knew', 'game-emoji', 'game-outline', 'game-flyover', 'game-quip', 'game-cards'];
export const AnyLang = ({ g }) => g?.id === 'game-countries' ? html`<div class="anylang"><b>🌍</b><div>${['Only English words count.', 'Es zählen nur deutsche Wörter.', 'Bara svenska ord räknas.'][lang()]}</div></div>` : ANY_LANG.includes(g?.id) ? html`<div class="anylang"><b>🌍</b><div>${['You can answer in English, German or Swedish.', 'Ihr könnt auf Deutsch, Englisch oder Schwedisch antworten.', 'Ni kan svara på svenska, engelska eller tyska.'].map((t, i) => html`<div key=${i} lang=${['en', 'de', 'sv'][i]}>${t}</div>`)}</div></div>` : null;
const Ask = ({ open, id, onClick, mini }) => html`<button type="button" class=${'askb' + (mini ? ' mini' : '') + (open ? ' on' : '')} aria-expanded=${open} aria-controls=${id} aria-label=${tt('How does this game work?')} onClick=${onClick}>?</button>`;
export function useAbout(g) {
  const [open, setOpen] = useState(false), id = 'about-' + (g.key || g.id);
  return { button: html`<${Ask} open=${open} id=${id} onClick=${() => setOpen(!open)} />`, text: html`<div id=${id} class=${'about' + (open ? ' open' : '')} aria-hidden=${!open}><div><div class="about-in"><${Explain} g=${g} /><${AnyLang} g=${g} /></div></div></div>` };
}
// While sorting, the rows must keep their size: here the text comes up in front of the list.
export function AskCard({ g }) {
  const [st, setSt] = useState(''), close = () => { setSt('bye'); setTimeout(() => setSt(''), 200); };
  return html`<${Ask} mini open=${st === 'on'} onClick=${() => setSt('on')} />${st && html`<div class=${'sheet ask-sheet ' + st} role="dialog" onClick=${e => e.target === e.currentTarget && close()}><div class="card"><div class="row"><h3 class="grow mb0">${g.icon} <span>${g.name}</span></h3><button type="button" class="xs" aria-label=${tt('Close')} onClick=${close}>✕</button></div><div class="ask-text"><${Explain} g=${g} /><${AnyLang} g=${g} /></div></div></div>`}`;
}
