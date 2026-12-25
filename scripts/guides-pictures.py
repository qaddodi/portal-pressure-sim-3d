#!/usr/bin/env python3
"""Lay fresh pictures into the two beta start guides (docs/guides.md), in place and in the same shapes.

The guides' own text is plain Helvetica; what shows the app's display face is the ten pictures of the running app (scripts/capture-guide-shots.mjs, a headless run: the owner's OK first).
The retired copy-guides.py laid them in; this replaces it for the pictures alone. A picture is found by its pixel size, which the capture cuts each shot to (the table below), and replaced with
the new shot of that name, so a guide keeps its layout and its words.

    VITE_CHANNEL=preview VITE_BUILD=<branch>@<commit> npx vite --port 5173 --host 127.0.0.1
    node scripts/capture-guide-shots.mjs <outdir>
    python3 scripts/guides-pictures.py <outdir>          # needs: pip install pymupdf
    python3 scripts/guides-pictures.py <outdir> --present   # only the shots the folder holds (GUIDE_SHOTS=5 takes just Settings); the display-face stamp is left alone

It stamps both guides with the display face the pictures were taken under (scripts/display-built.json; tests/display-one-token.test.ts).
"""
import io, os, sys
import pymupdf
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import display_font  # noqa: E402

ROOT = display_font.ROOT
# the pixel size of each place in the PDFs -> the capture's shot (a Mac window at 2x, an iPhone at 3x)
SHOTS = {(796, 116): 'mac-1-top', (980, 1500): 'mac-2-menu', (1740, 1554): 'mac-3-tests', (1840, 1320): 'mac-4-vessel', (960, 540): 'mac-5-settings',
         (1170, 210): 'phone-1-top', (1170, 780): 'phone-2-menu', (1170, 1662): 'phone-3-tests', (1170, 1812): 'phone-4-vessel', (1170, 480): 'phone-5-settings'}
GUIDES = ['public/guides/beta-start-guide.pdf', 'public/guides/beta-start-guide-iphone.pdf']


def main(shots_dir, present=False):
    for g in GUIDES:
        path = os.path.join(ROOT, g)
        doc = pymupdf.open(path)
        done = set()
        for page in doc:
            for im in page.get_images(full=True):
                xref, w, h = im[0], im[2], im[3]
                name = SHOTS.get((w, h))
                if not name or xref in done:
                    continue
                shot = os.path.join(shots_dir, name + '.png')
                if not os.path.exists(shot):
                    if present: continue
                    raise SystemExit(f'missing shot {shot}')
                img = Image.open(shot).convert('RGB')
                if img.size != (w, h):
                    raise SystemExit(f'{name}: the shot is {img.size[0]}x{img.size[1]}, the place is {w}x{h}')
                # (as JPEG, the way the guides held them: 1.2 MB each; PNG pictures make them 4.5 MB, over what tests/guides.test.ts allows)
                buf = io.BytesIO()
                img.save(buf, 'JPEG', quality=88, optimize=True)
                doc.update_stream(xref, buf.getvalue(), new=True, compress=False)
                doc.xref_set_key(xref, 'Filter', '/DCTDecode')
                doc.xref_set_key(xref, 'ColorSpace', '/DeviceRGB')
                doc.xref_set_key(xref, 'BitsPerComponent', '8')
                for k in ('SMask', 'DecodeParms', 'Mask'):
                    doc.xref_set_key(xref, k, 'null')
                done.add(xref)
                print(g, 'xref', xref, '->', name)
        if len(done) < (1 if present else 5):
            raise SystemExit(f'{g}: only {len(done)} pictures replaced')
        doc.save(path + '.tmp', garbage=4, deflate=True)
        doc.close()
        os.replace(path + '.tmp', path)
    if not present: display_font.stamp(*GUIDES)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--present']
    main(args[0] if args else 'guide-shots', present='--present' in sys.argv)
