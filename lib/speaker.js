// Which screen plays the sound? A TV, as soon as one is there; otherwise only the laptop. Everybody else stays quiet, so nothing is heard twice.
// screens = [{ role, stage, local }] in the order in which they connected. stage = the picture inside the host page, local = on the laptop that runs the game.
const last = list => list.slice(-1);
function speakers(screens) {
  const tvs = screens.filter(s => s.role === 'display' && !s.stage), far = tvs.filter(s => !s.local); if (far.length) return far;   // every real TV, also two of them
  if (tvs.length) return last(tvs);   // the TV window of the laptop (for a TV on a cable): only the newest one
  const pictures = screens.filter(s => s.role === 'display'); if (pictures.length) return last(pictures);
  const hosts = screens.filter(s => s.role === 'host'), here = hosts.filter(s => s.local); return last(here.length ? here : hosts);
}
// Does this page run on the laptop itself? It may use localhost or its own address in the Wi-Fi.
const plain = ip => String(ip || '').replace(/^::ffff:/, '');
function isLocal(ip, nets = {}) { const a = plain(ip); return a === '::1' || a.startsWith('127.') || Object.values(nets).flat().some(n => n && plain(n.address) === a); }
module.exports = { speakers, isLocal };
