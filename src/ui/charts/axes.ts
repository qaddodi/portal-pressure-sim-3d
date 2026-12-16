// Scales and tick marks, the numbers every plot shares. Pure.
import { fmt } from './fmt.ts';

/** A linear map from a domain to a range (a range may run backwards: a y axis). */
export function linear(d0: number, d1: number, r0: number, r1: number) {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  const f = (v: number) => r0 + (v - d0) * k;
  f.inv = (p: number) => (k === 0 ? d0 : d0 + (p - r0) / k);
  f.d = [d0, d1] as const; f.r = [r0, r1] as const;
  return f;
}
export type Scale = ReturnType<typeof linear>;

/** The smallest gap between two tick labels of an axis, px, on every chart: closer than this a label touches the curve or the label beside it
 *  (capture 94f3447 S5, Albumin 4 on the iPhone: five ticks 18 px apart, "0.3 L" on the line; one rule for every chart since the root-cause audit, 5 Dec 2026). */
export const TICK_PITCH_MIN = 22;

/** The finest of `steps` (in the axis's units, finest first) whose ticks stand at least `min` px apart at `pxPerUnit` px a unit; the coarsest when none does. */
export function tickStep(pxPerUnit: number, steps: readonly number[], min: number = TICK_PITCH_MIN): number {
  const px = Math.abs(pxPerUnit);
  return steps.find((s) => s * px >= min) ?? steps[steps.length - 1]!;
}

/** Of ticks `pitch` px apart, every how many to label so the labels stand at least `min` px apart (1: every tick). */
export const tickStride = (pitch: number, min: number = TICK_PITCH_MIN): number => Math.max(1, Math.ceil((min - 0.01) / Math.max(1e-6, Math.abs(pitch))));

/** The decimals ONE linear axis prints all its numbers to, so each tick is exact and the axis reads as one scale:
 *  0 when every tick is whole (0, 5, 10, never 0.0, 5.0, 10.0), else the most any tick needs (1, then 2 or 3).
 *  A whole number among fractions is not left bare: "11.5, 11, 10.5" and "0.5, 1, 1.5, 2" read as two scales,
 *  and 3.75 rounded to one decimal printed "3.8" (15 Dec 2026, every chart's axis).
 *  A ratio axis on a log scale (a forest plot's 0.1, 0.25, 0.5, 1, 2) keeps its customary bare ratios and does not use this. */
export function tickDecimals(ticks: readonly number[]): number {
  for (let d = 0; d < 3; d++) if (ticks.every((v) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-6)) return d;
  return 3;
}
/** An axis number at the axis's decimals (tickDecimals of its ticks), with a true minus. */
export const axisNumber = (v: number, d: number): string => fmt(v, d);
