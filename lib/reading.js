// George reads the English questions: public/voice/q/<key>.mp3, made with tools/make-questions.py. index.json says how long each one takes (ms).
// The key is made from the text itself. A question that was changed or added by the host has no recording, so it is simply not read.
const crypto = require('crypto'), path = require('path'), fs = require('fs');
const keyOf = text => crypto.createHash('sha1').update(String(text || '').trim()).digest('hex').slice(0, 12);
let index = {}; try { index = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/voice/q/index.json'), 'utf8')); } catch { /* no recordings: nothing is read */ }
const recording = text => { const k = keyOf(text), ms = index[k]; return ms ? { url: `/voice/q/${k}.mp3`, ms } : null; };
module.exports = { keyOf, recording };
