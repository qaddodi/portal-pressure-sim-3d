// The brackets the Tests > Pressure chart draws for the case as it stands (docs/approved/tests-pressure-chart.md): the slide card's HVPG and PPG, less what the case cannot show.
import { SPANS, type Span } from '../../charts/profile/model.ts';
import { PSG } from '../../../engine/hv-flag.ts';
import { HV_BLOCKED, HV_STENTED } from '../hidden.ts';

// (a stent is in: no HVPG bracket, and the portal gradient across the stent is the PSG: hv-flag.ts, F-17)
const PSG_SPAN: Span = ['ppg', PSG.short, 'CONF', 'IVCS'];
const spanSets = new Map<string, Span[]>();
/** The brackets the case lets the chart draw: the HVPG unless it is unmeasured, blocked or beside a stent; the PPG (the PSG beside a stent) unless the portal vein is hidden. */
export function spansNow(hidden: ReadonlySet<string> | null): Span[] {
  const noHv = !!hidden && (hidden.has('trueHVPG') || hidden.has(HV_BLOCKED) || hidden.has(HV_STENTED)), noPv = !!hidden?.has('pv'), st = !!hidden?.has(HV_STENTED);
  const id = `${noHv ? 1 : 0}${noPv ? 1 : 0}${st ? 1 : 0}`;
  let l = spanSets.get(id);
  if (!l) {
    l = SPANS.filter(([k]) => !(k === 'hvpg' && noHv) && !(k === 'ppg' && noPv)).map((s) => (st && s[0] === 'ppg' ? PSG_SPAN : s));
    spanSets.set(id, l);
  }
  return l;
}
