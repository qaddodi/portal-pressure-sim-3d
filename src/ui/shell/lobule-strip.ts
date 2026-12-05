// The dock strip's tile room, plain data so a test can read it.
export interface Scale { lo: number; hi: number }

/** Room for the tile's widest reading, in whole pixels: its whole digits and its own decimals, in tabular figures (one `ch` a digit), so a reading keeps its width as it changes and the play bar never grows (2D's tile-el.js `width`).
 *  The pressures keep two whole digits (16.9). */
export const roomFor = (decimals: number, whole = 2): string => `round(up, calc(${whole + decimals}ch${decimals ? ' + 0.26em' : ''}), 1px)`;
