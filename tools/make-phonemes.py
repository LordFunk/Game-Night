#!/usr/bin/env python3
"""English texts of tools/narration.js -> tools/phonemes-en.json, for make-voices.py. Needs Python 3.12, pip install "misaki[en]" and the spaCy model en_core_web_sm."""
import json, os, subprocess
from misaki import en, espeak
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
g = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
T = json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(require('./tools/narration.js'))"], cwd=root))
json.dump({k: g(v)[0] for k, v in T.items()}, open(os.path.join(root, 'tools/phonemes-en.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
