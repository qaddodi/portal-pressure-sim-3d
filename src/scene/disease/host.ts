// The vein a clot lies in, AS DRAWN: its pieces' own centrelines (the courses the tubes are built on, vessels/centreline.ts: depth, ends fitted to their trunks, the branching veins' taper),
// the lumen's radius along them (tubes.ts radiusAtU), how opaque the vein is there (vessels/fade-alpha.ts) and which piece each place belongs to, so the live width of that piece
// (vessels/live-width.ts) can scale it. A clot is sized from THIS and nothing else (Mohammad, 20 Nov: "the clots don't fill inside the blood vessels at all"). The root cause was that it was
// sized from the vein's 2D course and the radius it was built at: a hepatic vein the engine narrows, tapers into the liver and fades there was drawn thin and faint, and its clot a thick solid
// capsule lying over and beyond it.
import { Vector3 } from 'three';
import { JUNCTION_PIECES } from '../../engine/hales/portal/topology.js';
import { indexOf } from '../../engine/vessel-data.ts';
import { drawnShuntD } from '../../engine/shunt-source.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { centrelineOf } from '../vessels/centreline.ts';
import { vesselAlphaAt } from '../vessels/fade-alpha.ts';
import { widthSwell } from '../vessels/live-width.ts';
import { ostiumNeighbourAttr, NBR_STRIDE } from '../vessels/neighbour.ts';
import { CAVA_RECEDE, opensIntoCava, ostiumHostOf, trunkMateOf } from '../vessels/fades.ts';
import { cavaRamp } from '../vessels/fade-alpha.ts';
import { PLACED_HV_TRUNK } from '../anatomy/placed-network.ts';

/** Samples along each piece (the clot reads its place between them). */
export const HOST_SAMPLES = 48;

export interface HostPiece { id: string; lens: number; baseD: number; widthKind: 0 | 1 | 2 }
export interface Host {
  id: string;
  pieces: HostPiece[];
  pts: Vector3[];
  /** the lumen's radius at each point at the diameter the tube was built at, scene units */
  R: number[];
  /** the vein's resting opacity at each point */
  A: number[];
  /** the piece each point is on */
  piece: number[];
  /** the arc length at each point, and the whole */
  s: number[];
  length: number;
}

const cache = new Map<string, Host | null>();

/** Where the middle hepatic vein opens into the common trunk (placed anatomy, round 18: fades.ts trunkMateOf): the trunk's lens index, the share along it of the trunk's axis point nearest the join (PLACED_HV_TRUNK.at), and the trunk's own
 *  opacity there. The trunk is already easing to the cava's opacity (it opens into the cava 3 of its radii on), so a vein that came to the trunk's FULL opacity at its wall would meet it with a step (1 against 0.72): it comes to this instead,
 *  the shader's cava rule with the trunk as its cava (scene.ts setCavaCut). Null for every other vessel. */
export function trunkJoin(id: string): { mate: string; lens: number; u: number; a: number } | null {
  const mate = trunkMateOf(id), h = mate ? drawnHost(mate) : null;
  if (!mate || !h || h.pieces.length !== 1) return null;
  const t = PLACED_HV_TRUNK.at;
  let bi = 0, bd = Infinity; h.pts.forEach((q, i) => { const d = Math.hypot(q.x - t[0], q.y - t[1], q.z - t[2]); if (d < bd) { bd = d; bi = i; } });
  return { mate, lens: h.pieces[0]!.lens, u: bi / (h.pts.length - 1), a: h.A[bi]! };
}

/** The drawn vein of host `id` (a vein cut in pieces is one vein), or null for an id with no drawn course. */
export function drawnHost(id: string): Host | null {
  if (cache.has(id)) return cache.get(id)!;
  const ids = ((JUNCTION_PIECES as Record<string, string[]>)[id] ?? [id]).filter((q) => NETWORK_BY_ID.has(q));
  const pieces: HostPiece[] = [], pts: Vector3[] = [], R: number[] = [], A: number[] = [], piece: number[] = [];
  for (const q of ids) {
    const v = NETWORK_BY_ID.get(q)!, c = centrelineOf(q);
    if (!c) continue;
    const k = pieces.length, from = pts.length;
    pieces.push({ id: q, lens: indexOf(v.lensId), baseD: v.baseD, widthKind: v.widthKind });
    for (let i = 0; i < HOST_SAMPLES; i++) {
      const u = i / (HOST_SAMPLES - 1), p = c.pointAt(u), at = new Vector3(p[0], p[1], p[2]);
      if (pts.length && pts[pts.length - 1]!.distanceTo(at) < 1e-6) continue;   // (the pieces share their joint)
      pts.push(at); R.push(c.radiusAt(u)); A.push(vesselAlphaAt(q, u, p[0], p[1])); piece.push(k);
    }
    const into = opensIntoCava(q) ? CAVA_RECEDE : trunkMateOf(q) ? trunkJoin(q)?.a ?? null : null;
    if (into != null) {
      // (a vein that merges into the faded cava comes to the cava's opacity at its wall, by its distance from the wall, as the shader does it: shaders.ts fadeHere; the middle hepatic vein to the common trunk's opacity where it opens into it, trunkJoin)
      const flat = new Float32Array((pts.length - from) * 3);
      for (let i = from; i < pts.length; i++) { flat[(i - from) * 3] = pts[i]!.x; flat[(i - from) * 3 + 1] = pts[i]!.y; flat[(i - from) * 3 + 2] = pts[i]!.z; }
      const nb = ostiumNeighbourAttr(q, flat);
      if (nb) for (let i = from; i < pts.length; i++) {
        const Rc = nb[(i - from) * NBR_STRIDE + 1]!, cd = Rc - Math.abs(nb[(i - from) * NBR_STRIDE]!);
        if (Rc > 0) A[i] = A[i]! + (into - A[i]!) * cavaRamp(cd / Rc);
      }
    }
  }
  let out: Host | null = null;
  if (pts.length >= 2) {
    const s = [0];
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!));
    out = { id, pieces, pts, R, A, piece, s, length: s[s.length - 1]! };
  }
  cache.set(id, out);
  return out;
}

/** Each piece's live swell (its drawn width over the width it was built at) for the engine's diameters `D` (per edge, mm); 1 each where `D` is not known. */
export type Swells = number[] & { /** the swell of the cava piece a vein that opens into the cava meets (1 for any other vein) */ cava?: number };
export function swellsOf(h: Host, D: ArrayLike<number> | null | undefined): Swells {
  const out: Swells = h.pieces.map((p) => widthSwell(p.widthKind, p.baseD, D ? drawnShuntD(p.id, D[p.lens], (e) => D[indexOf(e)]) : undefined));
  const last = h.pieces[h.pieces.length - 1], om = last ? ostiumHostOf(last.id) : null, cm = om ? NETWORK_BY_ID.get(om) : undefined;
  if (cm) out.cava = widthSwell(cm.widthKind, cm.baseD, D ? D[indexOf(cm.lensId)] : undefined);
  return out;
}

export interface HostPoint { p: Vector3; t: Vector3; /** the live lumen radius */ r: number; a: number }

/** The vein at shares `shares` (0 to 1) of its arc length: the point, its heading, the lumen's live radius there (the piece's swell applied) and the vein's opacity. */
export function hostAt(h: Host, swells: readonly number[], shares: readonly number[]): HostPoint[] {
  const out: HostPoint[] = [];
  let k = 1;
  for (const sh of shares) {
    const d = Math.min(1, Math.max(0, sh)) * h.length;
    k = 1; while (k < h.s.length - 1 && h.s[k]! < d) k++;
    const a = h.s[k - 1]!, span = h.s[k]! - a || 1, w = Math.min(1, Math.max(0, (d - a) / span));
    const p = h.pts[k - 1]!.clone().lerp(h.pts[k]!, w), t = h.pts[k]!.clone().sub(h.pts[k - 1]!);
    if (t.lengthSq() < 1e-14) t.set(1, 0, 0);
    // (the swell of the piece the place is on; across a joint the two pieces' swells blend over the one step, as the shader's smooth joins do)
    const s0 = swells[h.piece[k - 1]!] ?? 1, s1 = swells[h.piece[k]!] ?? 1;
    out.push({ p, t: t.normalize(), r: (h.R[k - 1]! + (h.R[k]! - h.R[k - 1]!) * w) * (s0 + (s1 - s0) * w), a: h.A[k - 1]! + (h.A[k]! - h.A[k - 1]!) * w });
  }
  return out;
}

const nbCache = new Map<string, Float32Array | null>();
const nbSideCache = new Map<string, Float32Array | null>();

/** The laterals (shares of the vein's lumen radius, left of its heading) at which a vein's meeting with the cava's wall is read across its width: both silhouettes and between. */
export const WALL_LATERALS: readonly number[] = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
/** How far past the drawn vein's end, in lumen radii along its end heading, the wall is looked for at a silhouette (the skin's arm ends in a round cap one radius past its end). */
export const WALL_EXTEND_R = 2;
const WALL_EXTEND_N = 4;

/** The arc length (scene units, from the vein's start) at which the line whose neighbour data is `nb` (rows `off` on, one per entry of `s`, the arc length at each of its points) first enters the cava's lumen, the cava at `cavaSwell` of its built width: the last place it is still
 *  outside. Read from the vein's start, so a line carried on far enough to leave the cava's other wall is not read as outside again. The arc's end when it never enters. */
function wallArcOf(s: readonly number[], nb: Float32Array, off: number, cavaSwell: number): number {
  const wall = (i: number): number => Math.abs(nb[(off + i) * NBR_STRIDE]!) - nb[(off + i) * NBR_STRIDE + 1]! * cavaSwell;   // (> 0 outside the lumen)
  let k = 0;
  while (k < s.length - 1 && wall(k + 1) >= 0) k++;
  if (k >= s.length - 1) return s[s.length - 1]!;
  const d0 = wall(k), d1 = wall(k + 1), w = d1 === d0 ? 0 : Math.min(1, Math.max(0, d0 / (d0 - d1)));
  return s[k]! + (s[k + 1]! - s[k]!) * w;
}

/** Where a vein that opens into the cava meets the cava's wall, as a share (0 to 1) of the drawn vein's arc length: the last place at which the vein's centre is still outside the cava's lumen (the tube is cut away inside it, shaders.ts cavaCut), the
 *  lumen at the radius the cava is DRAWN at (`cavaSwell`: its live width over the width it was built at). Null for a vein that does not open into the cava. A clot in such a vein runs to here, so it reaches the junction as the vein does. */
export function cavaWallShare(h: Host, cavaSwell = 1): number | null {
  const last = h.pieces[h.pieces.length - 1];
  if (!last || !ostiumHostOf(last.id)) return null;
  if (!nbCache.has(h.id)) {
    const flat = new Float32Array(h.pts.length * 3);
    h.pts.forEach((p, i) => { flat[i * 3] = p.x; flat[i * 3 + 1] = p.y; flat[i * 3 + 2] = p.z; });
    nbCache.set(h.id, ostiumNeighbourAttr(last.id, flat));
  }
  const nb = nbCache.get(h.id);
  return nb ? wallArcOf(h.s, nb, 0, cavaSwell) / h.length : null;
}

/** The wall's sampled lines across the vein: the points per lateral (`m`: the vein's own, then the end carried on) and the arc length at each (`sx`). */
function sideRows(h: Host): { n: number; m: number; sx: number[]; tx: number; ty: number; Re: number } {
  const n = h.pts.length, m = n + WALL_EXTEND_N, e = h.pts[n - 1]!, p = h.pts[n - 2]!, tl = Math.hypot(e.x - p.x, e.y - p.y) || 1, tx = (e.x - p.x) / tl, ty = (e.y - p.y) / tl, Re = h.R[n - 1]!;
  const sx: number[] = h.s.slice();
  for (let q = 1; q <= WALL_EXTEND_N; q++) sx.push(h.s[n - 1]! + Re * WALL_EXTEND_R * q / WALL_EXTEND_N);
  return { n, m, sx, tx, ty, Re };
}
/** Every lateral's points, one after the other (`WALL_LATERALS.length` x `m` points, xyz). */
export function sideFlat(h: Host): Float32Array {
  const { n, m, tx, ty, Re } = sideRows(h);
  const flat = new Float32Array(WALL_LATERALS.length * m * 3);
  for (let i = 0; i < m; i++) {
    const i0 = Math.min(i, n - 1), a = h.pts[Math.max(i0 - 1, 0)]!, b = h.pts[Math.min(i0 + 1, n - 1)]!, c = i < n ? 0 : (i - n + 1) * Re * WALL_EXTEND_R / WALL_EXTEND_N;
    const dl = Math.hypot(b.x - a.x, b.y - a.y) || 1, hx = i < n ? (b.x - a.x) / dl : tx, hy = i < n ? (b.y - a.y) / dl : ty;   // (the heading; past the end, the end's)
    WALL_LATERALS.forEach((l, j) => {
      const o = (j * m + i) * 3;
      flat[o] = h.pts[i0]!.x + hx * c - hy * l * h.R[i0]!; flat[o + 1] = h.pts[i0]!.y + hy * c + hx * l * h.R[i0]!; flat[o + 2] = h.pts[i0]!.z;
    });
  }
  return flat;
}

/** THE WALL ACROSS THE VEIN'S WIDTH (plan 34e). A vein meets the cava obliquely, so the cava's wall crosses the vein's width on a slant: its centre line reaches the wall at `cavaWallShare`, one silhouette earlier and the other later (0.15 to 0.75 vein widths in the
 *  hepatic veins, measured), and on the late side it can lie past the drawn vein's end (up to 0.25 widths: the end is carried on straight, WALL_EXTEND_R radii). This is the LAST share of the vein's arc (it may pass 1) at which any line across the vein's lumen
 *  (`veinSwell`: its live width over the built one) is still outside the cava: the far side of the slant. Null for a vein that does not open into the cava. */
export function cavaFarWallShare(h: Host, cavaSwell = 1, veinSwell = 1): number | null {
  const last = h.pieces[h.pieces.length - 1];
  if (!last || !ostiumHostOf(last.id)) return null;
  const { m, sx } = sideRows(h);
  if (!nbSideCache.has(h.id)) {
    const flat = sideFlat(h);
    nbSideCache.set(h.id, ostiumNeighbourAttr(last.id, flat));
  }
  const nb = nbSideCache.get(h.id);
  if (!nb) return null;
  const X = WALL_LATERALS.map((_, j) => wallArcOf(sx, nb, j * m, cavaSwell));
  // (the wall is one line across the vein, so the crossing is linear in the lateral: read at the live half width, past the sampled silhouette by the end slope)
  const at = (x: number): number => {
    const L = WALL_LATERALS, k = Math.min(Math.max(Math.floor((x - L[0]!) / (L[1]! - L[0]!)), 0), L.length - 2);
    return X[k]! + (X[k + 1]! - X[k]!) * (x - L[k]!) / (L[k + 1]! - L[k]!);
  };
  return Math.min(sx[m - 1]!, Math.max(at(-veinSwell), at(veinSwell), X[Math.floor(WALL_LATERALS.length / 2)]!)) / h.length;
}

/** Whether the cava's wall data at this vein's end is still to be made (a vein that opens into the cava; the first clot written on it makes it, 6 to 10 ms in node a vein). */
export function wallsCold(h: Host): boolean {
  const last = h.pieces[h.pieces.length - 1];
  return !!last && !!ostiumHostOf(last.id) && !(nbCache.has(h.id) && nbSideCache.has(h.id));
}

/**
 * A vein's wall data made ahead, a step at a time (the quiet background: scene/prepare.ts; clots.ts clotPrepareJobs). The Budd-Chiari patient clots three hepatic veins in one frame, and each
 * one's first write read the cava's wall at the vein's end and across its width (neighbourAttr: 6 to 10 ms a vein in node), 37 ms in one frame of the first-open walk with the background
 * made first. The same arrays as the first ask makes, in the same caches: the wall at the vein's own axis, then each lateral of the silhouettes a step of its own (a vertex's neighbour data
 * reads only its own position, so the laterals made one at a time are the whole made at once: tests/clot-warm.test.ts).
 */
export function* warmWalls(h: Host): Generator<void, void, void> {
  const last = h.pieces[h.pieces.length - 1];
  if (!last || !ostiumHostOf(last.id)) return;
  cavaWallShare(h);
  yield;
  if (nbSideCache.has(h.id)) return;
  const { m } = sideRows(h), flat = sideFlat(h), per = m * 3, out = new Float32Array(WALL_LATERALS.length * m * NBR_STRIDE);
  for (let j = 0; j < WALL_LATERALS.length; j++) {
    const nb = ostiumNeighbourAttr(last.id, flat.subarray(j * per, (j + 1) * per));
    if (!nb) { nbSideCache.set(h.id, null); return; }
    out.set(nb, j * m * NBR_STRIDE);
    yield;
  }
  if (!nbSideCache.has(h.id)) nbSideCache.set(h.id, out);
}

/** The lumen's radius (built width, scene units) at a share of the drawn vein. */
export function radiusAtShare(h: Host, sh: number): number {
  const d = Math.min(1, Math.max(0, sh)) * h.length;
  let k = 1; while (k < h.s.length - 1 && h.s[k]! < d) k++;
  const a = h.s[k - 1]!, w = Math.min(1, Math.max(0, (d - a) / (h.s[k]! - a || 1)));
  return h.R[k - 1]! + (h.R[k]! - h.R[k - 1]!) * w;
}
