// The caption under the lens: the varices' grade and an active bleed or the bands on them. Pure: the lens writes it when it changes.
import { bandsPlaced } from '../action/bands-on.ts';
type Frame = any;
export function captionOf(f: Frame): string {
  const vx = f?.metrics?.varix, bleed = !!(f?.bleed?.active && f.bleed.site === 'VAR'), bands = bandsPlaced(f?.bands);
  if (!vx?.present) return 'No varices';
  // (grade None with the varices present: banded flat, the bands still on the wall; the grade's word would read "None varices")
  if (vx.grade?.label === 'None') return bleed ? 'Banded varices · bleeding' : 'Banded varices';
  return `${vx.grade?.label || 'Large'} varices${bleed ? ' · bleeding' : bands ? ' · banded' : ''}`;
}

// ── where the caption's words stand in the lens (capture review 94f3447, item 6: "Large varices · bleeding" wrapped to three lines with a dangling "·" across the picture, Variceal bleed 15 and 16,
//    iPhone: the words were given a box 1.5 lens radii wide and let the browser break them anywhere) ──
// The caption is one line when it fits the lens's chord at its foot; else two lines, broken at the " · " (the dot goes, nothing dangles), each line standing as low as the circle lets it;
// in a lens squeezed small, the two lines wherever they fit inside it; only when they cannot, one line just under the lens. A line is never broken anywhere else and never runs past the disc's edge.
import { interWidth } from '../../scene/labels/inter-width.ts';

/** The caption's lines and where the top of the first stands from the lens's centre, px (`inside`: within the disc). */
export interface CapPlace { lines: string[]; top: number; inside: boolean }
/** How far a line keeps from the disc's edge, px (past the halo); the line height, in type sizes (base-overrides.css .pz-lens-cap); the old foot (the first line's top r − 34 from the centre). */
export const CAP_EDGE = 6, CAP_LINE = 1.25, CAP_FOOT = 34, CAP_UNDER = 10;
/** The highest the words may stand, in lens radii below the centre: they keep to the disc's foot and leave the middle (where the varices are) to the picture. */
export const CAP_HIGHEST = 0.3;

/** A line's half width with its halo, px. */
const halfOf = (t: string, px: number, halo: number) => interWidth(t, px, 600) / 2 + halo / 2;

/** Lays the caption in a lens of radius `r` at type size `px` with a letter halo `halo` px wide. */
export function placeCaption(cap: string, r: number, px: number, halo: number): CapPlace {
  const lh = px * CAP_LINE, R = r - CAP_EDGE, parts = cap.split(' · ');
  const tries = parts.length > 1 ? [[cap], [parts[0]!, parts.slice(1).join(' · ')]] : [[cap]];
  // (first at the foot (never above CAP_HIGHEST); then, in a lens squeezed small, the shortest lines anywhere they fit inside the disc: under the lens a teaching card can cover them)
  for (const floor of [CAP_HIGHEST * r, -R + lh]) {
    for (const lines of floor > 0 ? tries : tries.slice(-1)) {
      // (bottom line first: its box's bottom as low as the old foot and the chord allow; each line above stands on the one below, or higher where its own width needs it)
      let bottom = r - CAP_FOOT + lh * lines.length, ok = true;
      for (let i = lines.length - 1; i >= 0; i--) {
        const h = halfOf(lines[i]!, px, halo);
        if (h >= R) { ok = false; break; }
        bottom = Math.min(bottom, Math.sqrt(R * R - h * h));
        if (i) bottom -= lh;
      }
      const top = bottom - lh;
      if (ok && top >= floor) return { lines, top, inside: true };
    }
  }
  return { lines: [cap], top: r + CAP_UNDER, inside: false };
}
