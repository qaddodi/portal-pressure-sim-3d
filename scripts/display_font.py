"""The app's display face for the scripts that draw or lay out pages outside the app (launch images, the share card, the tutorial PDFs).

The face is NOT named in those scripts. Its family comes from src/ui/type-faces.ts (DISPLAY_FAMILY, the twin of --display in
src/ui/shell/global.css) and its Latin file from the matching @font-face in public/fonts/fonts.css, so changing the title font in
the app changes these too (tests/display-one-token.test.ts holds this: no script names a display family or file, and each
artifact built from the face is stamped with the face's hash in scripts/display-built.json).
"""
import hashlib, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


def family():
    src = open(os.path.join(ROOT, 'src/ui/type-faces.ts'), encoding='utf8').read()
    return re.search(r"DISPLAY_FAMILY\s*=\s*'([^']+)'", src).group(1)


def latin_file():
    css = open(os.path.join(ROOT, 'public/fonts/fonts.css'), encoding='utf8').read()
    fam = family()
    for block in re.findall(r'@font-face\s*\{([^}]*)\}', css):
        if f"font-family: '{fam}'" in block and re.search(r'unicode-range:\s*U\+0000-00FF', block):
            return re.search(r'url\(([\w.-]+\.woff2)\)', block).group(1)
    raise SystemExit(f'fonts.css has no Latin face for {fam}')


def latin_path():
    return os.path.join(ROOT, 'public/fonts', latin_file())


def stamp(*keys):
    """Record that these artifacts were just built with the display face as it is now (scripts/display-built.json; tests/display-one-token.test.ts compares it with the app's face)."""
    import json
    path = os.path.join(ROOT, 'scripts/display-built.json')
    data = json.load(open(path)) if os.path.exists(path) else {}
    for k in keys:
        data[k] = face_hash()
    with open(path, 'w') as fh:
        json.dump(data, fh, indent=1, sort_keys=True)
        fh.write('\n')


def size_adjust():
    """The display face's size-adjust as a fraction (fonts.css; DISPLAY_SIZE_ADJUST in type-faces.ts): a script that draws it scales its pixel size by this, as a browser does."""
    css = open(os.path.join(ROOT, 'public/fonts/fonts.css'), encoding='utf8').read()
    fam = family()
    for block in re.findall(r'@font-face\s*\{([^}]*)\}', css):
        if f"font-family: '{fam}'" in block and re.search(r'unicode-range:\s*U\+0000-00FF', block):
            m = re.search(r'size-adjust:\s*([\d.]+)%', block)
            return float(m.group(1)) / 100 if m else 1.0
    return 1.0


def face_hash():
    """The hash the built artifacts are stamped with: the family and the bytes of its Latin file."""
    return hashlib.sha256(family().encode() + open(latin_path(), 'rb').read() + str(size_adjust()).encode()).hexdigest()[:16]


def static(weight, opsz, tmp='/tmp'):
    """A static TTF of the display face at a weight and optical size (cached by the face's hash). Needs fonttools and brotli."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    path = os.path.join(tmp, f'display-{face_hash()}-w{weight}-o{opsz}.ttf')
    if not os.path.exists(path):
        f = TTFont(latin_path())
        axes = {a.axisTag: a.defaultValue for a in f['fvar'].axes}
        axes.update({'wght': weight, 'opsz': min(max(opsz, axes_min(f, 'opsz')), axes_max(f, 'opsz'))})
        g = instancer.instantiateVariableFont(f, axes)
        g.flavor = None
        g.save(path)
    return path


def axes_min(f, tag):
    return next(a.minValue for a in f['fvar'].axes if a.axisTag == tag)


def axes_max(f, tag):
    return next(a.maxValue for a in f['fvar'].axes if a.axisTag == tag)
