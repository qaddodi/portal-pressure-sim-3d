// The detail governor's notches (detail-governor.ts drop), as the costs each one cuts, least seen first (review 19 Dec, B-1): the governor had one lever, the pixel ratio, and a 3x
// iPhone has two rungs of it, so a figure bound by vertices or passes had nowhere to go. One shared state: every figure on the page, its organ map and its multisampled target read it.

/** What the notches taken off cut now: `coarse` every organ with two levels at its coarse one, `mapDiv` the organ map's size (the figure's over this), `samples` the most
 *  multisamples, `ratioDrop` the rungs of the pixel-ratio ladder (quality.ts figureDpr). */
export interface DetailCuts { coarse: boolean; mapDiv: number; samples: number; ratioDrop: number }

/** The notches before the pixel ratio, in the order they are taken: the coarse levels (each about a pixel at the fit), the organ map at a quarter (a soft effect), 2x MSAA. */
export const NOTCHES = ['coarse', 'map', 'msaa'] as const;
export const FULL: Readonly<DetailCuts> = { coarse: false, mapDiv: 2, samples: 4, ratioDrop: 0 };

/** The cuts for `drop` notches. */
export function cutsFor(drop: number): DetailCuts {
  const d = Math.max(0, Math.round(drop)), n = NOTCHES.length;
  return { coarse: d >= 1, mapDiv: d >= 2 ? 4 : 2, samples: d >= 3 ? 2 : 4, ratioDrop: Math.max(0, d - n) };
}

/** The most notches worth taking on a screen whose chosen ratio has `rungsBelow` rungs under it: a notch past those would change nothing. */
export const maxDrop = (rungsBelow: number): number => NOTCHES.length + Math.max(0, rungsBelow);

/** The cuts in force (Stage sets them at rest; the layers read them as they draw). */
export const DETAIL_CUTS: DetailCuts = { ...FULL };
export function setDetailCuts(c: DetailCuts): boolean {
  if (c.coarse === DETAIL_CUTS.coarse && c.mapDiv === DETAIL_CUTS.mapDiv && c.samples === DETAIL_CUTS.samples && c.ratioDrop === DETAIL_CUTS.ratioDrop) return false;
  Object.assign(DETAIL_CUTS, c);
  return true;
}

/** ?perf's words for the cuts in force. */
export function cutsWords(c: DetailCuts): string {
  const on = [c.coarse && 'organs at their coarse level', c.mapDiv > 2 && `organ map at 1/${c.mapDiv}`, c.samples < FULL.samples && `MSAA ${c.samples}x`,
    c.ratioDrop > 0 && `pixel ratio ${c.ratioDrop} rung${c.ratioDrop === 1 ? '' : 's'} down`].filter(Boolean);
  return on.length ? `detail governor: ${on.join(', ')}` : 'detail governor: full detail';
}
