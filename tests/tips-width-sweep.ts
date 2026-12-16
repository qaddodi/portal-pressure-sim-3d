// The fine TIPS width sweep (16 Dec 2026, review lane 18, ENG-05; Mohammad's go on his rec 2: "add a fine sweep test first, then he rules").
// Opens a preset, puts a TIPS in, and widens it a small step at a time, settling each state, reading the portal gradient (the portal confluence less the cava
// at the hepatic veins' ostia, the PPG the cards show), the hepatic arterial buffer's gain (habr) and the portal flow into the right lobe (PRE_R). Tests
// over the vendored engine; nothing here changes the model.
// @ts-ignore (the vendored engine is plain JS)
import { Engine } from '../src/engine/hales/portal/engine.js';
// @ts-ignore
import { deepMerge, PRESETS } from '../src/engine/hales/portal/scenario.js';

export interface SweepRow { w: number; ppg: number; habr: number; preR: number; converged: boolean }
export interface Rise { from: number; to: number; ppgFrom: number; ppgTo: number; rise: number; habrFrom: number; habrTo: number; preRFrom: number; preRTo: number }

export const PRESET_IDS: string[] = PRESETS.map((p: any) => p.id);
/** The three patients that take about 10 s each to open (540 disease days): swept in their own file so no file runs near the gate's per-file timeout. */
export const SLOW_PRESETS = ['cirr-decomp', 'gastric-varix', 'budd-chiari'];

/** Settles until the quiet state is converged (a settle round is 75 steps; a few rounds after a parameter change are normal). */
function settled(e: any): boolean {
  for (let k = 0; k < 10; k++) if (e.settle()?.converged) return true;
  return false;
}

/** One patient, the stent widened from `from` to `to` mm in steps of `step` (the first state is the stent already at `from`, the patient as the preset leaves it otherwise).
 *  `params` is merged before the sweep (a check's own change, such as the buffer off). */
export function sweepTips(id: string, from: number, to: number, step: number, params: any = {}): SweepRow[] {
  const e: any = new Engine(); e.loadPreset(id);
  if (Object.keys(params).length) e.setParams(deepMerge(e.params, params));
  const rows: SweepRow[] = [];
  const n = Math.round((to - from) / step);
  for (let i = 0; i <= n; i++) {
    const w = Math.round((from + i * step) * 1000) / 1000;
    e.setParams(deepMerge(e.params, { tips: { on: true, d: w } }));
    const converged = settled(e);
    rows.push({ w, ppg: e.P[e.ni.CONF] - e.P[e.ni.IVCS], habr: e.habr, preR: e.Q[e.ei.PRE_R], converged });
  }
  return rows;
}

/** Every step where the gradient went UP as the stent widened by more than `tolerance` mmHg (a settled state is exact to 1e-9; the tolerance is only a floor under the arithmetic). */
export function rises(rows: SweepRow[], tolerance: number): Rise[] {
  const out: Rise[] = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1]!, b = rows[i]!, rise = b.ppg - a.ppg;
    if (rise > tolerance) out.push({ from: a.w, to: b.w, ppgFrom: a.ppg, ppgTo: b.ppg, rise, habrFrom: a.habr, habrTo: b.habr, preRFrom: a.preR, preRTo: b.preR });
  }
  return out;
}

/** The runs of consecutive rising steps joined into one window each: { from, to, rise } (the total rise over the window, the first and last width). */
export function windows(list: Rise[], step: number): { from: number; to: number; rise: number; worstStep: number }[] {
  const out: { from: number; to: number; rise: number; worstStep: number }[] = [];
  for (const r of list) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.to - r.from) < step / 2) { last.to = r.to; last.rise += r.rise; last.worstStep = Math.max(last.worstStep, r.rise); }
    else out.push({ from: r.from, to: r.to, rise: r.rise, worstStep: r.rise });
  }
  return out;
}
