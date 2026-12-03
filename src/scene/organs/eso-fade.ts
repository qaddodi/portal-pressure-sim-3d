// THE ESOPHAGUS'S TOP FADE, ONE SOURCE (owner, 3 Dec 2026: "the scope's start from above is way too high; make it just as high as the esophagus when it fades so they appear together").
// 2D's esoFadeG: the figure is whole at 2D y ESO_FADE_2D[0] and gone at ESO_FADE_2D[1], linear in y (public/anatomy/organ-art.json eso.fade; tests/eso-fade-source.test.ts pins the two together).
// organ-art.ts esoAttributes lays it on the organ, the scope's shaft (probes/scope.ts) fades by the same two heights, and placed-bounds.ts frames up to where a tenth is left.
export const ESO_FADE_2D: readonly [number, number] = [40, -40];
/** How much of the esophagus shows at 2D height y: the fade the organ wears (a straight ramp, 1 at ESO_FADE_2D[0] and 0 at ESO_FADE_2D[1]). */
export const esoFadeAt = (y: number): number => Math.min(1, Math.max(0, (y - ESO_FADE_2D[1]) / (ESO_FADE_2D[0] - ESO_FADE_2D[1])));
