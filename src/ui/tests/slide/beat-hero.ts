// The header of a slide's beat card: the HVPG, its word and its band, read through the one rule that withholds it (hidden.ts: a stent is in, the hepatic vein is blocked, or the case keeps it
// back until it is measured). Withheld, the card says what stands in its place: the gradient across the stent (the PSG) with its target, "Not measurable" for a blocked vein, else "Not measured"
// (or the number the learner measured at the catheter, with "Measured").
// Pure: the card hands it the readings and the hidden set. (It took the place of the Over time pane, which the card swapped to for these cases.)
import { fmt } from '../../charts/fmt.ts';
import { hvpgWordOf, sevTok } from '../../charts/trace-shared.ts';
import { NOT_MEASURABLE, HV_STENTED, PSG, psgAtTarget } from '../../../engine/hv-flag.ts';

const NOT_SHOWN = '—';
export interface BeatHero { k: string; num: string; word: string; sev: string }

/** The reading `v` (the HVPG; `ppg` the gradient across a stent) as the header writes it, and whether the HVPG is withheld (the plot then leaves the wedged and free pressures out). */
export function beatHero(v: number, ppg: number | null, hidden: ReadonlySet<string> | null, measured: number | null = null): { hero: BeatHero; withheld: boolean } {
  if (hidden?.has(HV_STENTED)) {
    const g = ppg != null && Number.isFinite(ppg) ? +fmt(Math.max(0, ppg), 1) : null;
    const at = g != null && psgAtTarget(g);
    return { withheld: true, hero: { k: PSG.short as string, num: g == null ? NOT_SHOWN : fmt(g, 1), word: g == null ? '' : at ? PSG.ok : PSG.over, sev: g == null ? 'none' : at ? 'ok' : 'caution' } };
  }
  if (hidden?.has('hvBlocked')) return { withheld: true, hero: { k: 'HVPG', num: NOT_SHOWN, word: NOT_MEASURABLE, sev: 'none' } };
  if (hidden?.has('trueHVPG')) {
    const m = measured != null;
    return { withheld: true, hero: { k: 'HVPG', num: m ? fmt(measured, 1) : NOT_SHOWN, word: m ? 'Measured' : 'Not measured', sev: m ? sevTok(measured) : 'none' } };
  }
  const x = Math.max(0, v);
  return { withheld: false, hero: Number.isFinite(v) ? { k: 'HVPG', num: fmt(x, 1), word: hvpgWordOf(x), sev: sevTok(x) } : { k: 'HVPG', num: NOT_SHOWN, word: '', sev: 'none' } };
}
