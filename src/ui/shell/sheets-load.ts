// Everything that opens over the figure from the bars (the main menu, Settings, Search, History, the timeline chart, Why, the Treat card, the dialogs: ui/shell/Sheets.tsx, about 85 files and
// their styles) is a chunk of its own. A normal load draws the figure and the bars and has every one of these closed, so none of it is downloaded, parsed or run before the first picture;
// the shell mounts it (ui/shell/SheetsSlot.tsx) once the cover is up, or at once when something opens it first.
// Kept apart from Sheets.tsx so the shell asks for the chunk without importing the component.
import type { ComponentType } from 'react';
import { lazyPart } from '../../boot/lazy-part.ts';
import { ChunkError, chunkProblem, LAZY_WORDS } from '../../boot/lazy-retry.ts';
import { setAskSheets } from './store.ts';

export const sheetsPart = lazyPart<ComponentType>(() => import('./Sheets.tsx').then((m) => m.Sheets));
export const loadSheets = (): Promise<boolean> => sheetsPart.load();

// The door while the sheets are not in (the first open, 15 Dec: "if I open a menu as soon as the app loads, it doesn't open, and then never opens at all").
// A tap before the chunk is read in changes the state and shows nothing, for seconds while the page is busy booting. The person taps again, and that second
// tap CLOSED what the first had asked for, so the menu came up closed, or not at all, by the luck of the count. While the sheets are not in, a tap on an opener
// of what is already asked is the same ask again (and asks the chunk once more): it never closes it. The SheetsSlot says it stands (a page with no slot, as a
// node test is, has no door to keep).
let slotUp = false;
/** The slot stands and the sheets are not in: what is asked has nothing to show it yet. */
export const sheetsPending = (): boolean => slotUp && !sheetsPart.ready();
/** The sheets' slot is in the page (or has left it). */
export const slotStands = (on: boolean): void => { slotUp = on; };
setAskSheets(() => sheetsPending() && !!loadSheets());   // (the store's toggle asks the chunk again through this, and knows whether it did)
/** What the wait cue says it is preparing while a sheet is asked for and the sheets are not in. */
export const askedWord = (sheet: string | null): string => (sheet === 'menu' ? 'the menu' : sheet === 'settings' ? 'Settings' : 'this');

/** How long a sheet may stand asked for with the sheets not in before the cue gives way to words (a read that hangs neither arrives nor fails). */
export const SHEETS_STALL_MS = 15_000;
/** What went wrong with a sheets read: it failed (three tries) or it is still not in. */
export type SheetsFault = 'failed' | 'stalled';
export interface SheetsHoldDeps {
  load(): Promise<boolean>;
  after(fn: () => void, ms: number): unknown;
  cancel(h: unknown): void;
  onFault(why: SheetsFault): void;
  stallMs?: number;
}
/** A sheet is asked for and the sheets are not in: a failed read or a stall ends in words, never a cue for ever (17 Dec). Returns what stops the hold. */
export function holdSheets(d: SheetsHoldDeps): () => void {
  let over = false;
  const stall = d.after(() => { if (!over) { over = true; d.onFault('stalled'); } }, d.stallMs ?? SHEETS_STALL_MS);
  void d.load().then((ok) => { if (over) return; over = true; d.cancel(stall); if (!ok) d.onFault('failed'); });
  return () => { if (!over) { over = true; d.cancel(stall); } };
}
/** The note for a fault: the words and the one button. `gone`: a file is missing with the deploy, so the page may go to the newest build by itself; a slow read never does (review 24 Dec). */
export function sheetsFaultNote(why: SheetsFault, err: unknown, online: boolean): { text: string; again: boolean; gone: boolean } {
  if (why === 'stalled' && online) return { text: LAZY_WORDS.slow('The menu'), again: false, gone: false };
  const p = chunkProblem(err ?? new ChunkError('The sheets were not in after the wait', !online, false), { online }, 'The menu');
  return { text: p.text, again: !p.reload, gone: p.reload };
}
