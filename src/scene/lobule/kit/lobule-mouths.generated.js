// @ts-check
// Where the vessels that join a disc seen end-on (the lobule's central vein, portal venule, arteriole, bile ductule) open its rim.
//
// The Tube draws such a disc's wall as an ink line all round, and none where a vessel joins it, so the vessel flows in (tube-cel-glsl.js celDisc, ringOpen reads the mask
// below). The mask is 72 bins of 5 degrees from -180, bin b is bit b % 24 of word b / 24 (a float holds 24 bits exactly), written to the disc's tube row (texel 3, xyz).
//
// 15 Nov 2026 (Mohammad: the central vein's boundary looked chipped, black ticks where each sinusoid's wall met it): the mask was made once, with the geometry, from the
// joining vessels' HEALTHY radii against the disc's healthy radius, and 2 degrees wider than the lumen. With the calibers moving (congestion widens the sinusoids two and a
// half times and the vein by two thirds) it opened the wall where no vessel came and closed it across the lumen where one did, and a 2 degree margin on a 5 degree bin left a
// stub of ink beside every mouth. It is now worked out from the radii the vessels are drawn with, each time they change (mouthWords), and its edge is the lumen's own edge.
//
// A site is { cx, cy, rim (the disc's healthy radius), list: [{ ang, oid }] }: where the disc is and, for each vessel that joins it, which way it arrives and which row it is.
/** @import { MouthTube, MouthJoin, MouthSite } from './kit-types.js' */

const N_SAMPLES = 64;   // (veins-mesh.js N_SAMPLES, copied)

export const MOUTH_BINS = 72;
// The vessels seen end-on, drawn as discs (F_RING): the central vein, the portal venule, the arteriole, the bile ductule and the tract's lymphatic (16 Nov 2026: drawn as a
// short tube, the lymphatic's disc took a tube's cel tones, lit on one half, a diagonal seam across it).
export const END_ON = new Set(['cv', 'pv', 'ha', 'bd', 'lv']);
/** The point on a disc's rim (centre c, radius r) toward p. A vessel that leaves a disc seen end-on starts there, never at its centre (16 Nov 2026, Mohammad: "the hepatic
 *  arteriole itself seems to be cropped, same for lymph"): the arteriole's twig ran from the disc's centre, and inside the disc's open mouth its body showed over the disc's fill,
 *  a flat cut across it; the lymphatics ran into the tract lymphatic's centre the same way. */
export function rimToward(/** @type {number[]} */ c, /** @type {number[]} */ p, /** @type {number} */ r) {
  const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1;
  return [c[0] + (dx / l) * r, c[1] + (dy / l) * r];   // alloc-rare: geometry built only on a stage-size change
}
const TAU = Math.PI * 2;

/** The disc's sites, from the lobule's geometry. t: the disc's tube; tubes, joins: the lobule's; rim: the disc's healthy radius (world units). null when nothing joins it. */
export function mouthSite(/** @type {MouthTube} */ t, /** @type {MouthTube[]} */ tubes, /** @type {MouthJoin[]} */ joins, /** @type {number} */ rim) {
  const a0 = t.pts[0], a1 = t.pts[t.pts.length - 1], cx = (a0[0] + a1[0]) / 2, cy = (a0[1] + a1[1]) / 2, list = [];
  for (const j of joins) {
    if (!j.members.includes(t.id)) continue;
    for (const oid of j.members) {
      if (oid === t.id) continue;
      let best = /** @type {number[] | null} */ (null), bd = Infinity;
      for (const p of tubes[oid].pts) { const d = Math.abs(Math.hypot(p[0] - cx, p[1] - cy) - rim * 1.5); if (d < bd) { bd = d; best = p; } }
      list.push({ ang: Math.atan2(/** @type {number[]} */ (best)[1] - cy, /** @type {number[]} */ (best)[0] - cx), oid });
    }
  }
  return list.length ? { cx, cy, rim, list } : null;
}

/** The sample of a joining vessel that lies at the disc's rim (the one whose distance from the disc's centre is nearest `rD`). */
export function rimSample(/** @type {number[][]} */ pts, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rD) {
  let k = 0, bd = Infinity;
  for (let i = 0; i < pts.length; i++) { const d = Math.abs(Math.hypot(pts[i][0] - cx, pts[i][1] - cy) - rD); if (d < bd) { bd = d; k = i; } }
  return Math.min(k, N_SAMPLES - 1);
}

/**
 * The mask words and the joining vessels' mean radius for a disc as drawn now. site: mouthSite's; rD: the disc's radius now; tubes: the lobule's; radiiOf(tube): that vessel's radii at its samples now.
 * words: [a, b, c], written in place (zeroed first). Each mouth is the arc the vessel's lumen takes across the rim: asin(r / rD) either side of its direction, no margin
 * (the vessel's own outline then ends where the disc's wall begins, and the two are one line). Returns the mean radius `jr` of the joining vessels at the rim.
 */
/** @param {MouthSite} site @param {number} rD @param {MouthTube[]} tubes @param {(t: MouthTube) => ArrayLike<number>} radiiOf @param {number[]} words */
export function mouthWords(site, rD, tubes, radiiOf, words) {
  words[0] = words[1] = words[2] = 0;
  let sum = 0;
  for (const m of site.list) {
    const o = tubes[m.oid], r = radiiOf(o)[rimSample(o.pts, site.cx, site.cy, rD)];
    sum += r;
    const half = Math.asin(Math.min(0.94, r / Math.max(rD, 1e-3)));
    for (let b = 0; b < MOUTH_BINS; b++) {
      const th = ((b + 0.5) / MOUTH_BINS - 0.5) * TAU;
      if (Math.abs(Math.atan2(Math.sin(th - m.ang), Math.cos(th - m.ang))) <= half) words[Math.floor(b / 24)] |= 1 << (b % 24);
    }
  }
  return sum / site.list.length;
}


/**
 * How far a sinusoid widens as it opens into the central vein (a share of its own radius): the lumen flares like a trumpet, so its wall runs into the vein's wall at a shallow
 * angle (a fillet), not a corner. d: the distance of the sample from the vein's wall, world units (negative inside the disc: the full flare); r: the vessel's unflared radius.
 * 1 + FLARE at the wall, 1 a few radii out (FLARE_LEN of them), eased so the walls stay smooth (a quadratic in the smoothstep: no kink where it starts).
 */
export const FLARE = 0.4, FLARE_LEN = 5;
export function flareAt(/** @type {number} */ d, /** @type {number} */ r) {
  const u = Math.min(1, Math.max(0, d / (FLARE_LEN * Math.max(r, 1e-3))));
  const s = 1 - u * u * (3 - 2 * u);
  return 1 + FLARE * s * s;
}

/**
 * The arteriole's twig: from the arteriole (A, seen end-on in the portal tract) into the first stretch of a periportal sinusoid at q, as a cubic that leaves A toward the lobule and
 * arrives running with the sinusoid's own flow (tq, the unit direction the sinusoid runs at q, portal to central) at MERGE_ANGLE to it from A's side, so it merges like a Y,
 * not a stick meeting a side wall (16 Nov 2026, Mohammad: "should be more elegant"). c: the lobule's centre. Returns u in 0..1 to [x, y].
 */
export const MERGE_ANGLE = 0.85;

/** The twig's radius along it (u 0..1): it leaves the arteriole at `r0` (a share of the disc's own) and tapers to its thread `base`, then opens to `rEnd` where it merges into the sinusoid. */
export function twigRadius(/** @type {number} */ base, /** @type {number} */ r0, /** @type {number} */ rEnd, /** @type {number} */ u) {
  const e = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  return base + (Math.max(r0, base) - base) * (1 - e(0, 0.5, u)) + (Math.max(rEnd, base) - base) * e(0.7, 1, u);
}

/** The sinusoids' width as a share of the healthy width at distance `rho` (of the lobule's radius) from its centre: 1 at the portal end, 1.3 at the central vein, smooth between. One curve of position, so
 *  every leg of a merge, which meets at one place, has the same width there (16 Nov 2026, Mohammad: "on the bifurcation a disconnect"). */
export const SIN_WIDEN = 0.3;
export function sinK(/** @type {number} */ rho) {
  const x = Math.min(1, Math.max(0, (rho - 0.07) / 0.88)), e = x * x * (3 - 2 * x);
  return 1 + SIN_WIDEN * (1 - e);
}
