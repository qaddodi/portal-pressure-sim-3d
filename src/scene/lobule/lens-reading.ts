// What the lobule's and the sinusoid's three stations print, by the lens the view wears: one rule for both views, and the same quantities the Anatomy's labels print (labels/readings.ts).
//   Pressure drop: the pressure lost across the bed the station names (the portal venule: the inflow to the sinusoids; the sinusoids: across them; the central vein: the outflow), the number the lens
//   colours the bed by (ink.ts). Congestion: the pressure above the reference, never below 0, as the lens colours it. Oxygen: the saturation at the station. Flow: the bed's blood flow, L/min.
//   Change and Since: the pressure against the reference, signed (UI review 4 Dec, B-02). Every other lens: the station's pressure.
// Mohammad, 4 Dec (bug hunt M4, his pick "The drop the key names"): a label under the Pressure drop or Congestion key printed the absolute pressure;
// M5: Oxygen and Flow printed no number of their own; Velocity (its key "vs normal") printed a pressure: it prints the speed against healthy, "84% of normal".
import { NODES } from '../../engine/hales/portal/topology.js';
import { MPS_TO_LPM } from '../lenses/model.ts';
import { fmtChange, fmtFlow } from '../labels/readings.ts';
import { LENS_UNIT } from '../labels/unit-rule.ts';

const NI: Record<string, number> = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
/** The three stations: the portal venule (P1), the sinusoids (P2) and the central vein (P3). */
export type MicroAt = 'P1' | 'P2' | 'P3';
const IDX: Record<MicroAt, 0 | 1 | 2> = { P1: 0, P2: 1, P3: 2 };
const BED: Record<MicroAt, 'pre' | 'sin' | 'post'> = { P1: 'pre', P2: 'sin', P3: 'post' };
/** The node each station's reference pressure is read at (ink.ts lobuleDelta). */
const REF_NODE: Record<MicroAt, number> = { P1: NI.RPV!, P2: NI.SIN_R!, P3: NI.CV_R! };

export interface MicroModel {
  P1: number; P2: number; P3: number; P4?: number;
  oxy?: ArrayLike<number>;
  Qs?: { pre: number; sin: number; post: number };
  /** the healthy patient's flows of the same beds (the Velocity lens colours by the speed against them) */
  Q0?: { pre: number; sin: number; post: number };
}
/** What a lens makes a station print: its quantity and the unit it is in. */
export type MicroLens = 'pressure' | 'drop' | 'heat' | 'delta' | 'oxygen' | 'flow' | 'velocity';
export const microLensOf = (lens: string | null | undefined): MicroLens =>
  lens === 'since' ? 'delta' : lens === 'drop' || lens === 'heat' || lens === 'delta' || lens === 'oxygen' || lens === 'flow' || lens === 'velocity' ? lens : 'pressure';
export const MICRO_UNIT: Record<MicroLens, string> = { pressure: 'mmHg', drop: LENS_UNIT.drop, heat: LENS_UNIT.heat, delta: LENS_UNIT.delta, oxygen: '% O₂', flow: 'L/min', velocity: '% of normal' };
/** The widest each prints, so a caption's box holds as the number moves. */
export const MICRO_WIDEST: Record<MicroLens, string> = { pressure: '00.0', drop: '00.0', heat: '00.0', delta: '+00.0', oxygen: '100', flow: '0.0', velocity: '000' };

const fmt1 = (v: number): string => (Number.isFinite(v) ? (v < 0 && Number(Math.abs(v).toFixed(1)) !== 0 ? '−' : '') + Math.abs(v).toFixed(1) : '—');

/** The number a station prints under `lens` (no unit). `ref`: the node pressures Congestion counts from (null: none, it prints 0). */
export function microNumber(at: MicroAt, lens: MicroLens, m: MicroModel, ref: ArrayLike<number> | null): string {
  if (lens === 'drop') {
    const a = m[at], b = at === 'P1' ? m.P2 : at === 'P2' ? m.P3 : m.P4 ?? NaN;
    return fmt1(Math.abs(a - b));
  }
  if (lens === 'heat') {
    const r = ref ? ref[REF_NODE[at]] : undefined;
    return fmt1(r == null || !Number.isFinite(r) ? 0 : Math.max(0, m[at] - r));
  }
  if (lens === 'delta') {   // (Change and Since: the pressure against the reference, signed, as the lens colours it: ink.ts lobuleDelta; UI review 4 Dec, B-02)
    const r = ref ? ref[REF_NODE[at]] : undefined;
    return fmtChange(r == null || !Number.isFinite(r) ? 0 : m[at] - r);
  }
  if (lens === 'oxygen') {
    const sat = m.oxy?.[IDX[at]];
    return typeof sat === 'number' && Number.isFinite(sat) ? String(Math.round(sat * 100)) : '—';
  }
  if (lens === 'flow') {
    const q = m.Qs?.[BED[at]];
    return typeof q === 'number' && Number.isFinite(q) ? fmtFlow(Math.abs(q) * MPS_TO_LPM) : '—';
  }
  if (lens === 'velocity') {
    // the blood's speed against the healthy patient's in the same bed, as the lens colours it (ink.ts: |Qs| / |Q0|; the bed's cross-section is the same, so the flow's ratio is the speed's)
    const q = m.Qs?.[BED[at]], q0 = m.Q0?.[BED[at]];
    return typeof q === 'number' && typeof q0 === 'number' && Math.abs(q0) > 1e-9 ? String(Math.round((Math.abs(q) / Math.abs(q0)) * 100)) : '—';
  }
  return fmt1(m[at]);
}

/** The reading as a label writes it: the number, then its unit where the label says it (`says`; the saturation as the zones write theirs, "97% O₂").
 *  `sep`: what stands between the number and its unit. */
export function microText(at: MicroAt, lens: MicroLens, m: MicroModel, ref: ArrayLike<number> | null, says: boolean, sep = ' '): string {
  const n = microNumber(at, lens, m, ref);
  if (n === '—' || !says) return n;
  return lens === 'oxygen' || lens === 'velocity' ? `${n}${MICRO_UNIT[lens]}` : `${n}${sep}${MICRO_UNIT[lens]}`;
}
