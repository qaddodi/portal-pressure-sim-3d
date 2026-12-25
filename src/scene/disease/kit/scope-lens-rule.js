// @ts-check
// The scope view on the figure (mock C1, Mohammad 6 Nov 2026: "C1 is perfect"): which slides get it, the ring's shapes on the varices,
// the tap that opens it and where its lens opens. Plain numbers only, no DOM: the unit tests load it in Node. scope-lens.js lays the lens,
// stage-clamps.js draws the ring with the figure's marks (on the GPU, in world units, so it moves with every zoom, pan and view change as
// the bands on the same esophagus do).

// The ring sits on the varix columns of the lower esophagus (C1a runs up the wall here, anatomy.js), its centre about 38 units above the
// tear (SITES.varix 797, 232; the bleed leaves it at 805, 244, blood.js bleedShapesInto), so its lowest point stays 21 units clear of the
// tear and the stream that runs from it to the right and down (owner, 6 Nov 2026: "the circle is actually covering the bleed").
export const RING = { x: 798, y: 206, r: 17 };

/** @typedef {{ l: number; t: number; r: number; b: number }} Box */
/** @typedef {{ x: number; y: number; r: number }} Circle */

// The scope badge on the ring's upper-right edge.
export const BADGE_A = -0.75;
export const BADGE_R = 6;
export const badgeAt = () => ({ x: RING.x + RING.r * Math.cos(BADGE_A), y: RING.y + RING.r * Math.sin(BADGE_A) });
// The bleed's own patch (world units): the tear, and the stream down into the stomach. The lens never opens over it.
export const BLEED_BOX = { l: 796, t: 236, r: 878, b: 330 };
// The cameras that frame the lower esophagus.
export const VARIX_CAMS = new Set(['varices', 'bleed', 'gej', 'fundus']);

/** @typedef {{ edges?: string[] }} ScopeMark */
/** @typedef {{ scopeLens?: boolean | null; visual?: unknown; table?: unknown; tool?: { kind?: string } | null; cam?: unknown;
 *   labels?: readonly unknown[] | null; calipers?: readonly unknown[] | null; mark?: ScopeMark | ScopeMark[] | null; lapse?: unknown; ramp?: unknown; days?: unknown }} ScopeSlide */

/** Whether slide s shows the scope ring: an author's `scopeLens: true | false` decides; otherwise any slide framed on the varices or naming
 *  them (its labels, calipers or marked edges), unless its card already shows the scope (tool kind 'scope') or it is a visual or a table. */
export function scopeLensFor(/** @type {ScopeSlide | null | undefined} */ s) {
  if (!s || s.visual || s.table) return false;
  if (s.scopeLens === false) return false;
  if (s.tool?.kind === 'scope') return false;
  if (s.scopeLens === true) return true;
  const cam = s.cam;
  if (typeof cam === 'string' && VARIX_CAMS.has(cam)) return true;
  if (Array.isArray(cam) && cam.length === 4 && cam[0] <= RING.x && cam[2] >= RING.x && cam[1] <= RING.y && cam[3] >= RING.y) return true;
  if ((s.labels || []).includes('VAR')) return true;
  if ((s.calipers || []).includes('varix')) return true;
  const marks = Array.isArray(s.mark) ? s.mark : s.mark ? [s.mark] : [];
  return marks.some((m) => (m.edges || []).some((e) => e === 'C1a' || e === 'C1b'));
}

/** Whether slide s is one where the varices grow or change as it plays (a time-lapse, a ramp, days passing): its
 *  ring stands from the first frame, whether or not they are yet the size the model calls present, so the lens can be opened at any time and shows
 *  them as they come. (Other slides keep the ring for a patient who has varices.) */
export const scopeGrows = (/** @type {ScopeSlide | null | undefined} */ s) => !!(s && (s.lapse || s.ramp || s.days));

/** Whether a tap at (px, py) (screen px) is on the ring: inside it or on its badge, with a finger's margin (a ring drawn small at a far zoom
 *  still takes a 44 px tap). ring: { x, y, r, bx, by, br } on screen. */
export function ringHit(/** @type {number} */ px, /** @type {number} */ py, /** @type {(Circle & { bx: number; by: number; br: number }) | null | undefined} */ ring) {
  if (!ring) return false;
  const reach = Math.max(ring.r + 8, 22);
  if (Math.hypot(px - ring.x, py - ring.y) <= reach) return true;
  return Math.hypot(px - ring.bx, py - ring.by) <= Math.max(ring.br + 8, 22);
}

// (The sizes tried in turn, and the gap between the ring and its lens, screen px. `fixed`: an open lens keeps its size: only its place is looked for.)
const SHRINK = [1, 0.85, 0.7, 0.6], FULL = [1], GAP = 34;
export { GAP as LENS_GAP };
const circleRect = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {Box} */ q) => {
  const cx = Math.max(q.l, Math.min(x, q.r)), cy = Math.max(q.t, Math.min(y, q.b)); return Math.hypot(x - cx, y - cy) < r;
};
const overlap = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {Box} */ q) => {
  const w = Math.max(0, Math.min(x + r, q.r) - Math.max(x - r, q.l)), h = Math.max(0, Math.min(y + r, q.b) - Math.max(y - r, q.t)); return w * h;
};
// The directions the lens tries, in turn: up and right first (open black beside the esophagus), then right, up, left, below.
const DIRS = [-40, 0, -75, -140, 180, 35, 140, 90].map((d) => (d * Math.PI) / 180);
// (The nearer gaps and the tilts, in turn, that are tried before a spot that covers a card is taken; the gap never under 14 px so the cone to the ring stays.)
const NEAR_GAPS = [34, 26, 18, 14];
const TILTS = [0, 4, -4, 8, -8, 12, -12, 18, -18, 25, -25, 35, -35].map((d) => (d * Math.PI) / 180);
// Whether a lens of radius R at (x, y) is on the stage and 6 px clear of every rectangle.
const spotFree = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ R, /** @type {Box} */ bounds, /** @type {readonly Box[]} */ avoid, /** @type {number} */ M) =>
  x - R >= bounds.l + M && x + R <= bounds.r - M && y - R >= bounds.t + M && y + R <= bounds.b - M
  && !avoid.some((q) => circleRect(x, y, R + 6, q));

/**
 * Where the lens opens (screen px, the stage's own corner as 0, 0): { x, y, r } of the lens, the nearest free spot beside the ring.
 * ring: { x, y, r } on screen; bounds: { l, t, r, b } it must stay inside; avoid: rectangles it must not cover (the cards, the bar, the
 * bleed); size: the lens radius wanted. It tries each direction at the full size, then smaller (down to 60%); with no free spot at all it
 * takes the one that covers least (a phone held upright, where the cards leave a strip).
 */
export function placeLens(/** @type {Circle} */ ring, /** @type {Box} */ bounds, /** @type {readonly Box[]} */ avoid, /** @type {number} */ size, fixed = false) {
  const M = 10, gap = GAP;
  let best = /** @type {Circle | null} */ (null), bestCost = Infinity;
  // Review 13 Dec (Varices 8 at 440 x 736: the lens ended 2 px off the words card): in a strip the height of the lens only a narrow band of
  // spots is clear, and the eight directions at one gap miss it. At each size, before it shrinks, it tries each direction tilted a few
  // degrees either way and at a nearer gap, so it stands clear at the largest size any spot beside the ring allows. The set directions win.
  for (const k of fixed ? FULL : SHRINK) {
    const R = Math.round(size * k);
    for (const g of NEAR_GAPS) for (const tilt of TILTS) for (const a of DIRS) {
      const t = a + tilt, D = ring.r + R + g, x = ring.x + D * Math.cos(t), y = ring.y + D * Math.sin(t);
      if (spotFree(x, y, R, bounds, avoid, M)) return { x: Math.round(x), y: Math.round(y), r: R };
    }
  }
  for (const k of fixed ? FULL : SHRINK) {
    const R = Math.round(size * k);
    for (const a of DIRS) {
      const D = ring.r + R + gap, x = ring.x + D * Math.cos(a), y = ring.y + D * Math.sin(a);
      const inside = x - R >= bounds.l + M && x + R <= bounds.r - M && y - R >= bounds.t + M && y + R <= bounds.b - M;
      const hits = avoid.filter((q) => circleRect(x, y, R + 6, q));
      if (inside && !hits.length) return { x: Math.round(x), y: Math.round(y), r: R };
      // (Cost of a spot that does not fit: what it covers, and how far it runs off the stage.)
      const off = Math.max(0, bounds.l + M - (x - R)) + Math.max(0, x + R - (bounds.r - M)) + Math.max(0, bounds.t + M - (y - R)) + Math.max(0, y + R - (bounds.b - M));
      const cost = avoid.reduce((c, q) => c + overlap(x, y, R, q), 0) + off * R * 4 + (1 - k) * 1000;
      if (cost < bestCost) { bestCost = cost; best = { x: Math.round(x), y: Math.round(y), r: R }; }
    }
  }
  if (best) {   // (kept on the stage)
    best.x = Math.min(Math.max(best.x, bounds.l + M + best.r), bounds.r - M - best.r);
    best.y = Math.min(Math.max(best.y, bounds.t + M + best.r), bounds.b - M - best.r);
  }
  return best;
}

/** Whether a lens of radius R centred at (x, y) stands inside the bounds and clear of every rectangle (the test placeLens makes of a spot,
 *  asked of a lens that has moved with its ring: it keeps its place while it fits). */
export function lensFits(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ R, /** @type {Box} */ bounds, /** @type {readonly Box[]} */ avoid) {
  const M = 10;
  if (!(x - R >= bounds.l + M && x + R <= bounds.r - M && y - R >= bounds.t + M && y + R <= bounds.b - M)) return false;
  for (let i = 0; i < avoid.length; i++) if (circleRect(x, y, R + 6, avoid[i])) return false;
  return true;
}

/** The cone from the ring to the lens: the two outer tangents of the two circles, [x0, y0, x1, y1] each (ring end, lens end), or null when
 *  one circle holds the other. */
export function coneLines(/** @type {Circle} */ a, /** @type {Circle} */ b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  if (d <= Math.abs(a.r - b.r) + 1) return null;
  const base = Math.atan2(dy, dx), phi = Math.acos((a.r - b.r) / d);
  return [1, -1].map((s) => { const t = base + s * phi; return [a.x + a.r * Math.cos(t), a.y + a.r * Math.sin(t), b.x + b.r * Math.cos(t), b.y + b.r * Math.sin(t)]; });
}

/** Where the lens's centre stands for a ring at (ring.x, ring.y) of radius ring.r: the same direction (a.ux, a.uy) from the ring and the same
 *  gap (a.gap) past its edge, the lens's own radius a.R unchanged, so a ring that is carried, zoomed or pinched takes its lens with it and
 *  they never overlap. Written into `o`. */
export function lensCentre(/** @type {{ x: number; y: number }} */ o, /** @type {Circle} */ ring, /** @type {{ ux: number; uy: number; R: number; gap: number }} */ a) {
  const D = ring.r + a.R + a.gap;
  o.x = ring.x + a.ux * D; o.y = ring.y + a.uy * D;
  return o;
}
