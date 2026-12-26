// The parameter curve as a frame (tool-curve.js createCurve: geo(), build() and paint(); looks: chart-looks/time.js 'cv.*', 'time.*', plot.js).
// The code builds an svg tree and places the words on every paint; here the same geometry and the same word placing (the lifted functions of
// curve-pure.generated.js) give the shapes of one Frame. The case's ring and its value are never drawn either (his 29 Oct: "no more circles"):
// the case is the upright dashed line (or the short tick up from the x axis with a reading on x).
import type { ChartCtx } from '../Chart.tsx';
import type { Rgba } from '../colour.ts';
import { look, type Look } from '../looks.ts';
import { measure } from '../measure.ts';
import { tightUnit, withUnit } from '../fmt.ts';
import { keyGrid } from '../key-grid.ts';
import { groupMarks, leadHitsBox, midline, nameLines, segsCross, segsMeet, sideLabels, type Box, type Placed } from '../dot-labels.ts';
import { fitHeight, paperAsk, fitRoom, type Frame, type Shape, type TextShape } from '../scene.ts';
import * as P from './curve-pure.generated.js';
import { minusFixed } from '../kit/num.js';
import { heldToRoom } from '../profile/model.ts';
import { tableH } from '../../layout/chart-box.ts';
import { caseCallouts } from '../../deck/kit/card-tiles.js';
import { hvpgBesideStent, PSG } from '../../../engine/hv-flag.ts';
import { varixFloorWord } from '../../../shared/cuts.ts';
import { soloBlock } from './solo.ts';
import { clamp } from '../../../shared/num.ts';

type Any = any;
/** The tool object (a deck slide's `tool: { kind: 'curve', … }`). */
export type CurveTool = Record<string, Any>;
/** The ring's place: the case's x and each line's value there (shown units); on: read from the curve at a what-if's setting. */
export interface Goal { x: number | null; ys: (number | null)[]; on?: boolean }
export interface CurveSpec {
  tool: CurveTool;
  /** the worked out series ({ xs, ys, lx? }), or null while the points are not there (the axes show, the lines come later) */
  ser: Any | null;
  /** the other states shown as points: each { slide | preset, name, fp } */
  dots?: Any[];
  /** where the case sits (ringAt), and its glided x for the tick */
  goal?: Goal | null;
  atX?: number | null;
  height?: number;
  /** the room the data card leaves the chart, px: the chart is never taller than it; absent or 0: none measured, or a stacked card */
  room?: number;
  /** the header row the chart's own callouts freed, px (TilesHead's --dh-freed): added to the height the chart wants, so the card keeps its size */
  freed?: number;
}
export interface CurveOut {
  frame: Frame; G: Any; fits: boolean;
  /** the dots' names cannot all stand clear in their columns (dot-labels.ts sideLabels): the dots then carry numbers and a key names them, the last resort */
  crowded: boolean;
  /** where each place's name stands, its dots, and the plot (for tests/curve-dot-names.test.ts) */
  names?: { placed: Placed[]; groups: { x: number; y: number; r: number; ms: { x: number; y: number; r: number; txt: string }[] }[]; dr: number };
}

const tokOf = (v: string) => v.replace(/^--/, '');
/** A text's width as the layout reckons it before it is drawn (near enough). */
// (a word's width as Inter draws it: measure(), never a guess from its letter count; lint rule guessed-text-width)
const cw = (t: unknown, f: number, b?: unknown) => measure(String(t), f, b ? 700 : 500);
/** A word's real width in Inter, for running one word on from another. */
const mw = (t: string, f: number, bold = false) => measure(t, f, bold ? 700 : 500);
const dec = (sc: { ticks: number[] }): number => P.tickDec(sc.ticks);
const H = { host: 'curve' };
const withA = (c: Rgba, a: number): Rgba => [c[0], c[1], c[2], c[3] * a];

/** The height a curve wants at width w in type f (the card gives the chart what is left of it; here, a plot about three fifths as high as it is wide, with room for its rows). */
/** A curve, course or menu's picture height: the screen's table height (layout/card-size.ts, Plan 45), never under 17 em (the least that keeps its tick and event names: at 186 px on an iPhone the course dropped "1.5 L" and
 *  "Treatment starts"); a phone on its side keeps the (0.62 of the width). */
export const curveHeight = (w: number, f: number) => { const t = tableH(); return t == null ? Math.round(Math.max(0.62 * w, 17 * f)) : Math.round(Math.max(t, 17 * f)); };

// A dot's place on line j (shown units), or null: with against every line is the one reading, so a dot sits once, on the first.
function dotXY(t: CurveTool, d: Any, j: number, ls: Any[]): [number, number] | null {
  const xk = P.xKeyOf(t), xm = P.lineMeta(xk!), l = ls[j];
  if (!d.fp || (P.againstOf(t) && j) || (Array.isArray(d.on) && !d.on.includes(j))) return null;
  // (a visit with a stent in has no HVPG to put on an axis or a line: hv-flag.ts, F-17)
  if ((xk === 'hvpg' || l.k === 'hvpg') && hvpgBesideStent(d.fp)) return null;
  const x = d.fp[xk!], y = d.fp[l.k];
  return Number.isFinite(x) && Number.isFinite(y) ? [x * xm.x, y * l.x] : null;
}
const namedDots = (t: CurveTool, dots: Any[]) => { const ls = P.drawnLines(t); return dots.filter((d) => d.name && ls.some((_: unknown, j: number) => dotXY(t, d, j, ls))); };
function stepKeyOf(t: CurveTool, dots: Any[], w: number, f: number) {
  const g = keyGrid(namedDots(t, dots).map((d, k) => ({ n: String(k + 1), name: d.name as string })), w, f);
  return { items: g.items.map((a) => ({ n: a.it.n, name: a.it.name, x: a.x, row: a.row, numW: a.numW, nameX: a.nameX })), rows: g.rows };
}

/** The geometry for a chart w × h px in type f px: its scales from the series (or, until it is ready, from the case's own values and the axis's ends). */
/** On paper, a curve laid over a stent's own setting (its diameter: every point has the stent in) names its gradient the PSG, as the words and the tables do (his pick, 14 Dec, "PSG once a
 *  stent is in"; tips-complete and encephalopathy printed "PPG 5 mmHg" over 6 to 12 mm stents). The card keeps its PPG. */
export const STENT_PARAM = /^(tips|dips)\./;
const paperNames = (t: CurveTool, paper: boolean) => (l: Any): Any => (paper && l.k === 'ppg' && STENT_PARAM.test(String((t as Any).param ?? '')) ? { ...l, name: PSG.short } : l);
export function curveGeo(t: CurveTool, ser: Any | null, dots: Any[], goal: Goal | null, w: number, h: number, f: number, steps = false, alt = false, last = false, paper = false) {
  const ls = P.drawnLines(t).map(paperNames(t, paper)), ax = P.spellAxis(P.axisMeta(t)), ag = !!P.againstOf(t), xk = P.xKeyOf(t);
  // (on paper the case's ring is on the line, so the scale holds the case's own value too: the ring sat on the floor at 86 over a MAP of 85, Hyperdynamic 10, which reads as zero)
  const withCase = (j: number): unknown[] => (paper && ser ? [goal?.ys[j]] : []);
  const vals0 = ls.map((_: unknown, j: number) => [...(ser ? ser.ys[j] : [goal?.ys[j]]), ...withCase(j), ...dots.map((d) => dotXY(t, d, j, ls)?.[1])].filter(Number.isFinite) as number[]);
  const one = ag || (!!t.oneScale && ls.length > 1);
  const vals = one ? [vals0.flat()] : vals0, keyLs = ag ? [{ ...P.lineMeta(P.curveLines(t)[0]), name: P.readingName(t), c: '--text-2', bare: true }] : ls;
  let x0: number, x1: number;
  if (xk) {
    const xv = [...(ser ? ser.lx.flat() : []), goal?.x, ...dots.flatMap((d) => ls.map((_: unknown, j: number) => dotXY(t, d, j, ls)?.[0]))];
    [x0, x1] = P.xDomain(xv, t.xFrom, t.xTo, ax.d);
  } else { const xs = P.curveXs(t).map((x: number) => x * ax.x); x0 = xs[0]; x1 = xs.at(-1)!; }
  const keyRead = false, kvW = 0;
  const keys0 = keyLs.length < 2 || keyLs.reduce((a: number, l: Any) => a + 22 + cw(l.name, f, 1) + 6 + cw(l.unit, f) + kvW, 0) + 2 * f <= w;
  const sty = P.stylesOf(t), styW = sty ? sty.reduce((a: number, s: string) => a + 22 + 1.05 * cw(s, f, 1) + f, 0) : 0, readW = ag ? cw(keyLs[0].name, f, 1) + 6 + cw(keyLs[0].unit, f) : 0;
  const styBelow = !!sty && readW + styW + 2 * f > w, styRows = styBelow ? 1 : 0;
  const altW = ag && alt ? ls.reduce((a: number, l: Any) => a + 22 + 1.05 * cw(l.name, f, 1), 0) + f * (ls.length - 1) : 0;
  const altBelow = ag && alt && (styBelow || readW + (sty ? styW + f : 0) + altW + 2 * f > w);
  const altRows: number[][] = [], altFirst: number[] = [], altX = readW + 1.5 * f;
  if (altBelow) {
    let used = 0, k = 0;
    if (!styBelow) for (; k < ls.length; k++) { const kw = 22 + 1.05 * cw(ls[k].name, f, 1); if (altX + used + kw > w - (sty ? styW + f : 0)) break; altFirst.push(k); used += kw + f; }
    used = 0;
    ls.forEach((l: Any, j: number) => { if (j < k) return; const kw = 22 + 1.05 * cw(l.name, f, 1); if (!altRows.length || used + kw > w) { altRows.push([]); used = 0; } altRows.at(-1)!.push(j); used += kw + f; });
  }
  const stepKey = steps ? stepKeyOf(t, dots, w, f) : null, stepH = stepKey?.rows ? stepKey.rows * 1.5 * f + 0.3 * f : 0;
  const plotH = h - 3.3 * f - stepH - ((keys0 && !altBelow ? 1 : keys0 ? 1 + altRows.length : 2) * 1.5 * f + styRows * 1.5 * f + 2 * f), most = clamp(Math.floor(plotH / (1.6 * f)) + 1, 3, 7);
  const ticksOn = t.cuts === 'ticks' || !!t.cutTicks, sL: Any = P.leftScale(ls[0].k, vals[0], most, ticksOn ? P.yCutsOf(t, ls[0].k).map((c: Any) => c.v) : [], !!t.cutTicks),
    sR = ls[1] && !one ? P.rightScale(vals[1], sL.ticks.length) : null;
  const tickCuts = ticksOn ? P.yCutsOf(t, ls[0].k).filter((c: Any) => sL.ticks.some((v: number) => Math.abs(v - c.v) < 1e-6)) : [];
  // (on screen a one-line chart has no key row: its reading's name stands under the case's own value, solo.ts)
  const solo = !paper && ls.length === 1 && !ag && !sty && Number.isFinite(goal?.x) && Number.isFinite(goal?.ys[0]);
  const keys = (solo ? [] : keyLs).map((l: Any) => ({ ...l, w: (l.bare ? 0 : 22) + cw(l.name, f, 1) + 6 + cw(l.unit, f) + kvW }));
  const oneRow = keys.length < 2 || keys[0].w + keys[1].w + 2 * f <= w, rowH = 1.5 * f, legH = solo ? 0 : ((oneRow && !altBelow ? 1 : oneRow ? 1 + altRows.length : 2) + styRows) * rowH;
  const tw = (sc: Any) => Math.max(...sc.ticks.map((v: number) => cw(P.axisTick(v, dec(sc)), f)));
  const most0 = Math.max(2, Math.min(7, Math.floor((w - 4 * f) / (3.2 * f))));
  const L = Math.ceil(tw(sL) + 14), R = Math.floor(w - (sR ? tw(sR) + 14 : 10));
  const { xt, nameAt } = P.xAxisRow(x0, x1, L, R, w, f, ax, most0, last, paper);
  const foot = (nameAt == null ? 3.1 : 1.7) * f, T = legH + (P.xCutsOf(t).length ? 2 : 1.4) * f, B = h - foot - 0.2 * f - stepH;
  return { solo, w, h, f, ls, ag, alt, sty, styBelow, one, ax, x0, x1, xt, nameAt, foot, sL, sR, tickCuts, keyRead, stepKey, keys, oneRow, altBelow, altRows, rowH,
    altFirst, altX, keyH: legH, L, R, T, B: Math.max(T + 3 * f, B), styW };
}

type Seg = number[] & { w?: number };
const seg = (a: number[], w?: number): Seg => Object.assign([...a], w == null ? {} : { w }) as Seg;

/** The case's value on each line, as the slide's own state gives it (ringAt, then aim()'s reading from the curve): see data.ts goalOf. */

function drawOnce(spec: CurveSpec, c: ChartCtx, w: number, h: number, f: number, steps: boolean, alt: boolean, last: LastTry | null = null): CurveOut {
  const t = spec.tool, ser = spec.ser, dots = [...(spec.dots ?? []), ...(P.tagDots(t, ser) as Any[])], goal = spec.goal ?? null;
  const G = curveGeo(t, ser, dots, goal, w, h, f, steps, alt, !!last, !!c.paper);
  const { L, R, T, B, sL, sR, ls, ax, xt } = G;
  const lk = (key: string, state: Record<string, unknown> = {}, tone?: string): Look => look(c, H, key, state, tone ? { c: tokOf(tone) } : {});
  // (on paper every pressure and gradient in mmHg is a whole number, rounded once from the model's value: his ruling, 14 Dec; a typed cut-off keeps its own)
  const dOf = (u: unknown, d: number): number => (c.paper && u === 'mmHg' ? 0 : d);
  const X = (x: number) => G.L + (G.R - G.L) * (x - G.x0) / ((G.x1 - G.x0) || 1);
  const Yof = (sc: Any) => (v: number) => G.B - (G.B - G.T) * clamp((v - sc.min) / ((sc.max - sc.min) || 1), 0, 1);
  const YL = Yof(sL), YR = sR ? Yof(sR) : null;
  const lineX = (j: number) => ser?.lx?.[j] || ser?.xs;
  const Yj = (j: number) => (j && !G.one ? YR || YL : YL);
  // (on screen there is no panel: halos and dot rims take the card's own ground, lines are heavier, the words that are numbers a little larger)
  const clean = !c.paper, ground = c.pal.tok('surface'), rim = (l: Look) => (clean ? ground : l.stroke!), numSize = clean ? 1.3 * f : f;
  const say = (out: Shape[], x: number, y: number, s: string, l: Look, o: Partial<TextShape> = {}) => {
    if (!s) return;
    const halo = l.halo && (clean ? { ...l.halo, color: ground } : l.halo);
    out.push({ k: 'text', x, y, s, size: l.size ?? f, weight: l.weight, color: l.fill!, ...(halo ? { halo } : {}), ...(l.upper ? { upper: true } : {}), ...(l.ls ? { ls: l.ls } : {}), ...o });
  };
  const stroke = (l: Look) => ({ color: l.stroke!, w: l.width ?? 1, ...(l.dash && l.dash.length ? { dash: l.dash } : {}), ...(l.cap ? { cap: l.cap } : {}), ...(l.join ? { join: l.join } : {}) });

  // ── the segments the words keep off: the data lines' (the diagonal's too) ──
  const segs: Seg[] = [];
  if (ser) ser.ys.forEach((ys: number[], j: number) => { const Y = Yj(j), xs = lineX(j); for (let i = 1; i < ys.length; i++) if (Number.isFinite(ys[i - 1]) && Number.isFinite(ys[i])) segs.push(seg([X(xs[i - 1]), Y(ys[i - 1]), X(xs[i]), Y(ys[i])])); });

  // ── layers, in the svg's order ──
  const panelShapes: Shape[] = [], zoneShapes: Shape[] = [], gridShapes: Shape[] = [], cutShapes: Shape[] = [], xCutShapes: Shape[] = [], legendShapes: Shape[] = [], axisShapes: Shape[] = [];
  const leadShapes: Shape[] = [], stepShapes: Shape[] = [], atShapes: Shape[] = [], walkShapes: Shape[] = [], lineShapes: Shape[] = [], dotShapes: Shape[] = [], wordShapes: Shape[] = [];

  // the panel: from just under the key row to under the axis's name, the chart's full width
  const py = G.keyH + 0.2 * f, ph = B + G.foot - py, pr = Math.max(0, Math.min(10, w / 4, ph / 4));
  if (!clean) panelShapes.push({ k: 'rect', x: 0, y: py, w, h: ph, r: pr, fill: lk('plot.bg').fill });

  // the zone
  let zoneLab: { tw: number; text: string } | null = null, zonePts: number[][] = [];
  const edge = P.zoneEdge(t.zone, G.x0, G.x1);
  if (edge) {
    const pts = edge.map(([x, y]: number[]) => [X(x), YL(clamp(y, sL.min, sL.max))]);
    const flat = pts.flatMap((p: number[]) => p);
    zonePts = pts;
    zoneShapes.push({ k: 'path', pts: [...flat, pts.at(-1)![0], B, pts[0][0], B], closed: true, fill: lk('cv.zone.fill').fill });
    const e = lk('cv.zone.edge');
    zoneShapes.push({ k: 'path', pts: flat, pen: stroke(e) });
    if (typeof t.zone.label === 'string' && t.zone.label) zoneLab = { tw: 1.1 * cw(t.zone.label, f, true), text: t.zone.label };
  }

  // gridlines and numbers
  const tickC = G.solo ? '--text-3' : G.one && !G.ag ? '--text-2' : ls[0].c;
  sL.ticks.forEach((v: number, j: number) => {
    const tc = G.tickCuts.find((q: Any) => Math.abs(q.v - v) < 1e-6), g = lk('plot.grid.line', { cut: false });
    if (!clean) gridShapes.push({ k: 'line', x1: L, x2: R, y1: YL(v), y2: YL(v), pen: { color: g.stroke!, w: g.width ?? 1 } });
    if (tc) { const s = lk('cv.stub', { tc: tc.rate }); gridShapes.push({ k: 'line', x1: L, x2: L + 0.9 * f, y1: YL(v), y2: YL(v), pen: stroke(s) }); }
    say(gridShapes, L - 6, YL(v) + 0.35 * f, P.axisTick(v, dec(sL)), tc ? lk('cv.tc', { tc: tc.rate }) : lk('time.grid.text', {}, G.ag ? '--text-2' : tickC), { anchor: 'end' });
    if (sR) say(gridShapes, R + 6, YL(v) + 0.35 * f, P.axisTick(sR.ticks[j], dec(sR)), lk('time.grid.text', {}, ls[1].c), { anchor: 'start' });
  });

  // the first line's cut-offs, dashed in their rating's colour, where they fall inside its scale
  const held = (q: Any) => G.tickCuts.some((r: Any) => r.v === q.v);
  const cutVs = P.yCutsOf(t, ls[0].k).filter((q: Any) => q.v > sL.min && q.v < sL.max && (!held(q) || t.cutNames?.[q.v]));
  interface CutLab { txt: string; short: string | null; twS: number; tw: number; lines: Any[]; cands: Any[]; rate: string; useShort?: boolean }
  const cutLabs: CutLab[] = [];
  cutVs.forEach((q: Any) => {
    const nm = t.cutNames?.[q.v], vtxt = minusFixed(q.v, Number.isInteger(q.v) ? 0 : 1), isHeld = held(q);
    const y = YL(q.v), txt = nm ? (isHeld ? nm : `${nm} ≥${withUnit(vtxt, ls[0].unit)}`) : P.cutWords(ls[0].k, q.v) || `${G.ag ? P.readingName(t) : ls[0].name} ${withUnit(vtxt, ls[0].unit)}`;
    // (on paper the gridlines cost a name more than a data line does, less than a word on a word)
    const grid = c.paper ? sL.ticks.filter((v: number) => Math.abs(YL(v) - y) > 1).map((v: number) => ({ y: YL(v), x0: L, x1: R, w: 4 })) : [];
    const others = cutVs.filter((o: Any) => o !== q && !held(o)).map((o: Any) => ({ y: YL(o.v), x0: L, x1: R }));
    cutLabs.push({ txt, rate: q.rate, short: nm ? null : P.cutWords(ls[0].k, q.v) ? txt : vtxt, twS: 1.12 * cw(vtxt, f, true), tw: 1.12 * cw(txt, f, true), lines: [...others, ...grid],
      cands: [{ x: R - 3, y: y - 0.35 * f, anchor: 'end' }, { x: L + 3, y: y - 0.35 * f, anchor: 'start' },
        // (on paper a name is never set on its own line, the halo only breaks the line round it: it reads struck through, Same pressure different kidney 6)
        ...(c.paper ? [] : [{ x: R - 3, y: y + 0.35 * f, anchor: 'end', on: true }, { x: L + 3, y: y + 0.35 * f, anchor: 'start', on: true }]),
        { x: R - 3, y: y + 1.05 * f, anchor: 'end' }, { x: L + 3, y: y + 1.05 * f, anchor: 'start' },
        ...(isHeld ? [0.3, 0.55].map((k) => ({ x: L + k * (R - L), y: y - 0.35 * f, anchor: 'start' })).concat([{ x: L + 0.3 * (R - L), y: y + 1.05 * f, anchor: 'start' }]) : []),
        // (on paper too any stretch of its own line, above or below: the ends were crowded by curves and the next gridline, tips-doppler "PPG 12 mmHg")
        ...(c.paper ? [0.2, 0.35, 0.5, 0.65, 0.8].flatMap((k) => [{ x: L + k * (R - L), y: y - 0.35 * f, anchor: 'start' }, { x: L + k * (R - L), y: y + 1.05 * f, anchor: 'start' }]) : [])] });
    if (!isHeld) { const g = lk('plot.grid.line', { cut: true, rate: q.rate }); cutShapes.push({ k: 'line', x1: L, x2: R, y1: y, y2: y, pen: stroke(g) }); }
  });

  // the x reading's cut-offs, upright and dashed the same way, each named over the plot
  const xCutLabs: { x: number; tw: number; text: string; rate: string }[] = [];
  P.xCutsOf(t).filter((q: Any) => q.v > G.x0 && q.v < G.x1).forEach((q: Any) => {
    const x = X(q.v), vtxt = minusFixed(q.v, Number.isInteger(q.v) ? 0 : 1), nm = P.xCutName(G.ax.k, q.v), txt = nm ? `${nm} ≥${vtxt}` : withUnit(vtxt, ax.unit);
    xCutLabs.push({ x, tw: 1.12 * cw(txt, f, true), text: txt, rate: q.rate });
    // (on paper a name across the upright reads struck through: it costs more than a word on a word)
    segs.push(seg([x, T, x, B], c.paper ? 20 : 5));
    const g = lk('plot.grid.line', { cut: true, rate: q.rate });
    xCutShapes.push({ k: 'line', x1: x, x2: x, y1: T - 0.2 * f, y2: B, pen: stroke(g) });
  });

  // the key row: each reading's swatch, name and unit
  G.keys.forEach((k: Any, j: number) => {
    const right = j && G.oneRow, y = (j && !G.oneRow ? G.rowH : 0) + 0.75 * f, x0 = right ? G.w : 0;
    if (!k.bare) { const kl = lk('time.key.line', {}, k.c); legendShapes.push({ k: 'line', x1: x0 + (right ? -16 : 0), x2: x0 + (right ? 0 : 16), y1: y, y2: y, pen: stroke(kl) }); }
    const kt = lk('time.key.text', {}, k.c), ku = { ...lk('time.key.unit'), size: f };
    const tx = k.bare ? 0 : right ? -22 : 22;
    if (right) { say(legendShapes, x0 + tx, y + 0.36 * f, k.name, kt, { anchor: 'end' }); say(legendShapes, x0 + tx - mw(k.name, f, true) - mw(' ', f), y + 0.36 * f, k.unit, ku, { anchor: 'end' }); }
    else { say(legendShapes, x0 + tx, y + 0.36 * f, k.name, kt); say(legendShapes, x0 + tx + mw(k.name, f, true), y + 0.36 * f, ` ${k.unit}`, ku); }
  });

  // the key of the lines, stood in for names that found no clear spot on the drawing (drawn only when paint says so)
  const altShapes: Shape[] = [];
  if (G.ag) {
    const kw = (l: Any) => 22 + 1.05 * cw(l.name, f, 1), at: ([number, number] | null)[] = ls.map(() => null);
    if (G.altBelow) {
      let x = G.altX - G.w; G.altFirst.forEach((j: number) => { at[j] = [x, -G.rowH]; x += kw(ls[j]) + f; });
      G.altRows.forEach((row: number[], r: number) => { let x2 = -G.w; row.forEach((j) => { at[j] = [x2, r * G.rowH]; x2 += kw(ls[j]) + f; }); });
    } else { let x = 0; for (let j = ls.length - 1; j >= 0; j--) { x -= kw(ls[j]); at[j] = [x, 0]; x -= f; } }
    const shift = G.sty && !G.styBelow && !G.altBelow ? G.sty.reduce((a: number, s: string) => a + 22 + 1.05 * cw(s, f, 1), 0) + 2 * f : 0;
    const gy = (G.altBelow ? G.rowH * (G.styBelow ? 2 : 1) : 0) + 0.75 * f;
    ls.forEach((l: Any, i: number) => {
      const x = G.w + at[i]![0] - shift, y = gy + at[i]![1];
      altShapes.push({ k: 'line', x1: x, x2: x + 16, y1: y, y2: y, pen: stroke(lk('time.key.line', { ref: !!l.ref, dash: !!l.dash }, l.c)) });
      say(altShapes, x + 22, y + 0.36 * f, l.name, lk('time.key.text', {}, l.c));
    });
  }
  // styles: a solid and a dashed swatch in the plain text colour, each with its name
  if (G.sty) {
    let x = 0;
    const gx0 = (s: number) => s, wAll = G.styW - f;
    const gx = G.styBelow ? 0 : G.w - wAll, gy = (G.styBelow ? G.rowH : 0) + 0.75 * f;
    G.sty.forEach((s: string, i: number) => {
      legendShapes.push({ k: 'line', x1: gx + gx0(x), x2: gx + x + 16, y1: gy, y2: gy, pen: stroke(lk('time.key.line', { dash: !!i }, '--text-2')) });
      say(legendShapes, gx + x + 22, gy + 0.36 * f, s, lk('time.key.text', {}, '--text-2'));
      x += 22 + 1.05 * cw(s, f, 1) + f;
    });
  }

  // the axis: its line, the numbers, the name
  const axl = lk('time.axis.line');
  axisShapes.push({ k: 'line', x1: L, x2: R, y1: B, y2: B, pen: { color: axl.stroke!, w: axl.width ?? 1 } });
  xt.forEach((x: number) => say(axisShapes, X(x), B + 1.25 * f, P.axisTick(x, P.tickDec(xt)), lk('time.tk'), { anchor: X(x) <= L + 1 ? 'start' : X(x) >= R - 1 ? 'end' : 'middle' }));
  const axName = P.xAxisName(ax);
  say(axisShapes, G.nameAt ?? Math.max(8 + cw(axName, f, 1) / 2, Math.min(G.w - 8 - cw(axName, f, 1) / 2, (L + R) / 2)), B + (G.nameAt == null ? 2.6 : 1.25) * f, axName, lk('cv.ax'), { anchor: 'middle' });

  // gap: the band between two swept lines read against the same x
  if (t.gap && ser && G.ag && ls.length >= 3) {
    const at = (j: number) => (ser.ys[j] || []).map((y: number, i: number) => (Number.isFinite(y) ? [X(lineX(j)[i]), Yj(j)(y)] : null)).filter(Boolean) as number[][], a = at(1), b = at(2).reverse();
    if (a.length > 1 && b.length > 1) zoneShapes.push({ k: 'path', pts: [...a, ...b].flatMap((p) => p), closed: true, fill: lk('cv.gap').fill });
  }

  // the lines
  ls.forEach((l: Any, j: number) => {
    const Y = Yj(j), ys = ser?.ys[j], xs = lineX(j);
    if (!ys) return;
    const pts = ys.map((y: number, i: number) => (Number.isFinite(y) ? [X(xs[i]), Y(y)] : null)).filter(Boolean).flatMap((p: number[]) => p);
    if (pts.length < 4) return;
    const pen = stroke(lk('cv.line', { ref: !!l.ref, dash: !!l.dash }, l.c));
    // (a dashed line's gaps grow with its width, or round caps would close them)
    lineShapes.push({ k: 'path', pts, pen: clean && !l.ref ? { ...pen, w: 5, ...(pen.dash ? { dash: pen.dash.map((d: number) => 1.6 * d) } : {}) } : pen });
  });

  // the other states as small filled points in their line's colour, named beside the first; a walk joins them in order
  const dr = Math.max(3.5, 0.3 * f);
  let nth = 0;
  interface DotPt { txt: string; full: string; at: ([number, number] | null)[]; first: [number, number] | undefined; hasName: boolean }
  const dotPts: DotPt[] = dots.map((d) => {
    const at = ls.map((_: unknown, j: number) => { const p = dotXY(t, d, j, ls); return p ? ([X(p[0]), Yj(j)(p[1])] as [number, number]) : null; });
    const first = at.find(Boolean) as [number, number] | undefined, num = d.name && first ? String(++nth) : '';
    const txt = G.stepKey && num ? num : d.name || '';
    return { txt, full: d.name || '', at, first, hasName: !!d.name };
  });
  // (steps' key: the dots carry their numbers, and a key under the chart names them)
  if (G.stepKey?.rows) G.stepKey.items.forEach((it: Any) => {
    const l = lk('cv.sk'), y = B + G.foot + 1.3 * f + it.row * 1.5 * f, nl = { ...l, weight: lk('cv.sn').weight };
    say(stepShapes, it.x + it.numW, y, String(it.n), nl, { anchor: 'end' });
    say(stepShapes, it.x + it.nameX, y, it.name, l);
  });
  const walkSets = P.walksOf(t), arrowDraw: { pts: number[]; c: string }[] = [];
  ls.forEach((l: Any, j: number) => walkSets.forEach((g: number[]) => {
    const pts = g.map((i) => dotPts[i]?.at[j]).filter(Boolean) as [number, number][];
    if (pts.length > 1) { const wl = lk('cv.walk', {}, l.c); walkShapes.push({ k: 'path', pts: pts.flatMap((p) => p), pen: { ...stroke(wl), color: withA(wl.stroke!, wl.opacity ?? 1) } }); }
    for (let i = 1; i < pts.length; i++) {
      segs.push(seg([pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1]], 2));
      const ar = P.walkArrow(pts[i - 1], pts[i], dr, f);
      if (ar) { arrowDraw.push({ pts: (ar.d.match(/-?\d+(?:\.\d+)?/g) as string[]).map(Number), c: l.c }); segs.push(seg(ar.seg, 3)); }
    }
  }));
  arrowDraw.forEach((a) => { const al = lk('cv.arrow', {}, a.c); walkShapes.push({ k: 'path', pts: a.pts, closed: true, fill: withA(al.fill!, al.opacity ?? 1) }); });
  for (const d of dotPts) for (const p of d.at) if (p) segs.push(seg([p[0] - dr, p[1], p[0] + dr, p[1]], 3));
  dotPts.forEach((d) => d.at.forEach((p, j) => {
    if (!p) return;
    const dl = lk('cv.dot', {}, ls[j].c);
    dotShapes.push({ k: 'circle', cx: p[0], cy: p[1], r: dr, fill: dl.fill, pen: { color: rim(dl), w: dl.width ?? 1 } });
  }));

  // (a number takes the larger size where that finds as clear a place as the chart's own size would)
  const placeNum = (cs: Any[], txt: string, obs: Any, near: Any): { pl: Any; size: number } => {
    // (on screen a number on another word costs more than one across a line, whose halo keeps it read)
    const ask = clean ? { ...obs, boxW: 8 } : obs, at = (size: number) => ({ pl: P.placeWord(cs, 1.1 * cw(txt, size, true), size, ask, near), size });
    const big = at(numSize);
    if (!big.pl.n) return big;
    const plain = at(f);
    return plain.pl.n < big.pl.n ? plain : big;
  };

  // ── the words, placed clear of everything ──
  const xk = P.xKeyOf(t);
  const ok = !!goal && Number.isFinite(goal.x);
  const atX = spec.atX ?? goal?.x;
  const cx = ok ? X(clamp(goal!.x as number, Math.min(G.x0, G.x1), Math.max(G.x0, G.x1))) : 0;
  const cxNow = atX != null && Number.isFinite(atX) ? X(clamp(atX, Math.min(G.x0, G.x1), Math.max(G.x0, G.x1))) : cx;
  if (ok && !G.solo) atShapes.push({ k: 'line', x1: cxNow, x2: cxNow, y1: xk ? B - 0.8 * f : T - 0.4 * f, y2: B, pen: stroke(lk('cv.at', { atx: !!xk })), key: 'cv-at' });
  // (on paper a name keeps off the case's own upright too: across it, the name reads struck through)
  if (c.paper && ok) segs.push(seg([cxNow, xk ? B - 0.8 * f : T, cxNow, B], 20));
  const ob: Any = { segs, boxes: [] as number[][], lines: [...cutVs.filter((q: Any) => !held(q)).map((q: Any) => ({ y: YL(q.v), x0: L, x1: R, w: 5 })), { y: B, x0: L, x1: R }],
    bounds: [L + 1, T - 1.3 * f, R - 1, B - 0.15 * f], cutBounds: [L, T - 0.1 * f, R, B - 0.1 * f], inside: [0, 0, G.w, G.h] };
  // (on paper the gridlines are lines a word keeps off too: a reading on one reads struck through, Same pressure different kidney 6)
  if (c.paper) sL.ticks.forEach((v: number) => ob.lines.push({ y: YL(v), x0: L, x1: R, w: 3 }));
  const ddr = dr + 2;
  const boxes: number[][] = [...(ok ? [xk ? [cx - 1.5, G.B - 0.8 * f, cx + 1.5, G.B] : [cx - 1.5, G.T - 0.4 * f, cx + 1.5, G.B]] : []),
    ...dotPts.flatMap((d) => d.at.filter(Boolean).map((p) => [p![0] - ddr, p![1] - ddr, p![0] + ddr, p![1] + ddr]))];
  // each line's name on the drawing beside its own line (with against): the first clear spot along it
  const lineNames: { j: number; x: number; y: number; anchor: string }[] = [];
  const named: boolean[] = [];
  if (ser && G.ag) (ls.map((l: Any, j: number) => [l, j]) as [Any, number][]).sort((a: Any, b: Any) => cw(b[0].name || '', f, true) - cw(a[0].name || '', f, true) || a[1] - b[1]).forEach(([l, j]: [Any, number]) => {
    const ys = ser.ys[j], xs = lineX(j), tw = 1.12 * cw(l.name, f, true), cands: Any[] = [];
    const at = xs.map((_: unknown, i: number) => xs.length - 1 - i);
    for (const i of at) {
      const y = ys[i], x = X(xs[i]);
      if (!Number.isFinite(y)) continue;
      const rise = (ys[Math.min(ys.length - 1, i + 1)] ?? y) - (ys[Math.max(0, i - 1)] ?? y) >= 0, py2 = Yj(j)(y);
      for (const k of [0, 0.7, 1.4, 2.1, 2.8]) cands.push({ x: x + (rise ? -0.3 : 0.3) * f, y: py2 - (0.5 + k) * f, anchor: rise ? 'end' : 'start' }, { x: x + (rise ? 0.3 : -0.3) * f, y: py2 + (1.3 + k) * f, anchor: rise ? 'start' : 'end' });
      cands.push({ x, y: py2 - 0.55 * f, anchor: 'middle' }, { x, y: py2 + 1.35 * f, anchor: 'middle' });
    }
    const yAt = (k: number, px: number) => { const ys2 = ser.ys[k], xs2 = lineX(k); for (let i = 1; i < ys2.length; i++) { const a = X(xs2[i - 1]), b = X(xs2[i]);
      if (px >= Math.min(a, b) && px <= Math.max(a, b) && Number.isFinite(ys2[i - 1]) && Number.isFinite(ys2[i])) return Yj(k)(ys2[i - 1] + (ys2[i] - ys2[i - 1]) * ((px - a) / ((b - a) || 1))); } return null; };
    const own = (cd: Any) => { const x0 = cd.anchor === 'end' ? cd.x - tw : cd.anchor === 'middle' ? cd.x - tw / 2 : cd.x, mx = x0 + tw / 2, my = cd.y - 0.3 * f, a = yAt(j, mx);
      return a == null || ls.every((_: unknown, k: number) => { if (k === j) return true; const o = yAt(k, mx); return o == null || !((o - my) * (o - a) < 0); }); };
    const pl = cands.length ? P.placeWord(cands.filter(own), tw, f, { ...ob, boxes, lines: ob.lines.map((q: Any) => ({ ...q, w: 3 })) }) : null;
    named.push(!!pl && pl.n === 0);
    if (!pl) return;
    boxes.push(pl.box);
    lineNames.push({ j, x: pl.x, y: pl.y, anchor: pl.anchor });
  });
  // every name clear of everything, or none on the drawing: then the key at the top names the lines
  const fits = !ser || (named.length > 0 && named.every(Boolean));

  // the x cut-offs' names over the plot
  xCutLabs.forEach((q) => {
    const y = G.T - 0.45 * f;
    const p = P.placeWord([{ x: q.x, y, anchor: 'middle' }, { x: q.x + 0.3 * f, y, anchor: 'start' }, { x: q.x - 0.3 * f, y, anchor: 'end' }], q.tw, f, { boxes, inside: ob.inside });
    boxes.push(p.box);
    say(wordShapes, p.x, p.y, q.text, lk('cv.cut', { rate: q.rate }), { anchor: p.anchor });
  });
  // each dot's name in a column one gap off its dot, slid up or down only to clear the lines and words, with a leader to the dot (owner's pick B, carried to
  // the curve cards, 2 Dec 2026; dot-labels.ts sideLabels). Dots on one spot are named once, together ("Bands · Both"), never two words fighting for one place.
  const nd = dotPts.filter((d) => d.hasName && d.first), leads: Seg[] = [];
  const dn = lk('cv.dname', { num: !!G.stepKey }), dsz = dn.size ?? f, dw = dn.weight ?? 700;
  const groups = groupMarks(nd.map((d) => ({ x: d.first![0], y: d.first![1], r: dr, txt: d.txt })));
  const nameOb = { ...ob, boxes, lines: ob.lines.map((q: Any) => ({ ...q, w: 3 })) };
  // (a leader is judged for crossings from its name to half a line short of its dot: the dot's own line runs by within a pixel or two of the dot's middle,
  // and its walk joins there, so the last bit of every leader meets them, whatever side the name stands on)
  const clear = (l: number[]) => { const dx = l[0]! - l[2]!, dy = l[1]! - l[3]!, d = Math.hypot(dx, dy), k = d > 0.5 * f ? (0.5 * f) / d : 0; return [l[0]!, l[1]!, l[2]! + dx * k, l[3]! + dy * k]; };
  const own = (i: number) => (b: number[]) => groups[i]!.ms.some((m) => m.x >= b[0]! && m.x <= b[2]! && m.y >= b[1]! && m.y <= b[3]!);
  // (on paper a name is never wrapped: the column that cannot hold it on a line is not its place, and a leader takes it where it fits)
  const nameOf = (g: (typeof groups)[number]) => (room: number) => nameLines(g.ms.map((m) => ({ s: m.txt, weight: dw })), room, dsz, !c.paper);
  const named2 = sideLabels(groups.map((g) => ({ x: g.x, y: g.y, r: g.r, lines: nameOf(g) })),
    { L: L + 1, R: R - 1, T: T - 1.3 * f, B: B - 0.15 * f }, f, dsz,
    (box, lead, i) => P.boxScore(box, nameOb) + (lead ? ob.segs.filter((q: Seg) => (q.w == null || q.w === 2) && (last ? segsMeet(lead, q) : segsCross(clear(lead), q))).length
      + boxes.filter((b) => !own(i)(b) && leadHitsBox(lead, b as Box)).length : 0), last?.near ?? 1, !!last?.free);
  named2.placed.forEach((p) => {
    p.lines.forEach((ln, j) => say(wordShapes, p.x, midline(p.top + (j + 0.5) * p.lh, dsz), ln.s, { ...dn, weight: ln.weight }, { anchor: p.anchor }));
    if (p.lead) { leadShapes.push({ k: 'line', x1: p.lead[0], y1: p.lead[1], x2: p.lead[2], y2: p.lead[3], pen: stroke(lk('cv.lead')) }); leads.push(seg(p.lead, 2)); }
    boxes.push(p.box);
  });
  // (a name with no clear place anywhere: the dots carry numbers and a key under the chart names them, the last resort)
  const crowded = nd.length > 0 && !named2.ok;
  // `ends`: each line's value where the sweep starts and where it ends ("3.8" at no clot, "19.2" at full block), beside its own end point, so the slide's two numbers are read off the chart (capture af88a9c2)
  const endsSaid: { txt: string; px: number; py: number }[] = [];
  if (ser && t.ends) ls.forEach((l: Any, j: number) => {
    const ys = ser.ys[j], xs = lineX(j), Y = Yj(j);
    const idx = ys.map((v: number, i: number) => (Number.isFinite(v) ? i : -1)).filter((i: number) => i >= 0);
    if (!idx.length) return;
    for (const [i, side] of [[idx[0], -1], [idx[idx.length - 1], 1]] as [number, number][]) {
      // (a varix under the model's floor is the word the tile prints, never a size: fact varix.none, owner H2)
      const txt = varixFloorWord(l.k, ys[i]) ?? minusFixed(ys[i], dOf(l.unit, l.d)), px = X(xs[i]), py = Y(ys[i]);
      const an = side < 0 ? 'start' : 'end', cs = [-0.6, 1.4, -1.7, 2.5, -2.8, 3.7].map((dy) => ({ x: px - side * 0.5 * f, y: py + dy * f, anchor: an }));
      // (on paper two lines that start on one value, one point, say it once: two "112" stacked at the left of the axis, two-inflows 14)
      if (c.paper && endsSaid.some((q) => q.txt === txt && Math.abs(q.px - px) < 1.5 * f && Math.abs(q.py - py) < 1.5 * f)) continue;
      endsSaid.push({ txt, px, py });
      const { pl, size } = placeNum(cs, txt, { ...ob, boxes, lines: ob.lines.map((q: Any) => ({ ...q, w: 3 })) }, undefined);
      boxes.push(pl.box);
      say(wordShapes, pl.x, pl.y, txt, lk('cv.name', {}, l.c), { anchor: pl.anchor as TextShape['anchor'], size });   // (the weight is the look's own, cv.name: the 700, as the line names have)
    }
  });
  // The case's own numbers on the chart (3 Dec 2026): the varix and wall-stress chart by HVPG calls out each line's value at the case's marker,
  // in the line's colour, and the HVPG on the axis, so the card's header does not say them (card-tiles.js caseCallouts / shownBy).
  // The values are the goal's: the same state the tiles read, one source. A dot on each line anchors its number.
  const calls = ok && ser && !G.solo ? (caseCallouts(t) as string[]) : [];
  // the one line's reading at the case: a point on the line, a drop to the axis, the value large and what it is under it
  if (G.solo && ok && ser) {
    const l = ls[0], y = goal!.ys[0] as number, px = cx, py = YL(clamp(y, sL.min, sL.max)), ink = lk('cv.name', {}, l.c), r = Math.max(7, 0.55 * f);
    const v = minusFixed(y, l.d), value = varixFloorWord(l.k, y) ?? (tightUnit(l.unit) ? withUnit(v, l.unit, true) : v);
    const at0 = minusFixed(goal!.x as number, ax.d), where = xk === 'hvpg' ? `HVPG ${at0}` : `${at0} ${ax.unit}`;
    const dl = lk('cv.dot', {}, l.c);
    boxes.push([px - r - 2, py - r - 2, px + r + 2, py + r + 2], [px - 2, py, px + 2, B]);
    const at = soloBlock(value, `${l.name} ${l.unit}`, `at ${where}`, [px, py], [L, T, R, B], f, { ...ob, boxes, lines: ob.lines.map((q: Any) => ({ ...q, w: 3 })) });
    boxes.push(at.box);
    atShapes.push({ k: 'line', x1: cxNow, x2: cxNow, y1: py, y2: B, pen: { color: dl.fill!, w: 1.5 }, key: 'cv-at' });
    dotShapes.push({ k: 'circle', cx: px, cy: py, r, fill: dl.fill, pen: { color: ground, w: 3 } });
    say(wordShapes, at.x, at.value, value, ink, { size: at.big });
    at.subs.forEach((q) => say(wordShapes, at.x, q.y, q.s, ink));
  }
  if (calls.length) {
    const obs = { ...ob, boxes, lines: ob.lines.map((q: Any) => ({ ...q, w: 3 })) };
    const want: { j: number; px: number; py: number }[] = [];
    ls.forEach((l: Any, j: number) => {
      const y = goal!.ys[j], sc = j && !G.one && sR ? sR : sL;
      if (calls.includes(l.k) && Number.isFinite(y)) want.push({ j, px: cx, py: Yj(j)(clamp(y as number, sc.min, sc.max)) });
    });
    want.forEach(({ px, py }) => boxes.push([px - ddr, py - ddr, px + ddr, py + ddr]));
    want.forEach(({ j, px, py }) => {
      const l = ls[j], y = goal!.ys[j] as number, txt = varixFloorWord(l.k, y) ?? withUnit(minusFixed(y, dOf(l.unit, l.d)), l.unit, true);
      // (many places, the nearest that touches nothing: "57%" stood on the 2.5 cut-off's dashed line, next-bleed 13; on screen too since the larger dots and lines, "56%" fell under the axis)
      const cs = [-0.9, -1.8, 1.9, 2.8, 0.3, -2.7, 3.7, -3.6].flatMap((dy) => [
        { x: px + 0.7 * f, y: py + dy * f, anchor: 'start' }, { x: px - 0.7 * f, y: py + dy * f, anchor: 'end' }, { x: px, y: py + dy * f, anchor: 'middle' },
        { x: px + 1.6 * f, y: py + dy * f, anchor: 'start' }, { x: px - 1.6 * f, y: py + dy * f, anchor: 'end' }]);
      // (and the plot round the dot on a finer grid, taken only where every near place touches something: "56%" on the 2.5 line again in a tall drawing, engine ee31496)
      const far: typeof cs = [];
      for (let dy = -4; dy <= 4; dy += 0.45) for (let dx = 0.7; dx <= 7; dx += 0.6) far.push({ x: px + dx * f, y: py + dy * f, anchor: 'start' }, { x: px - dx * f, y: py + dy * f, anchor: 'end' });
      const { pl, size } = placeNum([...cs, ...far], txt, obs, { x: px, y: py, k: 0.05, hard: true });
      boxes.push(pl.box);
      const dl = lk('cv.dot', {}, l.c);
      dotShapes.push({ k: 'circle', cx: px, cy: py, r: dr, fill: dl.fill, pen: { color: rim(dl), w: dl.width ?? 1 } });
      say(wordShapes, pl.x, pl.y, txt, lk('cv.name', {}, l.c), { anchor: pl.anchor as TextShape['anchor'], size });
    });
    const xtxt = `HVPG ${minusFixed(goal!.x as number, dOf(ax.unit, ax.d))}`, xw = 1.1 * cw(xtxt, f, true);
    // (on paper higher rows too: the one row above the axis stood on a cut-off's dashed line or the next reading, varices 12 "HVPG 17")
    const xs2: import('./types.d.ts').Cand[] = [
      { x: cx, y: B - 1.15 * f, anchor: 'middle' }, { x: cx + 0.5 * f, y: B - 1.15 * f, anchor: 'start' },
      { x: cx - 0.5 * f, y: B - 1.15 * f, anchor: 'end' }, { x: cx, y: B - 2.2 * f, anchor: 'middle' },
      ...(c.paper ? [3.3, 4.4, 5.5, 7, 9].flatMap((dy): import('./types.d.ts').Cand[] => [
        { x: cx, y: B - dy * f, anchor: 'middle' }, { x: cx + 0.5 * f, y: B - dy * f, anchor: 'start' }, { x: cx - 0.5 * f, y: B - dy * f, anchor: 'end' }])
        .concat([{ x: cx, y: T - 0.45 * f, anchor: 'middle' }, { x: cx + 0.5 * f, y: T - 0.45 * f, anchor: 'start' }, { x: cx - 0.5 * f, y: T - 0.45 * f, anchor: 'end' }]) : [])];
    let px2 = P.placeWord(xs2, xw, f, obs, c.paper ? { x: cx, y: B, k: 0.05, hard: true } : null);
    // (on paper, where every such place touches something, the rows between and beside them: "HVPG 13" stood on the case's own "4.4 mm", next-bleed 13 in a tall drawing, engine 2b7dda2)
    if (c.paper && px2.n) {
      const far: typeof xs2 = [];
      for (let dy = 1.15; B - dy * f > T; dy += 0.45) for (let dx = 0.5; dx <= 7; dx += 0.6) {
        far.push({ x: cx + dx * f, y: B - dy * f, anchor: 'start' }, { x: cx - dx * f, y: B - dy * f, anchor: 'end' });
      }
      const r2 = P.placeWord([...xs2, ...far], xw, f, obs, { x: cx, y: B, k: 0.05, hard: true });
      if (r2.n < px2.n) px2 = r2;
    }
    boxes.push(px2.box);
    say(wordShapes, px2.x, px2.y, xtxt, lk('cv.name', {}, '--text-2'), { anchor: px2.anchor as TextShape['anchor'] });
  }
  // On paper the case is drawn the way the slide's words say it: "The ring is the patient before the bleed" (14 decks' notes), a ring on each line where the case reads it, and its upright
  // named, so a reader can tell it from a cut-off (design lead, 14 Dec 2026, C4; the screen draws neither: the 29 Oct "no more circles" is the screen's).
  // It is placed before the cut-offs' names, which keep off it. The name stands by a ring of its own,
  // beside it, or else on the first clear spot of the plot with a leader that ends on the nearest ring (design lead, 15 Dec, K1: "This case" with no ring or leader).
  if (c.paper && ok && ser) {
    const rr2 = dr * 1.8, taken: number[][] = [], rings: number[][] = [], words: number[][] = [];
    ls.forEach((l: Any, j: number) => {
      const y = goal!.ys[j], sc = j && !G.one && sR ? sR : sL;
      if (!Number.isFinite(y)) return;
      const px = cx, py = Yj(j)(clamp(y as number, sc.min, sc.max)), dl = lk('cv.dot', {}, l.c);
      dotShapes.push({ k: 'circle', cx: px, cy: py, r: rr2, pen: { color: dl.fill ?? dl.stroke!, w: 1.8 }, key: 'cv-case-ring' });
      taken.push([px - rr2 - 1, py - rr2 - 1, px + rr2 + 1, py + rr2 + 1]);
      rings.push([px, py]);
    });
    // (a ring on the plot's edge, the case at week 0, stood on the axis numbers: the "1" and the "3.5" of Pregnancy 1 and 2.
    // The numbers of that side move out together, so the column stays one column.)
    for (const side of ['end', 'start'] as const) {
      const col = gridShapes.filter((q): q is TextShape => q.k === 'text' && q.anchor === side && Math.abs(q.x - (side === 'end' ? L - 6 : R + 6)) < 0.01);
      const want = Math.max(0, ...col.flatMap((q) => rings.map(([px, py]) => {
        const w = cw(q.s, q.size, (q.weight ?? 500) >= 600), x0 = side === 'end' ? q.x - w : q.x, y0 = q.y - 0.72 * q.size, y1 = q.y + 0.2 * q.size;
        const nx = Math.max(x0, Math.min(px!, x0 + w)), ny = Math.max(y0, Math.min(py!, y1));
        if (Math.hypot(nx - px!, ny - py!) >= rr2 + 1.5) return 0;
        return side === 'end' ? x0 + w - (px! - rr2 - 3) : px! + rr2 + 3 - x0;
      })));
      for (const q of col) q.x += side === 'end' ? -want : want;
    }
    for (const q of [...panelShapes, ...zoneShapes, ...gridShapes, ...legendShapes, ...axisShapes, ...stepShapes, ...wordShapes, ...(G.ag && !fits ? altShapes : [])]) {
      if (q.k !== 'text' || !q.s.trim()) continue;
      const w = cw(q.s, q.size, (q.weight ?? 500) >= 600), x0 = q.anchor === 'end' ? q.x - w : q.anchor === 'middle' ? q.x - w / 2 : q.x;
      const [u0, u1] = q.baseline === 'middle' ? [-0.36, 0.36] : q.baseline === 'top' ? [0, 0.92] : [-0.72, 0.2];
      taken.push([x0, q.y + u0 * q.size, x0 + w, q.y + u1 * q.size]);
      words.push([x0, q.y + u0 * q.size, x0 + w, q.y + u1 * q.size]);
    }
    // (the upright lines are in the way too: the case's own and each x cut-off's: a name across one reads struck through)
    taken.push([cx - 0.5, T - 0.4 * f, cx + 0.5, B], ...xCutLabs.map((q) => [q.x - 0.5, T - 0.2 * f, q.x + 0.5, B]));
    const ww = 1.1 * cw('This case', f, true);
    type Spot = { x: number; y: number; anchor: string };
    const box0 = (q: Spot) => (q.anchor === 'end' ? q.x - ww : q.anchor === 'middle' ? q.x - ww / 2 : q.x);
    const room = (q: Spot) => box0(q) >= 1 && box0(q) + ww <= G.w - 1 && q.y - 0.72 * f >= 0 && q.y + 0.2 * f <= B;
    // (a curve's line, a gridline or a cut-off's rule through the name is a hit as well as any word, ring or tick)
    const cut = (q: Spot) => P.boxScore([box0(q), q.y - 0.72 * f, box0(q) + ww, q.y + 0.2 * f], { ...nameOb, boxes: [] });
    const onWord = (q: Spot) => taken.filter((t) => box0(q) < t[2]! && box0(q) + ww > t[0]! && q.y - 0.72 * f < t[3]! && q.y + 0.2 * f > t[1]!).length;
    // (a dot's name's leader through the name is a hit too: "This case" stood on the leader of "Cirrhosis, CSPH", ncph/relation at engine ee31496)
    const onLead = (q: Spot) => leads.filter((l) => leadHitsBox(l, [box0(q), q.y - 0.72 * f, box0(q) + ww, q.y + 0.2 * f] as Box)).length;
    const hit = (q: Spot) => cut(q) + onWord(q) + onLead(q);
    const rows = Math.max(1, Math.floor((B - T) / (0.8 * f))), dys = Array.from({ length: rows }, (_, i) => 0.9 + i * 0.8);
    // (beside each ring first, one gap off it; then beside the case's upright and each x cut-off's, with a leader to the nearest ring)
    const sideOf = (rx: number, ry: number, k: number): Spot[] => [
      { x: rx + rr2 + 0.4 * f, y: ry + (0.26 + k) * f, anchor: 'start' }, { x: rx - rr2 - 0.4 * f, y: ry + (0.26 + k) * f, anchor: 'end' }];
    const byRing = rings.flatMap(([rx, ry]) => [0, -0.9, 0.9, -1.8, 1.8].flatMap((k) => sideOf(rx!, ry!, k))).filter(room);
    const beside = (sx: number): Spot[] => dys.flatMap((dy) => [{ x: sx + 0.6 * f, y: T + dy * f, anchor: 'start' }, { x: sx - 0.6 * f, y: T + dy * f, anchor: 'end' }]);
    const cs: Spot[] = [{ x: cx, y: T - 0.45 * f, anchor: 'middle' }, ...[cx, ...xCutLabs.map((q) => q.x)].flatMap(beside)].filter(room);
    // (a spot away from every ring has a leader to the nearest ring's rim)
    const leadOf = (q: Spot): number[] | null => {
      // (from the word's own ink, not the wider box the spot is judged by: a leader that starts a letter off its word reads as loose)
      const rw = cw('This case', f, true), x0 = q.anchor === 'end' ? q.x - rw : q.anchor === 'middle' ? q.x - rw / 2 : q.x, y0 = q.y - 0.72 * f, y1 = q.y + 0.2 * f;
      const r = rings.reduce((a, t) => (Math.hypot(t[0]! - (x0 + rw / 2), t[1]! - q.y) < Math.hypot(a[0]! - (x0 + rw / 2), a[1]! - q.y) ? t : a), rings[0]!);
      if (!r) return null;
      const sx = Math.min(Math.max(r[0]!, x0), x0 + rw), sy = Math.min(Math.max(r[1]!, y0), y1), dd = Math.hypot(r[0]! - sx, r[1]! - sy);
      return dd > rr2 + 2 ? [sx, sy, r[0]! - ((r[0]! - sx) / dd) * (rr2 + 1), r[1]! - ((r[1]! - sy) / dd) * (rr2 + 1)] : null;
    };
    // (the leader runs clear of every word, box and other leader, and across no more than a curve's line)
    const through = (q: Spot) => {
      const g = leadOf(q);
      return g ? [...words, ...boxes].filter((b) => leadHitsBox(g, b as Box)).length + leads.filter((l2) => segsCross(g, l2)).length : 0;
    };
    const gapRing = (q: Spot) => Math.min(...rings.map(([rx, ry]) => Math.hypot(Math.max(box0(q) - rx!, 0, rx! - box0(q) - ww), Math.max(q.y - 0.72 * f - ry!, 0, ry! - q.y - 0.2 * f))));
    // (else the clear spot of the whole plot nearest a ring, its leader clear of every word)
    // (a leader across a curve's line costs a little, a word or a box a great deal: the clearest spot, then the shortest and least crossed leader)
    const crossed = (q: Spot) => { const g = leadOf(q); return g ? ob.segs.filter((s2: Seg) => s2.w == null && segsCross(g, s2)).length : 0; };
    const roam = (): Spot | undefined => {
      const all: Spot[] = [];
      for (let y = T + 0.9 * f; y <= B - 0.3 * f; y += 0.5 * f) for (let x = G.L + 0.5 * f; x + ww <= G.R; x += 0.7 * f) all.push({ x, y, anchor: 'start' });
      const clear = all.filter((q) => rings.length && room(q) && hit(q) + through(q) === 0).map((q) => [gapRing(q) + 25 * crossed(q), q] as const);
      return clear.sort((a, b) => a[0] - b[0])[0]?.[1];
    };
    const near = byRing.find((q) => hit(q) === 0);
    const worst = (q: Spot) => hit(q) + through(q);
    const pick = near ?? cs.find((q) => worst(q) === 0 && crossed(q) === 0) ?? roam() ?? cs.find((q) => worst(q) === 0) ?? cs.reduce((a, q) => (worst(q) < worst(a) ? q : a), cs[0]!);
    if (pick) {
      say(wordShapes, pick.x, pick.y, 'This case', lk('cv.name', {}, '--text-2'), { anchor: pick.anchor as TextShape['anchor'] });
      boxes.push([box0(pick) - 3, pick.y - 0.85 * f - 1, box0(pick) + ww + 3, pick.y + 0.3 * f + 1], ...rings.map(([rx, ry]) => [rx! - rr2 - 1, ry! - rr2 - 1, rx! + rr2 + 1, ry! + rr2 + 1]));
      const g = near ? null : leadOf(pick);
      if (g) { leadShapes.push({ k: 'line', x1: g[0]!, y1: g[1]!, x2: g[2]!, y2: g[3]!, pen: stroke(lk('cv.lead')) }); leads.push(seg(g, 2)); }
    }
  }

  // the cut-offs' names
  const nameGaps: number[][] = [];
  cutLabs.forEach((q) => {
    const ly = q.cands[0].y + 0.35 * f, endN = (x0: number, x1: number) => ob.segs.filter((s2: Seg) => s2.w == null && P.segHits(s2 as unknown as [number, number, number, number], [x0, ly - 2 * f, x1, ly + 2 * f])).length;
    const rN = endN(G.R - q.tw - 3, G.R), lN = endN(G.L, G.L + q.tw + 3), ends = lN < rN ? [['start', G.L + 3], ['end', G.R - 3]] : [['end', G.R - 3], ['start', G.L + 3]];
    const clear = ends.flatMap(([anchor, x]) => [0.4, 0.9, 1.4].map((d) => ({ x, y: ly - d * f, anchor })));
    const near = ok ? q.cands.filter((s2) => s2.anchor === 'end').flatMap((s2) => [{ ...s2, x: cx - 0.5 * f, anchor: 'end' }, { ...s2, x: cx + 0.5 * f, anchor: 'start' }]) : [];
    const obs = { segs: [...ob.segs, ...leads], boxes, bounds: ob.cutBounds, lines: q.lines, inside: ob.inside, boxW: 8 };
    const cs = [...clear, ...q.cands, ...near];
    let p = P.placeWord(cs, q.tw, f, { ...obs, segPad: 0.5 * f }), short = false;
    if (p.n) { const r2 = P.placeWord(cs, q.tw, f, obs); if (r2.n < p.n) p = r2; }
    if (q.short && (q.useShort || p.n > 0)) { const r2 = P.placeWord([...clear, ...q.cands, ...near], q.twS, f, obs); if (q.useShort || r2.n < p.n) { p = r2; short = true; q.useShort = true; } }
    boxes.push(p.box);
    if (c.paper) nameGaps.push(p.box as number[]);
    say(wordShapes, p.x, p.y, short ? q.short! : q.txt, lk('cv.cut', { rate: q.rate, on: !!p.on }), { anchor: p.anchor });
  });
  // the zone's name inside it
  if (zoneLab) {
    const cands: Any[] = [];
    for (const dy of [0.7, 1.9, 3.1]) cands.push({ x: G.R - 0.6 * f, y: G.B - dy * f, anchor: 'end' }, { x: G.L + 0.6 * f, y: G.B - dy * f, anchor: 'start' }, { x: (G.L + G.R) / 2, y: G.B - dy * f, anchor: 'middle' });
    // (rows between those, inside the zone, for a chart whose foot is crowded: Treatment 18; the name never lands on a word or the axis)
    const edgeAt = (x: number): number => {
      for (let i = 1; i < zonePts.length; i++) {
        const [xa, ya] = zonePts[i - 1]!, [xb, yb] = zonePts[i]!;
        if (x >= xa! && x <= xb!) return xb === xa ? Math.min(ya!, yb!) : ya! + ((yb! - ya!) * (x - xa!)) / (xb! - xa!);
      }
      return zonePts.length ? (x < zonePts[0]![0]! ? zonePts[0]![1]! : zonePts.at(-1)![1]!) : G.T;
    };
    const inZone = (c: Any): boolean => {
      const x0 = c.anchor === 'end' ? c.x - zoneLab.tw : c.anchor === 'middle' ? c.x - zoneLab.tw / 2 : c.x;
      return [0, 0.25, 0.5, 0.75, 1].every((k) => c.y - 0.85 * f - 1 >= edgeAt(x0 + k * zoneLab!.tw) + 2);
    };
    for (let dy = 0.7; dy <= 9; dy += 0.1) for (const [x, anchor] of [[G.R - 0.6 * f, 'end'], [G.L + 0.6 * f, 'start'], [(G.L + G.R) / 2, 'middle']] as const) {
      const c = { x, y: G.B - dy * f, anchor };
      if (!cands.some((q) => Math.abs(q.y - c.y) < 0.05 && q.anchor === anchor) && inZone(c)) cands.push(c);
    }
    const pl = P.placeWord(cands, zoneLab.tw, f, { ...ob, boxes });
    boxes.push(pl.box);
    say(wordShapes, pl.x, pl.y, zoneLab.text, lk('cv.zone.t'), { anchor: pl.anchor });
  }
  // the lines' names on the drawing (when they fit) or their key at the top (when they do not)
  if (ser && fits) lineNames.forEach((n) => say(wordShapes, n.x, n.y, ls[n.j].name, lk('cv.name', {}, ls[n.j].c), { anchor: n.anchor as TextShape['anchor'] }));

  const label = `${ls.map((l: Any) => l.name).join(' and ')} against ${ax.name.toLowerCase()}, ${minusFixed(G.x0, ax.d)} to ${minusFixed(G.x1, ax.d)} ${ax.unit}`
    + (ok ? `; this case at ${minusFixed(goal!.x as number, ax.d)} ${ax.unit}: ${ls.map((l: Any, j: number) => (Number.isFinite(goal!.ys[j]) ? `${l.name} ${minusFixed(goal!.ys[j] as number, l.d)} ${l.unit}` : '')).filter(Boolean).join(', ')}` : '')
    + (dotPts.length ? `; also ${dotPts.map((d) => d.full).filter(Boolean).join(', ')}` : '');
  // a cut-off a drawn line lies on (the closed-GRS fundal line is flat at 2.5 mm, exactly on the "Varix 2.5" cut-off, gastric varices 12): its dashes ran over the line's own dashes into one muddy band.
  // The cut-off is drawn as a thin solid hairline under the line instead, so the line's dashes read over it.
  cutShapes.forEach((q, i) => {
    if (q.k !== 'line') return;
    const under = lineShapes.some((l) => l.k === 'path' && l.pts.length >= 4 && l.pts.every((v, j) => j % 2 === 0 || Math.abs(v - q.y1) < 2));
    if (under) cutShapes[i] = { ...q, pen: { ...q.pen, dash: undefined, w: Math.min(q.pen.w, 1) } };
  });
  // (on paper a gridline is broken where a cut-off's name had no row clear of it: the line stops 2 px short of the word's box
  // and starts again past it, never behind the word: tips-doppler "PPG 12 mmHg")
  const gridGapped: Shape[] = !c.paper || !nameGaps.length ? gridShapes : gridShapes.flatMap((g): Shape[] => {
    if (g.k !== 'line' || g.y1 !== g.y2) return [g];
    const hit = nameGaps.filter((b) => g.y1 > b[1]! - 1 && g.y1 < b[3]! + 1 && Math.min(g.x1, g.x2) < b[2]! && b[0]! < Math.max(g.x1, g.x2)).sort((a, b) => a[0]! - b[0]!);
    if (!hit.length) return [g];
    const out: Shape[] = [];
    let x = Math.min(g.x1, g.x2);
    const end = Math.max(g.x1, g.x2);
    for (const b of hit) { if (b[0]! - 2 > x) out.push({ ...g, x1: x, x2: b[0]! - 2 }); x = Math.max(x, b[2]! + 2); }
    if (end > x) out.push({ ...g, x1: x, x2: end });
    return out;
  });
  // (an axis number a ring or a dot stands on, the case at the axis's end: Pregnancy 2 and 4, the ring on "3.5",
  // is drawn again over it, its halo in the ground's colour, so the number reads through the mark)
  const marks = dotShapes.filter((q) => q.k === 'circle');
  const numbersOver: Shape[] = [...gridGapped, ...axisShapes].flatMap((q): Shape[] => {
    if (q.k !== 'text' || q.rot) return [];
    const tw = measure(q.s, q.size, q.weight ?? 500), x0 = q.anchor === 'end' ? q.x - tw : q.anchor === 'middle' ? q.x - tw / 2 : q.x;
    const reach = (m: { cx: number; cy: number; r: number; pen?: { w: number } }): number => {
      const nx = Math.max(x0, Math.min(m.cx, x0 + tw)), ny = Math.max(q.y - 0.8 * q.size, Math.min(m.cy, q.y + 0.2 * q.size));
      return m.r + (m.pen?.w ?? 0) / 2 - Math.hypot(nx - m.cx, ny - m.cy);
    };
    const hit = marks.some((m) => m.k === 'circle' && reach(m) > 0);
    return hit ? [{ ...q, halo: { color: clean ? ground : lk('plot.bg').fill!, w: 3 } }] : [];
  });
  const shapes: Shape[] = [...panelShapes, ...zoneShapes, ...gridGapped, ...cutShapes, ...xCutShapes, ...legendShapes,
    ...(G.ag && !fits ? altShapes : []), ...axisShapes, ...stepShapes, ...atShapes, ...walkShapes, ...lineShapes, ...leadShapes, ...dotShapes,
    ...numbersOver, ...wordShapes];
  // the walks sit under the lines in the order (walks, arrows, lines, leads, dots, names): walks above are pushed with arrows; keep that order
  return { frame: { w, h, shapes, label }, G, fits, crowded, names: { placed: named2.placed, groups, dr } };
}

/** The last tries before a crowded chart's names turn to numbers and a key (4 Dec 2026: the engine's 1f9d207 numbers moved the dots of three relation
 *  cards into crowds). Each try lets the x axis take three ticks (its ends and a whole-number middle, 0, 30, 60) so its name keeps the tick row and
 *  the plot its height; a name may stand up to `near` lines nearer another dot than its own (its leader still runs to its own dot); with `free` it may
 *  stand in any open spot in reach, not only in a column beside its dot. The rules of placement hold in every try: no name on a line, a dot or another
 *  name, no leader across a curve or a name, all the way to its dot's rim (the first passes forgive the last half line, where the dot's own line
 *  runs by). Only a chart whose names found no place reaches them, so every name that stands today stands where it did
 *  (every curve card, size and look, compared frame by frame); the first try that names every dot is taken, and where none does, the key. */
type LastTry = { near: number; free?: boolean };
const LAST_TRIES: readonly LastTry[] = [{ near: 1 }, { near: 2 }, { near: 3 }, { near: 1, free: true }, { near: 2, free: true }, { near: 3, free: true }];
export function curveFrame(spec: CurveSpec, c: ChartCtx): CurveOut {
  const f = c.type.sm, w = Math.max(160, c.w), base = fitHeight(spec.height ?? curveHeight(w, f), c) + fitHeight(spec.freed ?? 0, c), own = paperAsk(base, c);
  // (a page that asks the chart taller is not held to the room the screen's card leaves it)
  const h = Math.round(Math.max(8 * f, heldToRoom(own, own > base ? undefined : fitRoom(spec.room, c), f)!));
  let out = drawOnce(spec, c, w, h, f, false, false);
  // a crowd of names, before the numbers and key: the last tries (LAST_TRIES). Only a chart whose names found no place reaches them, so every name that stands today stands where it did
  for (const lt of LAST_TRIES) { if (!out.crowded) break; const l = drawOnce(spec, c, w, h, f, false, false, lt); if (!l.crowded) out = l; }
  // a crowd of names: numbers on the dots and a key under the chart, if the plot keeps its height
  if (out.crowded) { const g2 = drawOnce(spec, c, w, h, f, true, false); if (g2.G.B - g2.G.T >= 5 * f) out = g2; }
  // with against, names that found no clear spot: the key of the lines above the plot, the plot a little shorter
  if (out.G.ag && !out.G.alt && !out.fits) out = drawOnce(spec, c, w, h, f, !!out.G.stepKey, true);
  // (held to the room: the card judges its pair by the height the chart wants, Frame.want)
  return own > h + 0.5 ? { ...out, frame: { ...out.frame, want: Math.round(own) } } : out;
}

/** The same frame with the case's line at x (shown units): the line glides after its goal while the words stay put (moveAt: a frame of the glide moves that line and nothing else). */
export function withAtX(out: CurveOut, x: number): Frame {
  const G = out.G, px = G.L + (G.R - G.L) * (clamp(x, Math.min(G.x0, G.x1), Math.max(G.x0, G.x1)) - G.x0) / ((G.x1 - G.x0) || 1);
  return { ...out.frame, shapes: out.frame.shapes.map((s) => (s.k === 'line' && s.key === 'cv-at' ? { ...s, x1: px, x2: px } : s)) };
}
