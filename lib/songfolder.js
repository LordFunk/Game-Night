// The "Songs" folder next to the program: drop audio files in, they become Music-quiz questions (or Reverse-quiz questions from the
// "Reverse music quiz" sub-folder). The folder is the source of truth, so the whole game can be zipped and handed to friends.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const AUDIO = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.flac': 'audio/flac' };
const README = `Put your songs here!

  Songs\\                       -> Music quiz (45 seconds, the clip starts at a different place each time)
  Songs\\Music quiz\\            -> also the Music quiz
  Songs\\Reverse music quiz\\    -> Reverse music quiz (the song plays backwards - use only your most famous songs)

Name the files like:   Queen - Bohemian Rhapsody.mp3     (Artist - Title)
The title after the dash is the correct answer. A number in front (01 - ...) is ignored.
Supported: mp3, m4a, wav, ogg, aac, flac.

New files are picked up while the game is running (or press "Rescan" in Library > Media).
Delete a file here to remove the song from the game. Zip the whole "Game Night" folder to give the game, with songs, to friends.
`;
function ensureFolder(dir) {
  try { fs.mkdirSync(path.join(dir, 'Music quiz'), { recursive: true }); fs.mkdirSync(path.join(dir, 'Reverse music quiz'), { recursive: true }); const f = path.join(dir, 'PUT SONGS HERE.txt'); if (!fs.existsSync(f)) fs.writeFileSync(f, README.replace(/\n/g, '\r\n')); return true; }
  catch { return false; }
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
async function scanChairs(dir) {
  let mm = null; try { mm = require('music-metadata'); } catch { /* duration is optional */ }
  return Promise.all(walk(dir).map(async rel => { let d = null; try { d = (await mm.parseFile(path.join(dir, rel), { duration: true })).format.duration || null; } catch { /* unknown length: it starts at the beginning */ } return { url: '/chairs-music/' + rel.split('/').map(encodeURIComponent).join('/'), durationSec: d, name: path.basename(rel).replace(/\.[^.]+$/, '') }; }));
}
async function scan(dir) {
  const files = walk(dir), rows = [];
  let mm = null; try { mm = require('music-metadata'); } catch { /* duration is optional */ }
  for (const rel of files) {
    const abs = path.join(dir, rel); let st; try { st = fs.statSync(abs); } catch { continue; }
    let dur = null; if (mm) { try { dur = (await mm.parseFile(abs, { duration: true })).format.duration || null; } catch { /* unreadable tags */ } }
    rows.push({ id: 'sf-' + crypto.createHash('sha1').update(rel.toLowerCase()).digest('hex').slice(0, 10), rel, name: path.basename(rel), game: /^reverse/i.test(rel.split('/')[0]) ? 'reverse' : 'music', size: st.size, mime: AUDIO[path.extname(rel).toLowerCase()], durationSec: dur ? Math.round(dur) : null,
      url: '/songs/' + rel.split('/').map(encodeURIComponent).join('/') });
  }
  return rows;
}
module.exports = { scan, ensureChairs, scanChairs, ensureFolder, AUDIO };
