// One source for where Baveno VIII's stiffness rules apply (review rec 71, 1 Dec 2026). Every card and every slide chart that reads liver stiffness against a cut-off
// (the stiffness bar, the spleen bar, the FibroScan card, the stiffness and platelets plane, the first-visit zones, the first-visit path, the carvedilol-stopping path) asks
// this file whether the rules apply to the patient and says the same words when they do not. The cut-offs are the engine's (lsm-cuts.js); the words are the bar's (model.ts VERDICT).
import { lsmContext } from '../../../engine/hales/portal/lsm-cuts.js';
import { VERDICT, type Context } from './model.ts';

export type { Context };

/** The context of the card's stiffness (congested, vascular or none). A slide's card reads it from the slide's own settled state, the one its numbers come from:
 *  the live metrics ease up from the slide before, and a liver that is still scarring
 *  read "Vascular disease: CSPH rules do not apply" under "Fibrosis stiffens the liver" (Stiffness 3, capture 572259fd). */
export function ctxOf(fp: Record<string, unknown> | null | undefined, m?: Record<string, unknown> | null | undefined): Context {
  const own = fp && Number.isFinite(fp.lsm as number) && Number.isFinite(fp.scar as number) ? fp : m;
  return own ? (lsmContext(own) as Context) : null;
}

/** The fingerprint as the cards hold it (numbers by tile key), read for its context. */
export const ctxOfFp = (fp: Readonly<Record<string, number | null | undefined>> | null | undefined): Context => ctxOf(fp as Record<string, unknown> | null | undefined, null);

/** The one line a card says when the rules do not apply: "Congestion: CSPH rules do not apply" or "Vascular disease: CSPH rules do not apply". Empty when they apply. */
export const ctxLine = (ctx: Context | string | null | undefined): string => (ctx === 'congested' || ctx === 'vascular' ? VERDICT[ctx]![0] : '');

/** The same in fewer words, for a line that has no more room than a zone's name had ("Indeterminate"): the plane's reading under its plot.
 *  The reading's own
 *  numbers say which liver; the card's spoken label and the figure's dimmed point carry the full line (ctxLine). */
export const ctxShort = (ctx: Context | string | null | undefined): string => (ctx === 'congested' || ctx === 'vascular' ? 'Rules do not apply' : '');
