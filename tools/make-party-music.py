# Music and noises for musical chairs, red light green light and the crocodile. Real instrument recordings, no synthesizer.
#   python tools/make-party-music.py <folder with *.midi> <soundfont.sf3>      (pip: tinysoundfont --no-deps, numpy, mido; ffmpeg)
# The rags are by Scott Joplin (1868-1917), typeset for the Mutopia Project (CC0). The soundfont is FluidR3Mono (MIT). Mountain King: Edvard Grieg (1875).
import sys, os, random, subprocess, numpy as np, mido, tinysoundfont
MID, SF = sys.argv[1], sys.argv[2]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/sounds/party'); R = 44100
RAGS = {'entertainer': ('rag-1', 1.0), 'original': ('rag-2', 1.0), 'winners': ('rag-3', 1.0), 'peacherine': ('rag-4', 1.0), 'EliteSyncopations': ('rag-5', 1.0), 'PineappleRag': ('rag-6', 1.0)}
def render(ev, length, programs, gain=-4):   # ev: (sec, 'on'|'off', channel, note, velocity)
    s = tinysoundfont.Synth(gain=gain, samplerate=R); f = s.sfload(SF)
    for ch, (bank, prog) in programs.items(): s.program_select(ch, f, bank, prog)
    out, t = [], 0.0
    for at, what, ch, n, v in sorted(ev, key=lambda e: (e[0], e[1] == 'on')):
        k = int((at - t) * R)
        if k > 0: out.append(np.frombuffer(bytes(s.generate(k)), dtype=np.float32).copy()); t += k / R
        s.noteon(ch, n, v) if what == 'on' else s.noteoff(ch, n)
    out.append(np.frombuffer(bytes(s.generate(int(max(0.2, length - t) * R))), dtype=np.float32).copy())
    return np.concatenate(out).reshape(-1, 2)
def save(name, a, kb, fx='', ch=1):
    a = a / max(1e-6, np.abs(a).max()) * 0.9
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', *(['-af', fx] if fx else []), '-ac', str(ch), '-b:a', f'{kb}k', f'{OUT}/{name}.mp3'], input=a.astype(np.float32).tobytes()); assert p.returncode == 0
    print(name, round(len(a) / R, 1), 's', os.path.getsize(f'{OUT}/{name}.mp3') // 1024, 'KB')
def rag(src, name, speed):
    random.seed(name); ev, t = [], 0.0; m = mido.MidiFile(f'{MID}/{src}.midi')
    beats = [x.tempo for tr in m.tracks for x in tr if x.type == 'set_tempo']; k = (60 / 92) / (beats[0] / 1e6) if beats else 1   # 92 quarter notes a minute: "not fast", as Joplin asked
    for x in m:
        t += x.time * k / speed
        if t > 105: break
        if x.type in ('note_on', 'note_off'):
            on = x.type == 'note_on' and x.velocity > 0
            v = min(118, max(38, int((78 if x.note >= 62 else 60) + random.gauss(0, 7))))
            ev.append((t + (random.uniform(0, 0.012) if on else 0.02), 'on' if on else 'off', x.channel % 9, x.note, v))
    a = render(ev, 106, {c: (0, 0) for c in range(9)}); n = int(2 * R); a[-n:] *= np.linspace(1, 0, n)[:, None]
    save(name, a, 88, 'aecho=0.9:0.5:23|41:0.18|0.12,loudnorm=I=-17:TP=-1.5')
def king():   # on tiptoe: plucked strings, a little faster and higher every time
    A = [(47, 1), (49, 1), (50, 1), (52, 1), (54, 1), (50, 1), (54, 2), (53, 1), (49, 1), (53, 2), (52, 1), (48, 1), (52, 2)]; B = [(47, 1), (49, 1), (50, 1), (52, 1), (54, 1), (50, 1), (54, 1), (59, 1), (57, 1), (54, 1), (50, 1), (54, 1), (57, 4)]
    ev, t = [], 0.0
    for r, (up, e) in enumerate([(0, .235), (7, .225), (0, .215), (12, .2), (19, .19), (12, .18), (24, .165), (12, .155)]):
        for part in (A, B):
            t0 = t
            for n, d in part:
                for o, ch, v in ((0, 0, 92), (12, 1, 66 if r > 2 else 0)):
                    if v: ev += [(t, 'on', ch, n + up + o - (12 if up >= 19 and o else 0), v), (t + e * .8, 'off', ch, n + up + o - (12 if up >= 19 and o else 0), 0)]
                t += e * d
            for b in range(8):
                n = 35 if b % 2 == 0 else 42; ev += [(t0 + b * 2 * e, 'on', 2, n, 80), (t0 + b * 2 * e + e, 'off', 2, n, 0)]
    a = render(ev, t + .6, {0: (0, 45), 1: (0, 70), 2: (0, 45)}); save('tiptoe', a, 96, 'aecho=0.9:0.5:29|47:0.2|0.12,loudnorm=I=-16:TP=-1.5')
def hits():
    P = 9
    def one(name, notes, length, fx=''):
        ev = []
        for at, ch, n, v, d in notes: ev += [(at, 'on', ch, n, v), (at + d, 'off', ch, n, 0)]
        save(name, render(ev, length, {0: (0, 47), 1: (0, 55), 2: (0, 115), 3: (0, 43), 9: (128, 0)}), 96, fx)
    for i, n in enumerate((67, 70, 74)): one(f'tooth-{i + 1}', [(0, 2, n, 112, .2)], .5)
    one('snap', [(0, 9, 36, 127, .3), (0, 9, 39, 100, .2), (0.0, 2, 48, 127, .2), (.02, 0, 38, 127, .9), (.02, 3, 26, 120, .8)], 1.3)       # the jaw: drum, clap, wood, timpani
    one('turn', [(0, 1, 48, 105, .5), (0, 0, 43, 118, .8)], 1.4)                                                                          # the butler looks
    one('caught', [(0, 9, 58, 110, .8), (.05, 3, 34, 100, .3), (.35, 3, 29, 105, .7)], 1.4)
for s, (n, sp) in RAGS.items(): rag(s, n, sp)
king(); hits()
