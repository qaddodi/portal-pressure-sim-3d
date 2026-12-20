// The Gut to Heart chart as the Tests > Pressure pane draws it (docs/approved/tests-pressure-chart.md): the slide card's chart, no red block, in one panel. Since 4 Dec 2026 (his "1" on
// "strip under the names") the order down the panel is: the zone names, the plot, the HVPG / EUS-PPG / PPG brackets in a strip between the plot's foot and the x axis, the x axis, the
// station names, the "sinusoidal" bracket, and the circuit strip (the subway line) last. The zone tints run unbroken from the panel's top to its foot.
// Without room for the strip (a box too short for it) the brackets stand inside the plot at its foot, placed by the original layout's own placeBrackets.
import type { ChartCtx } from '../Chart.tsx';
import type { Frame, Shape } from '../scene.ts';
import { placeBrackets, BR_PAD, BR_GAP } from './layout.generated.js';
import { heightFor, profileGeo, numberSides, placePills, placeLineNames, clearOfReadings, twAt, fitType, type Goal, type Prof, type ProfilePlan, type Span } from './model.ts';
import { profileFrame } from './frame.ts';
import type { View } from './glide.ts';
import { vesselShapes, vesselScale, NAME_ROOM } from './vessel.ts';

/** The chart with its brackets inside the plot, for a box w x h (type f), or null where the box is too short for it. The brackets stand as low as they can, clear of every line, number and
 *  name: on the plot's floor unless the line comes down to it (Mohammad's iPhone, 3 Dec: rows kept from an earlier state left them floating over the healthy line, the PPG on a gridline). */
export function planInside(w: number, h: number, f: number, goal: Goal, hl: Prof | null, bf: Prof | null, spans: Span[], bfName: string): ProfilePlan | null {
  const tw = twAt(f), G0 = profileGeo(w, h, f, tw, true, spans);
  if (h < G0.need) return null;
  const sides = numberSides(G0, tw, goal), pills = placePills(G0, tw, goal, hl, bf, sides) || [];
  const rows = spans.length ? placeRows(G0, tw, goal, hl, bf, sides, null, pills) : null;
  // (no clear place for a pair: they stand on the plot's floor, the PPG lowest, each a row above the next)
  const half = G0.brMode.map((m: string) => (m === 'stack' ? 0.91 : 0.36) * f + 1);
  const floor: number[] = [];
  for (let r = spans.length - 1, y = G0.Z - BR_PAD; r >= 0; r--) { y -= half[r] ?? half[0] ?? 0; floor[r] = y; y -= (half[r] ?? 0) + BR_GAP; }
  const at = rows ?? floor;
  const G = { ...G0, brY: (k: number) => at[k] ?? G0.brY(k) };
  const names = clearOfReadings(placeLineNames(G, tw, goal, hl, bf, sides, null, bfName, pills), G, goal, hl, bf, sides);
  const size = `${Math.round(w)}x${Math.round(h)}|${f.toFixed(3)}|${spans.map(([k]) => k).join()}|inside`;
  return { size, w, h, f, tw, G, goal, hl, bf, spans, sides, pills: null, names, bfName, rows: at, placed: rows != null } as ProfilePlan & { rows: number[]; placed: boolean };
}

// (the original layout's placer, its `prev` typed as the rows it takes)
const placeRows = placeBrackets as (G: unknown, tw: unknown, goal: Goal, hl: Prof | null, bf: Prof | null, sides: unknown, prev: number[] | null, pills: unknown) => number[] | null;

/** Air between the "sinusoidal" bracket and the circuit strip, px. */
export const GAP_BELOW = 6;
/** The circuit strip's height for a box this wide: the line's outer tracks and a little air each side. */
export const stripHeight = (w: number): number => { const k = vesselScale(w); return Math.round(2 * (12 * k + 0.36 * 7 * k + 4)); };
/** The brackets' strip between the plot's foot and the x axis: one row each, plus air over the first row and under the last. */
export const bracketStrip = (f: number, n: number): number => (n ? Math.round(10 + 2 * BR_PAD + (n - 1) * BR_GAP + 2 * n * (0.36 * f + 1) - 4) : 0);
/** What the box gives up under the plot for the brackets' strip and the circuit strip, px. */
export const belowRoom = (w: number, f: number, n: number): number => bracketStrip(f, n) + GAP_BELOW + stripHeight(w);

/** The type and the chart's height for a box h tall, once the room under the plot is taken: the type is fitted to the box that is left. */
export function belowFit(w: number, h: number, f0: number, n: number): { f: number; room: number } {
  let f = fitType(w, h - belowRoom(w, f0, n), f0);
  f = fitType(w, h - belowRoom(w, f, n), f0);
  return { f, room: belowRoom(w, f, n) };
}

/** The chart for a box w x h with its brackets' strip and the circuit strip under the plot, or null where the box is too short for it. */
export function planBelow(w: number, h: number, f0: number, goal: Goal, hl: Prof | null, bf: Prof | null, spans: Span[], bfName: string): ProfilePlan | null {
  const { f, room } = belowFit(w, h, f0, spans.length);
  const p = planInside(w, h - room, f, goal, hl, bf, spans, bfName);
  return p ? ({ ...p, below: { room, strip: bracketStrip(f, spans.length), h } } as ProfilePlan) : null;
}
const belowOf = (p: ProfilePlan) => (p as ProfilePlan & { below: { room: number; strip: number; h: number } }).below;

const down = (s: Shape, dy: number): Shape => {
  switch (s.k) {
    case 'rect': case 'clip': return { ...s, y: s.y + dy };
    case 'line': return { ...s, y1: s.y1 + dy, y2: s.y2 + dy };
    case 'path': return { ...s, pts: s.pts.map((v, i) => (i % 2 ? v + dy : v)) };
    case 'band': return { ...s, top: s.top.map((v, i) => (i % 2 ? v + dy : v)), bottom: s.bottom.map((v, i) => (i % 2 ? v + dy : v)) };
    case 'circle': case 'radial': return { ...s, cy: s.cy + dy };
    case 'grid': return { ...s, ys: s.ys.map((v) => v + dy) };
    case 'text': return { ...s, y: s.y + dy };
    case 'unclip': return s;
  }
};

/** One moment of the pane's chart on a `planBelow` plan: no red block, no pills; the brackets in their strip under the plot, the x axis, the names, and the circuit strip last, one panel. */
export function belowFrame(plan: ProfilePlan, view: View, c: ChartCtx): Frame {
  const { G } = plan, { strip, h } = belowOf(plan), axisY = G.B;
  const base = { ...view, blk: view.blk.map(() => 0), pills: null, pillA: 0 };
  // (the chart without its brackets, then the brackets alone at their strip's rows: they are the last shapes the frame draws)
  const bare = profileFrame(plan, { ...base, brk: 0 }, c);
  const half = 0.36 * plan.f + 1, rowY = (r: number) => axisY + 5 + half + r * (2 * half + BR_GAP);
  const brk = profileFrame({ ...plan, G: { ...G, brY: rowY } }, base, c).shapes.slice(bare.shapes.length);
  // (the x axis and everything under it, the names and the sinusoidal bracket, move down by the strip)
  const isAxis = (s: Shape) => s.k === 'line' && Math.abs(s.y1 - axisY) < 0.5 && Math.abs(s.y2 - axisY) < 0.5;
  const isLow = (s: Shape) => (s.k === 'text' ? s.y > axisY + 1 : s.k === 'path' ? Math.min(...s.pts.filter((_, i) => i % 2)) > axisY + 1 : false);
  const shapes: Shape[] = bare.shapes.map((s) => (isAxis(s) || isLow(s) ? down(s, strip) : s));
  shapes.push(...brk);
  // (one panel: the tints and their clip reach from the panel's top to its foot)
  const clipAt = shapes.findIndex((s) => s.k === 'clip'), unclipAt = shapes.findIndex((s) => s.k === 'unclip');
  if (clipAt >= 0 && unclipAt > clipAt) {
    const clip = shapes[clipAt] as Extract<Shape, { k: 'clip' }>;
    shapes[clipAt] = { ...clip, y: 0, h };
    for (let i = clipAt + 1; i < unclipAt; i++) { const s = shapes[i]!; if (s.k === 'rect') shapes[i] = { ...s, y: 0, h }; }
  }
  const th = stripHeight(plan.w), top = bare.h + strip + GAP_BELOW, xs = Array.from({ length: 8 }, (_, i) => G.x(i));
  const line = vesselShapes(view.shown.v, { xs, slot: G.slot, y0: top - NAME_ROOM, h: NAME_ROOM + th, k: vesselScale(plan.w) }, c.look, c.pal.tok('text'), c.pal.tok('surface'));
  shapes.splice(unclipAt >= 0 ? unclipAt : shapes.length, 0, ...line);
  return { ...bare, h, shapes };
}

/** The type of the ladder on paper, px at its 420 px layout: the card's own floor. A column's width then prints it larger than the same picture set narrower (a chart that stands at 77% of its column
 *  prints its 13.6 px words at 6.6 pt; at the whole column 12 px prints 7.5 pt), and the shorter picture it makes fits the room beside a figure at the column's whole width. */
export const PAPER_TYPE = 12;
/** The chart as the page prints it: the brackets stand inside the plot at its foot, not in a band under it, and the type is the card's floor, so the
 *  picture is as short as it can be with every bracket
 *  clear. A printed ladder stands beside a figure, in the room the figure's height leaves, and the band under its plot kept it from the column's
 *  width, indented from the words above it (Sites 1, 16 Dec,
 *  "empty space", five times). The shortest box in which every bracket finds a clear place: not on the line, a number or a name. Null where none does (the card's own plan then stands). */
export function planOnPaper(w: number, h: number, _f: number, goal: Goal, hl: Prof | null, bf: Prof | null, spans: Span[], bfName: string, atLeast = 0): ProfilePlan | null {
  const f = PAPER_TYPE, hh = Math.max(atLeast, heightFor(w, f, spans, h > 0 ? h : undefined)), need = Math.ceil(profileGeo(w, 0, f, twAt(f), true, spans).need);
  // (`atLeast`: a page that asks the chart taller (Chart paperH) gets the plot that tall, its words kept)
  for (let y = Math.max(need, Math.round(atLeast)); y <= hh; y += 2) {
    const p = planInside(w, y, f, goal, hl, bf, spans, bfName) as (ProfilePlan & { placed: boolean }) | null;
    if (p?.placed) return p;
  }
  return null;
}
