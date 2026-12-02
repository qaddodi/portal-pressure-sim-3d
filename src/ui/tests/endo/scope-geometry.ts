// The scope's one circle (Tests › Endoscopy, the slide card, the figure's lens: they are all `ScopeView`). Three things draw it and they must agree on where it is: the field's per-pixel shader
// (endo-under.ts: a square of device pixels, cut at a circle), the clip the balloon and the bleed
// are drawn inside, and the bezel ring drawn over both (frame.ts). Each used to keep its own numbers: the
// shader cut at 1.02 of its radius, which on a large scope stands past the ring's outer edge (R × 0.02 is more than the ring's 3 px half-width once R is over 150 px), so the pink showed outside the
// ring in a thin, hard-edged, un-smoothed band that came and went along the rim. Now the lumen's circle is this one function, the field is cut ON THE RING'S CENTRE LINE (the ring covers
// ± half its width of any rounding either way), and `tests/scope-rim.test.ts` pins that for every size and pixel ratio.

/** From the box's edge to the bezel's outer edge, CSS px (the 2D app's own 4). */
export const BEZEL_INSET = 4;
/** The bezel ring's width, CSS px: 7 on a light look; on a dark one it gives its outermost pixel to a hairline (`HAIRLINE`), so 6. */
export const RING_W = 7;
export const RING_W_DARK = 6;
/** The dark look's outer hairline, CSS px, drawn just outside the ring's body. */
export const HAIRLINE = 1;
/**
 * The field's cut, in units of its own radius: the lumen's own circle, which is the ring's centre line.
 * Never above 1 (the field must not stand past the ring) and never below it by more than the ring covers.
 */
export const FIELD_CUT = 1;
/** The most the field's square can sit off the lumen's circle, device px: the even-side rounding and the origin's rounding, half a pixel each, and the antialias's own half pixel. */
export const FIELD_SLACK_PX = 1.5;

export interface ScopeCircle {
  cx: number; cy: number;
  /** the lumen's radius = the ring's centre line, CSS px */
  R: number;
  /** the ring's width and its inner and outer edges (the hairline, when there is one, lies outside `outer`), CSS px */
  ringW: number; inner: number; outer: number;
  /** the farthest anything of the scope reaches from the centre, CSS px: never beyond the box's half */
  reach: number;
}

/** The scope's circle in a box of `size` CSS px: ring centred on the lumen's edge, the box's margin left for it. */
export function scopeCircle(size: number, dark: boolean): ScopeCircle {
  const R = size / 2 - BEZEL_INSET, ringW = dark ? RING_W_DARK : RING_W;
  const outer = R + ringW / 2;
  return { cx: size / 2, cy: size / 2, R, ringW, inner: R - ringW / 2, outer, reach: outer + (dark ? HAIRLINE : 0) };
}

/**
 * The field's square in a chart buffer of `pw` device px (CSS size `size`, so k = pw / size): an even side
 * (an odd one puts a row of pixels on the field's centre line, where the shader's axis is) and its origin.
 */
export function fieldBox(pw: number, size: number): { k: number; side: number; o: number } {
  const k = pw / Math.max(1, size);
  return { k, side: Math.max(2, 2 * Math.round((pw - 2 * BEZEL_INSET * k) / 2)), o: Math.round(BEZEL_INSET * k) };
}

/**
 * Where the field's cut circle stands against the ring, device px from the centre: the cut's radius (with the rounding's worst case either way) and the ring's body edges. The field is covered by
 * the ring where `cutMax <= ringOuter` and `cutMin >= ringInner`.
 */
export function fieldAgainstRing(pw: number, size: number, dark: boolean) {
  const { k, side, o } = fieldBox(pw, size), c = scopeCircle(size, dark);
  const cut = FIELD_CUT * side / 2, off = Math.hypot(o + side / 2 - pw / 2, o + side / 2 - pw / 2);   // (the field's centre against the box's, both axes)
  return { cutMin: cut - off - 0.5, cutMax: cut + off + 0.5, ringInner: c.inner * k, ringOuter: c.outer * k, hairlineOuter: c.reach * k };
}
