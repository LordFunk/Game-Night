'use strict';
// Looks at every game on a TV and on a phone, like a very patient person: is the question squeezed, does anything stick out, did a page break?
//   node tools/check-screens.js [look] [language] [folder for the pictures]      only some games: ONLY=gk,draw      without a TV: LAPTOP=1
// Needs Playwright (npm i --no-save playwright && npx playwright install chromium). Without it the check says so and stops.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), WebSocket = require('ws');
let chromium; for (const m of ['playwright', '/opt/npm-tools/node_modules/playwright']) { try { ({ chromium } = require(m)); break; } catch { /* next */ } }
if (!chromium) { console.log('Playwright is not installed, so the screens were not checked.'); process.exit(process.env.CI ? 1 : 0); }
const [, , LOOK = 'gatsby', LANG = 'en', OUT = ''] = process.argv, ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-screens-')), PORT = 4300 + Math.floor(Math.random() * 500);
const { GAMES } = require('../lib/seed'), SKIP = new Set(['game-flyover', 'game-spotify', 'game-blur']);   // old, needs an account, needs the internet
const wait = ms => new Promise(r => setTimeout(r, ms)), problems = [];
// A silent little song, so that the music quizzes can be looked at, too.
function wav(file, sec) { const n = 8000 * sec, b = Buffer.alloc(44 + n, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b); }

// Runs inside the page. Everything that can be measured without taste.
function measure(role) {
  const bad = [], W = innerWidth, H = innerHeight, seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05; }, name = e => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 2).join('.')} "${e.textContent.trim().slice(0, 40)}"`;
  if (document.documentElement.scrollWidth > W + 1) bad.push('the page is wider than the screen');
  if (!document.body.innerText.trim()) bad.push('the page is empty');
  if (role === 'tv') {
    for (const e of document.querySelectorAll('.tv-prompt,.tv-title,.tv-sub,.tv-task,.tv-opts>div')) { if (!seen(e)) continue; const r = e.getBoundingClientRect();
      if (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2) bad.push('outside the TV: ' + name(e));
      if (e.scrollHeight > e.clientHeight + parseFloat(getComputedStyle(e).fontSize) * 0.6 && e.clientHeight) bad.push('the text does not fit in its box: ' + name(e));
      if (e.matches('.tv-prompt') && parseFloat(getComputedStyle(e).fontSize) < H * 0.02) bad.push('too small to read: ' + name(e)); }
    const q = document.querySelector('.tv-prompt'); if (q && seen(q) && q.textContent.trim().length > 12 && q.getBoundingClientRect().width < W * 0.12) bad.push('squeezed question: ' + name(q));
    const boxes = [...document.querySelectorAll('.std>.tv-prompt,.std>.tv-task,.std>.tv-opts,.std>.tv-title')].filter(seen).map(e => [e, e.getBoundingClientRect()]);
    boxes.forEach(([a, x], i) => boxes.slice(i + 1).forEach(([b, y]) => { const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 8 && h > 8) bad.push(`on top of each other: ${name(a)} / ${name(b)}`); }));
  } else for (const e of document.querySelectorAll('button,h2,.card')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); if (r.left < -2 || r.right > W + 2) bad.push('outside the phone: ' + name(e)); }
  return bad;
}
(async () => {
  for (const f of ['Music quiz/Band - Some Song.wav', 'Reverse music quiz/Band - Other Song.wav']) wav(path.join(DIR, 'Songs', f), 90);
  const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT, DATA_DIR: path.join(DIR, 'data'), SONGS_DIR: path.join(DIR, 'Songs'), NO_PICTURES: '1', NO_READING: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
  const end = code => { srv.once('exit', () => { try { fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* only a temporary folder */ } process.exit(code); }); srv.kill('SIGKILL'); }; setTimeout(() => { console.log('The check took too long.'); end(1); }, 14 * 60000).unref();
  let ws; for (let i = 0; i < 40 && !ws; i++) { await wait(500); ws = await new Promise(r => { const w = new WebSocket('ws://127.0.0.1:' + PORT); w.on('open', () => r(w)); w.on('error', () => r(null)); }); }
  if (!ws) { console.log('The server did not start.'); end(1); }
  let id = 0, S = null; const open = new Map(); ws.on('message', m => { m = JSON.parse(m); if (m.type === 'res') { open.get(m.id)?.(m); open.delete(m.id); } if (m.type === 'state') S = m.state; });
  const rpc = (op, args = {}) => new Promise(r => { open.set(++id, r); ws.send(JSON.stringify({ type: 'rpc', id, op, args })); });
  ws.send(JSON.stringify({ type: 'hello', role: 'host' })); await wait(3500); await rpc('settings.set', { welcomeOff: true, narrator: 'off', theme: LOOK, lang: LANG, changeGraceSec: 0, reactions: false, wifi: { name: 'My home network', pass: 'only-a-test' } });
  const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }); let where = 'start';
  const page = async (w, h, v) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => problems.push(`${where} · ${v}: ${e.message} ${(String(e.stack).match(/\/js\/[\w-]+\.js:\d+:\d+/) || [''])[0]}`)); await p.goto(`http://127.0.0.1:${PORT}/?view=${v}`); return p; };
  // LAPTOP=1: no TV, the picture is on the host page of the laptop
  let tv; if (!process.env.LAPTOP) tv = await page(1280, 720, 'display'); else { const h = await page(1366, 768, 'host'); await wait(3000); const f = () => h.frames().find(x => /view=display/.test(x.url())); if (!f()) { console.log('The laptop does not show the picture.'); end(1); } tv = { evaluate: (...a) => f().evaluate(...a), screenshot: o => h.screenshot(o) }; }
  const ph = await page(360, 640, 'join'); await ph.locator('input:not(#kb):visible').first().fill('Nina'); await ph.keyboard.press('Enter'); await rpc('bots.add', { count: 7 }); await wait(9000);
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const check = async what => { for (const [p, r] of [[tv, 'tv'], [ph, 'phone']]) { let bad = await p.evaluate(measure, r); if (bad.length) { await wait(900); bad = await p.evaluate(measure, r); } for (const x of new Set(bad)) problems.push(`${where} · ${what} · ${r}: ${x}`); if (OUT) await p.screenshot({ path: path.join(OUT, `${where.replace(/\W/g, '')}-${what}-${r}.jpg`), quality: 60, type: 'jpeg' }); } };
  await check('lobby');
  for (const g of GAMES.filter(x => !SKIP.has(x.id) && (!process.env.ONLY || process.env.ONLY.split(',').includes(x.id.slice(5))))) {
    where = g.id.slice(5); if (S.phase !== 'lobby') { await rpc('evening.stop'); await rpc('game.new', { keepPlayers: true }); await wait(300); }
    const st = await rpc('evening.start', { gameIds: [g.id] }); if (!st.ok) { problems.push(`${where}: does not start: ${st.error}`); continue; }
    await wait(1500); await check('intro'); await rpc('evening.next'); await wait(400); await rpc('round.update', { countdownSec: 0 });
    if (S.round?.party) await rpc('party.mode', { mode: 'phones' }); if (S.phase === 'ready') await rpc('round.start'); await wait((S.round?.flashSec || 0) * 1000 + 3200); await check('play');
    if (S.phase === 'playing') await rpc('round.close'); await wait(500); if (S.round?.kind === 'quip' && S.phase === 'closed') { await rpc('quip.open'); await wait(700); await check('vote'); }
    if (S.phase !== 'revealed') await rpc('round.reveal'); await wait(4200); await check('result'); process.stdout.write('.');
  }
  await b.close(); const list = [...new Set(problems)]; console.log(list.length ? `\n${list.length} problems (${LOOK}, ${LANG}):\n` + list.join('\n') : `\nAll screens are fine (${LOOK}, ${LANG}).`); end(list.length ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
