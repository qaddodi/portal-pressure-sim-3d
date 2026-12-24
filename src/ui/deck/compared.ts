// The stations a slide that compares with an earlier one names on the figure while their pressures differ (his pick, 23 Dec 2026: docs/approved/earlier-reading.md).
// A gradient is the difference of two pressures, so a slide about one names both; every comparison names the portal vein.
import type { CopiedSlide } from '../../decks/hp/types.ts';
import { changes } from '../../decks/hp/numbers.ts';
import { deltaOf } from '../cards/counts-from.ts';

const GRADIENT: Readonly<Record<string, readonly string[]>> = {
  hvpg: ['SIN_R', 'RHV'], hvpgFall: ['SIN_R', 'RHV'], whvp: ['SIN_R'], fhvp: ['RHV'], ppg: ['IVCS'], ivc: ['IVCS'], ra: ['RA'],
};
/** The lenses whose stations print a pressure (the rest print a flow, a speed or a saturation: only the portal vein's is named there). */
const PRESSURE = new Set(['pressure', 'origin', 'firstpass', 'direction', 'system']);

/** None on a slide whose card counts from no earlier slide (ui/cards/counts-from.ts deltaOf), and none under the Change lenses, whose labels print the change itself. */
export function comparedStations(s: CopiedSlide, i: number): string[] {
  const lens = s.lens ?? 'pressure';
  if (!deltaOf(s, i, changes as (x: CopiedSlide) => boolean) || lens === 'since' || lens === 'delta') return [];
  const key = Array.isArray(s.key) ? (s.key as string[]) : [];
  return [...new Set(['CONF', ...(PRESSURE.has(lens) ? key.flatMap((k) => GRADIENT[k] ?? []) : [])])];
}
