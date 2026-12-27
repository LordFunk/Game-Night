#!/usr/bin/env python3
"""George reads every English question: public/voice/q/<key>.mp3 and index.json (length in ms). Only missing ones are made, so it can be stopped and started again.
Usage: make-questions.py <folder with the unpacked voice model> [part of parts, e.g. 0/2]. Model: see make-voices.py. Needs Python 3.12, node, ffmpeg, pip install "misaki[en]" onnxruntime soundfile numpy, spaCy model en_core_web_sm.
Afterwards: make-questions.py index   (writes index.json, removes recordings nobody needs any more)"""
import json, os, re, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = ROOT + '/public/voice/q'; os.makedirs(OUT, exist_ok=True)
T = json.loads(subprocess.check_output(['node', 'tools/questions.js'], cwd=ROOT))
if sys.argv[1] == 'index':
    L = {}
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.mp3'): continue
        if f[:-4] not in T: os.remove(f'{OUT}/{f}'); continue
        L[f[:-4]] = round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{OUT}/{f}'])) * 1000)
    json.dump(L, open(OUT + '/index.json', 'w'), separators=(',', ':')); print(len(L), 'of', len(T), 'questions,', round(sum(L.values()) / 3.6e6, 2), 'hours'); sys.exit()
import numpy as np, soundfile as sf, onnxruntime as ort
from misaki import en, espeak
D = sys.argv[1] + '/kokoro-multi-lang-v1_0/'; part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
g2p = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
o = ort.SessionOptions(); o.intra_op_num_threads = 1 if parts > 1 else 0; s = ort.InferenceSession(D + 'model.onnx', o)
style = np.fromfile(D + 'voices.bin', np.float32).reshape(-1, 510, 256)[26]      # 26 = George
SAY = json.load(open(ROOT + '/tools/pronounce.json', encoding='utf8'))      # names that the dictionary says wrong
say = lambda x: re.sub(r'(?<!\w)(' + '|'.join(map(re.escape, SAY)) + r')(?!\w)', lambda m: f'[{m[1]}](/{SAY[m[1]]}/)', x)
tok = {c: int(n) for c, n in (l.rstrip('\n').rsplit(' ', 1) for l in open(D + 'tokens.txt', encoding='utf8'))}
for n, (key, text) in enumerate(T.items()):
    f = f'{OUT}/{key}.mp3'
    if n % parts != part or os.path.exists(f): continue
    p = [c for c in g2p(say(text))[0] if c in tok]; ids = [0] + [tok[c] for c in p] + [0]
    x = s.run(None, {'tokens': np.array([ids], np.int64), 'style': style[min(len(p), 510) - 1][None], 'speed': np.array([1.05], np.float32)})[0].ravel()
    e = np.where(np.abs(x) > .01)[0]; x = x[max(0, e[0] - 1200):e[-1] + 3600]      # no silence before and after
    wav = f'/tmp/q{part}.wav'; sf.write(wav, x, 24000)
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'highpass=f=55,apad=pad_dur=1,loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    gain = -16.5 - float(re.search(r'"input_i" : "(.*?)"', m).group(1))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', f'highpass=f=55,volume={gain:.2f}dB,alimiter=limit=0.84:level=0', '-ar', '24000', '-ac', '1', '-b:a', '32k', '-f', 'mp3', f + '.part'], check=True); os.rename(f + '.part', f)
