// The looks of the game. The host picks one before the evening; the TV and all phones wear it, the host page always stays plain.
// A look = one entry here + public/themes/<id>.css (+ the id in lib/themes.js).
export const THEMES = [
  { id: 'gatsby', name: '1920s', about: 'Black, gold and pearls' },
  { id: 'classic', name: 'Classic', about: 'The look from before' }
];
const CONFETTI = { gatsby: ['#fbeec4', '#d3aa57', '#8a6126', '#f7f1e3', '#2c6e5d', '#fbeec4'] };
export const theme = () => document.documentElement.dataset.theme || 'classic';
export const confettiColors = () => CONFETTI[theme()] || ['#ffd24a', '#ff6b6b', '#4dd4ac', '#6c8cff', '#ff8be0', '#ffffff'];
// A colour of the look for things that are painted on a canvas
export const cssVar = (name, def) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || def;
let worn = '';
export function applyTheme(id = 'classic') {
  if (worn === id) return; worn = id;
  document.documentElement.dataset.theme = id;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssVar('--bg', '#0f1424');
}
