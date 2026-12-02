#!/usr/bin/env python3
"""Advance widths of the display face, for tests that judge title line breaks in node (no browser): tests/fixtures/display-widths.json.

The face is the app's --display token (scripts/display_font.py names nothing). Widths are em fractions at weight 540 (the slide title's) at three optical sizes,
BEFORE size-adjust (the test applies DISPLAY_SIZE_ADJUST). The file carries the face's hash; tests/title-measure.test.ts fails when it is not the app's face.
Run after the display face or its size-adjust changes:   pip install fonttools brotli;  python3 scripts/display-widths.py
"""
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import display_font  # noqa: E402

CHARS = [chr(c) for c in range(32, 127)] + list('’‘“”–—…·°±×÷−≥≤→')
out = {'face': display_font.face_hash(), 'weight': 540, 'opsz': {}}
for opsz in (24, 36, 50):
    f = instancer.instantiateVariableFont(TTFont(display_font.latin_path()), {'wght': 540, 'opsz': opsz})
    cm, hm, upm = f.getBestCmap(), f['hmtx'], f['head'].unitsPerEm
    out['opsz'][str(opsz)] = {c: round(hm[cm[ord(c)]][0] / upm, 4) for c in CHARS if ord(c) in cm}
path = os.path.join(display_font.ROOT, 'tests/fixtures/display-widths.json')
with open(path, 'w', encoding='utf8') as fh:
    json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    fh.write('\n')
print('written', path)
