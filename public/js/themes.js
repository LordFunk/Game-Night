// The looks of the game. The host picks one before the evening; the TV and all phones wear it, the host page always stays plain.
// A look = one entry here + public/themes/<id>.css (+ the id in lib/themes.js).
export const THEMES = [
  { id: 'expedition', name: 'Expedition', about: 'The trail, the mountain and all of you' },
  { id: 'tux', name: 'Quiz show in a tux', about: 'Midnight blue, cream and spotlights' },
  { id: 'gatsby', name: '1920s', about: 'Black, gold and pearls' },
  { id: 'seventies', name: 'Seventies', about: 'TV show with a rainbow arch' },
  { id: 'steampunk', name: 'Steampunk', about: 'Brass, gears and a pressure gauge' },
  { id: 'cyberpunk', name: 'Cyberpunk', about: 'Neon signs in the rain' },
  { id: 'grid', name: 'Light grid', about: 'Glowing lines in the dark' },
  { id: 'classic', name: 'Classic', about: 'The look from before' }
];
const CONFETTI = { gatsby: ['#fbeec4', '#d3aa57', '#8a6126', '#f7f1e3', '#2c6e5d', '#fbeec4'], expedition: ['#e5484d', '#3e63dd', '#f5b324', '#30a46c', '#fff6e2', '#ffd98a'], tux: ['#f4ecdb', '#d9b56b', '#5f9db3', '#b5626f', '#7fa67c', '#f4ecdb'], seventies: ['#cf5429', '#e0992f', '#ecd3a0', '#25827b', '#125a60', '#fff3d9'], steampunk: ['#f1cf86', '#b9822f', '#e59a68', '#7a4e17', '#efdfba', '#2f8a72'], cyberpunk: ['#2ad4c2', '#e8445e', '#f0c465', '#a5dc62', '#ffffff', '#2ad4c2'], grid: ['#ffffff', '#8fe9ff', '#4bb7d8', '#cdf3ff', '#2a7c9f', '#ffffff'] };
// These share one frame (themes/kit.css) and differ in shapes, letters, background and clock
export const KIT = ['expedition', 'tux', 'seventies', 'steampunk', 'cyberpunk', 'grid'];
export const theme = () => document.documentElement.dataset.theme || 'classic';
export const confettiColors = () => CONFETTI[theme()] || ['#ffd24a', '#ff6b6b', '#4dd4ac', '#6c8cff', '#ff8be0', '#ffffff'];
// A colour of the look for things that are painted on a canvas
export const cssVar = (name, def) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || def;
let worn = '';
export function applyTheme(id = 'classic') {
  if (worn === id) return; worn = id;
  document.documentElement.dataset.theme = id; if (KIT.includes(id)) document.documentElement.dataset.kit = ''; else delete document.documentElement.dataset.kit;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssVar('--bg', '#0f1424');
}
