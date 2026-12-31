// The "GameNightSongs" folder: drop audio files in, they become Music-quiz questions (or Reverse-quiz questions from the
// "Reverse music quiz" sub-folder). "Musical chairs" is the third sub-folder. The folder is the source of truth.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const AUDIO = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.flac': 'audio/flac' };
const README = `Put your songs here!

  Music quiz            -> name the song
  Reverse music quiz    -> the song plays backwards - use only your most famous songs

Name the files for the two quizzes like:   Queen - Bohemian Rhapsody.mp3     (Artist - Title)
The title after the dash is the correct answer. A number in front (01 - ...) is ignored.
Supported: mp3, m4a, wav, ogg, aac, flac.

New files are picked up while the game is running. Delete a file here to remove the song from the game.
`;
const MUSIC = 'Music quiz', REVERSE = 'Reverse music quiz', CHAIRS = 'Musical chairs';
function ensureFolder(dir) {
  try { for (const d of [MUSIC, REVERSE]) fs.mkdirSync(path.join(dir, d), { recursive: true }); const f = path.join(dir, 'PUT SONGS HERE.txt'); if (!fs.existsSync(f)) fs.writeFileSync(f, README.replace(/\n/g, '\r\n')); return true; }
  catch { return false; }
}
// Up to 1.0 the songs were in two folders, "Songs" and "Musical chairs music". They go into the new folder: without using any extra space
// where the disk allows it (a hard link), otherwise as a copy. Nothing is replaced and nothing is deleted. A half copied file never gets the real name.
async function bringSongs(oldHome, dir, chairs = true) {
  const P = fs.promises; let n = 0, failed = 0;
  const go = async (a, b) => {
    let list; try { list = await P.readdir(a, { withFileTypes: true }); } catch (e) { if (e.code !== 'ENOENT') failed++; return; }
    for (const f of list) {
      const x = path.join(a, f.name), y = path.join(b, f.name);
      if (f.isDirectory()) { await go(x, y); continue; }
      if (/^PUT (SONGS|MUSIC) HERE\.txt$/i.test(f.name) || fs.existsSync(y)) continue;
      try { await P.mkdir(b, { recursive: true }); try { await P.link(x, y); } catch { await P.copyFile(x, y + '.part'); await P.rename(y + '.part', y); } n++; }
      catch (e) { failed++; console.warn('song not copied:', x, e.message); }
    }
  };
  await go(path.join(oldHome, 'Songs'), dir); if (chairs) await go(path.join(oldHome, 'Musical chairs music'), path.join(dir, CHAIRS));
  return { copied: n, failed };
}
function walk(dir, rel = '') {
  let out = []; let ents = []; try { ents = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out = out.concat(walk(dir, r));
    else if (AUDIO[path.extname(e.name).toLowerCase()]) out.push(r);
  }
  return out;
}
// Musical chairs: every song in this folder is used, whatever it is called.
const CHAIRS_README = `Put the music for MUSICAL CHAIRS here!

Any songs you like: mp3, m4a, wav, ogg, aac, flac. The names do not matter, sub-folders are fine.
The game picks a song by chance, starts somewhere in it and stops it after 10 to 30 seconds.

As long as this folder is empty, the game plays its own piano music (ragtime by Scott Joplin).
New files are picked up while the game is running.
`;
function ensureChairs(dir) { try { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'PUT MUSIC HERE.txt'); if (!fs.existsSync(f)) fs.writeFileSync(f, CHAIRS_README.replace(/\n/g, '\r\n')); return true; } catch { return false; } }
// Musical chairs rests: the folder goes away when there is nothing in it but our own note
function dropChairs(dir) {
  try { const own = 'PUT MUSIC HERE.txt', L = fs.readdirSync(dir); if (L.every(f => f === own)) { if (L.length) fs.unlinkSync(path.join(dir, own)); fs.rmdirSync(dir); } } catch { /* it is not there */ }
  try { const f = path.join(path.dirname(dir), 'PUT SONGS HERE.txt'), t = fs.readFileSync(f, 'utf8'), n = t.replace(/^ *Musical chairs +->.*\r?\n/m, ''); if (n !== t) fs.writeFileSync(f, n); } catch { /* no note, nothing to change */ }
}
async function scanChairs(dir) {
  let mm = null; try { mm = require('music-metadata'); } catch { /* duration is optional */ }
  return Promise.all(walk(dir).map(async rel => { let d = null; try { d = (await mm.parseFile(path.join(dir, rel), { duration: true })).format.duration || null; } catch { /* unknown length: it starts at the beginning */ } return { url: '/chairs-music/' + rel.split('/').map(encodeURIComponent).join('/'), durationSec: d, name: path.basename(rel).replace(/\.[^.]+$/, '') }; }));
}
async function scan(dir) {
  const files = walk(dir).filter(rel => !(rel.includes('/') && rel.split('/')[0].toLowerCase() === CHAIRS.toLowerCase())), rows = [];
  let mm = null; try { mm = require('music-metadata'); } catch { /* duration is optional */ }
  for (const rel of files) {
    const abs = path.join(dir, rel); let st; try { st = fs.statSync(abs); } catch { continue; }
    let dur = null; if (mm) { try { dur = (await mm.parseFile(abs, { duration: true })).format.duration || null; } catch { /* unreadable tags */ } }
    rows.push({ id: 'sf-' + crypto.createHash('sha1').update(rel.toLowerCase()).digest('hex').slice(0, 10), rel, name: path.basename(rel), game: /^reverse/i.test(rel.split('/')[0]) ? 'reverse' : 'music', size: st.size, mime: AUDIO[path.extname(rel).toLowerCase()], durationSec: dur ? Math.round(dur) : null,
      url: '/songs/' + rel.split('/').map(encodeURIComponent).join('/') });
  }
  return rows;
}
module.exports = { MUSIC, REVERSE, CHAIRS, bringSongs, scan, ensureChairs, dropChairs, scanChairs, ensureFolder, AUDIO };
