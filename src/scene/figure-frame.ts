// The one map between the figure's world units and the scene. Every organ and every vessel is placed by it, with no warp: a point of the original
// anatomy (x right, y down, 1400 x 1000, the confluence at 700, 556) is a point of the 3D plate (x right, y up, z toward the viewer), the patient's
// right on the viewer's left as in the original. Agreed with the artist thread (organs are extruded from the outlines by this same map).
export const ORIGIN_PLANE = { x: 700, y: 556 } as const;
export const UNITS_PER_SCENE = 300;   // world units in one scene unit

export const x3 = (x2: number): number => (x2 - ORIGIN_PLANE.x) / UNITS_PER_SCENE;
export const y3 = (y2: number): number => -(y2 - ORIGIN_PLANE.y) / UNITS_PER_SCENE;
export const xPlane = (x: number): number => x * UNITS_PER_SCENE + ORIGIN_PLANE.x;
export const yPlane = (y: number): number => -y * UNITS_PER_SCENE + ORIGIN_PLANE.y;
/** A length in figure units (a width in the figure's pixels at its scale 1) in scene units. */
export const len3 = (u: number): number => u / UNITS_PER_SCENE;

/** Depth. The figure draws the vessels in tiers, back to front (stage.js: TIER_BACK, TIER_ART, the translucent collaterals, TIER_NET, TIER_FRONT = the portal tree, TIER_OVER), so
 *  a crossing is over or under as in the original. In 3D the whole vascular tree lies in ONE plane through the organs, not in front of them (Mohammad, 20 Nov: "the portal veins, sinusoids and
 *  hepatic veins INSIDE the liver, then the vena cava, which is also going through the liver, and the heart, all in the same kind of Z plane"): the tiers are only 0.01 to 0.02
 *  apart, enough to keep a crossing over or under, and every one lies inside the organs it runs through once they are moved to ORGAN_Z (organs/z.ts: the liver is z -0.03 to 0.29,
 *  its back at the cava; the stomach, kidney and heart contain the band; the spleen's vein has its own end, vessels/network.ts). The 14 degree view turns a depth difference into a
 *  sideways shift, so the old 0.3 to 0.9 gaps between tiers (and the easing of a vessel from one to the next) were the zigzags; with 0.02 a jog is under one original unit. The cava and the
 *  renal vein are the lowest tier, the portal tree and the shunts in front of them; the kidney sits at the cava's depth (ORGAN_Z). */
export const TIER_Z = { back: -0.02, hv: -0.004, art: 0.0, mid: 0.01, net: 0.02, front: 0.035, over: 0.05, fwd: 0.2 } as const;
/** (`fwd`, the one tier outside the plane: the paraumbilical vein leaves the left portal branch and runs forward, toward the viewer and the umbilicus on the anterior wall, over the
 *  main portal vein and never through it: Mohammad, 20 Nov.) */
/** The plane's middle: where the cava, the right atrium and the hepatic veins meet. */
export const VESSEL_PLANE_Z = TIER_Z.net;
export type Tier = keyof typeof TIER_Z;

// THE ESOPHAGUS'S TOP FADE, ONE SOURCE (owner, 3 Dec 2026: "the scope's start from above is way too high; make it just as high as the esophagus when it fades so they appear together").
// esoFadeG: the figure is whole at figure y ESO_FADE_BASE[0] and gone at ESO_FADE_BASE[1], linear in y (public/anatomy/organ-art.json eso.fade; tests/eso-fade-source.test.ts pins the two together).
// organ-art.ts esoAttributes lays it on the organ, the scope's shaft (probes/scope.ts) fades by the same two heights, and placed-bounds.ts frames up to where a tenth is left.
export const ESO_FADE_BASE: readonly [number, number] = [40, -40];
/** How much of the esophagus shows at the original height y: the fade the organ wears (a straight ramp, 1 at ESO_FADE_BASE[0] and 0 at ESO_FADE_BASE[1]). */
export const esoFadeAt = (y: number): number => Math.min(1, Math.max(0, (y - ESO_FADE_BASE[1]) / (ESO_FADE_BASE[0] - ESO_FADE_BASE[1])));
