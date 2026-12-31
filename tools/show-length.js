// How long is every line of the show? Needs ffprobe. Writes lib/show-ms.json.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), at = (...p) => path.join(__dirname, '..', ...p), out = {};
for (const k of Object.keys(require('../lib/show-lines.json'))) out[k] = Math.round(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', at('public/voice', k + '.mp3')]) * 1000);
fs.writeFileSync(at('lib/show-ms.json'), JSON.stringify(out, null, 0) + '\n'); console.log(Object.keys(out).length, 'lines');
