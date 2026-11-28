// Copied from the 2D app at b3058ef3 (dock-sheet.js stops and sheetHeight). Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
/** The stops of a sheet, as shares of the room (2D dock-sheet.js sheetBehaviour): every screen, the phone upright over the thumb dock, an upright tablet. Half is the one before the last. */
export const SIZES = [0.32, 0.56, 0.9];
export const THUMB = [0.62, 1];
export const TABLET = [0.45, 0.62];
/** The height a sheet is given at one of its stops, as a CSS value (pure, tests/sheet-height.test.js). stops: the shares of the room, half: the index of Half, area: the px those shares are of, room: the thumb room
 *  in px (0: none, the stops are shares of the screen), need: the height of the sheet's words (Infinity: not asked), page: a page is open in it (Treat's Changes on a phone, treat-page.js). A sheet is at least
 *  as tall as its words need up to its Full (18 Nov 2026, the tester at 390 px: it stood at Half with 726 px of words and 270 px of room), and Full while a page stands. */
export function sheetHeight({ size, half, stops, room, area, need, page }: { size: number; half: number; stops: readonly number[]; room: number; area: number; need: number; page?: boolean }) {
  const last = stops[stops.length - 1], halfPx = stops[half] * area, fullPx = last * area;
  if (page && size === half) return room ? `${Math.round(last * room)}px` : `${Math.round(last * 100)}%`;
  if (need < halfPx) return `${Math.ceil(need)}px`;
  if (need !== Infinity && size === half) return `${Math.ceil(Math.min(need, fullPx))}px`;
  return room ? `${Math.round(stops[size] * room)}px` : `${Math.round(stops[size] * 100)}%`;
}
