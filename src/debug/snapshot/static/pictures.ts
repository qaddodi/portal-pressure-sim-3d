// Which pictures one slide of a talk has, shared by the audit's plan (capture-fast-plan.ts) and the static compiler (compile.ts) so the two never disagree. Pure.
// A slide's pictures are its beats (the case card, the slide, its added views) and, when it plays a procedure, one picture at the end of each of the procedure's steps:
// the figure frozen where the step's stop is, which is where a person's Next leaves it. The procedure plays on the first beat that shows the slide's words (the case card is
// not it), so the step pictures follow that beat's own picture.

/** A slide's procedure as the plan reads it: how many steps the card lists (the reading after the run counts), the beat they play on, and each step's title. */
export interface StopProc { steps: number; beat: number; titles: readonly string[] }
/** One picture: a beat, and the procedure step it stands at the end of (null: the beat as it opens). */
export interface Picture { beat: number; step: number | null }

/** The pictures of a slide in the order a person meets them. With `lastOnly` (a pick: the end state a person is left on) the slide's last beat is taken, with the procedure's steps beside it:
 *  after it when they play on that beat, before it when they play on an earlier one (a step picture is of its own beat, so it is never dropped from a picked slide). */
export function picturesOf(beats: number, proc: StopProc | null, lastOnly: boolean): Picture[] {
  const out: Picture[] = [], steps = proc && proc.steps > 0 ? proc : null;
  const first = lastOnly ? beats - 1 : 0;
  const walk = (beat: number): void => { for (let k = 0; k < steps!.steps; k++) out.push({ beat, step: k }); };
  if (steps && steps.beat < first) walk(steps.beat);
  for (let beat = first; beat < beats; beat++) {
    out.push({ beat, step: null });
    if (steps && steps.beat === beat) walk(beat);
  }
  return out;
}

/** The key of a picture in a run: the talk, the stop, the beat and the step (`p1` is the first step). */
export const pictureKey = (deck: string, stop: number, beat: number, step: number | null): string => `${deck}/${stop}/${beat}${step === null ? '' : `/p${step + 1}`}`;
