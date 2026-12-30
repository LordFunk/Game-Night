// What the narrator says before every game. The texts are in public/george.json [English, German, Swedish]: the screens show exactly what he says, he himself always speaks English.
// tools/make-phonemes.py and tools/make-voices.py turn the English ones into public/voice/<game>.mp3 (at most about 500 sounds each).
// _fast is added for games where speed counts, _calm when the evening is played without a timer.
module.exports = Object.fromEntries(Object.entries(require('../public/george.json')).map(([k, v]) => [k, v[0]]));
