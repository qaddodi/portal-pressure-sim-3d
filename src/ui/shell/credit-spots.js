// @ts-check

// Corners in order of preference. A bottom corner rises above whatever covers it (up to the middle of the figure);
// a top corner drops below whatever covers it.
export const CORNERS = ['bl', 'br', 'tl', 'tr'];
/** @typedef {{ l: number, t: number, r: number, b: number }} Rect */
/** @typedef {{ x: number, y: number }} Spot */

export const hit = (/** @type {Rect} */ a, /** @type {Rect} */ o) => a.l < o.r && a.r > o.l && a.t < o.b && a.b > o.t;

// Every free box over the whole figure on a coarse grid (clear of the cards by `gap`, and of the art by `avoid`).
function wideSpots(/** @type {Rect} */ fig, /** @type {Rect[]} */ obs, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ gap, /** @type {number} */ inset,
  /** @type {(box: Rect) => boolean} */ avoid) {
  const big = fig.r - fig.l >= 768, sx = big ? 24 : 12, sy = big ? 16 : 8, out = /** @type {Spot[]} */ ([]);
  for (let y = fig.t + inset; y + h <= fig.b - inset; y += sy) {   // (an inset from the top and bottom edges too: the credit had touched the screen's top, y = 2)
    for (let x = fig.l + inset; x + w <= fig.r - inset + 0.5; x += sx) {
      const box = { l: x - gap, t: y - gap, r: x + w + gap, b: y + h + gap };
      if (!obs.some((q) => hit(box, q)) && !avoid({ l: x, t: y, r: x + w, b: y + h })) out.push({ x, y });
    }
  }
  return out;
}

// fig, obstacles: rects { l, t, r, b } in one frame. Returns { bl, br, tl, tr }: the top-left point of the free box
// of size w × h nearest each corner, or null. A corner that no card clears by moving up or down is tried again beside
// each card, further along the same edge (a phone held sideways: the strip of figure between the words' pane and the data card).
// avoid(box): true for a spot the credit should not take though no card covers it (over an organ's art); such a spot is passed
// over like a covered one.
/** @param {Rect} fig @param {Rect[]} obs @param {number} w @param {number} h @param {{ gap?: number, inset?: number, avoid?: ((box: Rect) => boolean) | null }} [opts] */
export function freeSpots(fig, obs, w, h, { gap = 10, inset = 12, avoid = null } = {}) {
  const out = /** @type {Record<string, Spot | null>} */ ({}), H = fig.b - fig.t;
  let wide = /** @type {Spot[] | null} */ (null);
  // A free spot at x: from y0 toward the middle, past the cards (and the art to avoid) it meets.
  const walk = (/** @type {number} */ x, /** @type {number} */ y0, up = y0 > fig.t + H / 2) => {
    if (x < fig.l || x + w > fig.r) return null;
    let y = y0;
    for (let i = 0; i < 40; i++) {
      if (up ? y < fig.t + H * 0.45 - h : y + h > fig.t + H * 0.55 + h) return null;
      const box = { l: x - gap, t: y - gap, r: x + w + gap, b: y + h + gap };
      const o = obs.filter((q) => hit(box, q));
      if (!o.length && !avoid?.({ l: x, t: y, r: x + w, b: y + h })) return y >= fig.t && y + h <= fig.b ? { x, y } : null;
      y = !o.length ? (up ? y - h / 2 : y + h / 2) : up ? Math.min(...o.map((q) => q.t)) - gap - h : Math.max(...o.map((q) => q.b)) + gap;
    }
    return null;
  };
  for (const c of CORNERS) {
    const left = c[1] === 'l', up = c[0] === 'b', x0 = left ? fig.l + inset : fig.r - inset - w;
    const xs = [x0, ...obs.map((q) => (left ? q.r + gap : q.l - gap - w)).filter((x) => (left ? x > x0 : x < x0)).sort((p, q) => (left ? p - q : q - p))];
    out[c] = null;
    // (With art to avoid, the spot may also step in along its edge, 40 px at a time up to the middle; of the spots found, the
    // one nearest its corner, a step in counting half a step down.)
    if (avoid) {
      for (let k = 1; k * 40 < (fig.r - fig.l) * 0.5 - w; k++) xs.push(left ? x0 + k * 40 : x0 - k * 40);
      let best = /** @type {Spot | null} */ (null), bc = Infinity;
      for (const x of xs) {
        const y0 = up ? fig.b - inset - h : fig.t + inset, p = walk(x, y0);
        if (!p) continue;
        const cost = Math.abs(p.y - y0) + 0.5 * Math.abs(x - x0);
        if (cost < bc) { bc = cost; best = p; }
      }
      // (Nothing along the edges: look over the whole free figure, nearest the corner first: a gap between two cards, a bare patch
      // beside the organs. The free boxes are found once for all four corners.)
      if (!best) {
        wide ||= wideSpots(fig, obs, w, h, gap, inset, avoid);
        const ay = up ? fig.b - inset - h : fig.t + inset;
        for (const q of wide) {
          const cost = Math.abs(q.y - ay) + 0.5 * Math.abs(q.x - x0);
          if (cost < bc) { bc = cost; best = q; }
        }
      }
      out[c] = best;
      continue;
    }
    for (const x of xs) {
      if (x < fig.l || x + w > fig.r) continue;
      let y = up ? fig.b - inset - h : fig.t + inset, spot = /** @type {Spot | null} */ (null);
      for (let i = 0; i < 40; i++) {
        if (up ? y < fig.t + H * 0.45 - h : y + h > fig.t + H * 0.55 + h) break;
        const box = { l: x - gap, t: y - gap, r: x + w + gap, b: y + h + gap };
        const o = obs.filter((q) => hit(box, q));
        // (no art to avoid on this path: `avoid` is null here)
        if (!o.length) { spot = { x, y }; break; }
        y = !o.length ? (up ? y - h - gap : y + h + gap) : up ? Math.min(...o.map((q) => q.t)) - gap - h : Math.max(...o.map((q) => q.b)) + gap;
      }
      if (spot && spot.y >= fig.t && spot.y + h <= fig.b) { out[c] = spot; break; }
    }
  }
  return out;
}
