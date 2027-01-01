// What the Graft pane reads: the graft's own readings from a frame, the four published targets they stand against, and the reading each had before the last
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
/** A reading with a published target (the Now table's rows): the line, the side of it that is the trouble, and the word for that. `red`: past a high line (the only red). */
export interface Target { id: 'flow' | 'pv' | 'weight' | 'spleen'; name: string; unit: string; cut: number; d: number;
  /** the trouble's side, the word for it, and whether a reading on the line itself is trouble */ bad: Side; word: string; atLine: boolean; red: boolean; target: string }
export const TARGETS: readonly Target[] = [
  { id: 'flow', name: 'Portal flow', unit: 'mL/min/100 g', cut: factValue('graft.flow.high'), d: 0, bad: 'over', atLine: true, word: 'High', red: true,
    target: `<${factValue('graft.flow.high')}` },
  { id: 'pv', name: 'Portal vein pressure', unit: 'mmHg', cut: factValue('graft.pressure.high'), d: 1, bad: 'over', atLine: true, word: 'High', red: true,
    target: `<${factValue('graft.pressure.high')}` },
  { id: 'weight', name: 'Graft / recipient weight', unit: '%', cut: factValue('graft.weight.ratio'), d: 2, bad: 'under', atLine: false, word: 'Small', red: false,
    target: `\u2265${factText('graft.weight.ratio')}` },
  { id: 'spleen', name: 'Graft / spleen volume', unit: 'ratio', cut: factValue('graft.spleen.ratio'), d: 2, bad: 'under', atLine: true, word: 'Low', red: false,
    target: `>${factText('graft.spleen.ratio')}` },
];
/** The readings with no published target, under the others. */
export const OTHERS: readonly { id: 'ppg' | 'artery' | 'shunted'; name: string; unit: string; say(v: number): string }[] = [
  { id: 'ppg', name: 'PV minus IVC', unit: 'mmHg', say: (v) => v.toFixed(1) },
  { id: 'artery', name: 'Hepatic artery flow', unit: 'mL/min', say: (v) => String(Math.round(v / 10) * 10) },
  { id: 'shunted', name: 'Shunted past the graft', unit: '%', say: (v) => String(Math.round(v * 100)) },
];
/** Whether the reading is on the trouble's side, judged as it prints. */
export function inTrouble(r: Target, v: number | null): boolean {
  if (v == null) return false;
  const x = +v.toFixed(r.d);
  return x === r.cut ? r.atLine : r.bad === 'over' ? x > r.cut : x < r.cut;
}
const COUNT = ['none', 'One', 'Two', 'Three', 'All four'] as const;
/** The Now table's first line: how many of the targets this graft misses (the spleen's ratio is left out once the spleen is). */
export function verdictOf(v: Readings): string {
  const read = TARGETS.filter((r) => v[r.id] != null), off = read.filter((r) => inTrouble(r, v[r.id])).length;
  const all = read.length === 4 ? 'All four' : 'All three';
  return off ? `${COUNT[off]} of ${read.length === 4 ? 'four' : 'three'} ${off === 1 ? 'is' : 'are'} off target.` : `${all} are on target.`;
}

/** The share of a standard liver the graft is, per cent. */
export const sharePct = (ml: number): number => Math.round((100 * ml) / WHOLE_LIVER_ML);

export const WORDS = {
  views: [['now', 'Now'], ['options', 'Options'], ['size', 'How much liver']] as const,
  viewsAria: 'What the Graft tab shows',
  none: 'This patient has their own liver. Place a living-donor graft to see the flow into it, compare the ways to lower that flow, and find the smallest graft that keeps it down.',
  place: 'Living-donor transplant',
  noSpleen: 'No spleen',
  nowAria: 'This graft\u2019s readings against their targets',
  heads: ['Before', 'Now', 'Target'] as const,
  noTarget: 'No published target',
  // (what the model leaves out, said where the numbers are read)
  line: 'A healthy graft by size alone: belly closed, no graft injury. Its hepatic artery reads about twice the published flow.',
  optionsLine: 'One change a row, in this patient and graft. A tied splenic artery still feeds the spleen by collaterals; a splenectomy takes it all.',
  thisGraft: 'This graft',
  smallest: 'Smallest graft, nothing done',
  smallestTied: 'With the splenic artery ligated',
  anySize: 'Any size',
  noSize: 'No size',
  working: 'Working it out',
  failed: 'That didn’t work out this time. Change the graft or open the tab again.',
} as const;
export type GraftTab = (typeof WORDS.views)[number][0];
