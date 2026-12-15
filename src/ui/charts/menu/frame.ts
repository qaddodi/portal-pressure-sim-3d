// The treatment menu as a frame (2D: tool-menu.js build(); looks: chart-looks/time.js 'cv.*', 'time.*' and plot.js, host 'curve': the menu is the curve's card). Every treatment this
// patient could get is a dot at the PPG it reaches (up) against the share of portal blood it sends past the liver (across), coloured by the PPG's own rating; the ring is the patient as he
// stands. Every dot is one size and there is no size key (his pick 1, 4 Dec 2026, on the shunted-share mock: the shunt is the axis now, and the liver's total flow barely moves between
// treatments, so a size could say nothing new; docs/approved/shunt-axis.md).
// The words are the owner's pick B, "names on the chart" (treatment card mock, 2 Dec 2026): no numbers and no key under the chart. Each name stands in the empty side of the plot
// beside its cluster with a leader to its dot (dot-labels.ts); two results on one spot are named once, together; the cut-offs are marked on their own axes, the PPG's 12 among the
// PPG's numbers and the shunt's 30 (a large shunt, if it falls in the axis) among the shunt's, in the warning colour; the shaded panel holds the plot, its numbers
// and the axis's name. Every width is measured (measure.ts).
// A narrow card that cannot fit the full names uses the short ones ("Embolization · DSRS" on an iPhone, owner's pick on the card, 2 Dec). tests/menu-frame.test.ts.
import type { ChartCtx } from '../Chart.tsx';
import { look, type Look } from '../looks.ts';
import { measure } from '../measure.ts';
import { fitHeight, type Shape, type Frame, type TextShape } from '../scene.ts';
import { cutsOf, fmtTick, leftScale, xAxisRow, xDomain } from '../curve/curve-pure.generated.js';
import { baseName, ratingTok } from './menu-pure.generated.js';
import { PSG_TARGET } from '../../../engine/hales/portal/pressure-cuts.js';
import { curveHeight } from '../curve/frame.ts';
import { columnLabels, groupMarks, midline, nameLines, type LabelLine, type Placed } from '../dot-labels.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/** One treatment's dot: the model's reading for it, in shown units (menuPoints). */
export interface MenuDot { id: string; name: string; short: string; ppg: number; shunt: number; liver?: number; stent?: boolean }
/** The slide's own reading, the ring: its PPG and the shunt fraction (0 to 1); the liver's flow is not drawn. */
export interface MenuBase { ppg?: number | null; liver?: number | null; shunt?: number | null }
export interface MenuSpec { dots: readonly MenuDot[]; base: MenuBase | null; baseLabel: string; height?: number }

const H = { host: 'curve' };
/** every dot's radius, in type sizes (one size; the ring is a little larger, 0.45) */
const DOT_R = 0.42;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const X_NAME = 'Shunted share of the blood, %';
const X_AX = { name: X_NAME, unit: '%', d: 0, k: 'shunt' };
/** a shunt fraction as the share shown (the tile's own ×100) */
const pct = (v: number) => v * 100;

/** The chart's geometry for a card w × h px in type f px: the scales from the dots and the ring, the key row, the plot's box and its foot. */
export function menuGeo(w: number, h: number, f: number, dots: readonly MenuDot[], base: MenuBase | null) {
  const ys = [...dots.map((d) => d.ppg), base?.ppg].filter(Number.isFinite) as number[];
  const xs = [...dots.map((d) => pct(d.shunt)), base?.shunt == null ? null : pct(base.shunt)].filter(Number.isFinite) as number[];
  // (whole numbers on this axis, d 0: a step of 2.5 printed 73, 75, 78, 80 for 72.5, 75, 77.5, 80)
  const [x0, x1] = xDomain(xs, null, null, 0) as [number, number];
  // (the key row: the PPG's name at the left edge; no size key since 4 Dec 2026, every dot is one size)
  const rowH = 1.5 * f, two = false, keyH = rowH;
  const foot = 3.1 * f, py = keyH + 0.2 * f, T = py + 1.3 * f, B = Math.max(T + 3 * f, h - foot - 0.2 * f);
  const most = clamp(Math.floor((B - T) / (1.6 * f)) + 1, 3, 7), sL = leftScale('ppg', ys, most, [12]) as { min: number; max: number; ticks: number[] };
  // (the 12 is the post-TIPS target, never a cut-off before a stent (ruling Q11 A, 3 Dec 2026): it stands among the PPG's numbers only when a treatment on the chart puts a stent in,
  // whose dot is then read against it, ratingTok; the approved look's place and warning colour, docs/approved/treatment-menu.md)
  const pc = dots.some((d) => d.stent) && PSG_TARGET > sL.min && PSG_TARGET < sL.max ? { v: PSG_TARGET, rate: 'hi' } : null;
  const lc = (cutsOf('shunt') as Any[]).find((q) => q.rate === 'hi' && q.v > x0 && q.v < x1) ?? null;
  const tw = Math.max(...sL.ticks.map((v) => measure(fmtTick(v, 0) as string, f)), pc ? measure(String(pc.v), f, 700) : 0);
  const L = Math.ceil(tw + 14), R = Math.floor(w - 10);
  const { xt } = xAxisRow(x0, x1, L, R, w, f, X_AX, Math.max(2, Math.min(7, Math.floor((w - 4 * f) / (3.2 * f))))) as { xt: number[] };
  return { w, h, f, x0, x1, xt, sL, two, rowH, keyH, py, foot, T, B, L, R, pc, lc };
}

function drawOnce(spec: MenuSpec, c: ChartCtx, w: number, h: number, f: number, short: boolean) {
  const { dots, baseLabel } = spec, base = spec.base;
  const G = menuGeo(w, h, f, dots, base), { L, R, T, B, sL, x0, x1, pc, lc } = G;
  const lk = (key: string, state: Record<string, unknown> = {}, tone?: string): Look => look(c, H, key, state, tone ? { c: tone.replace(/^--/, '') } : {});
  const stroke = (l: Look) => ({ color: l.stroke!, w: l.width ?? 1, ...(l.dash && l.dash.length ? { dash: l.dash } : {}), ...(l.cap ? { cap: l.cap } : {}) });
  const say = (out: Shape[], x: number, y: number, s: string, l: Look, o: Partial<TextShape> = {}) => {
    if (!s) return;
    out.push({ k: 'text', x, y, s, size: l.size ?? f, weight: l.weight, color: l.fill!, ...(l.halo ? { halo: l.halo } : {}), ...(l.upper ? { upper: true } : {}), ...(l.ls ? { ls: l.ls } : {}), ...o });
  };
  const X = (v: number) => L + (R - L) * (v - x0) / ((x1 - x0) || 1), Y = (v: number) => B - (B - T) * clamp((v - sL.min) / ((sL.max - sL.min) || 1), 0, 1);

  // the key row: the reading at the left
  const keyRow: Shape[] = [], kt = lk('time.key.text', {}, 'text-2');
  const k1 = midline(0.75 * f, f);
  say(keyRow, 0, k1, 'PPG', kt);
  say(keyRow, measure('PPG', f, kt.weight ?? 600), k1, ', mmHg', { ...lk('time.key.unit'), size: f });

  // the panel: from under the key row to the card's foot, holding the plot, its numbers and the axis's name
  const ph = h - G.py, pr = Math.max(0, Math.min(10, w / 4, ph / 4));
  const panel: Shape[] = [{ k: 'rect', x: 0, y: G.py, w, h: ph, r: pr, fill: lk('plot.bg').fill }];

  // gridlines, the cut-offs, and the numbers on each axis: a cut-off's value stands among its axis's numbers in the warning colour, and a number it would crowd steps aside
  const grid: Shape[] = [], cutShapes: Shape[] = [], axis: Shape[] = [];
  const gl = lk('plot.grid.line', { cut: false }), gt = lk('time.grid.text', {}, 'text-2');
  const yc = pc ? Y(pc.v) : null;
  sL.ticks.forEach((v: number) => {
    grid.push({ k: 'line', x1: L, x2: R, y1: Y(v), y2: Y(v), pen: { color: gl.stroke!, w: gl.width ?? 1 } });
    if (yc == null || Math.abs(Y(v) - yc) >= 1.3 * f) say(grid, L - 6, midline(Y(v), f), fmtTick(v, 0) as string, gt, { anchor: 'end' });
  });
  if (pc && yc != null) {
    cutShapes.push({ k: 'line', x1: L, x2: R, y1: yc, y2: yc, pen: stroke(lk('plot.grid.line', { cut: true, rate: pc.rate })) });
    say(cutShapes, L - 6, midline(yc, f), String(pc.v), lk('cv.cut', { rate: pc.rate }), { anchor: 'end' });
  }
  const xc = lc ? X(lc.v) : null, xcw = lc ? measure(String(lc.v), f, 700) : 0, tkRow = B + 1.25 * f;
  if (lc && xc != null) {
    cutShapes.push({ k: 'line', x1: xc, x2: xc, y1: T - 0.2 * f, y2: B, pen: stroke(lk('plot.grid.line', { cut: true, rate: lc.rate })) });
    say(cutShapes, xc, tkRow, String(lc.v), lk('cv.cut', { rate: lc.rate }), { anchor: 'middle' });
  }
  const axl = lk('time.axis.line');
  axis.push({ k: 'line', x1: L, x2: R, y1: B, y2: B, pen: { color: axl.stroke!, w: axl.width ?? 1 } });
  G.xt.forEach((v) => {
    const x = X(v), s = fmtTick(v, 0) as string, a = x <= L + 1 ? 'start' : x >= R - 1 ? 'end' : 'middle', tw = measure(s, f);
    const x0b = a === 'start' ? x : a === 'end' ? x - tw : x - tw / 2;
    if (xc != null && x0b < xc + xcw / 2 + 6 && x0b + tw > xc - xcw / 2 - 6) return;
    say(axis, x, tkRow, s, lk('time.tk'), { anchor: a });
  });
  say(axis, (L + R) / 2, B + 2.6 * f, X_NAME, lk('cv.ax'), { anchor: 'middle' });

  // the marks: the dots, the larger under the smaller, then the ring (the patient as he stands)
  const ring = base && Number.isFinite(base.ppg) && Number.isFinite(base.shunt) ? { x: X(pct(base.shunt as number)), y: Y(base.ppg as number), r: Math.max(5, f * 0.45) } : null;
  const pts = dots.map((d) => ({ d, x: X(pct(d.shunt)), y: Y(d.ppg), r: DOT_R * f, c: ratingTok(d.ppg, !!d.stent) as string }));
  const dotShapes: Shape[] = [...pts].sort((a, b) => b.r - a.r).map((q) => {
    const dl = lk('cv.dot', {}, q.c);
    return { k: 'circle', cx: q.x, cy: q.y, r: q.r, fill: dl.fill, pen: { color: dl.stroke!, w: dl.width ?? 1 } } as Shape;
  });
  const ringShape: Shape[] = ring ? [(() => { const rl = lk('cv.ring', {}, 'text-2'); return { k: 'circle', cx: ring.x, cy: ring.y, r: ring.r, fill: rl.fill, pen: { color: rl.stroke!, w: rl.width ?? 1 } } as Shape; })()] : [];

  // the names: one per place on the chart, in the empty side beside its cluster
  type M = { x: number; y: number; r: number; name: string; ring: boolean };
  const marks: M[] = [...(ring ? [{ ...ring, name: baseLabel, ring: true }] : []), ...pts.map((q) => ({ x: q.x, y: q.y, r: q.r, name: short ? q.d.short : q.d.name, ring: false }))];
  const dn = lk('cv.dname'), size = dn.size ?? f, wName = dn.weight ?? 600;
  const groups = groupMarks(marks);
  // (on paper no name stands on a level rule: the cut-off's dashed line is kept clear first, the gridlines too where the names all still fit between them; tips-complete Fig 10 "Carvedilol" on the 12)
  const paperRules = [[...(yc == null ? [] : [yc]), ...sL.ticks.map((v: number) => Y(v))], ...(yc == null ? [] : [[yc]])];
  const { placed, ok } = columnLabels(groups.map((g) => ({
    x: g.x, y: g.y, r: g.r,
    lines: (room: number) => nameLines(g.ms.map((m): LabelLine => ({ s: m.name, weight: wName })), room, size),
  })), { L, R, T, B }, f, size, c.paper ? paperRules : []);
  const names: Shape[] = [], leads: Shape[] = [], ll = lk('cv.lead');
  placed.forEach((p: Placed) => {
    p.lines.forEach((ln, j) => say(names, p.x, midline(p.top + (j + 0.5) * p.lh, size), ln.s, { ...dn, weight: ln.weight }, { anchor: p.anchor }));
    if (p.lead) leads.push({ k: 'line', x1: p.lead[0], y1: p.lead[1], x2: p.lead[2], y2: p.lead[3], pen: stroke(ll) });
  });

  const said = (n: string, ppg: number, shunt: number) => `${n} ${ppg.toFixed(1)} mmHg, ${Math.round(pct(shunt))}%`;
  const ringSaid = ring ? said(baseLabel, base!.ppg as number, base!.shunt as number) : '';
  const label = `Treatment menu: PPG against the share of portal blood shunted past the liver. ${ringSaid}${dots.map((d) => `; ${said(d.name, d.ppg, d.shunt)}`).join('')}`;
  const frame: Frame = { w, h, shapes: [...panel, ...grid, ...cutShapes, ...keyRow, ...axis, ...leads, ...dotShapes, ...ringShape, ...names], label };
  return { frame, G, ok, placed, groups };
}

export interface MenuOut { frame: Frame; G: Any; crowded: boolean; short: boolean }
/** The full names when they all stand clear, else the short ones; on a card too narrow even for those (a 320 px phone) the chart grows a little, never its words shrinking,
 *  unless the slide fixed its height. Until the treatments are worked out (`dots` empty) the frame shows alone with the ring named, and the dots come in over it. */
function bestOf(spec: MenuSpec, c: ChartCtx) {
  const f = c.type.sm, w = Math.max(160, c.w), h0 = Math.round(Math.max(8 * f, spec.height ?? fitHeight(curveHeight(w, f), c)));
  const grow = spec.height == null ? [1, 1.08, 1.15, 1.3] : [1];
  let last: ReturnType<typeof drawOnce> | null = null, short = false;
  for (const k of grow) {
    const h = Math.round(h0 * k);
    for (const sh of [false, true]) {
      const o = drawOnce(spec, c, w, h, f, sh);
      last = o; short = sh;
      if (o.ok) return { o, short };
    }
  }
  return { o: last!, short };
}
export function menuFrame(spec: MenuSpec, c: ChartCtx): MenuOut {
  const { o, short } = bestOf(spec, c);
  return { frame: o.frame, G: o.G, crowded: !o.ok, short };
}
/** The names as menuFrame places them (tests): each line's words, its box and the dot it names. */
export function menuNames(spec: MenuSpec, c: ChartCtx) {
  const { o, short } = bestOf(spec, c);
  return { ok: o.ok, short, placed: o.placed, groups: o.groups, G: o.G, h: o.frame.h };
}
export { baseName };
