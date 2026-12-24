// What a wedged balloon reads while a venovenous collateral drains the segment behind it. The pinned engine only refuses that reading (hv-flag.ts wedgeNotIsolated); its size is
// a published ratio applied to the model's own pressures: Ma 2020 (J Vasc Interv Radiol, PMID 33261743), severe shunts, mean HVPG 8.27 against a portal gradient of 23.45 mmHg.
import { tenthGap } from './hales/core/gap.js';

/** The share of the true wedged-to-free gradient that a severely leaking wedge still shows. */
export const LEAK_SHARE = 8.27 / 23.45;
/** The two readings of the leaking wedge, as a slide's words name them: {whvpLeak} and {hvpgLeak}. The free pressure does not change. */
export const LEAK_KEYS = ['whvpLeak', 'hvpgLeak'] as const;
export type LeakKey = (typeof LEAK_KEYS)[number];

type Rec = object | null | undefined;
const num = (r: Rec, k: string): number | null => { const v = (r as Record<string, unknown> | null | undefined)?.[k]; return typeof v === 'number' && Number.isFinite(v) ? v : null; };
/** Both readings from a state's own wedged and free pressures; empty where either is not known. */
export function leakReadings(r: Rec): Partial<Record<LeakKey, number>> {
  const w = num(r, 'whvp'), f = num(r, 'fhvp');
  if (w == null || f == null) return {};
  const whvpLeak = f + (w - f) * LEAK_SHARE;
  // (the gradient is the difference of the two pressures as printed, the engine's own rule for the HVPG: the words, the tracing and the figure's tag read one number)
  return { whvpLeak, hvpgLeak: (tenthGap as (hi: number, lo: number, raw: unknown) => number)(whvpLeak, f, whvpLeak - f) };
}
const ONE: Readonly<Record<LeakKey, true>> = { whvpLeak: true, hvpgLeak: true };
/** One reading as words print it: the state's own number, or the leaking wedge's worked out from it. */
export const readingOrLeak = (key: string, r: Rec): unknown => (r as Record<string, unknown> | null | undefined)?.[key] ?? (key in ONE ? leakReadings(r)[key as LeakKey] : undefined);
