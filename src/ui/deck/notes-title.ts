// The opening's title size, one rule for every sheet (owner, 15 Dec 2026: "make every page match on both paper sizes"). The title is set very large on one line where it fits, a step smaller for a
// longer one, and never shrunk to fit a measure. Which step it got used to be read off its length alone, against Letter's measure, so the same title was one line on the iPhone's sheet and two on
// Letter, and a Letter title that fit was two lines on A4 (a 22-letter title at 58 pt is 190 mm: wider than a Letter page's 186 mm). The step is now the largest at which the title fits ONE line
// in the sheet's own measure (the page's width inside its margins), on every paper; where none does, the smallest, which wraps to two lines. The sizes of each sheet are the one table below, read by
// the stylesheet (handout.ts) and by this rule, so they cannot part.
import { textMm } from './notes-advance.ts';

/** The steps of the title, largest first: the class on the opening (none, "long", "longer"), its size on a printed page and on the iPhone/iPad dialog's smaller sheet, pt, and its tracking, em. */
export const TITLE_STEPS = [
  { cls: '', pt: 58, dialogPt: 40, track: -0.037 },
  { cls: ' long', pt: 44, dialogPt: 32, track: -0.032 },
  { cls: ' longer', pt: 36, dialogPt: 27, track: -0.028 },
] as const;
/** The advances are those of the text face at its 14 pt cut; a display title is set at the face's large cut, which is this much narrower
 *  (measured over all 43 titles in Chromium, 15 Dec: 0.918 to 0.924). */
export const TITLE_OPSZ = 0.921;
/** A title counts as fitting only when it leaves this much of the measure over, mm: the estimate is good to about 2.5% (a capital runs a little wider than a lower-case letter does at the large cut),
 *  and a title that wrapped by a hair stood two lines tall on the iPhone sheet (Budd–Chiari, 171.8 mm in 170). */
export const FIT_ROOM_MM = 4;

/** How wide a title prints at a step, mm. */
export const titleMm = (title: string, step: (typeof TITLE_STEPS)[number], dialog: boolean): number => textMm(title, dialog ? step.dialogPt : step.pt, step.track) * TITLE_OPSZ;

/** The opening's size class for `title` on a sheet whose measure is `measureMm`: the largest step that fits one line, else the smallest. */
export function titleStep(title: string, measureMm: number, dialog: boolean): string {
  const fit = TITLE_STEPS.find((s) => titleMm(title, s, dialog) + FIT_ROOM_MM <= measureMm);
  return (fit ?? TITLE_STEPS[TITLE_STEPS.length - 1]!).cls;
}
