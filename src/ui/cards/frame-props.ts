// What a card is drawn from while it moves (Plan 43 Part D). A card is fitted for the slide it was let in for: its ladder step (--pz-tk, --pz-dk, --pz-fit), its visual (the grid's `fill`, the `tabbed` name tab) and the
// signature that measures it again. The CardLayer used to hand every entry of a stack the NEW slide's values, so a card on its way out was re-spaced (its title changed size, its panel its padding, its height
// jumped) while it left, and the card coming in was fitted after it showed. Each entry now draws from its own snapshot, taken while it is the current card; only the current card takes the live values.
import type { CSSProperties } from 'react';

export interface FrameLive {
  /** the pair's steps, written on the card's box (--pz-tk on the words, --pz-dk and --pz-fit on the data card) */
  vars: CSSProperties | undefined;
  /** the visual panel's visual (table, plane, ladders...) */
  visual: string | undefined;
  /** the signature that makes the card measure again */
  sig: string;
  /** a phone on its side whose table card still stood past its room after every step: its rows sit closer (`pz-tight`) */
  tight?: boolean;
  /** the height cap the instrument in this card sizes its picture against (DataCap): a leaving card keeps the one it was let in with, so a card sliding out never re-fits to the next slide's room */
  cap?: number;
  /** a question card standing over a data card that stayed up (`pz-over`): it keeps the pill's room at its foot, as the words card does */
  over?: boolean;
}

/** The values a card draws with: the live ones while it is the current card, its own snapshot (the last it was current with) once it is leaving. A card with no snapshot yet takes the live ones. */
export function frameProps(current: boolean, live: FrameLive, snap: FrameLive | undefined): FrameLive {
  return current || !snap ? live : snap;
}

/** The classes of a words card (the panel's name tab, the six ladders' fill, a tight table's air), from the frame it was let in with.
 *  It takes the whole frame, so a field of it is never left off the call: `pz-tight` was never written for a table panel
 *  on any screen because the call stopped at `visual` (found 12 Dec, HVPG 17 at 440 x 736). */
export function wordsClasses(id: string, frame: Pick<FrameLive, 'visual' | 'tight'> & Partial<Pick<FrameLive, 'vars' | 'over'>>, tabbed: boolean): string | undefined {
  const panel = id === 'visual', check = id === 'check';
  return [
    id === 'case' && frame.over ? 'pz-over' : '',
    check && (frame.vars as Record<string, unknown> | undefined)?.['--pz-big'] != null ? 'pz-big' : '',
    check && frame.visual === 'take' ? 'pz-take' : '',
    (id === 'check' || panel) && tabbed ? 'tabbed' : '',
    panel && frame.visual === 'ladders' ? 'fill' : '',
    panel && frame.tight ? 'pz-tight' : '',
  ].filter(Boolean).join(' ') || undefined;
}

/** Whether a table panel that still stands past its room after every step sheds its own air (`pz-tight`): on any screen, a table with no more pages to give.
 *  (It was a stacked screen's and a sideways phone's alone; TIPS candidacy 16 on a Mac stood 13.8 px past its panel with the rows already close, 12 Dec, reviewer on fd652199.) */
export const tightensTable = (a: { tooTall: boolean; tight: boolean; pages: number; cap: number; visual: string | undefined }): boolean =>
  a.tooTall && !a.tight && a.pages >= a.cap && a.visual === 'table';

/** The part of a card's signature that is a step of the DATA card's own: its slide's pages, the page shown, the screen, the pair's ladder step and its own fit.
 *  The signature (`wordsKey|pages|at|screen|lad|fitK|tight|wfitK`, CardLayer `sig`) also carries the WORDS card's own steps (`tight`, `wfitK`): a words card that zooms to its room
 *  is a step of the words, never of the instrument beside it. A kept data card (the same one carried across a cut slide's parts) that took them for its own was judged afresh
 *  the moment the next part's words had fitted, followed the plan made on the words' height from before the fit, and stood 354, then 290, then 347 px (NCPH 11 and 12,
 *  Pregnancy 5 and 6, 13 Dec, no-GPU run). Its lock key is this and nothing of the words'. Pure; tests/card-freeze.test.ts. */
export function dataStepOf(sig: string | undefined): string {
  const parts = (sig ?? '').split('|');
  return parts.slice(1, 6).join('|');
}

/** The signature that makes a slide's cards measure again, the one place it is written (CardLayer):
 *  the words' key, then the data card's steps (`dataStepOf` reads exactly these five), then the words' own. */
export const sigOf = (a: { wordsKey: string; pages: number; at: number; w: number; h: number; lad: number; fitK?: number; tight: boolean; wfitK?: number }): string =>
  `${a.wordsKey}|${a.pages}|${a.at}|${a.w}x${a.h}|${a.lad}|${a.fitK ?? ''}|${a.tight ? 't' : ''}|${a.wfitK ?? ''}`;
