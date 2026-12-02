// A slider's values (controls review C2, 2 Dec 2026): where a key or a step of − and + takes it, always on a step and inside the range. SliderRow.tsx reads these;
// node tests read them without a DOM.
import { GROW_STEPS, trackKey } from '../surface/gesture.ts';

export interface Range { min: number; max: number; step: number }
/** A value on the range's steps, inside it (the step's own decimals, so 0.1 + 0.2 reads 0.3). */
export function snap(v: number, { min, max, step }: Range): number {
  const n = step > 0 ? Math.round((v - min) / step) * step + min : v;
  const dp = step > 0 ? (String(step).split('.')[1] ?? '').length : 6;
  return Math.min(max, Math.max(min, +n.toFixed(dp)));
}
/** Where a key takes a slider (the gesture table's track keys: an arrow a step, Shift with an arrow GROW_STEPS, Page a tenth, Home and End the ends), or null. */
export function keyValue(key: string, shift: boolean, v: number, r: Range): number | null {
  const k = trackKey(key, shift);
  if (!k) return null;
  if (k.kind === 'start') return r.min;
  if (k.kind === 'end') return r.max;
  const by = k.kind === 'step' ? r.step : k.kind === 'grow' ? r.step * GROW_STEPS : Math.max(r.step, (r.max - r.min) / 10);
  return snap(v + k.by * by, r);
}
