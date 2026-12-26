'use strict';
// Where the songs are. Installed game: Music\Game Night (an update replaces the program folder, so songs must not be in there).
// The old way (a folder that was unzipped, with "Songs" next to "app") keeps working.
const path = require('path'), fs = require('fs');
const SONGS = 'Songs', CHAIRS = 'Musical chairs music';
function songsHome({ packaged, execPath, music, root }) {
  if (!packaged) return root;
  const up = path.join(path.dirname(execPath), '..');
  return fs.existsSync(path.join(up, 'Install shortcuts.bat')) ? up : path.join(music, 'Game Night');
}
// The old desktop icon says where the old game is: ...\Game Night\app\Game Night.exe
const oldHome = target => (/[\\/]app[\\/]Game Night\.exe$/i.test(target || '') ? target.replace(/[\\/]app[\\/]Game Night\.exe$/i, '') : null);
// Copies songs that are not there yet. A half copied file never gets the real name. Nothing is deleted.
async function copySongs(from, to) {
  let n = 0;
  const walk = async (a, b) => {
    let list; try { list = await fs.promises.readdir(a, { withFileTypes: true }); } catch { return; }
    await fs.promises.mkdir(b, { recursive: true });
    for (const f of list) {
      const x = path.join(a, f.name), y = path.join(b, f.name);
      if (f.isDirectory()) await walk(x, y);
      else if (!fs.existsSync(y)) { await fs.promises.copyFile(x, y + '.part'); await fs.promises.rename(y + '.part', y); n++; }
    }
  };
  for (const d of [SONGS, CHAIRS]) await walk(path.join(from, d), path.join(to, d));
  return n;
}
module.exports = { songsHome, oldHome, copySongs, SONGS, CHAIRS };
