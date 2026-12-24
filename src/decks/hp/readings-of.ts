import type { Readings } from '../../ui/ui-store.ts';
import { validityReading, eusValidityReading, HV_VALID_KEY } from '../../engine/hv-flag.ts';
import { leakReadings } from '../../engine/wedge-leak.ts';
export { readingOrLeak } from '../../engine/wedge-leak.ts';

/** The readings a slide's words print: its state's numbers, else (until the state is in) the live figure's six headline ones. With them the engine's verdict on the HVPG (hvpgValid, a
 *  boolean the numbers-only map carries as 0: hv-flag.ts validityReading), so a word prints "Not measurable" where the engine says no catheter can take it. */
export const readingsOf = (fp: Readonly<Record<string, unknown>> | null | undefined, live: { whvp: number | null; fhvp: number | null; hvpg: number | null; ivc: number | null; ra: number | null; pv: number | null; hvBlocked?: boolean }): Readings =>
  (fp
    ? { ...numeric(fp), ...validityReading(fp), ...eusValidityReading(fp), ...leakReadings(fp) }
    : { whvp: live.whvp, fhvp: live.fhvp, hvpg: live.hvpg, ivc: live.ivc, ra: live.ra, pv: live.pv, [HV_VALID_KEY]: live.hvBlocked ? 0 : 1 });
const numeric = (fp: Readonly<Record<string, unknown>> | null | undefined): Readings => {
  const out: Readings = {};
  if (fp) for (const [k, v] of Object.entries(fp)) if (typeof v === 'number') out[k] = v;
  return out;
};
