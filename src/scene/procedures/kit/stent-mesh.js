// @ts-check
// The stent as path data (pure: no DOM, no styles). stage-transitions.js meshPaths hands it the vessel's frame and wraps the strings in
// SVG paths; the overlays' GPU painter draws them like every other mark. Anchored at a = 0 (the end the stent is unrolled from, the portal
// end of a shunt), running A along the vessel, drawn k of the way (0 to 1).
/** The bare stretch of the TIPS stent, in drawn length: BARE_CM of the shunt's lenCm, at most `max` of it. */
export const BARE_CM = 2;
export const bareOf = (/** @type {number} */ drawn, /** @type {number} */ lenCm, max = 0.4) => drawn * Math.min(max, BARE_CM / (lenCm > 0 ? lenCm : 8));

// ---------------------------------------------------------------------------------------------------------------------------------
// The stent as a device (look T2, Mohammad 13 Nov 2026, from the Viatorr photos; mocks /mnt/project-files/tips-stent-mocks/clear/): a
// tube, not a strip. Every piece is placed on the cylinder (along it, a; round it, the angle th, seen at v = sin th across), so the
// rings bend away at the edges and the far half shows through. Covered stretch: a white ePTFE graft, white where the light falls and
// nearly clear on the shaded side (nested fills, one per light level), rounded zig-zag rings nested along it, ending along the last
// ring's crowns. Bare stretch: open cells (rings whose crowns touch), ending in round crowns. A gold band where the graft starts and a
// gold tab near the far end. All of it is paths for the overlays' GPU painter (fills and round-joined strokes), nothing per pixel on the CPU.

// ---------------------------------------------------------------------------------------------------------------------------------
// The stent in a CUT view (Mohammad, 17 Nov 2026, from the mock stent-tiles-three-ways.html: "the stent itself in the side view doesn't cover the lumen because it's a
// cut view and we only see the outside of the stent"). The tube is cut along its axis and the front half taken away, so what is left to see is the wall on each side:
// a thin cover band hugging the lumen over the covered stretch, the rings as a zig-zag running along each wall (crowns touching in the bare stretch's open cells), a gold
// mark where the cover starts. Nothing is drawn across the lumen, so its colour (velocity or pressure) and a narrowing of it (an end stenosis, a waist) show whole.
// The wall follows the lumen's edge, so a narrowing pinches the stent exactly as it pinches the lumen. Pure path data, like stentLookD, with the same piece names so the
// figure's looks serve both (the pieces a cut view has no use for are '').

/**
 * f(a, v): the lumen's edge at arc length a along the stent, v = +1 on one wall, -1 on the other (the same frame stentLookD takes: only its two edges are read).
 * A: the stent's length; bare: the open stretch from the start (A or more: all bare); opts: t the wall's thickness, step the zig-zag's period (both in the
 * frame's units), ampB / ampC how far the bare and covered rings reach in from their wall.
 * Returns { wall, backBare, backCov, frontBare, frontCov, glint, band, tab, graft: [] } (path data; '' where there is none): wall is the cover's two bands (filled), the
 * rest are strokes.
 * @param {{ t?: number, step?: number, ampB?: number, ampC?: number }} [opts]
 */
export function stentCutD(/** @type {(a: number, v: number) => number[]} */ f, /** @type {number} */ A, bare = A, opts = {}) {
  /** @type {{ wall: string, backBare: string, backCov: string, frontBare: string, frontCov: string, glint: string, band: string, tab: string, graft: [string, number][] }} */
  const out = { wall: '', backBare: '', backCov: '', frontBare: '', frontCov: '', glint: '', band: '', tab: '', graft: [] };
  if (!(A > 0.5)) return out;
  const ot = opts.t ?? 0, os = opts.step ?? 0, t = ot > 0 ? ot : 1.6, step = Math.max(2, os > 0 ? os : 6), ampB = opts.ampB ?? 3, ampC = opts.ampC ?? 2;
  const covered = bare > 0.5 && bare < A - 2 * step, SB = covered ? bare : A;
  const P = (/** @type {number[]} */ q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  // a point `off` outside the lumen's edge on wall v (outside: away from the other wall)
  const at = (/** @type {number} */ a, /** @type {number} */ v, /** @type {number} */ off) => {
    const p = f(a, v), q = f(a, -v), dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / l) * off, p[1] + (dy / l) * off];
  };
  // the open cells of the bare stretch: two zig-zags a half period apart along each wall, so the crowns touch and close the cells
  const zig = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ v, /** @type {number} */ off, /** @type {number} */ amp, /** @type {number} */ phase) => {
    let d = '', i = phase;
    for (let a = a0; a <= a1 + 1e-6; a += step / 2) d += (d ? ' L' : 'M') + P(at(Math.min(a, A), v, off - ((i++ & 1) ? amp : 0)));
    return d + ' ';
  };
  for (const v of [-1, 1]) {
    for (const ph of [0, 1]) out.frontBare += zig(0, SB, v, 0.4, ampB, ph);
    if (covered) out.frontCov += zig(SB, A, v, t, ampC, 0);
  }
  if (!covered) return out;
  // the cover: a band of thickness t outside each wall's lumen edge, from where it starts to the stent's end (sampled finely: an abrupt pinch stays abrupt)
  const n = Math.max(24, Math.min(400, Math.round((A - SB) / 1.5)));
  for (const v of [-1, 1]) {
    const inner = [], outer = [];
    for (let i = 0; i <= n; i++) { const a = SB + ((A - SB) * i) / n; inner.push(P(at(a, v, 0))); outer.push(P(at(a, v, t))); }
    out.wall += 'M' + inner.join(' L') + ' L' + outer.reverse().join(' L') + ' Z ';
  }
  // the gold mark where the cover starts: a short bar across each wall
  for (const v of [-1, 1]) out.band += `M${P(at(SB, v, -t))} L${P(at(SB, v, 2.2 * t))} `;
  return out;
}
