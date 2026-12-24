// A slide's Doppler replay goes round its own record (model.ts makeTemplate), so its words are judged on that record's deepest reversal, not on what the loop's samples land on:
// constrictive pericarditis reverses by 1.2 cm/s against a cut of 1, and its hepatic vein changed word from loop to loop.
export interface Template { t0: number; L: number; pts: number[][]; mean: number; low: number; pm: number; hasPair: boolean; mk: number[]; live: number }

export const deepestOf = (pts: readonly number[][]): number => pts.reduce((a, q) => Math.min(a, q[1]!), Infinity);
/** The reading with the template's deepest sample in its reversal, its mean the slide's now (model.ts replayAt's scaling); as it is with no replay, or one whose swings are easing. */
export function withReplayLow<R extends { revMean: number }>(r: R | null, synth: { mean: number; amp: number } | null, tp: Template | null): R | null {
  if (r && synth && tp && synth.amp === 1) r.revMean = Math.min(r.revMean, Math.abs(tp.mean) > 2 ? tp.low * synth.mean / tp.mean : tp.low - tp.mean + synth.mean);
  return r;
}
