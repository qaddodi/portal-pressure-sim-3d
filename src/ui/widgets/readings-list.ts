// The gallery's Readings section (owner's pick, 1 Dec 2026 3:14 PM, "1. yes", mock 6-readings-grid.png; docs/approved/widget-cards.md): every reading of the patient on screen as the slide's
// own tile, by group, live; a reading pinned stands on its own at the top of the Mac's left column, three tiles to one card's width (two on a phone, where the section is browse only).
// Pure and light (the store reads it at boot): the list and the rule that pins, so node judges them; reading-tile.ts gives each its tile, ReadingsUi.tsx draws them.

/** The readings, by group: Readouts' three groups and its bedside row, with the stiffness and blood numbers the slides tile (each one a tile of its own in tiles-2d.ts). */
export const READING_GROUPS = [
  ['Pressure', ['hvpg', 'ppg', 'pv', 'rpp', 'ra']],
  ['Flow', ['pvFlow', 'liver', 'shunt']],
  ['Consequences', ['varix', 'asc', 'spleen', 'plt']],
  ['Stiffness', ['lsm', 'ssm']],
  ['Bedside', ['map', 'hr', 'co', 'salb']],
] as const;
export type ReadingKey = (typeof READING_GROUPS)[number][1][number];
export const READING_KEYS: readonly ReadingKey[] = READING_GROUPS.flatMap(([, ks]) => ks);
export const isReading = (k: unknown): k is ReadingKey => typeof k === 'string' && (READING_KEYS as readonly string[]).includes(k);

/** The most readings the left column holds: two rows of three, as well as the cards (the mock he picked); on a screen under 1000 px tall one row, so the cards keep their room
 *  (Fable rec 28, 1 Dec: two rows took about 312 px of a 780 px column at 1440 x 900). */
export const MAX_READINGS = 6;
export const maxReadings = (vh: number): number => (vh < 1000 ? 3 : MAX_READINGS);
/** Tiles to one card's width: three on a Mac, two on a phone (owner, 1 Dec 3:03 PM). */
export const tilesAcross = (phone: boolean): number => (phone ? 2 : 3);

/** Pin a reading, or take it off when it is pinned; with the column full, a new one waits (the list says so) rather than pushing one out unseen. */
export function toggleReading(pinned: readonly ReadingKey[], k: ReadingKey, max = MAX_READINGS): ReadingKey[] {
  if (pinned.includes(k)) return pinned.filter((x) => x !== k);
  return pinned.length >= max ? [...pinned] : [...pinned, k];
}
