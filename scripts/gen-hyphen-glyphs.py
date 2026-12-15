#!/usr/bin/env python3
"""Gives the app's Latin faces the two hyphens they lacked: U+2010 (hyphen) and U+2011 (non-breaking hyphen).

Why (15 Dec 2026, notes lane "every font and glyph"): none of Inter, Fraunces or JetBrains Mono carried U+2010 or U+2011, although fonts.css (and the notes' own @font-face list) send both to the Latin file
(range U+2000-206F). The browser then drew every such hyphen from a system face: Liberation Serif on Linux, Times or Georgia on a Mac, a different one on an iPhone, a serif hyphen in the middle of sans labels
("HRS-AKI", 132 times in 17 talks) with its own height, weight and width. The notes' type pass sets U+2011 on purpose (notes-type.ts glue, a run of capitals never breaks at its hyphen).
The fix is in the face, not in each page: each Latin file gets both code points in its cmap, pointing at its own hyphen-minus glyph, so every surface that sets either hyphen (the page, the notes sheets, the
PDF's static instances made by scripts/gen-pdf-fonts.py) draws the family's own hyphen. Nothing else in a file changes (tests/font-coverage.test.ts reads the files and holds this).

Run when public/fonts/*-latin.woff2 is replaced:   python3 scripts/gen-hyphen-glyphs.py     (needs `pip install fonttools brotli`; the output is committed; idempotent)
"""
import os
from fontTools.ttLib import TTFont

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'fonts')
FILES = ['inter-latin.woff2', 'fraunces-latin.woff2', 'jetbrains-mono-latin.woff2']
ADD = (0x2010, 0x2011)

for name in FILES:
    path = os.path.join(SRC, name)
    font = TTFont(path)
    hyphen = font.getBestCmap()[0x2D]
    changed = False
    for table in font['cmap'].tables:
        if not table.isUnicode():
            continue
        for cp in ADD:
            if table.cmap.get(cp) != hyphen:
                table.cmap[cp] = hyphen
                changed = True
    if not changed:
        print(f'{name}: already has U+2010 and U+2011 -> {hyphen}')
        continue
    font.flavor = 'woff2'
    font.save(path)
    print(f'{name}: U+2010 and U+2011 -> {hyphen}, {os.path.getsize(path)} bytes')
