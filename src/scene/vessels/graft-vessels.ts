// What a right-lobe graft leaves behind on the figure: the left and middle hepatic veins, the left portal vein and the left hepatic artery stay with the donor,
// and the paraumbilical vein (with the veins it feeds at the umbilicus) goes with the old liver. The Circuit keeps the model's own two lobes.
import { wholeOf } from '../anatomy/placed-network.ts';
import { firstPieceOf, lastPieceOf } from '../anatomy/whole-pieces.ts';
import { NEEDS_C3 } from '../anatomy/source.ts';

/** (whole vessels, each with every piece the engine cuts it in: placed-network.ts wholeOf) */
const LEFT_LOBE: ReadonlySet<string> = new Set(['lpv', 'lha', 'lhv', 'mhv']);
/** The divider's name, in the skins, of the veins a graft takes off a junction (skin/types.ts `leaves`): the left portal vein at the hilum, the left and middle hepatic veins at the cava. */
export const GRAFT = 'GRAFT';
const PV_LEFT = firstPieceOf('PVH_L'), HV_LEFT = lastPieceOf('LHV_IVC'), HV_MID = lastPieceOf('MHV_IVC');
export const graftLeaves = (id: string, end: 0 | 1): boolean => (id === PV_LEFT ? end === 0 : end === 1 && (id === HV_LEFT || id === HV_MID));
/** Whether those veins are gone now: a graft is in and the last of them has drawn back. */
export const graftTaken = (amountOf: (id: string) => number): boolean => graft && [PV_LEFT, HV_LEFT, HV_MID].every((id) => amountOf(id) < 0.02);
let graft = false;
/** Whether the patient drawn now has a graft (written by the scene before it asks what is drawn, as the embolized list is). */
export const setGraftFigure = (on: boolean): void => { graft = on; };
/** Whether vessel `id` is not drawn because the liver is a graft. */
export function graftHides(id: string, circuit = false): boolean {
  if (!graft) return false;
  return id === 'C3' || NEEDS_C3.has(id) || (!circuit && LEFT_LOBE.has(wholeOf(id) ?? ''));
}
