// The vitals monitor as a frame (2D vitals-monitor.js, vitals-gl.js): a black bedside monitor with the schematic EKG strip across the top and up to three vital signs under it as large
// numbers (hr, map, co, hb). The numbers are the model's own mean over a breath (or a slide's settled ones); a reading past its cut-off takes the monitor's alarm colour. The pressure is
// written as at the bedside, 120/80 (93). hold: true adds a rail under the numbers with both carvedilol hold lines of Baveno VIII 4.6 (MAP 65, systolic 90); rail: 'hb' puts
// a plot of the hemoglobin over the next 48 hours where the EKG strip was (owner, 4 Dec 2026, his pick 1a, docs/approved/vitals-hb.md): from the reading now to where it settles, on the
// engine's own refill clock, over Baveno VIII 5.4's target 7 to 8 shaded, both ends numbered. A pure function of what it is given: the card keeps the eased numbers, the held alarm
// flags and the strip's points.
import { PAPER_FIGURE_MAX_PX } from '../paper-ink.ts';
import { MAP_BETA_CUT, SBP_BETA_CUT } from '../../../engine/hales/portal/kidney-cuts.js';
import { TRANSFUSE } from '../../../engine/hales/portal/transfusion-cuts.js';
import { hbAfter } from '../../../engine/hales/portal/hb-refill.js';
import { VITALS, vitalReading } from '../../tests/copied/vital-read.copied.js';
import type { Rgba } from '../colour.ts';
import { fmt } from '../fmt.ts';
import { meanOf } from '../mean.ts';
import { measure } from '../measure.ts';
import type { Palette } from '../palette.ts';
import type { Frame, Shape } from '../scene.ts';

export const VITALS_DEFAULT = ['hr', 'map', 'hb'];
export const BOX_BELOW = 4, RAIL_GAP = 7;
export const RAIL_LO = 40, RAIL_HI = 150, RAIL_H = 29;
/** The hemoglobin plot: hours shown, the g/dL it always spans (widened to hold a reading outside it), and its hour lines. */
export const HB_HOURS = 48, HB_LO = 6, HB_HI = 12, HB_TICKS = [24, 48];
export const SPAN_S = 6;
export const STRIP_MAX = 110;
export const PAD = 14;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Where a MAP stands on the rail, 0 to 1. */
export const railAt = (v: number) => clamp((v - RAIL_LO) / (RAIL_HI - RAIL_LO), 0, 1);

/** The vitals a slide asks for: up to three of the four the monitor knows, in the order given; the default otherwise. */
export function vitalsShown(t: { show?: unknown } | null | undefined): string[] {
  const ids = (Array.isArray(t?.show) ? (t!.show as unknown[]) : []).filter((id, i, a): id is string => typeof id === 'string' && ['hr', 'map', 'co', 'hb'].includes(id) && a.indexOf(id) === i).slice(0, 3);
  return ids.length ? ids : VITALS_DEFAULT;
}

/** A slide's fingerprint as the metrics the vitals read (VITALS[].v falls back to the flat keys). */
export const metricsOfFp = (fp: Record<string, unknown>) => ({
  map: fp.map as number, sbp: (fp.sbp as number | undefined) ?? NaN, dbp: (fp.dbp as number | undefined) ?? NaN, hr: fp.hr as number, co: fp.co as number, ra: fp.ra as number,
  blood: { hb: fp.hb as number, hbSettled: (fp.hbTo as number | undefined) ?? NaN },
});

/** One reading to print: its short name, the number as eased, the unit, the decimals and whether it is past its cut-off. s and dia: the pressure's systolic and diastolic. */
export interface Cell { id: string; k: string; title: string; u: string; d: number; v: number; s: number; dia: number; bad: boolean }
type Vital = (typeof VITALS)[number];
const defOf = (id: string): Vital => VITALS.find((v: Vital) => v.id === id)!;
/** The alarm's arrow: ▼ for a vital that alarms when it is low (its own definition's `low`), ▲ for one that alarms when it is high. Display only; the cut-offs are the definition's. */
export const alarmArrow = (id: string): '▲' | '▼' => (defOf(id).low ? '▼' : '▲');

/** The cells to print: each vital with the bottom bar's hold and hysteresis (`xs` keeps each vital's state between calls). With no metrics yet, the names alone. */
export function vitalCells(m: unknown, ids: readonly string[], xs: Map<string, { v: Vital; cell?: Cell }>, running: boolean, now: number): Cell[] {
  return ids.map((id) => {
    const def = defOf(id);
    if (!m) return { id, k: def.k, title: def.title, u: def.u, d: def.d, v: NaN, s: NaN, dia: NaN, bad: false };
    let x = xs.get(id);
    if (!x) xs.set(id, (x = { v: def }));
    const r = vitalReading(x, m, running, now) as { v: number; bad: boolean; s: number; d: number };
    return { id, k: def.k, title: def.title, u: def.u, d: def.d, v: r.v, s: r.s, dia: r.d, bad: r.bad };
  });
}

export interface Strip { x: readonly number[]; v: readonly number[]; x1: number }
export interface VitalsSpec {
  ids: readonly string[];
  cells: readonly Cell[];
  hold?: boolean;
  rail?: 'hb' | null;
  /** where the hemoglobin settles once the plasma has refilled (the plot's far end) */
  toHb?: number;
  strip?: Strip | null;
  /** on paper (the notes): the numerals are capped at a figure's type, never larger than the page's headings (`PAPER_BIG`) */
  paper?: boolean;
}

export interface Layout { w: number; h: number; pad: number; ew: number; eh: number; top: number; bot: number; y0: number; big: number; cols: number[]; rail: number }
/** The largest a reading's numerals are drawn on paper (the figure's largest word, paper-ink.ts): the screen's 46 px printed at 30 pt,
 *  larger than the heading over it (design lead, 14 Dec 2026, C2). */
export const PAPER_BIG = PAPER_FIGURE_MAX_PX;
/** The widest mean a pressure's slot is sized for: two digits on the screen (its card's height and numerals are pinned to it: tests/charts-vitals.test.ts), three on paper, "(104)" (a mean past 99 ran
 *  into the unit, C5). */
const meanSlot = (paper: boolean): string => (paper ? '(888)' : '(88)');
const small = (b: number) => Math.max(12, Math.round(b * 0.55));
const widthOf = (s: string, size: number, wt: number) => measure(s, size, wt);

/** The size and place of everything, from the box's width and the cells' words. The numbers are sized from the width first and the strip takes what the card's height allows (up to 110 px). */
export function vitalsLayout(w: number, cells: readonly Pick<Cell, 'id' | 'u' | 'd'>[], rail: boolean, paper = false): Layout {
  const pad = PAD, ew = w - 2 * pad, n = Math.max(1, cells.length);
  const need = (c: Pick<Cell, 'id' | 'u' | 'd'>, b: number) => (c.id === 'map'
    ? widthOf('888/88', b, 700) + widthOf(meanSlot(paper), small(b), 700) + 4
    : widthOf(c.d ? '88.8' : '888', b, 700)) + widthOf(c.u, 12, 500) + 16;
  const needAll = (b: number) => cells.reduce((a, c) => a + need(c, b), 0);
  const cap = paper ? PAPER_BIG : 46;
  let big = Math.round(clamp(Math.min((ew / n) * 0.42, cap), Math.min(22, cap), cap));
  while (!(needAll(big) <= ew || big <= 14)) big -= 2;
  const spare = Math.max(0, ew - needAll(big)) / n;
  const cols: number[] = [];
  for (let i = 0, x = pad; i < cells.length; i++) { cols.push(x); x += need(cells[i]!, big) + spare; }
  const rl = rail ? RAIL_H : 0, eh = w < 340 ? 84 : STRIP_MAX;
  const bot = pad + eh, y0 = bot + 12, h = pad + eh + 12 + 18 + big + pad + rl;
  return { w, h, pad, ew, eh, top: pad, bot, y0, big, cols, rail: rail ? y0 + 12 + 6 + big + BOX_BELOW + RAIL_GAP : 0 };
}

/** The words of the pressure: systolic/diastolic with the mean beside, or the number alone. */
export const printed = (c: Cell): { main: string; mean: string } => {
  if (!Number.isFinite(c.v)) return { main: '—', mean: '' };
  if (c.id === 'map' && Number.isFinite(c.s) && Number.isFinite(c.dia)) return { main: `${fmt(c.s, 0)}/${fmt(c.dia, 0)}`, mean: `(${meanOf(c.s, c.dia, c.v)})` };
  return { main: fmt(c.v, c.d), mean: '' };
};

/** The reading's words for a screen reader. */
export function vitalsLabel(cells: readonly Cell[]): string {
  return `Vital signs: ${cells.map((c) => { const p = printed(c); return `${c.title} ${Number.isFinite(c.v) ? (c.id === 'map' ? `${p.main} (${p.mean.slice(1, -1)})` : p.main) : 'not available'} ${c.u}${c.bad ? ', past its limit' : ''}`; }).join('; ')}.`;
}

const tint = (c: Rgba, k: number): Rgba => [c[0], c[1], c[2], c[3] * k];

export function vitalsFrame(spec: VitalsSpec, w: number, pal: Palette): Frame {
  const cells = spec.cells, hold = spec.hold === true, hbRail = spec.rail === 'hb' && !hold;
  const hbCell = hbRail ? cells.find((c) => c.id === 'hb') : undefined;
  const railOn = (hold && cells.some((c) => c.id === 'map')) || !!hbCell;
  const L = vitalsLayout(Math.max(120, Math.round(w)), cells, railOn, spec.paper === true);
  // (the hemoglobin plot takes the strip's place and the rail's room above the numbers: the card is as tall as it was with the rail, 4 Dec)
  const lift = hbCell ? RAIL_H : 0;
  const { pad, ew, eh, top, bot, big } = L, y0 = L.y0 + lift;
  const bg = pal.tok('mon-bg'), text = pal.tok('mon-text'), bright = pal.tok('mon-bright'), alarm = pal.tok('mon-alarm'), grid = pal.tok('mon-grid'), ecg = pal.tok('mon-ecg'), art = pal.tok('mon-ok');   // (the pressure's ink: the clinical arterial-line red said "worse" beside a healthy MAP of 90, and the sentence's green (albumin 10, 23 Nov review); red here is the alarm alone)
  const shapes: Shape[] = [];
  shapes.push({ k: 'rect', x: 0, y: 0, w: L.w, h: L.h, r: 12, fill: bg, key: 'monitor' });
  if (hbCell) shapes.push(...hbPlot(hbCell.v, spec.toHb ?? NaN, pad, top, pad + ew, bot + lift - 2, pal));
  else {
    shapes.push({ k: 'rect', x: pad, y: Math.round(bot - 6), w: ew, h: 1, fill: grid, key: 'baseline' });
    shapes.push({ k: 'text', x: pad, y: top + 11, s: 'EKG', size: 12, weight: 600, color: text, key: 'ekg-name' });
  }
  const st = hbCell ? null : spec.strip;
  if (st && st.x.length > 1) {
    const p: number[] = [];
    for (let i = 0; i < st.x.length; i++) p.push(pad + ((st.x[i]! - (st.x1 - SPAN_S)) / SPAN_S) * ew, bot - 6 - ((st.v[i]! + 0.3) / 1.3) * (eh - 22));
    shapes.push({ k: 'clip', x: pad, y: top, w: ew, h: eh });
    shapes.push({ k: 'path', pts: p, pen: { color: ecg, w: 1.6, join: 'round', cap: 'round' }, key: 'ekg-line' });
    shapes.push({ k: 'unclip' });
  }
  const ink = (id: string) => (id === 'hr' ? ecg : id === 'map' ? art : bright);
  cells.forEach((c, i) => {
    const x = L.cols[i]!, by = y0 + 12 + 6 + big, col = ink(c.id), p = printed(c), sm = small(big);
    const rw = widthOf(c.id === 'map' && p.mean ? '888/88' : c.d ? '88.8' : '888', big, 700), nw = widthOf(p.main, big, 700), mw = p.mean ? widthOf(meanSlot(spec.paper === true), sm, 700) + 4 : 0;
    const lbl = c.bad ? `${c.k} ${alarmArrow(c.id)}` : c.k;
    shapes.push({ k: 'text', x, y: y0 + 12, s: lbl, size: 12, weight: 600, color: c.bad ? alarm : col === bright ? text : col, key: `k-${c.id}` });
    // the number stands in the room of the widest it can be, flush to its right edge, so the unit never moves as a reading changes;
    // an alarm is red digits and a red unit on the dark screen, no filled box (owner, 27 Nov, L5)
    shapes.push({ k: 'text', x: x + rw - nw, y: by, s: p.main, size: big, weight: 600, color: c.bad ? alarm : col, key: `v-${c.id}` });
    if (p.mean) shapes.push({ k: 'text', x: x + rw + 4, y: by, s: p.mean, size: sm, weight: 600, color: c.bad ? alarm : col, key: `m-${c.id}` });
    shapes.push({ k: 'text', x: x + rw + mw + 5, y: by, s: c.u, size: 12, weight: 500, color: c.bad ? alarm : text, key: `u-${c.id}` });
  });
  const mi = hold ? cells.findIndex((c) => c.id === 'map') : -1;
  if (mi >= 0 && L.rail) {
    const c = cells[mi]!, ry = L.rail, cutX = pad + railAt(MAP_BETA_CUT) * ew, sbpX = pad + railAt(SBP_BETA_CUT) * ew;
    shapes.push({ k: 'rect', x: pad, y: ry + 4, w: ew, h: 3, r: 1.5, fill: grid, key: 'rail' });
    if (Number.isFinite(c.s) && Number.isFinite(c.dia)) {
      const a = pad + railAt(Math.round(c.dia)) * ew, b = pad + railAt(Math.round(c.s)) * ew;
      shapes.push({ k: 'rect', x: a, y: ry + 3, w: Math.max(2, b - a), h: 5, r: 2.5, fill: c.bad ? alarm : art, key: 'rail-bar' });
    }
    shapes.push({ k: 'rect', x: cutX - 1, y: ry, w: 2, h: 11, r: 1, fill: alarm, key: 'cut-map' });
    shapes.push({ k: 'rect', x: sbpX - 1, y: ry, w: 2, h: 11, r: 1, fill: alarm, key: 'cut-sbp' });
    if (Number.isFinite(c.v)) shapes.push({ k: 'rect', x: pad + railAt(Math.round(c.v)) * ew - 5, y: ry + 0.5, w: 10, h: 10, r: 5, fill: c.bad ? alarm : art, key: 'rail-dot' });
    const a = `MAP <${MAP_BETA_CUT}`, b = `Sys <${SBP_BETA_CUT}`;
    shapes.push({ k: 'text', x: cutX - widthOf(a, 12, 500) - 5, y: ry + 22, s: a, size: 12, weight: 500, color: text, key: 'cut-map-name' });
    shapes.push({ k: 'text', x: sbpX + 5, y: ry + 22, s: b, size: 12, weight: 500, color: text, key: 'cut-sbp-name' });
  }
  return { w: L.w, h: L.h, shapes, label: vitalsLabel(cells) + (hbCell ? hbPlotLabel(hbCell.v, spec.toHb ?? NaN) : ''), scrolls: true };
}

const hbWords = (v: number) => fmt(v, 1);
/** The plot's words for a screen reader. */
export function hbPlotLabel(now: number, to: number): string {
  if (!Number.isFinite(now)) return '';
  const end = Number.isFinite(to) ? to : now;
  return ` Hemoglobin over the next ${HB_HOURS} hours: ${hbWords(now)} now, ${hbWords(end)} once settled; target ${TRANSFUSE.lo} to ${TRANSFUSE.hi} g/dL.`;
}

/** The hemoglobin over the next 48 hours (owner, 4 Dec 2026, pick 1a): from the reading now (a dot, numbered) along the engine's refill curve (hb-refill.js) to where it
 *  settles (numbered at the right), over the 7 to 8 target band (Baveno VIII 5.4), with Now, 24 h and 48 h under it. Drawn in the box x0..x1, y0..y1 on the monitor's black. */
export function hbPlot(now: number, to: number, x0: number, y0: number, x1: number, y1: number, pal: Palette): Shape[] {
  const text = pal.tok('mon-text'), bright = pal.tok('mon-bright'), ecg = pal.tok('mon-ecg'), grid = pal.tok('mon-grid');
  const out: Shape[] = [];
  out.push({ k: 'text', x: x0, y: y0 + 11, s: `Hb over the next ${HB_HOURS} hours`, size: 12, weight: 600, color: text, key: 'hb-plot-name' });
  const top = y0 + 22, base = y1 - 18, has = Number.isFinite(now), end = Number.isFinite(to) ? to : now;
  const lo = Math.min(HB_LO, ...(has ? [Math.floor(Math.min(now, end))] : [])), hi = Math.max(HB_HI, ...(has ? [Math.ceil(Math.max(now, end))] : []));
  const X = (t: number) => x0 + (t / HB_HOURS) * (x1 - x0), Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
  const faint: Rgba = [grid[0], grid[1], grid[2], grid[3] * 0.7];
  out.push({ k: 'rect', x: x0, y: base, w: x1 - x0, h: 1, fill: grid, key: 'hb-axis' });
  for (const t of HB_TICKS) out.push({ k: 'rect', x: X(t) - 0.5, y: top, w: 1, h: base - top, fill: faint, key: `hb-tick-${t}` });
  const bt = Y(TRANSFUSE.hi), bb = Y(TRANSFUSE.lo);
  out.push({ k: 'rect', x: x0, y: bt, w: x1 - x0, h: bb - bt, r: Math.max(0, Math.min(5, (bb - bt) / 2)), fill: tint(ecg, 0.3), key: 'target' });
  const tw = `Target ${TRANSFUSE.lo} to ${TRANSFUSE.hi}`, twW = widthOf(tw, 12, 600), ty = bb - (bb - bt - 12) / 2 - 2;
  type Box = { x0: number; x1: number; y0: number; y1: number };
  const boxOf = (x: number, y: number, s: string): Box => ({ x0: x - 2, x1: x + widthOf(s, 12, 600) + 2, y0: y - 11, y1: y + 3 });
  const meet = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const taken: Box[] = [];
  if (has) {
    const pts: number[] = [];
    for (let t = 0; t <= HB_HOURS; t += 0.5) pts.push(X(t), Y(hbAfter(now, end, t)));
    out.push({ k: 'path', pts, pen: { color: bright, w: 2, join: 'round', cap: 'round' }, key: 'hb-curve' });
    out.push({ k: 'circle', cx: X(0), cy: Y(now), r: 4, fill: bright, key: 'hb-now' });
    // (the settled number over the curve's right end, under it where the plot's top is too near; the number now beside its dot, above or under it)
    const es = hbWords(end), ex = x1 - widthOf(es, 12, 600), ey = Y(end) - 7 - 12 < top - 4 ? Y(end) + 16 : Y(end) - 7;
    taken.push(boxOf(ex, ey, es));
    const ss = hbWords(now), sx = X(0) + 9;
    const sy = [Y(now) - 6, Y(now) + 16].find((y) => y - 12 >= y0 + 14 && y <= base - 2 && !taken.some((b) => meet(b, boxOf(sx, y, ss)))) ?? Y(now) - 6;
    taken.push(boxOf(sx, sy, ss));
    out.push({ k: 'text', x: sx, y: sy, s: ss, size: 12, weight: 600, color: bright, key: 'hb-start' });
    out.push({ k: 'text', x: ex, y: ey, s: es, size: 12, weight: 600, color: bright, key: 'hb-end' });
  }
  // (the target's words sit in its band at the right; where a number is there, at the left, then the middle, then just under the band)
  const spots: [number, number][] = [[x1 - 6 - twW, ty], [x0 + 6, ty], [(x0 + x1) / 2 - twW / 2, ty], [x1 - 6 - twW, bb + 13], [x0 + 6, bb + 13]];
  const [tx, ty2] = spots.find(([x, y]) => !taken.some((b) => meet(b, boxOf(x, y, tw)))) ?? spots[0]!;
  out.push({ k: 'text', x: tx, y: ty2, s: tw, size: 12, weight: 600, color: ecg, key: 'target-name' });
  const ax = (s: string, x: number) => out.push({ k: 'text', x, y: base + 14, s, size: 12, weight: 500, color: text, key: `hb-ax-${s}` });
  ax('Now', x0);
  for (const t of HB_TICKS) { const s = `${t} h`, sw = widthOf(s, 12, 500); ax(s, t === HB_HOURS ? x1 - sw : X(t) - sw / 2); }
  return out;
}
