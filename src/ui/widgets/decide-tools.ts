// The What if card's sweeps (Fable cards review rec 36, owner 1 Dec 2026), as slide curve tools: pure, so node reads them. Each is a slide deck's own curve on the live
// patient with only the one setting moved
// and settled (the steps start from a snapshot of the patient, curve-pure curveSteps):
//  - the stent's diameter: the slide decks' stent-width curve, PPG and liver flow (decks/overlay/instruments.ts STENT_CURVE, shunts/wide, tips-complete/diameter);
//  - cirrhosis: HVPG across the cirrhosis slider in tenths, as the outflow and NCPH decks sweep it (there on a fresh healthy patient over a year; here on this patient as they stand).
import { INSTRUMENT_CARDS } from '../../decks/overlay/instruments.ts';

export const SWEEPS = [['stent', 'Stent diameter'], ['cirrhosis', 'Cirrhosis']] as const;
export type Sweep = (typeof SWEEPS)[number][0];

const STENT = INSTRUMENT_CARDS['tips-complete/liver']!;
const CIRRHOSIS = { kind: 'curve', param: 'cirrhosis', from: 0, to: 1, step: 0.1, lines: ['hvpg'] } as const;

/** The curve tool for a sweep on a patient's settings. With no stent in place the patient is no point of the stent curve (each point puts one in), so the curve marks no case (`ring: false`). */
export function sweepTool(sweep: Sweep, params: unknown): Record<string, unknown> {
  if (sweep === 'cirrhosis') return { ...CIRRHOSIS, lines: [...CIRRHOSIS.lines] };
  const on = !!(params as { tips?: { on?: boolean } } | null)?.tips?.on;
  return on ? { ...STENT } : { ...STENT, ring: false };
}
