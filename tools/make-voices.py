#!/usr/bin/env python3
"""Turns tools/narration.js into public/voice/<game>.mp3 (needs node, ffmpeg, pip install numpy onnxruntime soundfile).
Usage: make-voices.py <folder with the unpacked voice models> [only these games ...]
Model: github.com/k2-fsa/sherpa-onnx, release "tts-models": kokoro-multi-lang-v1_0 (Apache 2.0)."""
import json, os, subprocess, sys, tempfile, numpy as np, soundfile as sf
M = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
T = json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(require('./tools/narration.js'))"], cwd=ROOT))
# English: Kokoro directly. The sounds of whole sentences come from tools/make-phonemes.py (word by word, "a" was always said as "ay").
class Kokoro:
    sample_rate = 24000
    def __init__(self, voice):
        import onnxruntime as ort
        d = M + '/kokoro-multi-lang-v1_0/'; self.s = ort.InferenceSession(d + 'model.onnx')
        v = np.fromfile(d + 'voices.bin', np.float32).reshape(-1, 510, 256); self.style = v[voice]
        self.tok = {c: int(n) for c, n in (l.rstrip('\n').rsplit(' ', 1) for l in open(d + 'tokens.txt', encoding='utf8'))}
        self.ph = json.load(open(ROOT + '/tools/phonemes-en.json', encoding='utf8'))
    def whole(self, game, speed):
        p = self.ph[game]; ids = [0] + [self.tok[c] for c in p] + [0]
        return self.rest(self.s.run(None, {'tokens': np.array([ids], np.int64), 'style': self.style[len(p) - 1][None], 'speed': np.array([speed], np.float32)})[0].ravel())
    def rest(self, x, extra=.28):      # a longer breath where the voice already rests between two sentences
        n = 240; q = np.sqrt(np.mean(x[:len(x)//n*n].reshape(-1, n)**2, axis=1)) < .004; out = []; last = i = 0
        while i < len(q):
            j = i
            while j < len(q) and q[j]: j += 1
            if j - i >= 22 and i > 5 and j < len(q) - 5: m = (i + j) // 2 * n; out += [x[last:m], np.zeros(int(extra*24000), np.float32)]; last = m
            i = j + 1
        return np.concatenate(out + [x[last:]])
import re
tts = Kokoro(26); sr = tts.sample_rate; out = f'{ROOT}/public/voice'; os.makedirs(out, exist_ok=True)      # 26 = George
for game in (sys.argv[2:] or T):
    x = tts.whole(game, .98)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, x, sr); fx = 'highpass=f=55'      # one fixed volume per file: a volume that moves during the text sounds broken
        m = subprocess.run(['ffmpeg', '-hide_banner', '-i', f.name, '-af', fx + ',loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
        gain = -16.5 - float(re.search(r'"input_i" : "(.*?)"', m).group(1))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f.name, '-af', f'{fx},volume={gain:.2f}dB,alimiter=limit=0.84:level=0,aresample=44100', '-ac', '1', '-b:a', '80k', f'{out}/{game}.mp3'], check=True)
