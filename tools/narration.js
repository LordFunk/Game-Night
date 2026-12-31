// What the narrator says. public/george.json: the rules before every game. lib/show-lines.json: the opening, the trail between the games and his comments. All of them [English, German, Swedish]:
// the screens show exactly what he says, he himself always speaks English.
// tools/make-phonemes.py and tools/make-voices.py turn the English ones into public/voice/<id>.mp3 (at most about 500 sounds each); tools/show-length.js then notes how long the lines of the show are.
// _slow is added for games where speed never counts, _calm when the evening is played without a timer. That speed counts everywhere else is said once, in x-guide-2.
module.exports = Object.fromEntries([require('../public/george.json'), require('../lib/show-lines.json')].flatMap(f => Object.entries(f)).map(([k, v]) => [k, v[0]]));
