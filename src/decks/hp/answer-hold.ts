// The answer is kept back while the question is up (owner, 2 Dec 2026: predict, then answer). A slide that asks (decks/schema.ts asksFirst) has two beats: its question, then its own
// words, data and state. The figure used to take the slide's own state at the stop, whatever the beat, so the answer (the 6 mm stent, the DIPS, the anticoagulation, the drug) was on the
// figure behind the question. Now, on the question's beat, the figure holds where the answer starts from, and eases to the slide's own state when the answer is shown.
//   'before'   the slide has no patient of its own (no `preset`): the slide before's state, where the talk stood when the question was asked
//   'patient'  the slide opens a patient (`preset`): that patient as it starts, with none of the slide's changes (params, action, days) laid on
//   null       nothing is kept back: the beat is not a question's, or the slide is the talk's first with no patient of its own, or it plays a time-lapse or a procedure from its own
//              earlier state (link.ts opens those on the state before already, `opensBefore`, `lapseStart`)
import { asksFirst, type Slide } from '../schema.ts';
import { snapsOf } from './calc.ts';

export type Hold = 'before' | 'patient' | null;

/** The fields of a built-in deck's copied slide the rule reads. */
export interface HoldSlide { preset?: string | null; presetDays?: number | null; procedure?: unknown; lapse?: unknown }

/** What the figure holds on this beat. `words`: the card the position shows ('case' on a question's beat). `i`: the slide's index in its deck. */
export function holdOf(slide: Pick<Slide, 'caseQ' | 'question' | 'interact'>, copied: HoldSlide | undefined, words: string, i: number): Hold {
  if (words !== 'case' || !asksFirst(slide) || !copied) return null;
  if (copied.lapse || copied.procedure) return null;
  if (copied.preset) return 'patient';
  return i > 0 ? 'before' : null;
}

const patients = new Map<string, Promise<unknown>>();
const ready = new Map<string, unknown>();

/** A patient as it starts (second engine, off screen, kept): undefined until it is in (`again` runs once when it arrives), null if it could not be made (the slide's own state stands in). */
export function patientStart(preset: string, days: number | null | undefined, again: () => void): unknown {
  const key = `${preset}|${days ?? ''}`;
  if (ready.has(key)) return ready.get(key);
  if (!patients.has(key)) {
    patients.set(key, snapsOf([{ preset, ...(days != null ? { presetDays: days } : {}) }]).then((r) => { ready.set(key, r[0]?.snap ?? null); }, () => { ready.set(key, null); }));
  }
  void patients.get(key)!.then(again);
  return undefined;
}
