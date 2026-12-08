// The embolized spleen (partial splenic embolization): its infarcted zones, drawn per pixel by the organ shader (organ-shader.ts), never per vertex.
//
// ROOT CAUSE of "a ragged torn line, near black below it" (Mohammad, 8 Dec 2026, Anatomy, dark look): the dead part was colour on the spleen's
// mesh vertices (vertex-paint.ts, removed 8 Dec), laid along a hand-drawn wavy stroke, so its edge was the mesh's triangles (ragged), and its tone
// was the stage colour at 0.8 (organ-look.ts PSE_DEAD_A), which on a dark look IS black. Now an infarct is a WEDGE of tissue, as a branch of
// the splenic artery feeds a wedge: its apex at the hilum, its base on the capsule. Two straight edges, a rounded apex, one crisp antialiased
// tone step (a cel step, docs/approved/cel-tone-steps.md) and one thin ink line along it; the tone is the look's own pale organ tone, never
// the stage's colour. The shape is distance arithmetic in the organ's box, so it is the same at every zoom, look and device.
//
// Coordinates: the organ's box shares (x right 0..1, y down 0..1), laid in a plane whose unit is the box's HEIGHT (u = x x aspect, v = y), so angles and widths are true on the picture.

export interface Wedge {
  /** apex, in box shares */
  apex: readonly [number, number];
  /** the two edges' directions, degrees from +u, y down (a positive angle points down the picture); the wedge is the sector between them, `from` to `to` */
  from: number; to: number;
}
/** The territories that die, as seen on the screen: a large one at the lower pole and a small one above it, with live tissue between (the supply branches fan out from the hilum on the left). */
export const WEDGES: readonly Wedge[] = [
  { apex: [0.02, 0.52], from: 20, to: 72 },
  { apex: [0.02, 0.37], from: -26, to: -6 },
];
/** The apex's rounding, in box heights. */
export const APEX_R = 0.045;
/** The edge line's width in device pixels (the organ's own outline is 1.1 figure units: thinner than it, so it reads as a tissue boundary and not a second outline). */
export const EDGE_PX = 1.5;
/** How much of the look's pale tone the dead tissue takes at its core, and in the band along its edge (a cel step: the band is a half-tone, the core the full tone). */
export const CORE_K = 0.6, RIM_K = 0.36;
/** The band along the edge, in box heights. */
export const RIM_W = 0.035;
/** The edge line's share of the organ's ink tone. */
export const LINE_A = 0.85;

/** Unit normals pointing out of a wedge, for its two edges. */
export function wedgeNormals(w: Wedge): [[number, number], [number, number]] {
  const r = Math.PI / 180, d1 = [Math.cos(w.from * r), Math.sin(w.from * r)], d2 = [Math.cos(w.to * r), Math.sin(w.to * r)];
  // the normal of the edge `from` points away from the sector: to the side of d1 that d2 is not on
  let n1: [number, number] = [-d1[1]!, d1[0]!];
  if (n1[0] * d2[0]! + n1[1] * d2[1]! > 0) n1 = [-n1[0], -n1[1]];
  let n2: [number, number] = [-d2[1]!, d2[0]!];
  if (n2[0] * d1[0]! + n2[1] * d1[1]! > 0) n2 = [-n2[0], -n2[1]];
  return [n1, n2];
}

/** Signed distance (box heights) from a point (box shares) to the nearest wedge: negative inside. The JS twin of the shader's `infDist`. */
export function infarctDist(x: number, y: number, aspect: number): number {
  let best = 1e9;
  const px = x * aspect, py = y;
  for (const w of WEDGES) {
    const [n1, n2] = wedgeNormals(w);
    const qx = px - w.apex[0] * aspect, qy = py - w.apex[1];
    const a = qx * n1[0] + qy * n1[1] + APEX_R, b = qx * n2[0] + qy * n2[1] + APEX_R;
    const d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - APEX_R;
    best = Math.min(best, d);
  }
  return best;
}

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : n.toFixed(5));
/** The shader's `infDist(vBox, aspect)`: the same arithmetic as infarctDist, the wedges' numbers written in. */
export const INFARCT_GLSL = /* glsl */ `
float infDist(vec2 bx, float aspect) {
  vec2 p = bx * vec2(aspect, 1.0);
  float best = 1e9;
${WEDGES.map((w) => {
  const [n1, n2] = wedgeNormals(w);
  return `  {
    vec2 q = p - vec2(${f(w.apex[0])} * aspect, ${f(w.apex[1])});
    float a = dot(q, vec2(${f(n1[0])}, ${f(n1[1])})) + ${f(APEX_R)}, b = dot(q, vec2(${f(n2[0])}, ${f(n2[1])})) + ${f(APEX_R)};
    best = min(best, length(max(vec2(a, b), 0.0)) + min(max(a, b), 0.0) - ${f(APEX_R)});
  }`;
}).join('\n')}
  return best;
}
// the Bayer 4 x 4 order (0..15) of a device pixel, by arithmetic: no array, no texture
float bayer4(vec2 p) {
  vec2 c = mod(floor(p), 4.0);
  float ax = mod(c.x, 2.0), ay = mod(c.y, 2.0), bx = floor(c.x * 0.5), by = floor(c.y * 0.5);
  return abs(ax - ay) * 8.0 + ay * 4.0 + abs(bx - by) * 2.0 + by;
}`;

/** The same order in JS (the tests hold the two together). */
export function bayer4(x: number, y: number): number {
  const cx = ((Math.floor(x) % 4) + 4) % 4, cy = ((Math.floor(y) % 4) + 4) % 4;
  const ax = cx % 2, ay = cy % 2, bx = Math.floor(cx / 2), by = Math.floor(cy / 2);
  return Math.abs(ax - ay) * 8 + ay * 4 + Math.abs(bx - by) * 2 + by;
}

/** A removed spleen (splenectomy): how much of its pixels it keeps at the end of its ease (the rest are dithered away, in a Bayer order,
 *  so the dissolve is a pattern and never a flat fade) and how much of its colour and line it keeps.
 *  The outline stays crisp: the ghost is the organ's own fill thinning out, with the ring and X (EmbolMarks) laid over it. */
export const GONE_COVER = 0.42, GONE_COLOUR = 0.6;
/** The dither's cell, in device pixels (never finer than two, so it reads on a phone). */
export const gonePx = (dpr: number): number => Math.max(2, Math.round(2 * dpr));
/** The removed spleen's ring, as a share of the organ's narrower side (the vessels' ring is 1.9 x the vessel's radius; this one is as large against the organ). */
export const SPLEEN_RING_K = 0.34;
