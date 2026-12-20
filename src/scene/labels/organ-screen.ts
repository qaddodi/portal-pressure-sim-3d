// Where an organ's name may stand, on the 3D figure's screen: its own rules (organ-names.js, copied: organ2d/), carried onto the canvas.
//
// The names with no room at their anchor take the nearest other spot of their own organ (nameSpots, world units, nearest the anchor first) that no vessel
// touches; a name that stands beside its organ (the spleen's above it, the kidney's below it, the atrium's and the esophagus's at their side) needs the
// organ's silhouette to know how near is near enough, and every name keeps off the other organs where it can ("RIGHT ATRIUM on the esophagus", 11 Nov). The
// silhouettes are the approved placement's front silhouettes (anatomy/placed-organs.generated.ts), projected by the camera each time labels are solved, and the names stand at the
// placed anchors (organ-kit/placed-spots.ts), by the same rules.
// @ts-ignore copied plain JS
import { NAME_ORGAN, OFF_NEAR } from './organ-kit/organ-names.js';
import type { Box } from './geometry.ts';
import { PLACED_ORGAN_RINGS } from '../anatomy/source.ts';
import { placedNameSpots, placedNameSpotsSteps } from './organ-kit/placed-spots.ts';
import { hasOrganFront, organMidZ } from '../organs/organ-front.ts';
import { PLACED_ORGAN_NAMES } from '../anatomy/source.ts';

type Ring = [number, number][];
const flat = new Map<string, Ring[]>();
/** The organ's front silhouette as rings of the original world points (the approved placement's, measured once: anatomy/placed-organs.generated.ts; kept). */
function ringsOf(id: string): Ring[] {
  let r = flat.get(id);
  if (!r) flat.set(id, r = (PLACED_ORGAN_RINGS[id] ?? []).map((q) => q.map(([x, y]) => [x, y] as [number, number])).filter((q) => q.length > 2));
  return r;
}

const OTHER = ['esophagus', 'heart', 'bowel', 'colon', 'kidney-l', 'spleen', 'stomach', 'liver'] as const;
const famOf = (id: string) => id.split('-')[0];
/** The organ each name belongs to (organ-names.js NAME_ORGAN), by the caption's word ('Right atrium'). */
export const organOfName = (name: string): string => (NAME_ORGAN as Record<string, string>)[name] ?? '';

/** A point of the figure's world units, at the depth `z` (scene units), on the canvas. The depth is part of the question: the camera's turn moves a point sideways by its
 *  distance in depth from what it is judged against. */
export type To2Screen = (xPlane: number, yPlane: number, z: number) => [number, number];

/** The organs' silhouettes on the canvas now: rings of screen points, by organ id. */
export interface Silhouettes { rings: Map<string, Ring[]>; /** each ring's box and its edges filed by horizontal band (`bands`), so a caption's box is tested only against the rings it can touch and a point only against the edges that cross its line */ bounds: Map<string, Box[]>; edges: Map<string, Edges[]> }
const BAND = 8;
/** A ring's edges filed under every horizontal band of BAND px they span (the crossing test of `inRing` only needs the edges that straddle the point's line). */
interface Edges { y0: number; bands: number[][] }
export function silhouettes(to: To2Screen): Silhouettes {
  const job = silhouettesSteps(to);
  for (;;) { const r = job.next(); if (r.done) return r.value; }
}
/** `silhouettes` in steps, one organ a step: all eight organs at once was one step of the names' placement (about 1 ms in node, more on a phone cold;
 *  10 Dec ?perf "LabelLayer place"). The same answer. */
export function* silhouettesSteps(to: To2Screen): Generator<void, Silhouettes, void> {
  const rings = new Map<string, Ring[]>(), bounds = new Map<string, Box[]>(), edges = new Map<string, Edges[]>();
  for (const id of OTHER) {
    yield;
    // (the organ's rim lies at the organ's own middle depth, not on one plane for every organ: organs/organ-front.ts)
    const z = organMidZ(id), rs = ringsOf(id).map((r) => r.map(([x, y]) => to(x, y, z)));
    rings.set(id, rs);
    const bb: Box[] = [], ee: Edges[] = [];
    for (const r of rs) {
      const b: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const [x, y] of r) { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; }
      bb.push(b);
      const e: Edges = { y0: b.y0, bands: [] };
      const n = Number.isFinite(b.y1 - b.y0) ? Math.floor((b.y1 - b.y0) / BAND) + 1 : 0;
      for (let k = 0; k < n; k++) e.bands.push([]);
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const lo = Math.min(r[i]![1], r[j]![1]), hi = Math.max(r[i]![1], r[j]![1]);
        for (let k = Math.floor((lo - b.y0) / BAND); k <= Math.floor((hi - b.y0) / BAND); k++) e.bands[k]?.push(i);
      }
      ee.push(e);
    }
    bounds.set(id, bb); edges.set(id, ee);
  }
  return { rings, bounds, edges };
}

/** Whether (x, y) is inside the ring (even-odd): `inRing`'s crossing count over the edges of the point's band only. */
const inRing = (x: number, y: number, P: Ring, e: Edges): boolean => {
  let c = false;
  const band = e.bands[Math.floor((y - e.y0) / BAND)];
  if (!band) return false;
  for (const i of band) {
    const j = i === 0 ? P.length - 1 : i - 1;
    if ((P[i]![1] > y) !== (P[j]![1] > y) && x < ((P[j]![0] - P[i]![0]) * (y - P[i]![1])) / (P[j]![1] - P[i]![1]) + P[i]![0]) c = !c;
  }
  return c;
};
/** Organ-names.js boxOn: a vertex of the outline inside the box, or a point of a 5 by 3 grid over the box inside the outline. */
const boxOn = (rings: Ring[], bounds: Box[], edges: Edges[], b: Box): boolean => {
  const near: number[] = [];
  rings.forEach((_, i) => { const r = bounds[i]!; if (r.x1 >= b.x0 && r.x0 <= b.x1 && r.y1 >= b.y0 && r.y0 <= b.y1) near.push(i); });   // (a ring the box does not meet has no vertex in it and no point of it inside the ring)
  if (!near.length) return false;
  for (const k of near) for (const [x, y] of rings[k]!) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) {
    const x = b.x0 + ((b.x1 - b.x0) * i) / 4, y = b.y0 + ((b.y1 - b.y0) * j) / 2;
    let n = 0;
    for (const k of near) if (inRing(x, y, rings[k]!, edges[k]!)) n++;
    if (n % 2 === 1) return true;   // (even-odd: a ring's hole is outside)
  }
  return false;
};

/** Whether a caption's box (canvas px) lies on an organ other than its own (organ-names.js onOtherOrgan, on the screen). */
export function onOtherOrgan(name: string, sil: Silhouettes, b: Box): boolean {
  const own = famOf(organOfName(name));
  for (const id of OTHER) if (famOf(id) !== own && boxOn(sil.rings.get(id) ?? [], sil.bounds.get(id) ?? [], sil.edges.get(id) ?? [], b)) return true;
  return false;
}

/** The share (0 to 1) of a caption's box, by a 5 by 3 grid of points, that lies on an organ other than its own: what the last resort prices, so a name that cannot keep off every other organ stays on the least of them
 *  (a name that crowded onto the liver edge below its atrium because a vessel line cost more than the liver did: the fallback counted only lines). */
export function shareOnOther(name: string, sil: Silhouettes, b: Box): number {
  const own = famOf(organOfName(name));
  let n = 0;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) {
    const x = b.x0 + ((b.x1 - b.x0) * i) / 4, y = b.y0 + ((b.y1 - b.y0) * j) / 2;
    for (const id of OTHER) {
      if (famOf(id) === own) continue;
      const rs = sil.rings.get(id) ?? [], es = sil.edges.get(id) ?? [], bs = sil.bounds.get(id) ?? [];
      let c = 0;
      rs.forEach((r, k) => { const q = bs[k]!; if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && inRing(x, y, r, es[k]!)) c++; });
      if (c % 2 === 1) { n++; break; }
    }
  }
  return n / 15;
}

/** The other places a name may stand (centres of its box, canvas px offsets from its anchor's screen point), nearest the anchor first. */
export function spotOffsets(name: string, anchorPlane: readonly [number, number], to: To2Screen): [number, number][] {
  const job = spotOffsetsSteps(name, anchorPlane, to);
  for (;;) { const r = job.next(); if (r.done) return r.value; }
}
/** `spotOffsets` in steps (the name's spots on its organ are worked out once, a row of the search a step: placed-spots.ts placedNameSpotsSteps). The same answer. */
export function* spotOffsetsSteps(name: string, anchorPlane: readonly [number, number], to: To2Screen): Generator<void, [number, number][], void> {
  yield* placedNameSpotsSteps(name);
  // (the name stands on its organ's front face at the depth the placement measured: stations.ts organStation)
  const z = PLACED_ORGAN_NAMES[name]?.[2] ?? (hasOrganFront(organOfName(name)) ? organMidZ(organOfName(name)) : 0), a = to(anchorPlane[0], anchorPlane[1], z);
  return (placedNameSpots(name) as [number, number][]).map(([x, y]) => { const p = to(x, y, z); return [p[0] - a[0], p[1] - a[1]] as [number, number]; });
}
export { OFF_NEAR };

/** An organ's box on the canvas now (its silhouette's rings together), for its name to step beside it when every spot on it touches a vessel; null for an organ with no silhouette or none on screen.
 *  Every organ (Mohammad's pick 4 Dec, "Step beside the heart", made the rule for every organ by the root-cause audit of 5 Dec 2026: the heart's name stepped beside, every other organ's hid). */
export function organBox(name: string, sil: Silhouettes): Box | null {
  const id = organOfName(name);
  const bs = sil.bounds.get(id) ?? [];
  const b: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const q of bs) { b.x0 = Math.min(b.x0, q.x0); b.y0 = Math.min(b.y0, q.y0); b.x1 = Math.max(b.x1, q.x1); b.y1 = Math.max(b.y1, q.y1); }
  return Number.isFinite(b.x0 + b.y0 + b.x1 + b.y1) ? b : null;
}

/** Whether (x, y) lies on the organ `id`'s silhouette now (even-odd over its rings: a ring's hole is outside). */
export function onOrgan(sil: Silhouettes, id: string, x: number, y: number): boolean {
  const rs = sil.rings.get(id) ?? [], bs = sil.bounds.get(id) ?? [], es = sil.edges.get(id) ?? [];
  let n = 0;
  rs.forEach((r, k) => { const q = bs[k]!; if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && inRing(x, y, r, es[k]!)) n++; });
  return n % 2 === 1;
}
/** The grid an organ's most inward point is looked for on, where its silhouette's middle falls outside it (a curved organ: the stomach's J). */
const INWARD_GRID = 24;
/**
 * Where an organ's caption stands on the printed figure (design lead, 15 Dec 2026, the render at 6b1eeecc4: KIDNEY printed on the left gastric vein and on the small bowel, LIVER's
 * leader on a portal vein branch, RIGHT ATRIUM on the IVC, STOMACH on the splenic vein's end): on its own organ's middle as the camera sees it now, the area centroid of its
 * silhouette's rings (the placed organ's front outline at its own middle depth, projected: silhouettes), or the point deepest inside it where a curved organ's centroid falls
 * outside it. `hidden`: that point lies on an organ in front of it (a nearer middle depth), so the caption would name what covers its organ; the paper leaves it out.
 * Null for a name with no organ silhouette (the screen's own place stands).
 */
export function organPaperAt(name: string, sil: Silhouettes): { x: number; y: number; hidden: boolean } | null {
  const id = organOfName(name), rs = sil.rings.get(id) ?? [];
  let a = 0, cx = 0, cy = 0;
  for (const r of rs) {
    let ra = 0, rx = 0, ry = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const c = r[j]![0] * r[i]![1] - r[i]![0] * r[j]![1];
      ra += c; rx += (r[j]![0] + r[i]![0]) * c; ry += (r[j]![1] + r[i]![1]) * c;
    }
    // (each ring by its own area, whichever way it winds)
    if (Math.abs(ra) < 1e-9) continue;
    a += Math.abs(ra) / 2; cx += (rx / (3 * ra)) * (Math.abs(ra) / 2); cy += (ry / (3 * ra)) * (Math.abs(ra) / 2);
  }
  if (!(a > 0)) return null;
  let p = { x: cx / a, y: cy / a };
  if (!onOrgan(sil, id, p.x, p.y)) {
    // (the point of the organ furthest from its outline, on a grid over its box)
    const b = organBox(name, sil)!;
    let best = -1;
    for (let i = 0; i <= INWARD_GRID; i++) for (let j = 0; j <= INWARD_GRID; j++) {
      const x = b.x0 + ((b.x1 - b.x0) * i) / INWARD_GRID, y = b.y0 + ((b.y1 - b.y0) * j) / INWARD_GRID;
      if (!onOrgan(sil, id, x, y)) continue;
      let d = Infinity;
      for (const r of rs) for (let k = 0, l = r.length - 1; k < r.length; l = k++) d = Math.min(d, segDist(x, y, r[l]!, r[k]!));
      if (d > best) { best = d; p = { x, y }; }
    }
  }
  const z = organMidZ(id), own = famOf(id);
  const hidden = OTHER.some((o) => famOf(o) !== own && organMidZ(o) > z && onOrgan(sil, o, p.x, p.y));
  return { x: p.x, y: p.y, hidden };
}
/** The distance from (x, y) to the segment a-b. */
function segDist(x: number, y: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
