// Copied from the 2D app at b3058ef3 (tool-hvpg.js, its pure parts; hvpg-proc.js SPAN and ORDER). Kept here since 28 Nov 2026: edit this file directly.
import { tenthGap } from '../../../../engine/hales/core/gap.js';
import { T } from '../../copied/hvpg-clock.copied.js';
/** The readings a card shows from a fingerprint (or the live metrics): the two pressures, and the HVPG as the difference of them as printed. */
export const levelsOf = (m) => (m && Number.isFinite(m.fhvp) && Number.isFinite(m.whvp) ? { fhvp: m.fhvp, whvp: m.whvp, hvpg: tenthGap(m.whvp, m.fhvp, m.hvpg) } : null);
/** The catheter steps a card can follow (a slide's cath). */
export const STEPS = ['free', 'wedge', 'result'];

export const KEYS = ['fhvp', 'whvp'];
export const READS = [['FHVP', 'Free pressure'], ['WHVP', 'Wedge pressure'], ['HVPG', 'Wedge minus free']];
export const NEXT_WORDS = ['Next: balloon up', 'Next: HVPG'];   // (what the next reading is, by the reading now on: none after the HVPG)
export const SPAN = { free: [T.free - 300, T.inflate - 80], wedge: [T.inflate, T.result - 1], result: [T.result, T.sum + 700] };
export const ORDER = ['free', 'wedge', 'result'];
