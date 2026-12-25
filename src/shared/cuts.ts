// The pressure cut-offs and their words, from the engine's one table (never a second copy: HVPG and PPG amber over 5, red from 10).
import * as cuts from '../engine/hales/portal/pressure-cuts.js';
import { VARIX_NONE_MM, varixGrade } from '../engine/hales/portal/grades.js';
import * as lsm from '../engine/hales/portal/lsm-cuts.js';

/** The readings that are a varix's diameter in mm: the fingerprint's esophageal and fundal varix, and the histories' day record (vx). */
export const VARIX_KEYS: ReadonlySet<string> = new Set(['varix', 'gv', 'vx']);
/**
 * The word for a varix that is only the vein's own caliber (under the engine's "none" cut-off, fact varix.none): a tile, a chart's value, a table cell
 * and the words print "None", never the floor's 2.0 mm as a size (review 28 Nov, pattern 3; owner H2, 14 Dec 2026). The engine's own grade decides,
 * on the number as printed (2.46 prints 2.5 mm and is Small, never "None"). Null when the reading is a varix or is another reading.
 */
export const varixFloorWord = (key: string, v: number | null | undefined): string | null =>
  VARIX_KEYS.has(key) && typeof v === 'number' && Number.isFinite(v) && varixGrade(v).label === 'None' ? 'None' : null;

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

export const HVPG_CUTS: { readonly amber: number; readonly red: number; readonly bleed: number } = cuts.HVPG_CUTS;
/** Which stiffness context a state reads in (vascular: a liver with no sinusoidal scar; the HVPG says CSPH only where CSPH can be said). */
export const lsmContext: (f: Record<string, number>) => 'congested' | 'vascular' | null = lsm.lsmContext;
export const hvpgSev: (v: number) => Sev = cuts.hvpgSev;
/** [short, long] words of the band: Normal, Mild, CSPH. */
export const hvpgWord: (v: number, long?: boolean) => string = cuts.hvpgWord;

// "Not measurable" (the engine decides it, metrics and fingerprints hvpgValid; src/engine/hv-flag.ts reads it), re-exported here with the other cut-off words.
export { NOT_MEASURABLE, HV_VALID_KEY, hvpgNotMeasurable } from '../engine/hv-flag.ts';
export { readingNotMeasurable, HV_READINGS } from '../engine/hv-flag.ts';
export { stentedBy, hvpgBesideStent, PSG } from '../engine/hv-flag.ts';
export { hvpgGone, hvpgGoneWord, readingGone, readingGoneWord, goneKeys } from '../engine/hv-flag.ts';
export { EUS_VALID_KEY } from '../engine/hv-flag.ts';
