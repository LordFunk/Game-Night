'use strict';
// Where the songs are. Installed game: Music\GameNightSongs (an update replaces the program folder, so songs must not be in there).
const path = require('path'), fs = require('fs');
const NAME = 'GameNightSongs';
// dir: the folder for the songs; old: the place that had the folders "Songs" and "Musical chairs music" up to version 1.0
function songsPlace({ packaged, execPath, music, root }) {
  if (!packaged) return { dir: path.join(root, NAME), old: root };
  const up = path.join(path.dirname(execPath), '..');   // the old way: a folder that was unzipped, with "Songs" next to "app"
  return fs.existsSync(path.join(up, 'Install shortcuts.bat')) ? { dir: path.join(up, NAME), old: up } : { dir: path.join(music, NAME), old: path.join(music, 'Game Night') };
}
// The old desktop icon says where the old game is: ...\Game Night\app\Game Night.exe
const oldHome = target => (/[\\/]app[\\/]Game Night\.exe$/i.test(target || '') ? target.replace(/[\\/]app[\\/]Game Night\.exe$/i, '') : null);
module.exports = { songsPlace, oldHome, NAME };
