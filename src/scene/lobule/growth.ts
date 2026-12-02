// How the fibrosis grows (Plan 25b, Mohammad 22 Nov: "I want the fibrosis to grow organically in steps ... growing and falling back"): the collagen is painted once at full strength with an arrival time per pixel (collagen-tau.ts),
// and each channel's growth p (septa, portal tracts, the central vein's cuff and ring) reveals the pixels whose arrival time it has passed. A change of fibrosis repaints nothing: p eases, the GPU shows more or less.
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** The front's half width, in growth units. At GROW_RATE and 60 fps a pixel crosses its front in about three frames (1.5 / (2 H) x 2 / 60 = 0.38 of alpha a frame at most): a sweep the eye follows, never a pop. */
export const GROW_H = 0.065;
/** The fastest the growth moves, per second (Mohammad 23 Nov: "i want the fibrosis to expand with the slider, not slowly after we choose"): a drag across the whole range in half a second is still followed, and a jump of a
 *  whole F0 to F4 (a preset) sweeps in about 0.6 s. It was 0.35 (3 s), so a drag ran seconds ahead of the collagen. */
export const GROW_RATE = 2;
/** The growth closes on its goal with this time constant, seconds: the lag behind a slider the learner is dragging is the speed times this (a drag at 1 a second shows 0.1 of growth behind), and it is the only smoothing. */
export const GROW_TAU = 0.1;
/** An arrival time t (0 to TAU_MAX in the painter's units) is stored as TAU_LO + TAU_SPAN x t / TAU_MAX in a byte (x 254; 255 is "never"). TAU_LO >= GROW_H keeps every pixel hidden at growth 0, and
 *  TAU_LO + TAU_SPAN <= 1 - GROW_H keeps every pixel whole at growth 1. */
export const TAU_LO = 0.07, TAU_SPAN = 0.86, TAU_MAX = 1.05;
export const NEVER = 255;
export const tauToByte = (t: number): number => Math.round((TAU_LO + TAU_SPAN * clamp(t / TAU_MAX, 0, 1)) * 254);
/** The stored value (0..1 growth units) of a byte; null: never. */
export const byteToTau = (b: number): number | null => (b >= NEVER ? null : b / 254);
/** A pixel's reveal at growth p (the shader's `front`). */
export function front(byte: number, p: number): number {
  const t = byteToTau(byte);
  if (t === null) return 0;
  const x = clamp((p - (t - GROW_H)) / (2 * GROW_H), 0, 1);
  return x * x * (3 - 2 * x);
}

/** The septa multiply their reveal by this (Plan 31: 0.75 + 0.25 su, so early septa are already legible; it was 0.55 + 0.45 su). */
export const septaStrength = (pS: number): number => 0.75 + 0.25 * pS;
/** Plan 31: in cirrhosis the bridging septa lead, so the portal tracts and the vein's cuff and ring yield as the septa grow (tract area to about 43 %, the vein to a thin collar). The share of each channel drawn at septa growth 1. */
export const TRACT_YIELD = 0.65, CV_YIELD = 0.7;

/** How much of its final collagen AREA each channel shows at growth p = 0, 0.05 .. 1 (measured on the painters' node twin, 30 Nov 2026, strand by strand: tests/fibrosis-
 *  staging.test.ts re-measures it; the flat ends are kept strictly rising, so a whole stage is a whole growth).
  *  The strands are launched one after another, so a channel's area follows an S curve of the growth and is nothing for the first few percent: the staging maps below put the AREA, not
  *  the growth, on the slider. */
export const TRACT_AREA: readonly number[] = [0, 0.0001, 0.001, 0.016, 0.065, 0.138, 0.220, 0.306, 0.411, 0.533, 0.650, 0.772, 0.883, 0.957, 0.989, 0.999, 0.9999, 0.99995, 0.99999, 0.999995, 1];
export const SEPTA_AREA: readonly number[] = [0, 0.0001, 0.0002, 0.006, 0.040, 0.133, 0.285, 0.455, 0.599, 0.706, 0.780, 0.827, 0.857, 0.885, 0.912, 0.933, 0.949, 0.962, 0.975, 0.987, 1];
export const VEIN_AREA: readonly number[] = [0, 0.0001, 0.0002, 0.0003, 0.001, 0.015, 0.069, 0.159, 0.268, 0.394, 0.513, 0.624, 0.740, 0.842, 0.913, 0.952, 0.969, 0.978, 0.986, 0.994, 1];
/** The share of a channel's final area shown at growth p (linear between the measured points). */
export function areaAt(T: readonly number[], p: number): number {
  const x = clamp(p, 0, 1) * (T.length - 1), k = Math.min(T.length - 2, Math.floor(x));
  return T[k]! + (T[k + 1]! - T[k]!) * (x - k);
}
/** The growth that shows area share `a` of a channel's final area (the inverse of areaAt). */
export function growthForArea(T: readonly number[], a: number): number {
  if (a <= 0) return 0;
  for (let k = 1; k < T.length; k++) if (a <= T[k]!) return (k - 1 + (a - T[k - 1]!) / (T[k]! - T[k - 1]! || 1)) / (T.length - 1);
  return 1;
}
/** Cirrhosis's septa (owner, 30 Nov: "bridging fibrosis, that's F3, shows up at 20%"): the septa's area follows the cirrhosis slider as (c / 0.85) ^ 1.5, whole at the
 *  decompensated tick, a strand at 10 %, about a third at the compensated tick (0.4).
 *  It reads septU, which is (c / 0.85) ^ 0.7, so the exponent on septU is 1.5 / 0.7. The cells' nodular layout keeps reading septU itself (the presets stay nodular). */
export const SEPTA_AREA_EXP = 1.5 / 0.7;
export const septaGrowth = (septU: number): number => growthForArea(SEPTA_AREA, clamp(septU, 0, 1) ** SEPTA_AREA_EXP);

/** The three channels' growth goals, from the lobule's fibrosis values: the septa by cirrhosis (area linear in c ^ 1.5), the portal tracts by the stage whose area is
 *  linear in the slider, and the vein by 2D's scarGrowth (with the painter's own onsets, 0.03 and 0.05). */
export function growGoal(s: { septU: number; fibPre: number; fibPost: number }): [number, number, number] {
  const g = (x: number) => clamp(x, 0, 1) ** 1.1;
  const pS = septaGrowth(s.septU);   // (the yield rides the same eased growth: with septU 0, schistosomiasis, NCPH, SOS and Budd-Chiari, nothing changes)
  return [pS, s.fibPre > 0.03 ? growthForArea(TRACT_AREA, clamp(s.fibPre, 0, 1)) * (1 - TRACT_YIELD * pS) : 0, s.fibPost > 0.05 ? growthForArea(VEIN_AREA, g(s.fibPost)) * (1 - CV_YIELD * pS) : 0];
}

/** The normal liver's own connective tissue under a stain (Mohammad, 2 Dec 2026, on the stain critique: "thin very slight is OK"): a real slide shows collagen in every portal tract
 *  and a faint rim at the central vein even with no fibrosis (AASLD, special stains: "normal collagen deposition around the portal tracts", "minimal deposition around the central
 *  veins"), so at F0 a stained lobule is not bare. The growth each channel shows at least, [septa, tracts, vein], times the stain's eased amount: the earliest strands near the
 *  tract and vein anchors, about 1 % of the plate (a node render of the strands, 2 Dec). Gross (amount 0) is unchanged; fibrosis above it is unchanged (the larger wins). */
export const STROMA_GROWTH: readonly [number, number, number] = [0, 0.18, 0.12];
/** The growth shown: the model's eased growth, never under the normal stroma's share of the stain on screen (`stainK`, 0 to 1, eased). One rule for every stain and state. */
export const withStroma = (grow: readonly number[], stainK: number): [number, number, number] =>
  [0, 1, 2].map((i) => Math.max(grow[i]!, STROMA_GROWTH[i]! * clamp(stainK, 0, 1))) as [number, number, number];

/** One step of a channel's growth towards its goal, dt seconds: it closes on the goal with time constant GROW_TAU, at most GROW_RATE a second (so a drag is followed live and a jump is an ease, not a pop). */
export function easeGrow(p: number, goal: number, dt: number): number {
  const d = goal - p;
  if (d === 0) return p;
  const sp = Math.min(GROW_RATE, Math.abs(d) / GROW_TAU + 0.05), st = Math.min(Math.abs(d), sp * Math.max(0, dt));
  return p + Math.sign(d) * st;
}
