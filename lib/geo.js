// Pin it on the map: distances and points.
const rad = d => d * Math.PI / 180;
function km(a, b) { const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
// up to this many km = 10, 9, 8 … 1 points; the map of Europe is stricter
const STEPS = { W: [150, 300, 500, 750, 1000, 1500, 2000, 3000, 4000, 5500], E: [50, 100, 175, 250, 350, 500, 700, 900, 1200, 1600] };
const pointsFor = (d, scope) => { const i = STEPS[scope === 'E' ? 'E' : 'W'].findIndex(x => d <= x); return i < 0 ? 0 : 10 - i; };
module.exports = { km, pointsFor, STEPS };
