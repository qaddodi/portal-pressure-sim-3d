// Which earlier state a slide's change counts from: the one rule its tiles, its teaching card and the figure's labels share.
// A file of its own because the figure's labels are in the first download: the tiles' own model brings the charts with it.
import { stateBefore } from '../talk/flow-start.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';
import { changes } from '../../decks/hp/numbers.ts';
import type { Fp } from './tile-model.ts';

/** Which slide the tiles' change counts from (presenter-question.js deltaOf): the slide's own `delta`, else the slide before when this one changes the patient without bringing a new one. */
export const deltaOf = (s: CopiedSlide, i: number, changes: (s: CopiedSlide) => boolean): string | boolean | null => s.delta ?? (i > 0 && !s.preset && changes(s) ? true : null);

/** The state slide i counts from, the one its tiles say "from" under (its `delta`, else the slide before when it changes the patient: deltaOf); null for none. */
export function deltaFpAt(slides: readonly CopiedSlide[], results: readonly ({ fp: Fp; params?: unknown } | undefined)[] | undefined, i: number): Fp | null {
  const s = slides[i];
  return s ? refsOf(slides, results, i).ref(deltaOf(s, i, changes as (x: CopiedSlide) => boolean)) : null;
}

/** Each slide's own state, and the state a `delta` names. */
export function refsOf(slides: readonly CopiedSlide[], results: readonly ({ fp: Fp; params?: unknown } | undefined)[] | undefined, i: number) {
  let last = 0;
  const stateOf = slides.map((x, j) => (j === 0 || changes(x) ? (last = j) : last));
  const fpAt = (j: number): Fp | null => (j >= 0 ? results?.[stateOf[j]!]?.fp ?? null : null);
  const ref = (d: string | boolean | null): Fp | null => (d === true ? fpAt(stateBefore(stateOf, i)) : typeof d === 'string' ? fpAt(slides.findIndex((x) => x.id === d)) : null);
  return { stateOf, fpAt, ref };
}
