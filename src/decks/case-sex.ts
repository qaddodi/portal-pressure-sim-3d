// A case's sex, as the slide that opens it records it (the field `sex`, laid on by decks/overlay/case-sex.ts; H5 item 18, owner 14 Dec 2026). A printed reference that differs
// by sex reads it: the hemoglobin's lower limit, 13 g/dL for a man and 12 for a woman (ui/deck/notes-labs.ts).
import type { Slide } from './schema.ts';

export type Sex = 'man' | 'woman';

/** The sex of the patient a slide shows: the nearest slide at or before it that records one (the case's opening slide), or null where no case has recorded one yet. */
export function sexAt(slides: readonly Pick<Slide, 'id' | 'sex'>[], slide: Pick<Slide, 'id'>): Sex | null {
  for (let i = slides.findIndex((s) => s.id === slide.id); i >= 0; i--) if (slides[i]!.sex) return slides[i]!.sex!;
  return null;
}
