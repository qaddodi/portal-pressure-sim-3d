// Whether a slide prints a figure in the notes: a leaf of blocks.ts, so states.ts, timeline.ts and proc-steps.ts read it with no import cycle (docs/layers.md). Pure.
import type { Slide } from '../../../decks/schema.ts';
import { isExaggerated } from '../../../decks/exaggerated.ts';

/** Cards about people the figure is not (a paper's cohort, a forest plot): the figure behind them is the last patient, not theirs, so it does not print (14 Dec 2026, Mohammad:
 *  "a lot of those figures make no sense based on text"). A trial on the slide's own patient (`trial`, `trialpair`) keeps its figure. */
export const NO_PATIENT_TOOLS: readonly string[] = ['study', 'forest'];

/** A slide the room sees the figure on, and whose figure is about what the block says: one with a scene or a named shot, not a summary table, a centred panel over the faded figure,
 *  nor a card about other people's data (NO_PATIENT_TOOLS). */
export const showsFigure = (s: Slide): boolean =>
  !!(s.scene || s.shot) && !isExaggerated(s) && !s.table && !s.visual && !NO_PATIENT_TOOLS.includes(String((s.tool as { kind?: unknown } | undefined)?.kind ?? ''));
