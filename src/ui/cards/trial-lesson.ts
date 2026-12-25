// The words a trial question card says when its own line is empty: the trial's approved lesson (mock 45/65, 21 Dec). Pure.
import type { Deck, Slide } from '../../decks/schema.ts';
import { copiedSlideOf } from '../../decks/hp/copied-of.ts';
import { trialOf } from '../charts/trial/model.ts';

/** The approved lesson of the trial this slide's data card shows, or '' when the slide shows no trial or its lesson is not approved. */
export function lessonOf(deck: Deck | undefined, slide: Slide): string {
  const tool = copiedSlideOf(deck?.id, slide)?.tool as { kind?: string; id?: unknown } | undefined;
  if (tool?.kind !== 'trial') return '';
  const t = trialOf(tool.id) as { lesson?: string; lessonStatus?: string } | null;
  return t?.lessonStatus === 'approved' && t.lesson ? t.lesson : '';
}
