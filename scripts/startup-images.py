#!/usr/bin/env python3
"""iPhone / iPad home-screen launch images (splash plan A8, 22 Nov 2026).

Without a startup image an iOS home-screen launch shows a plain screen until the page paints. These images are the cover as it looks at its first paint (index.html #boot: the look's ground, the liver, spleen and empty
portal veins, the mark beside the name), for every look, drawn by the browser from index.html itself (scripts/startup-shots.mjs), so the launch screen, the cover and the figure follow on with nothing changing between them.

Run by hand when the cover's look changes (a manual tool, in no workflow):   pip install pillow;  python3 scripts/startup-images.py
It writes public/brand/launch/*.png and the <link rel="apple-touch-startup-image"> block between the markers in index.html. tests/startup-images.test.ts checks the files, their sizes and the grounds.
Known limit: iOS takes its picture when the icon is added to the home screen, so a look chosen later shows there only after the icon is added again (not yet checked on a device).
STATUS_BAR is an assumption: a standalone page's viewport starts under the status bar, so the cover is laid out in what is left below it (not yet checked on a device).
"""
import json, os, subprocess, sys, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import display_font  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/brand/launch')
THEMES = {'light': ('#F1EBE0', '#1B1710'), 'dark': ('#1A1917', '#EEEBE5'),   # (ground, name colour: the look table's; tests/startup-images.test.ts holds them to the look table)
          'soft': ('#DDD0B9', '#1F1A12'), 'navy': ('#0E1422', '#E9EDF6'), 'black': ('#000000', '#F4F4F5')}
LINKED = ('light', 'dark')   # (the page links these two by the device's scheme; a chosen look swaps the name in: index.html's first script, launchImages in src/looks/looks.ts)
# (CSS width, CSS height, device pixel ratio, status bar height in CSS px), portrait; iPads also go out in landscape
PHONES = [(440, 956, 3, 62), (402, 874, 3, 62), (430, 932, 3, 59), (393, 852, 3, 59), (428, 926, 3, 47), (390, 844, 3, 47), (375, 812, 3, 44), (414, 896, 3, 44), (414, 896, 2, 44), (375, 667, 2, 20)]
PADS = [(1032, 1376, 2, 24), (744, 1133, 2, 24), (1024, 1366, 2, 24), (834, 1210, 2, 24), (834, 1194, 2, 24), (820, 1180, 2, 24), (810, 1080, 2, 24), (768, 1024, 2, 20)]
def hexrgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def shoot(jobs):
    with tempfile.NamedTemporaryFile('w', suffix='.json') as f:
        json.dump(jobs, f); f.flush()
        subprocess.run(['node', os.path.join(ROOT, 'scripts/startup-shots.mjs'), f.name], check=True, cwd=ROOT)

def home_bar(sb):
    """The safe strip under a standalone page (the home indicator): where the cover places its picture depends on it."""
    return 34 if sb >= 44 else 20 if sb == 24 else 0

def finish(shot, w, h, dpr, sb, theme):
    """The shot (the viewport below the status bar) on the full screen's ground."""
    im = Image.new('RGB', (w * dpr, h * dpr), hexrgb(THEMES[theme][0]))
    im.paste(Image.open(shot).convert('RGB'), (0, sb * dpr))
    return im

def entries():
    for (w, h, d, sb) in PHONES: yield (w, h, d, sb, 'portrait')
    for (w, h, d, sb) in PADS:
        yield (w, h, d, sb, 'portrait'); yield (h, w, d, sb, 'landscape')

def fname(w, h, d, theme): return f'{w * d}x{h * d}-{theme}.png'

def main():
    os.makedirs(OUT, exist_ok=True)
    links = []
    with tempfile.TemporaryDirectory() as tmp:
        todo = [(w, h, d, sb, o, theme, os.path.join(tmp, fname(w, h, d, theme))) for (w, h, d, sb, o) in entries() for theme in THEMES]
        shoot([{'file': shot, 'width': w, 'height': h - sb, 'scale': d, 'look': theme, 'bottom': home_bar(sb)} for (w, h, d, sb, o, theme, shot) in todo])
        for (w, h, d, sb, o, theme, shot) in todo:
            name = fname(w, h, d, theme)
            finish(shot, w, h, d, sb, theme).quantize(colors=256, dither=Image.Dither.NONE).save(os.path.join(OUT, name), optimize=True)   # (256 colours in a palette: under half the bytes)
            if theme not in LINKED: continue
            scheme = 'dark' if theme == 'dark' else 'light'
            links.append(f'  <link rel="apple-touch-startup-image" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: {o}) and (prefers-color-scheme: {scheme})" href="./brand/launch/{name}">')
    p = os.path.join(ROOT, 'index.html'); s = open(p).read()
    a, b = '<!-- startup-images:begin -->', '<!-- startup-images:end -->'
    i, j = s.index(a), s.index(b)
    s = s[:i + len(a)] + '\n' + '\n'.join(links) + '\n  ' + s[j:]
    open(p, 'w').write(s)
    display_font.stamp('public/brand/launch')
    print(f'{len(links)} images and links written')

if __name__ == '__main__': main()
