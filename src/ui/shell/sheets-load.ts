// Everything that opens over the figure from the bars (the main menu, Settings, Search, History, the timeline chart, Why, the Treat card, the dialogs: ui/shell/Sheets.tsx, about 85 files and
// their styles) is a chunk of its own. A normal load draws the figure and the bars and has every one of these closed, so none of it is downloaded, parsed or run before the first picture;
// the shell mounts it (ui/shell/SheetsSlot.tsx) once the cover is up, or at once when something opens it first.
// Kept apart from Sheets.tsx so the shell asks for the chunk without importing the component.
import type { ComponentType } from 'react';
import { lazyPart } from '../../boot/lazy-part.ts';

export const sheetsPart = lazyPart<ComponentType>(() => import('./Sheets.tsx').then((m) => m.Sheets));
export const loadSheets = (): Promise<boolean> => sheetsPart.load();

// The door while the sheets are not in (the first open, 15 Dec: "if I open a menu as soon as the app loads, it doesn't open, and then never opens at all").
// A tap before the chunk is read in changes the state and shows nothing, for seconds while the page is busy booting. The person taps again, and that second
// tap CLOSED what the first had asked for, so the menu came up closed, or not at all, by the luck of the count. While the sheets are not in, a tap on an opener
// of what is already asked is the same ask again (and asks the chunk once more): it never closes it. The SheetsSlot says it stands (a page with no slot, as a
// node test is, has no door to keep).
let slotUp = false;
/** The sheets' slot is in the page (or has left it). */
export const slotStands = (on: boolean): void => { slotUp = on; };
/** The slot stands and the sheets are not in: what is asked has nothing to show it yet. */
export const sheetsPending = (): boolean => slotUp && !sheetsPart.ready();
/** What the wait cue says it is preparing while a sheet is asked for and the sheets are not in. */
export const askedWord = (sheet: string | null): string => (sheet === 'menu' ? 'the menu' : sheet === 'settings' ? 'Settings' : 'this');
