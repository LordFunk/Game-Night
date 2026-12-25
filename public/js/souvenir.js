// "Picture of the night": podium, awards and the best drawings in one image to share.
import { html, useState, useEffect, AWARDS, tt, fmtPts, getLang } from './lib.js';
import { theme, confettiColors } from './themes.js';
// The picture wears the look of the evening
const PLAIN = { font: '', disp: '', soft: '#aab3d8', light: '#dfe4ff', head: '#b9b2ff', gold: '#ffd24a', white: '#fff', box: '#ffffff14', bg: ['#352a7a', '#141a38', '#5a1f5c'], round: 1 };
const LOOK = { gatsby: { font: 'Josefin,', disp: 'Limelight,Josefin,', soft: '#a5b3a8', light: '#f8efd8', head: '#e2bd6d', gold: '#e9c87c', white: '#fbeec4', box: '#070b0bcc', bg: ['#1d3a33', '#0c1816', '#070b0b'], round: 0, frame: true } };
const W = 1080, FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Color Emoji",sans-serif';
const load = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export async function drawSouvenir(cv, v, players) {
  const K = LOOK[theme()] || PLAIN; if (K.font) await Promise.all(['400 60px Limelight', '600 30px Josefin', '700 30px Josefin'].map(f => document.fonts.load(f, 'Aäö0').catch(() => {})));
  const people = Object.fromEntries(players.map(p => [p.id, p])), look = r => ({ ...people[r.id], ...r, emoji: r.emoji ?? people[r.id]?.emoji });
  const rows = v.rows.map(look), top = rows.filter(r => r.rank <= 3).slice(0, 6), rest = rows.filter(r => !top.includes(r)).slice(0, 14), awards = v.awards.slice(0, 6), texts = v.texts.slice(0, 2);
  const photos = new Map(await Promise.all([...new Set([...top.map(r => r.photo), ...awards.flatMap(a => a.ids.map(id => people[id]?.photo))].filter(Boolean))].map(async u => [u, await load(u)])));
  const drawings = (await Promise.all(v.drawings.map(async d => ({ ...d, img: await load(d.image) })))).filter(d => d.img);
  const g = cv.getContext('2d');
  const paint = dry => {   // first pass measures the height, second pass paints
    let y = K.frame ? 104 : 70;
    const text = (t, x, yy, size, { color = K.white, weight = 800, big = false, align = 'left', max = W - 120 } = {}) => { if (dry) return; let s = size; do { g.font = big && K.disp ? `400 ${s}px ${K.disp}${FONT}` : `${weight} ${s}px ${K.font}${FONT}`; s -= 2; } while (g.measureText(t).width > max && s > 14); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, yy); };
    const box = (x, yy, w, h, r, fill) => { if (dry) return; g.beginPath(); g.roundRect(x, yy, w, h, r * K.round); g.fillStyle = fill; g.fill(); if (K.frame && fill === K.box) { g.strokeStyle = '#d3aa57'; g.lineWidth = 2; g.stroke(); } };
    const face = (p, x, yy, d) => { if (dry || !p) return; g.save(); g.beginPath(); g.arc(x, yy, d / 2, 0, 7); g.closePath(); g.fillStyle = p.color || '#4b5fd6'; g.fill(); if (K.frame) { g.fillStyle = '#2e302a88'; g.fill(); } g.clip(); const im = photos.get(p.photo); if (im) { const k = Math.max(d / im.width, d / im.height); g.drawImage(im, x - im.width * k / 2, yy - im.height * k / 2, im.width * k, im.height * k); } g.restore(); if (!im0(p)) text(p.emoji || String(p.name || '?').trim().slice(0, 1).toUpperCase(), x, yy + d * 0.03, d * (p.emoji ? 0.56 : 0.44), { align: 'center' }); };
    const im0 = p => photos.get(p.photo);
    const head = t => { y += 34; text(t, 60, y, 34, { color: K.head, big: true }); y += 38; };
    text('GAME NIGHT', W / 2, y, 84, { align: 'center', weight: 900, big: true, color: K.frame ? K.gold : '#fff' }); y += 66;
    const day = new Date(v.date || Date.now()).toLocaleDateString({ en: 'en-GB', de: 'de-DE', sv: 'sv-SE' }[getLang()], { day: 'numeric', month: 'long', year: 'numeric' });
    text(/^Game night \d{4}/.test(v.name) ? day : `${v.name} · ${day}`, W / 2, y, 32, { align: 'center', color: K.soft, weight: 600 }); y += 50;
    // podium: winner(s) large, then the others
    const first = top.filter(r => r.rank === 1), next = top.filter(r => r.rank > 1), D = first.length > 2 ? 170 : 250;
    first.forEach((r, i) => { const x = W / 2 + (i - (first.length - 1) / 2) * Math.min(340, 940 / first.length); if (!dry) { g.beginPath(); g.arc(x, y + D / 2 + 34, D / 2 + 10, 0, 7); g.fillStyle = K.gold; g.fill(); } face(r, x, y + D / 2 + 34, D); text('🏆', x + D * 0.38, y + 46, 76, { align: 'center' }); text(r.name, x, y + D + 84, 54, { align: 'center', big: true, color: K.gold, max: 900 / first.length }); text(`${fmtPts(r.score)} ${tt('points')}`, x, y + D + 132, 32, { align: 'center', weight: 600, color: K.light }); });
    y += D + 176;
    next.forEach((r, i) => { const w = 940 / next.length, x = 70 + w * (i + 0.5); face(r, x, y + 70, 130); text(r.rank === 2 ? '🥈' : '🥉', x + 56, y + 24, 50, { align: 'center' }); text(r.name, x, y + 164, 38, { align: 'center', max: w - 20 }); text(`${fmtPts(r.score)}`, x, y + 204, 28, { align: 'center', weight: 600, color: K.soft }); });
    if (next.length) y += 240;
    if (rest.length) { rest.forEach((r, i) => { const x = i % 2 ? 560 : 60, yy = y + Math.floor(i / 2) * 46 + 24; text(`${r.rank}.  ${r.name}`, x, yy, 27, { weight: 600, color: K.light, max: 360 }); text(fmtPts(r.score), x + 455, yy, 27, { align: 'right', color: K.soft }); }); y += Math.ceil(rest.length / 2) * 46 + 16; }
    if (awards.length) { head(tt('Awards')); awards.forEach((a, i) => { const x = i % 2 ? 550 : 60, yy = y + Math.floor(i / 2) * 128, A = AWARDS[a.key] || {}; box(x, yy, 470, 114, 20, K.box); text(A.icon || '🏅', x + 54, yy + 60, 60, { align: 'center' }); text(tt(A.title), x + 104, yy + 34, 27, { color: K.gold, max: 350 }); text(a.ids.map(id => people[id]?.name).filter(Boolean).join(' & '), x + 104, yy + 67, 30, { max: 350 }); text(`${a.value} ${tt(A.unit)}`, x + 104, yy + 95, 20, { weight: 500, color: K.soft, max: 350 }); }); y += Math.ceil(awards.length / 2) * 128 + 4; }
    if (drawings.length) { head(tt('The best drawings')); const w = Math.min(420, (960 - 24 * (drawings.length - 1)) / drawings.length), x0 = W / 2 - (w * drawings.length + 24 * (drawings.length - 1)) / 2; drawings.forEach((d, i) => { const x = x0 + i * (w + 24); box(x, y, w, w, 18, '#fff'); if (!dry) { g.save(); g.beginPath(); g.roundRect(x, y, w, w, 18); g.clip(); g.drawImage(d.img, x, y, w, w); g.restore(); } text(d.name, x + w / 2, y + w + 28, 28, { align: 'center', max: w }); text(d.prompt || '', x + w / 2, y + w + 60, 21, { align: 'center', weight: 500, color: K.soft, max: w }); }); y += w + 84; }
    if (texts.length) { head(tt('The funniest answers')); texts.forEach(d => { box(60, y, 960, 112, 20, K.box); text(d.prompt || '', 88, y + 32, 23, { weight: 500, color: K.soft, max: 900 }); text(`“${d.text}”  – ${d.name}`, 88, y + 74, 32, { max: 900 }); y += 126; }); }
    return y + 40;
  };
  const H = Math.max(1080, Math.ceil(paint(true))); cv.width = W; cv.height = H;
  const bg = g.createLinearGradient(0, 0, W, H); K.bg.forEach((c, i) => bg.addColorStop(i / 2, c)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (K.frame) {   // rays from the winner, a double gold frame around everything
    const G = g.createLinearGradient(0, 0, W, 0); G.addColorStop(0, '#8a6126'); G.addColorStop(0.5, '#fbeec4'); G.addColorStop(1, '#8a6126');
    g.save(); g.globalAlpha = 0.3; g.strokeStyle = '#d3aa57'; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.lineWidth = i % 2 ? 1.5 : 4; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 190, 345 + Math.sin(a) * 190); g.lineTo(W / 2 + Math.cos(a) * 1900, 345 + Math.sin(a) * 1900); g.stroke(); } g.restore();
    const fade = g.createLinearGradient(0, 420, 0, 900); fade.addColorStop(0, '#0c181600'); fade.addColorStop(1, '#0a1312'); g.fillStyle = fade; g.fillRect(0, 420, W, H);
    g.strokeStyle = G; g.lineWidth = 8; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68);
  }
  const C = confettiColors().slice(0, 5);
  if (!K.frame) for (let i = 0; i < 90; i++) { const a = Math.sin(i * 127.1) * 43758.5453, b = Math.sin(i * 311.7) * 24634.6345, x = (a - Math.floor(a)) * W, yy = (b - Math.floor(b)) * Math.min(H, 720); g.save(); g.translate(x, yy); g.rotate(i); g.globalAlpha = 0.55; g.fillStyle = C[i % 5]; g.fillRect(-6, -10, 12, 20); g.restore(); }
  paint(false);
}

export function SouvenirCard({ s }) {
  const v = s.final?.souvenir, [url, setUrl] = useState(''), [err, setErr] = useState(false);
  useEffect(() => { if (!v) { setUrl(''); return; } let dead = false, u = ''; (async () => { try { const cv = document.createElement('canvas'); await drawSouvenir(cv, v, s.players); cv.toBlob(b => { if (dead || !b) return; u = URL.createObjectURL(b); setUrl(u); }, 'image/jpeg', 0.9); } catch { setErr(true); } })(); return () => { dead = true; if (u) URL.revokeObjectURL(u); }; }, [!!v, getLang()]);
  if (!v || err) return null;
  const name = 'game-night-' + new Date(v.date || Date.now()).toISOString().slice(0, 10) + '.jpg';
  return html`<div class="card center"><h3>📸 Picture of the night</h3>${url ? html`<img src=${url} class="souvenir" alt="" /><a class="btn block mt" style="width:100%" href=${url} download=${name}>⬇ Save the picture</a><p class="small muted mt">iPhone: press and hold the picture, then save it. Now share it in your group chat!</p>` : html`<p class="muted">Painting…</p>`}</div>`;
}
