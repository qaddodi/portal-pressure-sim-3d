// The all-patients chart as a frame (the original: visual-allpatients.js build(); looks: chart-looks/time.js, plot.js and allp.js, host 'curve'). Every size, weight, colour and
// dash is asked of the original look tables; the layout is the original model's own (allpatients-model.js layout()).
import type { ChartCtx } from '../Chart.tsx';
import { look, type Look } from '../looks.ts';
import { measure } from '../measure.ts';
import { paperFoot } from '../svg.ts';
import { paperOnce } from '../../text/tokens.ts';
import type { Frame, Shape, TextShape } from '../scene.ts';
import { allPatientsWords, at, CUT, fmtOf, KEYS, layout, smoothPts, verdictOf, type Geo, type Series } from './model.ts';

const FMT = Object.fromEntries(KEYS.map((k) => [k, fmtOf(k)])) as Record<string, (v: number) => string>;
const tokName = (v: string) => v.replace(/^--/, '');
/** the plot's corner radius (the original plot-look.js plotR): 10 px, less on a plot too small for it */
const plotR = (w: number, h: number) => Math.max(0, Math.min(10, w / 4, h / 4));

export interface AllPatientsOut { frame: Frame; G: Geo }

/** The chart for a card c.w px wide. ser: the four patients' series, or null for the frame alone (the numbers are still being worked out). foot: the small print under the chart. */
export function allPatientsFrame(ser: Series | null, foot: readonly string[], c: ChartCtx, maxH = 0): AllPatientsOut {
  const W = Math.max(200, Math.round(c.w));
  const G = layout(W, ser, foot.map((t) => (c.paper ? paperFoot(t) : t)), ser ? (f) => keyNeed(ser, f, c) : null, maxH);
  const { f, r, X, Y, B, T, L, R, plotW, py } = G;
  const H = { host: 'curve', px: f };   // (the type the layout was made for is the base an em is in: the original gl.setCtx({ px: G.f }))
  const lk = (key: string, state: Record<string, unknown> = {}, tone?: string, name = 'c'): Look => look(c, H, key, state, tone ? { [name]: tone } : {});
  const shapes: Shape[] = [];
  /** a word as its look says; (x, y) is the middle of its line, as the original builder places it (y + 0.35 f) */
  const say = (l: Look, s: string, x: number, y: number, anchor: TextShape['anchor'] = 'start', o: Partial<TextShape> = {}) => {
    shapes.push({ k: 'text', x: +x.toFixed(1), y: +(y + 0.35 * f).toFixed(1), s, size: l.size ?? f, weight: l.weight, color: l.fill!, anchor, ...(l.halo ? { halo: l.halo } : {}), ...(l.upper ? { upper: true } : {}), ...(l.ls ? { ls: l.ls } : {}), ...o });
  };
  const line = (x1: number, y1: number, x2: number, y2: number, l: Look) => shapes.push({ k: 'line', x1, y1, x2, y2, pen: { color: l.stroke!, w: l.width ?? 1, dash: l.dash, cap: l.cap } });

  // the panel and the CSPH side tinted from the line up (clipped to the panel's corners)
  const ph = B + G.foot - py, cutY = Y(CUT), pr = plotR(plotW, ph);
  shapes.push({ k: 'rect', x: 0, y: py, w: plotW, h: ph, r: pr, fill: lk('plot.bg').fill });
  shapes.push({ k: 'clip', x: 0, y: py, w: plotW, h: ph, r: pr });
  shapes.push({ k: 'rect', x: 0, y: py, w: plotW, h: +(cutY - py).toFixed(1), fill: lk('co.z', { rate: 'hi' }).fill });
  shapes.push({ k: 'unclip' });
  // the grid: lines, the numbers in the strip at the left, the cut-off's in its colour
  for (const v of G.ticks) {
    line(L, Y(v), R, Y(v), lk('plot.grid.line', { cut: false }));
    say(lk('time.grid.text', {}, 'text-3'), String(v), L - 0.5 * f, Y(v), 'end');
  }
  line(L, cutY, R, cutY, lk('plot.grid.line', { cut: true, rate: 'hi' }));
  say(lk('cv.tc', { tc: 'hi' }), String(CUT), L - 0.5 * f, cutY, 'end');
  // the zones named in the two corners no line reaches
  say(lk('ap.zone', { tc: 'hi' }), 'CSPH', X(24) - (c.paper ? 0.5 * f : 0), T + 0.9 * f, 'end');
  say(lk('ap.zone', { tc: 'ok' }), 'No CSPH', X(24) - (c.paper ? 0.5 * f : 0), B - 0.9 * f, 'end');
  for (const m of [12, 24].filter((q) => q <= G.end)) line(+X(m).toFixed(1), +T.toFixed(1), +X(m).toFixed(1), +B.toFixed(1), lk('cv.at'));
  // the clock under the plot
  line(L, B, R, B, lk('time.axis.line'));
  for (const [m, s] of G.xt) say(lk('time.tk'), s, X(m), B + 1.1 * f, 'middle');
  // the caption: HVPG, in mmHg
  const cap = lk('time.key.text', {}, 'text-2');
  say(cap, 'HVPG', 0, 0.8 * f);
  say(lk('time.key.unit'), ', mmHg', measure('HVPG', cap.size ?? f, cap.weight ?? 700), 0.8 * f, 'start', { size: cap.size ?? f });

  if (ser) {
    const pxOf = (p: Series[number], from: number, to: number): [number, number][] => p.pts.filter((q) => q.m >= from && q.m <= to).map((q) => [X(q.m), Y(q.hvpg)]);
    for (const p of ser) {
      const yr = p.pace ? 12 : 24, tone = tokName(p.c);   // (a patient with one year in the deck: the line, then the model's second year dotted)
      const ln = lk('cv.line', {}, tone);
      shapes.push({ k: 'path', pts: smoothPts(pxOf(p, 0, yr)), pen: { color: ln.stroke!, w: ln.width!, cap: ln.cap, join: ln.join } });
      if (p.pace) {
        const md = lk('ap.model', {}, tone);
        shapes.push({ k: 'path', pts: smoothPts(pxOf(p, 12, 24)), pen: { color: md.stroke!, w: md.width!, cap: md.cap, join: md.join, dash: md.dash } });
      }
    }
    for (const p of ser) {
      const tone = tokName(p.c), ring = lk('cv.ring', {}, tone), dot = lk('cv.dot', {}, tone);
      shapes.push({ k: 'circle', cx: +X(0).toFixed(1), cy: +Y(p.pts[0]!.hvpg).toFixed(1), r, fill: ring.fill, pen: { color: ring.stroke!, w: ring.width! } });
      for (const m of [12, 24].filter((q) => at(p, q, 'hvpg') != null)) shapes.push({ k: 'circle', cx: +X(m).toFixed(1), cy: +Y(at(p, m, 'hvpg')!).toFixed(1), r: m === 24 ? r + 1 : r, fill: dot.fill, pen: { color: dot.stroke!, w: dot.width! } });
    }
    // (on paper a value stands clear of every line: the model's places are the screen's, a patient's start value stood on the next patient's line, cause-treated 13 "13.6")
    const paths = shapes.filter((q): q is Extract<Shape, { k: 'path' }> => q.k === 'path').map((q) => q.pts);
    const taken: [number, number, number, number][] = [];
    const struck = (b: readonly number[]) => paths.reduce((n, pts) => {
      for (let i = 2; i < pts.length; i += 2) {
        const ax = pts[i - 2]!, ay = pts[i - 1]!, bx = pts[i]!, by = pts[i + 1]!;
        for (let k = 0; k <= 6; k++) { const x = ax + ((bx - ax) * k) / 6, y = ay + ((by - ay) * k) / 6; if (x > b[0]! - 1 && x < b[2]! + 1 && y > b[1]! - 1 && y < b[3]! + 1) { n++; break; } }
      }
      return n;
    }, 0) + taken.filter((t) => b[0]! < t[2] && b[2]! > t[0] && b[1]! < t[3] && b[3]! > t[1]).length;
    for (const [k, key] of [['start', 'ft.v0'], ['year1', 'cv.v'], ['year2', 'cv.v']] as const) {
      for (const w of G.words[k]) {
        const l = lk(key, {}, tokName(w.p.c)), txt = paperOnce(w.v, !!c.paper, FMT.hvpg!(w.v)), tw = measure(txt, l.size ?? f, l.weight ?? 500);
        let x = w.x, y = w.y;
        if (c.paper) {
          const spots = [[0, 0], [0, -0.9], [0.5, -0.5], [0.5, 0.9], [0, 0.9], [1, 0], [1, -0.9], [1, 0.9], [0, -1.8], [0, 1.8]].map(([dx, dy]) => [w.x + dx! * f, w.y + dy! * f] as const);
          const box = (sx: number, sy: number) => [sx, sy + 0.35 * f - 0.72 * f, sx + tw, sy + 0.35 * f + 0.2 * f] as const;
          const best = spots.find(([sx, sy]) => struck(box(sx, sy)) === 0) ?? spots.reduce((a, q) => (struck(box(q[0], q[1])) < struck(box(a[0], a[1])) ? q : a));
          [x, y] = best;
          taken.push([...box(x, y)]);
        }
        say(l, txt, x, y, 'start');
      }
    }
    keyShapes(G, ser, say, lk, shapes, !!c.paper);
  }
  // the small print
  const tk = lk('time.tk');
  G.note.lines.forEach((l, i) => say(tk, l, G.note.x, G.note.y + (i + 0.5) * G.note.lh, 'start'));
  return { frame: { w: G.W, h: G.H, shapes, label: allPatientsWords(ser) }, G };
}

// The key: a block for each patient (a dot, the name and the verdict in its colour; a row each for the HVPG, the stiffness and the platelets at before, 1 year
// and 2 years), under one header on a wide card and under a header of its own in each block on a phone.
type Say = (l: Look, s: string, x: number, y: number, a?: TextShape['anchor'], o?: Partial<TextShape>) => void;
function keyShapes(G: Geo, ser: Series, say: Say, lk: (key: string, state?: Record<string, unknown>, tone?: string) => Look, shapes: Shape[], paper = false) {
  void ser;
  const { f, key: K } = G, n = (v: number) => +v.toFixed(1);
  // (a column's head ends at the column's right edge, and a head wider than the column stands right of the box's edge instead of cut off by it: "Before" on a 280 px card)
  const heads = (h: { y: number; colR: number[]; texts: string[] }) => h.texts.forEach((s, i) => { const l = lk('time.tk'); say(l, s, n(Math.max(h.colR[i]!, measure(s, l.size ?? f, l.weight ?? 500))), h.y, 'end'); });
  if (K.head) heads(K.head);
  for (const b of K.blocks) {
    const v = verdictOf(b.p), star = b.p.pace ? '*' : '', tone = tokName(b.p.c);
    const dot = lk('cv.dot', {}, tone);
    shapes.push({ k: 'circle', cx: n(b.x + 0.4 * f), cy: n(b.nameY), r: 0.36 * f, fill: dot.fill, pen: { color: dot.stroke!, w: dot.width! } });
    say(lk('time.key.text', {}, tone), b.p.name + star, n(b.x + 1.15 * f), b.nameY, 'start');
    say(lk('time.key.text', {}, v.ok ? 'ok' : 'danger'), v.text, n(b.colR[2]!), b.nameY, 'end');
    if (b.head) heads(b.head);
    for (const row of b.rows) {
      say(lk('time.tk'), row.label, n(b.x + 1.15 * f), row.y, 'start');
      [0, 12, 24].forEach((m, i) => {
        const val = at(b.p, m, row.k);
        if (val == null) return;
        if (row.k === 'hvpg') say(lk('time.key.text', {}, tone), paperOnce(val, paper, FMT_OF(row.k)(val)), n(b.colR[i]!), row.y, 'end');
        else say(lk('time.grid.text', {}, i ? 'text-2' : 'text-3'), FMT_OF(row.k)(val), n(b.colR[i]!), row.y, 'end');
      });
    }
  }
}
const FMT_OF = (k: string) => fmtOf(k);
/** What one key block's words take at type size f, px (keyShapes' places): `pitch`, the least step between the three value columns (the widest value and a gap,
 *  never wider than the original layout's 4.1 f), and `w(step)`, the block's least width at a step: each reading's name, a gap and its "before" value left of the first
 *  column's right edge (two steps from the block's right), and the patient's name beside its verdict. The layout stands two blocks a row only where each holds it. */
function keyNeed(ser: Series, f: number, c: ChartCtx): { w: (pitch: number) => number; pitch: number } {
  const H = { host: 'curve', px: f }, gap = 0.5 * f;
  const wOf = (key: string, s: string, tone?: string) => { const l = look(c, H, key, {}, tone ? { c: tone } : {}); return measure(s, l.size ?? f, l.weight ?? 500); };
  const valW = (k: string, v: number) => wOf(k === 'hvpg' ? 'time.key.text' : 'time.grid.text', FMT_OF(k)(v));
  let widest = 0;
  for (const p of ser) for (const k of KEYS) for (const m of [12, 24]) { const v = at(p, m, k); if (v != null) widest = Math.max(widest, valW(k, v)); }
  const pitch = Math.min(4.1 * f, widest + 1.0 * f);
  let named = 0, row = 0;
  for (const p of ser) {
    named = Math.max(named, 1.15 * f + wOf('time.key.text', p.name + (p.pace ? '*' : '')) + gap + wOf('time.key.text', verdictOf(p).text));
    for (const k of KEYS) { const v = at(p, 0, k); if (v != null) row = Math.max(row, 1.15 * f + wOf('time.tk', LABEL_OF[k] ?? k) + gap + valW(k, v)); }
  }
  return { w: (step) => Math.max(named, row + 2 * step), pitch };
}
const LABEL_OF: Record<string, string> = { hvpg: 'HVPG', lsm: 'LSM', plt: 'Plt' };
