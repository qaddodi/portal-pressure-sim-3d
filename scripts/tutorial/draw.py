# The tutorial's screen drawings (docs/tutorial.md): the app's screen drawn in its own ink, simplified, with red rings and red step numbers.
# Drawn, never captured (owner, 1 Dec 2026, "1.1"). Colors: the paper ink of the lecture notes (src/ui/deck/handout.ts), the ratings of
# src/ui/styles/tokens.css and the pressure ramp of src/scene/lenses/pressure-ramp.ts (light look). Words are the app's own; the content's
# test checks the ones the steps name.
INK, INK2, INK3, RULE, PANEL, PAPER, GROUND = '#1b1a18', '#45423d', '#75716a', '#d8d3c9', '#f6f3ed', '#ffffff', '#fbfaf7'
ACCENT, OK, CAUTION, DANGER = '#2E4BB8', '#157A58', '#B07A0A', '#C23F2A'
RAMP = [('#98B9D1', 0), ('#73A0CE', 5), ('#647CEC', 10), ('#8852E3', 12), ('#920181', 20), ('#4F023B', 30)]
ARTERY = '#c8503c'
# The copyright and the author line come from the app's words (src/ui/shell/words.ts) through tutorial/data.json; render.py sets them.
CREDIT = AUTHOR = ''


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def ramp(p):
    for (c0, p0), (c1, p1) in zip(RAMP, RAMP[1:]):
        if p <= p1:
            t = max(0, (p - p0) / (p1 - p0))
            a = [int(c0[i:i + 2], 16) for i in (1, 3, 5)]
            b = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]
            return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))
    return RAMP[-1][0]


def tw(s, size, weight=500):
    """A string's width in Inter, near enough to place the next word."""
    k = 0.56 if weight < 600 else 0.585
    narrow = sum(1 for ch in str(s) if ch in 'iIl.,:;’\'|() 1')
    return size * (k * (len(str(s)) - narrow) + 0.3 * narrow)


def text(x, y, s, size=15, weight=500, fill=INK, anchor='start', fam='AppInter', extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{esc(s)}</text>'


def halo(x, y, s, size=15, weight=500, fill=INK, anchor='middle', w=5, ground=GROUND):
    return (text(x, y, s, size, weight, ground, anchor, extra=f'stroke="{ground}" stroke-width="{w}" stroke-linejoin="round"')
            + text(x, y, s, size, weight, fill, anchor))


def rect(x, y, w, h, r=0, fill='none', stroke='none', sw=1.5, extra=''):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def tube(pts, col, w=16):
    d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w + 5}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')


class Sheet:
    """One drawing: shapes plus named boxes the steps can ring."""

    def __init__(self, w, h):
        self.w, self.h, self.parts, self.boxes = w, h, [], {}

    def add(self, *s):
        self.parts.extend(s)

    def box(self, name, x, y, w, h, side='right'):
        self.boxes[name] = (x, y, w, h, side)

    def svg(self, rings, mark_size=24, pad=8):
        out = list(self.parts)
        for n, name in rings:
            x, y, w, h, side = self.boxes[name]
            out.append(rect(x - 5, y - 4, w + 10, h + 8, r=min(14, (h + 8) / 2), stroke=DANGER, sw=4))
            m = mark_size
            if side == 'right': mx, my = x + w + 7 + m * .32, y + h / 2 + m * .36
            elif side == 'left': mx, my = x - 7 - m * .32, y + h / 2 + m * .36
            elif side == 'below': mx, my = x + w / 2, y + h + 6 + m * .8
            else: mx, my = x + w / 2, y - 10
            out.append(halo(mx, my, str(n), m, 600, DANGER))
        return (f'<svg viewBox="-{pad} -{pad} {self.w + 2 * pad} {self.h + 2 * pad}" xmlns="http://www.w3.org/2000/svg">' + ''.join(out) + '</svg>')


# ---------------------------------------------------------------------------------------------------------------- figures
def circuit(S, ox, oy, s, nums, labels=True):
    P = lambda x, y: (ox + x * s, oy + y * s)
    pv, sin, hv, ivc, ra = nums.get('pv', 8), (nums.get('pv', 8) + nums.get('fhvp', 5)) / 2 + 2, nums.get('fhvp', 5), nums.get('ivc', 4), nums.get('ra', 4)
    S.add(tube([P(40, 120), P(170, 120)], ramp(pv + 1), 14 * s),
          tube([P(40, 220), P(130, 220), P(170, 140)], ramp(pv + 1), 14 * s),
          tube([P(170, 130), P(330, 130)], ramp(pv), 20 * s),
          rect(*P(330, 60), 190 * s, 140 * s, r=26 * s, fill=ramp(sin), stroke=INK, sw=2.5 * s, extra='fill-opacity=".28"'))
    for k in range(5):
        y = 82 + k * 24
        a, b, c, d = P(345, y), P(400, y - 8), P(450, y + 8), P(505, y)
        S.add(f'<path d="M{a[0]:.1f},{a[1]:.1f} C{b[0]:.1f},{b[1]:.1f} {c[0]:.1f},{c[1]:.1f} {d[0]:.1f},{d[1]:.1f}" stroke="{ramp(pv - k * (pv - hv) / 5)}" stroke-width="{5 * s}" fill="none" stroke-linecap="round"/>')
    S.add(tube([P(520, 130), P(640, 130)], ramp(hv), 18 * s), tube([P(640, 130), P(760, 130)], ramp(ivc), 24 * s),
          f'<circle cx="{P(800, 130)[0]:.1f}" cy="{P(800, 130)[1]:.1f}" r="{36 * s:.1f}" fill="{ramp(ra)}" stroke="{INK}" stroke-width="{2.5 * s}"/>')
    f = 17 * s
    v = (lambda k: f' {nums[k]:.1f}') if labels else (lambda k: '')
    S.add(halo(*P(250, 96), 'Portal vein' + v('pv'), f), halo(*P(425, 232), 'Sinusoids', f), halo(*P(580, 96), 'Hepatic vein' + v('fhvp'), f),
          halo(*P(800, 196), 'Right atrium' + v('ra'), f), halo(*P(98, 262), 'Splenic vein', f), halo(*P(98, 94), 'SMV', f))
    S.box('fig-liver', *P(330, 60), 190 * s, 140 * s)
    S.box('fig-pv', *P(170, 118), 160 * s, 24 * s, 'below')
    S.box('fig-ra', *P(764, 94), 72 * s, 72 * s, 'right')


def anatomy(S, ox, oy, s, nums):
    P = lambda x, y: (ox + x * s, oy + y * s)
    pv = nums.get('pv', 8)
    liver = 'M{0},{1} C{2},{3} {4},{5} {6},{7} C{8},{9} {10},{11} {12},{13} C{14},{15} {16},{17} {0},{1} Z'.format(
        *[f'{c:.1f}' for xy in [P(120, 120), P(220, 40), P(470, 40), P(560, 110), P(600, 160), P(470, 250), P(330, 230), P(230, 220), P(110, 210)] for c in xy])
    S.add(f'<path d="{liver}" fill="#e9d6cc" stroke="{INK}" stroke-width="{2.5 * s}"/>',
          f'<ellipse cx="{P(720, 200)[0]:.1f}" cy="{P(720, 200)[1]:.1f}" rx="{70 * s:.1f}" ry="{44 * s:.1f}" fill="#d9c3cf" stroke="{INK}" stroke-width="{2.5 * s}"/>',
          tube([P(300, 30), P(300, -30)], ramp(nums.get('ivc', 4)), 22 * s),
          tube([P(660, 210), P(520, 260), P(380, 250), P(330, 190)], ramp(pv + 1), 15 * s),
          tube([P(430, 400), P(420, 300), P(380, 250)], ramp(pv + 1), 15 * s),
          tube([P(380, 250), P(340, 180)], ramp(pv), 20 * s),
          f'<circle cx="{P(300, -60)[0]:.1f}" cy="{P(300, -60)[1]:.1f}" r="{30 * s:.1f}" fill="{ramp(nums.get("ra", 4))}" stroke="{INK}" stroke-width="{2.5 * s}"/>')
    f = 17 * s
    S.add(halo(*P(330, 130), 'Liver', f), halo(*P(720, 275), 'Spleen', f), halo(*P(470, 330), 'SMV', f), halo(*P(250, 285), 'Portal vein', f))


def lobule(S, cx, cy, r, zones=True, stain=False):
    import math
    pts = [(cx + r * math.cos(math.pi / 6 + k * math.pi / 3), cy + r * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
    hexd = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'
    S.add(f'<path d="{hexd}" fill="#f1e4dc" stroke="{INK}" stroke-width="2.5"/>')
    if zones:
        for k, (f, c) in enumerate([(1, '#e9cdbf'), (.66, '#efd9cd'), (.36, '#f5e7df')]):
            d = 'M' + ' L'.join(f'{cx + (x - cx) * f:.1f},{cy + (y - cy) * f:.1f}' for x, y in pts) + ' Z'
            S.add(f'<path d="{d}" fill="{c}" stroke="{RULE}" stroke-width="1"/>')
    for x, y in pts:
        S.add(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{cx:.1f}" y2="{cy:.1f}" stroke="{ramp(9)}" stroke-width="5" stroke-linecap="round"/>')
        for t in (.33, .66):
            S.add(f'<line x1="{x + (cx - x) * 0:.1f}" y1="{y:.1f}" x2="{cx:.1f}" y2="{cy:.1f}" stroke="none"/>')
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        for t in (.25, .5, .75):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            S.add(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{cx:.1f}" y2="{cy:.1f}" stroke="{ramp(8)}" stroke-width="3.2" stroke-linecap="round" stroke-opacity=".8"/>')
    if stain:
        for x, y in pts:
            S.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="26" fill="#6f8fd6" fill-opacity=".55"/>')
    for x, y in pts:
        S.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="13" fill="{ramp(9)}" stroke="{INK}" stroke-width="2"/>',
              f'<circle cx="{x + 12:.1f}" cy="{y - 8:.1f}" r="5" fill="{ARTERY}" stroke="{INK}" stroke-width="1.5"/>')
    S.add(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="20" fill="{ramp(6)}" stroke="{INK}" stroke-width="2.5"/>')
    S.add(halo(cx, cy + 50, 'Central vein', 16), halo(pts[0][0] + 16, pts[0][1] + 34, 'Portal triad', 16, anchor='middle'))
    if zones:
        for f, z in ((.8, 'Zone 1'), (.5, 'Zone 2'), (.2, 'Zone 3')):
            S.add(halo(cx - f * r * .866, cy - f * r * .5 + 5, z, 14, 600, INK2))
    S.box('fig-cv', cx - 22, cy - 22, 44, 44, 'right')
    S.box('fig-triad', pts[0][0] - 15, pts[0][1] - 15, 30, 30, 'right')


# ---------------------------------------------------------------------------------------------------------------- panels (x, y, w: the card's box)
def card_frame(S, x, y, w, h, kicker, title):
    S.add(rect(x, y, w, h, 20, PAPER, RULE, extra='fill-opacity=".95"'))
    if kicker: S.add(text(x + 22, y + 34, kicker.upper(), 12, 600, INK3, extra='letter-spacing=".7"'))
    S.add(text(x + 22, y + (62 if kicker else 42), title, 22, 600, INK, fam='AppSerif'))
    return y + (84 if kicker else 64)


def seg(S, x, y, w, items, on, name=None, h=40):
    S.add(rect(x, y, w, h, 10, PANEL))
    n = len(items)
    cw = w / n
    for i, it in enumerate(items):
        if i == on:
            S.add(rect(x + i * cw + 4, y + 4, cw - 8, h - 8, 8, PAPER, RULE, 1))
            if name: S.box(name, x + i * cw + 4, y + 4, cw - 8, h - 8, 'below')
        S.add(text(x + i * cw + cw / 2, y + h / 2 + 5, it, 14, 600 if i == on else 500, INK if i == on else INK2, 'middle'))


def tabs(S, x, y, w, items, on, name):
    """The Tests card's tab row; it runs on past the card's edge, so it fades out there."""
    S.add(rect(x, y, w, 40, 10, PANEL))
    cx = x + 12
    for i, it in enumerate(items):
        tw_ = tw(it, 14, 600 if i == on else 500)
        if cx + tw_ > x + w - 6: break
        if i == on:
            S.add(rect(cx - 8, y + 4, tw_ + 16, 32, 8, PAPER, RULE, 1))
            S.box(name, cx - 8, y + 4, tw_ + 16, 32, 'below')
        S.add(text(cx, y + 25, it, 14, 600 if i == on else 500, INK if i == on else INK2))
        cx += tw_ + 22
    S.add(f'<defs><linearGradient id="tf{int(y)}" x1="0" x2="1"><stop offset="0" stop-color="{PANEL}" stop-opacity="0"/><stop offset="1" stop-color="{PANEL}"/></linearGradient></defs>',
          rect(x + w - 60, y, 60, 40, 10, f'url(#tf{int(y)})'))


def button(S, x, y, w, label, dark=False, name=None, h=40, side='left'):
    S.add(rect(x, y, w, h, 9, INK if dark else PAPER, 'none' if dark else INK3, 1.2),
          text(x + w / 2, y + h / 2 + 5, label, 14.5, 600, PAPER if dark else INK, 'middle'))
    if name: S.box(name, x, y, w, h, side)


def trace(x, y, w, h, lo, hi, scale=25):
    pts = []
    for i in range(121):
        t = i / 120
        if t < .42: v = lo + .45 * ((i % 8) in (2, 3))
        elif t < .55: v = lo + (hi - lo) * ((t - .42) / .13) ** .7
        else: v = hi + .3 * ((i % 8) in (2, 3))
        pts.append((x + t * w, y + h - v / scale * h))
    return 'M' + ' L'.join(f'{a:.1f},{b:.1f}' for a, b in pts)


TEST_TABS = ['Pressure', 'IR', 'Doppler', 'Endoscopy', 'Ascites', 'FibroScan', 'Readouts', 'Trials']


def panel_ir(S, x, y, w, n):
    yy = card_frame(S, x, y, w, 470, 'Tests', 'IR (HVPG)')
    tabs(S, x + 18, yy - 6, w - 36, TEST_TABS, 1, 'ir-tab')
    my = yy + 48
    S.add(rect(x + 18, my, w - 36, 190, 10, '#1f2124'))
    for v in (5, 10, 15, 20):
        ly = my + 190 - 14 - v / 25 * 162
        S.add(f'<line x1="{x + 52}" y1="{ly:.1f}" x2="{x + w - 30}" y2="{ly:.1f}" stroke="#3a3d42"/>', text(x + 30, ly + 5, v, 12, 500, '#9aa0a6'))
    S.add(f'<path d="{trace(x + 54, my + 14, w - 90, 162, n["fhvp"], n["whvp"])}" fill="none" stroke="#e8e6e1" stroke-width="2.4"/>')
    ry = my + 226
    for i, (k, col) in enumerate([('fhvp', INK), ('whvp', INK), ('hvpg', DANGER if n['hvpg'] >= 10 else INK)]):
        S.add(text(x + 22 + i * 110, ry, k.upper(), 12, 600, INK3, extra='letter-spacing=".7"'), text(x + 22 + i * 110, ry + 32, f'{n[k]:.1f}', 30, 600, col))
    button(S, x + 22, ry + 60, 150, 'Measure HVPG', True, 'measure')
    button(S, x + 184, ry + 60, 110, 'PPG by IR', False, 'ppg-ir')


def tile(S, x, y, w, name, val, word, unit, frac, sev):
    col = {'ok': OK, 'caution': CAUTION, 'danger': DANGER}[sev]
    S.add(text(x, y, name, 15, 500, INK2), text(x + w, y, word, 13, 600, col, 'end'),
          text(x, y + 34, f'{val:.1f}', 28, 600, INK), text(x + tw(f'{val:.1f}', 28, 600) + 6, y + 34, unit, 13, 500, INK3),
          rect(x, y + 46, w, 6, 3, PANEL), rect(x, y + 46, max(6, w * frac), 6, 3, col),
          f'<line x1="{x}" y1="{y + 66}" x2="{x + w}" y2="{y + 66}" stroke="{RULE}"/>')


def sev_h(v): return 'danger' if v >= 10 else 'caution' if v > 5 else 'ok'
def sev_p(v): return 'danger' if v >= 12 else 'caution' if v >= 6 else 'ok'
def sev_v(v): return 'danger' if v >= 15 else 'caution' if v > 10 else 'ok'


def panel_readouts(S, x, y, w, n):
    yy = card_frame(S, x, y, w, 420, 'Tests', 'Readouts')
    tabs(S, x + 18, yy - 6, w - 36, TEST_TABS[4:], 2, 'readouts-tab')
    yy += 66
    S.add(text(x + 22, yy, 'PRESSURE', 12, 600, INK3, extra='letter-spacing=".7"'))
    words = {'ok': 'Normal', 'caution': 'Mild', 'danger': 'CSPH'}
    for i, (k, nm, sv, word, sc) in enumerate([('hvpg', 'HVPG', sev_h(n['hvpg']), words[sev_h(n['hvpg'])], 25), ('ppg', 'PPG', sev_p(n['ppg']), {'ok': 'Under 6', 'caution': '6 to 11.9', 'danger': '12 or more'}[sev_p(n['ppg'])], 25),
                                                ('pv', 'Portal pressure', sev_v(n['pv']), {'ok': 'Normal', 'caution': 'High', 'danger': 'Severe'}[sev_v(n['pv'])], 35)]):
        ty = yy + 30 + i * 82
        tile(S, x + 22, ty, w - 44, nm, n[k], word, 'mmHg', n[k] / sc, sv)
        if k == 'hvpg': S.box('tile-hvpg', x + 16, ty - 18, w - 32, 76, 'left')


def panel_why(S, x, y, w, n):
    yy = card_frame(S, x, y, w, 360, 'Why?', 'HVPG')
    S.add(text(x + 22, yy, f'The HVPG is {n["hvpg"]:.1f} mmHg.', 16, 500, INK), text(x + 22, yy + 24, 'Most of it is the liver’s resistance.', 16, 500, INK2))
    S.add(text(x + 22, yy + 70, 'CONTRIBUTION OF EACH CHANGE · mmHg', 12, 600, INK3, extra='letter-spacing=".7"'))
    for i, (lab, f0, f1, col) in enumerate([('Cirrhosis', 0, .78, DANGER), ('Carvedilol', .58, .78, ACCENT), ('Interaction and other', .78, .84, '#9a968e')]):
        ry = yy + 100 + i * 44
        S.add(text(x + 22, ry + 6, lab, 14, 500, INK2), rect(x + 22, ry + 14, w - 44, 10, 5, PANEL), rect(x + 22 + (w - 44) * f0, ry + 14, (w - 44) * (f1 - f0), 10, 5, col))
    S.add(text(x + 22, yy + 250, 'Red raises the value, blue lowers it.', 13, 500, INK3))


def panel_vessel(S, x, y, w, n, clot):
    yy = card_frame(S, x, y, w, 400, 'Vein', 'Portal vein')
    S.add(text(x + w - 22, y + 62, 'Occluded' if clot else 'Patent', 15, 600, DANGER if clot else OK, 'end'))
    for i, (lab, val, f) in enumerate([('Stenosis', '0%', 0), ('Thrombus', '100%' if clot else '0%', 1 if clot else 0)]):
        ry = yy + 14 + i * 64
        S.add(text(x + 22, ry, lab, 15, 600, INK), text(x + w - 22, ry, val, 15, 600, INK, 'end'),
              rect(x + 22, ry + 16, w - 44, 6, 3, PANEL), rect(x + 22, ry + 16, max(0.1, (w - 44) * f), 6, 3, INK2),
              f'<circle cx="{x + 22 + (w - 44) * f:.1f}" cy="{ry + 19}" r="10" fill="{PAPER}" stroke="{INK3}" stroke-width="1.5"/>')
        S.box('thrombus' if i else 'stenosis', x + 16, ry - 18, w - 32, 48, 'left')
    button(S, x + 22, yy + 150, 140, 'Doppler', False, 'doppler')
    button(S, x + 174, yy + 150, 140, 'Shunt', False, 'shunt')
    S.add(text(x + 22, yy + 236, f'Portal pressure {n["pv"]:.1f} mmHg', 15, 500, INK2))


def panel_treat(S, x, y, w, n):
    yy = card_frame(S, x, y, w, 470, None, 'Treat')
    seg(S, x + 18, yy - 10, w - 36, ['Drugs', 'Fluids', 'Procedures'], 0, 'drugs-tab')
    rows = [('Propranolol', 'Nonselective beta-blocker.', False), ('Carvedilol', 'NSBB with α1 blockade.', True), ('Terlipressin', 'Vasopressin analog.', False), ('Octreotide', 'Somatostatin analog.', False)]
    for i, (lab, note, on) in enumerate(rows):
        ry = yy + 58 + i * 70
        S.add(rect(x + 22, ry - 16, 22, 22, 5, INK if on else PAPER, INK3, 1.4))
        if on: S.add(f'<path d="M{x + 27},{ry - 5} l5,5 l9,-10" stroke="{PAPER}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        S.add(text(x + 56, ry, lab, 16, 600, INK), text(x + 56, ry + 22, note, 13, 500, INK3), f'<line x1="{x + 22}" y1="{ry + 40}" x2="{x + w - 22}" y2="{ry + 40}" stroke="{RULE}"/>')
        if on: S.box('carvedilol', x + 16, ry - 22, w - 32, 54, 'left')


def panel_gallery(S, x, y, w, h):
    S.add(rect(x, y, w, h, 20, PAPER, RULE, extra='fill-opacity=".97"'), text(x + 22, y + 42, 'Add a card', 22, 600, INK, fam='AppSerif'), text(x + w - 22, y + 42, 'Done', 15, 600, INK, 'end'))
    seg(S, x + 18, y + 64, w - 36, ['Pressure', 'Look inside', 'Decide', 'Course'], 0, 'groups')
    for i, t in enumerate(['Pressure along the circuit', 'Where the blood goes', 'Across the lobule']):
        cy = y + 128 + i * 170
        S.add(rect(x + 18, cy, w - 36, 150, 14, GROUND, RULE), text(x + 36, cy + 30, t, 16, 600, INK, fam='AppSerif'), text(x + w - 36, cy + 30, 'Pin', 14, 600, ACCENT, 'end'))
        if i == 1: S.box('pin', x + w - 70, cy + 12, 40, 26, 'left')
        for k in range(4):
            S.add(rect(x + 36 + k * 70, cy + 120 - 18 - k * 16, 44, 18 + k * 16, 3, ramp(4 + k * 4)))


def panel_history(S, x, y, w, n):
    yy = card_frame(S, x, y, w, 330, None, 'History')
    for i, (d, t) in enumerate([('Day 0', 'Compensated cirrhosis'), ('Day 0', 'Compare from here'), ('Day 182', '+6 months')]):
        ry = yy + 10 + i * 58
        S.add(text(x + 22, ry, d, 13, 500, INK3), text(x + 22, ry + 24, t, 17, 600, INK, fam='AppSerif'), f'<line x1="{x + 22}" y1="{ry + 38}" x2="{x + w - 22}" y2="{ry + 38}" stroke="{RULE}"/>')
    S.box('history-row', x + 16, yy - 6, w - 32, 50, 'left')


def menu_sheet(S, x, y, w, h, tab, data, sel=None):
    S.add(rect(x, y, w, h, 20, PAPER, RULE, extra='fill-opacity=".98"'))
    seg(S, x + 18, y + 18, w - 36, ['Present', 'Patients', 'Histories'], tab, 'menu-tab')
    yy = y + 92
    if tab == 1:
        for grp in data['groups']:
            if yy > y + h - 40: break
            S.add(text(x + 22, yy, grp.upper(), 12, 600, INK3, extra='letter-spacing=".7"'))
            yy += 28
            for lab in data['by'][grp]:
                if yy > y + h - 30: break
                on = lab == sel
                if on:
                    S.add(rect(x + 12, yy - 22, w - 24, 34, 8, PANEL))
                    S.box('patient', x + 12, yy - 22, w - 24, 34, 'right')
                S.add(text(x + 22, yy, lab, 15.5, 600 if on else 500, INK))
                yy += 34
            yy += 8
    elif tab == 0:
        for grp, talks in data['talks']:
            if yy > y + h - 40: break
            S.add(text(x + 22, yy, grp.upper(), 12, 600, INK3, extra='letter-spacing=".7"'))
            yy += 28
            for t in talks:
                on = t == sel
                S.add(text(x + 22, yy, t, 16, 600, INK, fam='AppSerif'))
                if on:
                    S.box('talk', x + 16, yy - 22, tw(t, 16, 600) + 12, 32, 'right')
                    button(S, x + 22, yy + 16, 104, 'Present', True, 'present')
                    button(S, x + 136, yy + 16, 140, 'Presenter view', False, 'presenter', side='right')
                    button(S, x + 22, yy + 66, 104, 'Copy link', False, 'copy-link')
                    button(S, x + 136, yy + 66, 120, 'Print notes', False, 'print-notes', side='right')
                    yy += 116
                yy += 34
            yy += 8
    else:
        for grp, names in data['histories']:
            S.add(text(x + 22, yy, grp.upper(), 12, 600, INK3, extra='letter-spacing=".7"'))
            yy += 28
            for t in names:
                on = t == sel
                S.add(text(x + 22, yy, t, 16, 600, INK, fam='AppSerif'))
                if on: S.box('history', x + 16, yy - 22, tw(t, 16, 600) + 12, 32, 'right')
                yy += 34
            yy += 8


def popover(S, x, y, w, title, rows, on=None, name=None):
    # (a menu of one group has no header: the Show menu since 2 Dec 2026)
    top = 66 if title else 40
    h = top - 12 + len(rows) * 46
    S.add(rect(x, y, w, h, 16, PAPER, RULE, extra='fill-opacity=".98"'))
    if title: S.add(text(x + 20, y + 32, title.upper(), 12, 600, INK3, extra='letter-spacing=".7"'))
    for i, (lab, hint) in enumerate(rows):
        ry = y + top + i * 46
        S.add(text(x + 20, ry, lab, 15.5, 600 if lab == on else 500, INK), text(x + 20, ry + 17, hint, 12.5, 500, INK3))
        if lab == on and name: S.box(name, x + 12, ry - 20, w - 24, 44, 'left')
    return h


def chrome(S, patient, view, lens='Pressure', layers=False, ring=()):
    W, H = S.w, S.h
    S.add(rect(0, 0, W, H, 18, GROUND, INK3, 2))
    w0 = tw(patient, 17, 600) + 74
    S.add(rect(18, 18, w0, 46, 23, PAPER, RULE), text(44, 48, patient, 17, 600),
          f'<path d="M{w0 - 14},38 l6,6 l6,-6" fill="none" stroke="{INK2}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
    S.box('name', 22, 21, w0 - 8, 40, 'right')
    x = 690
    # (one Show menu in every view since 1 Dec 2026: in the lobule it holds the lobule's layers)
    S.add(text(x, 48, 'Show', 16, 500, INK2), text(x + 64, 48, lens, 16, 600, INK))
    S.box('layers' if layers else 'blood', x - 6, 28, 56, 28, 'below')
    lx = x + 64 + tw(lens, 16, 600) + 10
    S.add('<defs><linearGradient id="rg">' + ''.join(f'<stop offset="{p / 30:.3f}" stop-color="{c}"/>' for c, p in RAMP) + '</linearGradient></defs>', rect(lx, 35, 70, 10, 5, 'url(#rg)'))
    S.box('lens', x + 58, 26, lx + 76 - (x + 58), 32, 'below')
    S.add(rect(1010, 18, 412, 46, 23, PAPER, RULE))
    S.box('right', 1014, 22, 404, 38, 'below')
    for t, tx in [('Treat', 1032), ('Tests', 1096), ('Cards', 1162), ('History', 1226)]:
        S.add(text(tx, 48, t, 15.5, 500)); S.box(t.lower(), tx - 4, 28, tw(t, 15.5) + 8, 28, 'below')
    S.add(f'<line x1="1296" y1="30" x2="1296" y2="52" stroke="{RULE}" stroke-width="1.5"/>',
          f'<circle cx="1318" cy="41" r="9" fill="none" stroke="{INK2}" stroke-width="2"/>', text(1338, 48, 'Search', 15.5, 500))
    S.box('settings', 1306, 29, 24, 24, 'below'); S.box('search', 1334, 28, 64, 28, 'below')
    S.add(rect(520, 826, 400, 44, 12, PANEL, RULE))
    for i, v in enumerate(['Circuit', 'Anatomy', 'Lobule', 'Sinusoid']):
        on = v == view
        if on: S.add(rect(524 + i * 98, 830, 94, 36, 9, PAPER, RULE))
        S.add(text(571 + i * 98, 853, v, 15, 600 if on else 500, INK if on else INK2, 'middle'))
        S.box('view-' + v.lower(), 524 + i * 98, 830, 94, 36, 'above')
    S.box('views', 520, 826, 400, 44, 'above')
    S.add(rect(18, 826, 300, 44, 22, PAPER, RULE), f'<path d="M42,836 L42,860 L60,848 Z" fill="{INK}"/>', text(78, 853, '1×    +1 wk   +1 mo   +6 mo', 15, 500, INK2))
    S.box('play', 30, 830, 40, 36, 'above'); S.box('jumps', 116, 832, 196, 32, 'above'); S.box('playbar', 18, 826, 300, 44, 'above')
    S.add(text(W - 20, H - 16, CREDIT, 12, 500, INK3, 'end'))


def phone_chrome(S, patient, view='Circuit', tab=None):
    W, H = S.w, S.h
    S.add(rect(0, 0, W, H, 54, GROUND, INK3, 2.5), rect(140, 12, 110, 32, 16, INK))
    w0 = min(216, tw(patient, 13.5, 600) + 46)
    S.add(rect(14, 58, w0, 40, 20, PAPER, RULE), text(30, 83, patient, 13.5, 600),
          f'<path d="M{w0 - 8},75 l5,5 l5,-5" fill="none" stroke="{INK2}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>')
    S.box('name', 18, 61, w0 - 8, 34, 'below')
    S.add(text(W - 84, 83, 'Pressure', 13.5, 600, INK, 'end'), rect(W - 76, 74, 54, 9, 4.5, 'url(#rgp)'),
          '<defs><linearGradient id="rgp">' + ''.join(f'<stop offset="{p / 30:.3f}" stop-color="{c}"/>' for c, p in RAMP) + '</linearGradient></defs>')
    S.box('lens', W - 150, 66, 130, 26, 'below')
    S.add(rect(0, 712, W, 132, 0, PAPER, 'none', extra='fill-opacity=".96"'), f'<line x1="0" y1="712" x2="{W}" y2="712" stroke="{RULE}" stroke-width="1.5"/>')
    S.add(f'<path d="M24,722 L24,742 L39,732 Z" fill="{INK}"/>', rect(64, 718, 310, 30, 9, PANEL))
    for i, v in enumerate(['Circuit', 'Anatomy', 'Lobule', 'Sinusoid']):
        on = v == view
        if on: S.add(rect(67 + i * 76, 721, 74, 24, 7, PAPER, RULE, 1))
        S.add(text(104 + i * 76, 738, v, 12.5, 600 if on else 500, INK if on else INK2, 'middle'))
    S.box('views', 64, 718, 310, 30, 'above')
    for i, t in enumerate(['Treat', 'Tests', 'Cards', 'Search', 'Figure', 'Settings']):
        cx = 33 + i * 64.8
        S.add(text(cx, 790, t, 12, 600 if t == tab else 500, INK if t == tab else INK2, 'middle'))
        S.box('tab-' + t.lower(), cx - tw(t, 12) / 2 - 6, 774, tw(t, 12) + 12, 24, 'below')
    S.add(rect(130, 828, 130, 5, 2.5, INK))


# ---------------------------------------------------------------------------------------------------------------- one drawing per chapter
def mac(kind, d):
    n = d['numbers']
    S = Sheet(1440, 900)
    csph, healthy = n['csph'], n['healthy']
    if kind == 'overview':
        chrome(S, 'Healthy', 'Circuit'); circuit(S, 260, 300, 1.12, healthy, False)
        return S.svg([(2, 'name'), (3, 'lens'), (4, 'right'), (5, 'views')])
    if kind == 'readouts':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 70, 250, 1.12, csph)
        panel_readouts(S, 1066, 92, 356, csph)
        return S.svg([(1, 'readouts-tab'), (2, 'tile-hvpg'), (3, 'blood'), (4, 'name')])
    if kind == 'views':
        chrome(S, 'Compensated cirrhosis', 'Anatomy'); anatomy(S, 380, 330, 1.0, n['cirr-comp'])
        return S.svg([(1, 'view-anatomy'), (2, 'view-circuit'), (3, 'view-lobule')])
    if kind == 'lens':
        chrome(S, 'Compensated cirrhosis', 'Circuit', 'Pressure drop'); circuit(S, 70, 300, 1.12, n['cirr-comp'], False)
        rows = [(l, h) for l, h in d['lensGrid']]
        popover(S, 900, 76, 300, 'Color the vessels by', rows[:9], 'Pressure drop', 'lens-row')
        return S.svg([(1, 'lens'), (2, 'lens-row')])
    if kind == 'lobule':
        chrome(S, 'Compensated cirrhosis', 'Lobule', layers=True); lobule(S, 420, 470, 250, True)
        popover(S, 820, 76, 300, '', [('Zones 1 to 3', 'Portal tract to central vein'), ('Lymph', 'Where lymph forms and drains'), ('Bile', 'Where bile forms and drains'), ('Labels and flow arrows', 'Set once, in Settings')], 'Zones 1 to 3', 'zones')
        return S.svg([(1, 'layers'), (2, 'zones'), (3, 'fig-triad')])
    if kind == 'tests':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 70, 250, 1.12, csph)
        y = card_frame(S, 1066, 92, 356, 470, 'Tests', 'Pressure')
        tabs(S, 1084, y - 6, 320, TEST_TABS, 0, 'pressure-tab')
        pts = [(0, csph['pv'] + 1), (.3, csph['pv']), (.55, csph['fhvp'] + 1), (.75, csph['ivc']), (1, csph['ra'])]
        px, py, pw, ph = 1100, y + 70, 290, 220
        S.add(f'<line x1="{px}" y1="{py + ph}" x2="{px + pw}" y2="{py + ph}" stroke="{RULE}"/>')
        S.add(f'<path d="M' + ' L'.join(f'{px + t * pw:.1f},{py + ph - v / 25 * ph:.1f}' for t, v in pts) + f'" fill="none" stroke="{INK}" stroke-width="3"/>')
        for t, v in pts: S.add(f'<circle cx="{px + t * pw:.1f}" cy="{py + ph - v / 25 * ph:.1f}" r="6" fill="{ramp(v)}" stroke="{INK}" stroke-width="1.5"/>')
        S.add(text(px, py + ph + 24, 'Splanchnic', 12.5, 500, INK3), text(px + pw, py + ph + 24, 'Right atrium', 12.5, 500, INK3, 'end'))
        seg(S, 1084, y + 340, 220, ['Profile', 'Over time'], 0, 'over-time')
        return S.svg([(1, 'tests'), (2, 'pressure-tab'), (3, 'over-time')])
    if kind == 'ir':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 70, 250, 1.12, csph)
        panel_ir(S, 1066, 92, 356, csph)
        return S.svg([(1, 'name'), (2, 'tests'), (3, 'ir-tab'), (4, 'measure')])
    if kind == 'why':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 70, 250, 1.12, csph)
        panel_readouts(S, 640, 92, 356, csph); panel_why(S, 1066, 92, 356, csph)
        return S.svg([(1, 'tile-hvpg')])
    if kind == 'cards':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 400, 300, .78, csph)
        S.add(rect(18, 92, 340, 300, 20, PAPER, RULE), text(40, 134, 'Pressure along the circuit', 19, 600, fam='AppSerif'))
        for k, (lab, v) in enumerate([('HVPG', csph['hvpg']), ('PPG', csph['ppg'])]):
            S.add(text(40, 186 + k * 70, lab, 14, 600, INK3), rect(110, 172 + k * 70, 220 * v / 25, 18, 4, ramp(v + 6)), text(116 + 220 * v / 25, 187 + k * 70, f'{v:.1f}', 15, 600))
        S.add(rect(18, 408, 340, 300, 20, PAPER, RULE), text(40, 450, 'Baveno VIII path', 19, 600, fam='AppSerif'))
        for k in range(3):
            S.add(rect(60 + k * 90, 500 + k * 40, 120, 34, 6, PANEL, RULE, 1))
        panel_gallery(S, 1002, 82, 420, 716)
        return S.svg([(1, 'cards'), (2, 'pin')])
    if kind == 'patients':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 560, 300, .95, csph)
        menu_sheet(S, 18, 76, 460, 730, 1, d['menu'], 'Clinically significant PH')
        return S.svg([(1, 'menu-tab'), (2, 'patient')])
    if kind == 'vessel':
        chrome(S, 'Healthy', 'Circuit'); circuit(S, 70, 250, 1.12, n['healthy-pv-clot'])
        panel_vessel(S, 1066, 92, 356, n['healthy-pv-clot'], True)
        return S.svg([(1, 'fig-pv'), (2, 'thrombus'), (3, 'doppler')])
    if kind == 'time':
        chrome(S, 'Compensated cirrhosis', 'Circuit'); circuit(S, 70, 250, 1.12, n['cirr-comp'])
        panel_history(S, 1066, 92, 356, n['cirr-comp'])
        return S.svg([(1, 'play'), (2, 'jumps'), (3, 'history')])
    if kind == 'treat':
        chrome(S, 'Clinically significant PH', 'Circuit'); circuit(S, 70, 250, 1.12, n['csph-carvedilol'])
        panel_treat(S, 1066, 92, 356, n['csph-carvedilol'])
        return S.svg([(1, 'treat'), (2, 'carvedilol')])
    if kind == 'histories':
        chrome(S, 'Cirrhosis, first bleed', 'Anatomy'); anatomy(S, 600, 330, .9, n['cirr-decomp'])
        menu_sheet(S, 18, 76, 460, 730, 2, d['menu'], 'Cirrhosis, first bleed')
        S.add(rect(520, 742, 880, 60, 14, PAPER, RULE), text(544, 770, 'Day 42', 16, 600), text(544, 790, 'Stop 3 of 7', 12.5, 500, INK3))
        S.add(f'<line x1="660" y1="772" x2="1240" y2="772" stroke="{INK3}" stroke-width="2"/>')
        for k in range(7): S.add(f'<circle cx="{660 + k * 96.7:.1f}" cy="772" r="{7 if k == 2 else 5}" fill="{INK if k <= 2 else PAPER}" stroke="{INK}" stroke-width="1.5"/>')
        S.add(text(1384, 778, 'Next stop', 15, 600, INK, 'end')); S.box('next-stop', 1304, 758, 84, 28, 'above')
        return S.svg([(1, 'menu-tab'), (2, 'history'), (3, 'next-stop')])
    if kind == 'present':
        chrome(S, 'Healthy', 'Circuit'); circuit(S, 560, 300, .95, healthy, False)
        menu_sheet(S, 18, 76, 460, 730, 0, d['menu'], 'The portal circulation')
        return S.svg([(1, 'menu-tab'), (2, 'present'), (3, 'presenter')])
    if kind == 'notes':
        chrome(S, 'Healthy', 'Circuit')
        menu_sheet(S, 18, 76, 460, 730, 0, d['menu'], 'The portal circulation')
        px, py = 620, 120
        S.add(rect(px, py, 520, 672, 4, PAPER, RULE), text(px + 34, py + 56, 'The portal circulation', 26, 600, fam='AppSerif'), text(px + 34, py + 82, AUTHOR, 14, 500, INK2))
        S.add(f'<line x1="{px + 34}" y1="{py + 100}" x2="{px + 486}" y2="{py + 100}" stroke="{INK}" stroke-width="1.5"/>')
        for col in (0, 1):
            for k in range(13):
                S.add(rect(px + 34 + col * 236, py + 124 + k * 38, 216 - (k % 3) * 30, 8, 4, PANEL))
        S.add(text(px + 34, py + 652, CREDIT, 11, 500, INK3), text(px + 486, py + 652, '1 of 3', 11, 500, INK3, 'end'))
        return S.svg([(1, 'print-notes'), (2, 'copy-link')])
    raise KeyError(kind)


def phone(kind, d):
    n = d['numbers']
    S = Sheet(390, 844)
    csph = n['csph']
    sheet_y = 360

    def sheet(h=340):
        S.add(rect(10, 712 - h - 8, 370, h, 22, PAPER, RULE), rect(170, 712 - h, 50, 5, 2.5, RULE))
        return 712 - h - 8

    if kind == 'overview':
        phone_chrome(S, 'Healthy'); circuit(S, 6, 300, .45, n['healthy'], False)
        return S.svg([(2, 'name'), (3, 'lens'), (4, 'tab-tests'), (5, 'views')], 20)
    if kind in ('readouts', 'why'):
        phone_chrome(S, 'Clinically significant PH', tab='Tests'); circuit(S, 6, 150, .45, csph)
        y = sheet(440)
        (panel_readouts if kind == 'readouts' else panel_why)(S, 10, y, 370, csph)
        return S.svg([(1, 'tab-tests'), (2, 'tile-hvpg')] if kind == 'readouts' else [(1, 'tab-tests')], 20)
    if kind == 'views':
        phone_chrome(S, 'Compensated cirrhosis', 'Anatomy'); anatomy(S, 60, 360, .5, n['cirr-comp'])
        return S.svg([(1, 'views')], 20)
    if kind == 'lens':
        phone_chrome(S, 'Compensated cirrhosis'); circuit(S, 6, 520, .45, n['cirr-comp'], False)
        popover(S, 60, 104, 316, 'Color the vessels by', d['lensGrid'][:7], 'Pressure drop', 'lens-row')
        return S.svg([(1, 'lens'), (2, 'lens-row')], 20)
    if kind == 'lobule':
        phone_chrome(S, 'Compensated cirrhosis', 'Lobule', 'Figure'); lobule(S, 195, 280, 140, True)
        popover(S, 40, 460, 330, '', [('Zones 1 to 3', 'Portal tract to central vein'), ('Lymph', 'Where lymph forms and drains'), ('Bile', 'Where bile forms and drains'), ('Labels and flow arrows', 'Set once, in Settings')], 'Zones 1 to 3', 'zones')
        return S.svg([(1, 'tab-figure'), (2, 'zones')], 20)
    if kind in ('tests', 'ir'):
        phone_chrome(S, 'Clinically significant PH', tab='Tests'); circuit(S, 6, 140, .45, csph)
        y = sheet(480)
        panel_ir(S, 10, y, 370, csph)
        return S.svg([(2, 'tab-tests'), (3, 'ir-tab'), (4, 'measure')] if kind == 'ir' else [(1, 'tab-tests'), (2, 'ir-tab')], 20)
    if kind == 'cards':
        phone_chrome(S, 'Clinically significant PH', tab='Cards'); circuit(S, 6, 150, .45, csph)
        y = sheet(330)
        S.add(text(32, y + 42, 'Pressure along the circuit', 19, 600, fam='AppSerif'))
        for k, (lab, v) in enumerate([('HVPG', csph['hvpg']), ('PPG', csph['ppg'])]):
            S.add(text(32, y + 100 + k * 64, lab, 14, 600, INK3), rect(96, y + 86 + k * 64, 220 * v / 25, 18, 4, ramp(v + 6)), text(102 + 220 * v / 25, y + 101 + k * 64, f'{v:.1f}', 15, 600))
        seg(S, 20, y + 238, 350, ['Pressure', 'Look inside', 'Decide', 'Course'], 0, 'groups', 36)
        S.add(text(195, y + 304, '1 of 5', 14, 600, INK2, 'middle'))
        return S.svg([(3, 'tab-cards'), (3, 'groups')], 20)
    if kind in ('patients', 'histories', 'present', 'notes'):
        phone_chrome(S, {'patients': 'Clinically significant PH', 'histories': 'Cirrhosis, first bleed'}.get(kind, 'Healthy'))
        tab = {'patients': 1, 'histories': 2}.get(kind, 0)
        sel = {'patients': 'Clinically significant PH', 'histories': 'Cirrhosis, first bleed'}.get(kind, 'The portal circulation')
        menu_sheet(S, 10, 104, 370, 600, tab, d['menu'], sel)
        rings = {'patients': [(1, 'name'), (2, 'patient')], 'histories': [(1, 'menu-tab'), (2, 'history')], 'present': [(1, 'menu-tab'), (2, 'present')],
                 'notes': [(1, 'print-notes'), (2, 'copy-link')]}[kind]
        return S.svg(rings, 20)
    if kind == 'vessel':
        phone_chrome(S, 'Healthy'); circuit(S, 6, 150, .45, n['healthy-pv-clot'])
        y = sheet(400)
        panel_vessel(S, 10, y, 370, n['healthy-pv-clot'], True)
        return S.svg([(1, 'fig-pv'), (2, 'thrombus')], 20)
    if kind == 'time':
        phone_chrome(S, 'Compensated cirrhosis'); circuit(S, 6, 300, .45, n['cirr-comp'])
        return S.svg([(1, 'views')], 20) if False else S.svg([], 20)
    if kind == 'treat':
        phone_chrome(S, 'Clinically significant PH', tab='Treat'); circuit(S, 6, 140, .45, n['csph-carvedilol'])
        y = sheet(470)
        panel_treat(S, 10, y, 370, n['csph-carvedilol'])
        return S.svg([(1, 'tab-treat'), (2, 'carvedilol')], 20)
    raise KeyError(kind)


def presenter():
    """The Presenter view (docs/approved/presenter-view.md, Prompter C1): a dark page, text only."""
    W, H = 1000, 640
    bg, fg, soft = '#16181b', '#f2efe9', '#9a968e'
    s = [rect(0, 0, W, H, 14, bg)]
    s += [text(40, 62, '3 of 9', 22, 500, soft), text(150, 62, 'On time', 22, 500, soft), text(W - 40, 70, '4:12', 44, 600, fg, 'end')]
    s += [text(W / 2, 290, 'Splanchnic blood crosses two capillary', 40, 500, fg, 'middle'), text(W / 2, 342, 'beds in series before the heart.', 40, 500, fg, 'middle')]
    s += [text(40, H - 46, 'Next', 18, 600, soft), text(100, H - 46, 'Normal pressures from the portal vein to the right atrium', 20, 600, fg, fam='AppSerif')]
    return f'<svg viewBox="-6 -6 {W + 12} {H + 12}" xmlns="http://www.w3.org/2000/svg">' + ''.join(s) + '</svg>'


def ramp_bar(width_mm):
    stops = ''.join(f'<stop offset="{p / 30:.3f}" stop-color="{c}"/>' for c, p in RAMP)
    ticks = ''.join(f'<line x1="{p / 30 * 600:.1f}" y1="28" x2="{p / 30 * 600:.1f}" y2="36" stroke="{INK3}" stroke-width="1.2"/>' + text(p / 30 * 600, 58, p, 20, 500, INK2, 'middle') for c, p in RAMP)
    csph = f'<line x1="200" y1="0" x2="200" y2="36" stroke="{INK}" stroke-width="1.6"/>' + text(206, 10, '10 · CSPH line', 19, 600)
    return (f'<svg viewBox="-14 -12 700 78" style="width:{width_mm}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rb">{stops}</linearGradient></defs>'
            f'{rect(0, 16, 600, 12, 6, "url(#rb)")}{csph}{ticks}{text(612, 29, "mmHg", 19, 500, INK3)}</svg>')
