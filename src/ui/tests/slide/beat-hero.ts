// The header of a slide's beat card: the HVPG, its word and its band, read through the one rule that withholds it (hidden.ts: a stent is in, the hepatic vein is blocked, or the case keeps it
// back until it is measured). Withheld, the card says what stands in its place: the gradient across the stent (the PSG) with its target, "Not measurable" for a blocked vein, else "Not measured"
// (or the number the learner measured at the catheter, with "Measured"). The words are the Chart header's own (bigtime/hero.ts heroOf), so the two never differ; this adds only whether
// the HVPG is withheld (the plot then leaves the wedged and free pressures out). Pure: the card hands it the readings and the hidden set.
import { heroOf } from '../../bigtime/hero.ts';
import { HV_STENTED } from '../../../engine/hv-flag.ts';

export interface BeatHero { k: string; num: string; word: string; sev: string }

/** The reading `v` (the HVPG; `ppg` the gradient across a stent) as the header writes it, and whether the HVPG is withheld. */
export function beatHero(v: number, ppg: number | null, hidden: ReadonlySet<string> | null, measured: number | null = null, bleeding = false): { hero: BeatHero; withheld: boolean } {
  const h = heroOf(v, hidden, measured, ppg, null, bleeding);
  const withheld = !!hidden && (hidden.has(HV_STENTED) || hidden.has('hvBlocked') || hidden.has('trueHVPG'));
  return { withheld, hero: { k: h.k, num: h.num, word: h.word, sev: h.sev } };
}
