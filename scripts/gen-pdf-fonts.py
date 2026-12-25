#!/usr/bin/env python3
"""Static font files for the PDF of the printed Lecture notes (src/ui/deck/notes-pdf.ts, owner 14 Dec 2026: "I want a real PDF").

A PDF cannot carry the app's variable woff2 faces, so this makes ordinary TrueType files of the instances the notes use (a weight, an optical size) from the same files public/fonts/fonts.css names,
with the Latin, Latin-extended and Greek parts of a family merged into one file, plus a small JSON beside each (the character -> glyph table and the advance widths) so the page need not read a font file.
Run when a face in public/fonts changes:   python3 scripts/gen-pdf-fonts.py     (needs `pip install fonttools brotli`; the output is committed, nothing runs it in the build)
Writes public/fonts/pdf/<id>.ttf, <id>.json and manifest.json (read by src/ui/deck/pdf-fonts.ts, held by tests/pdf-fonts.test.ts).
"""
import json, os, re, sys, tempfile
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import merge

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'public', 'fonts')
OUT = os.path.join(SRC, 'pdf')

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import display_font   # the display face is never named here: its family is the app's one token (src/ui/type-faces.ts)

def faces_of(css, family, keep):
    """The woff2 files public/fonts/fonts.css loads for a family (in the order the file lists them), those `keep` accepts."""
    out = []
    for block in re.findall(r'@font-face\s*\{([^}]*)\}', css):
        if f"font-family: '{family}'" in block:
            f = re.search(r'url\(([\w.-]+)\.woff2\)', block).group(1)
            if keep(f) and f not in out:
                out.append(f)
    return out

CSS = open(os.path.join(SRC, 'fonts.css'), encoding='utf8').read()
DISPLAY = display_font.family()
not_symbols = lambda f: 'symbols' not in f
latin_greek = lambda f: 'symbols' not in f and not f.endswith('greek-ext')
# family -> the woff2 files the page's fonts.css loads for it, in the order the text meets them (Latin, Latin-extended, Greek); the arrows and signs are one file of their own
FILES = {
    'inter': faces_of(CSS, 'Inter', latin_greek),
    'symbols': faces_of(CSS, 'Inter', lambda f: 'symbols' in f),
    'display': faces_of(CSS, DISPLAY, lambda f: not f.startswith('inter')),   # the display family's own files (its CSS also lists Inter's symbols and Greek for its fallback)
    'mono': faces_of(CSS, 'JetBrains Mono', latin_greek),
    'math': faces_of(CSS, 'STIX Two Math', lambda f: f == 'stix-two-math'),   # the whole file, not the screen's part   # the one maths exception (an equation's letters, the notes' .eq): cut down to the characters a lecture's equations use, below
}
# the instances the notes' type uses (handout.ts: body and titles in the display face at its optical sizes 10, 12 and 72, labels and figure words in Inter, a figure's readings in the mono face)
INSTANCES = (
    [('inter', w, 14) for w in (400, 500, 600, 700)] + [('inter', 600, 32)] +
    [('symbols', w, 14) for w in (400, 600)] +
    [('display', w, o) for w in (400, 600) for o in (10, 12, 24, 72)] +
    [('mono', 500, None)] +
    [('math', 400, None)]
)

# the characters of an equation kept from STIX Two Math (its MATH table and layout tables are not needed by a PDF): Latin, Greek, accents, punctuation, arrows, operators, the mathematical alphabets
MATH_KEEP = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + list(range(0x300, 0x400)) + list(range(0x2000, 0x2070)) + list(range(0x2190, 0x2300))
             + list(range(0x1D400, 0x1D800)) + [0x210E, 0x2113, 0x25A0, 0x25B2, 0x25BC, 0x25CB, 0x25CF])

def math_subset(font):
    from fontTools import subset
    o = subset.Options()
    o.layout_features = []
    o.drop_tables += ['MATH', 'GPOS', 'GSUB', 'GDEF', 'fpgm', 'prep', 'cvt ', 'gasp']
    o.hinting = False
    o.notdef_outline = True
    sub = subset.Subsetter(o)
    sub.populate(unicodes=MATH_KEEP)
    sub.subset(font)
    return font

def instance(path, axes):
    f = TTFont(path)
    if 'fvar' in f:
        have = {a.axisTag: a for a in f['fvar'].axes}
        loc = {}
        for tag, v in axes.items():
            if tag in have:
                a = have[tag]; loc[tag] = min(max(v, a.minValue), a.maxValue)
        f = instancer.instantiateVariableFont(f, loc)
    f.flavor = None
    return f

FEATURES = ('tnum', 'lnum', 'ss01', 'cv11')

def single_subs(font, tag):
    """The one-glyph-for-one substitutions a layout feature makes (tabular figures, a stylistic set): glyph name -> glyph name, from the font's GSUB."""
    out = {}
    if 'GSUB' not in font:
        return out
    gsub = font['GSUB'].table
    lookups = set()
    for fr in gsub.FeatureList.FeatureRecord:
        if fr.FeatureTag == tag:
            lookups.update(fr.Feature.LookupListIndex)
    for i in sorted(lookups):
        lk = gsub.LookupList.Lookup[i]
        for st in lk.SubTable:
            if lk.LookupType == 7:
                st = st.ExtSubTable
            if getattr(st, 'LookupType', lk.LookupType) == 1 or hasattr(st, 'mapping'):
                out.update(getattr(st, 'mapping', {}))
    return out

def make(fam, wght, opsz, tmp):
    paths = []
    for n in FILES[fam]:
        f = instance(os.path.join(SRC, n + '.woff2'), {'wght': wght, 'opsz': opsz} if opsz else {'wght': wght})
        p = os.path.join(tmp, f'{n}-{wght}-{opsz}.ttf'); f.save(p); paths.append(p)
    font = merge.Merger().merge(paths) if len(paths) > 1 else TTFont(paths[0])
    return math_subset(font) if fam == 'math' else font

def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    with tempfile.TemporaryDirectory() as tmp:
        for fam, wght, opsz in INSTANCES:
            fid = f'{fam}-{wght}' + (f'-{opsz}' if opsz else '')
            font = make(fam, wght, opsz, tmp)
            upem = font['head'].unitsPerEm
            hh, os2 = font['hhea'], font['OS/2']
            typo = bool(os2.fsSelection & (1 << 7))
            asc, desc = (os2.sTypoAscender, -os2.sTypoDescender) if typo else (hh.ascent, -hh.descent)
            cmap = font.getBestCmap()
            order = font.getGlyphOrder(); gid = {n: i for i, n in enumerate(order)}
            hmtx = font['hmtx'].metrics
            adv = [hmtx[n][0] for n in order]
            ttf = os.path.join(OUT, fid + '.ttf')
            # (kept whole: the PDF embeds the file as it is, so a reader draws exactly these outlines)
            font.save(ttf)
            table = {str(cp): gid[name] for cp, name in sorted(cmap.items()) if name in gid}
            # (a layout feature the notes turn on, as the characters it changes: tabular figures keep a column's digits in cells of one width)
            feat = {}
            for tag in FEATURES:
                sub = single_subs(font, tag)
                m = {str(cp): gid[sub[name]] for cp, name in sorted(cmap.items()) if name in sub and sub[name] in gid and gid[sub[name]] != gid[name]}
                if m:
                    feat[tag] = m
            head = font['head']
            with open(os.path.join(OUT, fid + '.json'), 'w') as fh:
                json.dump({'upem': upem, 'asc': asc, 'desc': desc, 'bbox': [head.xMin, head.yMin, head.xMax, head.yMax], 'cmap': table, 'feat': feat, 'adv': adv}, fh, separators=(',', ':'))
            manifest[fid] = {'family': fam, 'wght': wght, 'opsz': opsz, 'bytes': os.path.getsize(ttf), 'glyphs': len(order), 'chars': len(table), 'features': sorted(feat)}
            print(fid, os.path.getsize(ttf), len(table))
    with open(os.path.join(OUT, 'manifest.json'), 'w') as fh:
        json.dump(manifest, fh, indent=1)

if __name__ == '__main__':
    main()
