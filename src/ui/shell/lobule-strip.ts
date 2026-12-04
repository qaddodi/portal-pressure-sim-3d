// The dock's lobule strip's tiles (2D dock.js LOBULE_TILES), plain data so a test can read them.
export interface Scale { lo: number; hi: number }

/** On the Lobule and Sinusoid views the strip reads the lobule's own flows instead of HVPG and PPG (2D dock.js LOBULE_TILES; collapsed it keeps LOBULE_PRIMARY, the two key flows):
 *  through the sinusoids and in from the portal venule, each as a percentage of the healthy patient's. The words and cut-offs are 2D's. */
export const LOBULE_TILES = [
  { id: 'lz-sin', k: 'Sinusoids', title: 'Sinusoidal flow', scale: { lo: 0, hi: 150 }, ticks: [55, 75], reversible: false, whole: 3,
    sev: (v: number) => (v > 75 ? 'ok' : v > 55 ? 'caution' : 'danger'), word: (v: number) => (v > 75 ? 'Normal' : v > 55 ? 'Low' : 'Severe') },
  { id: 'lz-pv', k: 'Portal in', title: 'Portal inflow', scale: { lo: -60, hi: 150 }, ticks: [0, 50], reversible: true, whole: 3,
    sev: (v: number) => (v < -2 ? 'critical' : v < 50 ? 'danger' : v < 75 ? 'caution' : 'ok'), word: (v: number) => (v < -2 ? 'Reversed' : v < 50 ? 'Severe' : v < 75 ? 'Low' : 'Normal') },
] as const;

/** Room for the tile's widest reading, in whole pixels: its whole digits and its own decimals, in tabular figures (one `ch` a digit), so a reading keeps its width as it changes and the play bar never grows (2D's tile-el.js `width`).
 *  The pressures keep two whole digits (16.9); the lobule's flows three, as they run past 100 % and back below zero ("100", "-21": Mohammad, 4 Dec 2026, the pill grew as Sinusoids went 99 to 100). */
export const roomFor = (decimals: number, whole = 2): string => `round(up, calc(${whole + decimals}ch${decimals ? ' + 0.26em' : ''}), 1px)`;

/** The words after a lobule tile's %: what the flow is a share of, and, for a flow that can run backwards, that it does. */
export const unitWordsOf = (t: { reversible: boolean }, v: number | null): string => (t.reversible && v != null && v < -2 ? ' of healthy, reversed' : ' of healthy');
/** The longest words a tile can print, kept as its room from the first frame so the play bar never grows as a flow turns (Mohammad, 4 Dec 2026); none for a tile whose words never change. */
export const unitRoomOf = (t: { reversible: boolean }): string | undefined => (t.reversible ? unitWordsOf(t, -100) : undefined);
