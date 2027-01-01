// The inflow modifications the Graft pane compares, and the sizes its curve is worked out at: the steps the sweep engines run, and what is read from each
// state's flows. Pure (tests/graft.test.ts runs them on the engine).
import { factValue } from '../../../clinical/facts.ts';
import { sharePct } from './model.ts';
import { EDGES } from '../../../engine/model/topology.ts';
import { WHOLE_LIVER_ML } from '../../../engine/model/graft.ts';
import type { Params } from '../../../shared/params-type.ts';

export type OptionId = 'none' | 'sal' | 'spx' | 'pse' | 'h6' | 'h8' | 'sal6';
/** `rx`: params.splenicRx; `mm`: the hemiportocaval shunt's width, 0 for none. */
export interface Option { id: OptionId; name: string; rx: 0 | 1 | 2 | 3; mm: 0 | 6 | 8 }
export const OPTIONS: readonly Option[] = [
  { id: 'none', name: 'Nothing done', rx: 0, mm: 0 },
  { id: 'sal', name: 'Splenic artery ligation', rx: 3, mm: 0 },
  { id: 'spx', name: 'Splenectomy', rx: 2, mm: 0 },
  { id: 'pse', name: 'Partial splenic embolization', rx: 1, mm: 0 },
  { id: 'h6', name: 'Hemiportocaval shunt, 6\u00a0mm', rx: 0, mm: 6 },
  { id: 'h8', name: 'Hemiportocaval shunt, 8\u00a0mm', rx: 0, mm: 8 },
  { id: 'sal6', name: 'Splenic artery ligation and a 6\u00a0mm shunt', rx: 3, mm: 6 },
];
const patchOf = (o: Pick<Option, 'rx' | 'mm'>) => ({ splenicRx: o.rx, dips: o.mm ? { on: true, d: o.mm } : { on: false } });
export const applyOption = (p: Params, o: Option): Params => { p.splenicRx = o.rx; p.dips = { ...p.dips, on: o.mm > 0, ...(o.mm ? { d: o.mm } : null) }; return p; };
/** The option in place now, or null for a treatment that is on no row (another width). */
export const optionNow = (p: Params): OptionId | null => OPTIONS.find((o) => o.rx === (p.splenicRx | 0) && (o.mm ? p.dips.on && p.dips.d === o.mm : !p.dips.on))?.id ?? null;

/** Every row starts again from this patient, so none stands on the one before. */
export const optionSteps = () => OPTIONS.map((o) => ({ params: patchOf(o), restart: true }));

export const SWEEP_ML = [300, 400, 500, 600, 750, 900, 1200, WHOLE_LIVER_ML] as const;
/** Two lines: nothing done, then the splenic artery ligated, each at every size. */
export const sweepSteps = () => [0, 3].flatMap((rx) => SWEEP_ML.map((ml) => ({ params: { liverSize: ml / WHOLE_LIVER_ML, ...patchOf({ rx: rx as 0 | 3, mm: 0 }) }, restart: true })));

const EI = Object.fromEntries((EDGES as { id: string }[]).map((e, i) => [e.id, i])) as Record<string, number>;
interface Fp { ppg?: number; at?: { Q: ArrayLike<number> } | null }
/** A state's portal flow by graft weight (mL/min per 100 g), gradient and hepatic artery flow (mL/min), as the engine's graft readings add them. */
export interface OptionRow { flow: number; ppg: number; artery: number }
export function rowOf(fpIn: unknown, ml: number): OptionRow | null {
  const fp = fpIn as Fp | null | undefined, Q = fp?.at?.Q;
  if (!Q || !Number.isFinite(fp.ppg)) return null;
  const mlMin = (id: string) => Q[EI[id]!]! * 60;
  return { flow: (mlMin('PVH_R') + mlMin('PVH_L')) / (ml / 100), ppg: fp.ppg!, artery: mlMin('A_HEP') };
}
/** The arrow a change prints: under a tenth it is level. */
export const arrowOf = (v: number, from: number): '↑' | '↓' | '–' => (Math.abs(v - from) < 0.1 * Math.abs(from) ? '–' : v > from ? '↑' : '↓');

export interface Pt { ml: number; flow: number }
/** Flow by weight between two worked-out sizes: it falls with 1 / size, so it is read off a straight line in 1 / mL. */
export function flowAt(line: readonly Pt[], ml: number): number {
  const i = Math.min(line.length - 2, Math.max(0, line.findIndex((p) => p.ml >= ml) - 1)), a = line[i]!, b = line[i + 1]!;
  return a.flow + (b.flow - a.flow) * ((1 / ml - 1 / a.ml) / (1 / b.ml - 1 / a.ml));
}
/** Which of the sweep's two curves this treatment is on, or null. A splenectomy takes more flow away than the tie, so it is on neither. */
export const curveOf = (p: Pick<Params, 'splenicRx' | 'dips'>): 'none' | 'sal' | null => (p.dips.on || p.splenicRx === 1 || p.splenicRx === 2 ? null : p.splenicRx ? 'sal' : 'none');
/** The smallest graft whose flow is under `cut`, to 10 mL; 'all' when every size on the line is, 'none' when none is. */
export function smallestUnder(line: readonly Pt[], cut: number): number | 'all' | 'none' {
  if (line[0]!.flow < cut) return 'all';
  if (line.at(-1)!.flow >= cut) return 'none';
  for (let ml: number = line[0]!.ml; ml <= line.at(-1)!.ml; ml += 10) if (flowAt(line, ml) < cut) return ml;
  return 'none';
}
/** The answer in a sentence: the smallest graft that stays under the line, with nothing done and with the splenic artery ligated. */
export function answerOf(s: { none: readonly Pt[]; sal: readonly Pt[] }): { lead: string; rest: string } {
  const CUT = factValue('graft.flow.high'), a = smallestUnder(s.none, CUT), b = smallestUnder(s.sal, CUT), under = `${CUT} mL/min/100\u00a0g`;
  const tied = b === 'all' ? `With the splenic artery ligated, even ${SWEEP_ML[0]} mL stays under.` : b === 'none' ? 'Ligating the splenic artery is not enough at any size.'
    : `With the splenic artery ligated, a graft as small as ${b} mL stays under.`;
  if (a === 'all') return { lead: `Even ${SWEEP_ML[0]} mL`, rest: ` keeps portal flow under ${under} in this patient.` };
  if (a === 'none') return { lead: 'No size', rest: ` up to a whole liver keeps portal flow under ${under} with nothing done. ${tied}` };
  return { lead: `About ${a.toLocaleString('en-US')} mL`, rest: `, ${sharePct(a)}% of a standard liver, keeps portal flow under ${under} with nothing done. ${tied}` };
}
