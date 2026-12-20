// The brackets the Tests > Pressure chart draws for the case as it stands (docs/approved/tests-pressure-chart.md): the HVPG, the EUS-PPG (portal vein to hepatic vein, the EUS
// monitor's own reading; Mohammad, 3 Dec: "Also EUS PPG", "PV-HV for this graph") and the PPG, less what the case cannot show.
import { spansOf, PSG_SPAN, type Span } from '../../charts/profile/model.ts';
import { HV_BLOCKED, HV_STENTED, EUS_BLOCKED, EUS_AVAILABLE } from '../hidden.ts';

// (a stent is in: no HVPG bracket, and the portal gradient across the stent is the PSG read against its post-TIPS target: model.ts PSG_SPAN, F-17, ruling Q11)
const spanSets = new Map<string, Span[]>();
const ALL = spansOf(['hvpg', 'eus', 'ppg']);
/** The brackets the case lets the chart draw: the HVPG unless it is unmeasured, blocked or beside a stent; the EUS-PPG unless the engine says it cannot be taken (EUS_BLOCKED: the
 *  needle's own left hepatic vein, which the HVPG's flag misses, audit H3) or the portal vein is hidden; the PPG (the PSG beside a stent) unless the portal vein is hidden. */
export function spansNow(hidden: ReadonlySet<string> | null): Span[] {
  const noHv = !!hidden && (hidden.has('trueHVPG') || hidden.has(HV_BLOCKED) || hidden.has(HV_STENTED)), noPv = !!hidden?.has('pv'), st = !!hidden?.has(HV_STENTED);
  const noEus = noPv || (hidden?.has(HV_BLOCKED) && !hidden.has(EUS_AVAILABLE)) || hidden?.has(EUS_BLOCKED) || hidden?.has('eus');
  const id = `${noHv ? 1 : 0}${noPv ? 1 : 0}${st ? 1 : 0}${noEus ? 1 : 0}`;
  let l = spanSets.get(id);
  if (!l) {
    l = ALL.filter(([k]) => !(k === 'hvpg' && noHv) && !(k === 'ppg' && noPv) && !(k === 'eus' && noEus)).map((s) => (st && s[0] === 'ppg' ? PSG_SPAN : s));
    spanSets.set(id, l);
  }
  return l;
}
