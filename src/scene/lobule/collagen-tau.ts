// The collagen layer's arrival times (Plan 25b; strand by strand since Mohammad's pick of 30 Nov 2026, "D Reach and thicken"): for every pixel of the layer, when (at what growth p of
// its channel) the collagen appears there. Computed, not painted, from the very bundles the painter draws
// (collagen-paint.ts strandSets), so it is exact and the same every time. One RGBA texel per pixel: R the septa's arrival, G the portal tracts', B the central vein's (growth.ts: 255
// never); A is whole, so an upload never premultiplies the times away.
// Each bundle grows from its anchor along its path: its strands (the painter's fibres) are launched one after another, so the tip is a few strands and the bundle thickens behind
// them; each pixel arrives with the strand nearest to it, when that strand's head reaches it.
//   septa    the hex bridges grow from both tracts and meet in the middle; the portal-central bridges creep from the tract to the vein; the spurs come last; inside a rope the middle bundles lead
//   tracts   the bundles of the rings grow from the core outward; no pixel arrives before the old front (collagen-edge.ts: the cleared home disc under a tract, field.ts, still covers it)
//   vein     the rings grow outward from the lumen's edge
import { bandFibreCount, bandFibreInto, bandGeomInto, fibHash } from './from2d/lobule-paint.generated.js';
import { strandSets } from './collagen-paint.ts';
import type { CollagenShape } from './collagen-paint.ts';
import { EDGE_PLATE_PX, TRACT_FRONT_K, TRACT_RT_PX } from './collagen-edge.ts';
import { TAU_LO, TAU_MAX, TAU_SPAN } from './growth.ts';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** The squared pre-test's margin (far above any rounding of hypot against a square root). */
const OUT_MARGIN = 1 + 1e-6;
/** A bundle's own share of its channel's growth (the rest is the order the bundles start in), and how far its strands' heads are ahead of the pixel they have just reached. */
export const STRAND_SPAN = 0.5, STRAND_TIP = 0.07, RING_SPAN = 0.2, RING_ORDER = 0.3, RING_RADIAL = 0.35;
/** Two bundles whose depth at a pixel (d / half) differs by less than this are tied there: the earlier arrival shows (Mohammad, 23 Nov: the black speckle at the portal corner). */
const TIE = 0.12;
/** The share of a bundle's reach (d / half) that is its painted body (the painter's densest pass is 1 / 2.1 of the faint outer one). */
const BODY = 1 / 2.1;
/** The inverse of smoothstep: the x whose smoothstep is y. */
const unsmooth = (y: number): number => 0.5 - Math.sin(Math.asin(1 - 2 * clamp(y, 0, 1)) / 3);
/** The growth (growth.ts p) at which the old tract front, the disc round a corner, reaches r plate px: strands never come before it. */
const oldFrontP = (r: number): number => Math.max(TAU_LO, TAU_LO + (TAU_SPAN / TAU_MAX) * ((r / (TRACT_FRONT_K * TRACT_RT_PX) - 0.8) / 0.9));

/** The layer's texels as RGBA bytes, row 0 at the top of the canvas (world y = -box), n x n pixels over world [-box, box]. `cvIn` is the vein's wall radius in world px (the vein's
 *  bundles are drawn at it). */
export function collagenTau(G: CollagenShape, cvIn: number, n: number, box: number): Uint8Array {
  const out = new Uint8Array(n * n * 4);
  for (let k = 0; k < n * n; k++) { out[4 * k] = 255; out[4 * k + 1] = 255; out[4 * k + 2] = 255; out[4 * k + 3] = 255; }   // (never; A whole)
  const sc = n / (2 * box), toPx = (v: number): number => (v + box) * sc, pxPerWorld = EDGE_PLATE_PX / (2 * box);
  // (how far inside its bundle the pixel is, d / half, of the bundle that holds it; and that bundle's arrival)
  const hit = [0, 1, 2].map(() => new Uint8Array(n * n)), best = [0, 1, 2].map(() => new Float32Array(n * n).fill(Infinity)), first = [0, 1, 2].map(() => new Float32Array(n * n).fill(Infinity));
  const g = { P: new Float64Array(54), N: new Float64Array(54), Wd: new Float64Array(27), n: 26, L0: 1 };
  const FB: { off: number; fp: number; wav: number; iA: number; iB: number; lw: number; deep: boolean } = { off: 0, fp: 0, wav: 0, iA: 0, iB: 0, lw: 0, deep: false };
  for (const set of strandSets(G, true, cvIn)) {
    const ca = Math.cos(set.angle), sa = Math.sin(set.angle), bs = best[set.ch]!, fs = first[set.ch]!, ht = hit[set.ch]!;
    // (the rings' radial reach, from their centre: a round front reads smooth, so half of a ring bundle's time is how far out its pixel lies)
    let rIn = Infinity, rOut = 0;
    if (set.ch !== 0) for (const b of set.list) {
      bandGeomInto(g, b.A, b.B, b.o, b.o.path);
      for (let i = 0; i <= 26; i++) { const r = Math.hypot(g.P[2 * i]!, g.P[2 * i + 1]!); rIn = Math.min(rIn, r); rOut = Math.max(rOut, r); }
    }
    for (const b of set.list) {
      bandGeomInto(g, b.A, b.B, b.o, b.o.path);
      const P = new Float64Array(54), N = new Float64Array(54), Wd = g.Wd;
      for (let i = 0; i <= 26; i++) {   // (into the world: the tract's frame is turned and moved)
        P[2 * i] = set.x + ca * g.P[2 * i]! - sa * g.P[2 * i + 1]!; P[2 * i + 1] = set.y + sa * g.P[2 * i]! + ca * g.P[2 * i + 1]!;
        N[2 * i] = ca * g.N[2 * i]! - sa * g.N[2 * i + 1]!; N[2 * i + 1] = sa * g.N[2 * i]! + ca * g.N[2 * i + 1]!;
      }
      // (the strands: the painter's own fibres, launched in a random order across the bundle's width; a bundle with none has one, down its middle)
      const nf = Math.max(1, bandFibreCount(b.o.w)), offs: number[] = [], hs: number[] = [];
      for (let f = 0; f < nf; f++) { bandFibreInto(FB, b.o.seed, f, b.o.w, 26); offs.push(bandFibreCount(b.o.w) ? FB.off : 0); hs.push(fibHash(b.o.seed * 101 + f * 13)); }
      const order = hs.map((h, f) => ({ h, f })).sort((x, y) => x.h - y.h), start: number[] = new Array(nf);
      // (the tracts' and the vein's rings are round, so their strands stagger less: a smoother growing edge)
      const sp = set.ch === 0 ? STRAND_SPAN : RING_SPAN; order.forEach((o, r) => { start[o.f] = sp * r / nf; }); const spans = sp;
      for (let i = 0; i < g.n; i++) {
        const ax = P[2 * i]!, ay = P[2 * i + 1]!, bx = P[2 * i + 2]!, by = P[2 * i + 3]!, wmax = 2.1 * Math.max(Wd[i]!, Wd[i + 1]!, 0.5);
        const x0 = Math.max(0, Math.floor(toPx(Math.min(ax, bx) - wmax))), x1 = Math.min(n - 1, Math.ceil(toPx(Math.max(ax, bx) + wmax)));
        const y0 = Math.max(0, Math.floor(toPx(Math.min(ay, by) - wmax))), y1 = Math.min(n - 1, Math.ceil(toPx(Math.max(ay, by) + wmax)));
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const wx = (x + 0.5) / sc - box, wy = (y + 0.5) / sc - box;
          const t = clamp(((wx - ax) * dx + (wy - ay) * dy) / L2, 0, 1), ex = ax + t * dx - wx, ey = ay + t * dy - wy;
          const wd = Wd[i]! + (Wd[i + 1]! - Wd[i]!) * t, half = 2.1 * Math.max(0.5, wd);
          // (most of a segment's box lies outside its band: those pixels are dropped on the squared distance, with a margin, before the exact test below; the
          //  times are the same to the byte, about half the work gone: the freeze after load, 1 Dec)
          if (ex * ex + ey * ey > half * half * OUT_MARGIN) continue;
          const d = Math.hypot(ex, ey), k = y * n + x;
          if (d > half) continue;
          const nd = d / half, body = nd <= BODY;
          if (!body && (ht[k] || nd > bs[k]! + TIE)) continue;   // (a pixel under a bundle's body is only ever judged against other bodies)
          // the strand nearest this pixel across the bundle, and where along its path the pixel lies from the anchor
          const nx = N[2 * i]! + (N[2 * i + 2]! - N[2 * i]!) * t,
            ny = N[2 * i + 1]! + (N[2 * i + 3]! - N[2 * i + 1]!) * t,
            lat = ((wx - (ax + t * dx)) * nx + (wy - (ay + t * dy)) * ny) / Math.max(0.5, wd);
          let f = 0, bd = Infinity; for (let q = 0; q < nf; q++) { const e = Math.abs(lat - offs[q]!); if (e < bd) { bd = e; f = q; } }
          const u = (i + t) / g.n, dist = b.two ? Math.min(u, 1 - u) * 2 : u;
          const pr = clamp((dist + STRAND_TIP) / (1 + 2 * STRAND_TIP), 0, 1), local = start[f]! + (1 - spans) * unsmooth(pr);
          // (0 to 1: the channel's growth, as a share of its whole)
          const qw = set.ch === 0 ? 1 - STRAND_SPAN : RING_ORDER, grow0 = qw * b.q + (1 - qw) * local,
            grow = set.ch === 0 ? grow0 : (1 - RING_RADIAL) * grow0 + RING_RADIAL * clamp((Math.hypot(wx - set.x, wy - set.y) - rIn) / Math.max(1e-6, rOut - rIn), 0, 1);
          let p = TAU_LO + TAU_SPAN * grow;
          if (set.ch === 1) p = Math.max(p, oldFrontP(Math.hypot(wx - set.x, wy - set.y) * pxPerWorld));
          // (under bodies the EARLIEST strand shows: a pixel where two bundles cross takes the first to reach it, so there is no stipple where they overlap)
          if (body) { if (ht[k] && p >= fs[k]!) continue; ht[k] = 1; }
          // (the faint outer passes: the bundle the pixel is most inside wins; where two are about as deep the earlier)
          else { if (nd >= bs[k]! - TIE && p >= fs[k]!) continue; if (nd < bs[k]!) bs[k] = nd; }
          fs[k] = p; out[4 * k + set.ch] = Math.round(p * 254);
        }
      }
    }
  }
  return out;
}

/** The rows reversed (canvas order, top first, to texture order, bottom first): what a flipY = false texture reads. */
export function flipRows(a: Uint8Array, n: number): Uint8Array {
  const out = new Uint8Array(a.length), row = n * 4;
  for (let y = 0; y < n; y++) out.set(a.subarray(y * row, (y + 1) * row), (n - 1 - y) * row);
  return out;
}
