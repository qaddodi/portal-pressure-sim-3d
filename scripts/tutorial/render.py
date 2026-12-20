# The tutorial's two PDFs (docs/tutorial.md): public/guides/tutorial.pdf (US Letter) and tutorial-iphone.pdf (390 x 844 pt), from one source.
# Words: tutorial/content.json. Numbers, patients, talks and keys: tutorial/data.json (scripts/tutorial/data.mjs, read from the engine and the app).
# Drawings: scripts/tutorial/draw.py. Fonts: the app's own (public/fonts), instanced to static faces at build time.
# Run through `npm run tutorial` (scripts/tutorial/build.mjs); needs `pip install weasyprint fonttools brotli`.
import html, json, os, re, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import display_font  # noqa: E402
import draw  # noqa: E402
from draw import INK, INK2, INK3, RULE, PANEL, DANGER  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
C = json.load(open(os.path.join(ROOT, 'tutorial', 'content.json'), encoding='utf-8'))
D = json.load(open(os.path.join(ROOT, 'tutorial', 'data.json'), encoding='utf-8'))
N = D['numbers']
draw.CREDIT, draw.AUTHOR = D['credit'], D['author']
draw.BAR_TOP, draw.BAR_THUMB = D['bar']['top'], D['bar']['thumb']
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'public', 'guides')


# ------------------------------------------------------------------------------------------------ fonts
def fonts(tmp):
    """Static faces of the app's variable fonts, renamed so no system font of the same name can stand in for them."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    src = os.path.join(ROOT, 'public', 'fonts')
    faces = [('AppInter', 'inter-latin.woff2', (400, 500, 600)), ('AppSym', 'inter-symbols.woff2', (400, 500, 600)),
             ('AppSerif', display_font.latin_file(), (400, 600)), ('AppSerifSym', 'inter-symbols.woff2', (600,))]
    css = []
    for fam, file, weights in faces:
        for w in weights:
            f = TTFont(os.path.join(src, file))
            if 'fvar' in f:
                axes = {a.axisTag: a.defaultValue for a in f['fvar'].axes}
                axes['wght'] = w
                f = instancer.instantiateVariableFont(f, axes)
            if fam.startswith('AppSerif'):
                # the display face is drawn at its size-adjust, as the app draws it (fonts.css; WeasyPrint does not read size-adjust): more units to the em makes it that much smaller
                f['head'].unitsPerEm = round(f['head'].unitsPerEm / display_font.size_adjust())
            unique = f'Tut{fam}{w}'
            for rec in f['name'].names:
                if rec.nameID in (1, 3, 4, 6, 16, 17, 21, 22):
                    rec.string = unique if rec.nameID != 6 else unique.replace(' ', '')
            f.flavor = None
            path = os.path.join(tmp, f'{unique}.ttf')
            f.save(path)
            css.append(f"@font-face {{ font-family: {fam}; src: url('file://{path}'); font-weight: {w}; }}")
    return '\n'.join(css)


# ------------------------------------------------------------------------------------------------ words
def num(key):
    a, b = key.split('.')
    if a in ('decks', 'limits'): return str(D[a][b])
    return f'{N[a][b]:.1f}'


def md(s):
    """Content markup: **word** is the app's own word (set in 600), {patient.key} a number from data.json."""
    s = html.escape(s, quote=False)
    s = re.sub(r'\{([a-z0-9\-]+\.[a-zA-Z]+)\}', lambda m: num(m.group(1)), s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'“([^”]+)”(?= talk| deck)', r'<span class="talk">\1</span>', s)
    return s.replace('\n', '</p><p>')


def cell(s):
    match = re.fullmatch(r'\{([a-z0-9-]+)\.(hvpg|ppg)\}', s)
    if not match: return f'<td>{md(s)}</td>'
    patient, key = match.groups()
    n = N[patient]
    if key == 'hvpg' and key not in n:
        return '<td>—</td>' if n['stented'] else f'<td>{md(n["hvpgWord"])}</td>'
    prefix = 'PSG ' if key == 'ppg' and n['stented'] else ''
    red = n[key + 'Sev'] == 'danger'
    return f'<td class="{"red" if red else ""}">{prefix}{md(s)}</td>'


def see_table(see):
    head = ''.join(f'<th>{md(c)}</th>' for c in see['cols'])
    rows = ''.join(f'<tr><td>{md(r[0].strip())}</td>{"".join(cell(x) for x in r[1:])}</tr>' if not r[0].startswith('  ')
                   else f'<tr class="sub"><td>{md(r[0].strip())}</td>{"".join(cell(x) for x in r[1:])}</tr>' for r in see['rows'])
    return f'<table class="nums num"><tr>{head}</tr>{rows}</table><p class="unit soft">{md(see["unit"])}</p>'


def steps(ch):
    return '<ol class="steps">' + ''.join(f'<li><span class="n">{i}</span><p>{md(t)}</p></li>' for i, t in enumerate(ch['do'], 1)) + '</ol>'


def menu_data():
    groups = C['tables']['patientGroups']
    by = {g: [p['label'] for p in D['presets'] if p['group'] == g] for g in groups}
    talks = [(t['label'], t['talks'][:4]) for t in D['talks'] if t['label'] != 'More talks'][:3]
    hist = {}
    for h in D['histories']: hist.setdefault(h['group'], []).append(h['name'])
    return {'groups': groups, 'by': by, 'talks': talks, 'histories': list(hist.items())}


DRAW = dict(D, menu=menu_data(), lensGrid=[(l['name'], l['note']) for l in D['lenses']])


def table(kind, phone):
    t = C['tables']
    if kind == 'lenses' and phone:
        rows = ''.join(f'<tr><td><p class="l serif">{md(l)}</p><p class="q">{md(q)}</p></td><td class="k">{md(k)}'
                       + (f'<div class="rb">{draw.ramp_bar("100%")}</div>' if rest else '') + '</td></tr>' for q, l, k, *rest in t['lenses'])
        return f'<table class="grid lens"><tr><th>Lens, and what it answers</th><th>What to look for</th></tr>{rows}</table>'
    if kind == 'tests' and phone:
        rows = ''.join(f'<tr><td class="l serif">{md(a)}</td><td>{md(b)}. <span class="soft">{md(c)}.</span></td></tr>' for a, b, c in t['tests'])
        return f'<table class="grid tests"><tr><th>Tab</th><th>What it shows and what you read</th></tr>{rows}</table>'
    if kind == 'lenses':
        rows = ''.join(f'<tr><td class="q">{md(q)}</td><td class="l serif">{md(l)}</td><td class="k">{md(k)}'
                       + (f'<div class="rb">{draw.ramp_bar("100%")}</div>' if rest else '') + '</td></tr>' for q, l, k, *rest in t['lenses'])
        return f'<table class="grid lens"><tr><th>You are asking</th><th>Lens</th><th>What to look for</th></tr>{rows}</table>'
    if kind == 'tests':
        rows = ''.join(f'<tr><td class="l serif">{md(a)}</td><td>{md(b)}</td><td class="k">{md(c)}</td></tr>' for a, b, c in t['tests'])
        return f'<table class="grid tests"><tr><th>Tab</th><th>What it shows</th><th>What you read</th></tr>{rows}</table>'
    if kind == 'patients':
        out = []
        for g in t['patientGroups']:
            out.append(f'<tr class="grp"><td colspan="3"><p class="kick">{md(g)}</p></td></tr>')
            for p in D['presets']:
                if p['group'] != g: continue
                readings = ''.join(cell('{' + p['id'] + '.' + k + '}') for k in ('hvpg', 'ppg'))
                out.append(f'<tr><td class="l">{md(p["label"])}</td>{readings}</tr>')
        legend = md('mmHg at rest. HVPG ≥{limits.hvpgRed} and PPG ≥{limits.ppgRed} appear in red. After TIPS, read the PSG instead.')
        return (f'<table class="grid pts num"><thead><tr><th>Patient</th><th>HVPG</th><th>PPG / PSG</th></tr></thead><tbody>{"".join(out)}</tbody></table>'
                f'<p class="unit soft">{legend}</p>')
    raise KeyError(kind)


# ------------------------------------------------------------------------------------------------ pages
def toc_rows():
    rows, k = [], 0
    for pi, part in enumerate(C['parts'], 1):
        rows.append(f'<tr class="part"><td colspan="4"><p class="kick">Part {pi} · {md(part["title"])}</p></td></tr>')
        for ch in part['chapters']:
            k += 1
            rows.append(f'<tr class="ch"><td class="n num soft">{k}</td><td class="t serif">{md(ch["title"])}</td>'
                        f'<td class="w">{md(ch["toc"])}</td><td class="m num soft">{ch["minutes"]} min</td></tr>')
    return ''.join(rows)


BACK = ['Settings worth changing', 'Keyboard', 'Abbreviations', 'The thresholds the app uses', 'What the model leaves out']


def cover(phone):
    total = sum(ch['minutes'] for p in C['parts'] for ch in p['chapters'])
    hours = f'about {round(total / 60 * 2) / 2:g} hours'.replace('.5 hours', ' and a half hours')
    if phone:
        parts = ''.join(f'<tr><td class="n num soft">{i}</td><td><p class="pt serif">{md(p["title"])}</p>'
                        f'<p class="pc soft">{len(p["chapters"])} chapters · {sum(c["minutes"] for c in p["chapters"])} min</p></td></tr>'
                        for i, p in enumerate(C['parts'], 1))
        return f'''<section class="cover"><p class="kick">A tutorial</p><h1>{md(C["title"])}</h1><p class="sub">{md(C["subtitle"])}</p>
  <p class="by">{D["author"]}</p><p class="lede">{md(C["phoneLede"])}</p><table class="parts">{parts}</table>
  <p class="disc soft">{md(D["disclaimer"])}</p></section>'''
    count = sum(len(p['chapters']) for p in C['parts'])
    return f'''<section class="cover"><p class="kick">A tutorial</p><h1>{md(C["title"])}</h1><p class="sub">{md(C["subtitle"])}</p>
  <p class="by">{D["author"]}</p>
  <p class="meta">{count} chapters in {len(C["parts"])} parts · {hours} at the app, or fifteen minutes for Part 1 · Mac, iPad and iPhone</p>
  <p class="lede">{md(C["lede"])}</p>
  <table class="toc">{toc_rows()}</table>
  <p class="after"><span class="kick">At the back</span> {" · ".join(BACK)}</p></section>'''


def chapter(pi, part, k, ch, phone):
    kick = f'Chapter {k} · {md(part["title"])}' if phone else f'Part {pi} · {md(part["title"])} · Chapter {k}'
    pic = draw.phone(ch['draw'], DRAW) if phone else draw.mac(ch['draw'], DRAW)
    rings = [int(x) for x in re.findall(r'font-weight="600" fill="#C23F2A"[^>]*>(\d+)<', pic)]
    assert all(r <= len(ch['do']) for r in rings), f'{ch["id"]}: a ring numbers a step that is not there'
    see = see_table(ch['see']) if 'see' in ch else f'<p class="teach">{md(ch["seeText"])}</p>' if 'seeText' in ch else ''
    see = f'<p class="kick">You should see</p>{see}' if see else ''
    teach = f'<p class="kick">What it teaches</p><p class="teach">{md(ch["teach"])}</p>'
    extra = f'<p class="teach extra">{md(ch["extra"])}</p>' if 'extra' in ch else ''
    tbl = table(ch['table'], phone) if 'table' in ch else ''
    note = ''
    if 'phoneNote' in ch and not phone: note = f'<p class="note"><span class="kick">On iPhone</span> {md(ch["phoneNote"])}</p>'
    nxt = f'<div class="next"><p class="kick">Try next</p><p>{md(ch["next"])}</p></div>'
    if phone:
        cap = ''
        pre = f'<p class="teach">{md(ch["phoneNote"])}</p>' if 'phoneNote' in ch else ''
        body = f'<div class="phone">{pic}</div><p class="kick">Do this</p>{steps(ch)}{pre}{see}{teach}{extra}{tbl}{nxt}'
    else:
        cap = '<p class="cap soft">The Mac screen, drawn and simplified; the red numbers are the steps below. iPad is the same.</p>'
        second = (f'<div class="pic2">{draw.presenter()}<p class="cap soft">The Presenter view on a second screen: the line to say, the next slide, the clock.</p></div>'
                  if ch['draw'] == 'present' else '')
        body = (f'<div class="pic{" small" if second else ""}">{pic}</div>{cap}<div class="cols"><div><p class="kick">Do this</p>{steps(ch)}</div>'
                f'<div>{see}{teach}{note}</div></div>{extra}{tbl}' + (f'<div class="pair">{second}{nxt}</div>' if second else nxt))
    return (f'<section class="chap"><p class="kick partname">{kick}</p><h2>{md(ch["title"])}</h2>'
            f'<p class="lead">{md(ch["lead"])} <span class="soft">{ch["minutes"]} minutes.</span></p>{body}</section>')


def back(phone):
    b = C['back']
    s = ''.join(f'<tr><td class="l">{md(a)}</td><td>{md(w)}</td></tr>' for a, w in b['settings'])
    out = [f'<section class="chap"><p class="kick partname">At the back</p><h2>Settings worth changing</h2>'
           f'<p class="lead">The gear on a Mac; Settings in the bar along the bottom on iPhone.</p><table class="grid two">{s}</table>']
    groups = {}
    for x in D['shortcuts']: groups.setdefault(x['group'], []).append(x)
    keys = ''.join(f'<tr class="grp"><td colspan="2"><p class="kick">{md(g)}</p></td></tr>'
                   + ''.join(f'<tr><td class="key">{md(x["keys"])}</td><td>{md(x["what"])}</td></tr>' for x in xs) for g, xs in groups.items())
    out.append(f'<div class="block"><h3>Keyboard</h3><p class="lead">On a Mac, or an iPad with a keyboard. <b>?</b> shows the same table in the app.</p>'
               f'<table class="grid two keys">{keys}</table></div></section>')
    ab = ''.join(f'<tr><td class="key">{md(k)}</td><td>{md(v)}</td></tr>' for k, v in D['abbreviations'])
    out.append(f'<section class="chap"><p class="kick partname">At the back</p><h2>Abbreviations</h2><table class="grid two abbr">{ab}</table></section>')
    th = ''.join(f'<tr><td class="mv"><p class="m">{md(m)}</p><p class="v num">{md(v)}</p></td><td>{md(w)}<p class="s soft">{md(s)}</p></td></tr>'
                 for m, v, w, s in b['thresholds']) if phone else ''.join(f'<tr><td class="m">{md(m)}</td><td class="v num">{md(v)}</td><td>{md(w)}</td><td class="s {"soft" if s == "The model" else ""}">{md(s)}</td></tr>'
                 for m, v, w, s in b['thresholds'])
    out.append(f'''<section class="chap"><p class="kick partname">At the back</p><h2>The thresholds the app uses</h2>
  <p class="lead">The app uses Baveno VIII criteria alongside its own reference bands.</p>
  <table class="grid thr">{'<tr><th>Measure</th><th>What the app says</th></tr>' if phone else '<tr><th>Measure</th><th>Value</th><th>What the app says</th><th>From</th></tr>'}{th}</table>
  <p class="teach">{md(b["thresholdsNote"])}</p>''')
    lo = ''.join(f'<li><p>{md(x)}</p></li>' for x in b['leavesOut'])
    out.append(f'<div class="block"><h3>What the model leaves out</h3><ul class="plain">{lo}</ul>'
               f'<p class="unit soft">Numbers in this tutorial come from the model at engine {D["engine"][:8]}, settled at rest.</p></div></section>')
    return ''.join(out)


def body(phone):
    parts, k = [cover(phone)], 0
    for pi, part in enumerate(C['parts'], 1):
        for ch in part['chapters']:
            k += 1
            parts.append(chapter(pi, part, k, ch, phone))
    parts.append(back(phone))
    return ''.join(parts)


# ------------------------------------------------------------------------------------------------ style
BASE = f'''
* {{ box-sizing: border-box; }}
html {{ color: {INK}; font-family: AppInter, AppSym; font-feature-settings: 'cv11', 'ss01'; }}
body {{ margin: 0; }}
h1, h2, h3, .serif, .talk {{ font-family: AppSerif, AppSerifSym; font-weight: 600; letter-spacing: -.015em; margin: 0; }}
p {{ margin: 0; }}
.kick {{ font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: {INK3}; }}
.partname {{ string-set: part content(); }}
.soft {{ color: {INK3}; }}
b {{ font-weight: 600; color: {INK}; }}
table {{ border-collapse: collapse; width: 100%; }}
.num {{ font-variant-numeric: tabular-nums; }}
.red, .grid td.red {{ color: {DANGER}; font-weight: 600; }}
section.chap, section.cover {{ break-before: page; }}
section.cover {{ break-before: auto; }}
.pic svg, .phone svg, .pic2 svg {{ display: block; width: 100%; }}
.steps {{ list-style: none; padding: 0; }}
.steps li {{ display: flex; break-inside: avoid; }}
.steps .n {{ font-family: AppSerif; font-weight: 600; color: {DANGER}; flex: none; }}
.nums th {{ font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: {INK3}; text-align: right; border-bottom: 1pt solid {INK}; }}
.nums td {{ text-align: right; border-bottom: .5pt solid {RULE}; }}
.nums td:first-child, .nums th:first-child {{ text-align: left; color: {INK2}; font-weight: 500; }}
.nums tr.sub td:first-child {{ padding-left: 1.2em; }}
.teach {{ color: {INK2}; }}
.next {{ border-top: 1pt solid {INK}; break-inside: avoid; }}
.next p:last-child {{ color: {INK2}; }}
.grid th {{ font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: {INK3}; text-align: left; border-bottom: 1pt solid {INK}; }}
.grid td {{ vertical-align: top; border-bottom: .5pt solid {RULE}; color: {INK2}; }}
.grid tr {{ break-inside: avoid; }}
.grid tr.grp td {{ border-bottom: none; }}
.grid .l, .grid .m, .grid .key {{ color: {INK}; font-weight: 500; }}
.grid .l.serif {{ font-weight: 600; }}
.grid .v {{ color: {INK}; font-weight: 600; white-space: nowrap; }}
.pts tr.grp {{ break-after: avoid; }}
.pts td:last-child, .pts th:last-child {{ white-space: nowrap; }}
.pts td:nth-child(n+2), .pts th:nth-child(n+2) {{ text-align: right; }}
.plain {{ list-style: none; padding: 0; }}
.plain li {{ border-bottom: .5pt solid {RULE}; color: {INK2}; }}
.block {{ break-inside: avoid; }}
'''


def letter_css(fontcss):
    return fontcss + BASE + f'''
@page {{ size: Letter; margin: 14mm 16mm 17mm;
  @bottom-left {{ content: "{D["credit"]}"; font: 500 7pt AppInter; color: {INK3}; vertical-align: top; padding-top: 4mm; }}
  @bottom-right {{ content: string(part) " · " counter(page) " of " counter(pages); font: 500 7pt AppInter; color: {INK3}; vertical-align: top; padding-top: 4mm; }} }}
@page :first {{ @bottom-right {{ content: "Contents · " counter(page) " of " counter(pages); }} }}
.kick {{ font-size: 7.3pt; }}
h1 {{ font-size: 28pt; line-height: 1.08; margin-top: 2mm; }}
h2 {{ font-size: 22pt; line-height: 1.12; margin-top: 1.2mm; }}
h3 {{ font-size: 15pt; margin-top: 9mm; }}
.sub {{ font: 500 12.5pt/1.3 AppInter; color: {INK2}; margin-top: 2mm; }}
.by {{ font-size: 10pt; font-weight: 500; margin-top: 4mm; }}
.meta {{ font-size: 8.5pt; color: {INK3}; margin-top: 1mm; }}
.lede {{ font-size: 9.2pt; line-height: 1.5; color: {INK2}; margin-top: 5mm; }}
.toc {{ margin-top: 5mm; border-top: 1.2pt solid {INK}; }}
.toc td {{ vertical-align: baseline; }}
.toc tr.part td {{ padding: 2.6mm 0 .5mm; }}
.toc tr.ch td {{ padding: .9mm 0; border-bottom: .5pt solid {RULE}; }}
.toc .n {{ width: 8mm; font-size: 9pt; }}
.toc .t {{ width: 76mm; font-size: 10pt; }}
.toc .w {{ font-size: 8.2pt; color: {INK2}; padding-right: 4mm; }}
.toc .m {{ width: 14mm; text-align: right; font-size: 8pt; white-space: nowrap; }}
.after {{ margin-top: 4mm; font-size: 8.5pt; color: {INK2}; }} .after .kick {{ margin-right: 2mm; }}
.lead {{ font-size: 10.5pt; line-height: 1.4; color: {INK2}; margin-top: 1.6mm; }}
.pic {{ width: 166mm; margin: 4mm auto 0; }} .pic.small {{ width: 120mm; }}
.pair {{ margin-top: 6mm; }} .pic2 {{ float: right; width: 80mm; }} .pic2 .cap {{ text-align: left; }} .pair .next {{ margin: 0 88mm 0 0; }}
.cap {{ font-size: 7.6pt; margin-top: 1.5mm; text-align: center; }}
.cols {{ display: flex; gap: 9mm; margin-top: 5mm; }}
.cols > div {{ flex: 1; }}
.cols > div > .kick + * {{ margin-top: 1.6mm; }}
.cols .kick + .teach, .cols .unit + .kick {{ margin-top: 1.6mm; }}
.cols .unit + .kick, .cols .teach + .kick {{ margin-top: 4.5mm; }}
.steps {{ margin: 0; }}
.steps li {{ gap: 3mm; margin-top: 2mm; font-size: 9.2pt; line-height: 1.45; }}
.steps .n {{ font-size: 11pt; width: 3.5mm; line-height: 1.25; }}
.note {{ font-size: 9.2pt; line-height: 1.5; color: {INK2}; margin-top: 4.5mm; }} .note .kick {{ display: block; margin-bottom: 1.6mm; }}
.nums {{ font-size: 9.2pt; }}
.nums th {{ font-size: 7pt; padding: 0 0 1.2mm 2mm; }}
.nums td {{ padding: 1.2mm 0 1.2mm 2mm; }}
.unit {{ font-size: 7.4pt; margin-top: 1.2mm; }}
.teach {{ font-size: 9.2pt; line-height: 1.5; }}
.extra {{ margin-top: 4mm; }}
.next {{ margin-top: 6mm; padding-top: 2.6mm; }}
.next p:last-child {{ font-size: 9.2pt; line-height: 1.5; margin-top: 1.2mm; }}
.grid {{ margin-top: 5mm; }}
.grid th {{ font-size: 7pt; padding: 0 3mm 1.4mm 0; }}
.grid td {{ padding: 1.8mm 3mm 1.8mm 0; font-size: 8.8pt; line-height: 1.4; }}
.grid tr.grp td {{ padding: 3.2mm 0 0; }}
.lens .q {{ width: 62mm; }} .lens .l, .tests .l {{ width: 30mm; font-size: 10pt; }}
.rb {{ margin-top: 1.5mm; width: 72mm; }}
.two td:first-child {{ width: 46mm; }}
.keys td:first-child, .abbr td:first-child {{ width: 30mm; }}
.thr .m {{ width: 32mm; }} .thr .v {{ width: 40mm; }} .thr .s {{ width: 22mm; font-size: 8pt; }}
.thr + .teach {{ margin-top: 6mm; }}
.pts td:nth-child(2) {{ white-space: nowrap; }}
.plain {{ margin: 3mm 0 0; }} .plain li {{ padding: 2mm 0; font-size: 9.2pt; line-height: 1.5; }}
'''


def phone_css(fontcss):
    return fontcss + BASE + f'''
@page {{ size: 390pt 844pt; margin: 52pt 24pt 54pt;
  @bottom-left {{ content: "{D["credit"]}"; font: 500 10pt AppInter; color: {INK3}; vertical-align: top; padding-top: 18pt; }}
  @bottom-right {{ content: counter(page) " of " counter(pages); font: 500 10pt AppInter; color: {INK3}; vertical-align: top; padding-top: 18pt; }} }}
.kick {{ font-size: 10pt; }}
h1 {{ font-size: 31pt; line-height: 1.08; margin-top: 6pt; }}
h2 {{ font-size: 26pt; line-height: 1.1; margin-top: 4pt; }}
h3 {{ font-size: 20pt; margin-top: 26pt; }}
.sub {{ font: 500 15pt/1.32 AppInter; color: {INK2}; margin-top: 10pt; }}
.by {{ font-size: 13pt; font-weight: 500; margin-top: 14pt; }}
.lede {{ font-size: 14pt; line-height: 1.45; color: {INK2}; margin-top: 22pt; }}
.parts {{ margin-top: 18pt; border-top: 1.2pt solid {INK}; }}
.parts td {{ padding: 8pt 0; border-bottom: .6pt solid {RULE}; vertical-align: baseline; }}
.parts .n {{ width: 22pt; font-size: 13pt; }}
.pt {{ font-size: 16pt; }} .pc {{ margin-top: 2pt; font-size: 12pt; }}
.disc {{ font-size: 11pt; line-height: 1.4; margin-top: 16pt; }}
.lead {{ font-size: 14pt; line-height: 1.4; color: {INK2}; margin-top: 6pt; }}
.phone {{ margin: 18pt auto 0; width: 262pt; break-after: page; }}
.steps {{ margin: 4pt 0 0; }}
.steps li {{ gap: 10pt; margin-top: 9pt; font-size: 14pt; line-height: 1.42; }}
.steps .n {{ font-size: 16pt; width: 12pt; line-height: 1.2; }}
.steps + .teach {{ margin-top: 12pt; }}
.chap > .kick:not(.partname) {{ margin-top: 22pt; }}
.chap > .kick + .teach, .chap > .kick + table {{ margin-top: 6pt; }}
.nums {{ font-size: 15pt; break-inside: avoid; }}
.nums th {{ font-size: 10pt; padding: 0 0 5pt 6pt; }}
.nums td {{ padding: 7pt 0 7pt 6pt; }}
.unit {{ font-size: 11pt; margin-top: 5pt; }}
.teach {{ font-size: 14pt; line-height: 1.45; }}
.extra {{ margin-top: 12pt; }}
.next {{ margin-top: 24pt; padding-top: 10pt; }}
.next p:last-child {{ font-size: 14pt; line-height: 1.45; margin-top: 6pt; }}
.grid {{ margin-top: 16pt; }}
.grid th {{ font-size: 10pt; padding: 0 8pt 5pt 0; }}
.grid td {{ padding: 7pt 8pt 7pt 0; font-size: 12.5pt; line-height: 1.4; }}
.grid tr.grp td {{ padding: 12pt 0 0; }}
.lens td:first-child {{ width: 150pt; }} .lens .l {{ font-size: 14pt; color: {INK}; }} .lens .q {{ margin-top: 2pt; }}
.tests .l {{ width: 92pt; font-size: 14pt; }}
.rb {{ display: none; }}
.two td:first-child {{ width: 120pt; }}
.keys td:first-child, .abbr td:first-child {{ width: 80pt; }}
.thr td.mv {{ width: 120pt; }} .thr .m {{ color: {INK}; font-weight: 500; }} .thr .v {{ margin-top: 2pt; }}
.thr .s {{ margin-top: 3pt; font-size: 11pt; }}
.thr + .teach {{ margin-top: 14pt; }}
.plain {{ margin: 8pt 0 0; }} .plain li {{ padding: 8pt 0; font-size: 14pt; line-height: 1.45; }}
'''


def main():
    import weasyprint
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        fc = fonts(tmp)
        for name, phone in (('tutorial', False), ('tutorial-iphone', True)):
            css = phone_css(fc) if phone else letter_css(fc)
            doc = f'<html lang="en"><head><meta charset="utf-8"><title>{html.escape(C["title"])}</title><meta name="author" content="{D["author"]}">' \
                  f'<style>{css}</style></head><body>{body(phone)}</body></html>'
            if os.environ.get('TUTORIAL_HTML'): open(os.path.join(tmp, '..', f'{name}.html'), 'w').write(doc)
            pdf = weasyprint.HTML(string=doc, base_url=ROOT).render()
            pdf.write_pdf(os.path.join(OUT, f'{name}.pdf'))
            print(f'{name}.pdf: {len(pdf.pages)} pages')
            display_font.stamp(f'public/guides/{name}.pdf')


if __name__ == '__main__':
    main()
