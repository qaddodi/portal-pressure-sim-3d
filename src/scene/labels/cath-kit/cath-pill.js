// @ts-check
// Where the HVPG catheter's two readings (the free pressure at the tip, the wedged pressure ahead of it) stand round their points
// (pure, no DOM). Each reading is a pill with a pointer to its point, above the point (pointer down) or below it (pointer up), and
// may slide sideways while its pointer stays on the point. Both are placed together so neither sits on a card, the top sheet, the
// stage's edges or the other reading (his ask, 1 Nov 2026: "the callouts appear under the cards, the HVPG measuring too").
// A reading keeps its side and offset while they stay clear, so nothing moves without a reason; the caller eases any move.

/** @import { Box, Pill, PillSide, PillsAsk } from './kit-types.js' */

export const PILL_GAP = 18;   // (the pointer's reach: the pill's near edge stands this far from its point, app.css .cath-label)

// The area two boxes share (the second grown by `pad` all round), the boxes as their four edges: nothing is built to ask.
/** @param {number} ax0 @param {number} ay0 @param {number} ax1 @param {number} ay1 @param {number} bx0 @param {number} by0 @param {number} bx1 @param {number} by1 @param {number} pad */
const overlapOf = (ax0, ay0, ax1, ay1, bx0, by0, bx1, by1, pad) => Math.max(0, Math.min(ax1, bx1 + pad) - Math.max(ax0, bx0 - pad)) * Math.max(0, Math.min(ay1, by1 + pad) - Math.max(ay0, by0 - pad));

// A reading names its own point and no other: the other reading's point stands at least OWN_MARGIN px further from its words than its own does, or is not level with them.
// Two readings a few px apart along one vein (the tip and the point ahead, a wedged catheter in close-up) let each slide sideways until its words stood level with the OTHER
// point: "WHVP" beside the tip's ring and "FHVP" beside the point ahead, on the iPhone only (capture 94f3447 item 12, Lobule 12; the leaders end at the vein's wall, so
// nothing else says which is which).
export const OWN_MARGIN = 16;
/** @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number} px @param {number} py */
const gapTo = (x0, y0, x1, y1, px, py) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));
/** Whether a reading's box stands unmistakably at its own point (px, py) and not at the other's (qx, qy): clearly nearer its own, or else the other point not level with its words (words
 *  read as the name of
 *  what stands beside them; above or below two points side by side, the free reading over and the wedged one under, is the readings' own order and stays). */
/** @type {(x0: number, y0: number, x1: number, y1: number, px: number, py: number, qx: number, qy: number) => boolean} */
export const namesOwn = (x0, y0, x1, y1, px, py, qx, qy) => gapTo(x0, y0, x1, y1, qx, qy) >= gapTo(x0, y0, x1, y1, px, py) + OWN_MARGIN || qy < y0 - LEVEL_AIR || qy > y1 + LEVEL_AIR;
const LEVEL_AIR = 6;

// What the placement works in, kept between calls (it runs from the stage's frame): every side and offset a reading can take, per
// reading, as its box, what it covers (hit) and its cost. Two readings are placed together; a third is never looked at.
const SPAN = 8, PER = 2 * (1 + 2 * SPAN), NONE = /** @type {Box[]} */ ([]);   // (the offsets 0, then -s and +s for s = 1…SPAN, on each of two sides)
const OX0 = new Float64Array(2 * PER), OY0 = new Float64Array(2 * PER), OX1 = new Float64Array(2 * PER), OY1 = new Float64Array(2 * PER);
const OHIT = new Float64Array(2 * PER), OC = new Float64Array(2 * PER), ODX = new Float64Array(2 * PER);
const OAB = /** @type {boolean[]} */ (new Array(2 * PER).fill(true));   // (the side as the caller named it: `prefer` is kept as it came)
/** @type {number[]} */
const CLEAR = [];                           // (pillsClear's boxes, four edges to a reading, grown in place)

/**
 * pills: [{ x, y, w, h, prefer: true (above) | false (below), was: { above, dx } | null }] in stage px.
 * W: the stage width; top, lim: the free band's top and bottom (the top sheet's and the bottom card's edges);
 * blockers: the cards' rects. Writes { above, dx } for each pill into outs[i] (an object each, kept by the caller: a pill's own `was`
 * will do, it is read before anything is written) and returns how many: none for no pills, one for one, two for two or more.
 */
export function placePillsInto(/** @type {PillsAsk} */ { pills, W, top, lim, blockers = NONE }, /** @type {PillSide[]} */ outs) {
  const n = Math.min(pills.length, 2);
  for (let i = 0; i < n; i++) {
    const p = pills[i], reach = Math.max(0, Math.min(0.4 * p.w, p.w / 2 - 28)), base = i * PER;
    let o = base;
    for (let side = 0; side < 2; side++) {
      const above = side === 0 ? p.prefer : !p.prefer;
      for (let s = 0; s <= SPAN; s++) {
        for (let q = 0, nq = s ? 2 : 1; q < nq; q++, o++) {
          const sg = s ? (q ? 1 : -1) : 1, dx = sg * reach * s / 8;
          const x0 = p.x + dx - p.w / 2, y0 = above ? p.y - PILL_GAP - p.h : p.y + PILL_GAP, x1 = x0 + p.w, y1 = y0 + p.h;
          // Off the free band or the stage's sides counts as covered, as heavily as a card.
          const off = Math.max(0, top - y0) + Math.max(0, y1 - lim) + Math.max(0, 8 - x0) + Math.max(0, x1 - (W - 8));
          let hit = off * p.w;
          for (const r of blockers) hit += overlapOf(x0, y0, x1, y1, r.x0, r.y0, r.x1, r.y1, 6);
          // Cost: anything covered first; then leaving the side and offset it has (no move without a reason); then its preferred side, near centre.
          const kept = p.was ? (p.was.above === above ? 0 : 40) + Math.abs(p.was.dx - dx) * 3 : 0;   // (a placed reading moves least: the new one makes the room)
          OX0[o] = x0; OY0[o] = y0; OX1[o] = x1; OY1[o] = y1; OHIT[o] = hit; ODX[o] = dx; OAB[o] = above;
          OC[o] = (above === p.prefer ? 0 : 20) + Math.abs(dx) * 0.3 + kept;
        }
      }
    }
  }
  if (!n) return 0;
  if (n === 1) {
    let m = 0;
    for (let j = 1; j < PER; j++) if (OHIT[j] * 1e3 + OC[j] < OHIT[m] * 1e3 + OC[m]) m = j;
    outs[0].above = OAB[m]; outs[0].dx = ODX[m];
    return 1;
  }
  // Two readings: every pairing, so they never meet (8 px apart at least).
  let ba = -1, bb = 0, bc = 0;
  for (let a = 0; a < PER; a++) for (let b = PER; b < 2 * PER; b++) {
    const P0 = pills[0], P1 = pills[1];
    // (a reading standing as near the other's point as its own counts as covered, as heavily as its whole box on a card)
    const mixA = namesOwn(OX0[a], OY0[a], OX1[a], OY1[a], P0.x, P0.y, P1.x, P1.y) ? 0 : P0.w * P0.h, mixB = namesOwn(OX0[b], OY0[b], OX1[b], OY1[b], P1.x, P1.y, P0.x, P0.y) ? 0 : P1.w * P1.h;
    const hit = OHIT[a] + OHIT[b] + overlapOf(OX0[a], OY0[a], OX1[a], OY1[a], OX0[b], OY0[b], OX1[b], OY1[b], 8) * 4 + mixA + mixB, c = hit * 1e3 + OC[a] + OC[b];
    if (ba < 0 || c < bc) { bc = c; ba = a; bb = b; }
  }
  const a0 = OAB[ba], a1 = OAB[bb], d0 = ODX[ba], d1 = ODX[bb];
  outs[0].above = a0; outs[0].dx = d0; outs[1].above = a1; outs[1].dx = d1;
  return 2;
}

/** placePillsInto with a fresh result: [{ above, dx }] for each pill (a caller that keeps what it gets and has no objects of its own). */
export function placePills(/** @type {PillsAsk} */ q) {
  const res = [];   // alloc-rare: only when the readings are placed afresh (stage.js calls placePills only when it is the first time or pillsClear says a reading is no longer clear), not on a steady frame
  for (let i = 0, n = Math.min(q.pills.length, 2); i < n; i++) res.push({ above: true, dx: 0 });   // alloc-rare: only when the readings are placed afresh (stage.js calls placePills only when it is the first time or pillsClear says a reading is no longer clear), not on a steady frame
  placePillsInto(q, res);
  return res;
}

/**
 * Whether the placements the readings already have (pills[i].was) still keep them clear of the cards, the free band's edges, the
 * stage's sides and each other, with a smaller margin than placePills leaves, so a reading near a card's edge is not moved again
 * and again. Only when this is false are they placed afresh (a reading never moves for no reason).
 */
export function pillsClear(/** @type {PillsAsk} */ { pills, W, top, lim, blockers = NONE }) {
  const n = pills.length;
  for (let i = 0; i < n; i++) {
    const p = pills[i];
    if (!p.was) return false;
    const x0 = p.x + p.was.dx - p.w / 2, y0 = p.was.above ? p.y - PILL_GAP - p.h : p.y + PILL_GAP;
    CLEAR[4 * i] = x0; CLEAR[4 * i + 1] = y0; CLEAR[4 * i + 2] = x0 + p.w; CLEAR[4 * i + 3] = y0 + p.h;
  }
  for (let i = 0; i < n; i++) {
    const x0 = CLEAR[4 * i], y0 = CLEAR[4 * i + 1], x1 = CLEAR[4 * i + 2], y1 = CLEAR[4 * i + 3];
    if (y0 < top - 4 || y1 > lim + 4 || x0 < 4 || x1 > W - 4) return false;
    for (const r of blockers) if (overlapOf(x0, y0, x1, y1, r.x0, r.y0, r.x1, r.y1, 0) > 0) return false;
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    // (a kept place where the reading now stands as near the other's point as its own is placed afresh)
    if (i !== j && !namesOwn(CLEAR[4 * i], CLEAR[4 * i + 1], CLEAR[4 * i + 2], CLEAR[4 * i + 3], pills[i].x, pills[i].y, pills[j].x, pills[j].y)) return false;
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (overlapOf(CLEAR[4 * i], CLEAR[4 * i + 1], CLEAR[4 * i + 2], CLEAR[4 * i + 3], CLEAR[4 * j], CLEAR[4 * j + 1], CLEAR[4 * j + 2], CLEAR[4 * j + 3], 2) > 0) return false;
  }
  return true;
}
