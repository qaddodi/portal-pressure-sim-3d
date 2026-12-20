// The resistance inside the liver, as ONE selector: the summary table's column (ui/deck/kit/table-marks.js fpv) and the circuit's liver, collateral and gut ratios (scene/circuit/res-model.ts) both read it,
// so a table and the diagram can never print two answers. A passive segment's resistance is its signed drop over its signed flow (dP / Q): the same whichever way the pair is oriented, and never negative
// for a passive path. A reading that cannot be had (flow too small to divide by, a drop against its flow) is null: never a floor, never NaN. No DOM, no GPU.
import { EDGES, NODES } from './hales/portal/topology.js';

type Edge = { id: string; from: string; to: string };
const edges = EDGES as Edge[];
const EI: Record<string, number> = Object.fromEntries(edges.map((e, i) => [e.id, i]));
const NI: Record<string, number> = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));

/** The pressures (mmHg a node) and flows (mL/s an edge) a resistance reads, in the topology's order. */
export interface ResFrame { P: ArrayLike<number>; Q: ArrayLike<number> }

/** mL/s to L/min: the engine's own unit for a resistance (mmHg per L/min). */
export const Q_TO_LMIN = 0.06;
/** The least flow (mL/s) a segment's drop may be divided by: under it the quotient is noise. */
export const MIN_SEGMENT_Q = 0.01;
/** The liver's lobes, each its venules, sinusoids and outflow in series, in parallel with each other. */
export const LOBES: readonly (readonly string[])[] = [['PRE_R', 'SIN_RR', 'POST_R_RHV'], ['PRE_L', 'SIN_LL', 'POST_L_LHV']];
/** The gut's arterial inflow: four arteries in parallel. */
export const GUT_ART: readonly string[] = ['A_SMA', 'A_IMA', 'A_SPL', 'A_LGA'];

/** One vessel's resistance, dP / Q (mmHg per L/min), or null when its flow is too small to divide by or the drop runs against the flow (a transient of the numerical relaxation, not a resistance). */
export function segmentRes(P: ArrayLike<number>, Q: ArrayLike<number>, id: string): number | null {
  const k = EI[id]!, e = edges[k]!, q = Q[k]! * Q_TO_LMIN, dp = P[NI[e.from]!]! - P[NI[e.to]!]!;
  if (!(Math.abs(q) >= MIN_SEGMENT_Q * Q_TO_LMIN)) return null;
  const r = dp / q;
  return Number.isFinite(r) && r > 0 ? r : null;
}
/** Resistances in series add, in parallel their conductances add: null if any part is unreadable. */
function series(P: ArrayLike<number>, Q: ArrayLike<number>, ids: readonly string[]): number | null {
  let r = 0;
  for (const id of ids) { const s = segmentRes(P, Q, id); if (s === null) return null; r += s; }
  return r;
}
function parallel(P: ArrayLike<number>, Q: ArrayLike<number>, groups: readonly (readonly string[])[], inSeries: boolean): number | null {
  let g = 0;
  for (const ids of groups) { const r = inSeries ? series(P, Q, ids) : segmentRes(P, Q, ids[0]!); if (r === null || !(r > 0)) return null; g += 1 / r; }
  return g > 0 ? 1 / g : null;
}

/** The resistance inside the liver (mmHg per L/min): each lobe's venules, sinusoids and outflow in series, the two lobes in parallel; null when any of its six segments cannot be read. */
export const liverResistance = (P: ArrayLike<number>, Q: ArrayLike<number>): number | null => parallel(P, Q, LOBES, true);
/** The gut's arterial resistance (mmHg per L/min), its four arteries in parallel; null when any cannot be read. */
export const gutResistance = (P: ArrayLike<number>, Q: ArrayLike<number>): number | null => parallel(P, Q, GUT_ART.map((a) => [a]), false);
/** A frame's liver resistance, or null with no frame or no network in it. */
export const liverResistanceAt = (f: Partial<ResFrame> | null | undefined): number | null => (f?.P && f?.Q ? liverResistance(f.P, f.Q) : null);
