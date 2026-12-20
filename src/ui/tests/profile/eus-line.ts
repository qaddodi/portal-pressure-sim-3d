// The EUS-PPG's words under the Tests > Pressure chart (audit H3, M3): its bracket stands over the PV and HV stations (his "PV-HV for this graph", docs/approved/tests-pressure-chart.md)
// but its number is the left portal vein less the left hepatic vein, so one compact line gives both, or says in plain words why the engine cannot take it.
import { eusValid, eusValue, eusWhy } from '../../../engine/hv-flag.ts';
import { eusOperands, eusSentence } from '../../charts/profile/wedge.ts';
import { gapText } from '../../charts/readings.ts';

export interface EusNote {
  /** the line printed beside the chart's note ('' where the bracket is not asked for) */
  line: string;
  /** the same for a screen reader, with the veins named in full */
  say: string;
}
const NONE: EusNote = { line: '', say: '' };
type Rec = Readonly<Record<string, unknown>> | null | undefined;

/** The line for a record (fpFromFrame's, or a fingerprint): `asked` is whether the chart is meant to carry an EUS-PPG bracket at all (a hidden portal vein or EUS leaves it out). */
export function eusNote(fp: Rec, asked: boolean): EusNote {
  if (!asked) return NONE;
  if (!eusValid(fp)) { const why = eusWhy(fp); return { line: why, say: why }; }
  const gap = eusValue(fp)!, o = eusOperands(fp!.lpv as number, fp!.lhv as number);
  if (!o) return { line: `EUS-PPG ${gapText(gap)}`, say: `EUS-PPG ${gapText(gap)}` };
  return { line: `EUS-PPG ${gapText(gap)} = LPV ${gapText(o.lpv)} \u2212 LHV ${gapText(o.lhv)}`, say: eusSentence(fp!.lpv as number, fp!.lhv as number) ?? '' };
}
