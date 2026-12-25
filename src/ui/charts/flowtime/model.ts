// Two readings over time on one chart (flow-time.js, the presenter's flow-time tool): the portal pressure and flow around a meal, or two of a slide's readings over the days of its
// time-lapse. Two y-axes (the lower line on the left, the upper on the right), each fitted tight to its own line. Pure: the series, the scales, the geometry and where the first values stand.
import { READING_COLOUR as RC } from '../plot/reading-colours.generated.js';
import { decOf, pairScales, yOf, niceStep, type Scale, type ScaleOpt } from '../plot/scales.ts';
import { placeStarts, type Box, type PlaceArgs, type Placed } from '../plot/labels.ts';
import { measure } from '../measure.ts';
import { TICK_PITCH_MIN } from '../axes.ts';
import { withUnit as joinUnit } from '../fmt.ts';
import { PSG } from '../../../engine/hv-flag.ts';
import { varixFloorWord } from '../../../shared/cuts.ts';
import { clamp } from '../../../shared/num.ts';

const tokOf = (v: string) => v.replace(/^--/, '');
export const cw = (t: string, f: number, bold = false) => measure(t, f, bold ? 700 : 500);

export const MINUTES = { from: -10, rise: 30, end: 40 };
export interface Axis { from: number; rise: number; end: number }
interface LineOpt extends ScaleOpt { given?: boolean; base?: number }
type LineDef = readonly [name: string, unit: string, decimals: number, colour: string, mult?: number, opt?: LineOpt];
/** The lines a chart can plot (fingerprint keys): name, unit, decimals, colour token, a scale on the model's value and options. */
export const LINE: Record<string, LineDef> = {
  pv: ['Portal pressure', 'mmHg', 1, tokOf(RC.pv)], ppg: ['PPG', 'mmHg', 1, tokOf(RC.ppg)], pvFlow: ['Portal flow', 'L/min', 1, tokOf(RC.pvFlow)],
  sin: ['Sinusoids', 'mmHg', 1, tokOf(RC.sin)], asc: ['Ascites', 'L', 1, tokOf(RC.asc), 0.001],
  hvpg: ['HVPG', 'mmHg', 1, tokOf(RC.hvpg)], varix: ['Varix', 'mm', 1, tokOf(RC.varix)],
  wt: ['Body weight', '% of start', 0, tokOf(RC.wt), 1, { given: true, base: 100, scale: [84, 100, 4] }], lsm: ['Stiffness', 'kPa', 1, tokOf(RC.lsm), 1, { pad: 0.15 }],
  ssm: ['Spleen stiffness', 'kPa', 1, tokOf(RC.ssm), 1, { pad: 0.15 }], salb: ['Albumin', 'g/dL', 1, tokOf(RC.salb), 1, { pad: 0.2 }],
  rpp: ['Abdominal perfusion pressure', 'mmHg', 0, tokOf(RC.rpp)], iap: ['Intra-abdominal pressure', 'mmHg', 0, tokOf(RC.asc)],   // (the IAP wears the ascites' colour, the one the APP's partner chart already wore: two lines never share one)
  he: ['HE risk (model)', 'index', 2, tokOf(RC.he), 1, { pad: 0.2 }],
  gv: ['Fundal varix', 'mm', 1, tokOf(RC.gv)], liver: ['Sinusoidal flow', '%', 0, tokOf(RC.liver), 1, { pad: 0.2 }], map: ['Mean arterial pressure', 'mmHg', 0, tokOf(RC.map)], co: ['Cardiac output', 'L/min', 1, tokOf(RC.co), 1, { pad: 0.2 }],
};
export const MEAL_LINES = ['pv', 'pvFlow'] as const;
/** A reference mark on the chart: another state's value of one of the chart's lines (a dashed tick at the plot's right with its words), e.g. "EVL alone 7.3 mm" on the carvedilol slide that quotes it. */
export interface FlowRef { /** 'pv' the first line (left axis), 'flow' the second (right axis) */ slot: 'pv' | 'flow'; /** the value in the line's shown units */ v: number; text: string }
/** The refs a tool names (`refs: [{ line, from: <slide id>, text }]`), in the line's shown units, from each slide's settled state. A ref whose state has no number is left out. */
export function refsOf(tool: { lines?: unknown; refs?: unknown } | null | undefined, fpOf: (id: string) => object | null): FlowRef[] {
  const lines: readonly unknown[] = Array.isArray(tool?.lines) ? tool.lines : MEAL_LINES, out: FlowRef[] = [];
  for (const r of Array.isArray(tool?.refs) ? tool.refs : []) {
    if (!r || typeof r !== 'object' || typeof r.line !== 'string' || typeof r.from !== 'string' || typeof r.text !== 'string') continue;
    const j = lines.indexOf(r.line), v = (fpOf(r.from) as Record<string, unknown> | null)?.[r.line];
    if (j < 0 || j > 1 || typeof v !== 'number' || !Number.isFinite(v)) continue;
    out.push({ slot: j ? 'flow' : 'pv', v: v * (LINE[r.line]?.[4] ?? 1), text: r.text });
  }
  return out;
}
const opt = (k: string): LineOpt => LINE[k]?.[5] || {};
export const modelLines = (lines: readonly string[]) => lines.filter((k) => !opt(k).given);
export const trailKeys = (tool: { lines?: readonly string[] } | null | undefined) => (tool?.lines ? modelLines(tool.lines) : true);
/** A value with its unit; on paper a pressure (mmHg) prints whole, as every pressure does there (his ruling, 14 Dec: "Round gradients whole too"). */
export const withUnit = (v: number, d: number, unit: string, paper = false) => joinUnit(v.toFixed(paper && unit === 'mmHg' ? 0 : d), unit, true);
/** A line's value as every chart prints it (its first value, its head, its sentence): the number with its unit, or the word the tile prints where the reading is
 *  not a size at all, "None" for a varix under the model's floor (fact varix.none; owner H2, 14 Dec 2026: the chart plotted 3.8 to 2.0 mm under a tile that said None). */
export const lineValue = (key: string, v: number, d: number, unit: string, paper = false): string => varixFloorWord(key, v) ?? withUnit(v, d, unit, paper);

export type Trail = readonly (readonly number[])[];
export interface FlowSeries {
  min: number[]; pv: number[]; flow: number[]; pScale: Scale; fScale: Scale; ax: Axis;
  /** another patient's same lines, drawn dotted under these (the After a meal card's healthy adult); none: no such line */
  ghost?: { pv: number[]; flow: number[] } | null;
}
export interface FlowView { scales?: Record<string, readonly [number, number, number]>; before?: Record<string, number> }

/** trail: [[day, ...the model's lines], ...] → the series one value a step from ax.from to ax.end, each one's scale, and the axis. */
export function flowTimeSeries(trail: Trail | null | undefined, clock: 'meal' | 'days' = 'meal', lines: readonly string[] = MEAL_LINES, given: Record<string, number> | null = null, view: FlowView | null = null,
  ghost: Trail | null = null): FlowSeries | null {
  const model = modelLines(lines), col = (k: string) => 1 + model.indexOf(k);
  const rows = (t: Trail | null | undefined) => (t || []).filter((r) => r && model.every((k) => Number.isFinite(r[col(k)])));
  const pts = rows(trail), gpts = rows(ghost);
  if (pts.length < 2 || lines.some((k) => opt(k).given && !Number.isFinite(given?.[k]))) return null;
  const d0 = pts[0]![0]!, span = Math.max(1e-6, pts.at(-1)![0]! - d0);
  const ax: Axis = clock === 'days' ? { from: 0, rise: Math.max(1, Math.round(span)), end: Math.max(1, Math.round(span)) } : MINUTES;
  const x = lines.map((k) => LINE[k]?.[4] ?? 1);
  // (a trail's value of line j at minute m: its days spread over the rise, as the slide's time-lapse plays them)
  const along = (ps: (readonly number[])[], j: number, m: number) => {
    const p = clamp(m / ax.rise, 0, 1), k = lines[j]!, e0 = ps[0]![0]!, sp = Math.max(1e-6, ps.at(-1)![0]! - e0);
    if (opt(k).given) return (((opt(k).base || 0) - (opt(k).base ? 1 : -1) * given![k]! * p) * x[j]!);
    const d = e0 + sp * p, i = clamp(ps.findIndex((r) => r[0]! >= d), 1, ps.length - 1);
    const f = clamp((d - ps[i - 1]![0]!) / Math.max(1e-9, ps[i]![0]! - ps[i - 1]![0]!), 0, 1);
    return (ps[i - 1]![col(k)]! + (ps[i]![col(k)]! - ps[i - 1]![col(k)]!) * f) * x[j]!;
  };
  const min = Array.from({ length: ax.end - ax.from + 1 }, (_, k) => ax.from + k);
  const lead = clock === 'days' && view?.before && lines.every((k) => Number.isFinite(view.before![k])) ? 1 : 0;
  const col0 = (j: number) => Array.from({ length: min.length }, (_, k) => (k < lead ? view!.before![lines[j]!]! * x[j]! : along(pts, j, min[k]!)));
  const pv = col0(0), flow = col0(1);
  // (the dotted lines: the other trail on the same clock; a model line only, never a given one)
  const g = gpts.length >= 2 && !lines.some((k) => opt(k).given) ? { pv: min.map((m) => along(gpts, 0, m)), flow: min.map((m) => along(gpts, 1, m)) } : null;
  const o = (j: number): LineOpt => (view?.scales?.[lines[j]!] ? { ...opt(lines[j]!), scale: view.scales[lines[j]!] } : opt(lines[j]!));
  // (each axis is fitted to its line and, when there is one, the dotted line beside it, so both stand inside the plot)
  const same = !opt(lines[0]!).given && !opt(lines[1]!).given && LINE[lines[0]!]?.[1] === LINE[lines[1]!]?.[1];
  const [pScale, fScale] = pairScales(g ? [...pv, ...g.pv] : pv, g ? [...flow, ...g.flow] : flow, o(0), o(1), same);
  return { min, pv, flow, pScale, fScale, ax, ...(g ? { ghost: g } : {}) };
}
/** The chart's own reading of each model line at share p (0 to 1) of its time-lapse: the trail's value there, the number its head prints. */
export function trailReading(trail: Trail | null | undefined, lines: readonly string[], p: number): Record<string, number> | null {
  const model = modelLines(lines), col = (k: string) => 1 + model.indexOf(k);
  const pts = (trail || []).filter((r) => r && model.every((k) => Number.isFinite(r[col(k)])));
  if (pts.length < 2 || !model.length) return null;
  const d0 = pts[0]![0]!, span = Math.max(1e-6, pts.at(-1)![0]! - d0), d = d0 + span * clamp(p, 0, 1), i = clamp(pts.findIndex((r) => r[0]! >= d), 1, pts.length - 1);
  const f = clamp((d - pts[i - 1]![0]!) / Math.max(1e-9, pts[i]![0]! - pts[i - 1]![0]!), 0, 1), out: Record<string, number> = {};
  for (const k of model) out[k] = pts[i - 1]![col(k)]! + (pts[i]![col(k)]! - pts[i - 1]![col(k)]!) * f;
  return out;
}

export interface KeyInfo { c: string; name: string; unit: string; w: number }
/** A line's name: the gradient is the PSG while a stent is in (hv-flag.ts PSG, one rule for every surface), the PPG otherwise. */
export const lineName = (key: string, stented = false): string => (key === 'ppg' && stented ? PSG.short : LINE[key]![0]);
export const legendOf = (keys: readonly string[], f: number, stented = false): KeyInfo[] => keys.map((key) => {
  const [, unit, , c] = LINE[key]!, name = lineName(key, stented);
  return { c, name, unit, w: 22 + cw(name, f, true) + 6 + cw(unit, f) };
});
const bandRoom = (rxN: number, f: number) => (rxN ? (1.4 + 0.32 * rxN) * f : 0);
export const rxGap = (rxN: number, f: number) => (rxN ? Math.max(3, f * 0.3) + 2 : 0);
/** The height the chart wants at width w in type f: room for both lines, its legend, clock and treatment bars. */
export function flowTimeHeight(w: number, f: number, keys: readonly string[] = MEAL_LINES, bandEm = 0): { min: number; preferred: number } {
  const legend = legendOf(keys, f), rows = legend[0]!.w + legend[1]!.w + 2 * f <= w ? 1 : 2, bands = bandEm * f;
  return { min: (rows * 1.5 + 1.9 + 1.7 + 6) * f + bands, preferred: Math.max(0.6 * w, 15 * f) + bands };
}
/** The smallest gap between two ticks of the pressure axis, px: the one every chart keeps (axes.ts). */
export { TICK_PITCH_MIN };
/** The height at which an axis of `ticks` ticks keeps TICK_PITCH_MIN between them: the frame's fixed rows (legend, clock,
 *  treatment bars, the inset) plus the gaps. A phone's one height is never under it, so a chart with more ticks is given
 *  more height, not a cramped axis. */
export const tickRoom = (w: number, f: number, keys: readonly string[], bandEm: number, ticks: number): number => {
  const legend = legendOf(keys, f), rows = legend[0]!.w + legend[1]!.w + 2 * f <= w ? 1 : 2;
  return (rows * 1.5 + 1.9 + 1.7 + 0.55) * f + bandEm * f + (ticks - 1) * TICK_PITCH_MIN;
};
/** The height the chart is drawn at: what it wants, held to the room its card leaves it (presenter-zoom.js fitFlowTime: `room >= min ? min(preferred, room) : keep it`) and, on a phone's stacked card,
 *  to the one height for it (`.pz.stack.stack .pz-flowtime { --ft-h: min(43cqi, 144px) }`, never under what its words need). The card's box takes THIS height (charts.css). */
export function flowTimeFit(w: number, f: number, keys: readonly string[] = MEAL_LINES, bandEm = 0, room = 0, cap = 0, ticks = 0): number {
  const { min, preferred } = flowTimeHeight(w, f, keys, bandEm), bands = bandEm * f;
  let h = preferred;
  if (cap > 0) h = Math.min(h, Math.max(min, cap + bands, ticks > 1 ? tickRoom(w, f, keys, bandEm, ticks) : 0));
  if (room >= min) h = Math.min(h, room);
  return h;
}
export interface Geo {
  w: number; h: number; f: number; half: number; meal: boolean;
  /** the screen's look: no key and no y numbers (ends.ts) */
  clean: boolean; keysL: KeyInfo[]; oneRow: boolean; rowH: number; keyH: number; L: number; R: number; T: number; B: number; ix: number; iy: number; FB: [number, number]; PB: [number, number];
}
/** The geometry for a chart w × h px in type f px (see flow-time.js flowGeo). `col`: the width of the readings' column at the right (the screen's look), none on paper. */
export function flowGeo(ser: FlowSeries, clock: 'meal' | 'days', keys: readonly string[], rxN: number, w: number, h: number, f: number, col = 0): Geo {
  const meal = clock !== 'days', keysL = legendOf(keys, f), ax = ser.ax;
  const oneRow = keysL[0]!.w + keysL[1]!.w + 2 * f <= w, rowH = 1.5 * f, legH = (oneRow ? 1 : 2) * rowH;
  const tw = (sc: Scale) => Math.max(...sc.ticks.map((v) => cw(v.toFixed(decOf(sc)), f)));
  const half = cw(`+${ax.end}`, f) / 2 + 6, clean = col > 0, L = Math.ceil((clean ? 6 : tw(ser.pScale) + 14) + rxGap(rxN, f));
  const R = Math.floor(w - Math.max(clean ? col + 8 : tw(ser.fScale) + 14, half + (meal ? 3 : 4) * f * 0.78 + 10)), keyH = clean ? 0 : legH;
  const T = keyH + 1.9 * f, B = h - 1.7 * f - bandRoom(rxN, f), ph = Math.max(2 * f, B - T), ix = Math.max(4, f * 0.42) + 5, iy = 0.55 * f;
  return { w, h, f, half, meal, clean, keysL, oneRow, rowH, keyH, L, R, T, B, ix, iy, FB: [T, T + ph - iy], PB: [T, T + ph - iy] };
}
export const xAt = (G: Geo, ax: Axis, m: number) => G.L + G.ix + ((G.R - G.L - 2 * G.ix) * (m - ax.from)) / (ax.end - ax.from);
export const showsOf = (sc: Scale, Y: (v: number) => number, f: number) => {
  const gap = Math.abs(Y(sc.ticks[0]!) - Y(sc.ticks.at(-1)!)) / Math.max(1, sc.ticks.length - 1);
  return (j: number) => gap >= 1.3 * f || j === sc.ticks.length - 1 || (j === 0 && gap * (sc.ticks.length - 1) >= 1.3 * f);
};
function numberBoxes(G: Geo, sc: Scale, Y: (v: number) => number, side: 0 | 1, rxN: number): Box[] {
  const show = showsOf(sc, Y, G.f), x = side ? G.R + 6 : G.L - 6 - rxGap(rxN, G.f);
  return sc.ticks.flatMap((v, j) => { if (!show(j)) return []; const t = cw(v.toFixed(decOf(sc)), G.f), y = Y(v); return [[side ? x : x - t, side ? x + t : x, y - 0.45 * G.f, y + 0.55 * G.f] as Box]; });
}
/** [slot, scale name, key, colour, name, unit, decimals] per line: the lower line is 'pv' on the left axis, the upper 'flow' on the right. */
export type LineRow = readonly [slot: 'pv' | 'flow', scale: 'pScale' | 'fScale', key: string, colour: string, name: string, unit: string, decimals: number];
export const linesOf = (keys: readonly string[], stented = false): LineRow[] => keys.map((key, j) => {
  const [, unit, d, c] = LINE[key]!, name = lineName(key, stented);
  return j ? (['flow', 'fScale', key, c, name, unit, d] as const) : (['pv', 'pScale', key, c, name, unit, d] as const);
});

export interface StartPlan {
  ls: { k: 'pv' | 'flow'; key: string; unit: string; d: number; Y: (v: number) => number }[]; own: [number, number, number][];
  circles: [number, number, number][]; right: Box[];
  /** the gridlines' rows on paper (a value is kept off them), none on screen */
  grid: number[];
  starts: { x: number; y: number; box: Box; txt: string; r: number }[];
  left: Box[]; rects: Box[];
}
/**
 * Everything the first values and head labels keep clear of, and where the first values stand. It reads the whole lines, never the head's minute, so it is worked out
 * once per chart and size, not each frame of the heads' glide: worked out each frame it was 2 to 24 ms of the tween phase (iPhone ?perf, 3 Dec: a 27 ms tween on a slide change, chart:flowtime).
 */
export function startPlan(G: Geo, ser: FlowSeries, LINES: readonly LineRow[], rxN: number, paper = false): StartPlan {
  const geo = Object.values(G).filter((v) => typeof v === 'number' || typeof v === 'boolean').join(',');
  const key = `${paper ? 'paper|' : ''}${rxN}|${LINES.map((l) => l.join(',')).join(';')}|${geo}|${G.FB.join()}|${G.PB.join()}`;
  let per = plans.get(ser);
  if (!per) plans.set(ser, per = new Map());
  let p = per.get(key);
  if (!p) { p = startPlanNow(G, ser, LINES, rxN, paper); if (per.size > 8) per.clear(); per.set(key, p); }
  return p;
}
const plans = new WeakMap<FlowSeries, Map<string, StartPlan>>();
function startPlanNow(G: Geo, ser: FlowSeries, LINES: readonly LineRow[], rxN: number, paper: boolean): StartPlan {
  const f = G.f, ax = ser.ax, rs = Math.max(3, f * 0.3) + 2, rd = Math.max(4, f * 0.42) + 2;
  const ls = LINES.map(([k, s, key, , , unit, d]) => ({ k, key, unit, d, Y: yOf(k === 'flow' ? G.FB : G.PB, ser[s]) }));
  const left = G.clean ? [] : numberBoxes(G, ser.pScale, ls[0]!.Y, 0, rxN), right = G.clean ? [] : numberBoxes(G, ser.fScale, ls[1]!.Y, 1, rxN);
  const x0 = xAt(G, ax, ax.from), x1 = xAt(G, ax, ax.end), xm = xAt(G, ax, 0), rects: Box[] = [...left, ...right], soft: Box[] = [];
  const lines = ls.map((l) => ser.min.map((m, j) => [xAt(G, ax, m), l.Y(ser[l.k][j]!)] as [number, number]));
  if (G.meal) {
    const fw = cw('Fasting', f, true), mw = cw('Meal', f, true), ty = G.T - 0.6 * f;
    rects.push([(x0 + xm) / 2 - fw / 2, (x0 + xm) / 2 + fw / 2, ty - 0.78 * f, ty + 0.25 * f], [xm + 6, xm + 6 + mw, ty - 0.78 * f, ty + 0.25 * f]);
    soft.push([xm - 1, xm + 1, G.T - 1.5 * f, G.B]);
  }
  // (on paper a value keeps off the gridlines: a word on one reads struck through, Same pressure different kidney 6; the halo only breaks the line round it)
  const grid = paper ? ser.pScale.ticks.map((v) => ls[0]!.Y(v)) : [];
  for (const gy of grid) soft.push([x0, x1, gy - 0.5, gy + 0.5]);
  const own = ls.map((l) => [x0, l.Y(ser[l.k][0]!), rs] as [number, number, number]), circles = [...own, ...ls.map((l) => [x1, l.Y(ser[l.k].at(-1)!), rd] as [number, number, number])];
  // (on screen a first value is its bare number, a fifth larger, kept inside the plot)
  const txt = ls.map((l) => lineValue(l.key, ser[l.k][0]!, l.d, G.clean ? '' : l.unit, paper).trim()), sf = G.clean ? 1.2 * f : f;
  const ask: PlaceArgs = { f: sf, area: [3, G.clean ? G.R : G.w - 3, G.keyH + 0.1 * f + 3, G.B - 1], texts: txt, own, circles, lines, rects, soft, width: (t) => cw(t, sf, true) };
  const at = (G.clean ? besideStarts(ask) : null) ?? placeStarts(ask);
  return { ls, own, circles, right, left, rects, grid, starts: at.map((a, i) => ({ x: a.x, y: a.y, box: a.box, txt: txt[i]!, r: rs })) };
}
/** Whether a line's value goes left of its head: when drawn right of it, it would run off the chart or onto a number in the right margin. */
export function headLeft(hx: number, hy: number, tw: number, f: number, w: number, boxes: readonly Box[] = []): boolean {
  const x0 = hx + 0.6 * f, x1 = x0 + tw, y1 = hy - 0.7 * f + 0.25 * f, y0 = y1 - 1.1 * f;
  if (x1 > w) return true;
  for (const q of boxes) if (x0 < q[1] && q[0] < x1 && y0 < q[3] && q[2] < y1) return true;
  return false;
}
/** The clock's tick marks: every 10 min on the meal clock, else a nice step that leaves room for the numbers. */
export function clockTicks(G: Geo, ax: Axis): number[] {
  const step = G.meal ? 10 : niceStep(ax.end / Math.max(2, Math.min(4, Math.floor((G.R - G.L) / (4 * G.f)))));
  const out: number[] = [];
  for (let m = ax.from; m <= ax.end + 1e-9; m += step) out.push(m);
  // The clock always names where it ends ("14 days later" must be on the axis, not just +10): the end joins the ticks, and a tick it would crowd gives way.
  if (!G.meal && out.at(-1)! < ax.end - 1e-9) {
    const room = (a: number, b: number) => xAt(G, ax, b) - xAt(G, ax, a) >= (cw(`+${a}`, G.f) + cw(`+${b}`, G.f)) / 2 + 0.8 * G.f;
    if (out.length > 1 && !room(out.at(-1)!, ax.end)) out.pop();
    out.push(ax.end);
  }
  return out;
}
/** Whether a polyline (x, y pairs) passes through a box [x0, x1, y0, y1] grown by `pad`. */
export function pathHitsBox(pts: readonly number[], q: readonly number[], pad = 0): boolean {
  const x0 = q[0]! - pad, x1 = q[1]! + pad, y0 = q[2]! - pad, y1 = q[3]! + pad;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i]!, ay = pts[i + 1]!, bx = pts[i + 2]!, by = pts[i + 3]!;
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue;
    // (Liang-Barsky: the part of the segment inside the box, if any)
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, r] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]] as const) {
      if (p === 0) { if (r < 0) { ok = false; break; } continue; }
      const t = r / p;
      if (p < 0) { if (t > t1) { ok = false; break; } if (t > t0) t0 = t; } else { if (t < t0) { ok = false; break; } if (t < t1) t1 = t; }
    }
    if (ok && t0 <= t1) return true;
  }
  return false;
}
/** The screen's first values where the eye looks for them: just above each line's start, else just under it (the lower of two close starts goes under first). Null where either has no clear place:
 *  the wider search (plot/labels.ts) then places both, and a leader says whose is whose. */
export function besideStarts({ f, area, texts, own, lines, rects = [], width }: PlaceArgs): Placed[] | null {
  const out: Placed[] = [], close = Math.abs(own[0]![1] - own[1]![1]) < 2.2 * f, paths = lines.map((l) => l.flat());
  for (const [i, t] of texts.entries()) {
    const [cx, cy, r] = own[i]!, w = width(t), lower = cy > own[1 - i]![1];
    const above = [0, 1, 2].map((k) => cy - r - 0.1 * f - k * 0.35 * f), below = [0, 1, 2].map((k) => cy + r + 0.78 * f + k * 0.35 * f);
    const ys = close && lower ? [...below, ...above] : [...above, ...below];
    let spot: Placed | null = null;
    for (const y of ys) {
      for (const x of [Math.max(area[0], cx - 3), Math.max(area[0], cx - 0.6 * f)]) {
        const box = [x, x + w, y - 0.78 * f, y + 0.1 * f] as const;
        const inside = box[1] <= area[1] && box[2] >= area[2] && box[3] <= area[3];
        const meets = (q: readonly number[]) => box[0] < q[1]! && q[0]! < box[1] && box[2] < q[3]! && q[2]! < box[3];
        if (inside && !rects.some(meets) && !out.some((o) => meets(o.box)) && !paths.some((p) => pathHitsBox(p, box, 2))) { spot = { x, y, box }; break; }
      }
      if (spot) break;
    }
    if (!spot) return null;
    out.push(spot);
  }
  return out;
}
export { yOf, decOf };
