// A reading's tile in the gallery's Readings section (readings-list.ts): the slide's own tile (cards/tiles-2d.ts), kept out of the boot (the store reads readings-list.ts at boot).
import { tileView, type Fp, type TileView } from '../cards/tiles-2d.ts';
import type { ReadingKey } from './readings-list.ts';

/** The reading's tile, as a slide draws it, with one change the mock carried: a third of a card cannot hold "111/59 (76)" at the tile's type, so the blood pressure tile leads with
 *  the mean and puts the two pressures on its word line ("111/59, normal"). Its numbers are the tile's own printed text, split, so the two never disagree. */
export function readingTile(k: ReadingKey, fp: Fp): TileView {
  const t = tileView(k, fp);
  const m = k === 'map' ? /^(\d+\/\d+) \((\d+)\)$/.exec(t.text) : null;
  if (!m) return t;
  return { ...t, name: 'Mean BP', short: null, text: m[2]!, word: t.word ? `${m[1]}, ${t.word.toLowerCase()}` : m[1]! };
}
