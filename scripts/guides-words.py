#!/usr/bin/env python3
"""Say the beta start guides' changed paragraphs again from tests/fixtures/guides-edits.json (docs/guides.md), in place, with no browser.

    python3 scripts/guides-words.py            # needs: pip install pypdf pymupdf

The guides (public/guides/beta-start-guide.pdf and beta-start-guide-iphone.pdf) are ReportLab output: one `BT ... ET` text block per paragraph or caption, its lines
by `T*`, in the PDF's own Helvetica (not embedded). Each paragraph of the table is found by its `find3d` words (the guide as it reads now), or by `find` the first
time, and rewritten in the same block: the same place, size, leading and colour, wrapped to the table's `width` with Helvetica's widths, never more lines than the
block had (a picture sits under it). Nothing else in the file changes; the pictures are guides-pictures.py's. This is the text half of the retired
copy-guides.py --refresh (docs/retired-copy-scripts.md), kept so a sentence the app makes untrue is a one-line edit of the table and a run of this script.
"""
import json, pathlib, re, sys
import pymupdf
from pypdf import PdfReader, PdfWriter

ROOT = pathlib.Path(__file__).resolve().parent.parent
EDITS = json.loads((ROOT / 'tests' / 'fixtures' / 'guides-edits.json').read_text())
FONT = {False: ('F1', 'helv'), True: ('F2', 'hebo')}


def esc(s):
    return s.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')


def wrap(runs, size, width):
    """Greedy word wrap of [words, bold] runs ("\\n" breaks a line). Returns lines, each a list of (text, bold) pieces."""
    toks = []
    for words, bold in runs:
        for k, line in enumerate(words.split('\n')):
            if k > 0: toks.append(None)
            for i, w in enumerate(line.split(' ')):
                if i > 0 and toks and toks[-1] is not None and toks[-1][0] != ' ': toks.append((' ', bold))
                if w: toks.append((w, bold))
    lines, cur, x = [], [], 0.0
    for t in toks:
        if t is None:
            lines.append(cur); cur, x = [], 0.0; continue
        w = pymupdf.get_text_length(t[0], fontname=FONT[t[1]][1], fontsize=size)
        if t[0] == ' ':
            if cur: cur.append(t); x += w
            continue
        if cur and x + w > width + 0.01:
            while cur and cur[-1][0] == ' ': cur.pop()
            lines.append(cur); cur, x = [], 0.0
        cur.append(t); x += w
    while cur and cur[-1][0] == ' ': cur.pop()
    if cur: lines.append(cur)
    return lines


def merged(line):
    out = []
    for text, bold in line:
        if out and out[-1][1] == bold: out[-1][0] += text
        else: out.append([text, bold])
    return out


# The three shapes a block has in the guides: a ReportLab paragraph (leading, font, colour), one this script wrote (leading, colour, font), a caption (font, leading, no colour).
SHAPES = [
    ('body', re.compile(r'BT 1 0 0 1 ([\d.]+) ([\d.]+) Tm (?:-?[\d.]+ Tw )?([\d.]+) TL /F[12] ([\d.]+) Tf ([\d. ]+ rg) (.*?) ET', re.S), (3, 4, 5, 6)),
    ('own', re.compile(r'BT 1 0 0 1 ([\d.]+) ([\d.]+) Tm ([\d.]+) TL ([\d. ]+ rg) /F[12] ([\d.]+) Tf (.*?) ET', re.S), (3, 5, 4, 6)),
    ('caption', re.compile(r'BT 1 0 0 1 ([\d.]+) ([\d.]+) Tm /F[12] ([\d.]+) Tf ([\d.]+) TL ((?:\((?:\\.|[^\\)])*\) Tj T\* ?)+)ET', re.S), (4, 3, None, 5)),
]


def plain(body):
    """The words of a block, as one string: each shown string unescaped, a space between them, runs of spaces made one (a line break is a space)."""
    return re.sub(r'\s+', ' ', ' '.join(re.sub(r'\\([()\\])', r'\1', s) for s in re.findall(r'\(((?:\\.|[^\\)])*)\) Tj', body)))


def rewrite(content, para, label):
    hit = None
    for key in ('find3d', 'find'):
        for kind, rx, (tl_g, size_g, rg_g, body_g) in SHAPES:
            for m in rx.finditer(content):
                if para[key] in plain(m.group(body_g)):
                    hit = (kind, m, float(m.group(tl_g)), float(m.group(size_g)), m.group(rg_g) if rg_g else None, m.group(body_g)); break
            if hit: break
        if hit: break
    if not hit:
        sys.exit(f'{label}: no block has "{para["find3d"]}" or "{para["find"]}"; update tests/fixtures/guides-edits.json')
    kind, m, tl, size, color, body = hit
    room = len(re.findall(r'T\*', body))
    lines = wrap(para['runs'], size, para['width'])
    if len(lines) > room:
        sys.exit(f'{label}: the words need {len(lines)} lines and the block has {room}; shorten them in tests/fixtures/guides-edits.json')
    head = f'BT 1 0 0 1 {m.group(1)} {m.group(2)} Tm'
    out, cur = ([head, f'{tl:g} TL', color] if color else [head]), None
    for line in lines:
        for text, bold in merged(line):
            f = FONT[bold][0]
            if f != cur:
                out.append(f'/{f} {size:g} Tf' + (f' {tl:g} TL' if not color and cur is None else '')); cur = f
            out.append(f'({esc(text)}) Tj')
        out.append('T*')
    out.append('ET')
    return content[:m.start()] + ' '.join(out) + content[m.end():]


def main():
    for name, ed in EDITS['files'].items():
        path = ROOT / 'public' / 'guides' / f'{name}.pdf'
        writer = PdfWriter(clone_from=PdfReader(str(path)))
        for para in ed['paragraphs']:
            page = writer.pages[para['page']]
            c = page['/Contents'].get_object()
            if not hasattr(c, 'set_data'): sys.exit(f'{name} page {para["page"] + 1}: the page content is not one stream')
            c.set_data(rewrite(page.get_contents().get_data().decode('latin1'), para, f'{name} page {para["page"] + 1}').encode('latin1'))
        for h in EDITS.get('headings', []):
            if h['file'] != name: continue
            page = writer.pages[h['page']]
            c = page['/Contents'].get_object()
            data = page.get_contents().get_data().decode('latin1')
            old, new = f'({h["from"]}) Tj T* ET', f'({h["to"]}) Tj T* ET'
            if data.count(old) + data.count(new) != 1: sys.exit(f'{name} page {h["page"] + 1}: the heading "{h["from"]}" is not in one block')
            c.set_data(data.replace(old, new).encode('latin1'))
        with open(path, 'wb') as f: writer.write(f)
        print(f'wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main()
