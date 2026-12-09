// "Then and now" (owner, 3 Dec; docs/approved/split-orbit.md): a split slide whose `split.with` names an earlier slide of its talk shows that slide's patient on the left. The patient is
// that slide's own recorded state, the one its cards print and the figure eased to when it was on show (decks/hp/calc.ts results), never typed and never worked out again.
import { useStates } from '../../decks/hp/calc.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import type { SplitSlide } from '../../decks/split-slides.ts';
import { recordedFrame, type RecordedState, type ThenPatient } from '../../scene/twin/twin.ts';

/** The index of a slide of a talk by its id (-1 when the talk has none). */
export const slideIndexOf = (deckId: string, slideId: string): number => copiedOf(deckId)?.slides.findIndex((s) => s.id === slideId) ?? -1;

const made = new WeakMap<object, ThenPatient>();
/** The earlier slide's patient as the twin shows it; null while its state is not in yet (or the talk has no such slide). */
export function thenPatient(deckId: string, slideId: string, results = useStates.getState().results[deckId]): ThenPatient | null {
  const i = slideIndexOf(deckId, slideId);
  const r = i >= 0 ? (results?.[i] as RecordedState | undefined) : undefined;
  if (!r) return null;
  // (one patient per record: a talk's sync asks again on every card that settles)
  const had = made.get(r);
  if (had) return had;
  const frame = recordedFrame(r);
  if (!frame) return null;
  const p: ThenPatient = { key: `${deckId}/${slideId}`, frame, params: r.params ?? null };
  made.set(r, p);
  return p;
}

/** What a split slide's left figure is: the healthy liver (null), the earlier slide's patient, or 'pending' while that state is still being worked out. */
export function splitThen(deckId: string | null | undefined, sp: SplitSlide): ThenPatient | null | 'pending' {
  if (!sp.with) return null;
  if (!deckId) return 'pending';
  return thenPatient(deckId, sp.with) ?? 'pending';
}
