// Whether the beat-by-beat card's strip has caught up with the numbers beside it. The card's header, brackets and tags print the slide's settled state (its pinned fingerprint, so they equal the
// tiles to the digit), while its strip is the model's own record, which is still easing from the slide before's patient for a few seconds and holds no past at all until the engine's history
// request returns. In that window the strip shows 17 and 3 mmHg against readouts of 20.1 and 4.1 (Resuscitating an acute variceal bleed 15), or only a short stub at the right edge (Gastric
// varices 4, Resuscitating 8). A capture waits on this, and the card does not call the strip done until it is: the numbers and the lines always come from the same state.
import type { BeatReadings } from './beat-frame.ts';

interface RecordLike { t: ArrayLike<number>; ch: Record<string, ArrayLike<number>> }

/** The span of the strip, the windows the means are taken over, and how far a line may sit from its reading. The short window is the one a steady state is read over; the long one is a whole
 *  breath (the model's breath is 4 s): a slide where breathing moves the pressure (Day 6) has a line that swings, so the mean of a half breath is not the reading the card prints and could
 *  never agree (15 s to the capture's deadline, 13 Dec, "1750 samples over 7 s, past asked, last answer landed"). A state that agrees over either window agrees. */
const WINDOWS_S = [2, 4], TOL_MM = 0.8, TOL_REL = 0.05;

const meanOver = (rec: RecordLike, key: string, t0: number, t1: number): number => {
  const v = rec.ch[key], n = rec.t.length;
  if (!v) return NaN;
  let s = 0, k = 0;
  for (let i = n - 1; i >= 0 && rec.t[i]! >= t0; i--) { if (rec.t[i]! <= t1 && Number.isFinite(v[i]!)) { s += v[i]!; k++; } }
  return k ? s / k : NaN;
};

/** True when the record holds the whole strip (`span` seconds) and its last seconds average to the pinned readings (the portal vein's line is left out when the slide hides it). */
export function beatAgrees(rec: RecordLike, pin: BeatReadings | null, span: number, noPv = false): boolean {
  const n = rec.t.length;
  if (!n) return false;
  const end = rec.t[n - 1]!;
  if (end - rec.t[0]! < span) return false;   // (the history has not come back: only a stub at the right edge)
  if (!pin) return true;
  const pairs: [string, number][] = [['whvp', pin.whvp], ['RHV', pin.fhvp], ...(noPv ? [] : [['CONF', pin.pv] as [string, number]])];
  return WINDOWS_S.some((w) => pairs.every(([k, want]) => {
    if (!Number.isFinite(want)) return true;
    const got = meanOver(rec, k, end - w, end);
    return Number.isFinite(got) && Math.abs(got - want) <= Math.max(TOL_MM, TOL_REL * Math.abs(want));
  }));
}

/** `facts`: the record's own account of its past, for the capture's log. */
type Card = { pin: () => BeatReadings | null; noPv: () => boolean; rec: RecordLike; span: number; facts?: () => string };
let mounted: Card | null = null;
/** A beat card on show registers itself here, and takes itself off on leaving (a leaving card never clears the one that came in), so a capture can ask. */
export function setBeatCard(c: Card, leaving = false): void { if (!leaving) mounted = c; else if (mounted === c) mounted = null; }
/** True while a beat card is on show and its strip has not caught up with its numbers. */
export const beatCardWaiting = (): boolean => !!mounted && !beatAgrees(mounted.rec, mounted.pin(), mounted.span, mounted.noPv());

/** What the strip's record says about itself while it waits (its samples, whether a past was asked for, what the engine answered): the capture's log names it. */
export const beatCardFacts = (): string => mounted?.facts?.() ?? '';
