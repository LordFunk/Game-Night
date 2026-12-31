// "Picture of the night": podium, awards and the best drawings in one image to share.
import { html, useState, useEffect, unitOf, AWARDS, tt, fmtPts, getLang } from './lib.js';
import { theme, confettiColors } from './themes.js';
import { DUEL } from './finale.js';
const W = 1080, FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Color Emoji",sans-serif';
const load = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
// The picture wears the look of the evening
const PLAIN = { font: '', disp: '', soft: '#aab3d8', light: '#dfe4ff', head: '#b9b2ff', gold: '#ffd24a', white: '#fff', box: '#ffffff14', bg: ['#352a7a', '#141a38', '#5a1f5c'], round: 1 };
const LOOK = {
  gatsby: { font: 'Josefin,', disp: 'Limelight,Josefin,', load: ['400 60px Limelight', '600 30px Josefin', '700 30px Josefin'], soft: '#a5b3a8', light: '#f8efd8', head: '#e2bd6d', gold: '#e9c87c', white: '#fbeec4', box: '#070b0bcc', line: '#d3aa57', bg: ['#1d3a33', '#0c1816', '#070b0b'], round: 0, back: deco },
  expedition: { font: '', disp: '', dw: 800, soft: '#b9c7e6', light: '#fff', head: '#ffd98a', gold: '#ffd98a', white: '#fff', box: '#070d20cc', bg: ['#0a1330', '#2b4c8c', '#162c5a'], round: 1, back: peak },
  tux: { font: 'Jost,', disp: 'Jost,', dw: 700, load: ['600 30px Jost', '700 60px Jost'], soft: '#a9b7d2', light: '#f4ecdb', head: '#d9b56b', gold: '#e2c07a', white: '#f4ecdb', box: '#0a142bdd', line: '#d9b56b88', bg: ['#213a68', '#13244a', '#0a142b'], round: 0, back: beams },
  seventies: { font: 'Jost,', disp: 'Shrikhand,Jost,', load: ['400 60px Shrikhand', '600 30px Jost', '700 30px Jost'], soft: '#e0bf9d', light: '#fff3d9', head: '#eeb04a', gold: '#f3bd5c', white: '#fff3d9', box: '#36110ee6', line: '#ecd3a066', bg: ['#4f1c18', '#4f1c18', '#36110e'], round: 1, back: arch },
  steampunk: { font: 'Digits,Playfair,', disp: 'Abril,Playfair,', load: ['400 60px Abril', '600 30px Digits', '600 30px Playfair', '700 30px Playfair'], soft: '#c3a67a', light: '#f6e6c2', head: '#e3b661', gold: '#e3b661', white: '#f6e6c2', box: '#150c06e0', line: '#b9822f', bg: ['#2b1b10', '#1b120c', '#120a05'], round: 0.4, back: photo('/themes/steampunk-bg.jpg', '#150c06', '#c98f3a') },
  cyberpunk: { font: 'Chakra,', disp: 'Chakra,', dw: 700, load: ['600 30px Chakra', '700 60px Chakra'], soft: '#93b0b8', light: '#f2fbfb', head: '#2ad4c2', gold: '#2ad4c2', white: '#f2fbfb', box: '#05080eee', line: '#2ad4c299', bg: ['#060b13', '#060b13', '#04070d'], round: 0, back: photo('/themes/cyberpunk-bg.jpg', '#04070d', '#2ad4c2') },
  grid: { font: 'Oxanium,', disp: 'Oxanium,', dw: 700, load: ['600 30px Oxanium', '700 60px Oxanium'], soft: '#8fbccd', light: '#dff6ff', head: '#8fe9ff', gold: '#8fe9ff', white: '#fff', box: '#02101aee', line: '#8fe9ff88', bg: ['#01060c', '#03111c', '#01060c'], round: 0, back: lines },
};
// Backgrounds: g = canvas, W × H = size, cy = middle of the winner
const CY = 345, box2 = (g, H, c) => { g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(20, 20, W - 40, H - 40); };
const fadeTo = (g, H, a, b, c0, c1) => { const f = g.createLinearGradient(0, a, 0, b); f.addColorStop(0, c0); f.addColorStop(1, c1); g.fillStyle = f; g.fillRect(0, a, W, H); };
function deco(g, H) {   // rays from the winner, a double gold frame around everything
  const G = g.createLinearGradient(0, 0, W, 0); G.addColorStop(0, '#8a6126'); G.addColorStop(0.5, '#fbeec4'); G.addColorStop(1, '#8a6126');
  g.save(); g.globalAlpha = 0.3; g.strokeStyle = '#d3aa57'; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.lineWidth = i % 2 ? 1.5 : 4; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 190, CY + Math.sin(a) * 190); g.lineTo(W / 2 + Math.cos(a) * 1900, CY + Math.sin(a) * 1900); g.stroke(); } g.restore();
  fadeTo(g, H, 420, 900, '#0c181600', '#0a1312');
  g.strokeStyle = G; g.lineWidth = 8; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68);
}
function peak(g, H) {   // the mountain behind the winner, as at the end of the trail
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + (i * 37 % 60) / 100; g.fillStyle = '#fff'; g.beginPath(); g.arc((i * 397) % W, (i * 211) % 520, 1 + i % 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  const hill = (c, P) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  hill('#34559a', [[-60, 900], [250, 520], [330, 560], [540, 170], [740, 540], [800, 500], [1140, 900]]); hill('#f4f7ff', [[540, 170], [470, 300], [520, 280], [560, 315], [612, 302]]); hill('#22407a', [[0, 820], [300, 740], [620, 830], [900, 750], [W, 800], [W, 1000], [0, 1000]]);
  fadeTo(g, H, 620, 1000, '#0d1b3c00', '#0d1b3c'); g.fillStyle = '#0d1b3c'; g.fillRect(0, 1000, W, H - 1000);
}
function beams(g, H) {
  for (const [x, w, a] of [[-160, 90, 0.42], [150, 80, 0.2], [420, 70, 0.06], [660, 70, -0.06], [930, 80, -0.2], [1240, 90, -0.42]]) { const f = g.createLinearGradient(0, 0, 0, 1000); f.addColorStop(0, '#dfe8ff2e'); f.addColorStop(1, '#dfe8ff00'); g.fillStyle = f; g.beginPath(); g.moveTo(x - w / 3, 0); g.lineTo(x + w / 3, 0); g.lineTo(x + a * 1000 + w * 1.6, 1000); g.lineTo(x + a * 1000 - w * 1.6, 1000); g.fill(); }
  g.fillStyle = '#d9b56b'; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
}
function arch(g, H) {
  ['#d5582a', '#e39c30', '#ecd3a0', '#25827b', '#155a60'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 45; g.beginPath(); g.moveTo(W / 2 - 440 + i * 44, 760); g.arc(W / 2, 668, 440 - i * 44, Math.PI, 0); g.lineTo(W / 2 + 440 - i * 44, 760); g.stroke(); });
  fadeTo(g, H, 480, 760, '#4f1c1800', '#4f1c18');
}
function photo(src, dark, line) { return async (g, H) => { const im = await load(src); if (im) { const h = 1000, w = im.width * h / im.height; g.drawImage(im, (W - w) / 2, 0, w, h); g.fillStyle = dark + '99'; g.fillRect(0, 0, W, h); fadeTo(g, H, 500, 980, dark + '00', dark); } box2(g, H, line); }; }
function lines(g, H) {
  const y0 = 560; g.save(); g.strokeStyle = '#8fe9ff'; g.lineWidth = 2; g.globalAlpha = 0.35;
  for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 60, y0); g.lineTo(W / 2 + i * 420, y0 + 620); g.stroke(); } for (let k = 0; k < 12; k++) { const y = y0 + 620 * (k / 12) ** 2; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.restore();
  const s = g.createRadialGradient(W / 2, y0, 0, W / 2, y0, 620); s.addColorStop(0, '#5fd0f055'); s.addColorStop(1, '#5fd0f000'); g.save(); g.translate(0, y0 * 0.7); g.scale(1, 0.3); g.fillStyle = s; g.fillRect(0, y0 - 620, W, 1240); g.restore();
  fadeTo(g, H, 620, 1000, '#01060c00', '#01060c'); box2(g, H, '#a5edff');
}

export async function drawSouvenir(cv, v, players) {
  const K = LOOK[theme()] || PLAIN; if (K.load) await Promise.all(K.load.map(f => document.fonts.load(f, 'Aäö0ő').catch(() => {})));
  const people = Object.fromEntries(players.map(p => [p.id, p])), look = r => ({ ...people[r.id], ...r, emoji: r.emoji ?? people[r.id]?.emoji });
  const rows = v.rows.map(look), top = rows.filter(r => r.rank <= 3).slice(0, 6), rest = rows.filter(r => !top.includes(r)).slice(0, 14), awards = v.awards.slice(0, 6), texts = v.texts.slice(0, 2);
  const photos = new Map(await Promise.all([...new Set([...top.map(r => r.photo), ...awards.flatMap(a => a.ids.map(id => people[id]?.photo))].filter(Boolean))].map(async u => [u, await load(u)])));
  const drawings = (await Promise.all(v.drawings.map(async d => ({ ...d, img: await load(d.image) })))).filter(d => d.img);
  const g = cv.getContext('2d');
  const paint = dry => {   // first pass measures the height, second pass paints
    let y = K.back ? 104 : 70;
    const text = (t, x, yy, size, { color = K.white, weight = 800, big = false, align = 'left', max = W - 120 } = {}) => { if (dry) return; let s = size; do { g.font = big && K.disp ? `${K.dw || 400} ${s}px ${K.disp}${FONT}` : `${weight} ${s}px ${K.font}${FONT}`; s -= 2; } while (g.measureText(t).width > max && s > 14); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, yy); };
    const box = (x, yy, w, h, r, fill) => { if (dry) return; g.beginPath(); g.roundRect(x, yy, w, h, r * K.round); g.fillStyle = fill; g.fill(); if (K.line && fill === K.box) { g.strokeStyle = K.line; g.lineWidth = 2; g.stroke(); } };
    const face = (p, x, yy, d) => { if (dry || !p) return; g.save(); g.beginPath(); g.arc(x, yy, d / 2, 0, 7); g.closePath(); g.fillStyle = p.color || '#4b5fd6'; g.fill(); if (K.back) { g.fillStyle = '#2e302a77'; g.fill(); } g.clip(); const im = photos.get(p.photo); if (im) { const k = Math.max(d / im.width, d / im.height); g.drawImage(im, x - im.width * k / 2, yy - im.height * k / 2, im.width * k, im.height * k); } g.restore(); if (!im0(p)) text(p.emoji || String(p.name || '?').trim().slice(0, 1).toUpperCase(), x, yy + d * 0.03, d * (p.emoji ? 0.56 : 0.44), { align: 'center' }); };
    const im0 = p => photos.get(p.photo);
    const head = t => { y += 34; text(t, 60, y, 34, { color: K.head, big: true }); y += 38; };
    text('GAME NIGHT', W / 2, y, 84, { align: 'center', weight: 900, big: true, color: K.back ? K.gold : '#fff' }); y += 66;
    const day = new Date(v.date || Date.now()).toLocaleDateString({ en: 'en-GB', de: 'de-DE', sv: 'sv-SE' }[getLang()], { day: 'numeric', month: 'long', year: 'numeric' });
    text(/^Game night \d{4}/.test(v.name) ? day : `${v.name} · ${day}`, W / 2, y, 32, { align: 'center', color: K.soft, weight: 600 }); y += 50;
    // podium: winner(s) large, then the others
    const first = top.filter(r => r.rank === 1), next = top.filter(r => r.rank > 1), D = first.length > 2 ? 170 : 250;
    first.forEach((r, i) => { const x = W / 2 + (i - (first.length - 1) / 2) * Math.min(340, 940 / first.length); if (!dry) { g.beginPath(); g.arc(x, y + D / 2 + 34, D / 2 + 10, 0, 7); g.fillStyle = K.gold; g.fill(); } face(r, x, y + D / 2 + 34, D); text('🏆', x + D * 0.38, y + 46, 76, { align: 'center' }); text(r.name, x, y + D + 84, 54, { align: 'center', big: true, color: K.gold, max: 900 / first.length }); text(v.crown ? `👑 ${DUEL()}: ${v.crown}` : next.concat(rest).some(o => o.lasted !== undefined) ? tt('Last one standing!') : `${fmtPts(r.score)} ${tt('points')}`, x, y + D + 132, 32, { align: 'center', weight: 600, color: K.light }); });
    y += D + 176;
    next.forEach((r, i) => { const w = 940 / next.length, x = 70 + w * (i + 0.5); face(r, x, y + 70, 130); text(r.rank === 2 ? '🥈' : '🥉', x + 56, y + 24, 50, { align: 'center' }); text(r.name, x, y + 164, 38, { align: 'center', max: w - 20 }); text(r.lasted !== undefined ? '' : `${fmtPts(r.score)}`, x, y + 204, 28, { align: 'center', weight: 600, color: K.soft }); });
    if (next.length) y += 240;
    if (rest.length) { rest.forEach((r, i) => { const x = i % 2 ? 560 : 60, yy = y + Math.floor(i / 2) * 46 + 24; text(`${r.rank}.  ${r.name}`, x, yy, 27, { weight: 600, color: K.light, max: 360 }); text(r.lasted !== undefined ? '' : fmtPts(r.score), x + 455, yy, 27, { align: 'right', color: K.soft }); }); y += Math.ceil(rest.length / 2) * 46 + 16; }
    if (awards.length) { head(tt('Awards')); awards.forEach((a, i) => { const x = i % 2 ? 550 : 60, yy = y + Math.floor(i / 2) * 128, A = AWARDS[a.key] || {}; box(x, yy, 470, 114, 20, K.box); text(A.icon || '🏅', x + 54, yy + 60, 60, { align: 'center' }); text(tt(A.title), x + 104, yy + 34, 27, { color: K.gold, max: 350 }); text(a.ids.map(id => people[id]?.name).filter(Boolean).join(' & '), x + 104, yy + 67, 30, { max: 350 }); text(`${a.value} ${unitOf(a)}`, x + 104, yy + 95, 20, { weight: 500, color: K.soft, max: 350 }); }); y += Math.ceil(awards.length / 2) * 128 + 4; }
    if (drawings.length) { head(tt('The best drawings')); const w = Math.min(420, (960 - 24 * (drawings.length - 1)) / drawings.length), x0 = W / 2 - (w * drawings.length + 24 * (drawings.length - 1)) / 2; drawings.forEach((d, i) => { const x = x0 + i * (w + 24); box(x, y, w, w, 18, '#fff'); if (!dry) { g.save(); g.beginPath(); g.roundRect(x, y, w, w, 18); g.clip(); g.drawImage(d.img, x, y, w, w); g.restore(); } text(d.name, x + w / 2, y + w + 28, 28, { align: 'center', max: w }); text(d.prompt || '', x + w / 2, y + w + 60, 21, { align: 'center', weight: 500, color: K.soft, max: w }); }); y += w + 84; }
    if (texts.length) { head(tt('The funniest answers')); texts.forEach(d => { box(60, y, 960, 112, 20, K.box); text(d.prompt || '', 88, y + 32, 23, { weight: 500, color: K.soft, max: 900 }); text(`“${d.text}”  – ${d.name}`, 88, y + 74, 32, { max: 900 }); y += 126; }); }
    return y + 40;
  };
  const H = Math.max(1080, Math.ceil(paint(true))); cv.width = W; cv.height = H;
  const bg = g.createLinearGradient(0, 0, W, H); K.bg.forEach((c, i) => bg.addColorStop(i / 2, c)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (K.back) await K.back(g, H);
  const C = confettiColors().slice(0, 5);
  if (!K.back) for (let i = 0; i < 90; i++) { const a = Math.sin(i * 127.1) * 43758.5453, b = Math.sin(i * 311.7) * 24634.6345, x = (a - Math.floor(a)) * W, yy = (b - Math.floor(b)) * Math.min(H, 720); g.save(); g.translate(x, yy); g.rotate(i); g.globalAlpha = 0.55; g.fillStyle = C[i % 5]; g.fillRect(-6, -10, 12, 20); g.restore(); }
  paint(false);
}

export function SouvenirCard({ s }) {
  const v = s.final?.souvenir, [url, setUrl] = useState(''), [err, setErr] = useState(false);
  useEffect(() => { if (!v) { setUrl(''); return; } let dead = false, u = ''; (async () => { try { const cv = document.createElement('canvas'); await drawSouvenir(cv, v, s.players); cv.toBlob(b => { if (dead || !b) return; u = URL.createObjectURL(b); setUrl(u); }, 'image/jpeg', 0.9); } catch { setErr(true); } })(); return () => { dead = true; if (u) URL.revokeObjectURL(u); }; }, [!!v, getLang(), s.settings?.theme]);
  if (!v || err) return null;
  const name = 'game-night-' + new Date(v.date || Date.now()).toISOString().slice(0, 10) + '.jpg';
  return html`<div class="card center"><h3>📸 Picture of the night</h3>${url ? html`<img src=${url} class="souvenir" alt="" /><a class="btn block mt" style="width:100%" href=${url} download=${name}>⬇ Save the picture</a><p class="small muted mt">iPhone: press and hold the picture, then save it. Now share it in your group chat!</p>` : html`<p class="muted">Painting…</p>`}</div>`;
}
