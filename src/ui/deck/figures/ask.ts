// What a notes figure is asked for: the moment of a slide it is drawn at, the ask itself, and which slides show a figure at all. Its own file so blocks.ts (which builds the asks) and the
// threads that add to them (states.ts, timeline.ts, proc-steps.ts) read these without importing one another.
import type { Slide } from '../../../decks/schema.ts';
import { isExaggerated } from '../../../decks/exaggerated.ts';
import type { OtherCase } from './group.ts';

/** The two rests of a time-lapse the page can show without playing a day (decks/hp/lapse-view.ts LapseView). */
export type Rest = 'start' | 'end';

/** The moment of a slide a figure is drawn at: its end, a camera view (`n`), a slider put at `x`, a timeline's rest, or the end of a procedure's step (slider-stops.ts, timeline.ts, proc-steps.ts).
 *  Each thread that adds a kind says its own rules in its own file. */
export type Moment = { k: 'end' } | { k: 'view'; n: number } | { k: 'slider'; x: number; n: number; of: number } | { k: 'rest'; rest: Rest } | { k: 'step'; n: number; of: number };

export interface FigureAsk {
  /** the key the figure is kept under (figKey): the block's first slide id for its first figure, `<id>#2`, `<id>#3`... for the others */
  block: string;
  /** the block it prints in: its first slide's id (the notes place the figure under that block's title) */
  of: string;
  /** the slide whose state is drawn: the block's last card for the end, the slide's own for a view of it or its start */
  slide: string;
  /** the lens the figure is coloured by (its key prints under the figure), or null */
  lens: string | null;
  /** where in the slide it is drawn */
  at: Moment;
  /** a few plain words for a panel of a group (the view's name: "Portal tract"), or null where the view has none of its own */
  label: string | null;
  /** the figure is one of a slide's compare buttons' (states.ts): the button's place in the slide's row, its words, and whether it is the slide's own state (drawn as the slide ends; any
   *  other is pressed first) */
  button?: { k: number; of: number; label: string; own: boolean; other?: OtherCase };
  /** drawn in the wide frame (WIDE_FRAME): the view stretches across the page (WIDE_VIEWS), so the app frames it in a room as wide as it is,
   *  and it prints across the sheet (notes-wrap.ts WIDE_MARK) */
  wide?: true;
}

/** Cards about people the figure is not (a paper's own cohort, a trial's arms): the room keeps the last patient behind them, so on paper it would sit beside words not about that patient.
 *  A trial that follows the slide's own patient (`trial`, `trialpair`) keeps its figure (14 Dec 2026). */
export const NO_PATIENT_TOOLS: readonly string[] = ['study', 'forest'];

/** A slide the room sees the figure on, and whose figure is about what the block says: one with a scene or a named shot, not a summary table, a centred panel over the faded figure,
 *  nor a card about other people's data (NO_PATIENT_TOOLS). */
export const showsFigure = (s: Slide): boolean =>
  !!(s.scene || s.shot) && !isExaggerated(s) && !s.table && !s.visual && !NO_PATIENT_TOOLS.includes(String((s.tool as { kind?: unknown } | undefined)?.kind ?? ''));
