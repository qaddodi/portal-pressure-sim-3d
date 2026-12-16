#!/usr/bin/env python3
"""The card text model's font table: src/shared/text/metrics.generated.json (review 16 Dec, lane 23 CARD-01: one text measure that node and the browser share).

For every face the cards set words in (Inter, the display face), at each weight a card uses and at a ladder of optical sizes (both faces are drawn with
`font-optical-sizing: auto`, so the browser sets opsz = the font size in px), it writes each character's advance and every kerning pair between the
characters the decks use, in ems, as HarfBuzz shapes them with the page's own features (kern, cv11, ss01; and the tabular digits a reading's pill sets).
A character the Latin file lacks is taken from the file fonts.css gives it (the Greek, the symbols), at that rule's size-adjust, as the browser does.
src/shared/text/measure.ts reads it and interpolates between optical sizes.
Run after a face, a weight or a deck's character set changes:   pip install fonttools brotli uharfbuzz;  python3 scripts/gen-text-metrics.py
"""
import glob, hashlib, json, os, re
import io
import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'public/fonts')
OUT = os.path.join(ROOT, 'src/shared/text/metrics.generated.json')

# (the faces, their weights, the optical sizes the table is cut at: the browser's opsz is the px size, clamped to the axis)
FACES = {
    'Inter': {'weights': [400, 500, 600, 700], 'opsz': [14, 17, 20, 24, 28, 32]},
    'Fraunces': {'weights': [400, 540, 600], 'opsz': [12, 16, 20, 24, 28, 32, 36, 42, 48, 56, 64, 72]},
}
FEATURES = {'kern': True, 'cv11': True, 'ss01': True, 'pnum': True, 'lnum': True}


def rules():
    """fonts.css @font-face rules: family, file, size-adjust, the code points they cover (in order: the first that covers a character draws it)."""
    css = open(os.path.join(FONTS, 'fonts.css'), encoding='utf8').read()
    out = []
    for b in re.findall(r'@font-face\s*\{([^}]*)\}', css):
        fam = re.search(r"font-family:\s*'([^']+)'", b).group(1)
        url = re.search(r'url\(([\w.-]+\.woff2)\)', b)
        if not url:
            continue
        adj = re.search(r'size-adjust:\s*([\d.]+)%', b)
        rng = re.search(r'unicode-range:\s*([^;]+);', b)
        spans = []
        for part in (rng.group(1).split(',') if rng else ['U+0000-10FFFF']):
            a, _, z = part.strip()[2:].partition('-')
            spans.append((int(a, 16), int(z or a, 16)))
        out.append({'family': fam, 'file': url.group(1), 'adjust': float(adj.group(1)) / 100 if adj else 1.0, 'spans': spans})
    return out


def deck_chars():
    seen = set(chr(c) for c in range(32, 127))
    for pat in ('src/decks/**/*.ts', 'src/decks/**/*.json', 'src/clinical/*.ts', 'src/ui/text/*.ts', 'src/ui/cards/*.ts*'):
        for f in glob.glob(os.path.join(ROOT, pat), recursive=True):
            seen.update(ch for ch in open(f, encoding='utf8').read() if ch.isprintable())
    seen.update('\u00a0\u2011\u2009\u202f')
    return sorted(seen)


_fonts = {}


def font(file, wght, opsz):
    key = (file, wght, opsz)
    if key not in _fonts:
        # (HarfBuzz reads sfnt, not WOFF2: the file is unpacked in memory first)
        ttf = io.BytesIO()
        t = TTFont(os.path.join(FONTS, file))
        t.flavor = None
        t.save(ttf)
        blob = hb.Blob(ttf.getvalue())
        face = hb.Face(blob)
        f = hb.Font(face)
        axes = {a.tag: (a.min_value, a.max_value) for a in face.axis_infos}
        var = {k: min(max(v, axes[k][0]), axes[k][1]) for k, v in (('wght', wght), ('opsz', opsz)) if k in axes}
        if var:
            f.set_variations(var)
        _fonts[key] = (f, face.upem, set(face.unicodes))
    return _fonts[key]


def shape_w(f, upem, text, feats=FEATURES):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(f, buf, feats)
    return sum(p.x_advance for p in buf.glyph_positions) / upem


def main():
    rs = rules()
    chars = deck_chars()
    out = {'v': 1, 'hash': '', 'faces': {}}
    h = hashlib.sha256()
    for fam, spec in FACES.items():
        mine = [r for r in rs if r['family'] == fam]
        h.update(fam.encode())
        for r in mine:
            h.update(open(os.path.join(FONTS, r['file']), 'rb').read()[:4096])

        def rule_of(ch):
            cp = ord(ch)
            for r in mine:
                if any(a <= cp <= z for a, z in r['spans']):
                    return r
            return None
        latin = mine[[r['file'] for r in mine].index(next(r['file'] for r in mine if r['file'].endswith('-latin.woff2')))]
        cut = {}
        for wght in spec['weights']:
            for opsz in spec['opsz']:
                adv, tnum, kern, sub = {}, {}, {}, {}
                lf, lupem, lcov = font(latin['file'], wght, opsz)
                for ch in chars:
                    r = rule_of(ch)
                    if r is None:
                        continue
                    f, upem, cov = font(r['file'], wght, opsz)
                    if cov is not None and ord(ch) not in cov and ch not in ' \u00a0':
                        continue
                    w = shape_w(f, upem, ch) * r['adjust']
                    adv[ch] = round(w, 5)
                    if ch.isdigit():
                        tnum[ch] = round(shape_w(f, upem, ch, {**FEATURES, 'tnum': True, 'pnum': False}) * r['adjust'], 5)
                # (a pair kerns only inside one file: the Latin one)
                lat = [c for c in adv if rule_of(c) is latin and c not in ' \u00a0']
                for a in lat:
                    for b in lat:
                        k = shape_w(lf, lupem, a + b) * latin['adjust'] - adv[a] - adv[b]
                        if abs(k) > 0.0004:
                            kern[a + b] = round(k, 5)
                cut[f'{wght}/{opsz}'] = {'adv': adv, 'tnum': tnum, 'kern': kern}
        out['faces'][fam] = {'weights': spec['weights'], 'opsz': spec['opsz'], 'cuts': cut}
    out['hash'] = h.hexdigest()[:16]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
        fh.write('\n')
    print('written', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
