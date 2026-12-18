// The Lobule's welded tubes laid into a part's mesh (lobule/welds.ts is the plan, this writes it): each kept stretch of a course as a tube on the whole course's own rings, then each junction's skin, with
// every per-vertex number the scene's shaders read (the colour place, the swelling, the flow marks' place along and across) carried through the skin so a vessel reads as one surface:
//   - colour place: the sinusoids' is a function of where the vertex lies (sinW of its distance from the centre), so a skin of sinusoids is exactly the colour the tubes round it have; an inlet's is
//     the place along it, blended by the skin's weights, and where a sinusoid leaves an inlet the skin blends toward the sinusoid's colour (`m`, the share of the alternate colour)
//   - swelling: (radius, radius times the place's share of congestion's widening), the radius the skin's own blend of its arms has there
//   - flow marks: a through host's marks run on across the skin (the place along it is the host's own, projected), a branch's end and a skin of a merge draw none
import { MeshBuilder, meshWork, tube } from './cel3d.ts';
import type { WeldCourseOut, WeldSkin } from '../lobule/welds.ts';

/** The parallel arrays a part keeps beside its mesh (every vertex pushes one number to each, in the order the mesh's vertices are written). */
export interface PartData {
  b: MeshBuilder; W: number[]; K: number[]; sw?: number[];
  /** each vertex's own tube radius (local units): the ink's width never outgrows it (cel3d `inkR`) */
  ir?: number[]; W2?: number[]; M?: number[];
  /** each vertex's place across its vessel, -1 .. 1 (the stream lenses' lanes: lobule/ink.ts inkAcross), on every vertex, the round ends too */
  ac?: number[];
  /** each vertex's owner (a tract index), where the part asked for it (the inlets, lobule3d.ts) */
  tr?: number[];
  /** the junction skins' vertices, each arm's own share, place across and place along (SkinInk): a junction's streams are each arm's, blended where the arms meet */
  skins?: SkinInk[];
}
/** One junction skin's vertices (from `v0`, `n` of them) as the stream lenses read them: per vertex and arm (4 slots), the arm's weight, the vertex's place across that arm, and the arm's
 *  colour place along; `other[i]` marks an arm of the other colour family (the part's second segment). */
export interface SkinInk { v0: number; n: number; wt: Float32Array; acr: Float32Array; place: Float32Array; other: Uint8Array }

export interface EmitOpts {
  /** Radius scale: the lobule's radius in local units. */
  R: number;
  seg: number;
  /** Congestion's widening share at a distance from the centre (lobule radii): the swell attribute's second number (only for parts with a swell). */
  cong?: (rho: number) => number;
  /** Whether the flow marks are drawn at sample i of the course (false: none there, e.g. just outside the central vein). */
  marksAt?: (out: WeldCourseOut, i: number) => boolean;
  /** The marks' hush near a course's own free end and near a junction it ends in (local units): no mark within this of either. */
  endHush: number;
  /** Where the alternate colour place (a leaving sinusoid on an inlet) comes from for a vertex at a plan position (lobule radii), and which arms' keys are of the host's own colour family. */
  altW?: (rho: number) => number;
}

const hyp = Math.hypot;
/**
 * What looking at one segment of a course for a point's foot (projectArc) costs on the build meter (cel3d.ts meshWork, where writing a vertex is 1):
 * about 30 ns a segment against about 1 us a unit, measured in node on the Lobule's welded build (3 Dec). Uncounted, a junction skin's feet were 200 000 looks in
 * a step the meter called 4 000: 12 to 18 ms in node, 20 ms and more on a phone (iPhone ?perf, "lobule vessels").
 */
export const VISIT_W = 1 / 32;

/** One course's kept stretches, as tubes. */
export function emitCourse(d: PartData, out: WeldCourseOut, o: EmitOpts): void {
  const { b } = d, phase = out.phase, last = out.pts.length - 1;
  const rho = (i: number) => hyp(out.pts[i]![0], out.pts[i]![1]) / o.R;
  const tangent = (i: number): [number, number] => {
    const a = out.pts[Math.max(0, i - 1)]!, c = out.pts[Math.min(last, i + 1)]!;
    const tx = c[0] - a[0], ty = c[1] - a[1], l = hyp(tx, ty) || 1;
    return [tx / l, ty / l];
  };
  // no mark within endHush of an end no skin took, nor of a junction this course ends in (inclusive of the stretch the skin took out), nor where the caller says none
  const hushed = (i: number): boolean => {
    const s = out.arc[i]!;
    if (o.endHush > 0 && ((out.pieces.some((p) => p.capStart) && s < o.endHush) || (out.pieces.some((p) => p.capEnd) && out.arc[last]! - s < o.endHush))) return true;
    for (const [lo, hi] of out.hush) if (s > lo - o.endHush && s < hi + o.endHush) return true;
    return o.marksAt ? !o.marksAt(out, i) : false;
  };
  for (const piece of out.pieces) {
    const before = b.count;
    tube(b, out.pts, (i) => out.rad[i]!, [1, 1, 1], o.seg, true, { i0: piece.i0, i1: piece.i1, capStart: piece.capStart, capEnd: piece.capEnd });
    const rows = piece.i1 - piece.i0 + 1, ringVerts = rows * o.seg, capVerts = 4 * o.seg;
    const total = b.count - before;
    const sampleOf = (v: number): number => {
      const r = v - before;
      if (r < ringVerts) return piece.i0 + Math.floor(r / o.seg);
      return piece.capStart && r < ringVerts + capVerts ? piece.i0 : piece.i1;
    };
    for (let v = 0; v < total; v++) {
      const i = sampleOf(before + v), ring = v < ringVerts;
      d.W.push(out.w[i]!); d.K.push(1);
      if (d.sw) { const r = out.rad[i]!; d.sw.push(r, r * (o.cong?.(rho(i)) ?? 0)); }
      d.ir?.push(out.rad[i]!);
      if (d.W2) { d.W2.push(o.altW?.(rho(i)) ?? out.w[i]!); d.M!.push(0); }
      b.aux.push(phase + out.arc[i]!);
      const g = before + v, [tx, ty] = tangent(i), acr = -ty * b.n[g * 3]! + tx * b.n[g * 3 + 1]!;
      b.aux2.push(!ring || hushed(i) ? 3 : acr);
      d.ac?.push(acr);
    }
  }
}

/** The skin of one junction, appended to its host's part. `byKey` finds an arm's course (for its colour place at the seam and the host's path). */
export function emitSkin(d: PartData, skin: WeldSkin, byKey: ReadonlyMap<string, WeldCourseOut>, o: EmitOpts, hostFamily: (key: string) => boolean): void {
  const { b } = d, m = skin.mesh, n = m.position.length / 3, base = b.count;
  const host = byKey.get(skin.host)!, phase = host.phase;
  const hostArms = skin.arms.map((a) => hostFamily(a.key));
  const arms = skin.arms.map((a) => byKey.get(a.key) ?? null);
  const other = Uint8Array.from([0, 1, 2, 3], (i) => (i < hostArms.length && !hostArms[i] ? 1 : 0));
  // (each course's foot is looked for only on the stretches that can hold it for a point of this skin, nearRun: the same foot, without walking the whole course for every vertex)
  const box = boxOf(m.position), runs = new Map<WeldCourseOut, Int32Array>();
  const runOf = (c: WeldCourseOut): Int32Array => { let r = runs.get(c); if (!r) runs.set(c, r = nearRun(c, box)); return r; };
  const ink: SkinInk | null = d.skins ? { v0: base, n, wt: new Float32Array(4 * n), acr: new Float32Array(4 * n), place: new Float32Array(4 * n), other } : null;
  for (let v = 0; v < n; v++) {
    const x = m.position[3 * v]!, y = m.position[3 * v + 1]!, z = m.position[3 * v + 2]!;
    b.v(x, y, z, m.normal[3 * v]!, m.normal[3 * v + 1]!, m.normal[3 * v + 2]!, [1, 1, 1]);
    const rho = hyp(x, y) / o.R, wt = m.weight.subarray(4 * v, 4 * v + 4);
    let w = 0, share = 0, other = 0;
    skin.arms.forEach((a, i) => { const k = wt[i]!; if (hostArms[i]) { w += k * a.wSeam; share += k; } else other += k; });
    d.W.push(share > 1e-6 ? w / share : (o.altW?.(rho) ?? 0)); d.K.push(1);
    // (each arm's own streams: the vertex's place across that arm's path, from its normal as a tube's ring has it, and the arm's place along; the colours blend by the skin's weights)
    if (ink) skin.arms.forEach((a, i) => {
      if (i > 3) return;
      const c = arms[i], nx = m.normal[3 * v]!, ny = m.normal[3 * v + 1]!;
      const pr = c ? projectArc(c, x, y, runOf(c)) : { tx: 1, ty: 0 };
      ink.wt[4 * v + i] = wt[i]!; ink.acr[4 * v + i] = -pr.ty * nx + pr.tx * ny; ink.place[4 * v + i] = hostArms[i] ? a.wSeam : (o.altW?.(rho) ?? 0);
    });
    if (d.sw) { const r = m.restR[v]!; d.sw.push(r, r * (o.cong?.(rho) ?? 0)); }
    d.ir?.push(m.restR[v]!);
    if (d.W2) { d.W2.push(o.altW?.(rho) ?? 0); d.M!.push(Math.min(1, Math.max(0, other))); }
    // the flow marks: a through host's run on over the skin where the host owns the vertex
    let aux = 0, aux2 = 3, hp: { arc: number; tx: number; ty: number } | null = null;
    // (the host's foot, once a vertex: the marks and the place across read the same one)
    const onHost = () => (hp ??= projectArc(host, x, y, runOf(host)));
    if (skin.through) {
      let hw = 0;
      skin.arms.forEach((a, i) => { if (a.key === skin.host) hw += wt[i]!; });
      if (hw > 0.5) {
        const pr = onHost();
        aux = phase + pr.arc;
        const nx = m.normal[3 * v]!, ny = m.normal[3 * v + 1]!;
        aux2 = -pr.ty * nx + pr.tx * ny;
      }
    }
    b.aux.push(aux); b.aux2.push(aux2);
    if (d.ac) { const pr = onHost(); d.ac.push(-pr.ty * m.normal[3 * v]! + pr.tx * m.normal[3 * v + 1]!); }
  }
  for (let i = 0; i < m.index.length; i++) b.idx.push(m.index[i]! + base);
  if (ink) d.skins!.push(ink);
}

/** Where a point lies along a course (the arc length of its foot on the planned path) and the direction there. `run`: the segments to look at (nearRun), in order; absent, all of them. */
export function projectArc(c: WeldCourseOut, x: number, y: number, run?: Int32Array): { arc: number; tx: number; ty: number } {
  let best = Infinity, arc = 0, tx = 1, ty = 0;
  const n = run ? run.length : c.pts.length - 1;
  meshWork.n += n * VISIT_W;
  for (let k = 0; k < n; k++) {
    const i = run ? run[k]! : k;
    const a = c.pts[i]!, e = c.pts[i + 1]!, bx = e[0] - a[0], by = e[1] - a[1], bb = bx * bx + by * by;
    let t = bb > 0 ? ((x - a[0]) * bx + (y - a[1]) * by) / bb : 0;
    t = Math.min(1, Math.max(0, t));
    const dd = hyp(x - a[0] - t * bx, y - a[1] - t * by);
    if (dd < best) { best = dd; arc = c.arc[i]! + t * (c.arc[i + 1]! - c.arc[i]!); const l = Math.sqrt(bb) || 1; tx = bx / l; ty = by / l; }
  }
  return { arc, tx, ty };
}

/** The plan-plane box (x0, y0, x1, y1) of a skin's vertices. */
export function boxOf(pos: ArrayLike<number>): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let v = 0; v < pos.length; v += 3) { const x = pos[v]!, y = pos[v + 1]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const ex = bx - ax, ey = by - ay, ee = ex * ex + ey * ey;
  const t = ee > 0 ? Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / ee)) : 0;
  return hyp(px - ax - t * ex, py - ay - t * ey);
};
/** Whether a segment meets the box (Liang-Barsky). */
const meets = (ax: number, ay: number, bx: number, by: number, [x0, y0, x1, y1]: readonly number[]): boolean => {
  let lo = 0, hi = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - x0!], [dx, x1! - ax], [-dy, ay - y0!], [dy, y1! - ay]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > hi) return false; if (r > lo) lo = r; } else { if (r < lo) return false; if (r < hi) hi = r; }
  }
  return true;
};
/**
 * The course's segments that can hold the nearest foot of any point in the box, in order. Exact: every point of the box is within `far` of some segment
 * (the least, over the segments, of the farthest corner: a segment's distance is convex, so its farthest point of the box is a corner), so its nearest segment
 * lies within `far` of the box, and every segment that close is kept; the order is the course's, so a tie is broken as the whole walk breaks it.
 */
export function nearRun(c: WeldCourseOut, box: readonly [number, number, number, number]): Int32Array {
  const [x0, y0, x1, y1] = box, P = c.pts, n = P.length - 1;
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as const;
  let far = Infinity;
  for (let i = 0; i < n; i++) {
    const a = P[i]!, e = P[i + 1]!;
    let m = 0;
    for (const [cx, cy] of corners) m = Math.max(m, segDist(cx, cy, a[0]!, a[1]!, e[0]!, e[1]!));
    if (m < far) far = m;
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = P[i]!, e = P[i + 1]!;
    if (meets(a[0]!, a[1]!, e[0]!, e[1]!, box)) { out.push(i); continue; }
    // (apart from the box: the nearest two points are an end of the segment and the box, or a corner and the segment)
    const toBox = (px: number, py: number) => hyp(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));
    let dmin = Math.min(toBox(a[0]!, a[1]!), toBox(e[0]!, e[1]!));
    for (const [cx, cy] of corners) dmin = Math.min(dmin, segDist(cx, cy, a[0]!, a[1]!, e[0]!, e[1]!));
    if (dmin <= far * (1 + 1e-9) + 1e-12) out.push(i);
  }
  return Int32Array.from(out);
}
