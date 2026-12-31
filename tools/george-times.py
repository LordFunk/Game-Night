#!/usr/bin/env python3
"""When does every sentence of the explanations start? Writes public/george-times.json { game: [ms of sentence 1, 2, ..., end] }. The pictures of the introductions follow it.
A sentence takes about as long as it has sounds; the exact start is the nearest pause in the recording. Needs ffmpeg and numpy."""
import json, os, re, subprocess, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); T = json.load(open(root + '/public/george.json', encoding='utf8')); T.update({k: v for k, v in json.load(open(root + '/lib/show-lines.json', encoding='utf8')).items() if k.startswith('x-guide-')}); out = {}
for k, v in T.items():
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{root}/public/voice/{k}.mp3', '-ac', '1', '-ar', '16000', '-f', 's16le', '-']); x = np.frombuffer(raw, np.int16) / 32768; n = 160; q = np.sqrt(np.mean(x[:len(x)//n*n].reshape(-1, n)**2, axis=1)) < .006
    gaps = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if j - i >= 18 and i > 5 and j < len(q) - 5: gaps.append((i * 10, j * 10))
        i = j + 1
    S = [s.strip() for s in re.findall(r'[^.!?]+[.!?]+', v[0])]; L = [len(s) + 4 for s in S]; end = len(q) * 10; talk = end - sum(b - a for a, b in gaps)
    # the best way to give every end of a sentence its own pause: near the expected moment, long pauses first
    def spoken(t): return t - sum(min(b, t) - a for a, b in gaps if a < t)
    want = np.cumsum(L)[:-1] / sum(L) * talk; m, g = len(want), len(gaps); INF = 1e18; D = np.full((m + 1, g + 1), INF); D[0, :] = 0; B = {}
    for a in range(1, m + 1):
        for b in range(1, g + 1):
            s, e = gaps[b-1]; c = D[a-1, b-1] + ((spoken(s) - want[a-1]) / 400) ** 2 - (e - s) / 120; D[a, b] = D[a, b-1]
            if c < D[a, b]: D[a, b] = c; B[a, b] = 1
    pick = []; a, b = m, g
    while a > 0 and b > 0:
        if D[a, b] != D[a, b-1]: pick.append(gaps[b-1][1]); a -= 1
        b -= 1
    if len(pick) < m: print('!', k, len(pick), m); pick = [int(w / talk * end) for w in want][::-1]
    out[k] = [0] + pick[::-1] + [end]
json.dump(out, open(root + '/public/george-times.json', 'w'), separators=(',', ':'))
print(len(out), 'texts')
