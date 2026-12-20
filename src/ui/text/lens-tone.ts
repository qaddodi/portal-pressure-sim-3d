// The colour a lens's name wears in a slide's words ("colored by origin"): the figure key's own colour for that lens, from legend.ts, in the look on screen. It once came from the original table
// (words2d LENS_TONE_2D) and disagreed with the key: "pressure drop" green while the drop lens and its key are purple (review 4 Dec C-14). One source: the key.
import { legendFor } from '../../scene/lenses/legend.ts';
import type { LensId } from '../../scene/lenses/model.ts';
import type { LookId } from '../../looks/looks.ts';

/** The key's colour for a lens: the middle of its bar, or its first dot for a lens of categories; null for a lens with no key colour. */
export function lensTone(lens: string, look: LookId): string | null {
  try {
    const l = legendFor(lens as LensId, look);
    if (l.bar?.stops.length) return l.bar.stops[Math.floor(l.bar.stops.length / 2)]![0];
    return l.dots?.find((d) => d.colour)?.colour ?? null;
  } catch { return null; }
}
