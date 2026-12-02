#!/usr/bin/env python3
"""The share card (og:image), public/brand/og.png, 1200 x 630 (docs/approved/share-card.md: the owner's pick A, Light, mark left).

Drawn from the app's own tokens: the Light ground and text colours, the app icon in its dark tile at the left, the name in the display face
(scripts/display_font.py: the face is the app's --display token, never named here) over two lines, and the description in Inter beneath.
Run by hand when the card's look or the display face changes (a manual tool, no browser):   pip install pillow fonttools brotli;  python3 scripts/og-card.py
It stamps the face it used in scripts/display-built.json; tests/display-one-token.test.ts fails when the stamp is not the app's face.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import display_font  # noqa: E402

ROOT = display_font.ROOT
W, H = 1200, 630
GROUND, INK, INK3 = '#F1EBE0', '#1B1710', '#5A5347'   # (Light look: --bg, --text, --text-3)
TILE, TILE_X, TILE_Y = 220, 90, 205
TEXT_X, NAME_PX, NAME_BASE1, NAME_LEAD = 361, 90, 288, 95
DESC_PX, DESC_BASE1, DESC_LEAD = 32, 450, 44
LINES = ('Portal Pressure', 'Simulator 3D')
DESC = ('An interactive, physics-based 3D simulator of the', 'portal circulation for medical education.')


def hexrgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def inter(px, tmp='/tmp'):
    path = os.path.join(tmp, f'inter-og-{px}.ttf')
    if not os.path.exists(path):
        f = TTFont(os.path.join(ROOT, 'public/fonts/inter-latin.woff2'))
        g = instancer.instantiateVariableFont(f, {'wght': 400, 'opsz': min(32, px)}); g.flavor = None; g.save(path)
    return ImageFont.truetype(path, px)


def main():
    S = 2   # (drawn at twice the size and brought down, for smooth edges)
    im = Image.new('RGB', (W * S, H * S), hexrgb(GROUND))
    tile = Image.open(os.path.join(ROOT, 'public/brand/icon-512.png')).convert('RGBA').resize((TILE * S, TILE * S), Image.LANCZOS)
    im.paste(tile, (TILE_X * S, TILE_Y * S), tile)
    d = ImageDraw.Draw(im)
    name = ImageFont.truetype(display_font.static(600, NAME_PX), NAME_PX * S * display_font.size_adjust())   # (optical size = the size in px, as the app's font-optical-sizing: auto)
    for i, line in enumerate(LINES):
        d.text((TEXT_X * S, (NAME_BASE1 + i * NAME_LEAD) * S), line, font=name, fill=hexrgb(INK), anchor='ls')
    f = inter(DESC_PX * S)
    for i, line in enumerate(DESC):
        d.text((TEXT_X * S, (DESC_BASE1 + i * DESC_LEAD) * S), line, font=f, fill=hexrgb(INK3), anchor='ls')
    im = im.resize((W, H), Image.LANCZOS)
    im.save(os.path.join(ROOT, 'public/brand/og.png'), optimize=True)
    display_font.stamp('public/brand/og.png')
    print('og.png written')


if __name__ == '__main__':
    main()
