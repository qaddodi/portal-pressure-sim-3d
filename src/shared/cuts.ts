// The pressure cut-offs and their words, from the engine's one table (never a second copy: HVPG and PPG amber over 5, red from 10).
// @ts-ignore the pinned engine copy is plain JS
import * as cuts from '../engine/hales/portal/pressure-cuts.js';
// @ts-ignore the pinned engine copy is plain JS
import { VARIX_NONE_MM, varixGrade } from '../engine/hales/portal/grades.js';
// @ts-ignore the pinned engine copy is plain JS
import * as lsm from '../engine/hales/portal/lsm-cuts.js';

/** The readings that are a varix's diameter in mm: the fingerprint's esophageal and fundal varix, and the histories' day record (vx). */
export const VARIX_KEYS: ReadonlySet<string> = new Set(['varix', 'gv', 'vx']);
/**
 * The word for a varix that is only the vein's own caliber (under the engine's "none" cut-off, fact varix.none): a tile, a chart's value, a table cell
 * and the words print "None", never the floor's 2.0 mm as a size (review 28 Nov, pattern 3; owner H2, 14 Dec 2026). The engine's own grade decides,
 * on the number as printed (2.46 prints 2.5 mm and is Small, never "None"). Null when the reading is a varix or is another reading.
 */
export const varixFloorWord = (key: string, v: number | null | undefined): string | null =>
  VARIX_KEYS.has(key) && typeof v === 'number' && Number.isFinite(v) && (varixGrade(v) as { label: string }).label === 'None' ? 'None' : null;

/** A spleen shorter than this (cm) is not there: the model's splenectomy leaves length 0 (engine.js splenic inflow "splenectomy"), and a header must not print "0.0 cm". */
const SPLEEN_GONE_CM = 0.5;
/**
 * The word a tile or a table cell prints where its reading is not a size at all: "None" for a varix that is only the vein's caliber, "Removed" for a spleen taken out (recs L5,
 * Gastric varices 12 read "SPLEEN 0.0 cm"). Null otherwise.
 */
export const absentWord = (key: string, v: number | null | undefined): string | null =>
  key === 'spleen' && typeof v === 'number' && Number.isFinite(v) && v < SPLEEN_GONE_CM ? 'Removed' : varixFloorWord(key, v);

/**
 * The same floor in running words (a slide's line, a figure label, the handout): "None" reads wrong after "now" or "to" ("which is obliterated, now None"),
 * so the sentence says what the floor means, a vein under the none cut-off. Tiles and table cells keep varixFloorWord.
 */
export const varixFloorRunning = (key: string, v: number | null | undefined): string | null =>
  varixFloorWord(key, v) ? `under ${VARIX_NONE_MM} mm` : null;

export type Sev = 'ok' | 'caution' | 'danger';

export const HVPG_CUTS = cuts.HVPG_CUTS as { amber: number; red: number; bleed: number };
/** Which stiffness context a state reads in (vascular: a liver with no sinusoidal scar; the HVPG says CSPH only where CSPH can be said). */
export const lsmContext = lsm.lsmContext as (f: Record<string, number>) => string;
export const hvpgSev = cuts.hvpgSev as (v: number) => Sev;
/** [short, long] words of the band: Normal, Mild, CSPH. */
export const hvpgWord = cuts.hvpgWord as (v: number, long?: boolean) => string;
/** The colour token that carries a band as TEXT (a step toward the card's text colour so it clears 4.5:1). */
export const INK_OF_SEV = cuts.INK_OF_SEV as Record<Sev, string>;
export const TOKEN_OF_SEV = cuts.TOKEN_OF_SEV as Record<Sev, string>;

// "Not measurable" (the engine decides it, metrics and fingerprints hvpgValid; src/engine/hv-flag.ts reads it), re-exported here with the other cut-off words.
export { NOT_MEASURABLE, NOT_MEASURABLE_WHY, HV_VALID_KEY, hvpgNotMeasurable, hvpgReason, hvpgCaveat } from '../engine/hv-flag.ts';
export { notMeasurableWhy, validityReading, readingNotMeasurable, HV_READINGS } from '../engine/hv-flag.ts';
export { stentedBy, hvpgBesideStent, PSG, psgAtTarget } from '../engine/hv-flag.ts';
export { hvpgGone, hvpgGoneWord, readingGone, readingGoneWord, goneKeys } from '../engine/hv-flag.ts';
export { EUS_VALID_KEY, eusValid, eusValue, eusNotMeasurable, eusReason, eusWhy, eusValidityReading } from '../engine/hv-flag.ts';
