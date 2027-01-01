// What the Graft pane reads: the graft's own readings from a frame, the four published lines they stand against, and the reading each had before the last
// inflow change. Pure but for the one kept reading. The engine's numbers, never typed ones.
import { factValue, factText } from '../../../clinical/facts.ts';
import { graftMl, isGraft, WHOLE_LIVER_ML } from '../../graft/transplant.ts';
import { weightRatio } from '../../graft/recipient.ts';
import type { Params } from '../../../shared/params-type.ts';
import type { M } from '../frame.ts';

/** `spleen`: graft volume over spleen volume, null with the spleen out. Flows in mL/min, `flow` per 100 g; `shunted` a share, 0 to 1. */
export interface Readings { flow: number; pv: number; weight: number; spleen: number | null; ppg: number; artery: number; shunted: number }
export interface GraftView { ml: number; now: Readings; was: Readings | null }

export function readingsOf(m: M, p: Params | null): Readings | null {
  const g = m?.graft;
  if (!g || !isGraft(p)) return null;
  return { flow: g.portalPer100g, pv: m.pv, weight: weightRatio(g.volume), spleen: g.toSpleen, ppg: m.ppg, artery: g.arteryPer100g * g.weight / 100, shunted: m.shuntFraction ?? 0 };
}
export function graftView(m: M, p: Params | null, was: Readings | null): GraftView | null {
  const now = readingsOf(m, p);
  return now && { ml: graftMl(p!), now, was };
}

type Side = 'over' | 'under';
/** One ruler: the reading, its scale, the line on it, and the side of the line that is the trouble. `red`: past a high line (the only red). */
export interface Ruler { id: 'flow' | 'pv' | 'weight' | 'spleen'; name: string; unit: string; min: number; max: number; cut: number; d: number;
  /** the trouble's side, the word for it, and whether a reading on the line itself is trouble */ bad: Side; word: string; atLine: boolean; red: boolean; sides: readonly [string, string] }
export const RULERS: readonly Ruler[] = [
  { id: 'flow', name: 'Portal flow into the graft', unit: 'mL/min/100 g', min: 0, max: 600, cut: factValue('graft.flow.high'), d: 0, bad: 'over', atLine: true, word: 'High', red: true,
    sides: [`Under ${factValue('graft.flow.high')}`, 'Too much flow'] },
  { id: 'pv', name: 'Portal vein pressure', unit: 'mmHg', min: 5, max: 25, cut: factValue('graft.pressure.high'), d: 1, bad: 'over', atLine: true, word: 'High', red: true,
    sides: [`Under ${factValue('graft.pressure.high')}`,
      `${factValue('graft.pressure.high')} or more`] },
  { id: 'weight', name: 'Graft-to-recipient weight ratio', unit: '%', min: 0.2, max: 1.8, cut: factValue('graft.weight.ratio'), d: 2, bad: 'under', atLine: false, word: 'Small', red: false,
    sides: ['Small for size', `${factText('graft.weight.ratio')} or more`] },
  { id: 'spleen', name: 'Graft-to-spleen volume ratio', unit: '', min: 0, max: 1.6, cut: factValue('graft.spleen.ratio'), d: 2, bad: 'under', atLine: true, word: 'Low', red: false,
    sides: ['Large spleen', `Over ${factText('graft.spleen.ratio')}`] },
];
/** A value's place on its ruler, 0 to 1, held on it. */
export const placeOf = (r: Ruler, v: number): number => Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min)));
/** Whether the reading is on the trouble's side, judged as it prints. */
export function inTrouble(r: Ruler, v: number | null): boolean {
  if (v == null) return false;
  const x = +v.toFixed(r.d);
  return x === r.cut ? r.atLine : r.bad === 'over' ? x > r.cut : x < r.cut;
}

/** The share of a standard liver the graft is, per cent. */
export const sharePct = (ml: number): number => Math.round((100 * ml) / WHOLE_LIVER_ML);

export const WORDS = {
  views: [['now', 'Now'], ['options', 'Options'], ['size', 'How much liver']] as const,
  viewsAria: 'What the Graft tab shows',
  none: 'This patient has their own liver. Place a living-donor graft to see the flow into it, compare the ways to lower that flow, and find the smallest graft that keeps it down.',
  place: 'Living-donor transplant',
  noSpleen: 'No spleen',
  // (the limits, said where the numbers are read)
  line: 'A healthy graft by size alone: belly closed, no graft injury. Its hepatic artery reads about twice the published flow.',
  optionsLine: 'One change a row, in this patient and graft. A tied splenic artery still feeds the spleen by collaterals; a splenectomy takes it all.',
  working: 'Working it out',
  failed: 'That didn’t work out this time. Change the graft or open the tab again.',
} as const;
export type GraftTab = (typeof WORDS.views)[number][0];
