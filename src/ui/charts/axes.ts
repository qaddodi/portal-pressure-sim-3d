// Scales and tick marks, the numbers every plot shares. Pure.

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
