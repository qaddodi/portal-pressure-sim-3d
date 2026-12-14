// One velocity axis for every printed Doppler strip of one kind of vessel in a talk (owner, 14 Dec 2026, his tap "Fix all three" on the Doppler card: "the strips share one velocity axis").
// On screen a Doppler fits its scale to its own signal, as a scanner does, and that is right for one live monitor. On paper the strips stand side by side, and a strip that fits itself
// draws a slow portal vein (14 cm/s) as tall as a normal one (27 cm/s): the slow flow the figure is there to show is hidden (review lane-5-25: Doppler Figs 8, 10 and 18 on 0-15, 0-40
// and 0-15; outflow Figs 7, 9 and 13 on three scales). So the notes give every strip that samples the same kind of vessel (portal, hepatic vein, cava, artery, stent, collateral) the one
// axis that holds the fastest of them: the same cm/s at the top and the bottom and the same baseline. A paired trace (the portal vein under a hepatic vein, or the reverse) reads on its own
// vessel's axis, the same one its vessel has in the talk's own strips. Like with like only: a stent jet at 190 cm/s would flatten a portal vein to a line.
// A slide that sets its own scale (a Nyquist limit, `tool.scale`: the aliasing slides) keeps it; its scale is the teaching point.
import { PROBES } from './copied/doppler-tables.copied.js';
import { VEL_STEPS } from '../copied/dopplerWindow.copied.js';
import { pairOf } from '../copied/doppler-marks.copied.js';
import { tickStep } from './model.ts';

export interface Axis { scale: number; base: number }
/** What one strip asks of an axis: the extremes it draws above (pos) and below (neg) the baseline, cm/s as drawn, for its own trace and its paired one, and its trace's height h (px). */
export interface Want { pos: number; neg: number; pairPos: number; pairNeg: number; h: number }
export interface Strip { key: string; probe: string; pair: boolean; fixed: boolean; want: Want }
/** `tick`: the scale's labelled step, one for every strip on the axis (a figure with a paired trace draws the same axis over a shorter trace, which would otherwise label fewer steps). */
export interface StripAxis { scale: number; base: number; tick: number; pair: Axis | null }

/** The kind of vessel a probe samples ('portal', 'hepatic', 'ivc', 'artery', 'tips', 'collateral'). */
export const kindOf = (probe: string): string => String((PROBES as { id: string; kind: string }[]).find((p) => p.id === probe)?.kind ?? probe);
/** The kind of vessel a strip's paired trace samples. */
export const pairKindOf = (probe: string): string => kindOf(pairOf(kindOf(probe)) as string);

/** How much of its side a trace fills at most (the scanner's 85%: dopplerWindow.copied.js scaleFor). */
const FILL = 0.85;
/** The baseline for extremes pos above and neg below it: the monitor's own rule (model.ts frameFor, doppler-marks.copied.js pairScale), to a tenth. */
export function baseFor(pos: number, neg: number): number {
  const b = pos + neg < 1 ? 0.5 : neg < pos * 0.08 ? 0.88 : pos < neg * 0.08 ? 0.12 : Math.min(0.88, Math.max(0.12, 0.1 + 0.8 * (pos / (pos + neg))));
  return Math.round(b * 10) / 10;
}
/** The cm/s an axis holds above and below its baseline: `scale` is its larger side (model.ts frameFor: pxPerV from the larger side), the other is in proportion to its share of the strip. */
export function sidesOf(a: Axis): { up: number; down: number } {
  const big = Math.max(a.base, 1 - a.base);
  return { up: (a.scale * a.base) / big, down: (a.scale * (1 - a.base)) / big };
}
/** The axis that holds both extremes with the trace filling at most 85% of either side: the baseline by the monitor's own rule, the scale the smallest of the scanner's own steps that holds them. */
export function axisHolding(pos: number, neg: number): Axis {
  const base = baseFor(pos, neg);
  for (const scale of VEL_STEPS as number[]) {
    const s = sidesOf({ scale, base });
    if (pos <= FILL * s.up + 1e-9 && neg <= FILL * s.down + 1e-9 && Math.max(pos, neg, 8) / FILL <= scale) return { scale, base };
  }
  return { scale: (VEL_STEPS as number[])[(VEL_STEPS as number[]).length - 1]!, base };
}

/** Every strip's axis: one for each kind of vessel, holding every strip of that kind in the talk and every paired trace of that kind. A strip with its own fixed scale gets none (null). */
export function sharedAxes(strips: readonly Strip[]): Map<string, StripAxis | null> {
  const ext = new Map<string, { pos: number; neg: number }>();
  const add = (kind: string, pos: number, neg: number) => { const e = ext.get(kind) ?? { pos: 0, neg: 0 }; e.pos = Math.max(e.pos, pos); e.neg = Math.max(e.neg, neg); ext.set(kind, e); };
  for (const s of strips) {
    if (s.fixed) continue;
    add(kindOf(s.probe), s.want.pos, s.want.neg);
    if (s.pair) add(pairKindOf(s.probe), s.want.pairPos, s.want.pairNeg);
  }
  const axes = new Map<string, Axis>();
  for (const [kind, e] of ext) axes.set(kind, axisHolding(e.pos, e.neg));
  // (the labelled step that every strip on an axis can carry: the widest its shortest trace needs)
  const ticks = new Map<string, number>();
  for (const s of strips) {
    if (s.fixed) continue;
    const kind = kindOf(s.probe), a = axes.get(kind)!, t = tickStep(a.scale, (Math.max(a.base, 1 - a.base) * (s.want.h || 1)) / a.scale);
    ticks.set(kind, Math.max(ticks.get(kind) ?? 0, t));
  }
  const out = new Map<string, StripAxis | null>();
  for (const s of strips) {
    if (s.fixed) { out.set(s.key, null); continue; }
    const a = axes.get(kindOf(s.probe))!;
    out.set(s.key, { ...a, tick: ticks.get(kindOf(s.probe))!, pair: s.pair ? axes.get(pairKindOf(s.probe)) ?? null : null });
  }
  return out;
}
