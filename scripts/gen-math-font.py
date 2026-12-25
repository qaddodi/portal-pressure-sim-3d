#!/usr/bin/env python3
"""The part of STIX Two Math a screen draws with: public/fonts/stix-two-math-eq.woff2 (about 47 kB of the 394 kB file), its MATH table and layout features kept.

The full file stays beside it for any other character (a tester's own equation), each face declared with a unicode-range that says which characters it holds, so the browser
asks for the full one only when such a character is drawn. Run when the maths face changes:   python3 scripts/gen-math-font.py   (needs `pip install fonttools brotli`)
It writes the file and prints the two ranges, which go in public/fonts/fonts.css and src/ui/deck/math-ranges.ts (tests/font-coverage.test.ts holds all three together).
"""
import os
from fontTools.ttLib import TTFont
from fontTools import subset

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'fonts')
FULL = os.path.join(SRC, 'stix-two-math.woff2')
OUT = os.path.join(SRC, 'stix-two-math-eq.woff2')

# Basic Latin, Latin-1, combining marks (a bar over a mean), Greek, punctuation, super and subscripts, arrows, the operators an equation uses, the MathML italic letters (Latin and Greek)
KEEP = [(0x20, 0x7E), (0xA0, 0xFF), (0x300, 0x36F), (0x391, 0x3C9), (0x2009, 0x2015), (0x2018, 0x2019), (0x201C, 0x201D), (0x2022, 0x2022), (0x2026, 0x2026),
        (0x202F, 0x202F), (0x2032, 0x2033), (0x2061, 0x2064), (0x2070, 0x209C), (0x210E, 0x210E), (0x2190, 0x2194), (0x2202, 0x2202), (0x2206, 0x2206),
        (0x2211, 0x2212), (0x2215, 0x2215), (0x2219, 0x221A), (0x221D, 0x221E), (0x222B, 0x222B), (0x2248, 0x2248), (0x2260, 0x2261), (0x2264, 0x2265),
        (0x22C5, 0x22C5), (0x1D434, 0x1D467), (0x1D6E2, 0x1D71B)]


def ranges(cps):
    """Sorted code points as CSS unicode-range items."""
    out = []
    for c in cps:
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return out


def css(items):
    return ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in items)


def main():
    o = subset.Options()
    o.layout_features = ['*']
    o.name_IDs = ['*']
    o.notdef_outline = True
    o.recalc_timestamp = False
    o.flavor = 'woff2'
    font = subset.load_font(FULL, o)
    sub = subset.Subsetter(o)
    sub.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)])
    sub.subset(font)
    subset.save_font(font, OUT, o)
    held = sorted(TTFont(OUT).getBestCmap())
    rest, at = [], 0
    for a, b in ranges(held):
        if a > at:
            rest.append([at, a - 1])
        at = b + 1
    rest.append([at, 0x10FFFF])
    print(f'{os.path.getsize(OUT)} bytes, {len(held)} characters\n\nsubset:\n{css(ranges(held))}\n\nrest:\n{css(rest)}')


if __name__ == '__main__':
    main()
