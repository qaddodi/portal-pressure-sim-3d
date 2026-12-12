// Tests opened from the keyboard or a screen reader: focus goes into the card (12 Dec 2026 outside review, M2).
// The opener is in the top bar and the card is a chunk that may not be in yet, so the ask is held here, outside both. It is asked only by an
// activation that is not a pointer's (a click with no pointer behind it, `detail` 0), only when the card is closed, and the card takes it when it
// opens;
// a card that is not open clears it, so a later opening by a slide or a tap never takes the focus.
let asked = false;
export const askTestsFocus = (): void => { asked = true; };
export const clearTestsFocus = (): void => { asked = false; };
/** True once when an ask is waiting; the card then moves focus to its active instrument's tab. */
export function takeTestsFocus(): boolean { const a = asked; asked = false; return a; }
