// Which picture of the snapshot plan a notes figure is taken at (snap-walk.ts): the slide's end, or one of its camera views. Pure, so node judges it.
import type { FigureAsk } from './blocks.ts';

/** The picture a figure of `slide` is taken at: its end (`endOf`), or one of the slide's camera views,
 *  the end's picture moved to the beat that view is on (a card in front of the slide, its case or its
 *  question, is a beat of its own). `target` makes the output id of a beat. Pure. */
export function itemFor<T extends { slideId: string; stop: number; beat: number; step: number | null; stepsOf: number; id: string; lapse?: 'start' | 'end' }>(
  items: readonly T[], a: Pick<FigureAsk, 'slide' | 'at'>, front: number, target: (stop: number, beat: number) => string,
): T | null {
  // (a procedure's step: the audit's picture at the end of that step, taken once the step had landed on its stop and the readings had settled)
  if (a.at.k === 'step') {
    const n = a.at.n;
    return items.find((it) => it.slideId === a.slide && it.step === n) ?? null;
  }
  const end = endOf(items, a.slide);
  // (a timeline's day 0: the slide's picture at the rest the days begin from, its own output id; the days done are the plain picture, which a time-lapse slide's plan already has at its end:
  //  capture-fast-plan.ts lapseStartOf)
  if (end && a.at.k === 'rest') return a.at.rest === 'start' ? { ...end, lapse: 'start', id: `${end.id.slice(0, 57)}-start` } : end;
  if (!end || a.at.k !== 'view') return end;
  const beat = front + a.at.n;
  return { ...end, beat, step: null, stepsOf: 0, id: target(end.stop, beat) };
}

/** The stop and beat a figure is taken at: the last picture the capture would take of the slide's stop (its last beat, or the end of its procedure's last step). Pure. */
export function endOf<T extends { slideId: string; stop: number }>(items: readonly T[], slide: string): T | null {
  let out: T | null = null;
  for (const it of items) if (it.slideId === slide) out = it;
  return out;
}
