// What a card is drawn from while it moves (Plan 43 Part D). A card is fitted for the slide it was let in for: its ladder step (--pz-tk, --pz-dk, --pz-fit), its visual (the grid's `fill`, the `tabbed` name tab) and the
// signature that measures it again. The CardLayer used to hand every entry of a stack the NEW slide's values, so a card on its way out was re-spaced (its title changed size, its panel its padding, its height
// jumped) while it left, and the card coming in was fitted after it showed. Each entry now draws from its own snapshot, taken while it is the current card; only the current card takes the live values.
import type { CSSProperties } from 'react';

export interface FrameLive {
  /** the pair's steps, written on the card's box (--pz-tk on the words, --pz-dk and --pz-fit on the data card) */
  vars: CSSProperties | undefined;
  /** the visual panel's 2D visual (table, plane, ladders...) */
  visual: string | undefined;
  /** the signature that makes the card measure again */
  sig: string;
  /** a phone on its side whose table card still stood past its room after every step: its rows sit closer (`pz-tight`) */
  tight?: boolean;
  /** the height cap the instrument in this card sizes its picture against (DataCap): a leaving card keeps the one it was let in with, so a card sliding out never re-fits to the next slide's room */
  cap?: number;
}

/** The values a card draws with: the live ones while it is the current card, its own snapshot (the last it was current with) once it is leaving. A card with no snapshot yet takes the live ones. */
export function frameProps(current: boolean, live: FrameLive, snap: FrameLive | undefined): FrameLive {
  return current || !snap ? live : snap;
}

/** The classes of a words card (the panel's name tab, the six ladders' fill, a tight table's air), from the frame it was let in with.
 *  It takes the whole frame, so a field of it is never left off the call: `pz-tight` was never written for a table panel
 *  on any screen because the call stopped at `visual` (found 12 Dec, HVPG 17 at 440 x 736). */
export function wordsClasses(id: string, frame: Pick<FrameLive, 'visual' | 'tight'>, tabbed: boolean): string | undefined {
  const panel = id === 'visual';
  return [
    (id === 'check' || panel) && tabbed ? 'tabbed' : '',
    panel && frame.visual === 'ladders' ? 'fill' : '',
    panel && frame.tight ? 'pz-tight' : '',
  ].filter(Boolean).join(' ') || undefined;
}

/** Whether a table panel that still stands past its room after every step sheds its own air (`pz-tight`): on any screen, a table with no more pages to give.
 *  (It was a stacked screen's and a sideways phone's alone; TIPS candidacy 16 on a Mac stood 13.8 px past its panel with the rows already close, 12 Dec, reviewer on fd652199.) */
export const tightensTable = (a: { tooTall: boolean; tight: boolean; pages: number; cap: number; visual: string | undefined }): boolean =>
  a.tooTall && !a.tight && a.pages >= a.cap && a.visual === 'table';
