// The one coil (glue/embolization audit, 2 Dec 2026). An embolization coil is a platinum wire that curls on inside a vein from the needle's or the catheter's point and stays: the EUS-guided coil in the
// fundal varix and the coil a TIPS leaves in the coronary vein. They were two routines (the EUS one ran eus-scope.js layCoil, 3.2 turns with loops; the TIPS one a flat six-turn ellipse of its own), so the same
// device was two shapes. Both are laid here, by layCoil (the 2D app's own rule, run as it is), on the drawn course of the vessel they lie in.
import type { Vector3 } from 'three';
import { UNITS_PER_SCENE, x3, y3 } from '../frame2d.ts';
import { layCoil, lumenPath, GLUE_PATH_HALF } from './probes/copied/eus-scope.copied.js';
import type { Ring } from './tube-rings.ts';

type P2 = [number, number];
const U = UNITS_PER_SCENE;
/** The coil's samples at most (eus-scope.js COIL_N). */
export const COIL_RINGS = 73;
/** The wire's radius in scene units: the platinum wire's, whatever vessel it lies in. */
export const COIL_WIRE_R = Math.max((0.56 * 1.25) / U, 0.0012);

/** The vessel a coil lies in, as layCoil reads it: its course round the point, the lumen (figure units) and the side it runs on (+1 with the drawn course, -1 against it; absent: the side with more room). */
export interface CoilVessel { f: number; rad: number; dir?: number; path: { x: Float64Array; y: Float64Array; tx: Float64Array; ty: Float64Array; n: number; at: number; step: number; len: number } }

/** The vessel at share f of a drawn course (figure points, depth in figure units), for a coil of lumen `rad` (figure units). */
export function coilVessel(course: readonly (readonly number[])[], f: number, rad: number, dir?: number): CoilVessel {
  const v: CoilVessel = { f, rad, path: lumenPath(course, f, GLUE_PATH_HALF) as CoilVessel['path'] };
  if (dir) v.dir = dir;
  return v;
}

/** The coil's wire as the 2D app lays it once `k` (0..1) of it is out: its centreline in figure units, or [] when none is drawn (not out yet, or the lumen too narrow). */
export function coilLine(k: number, g: CoilVessel): P2[] {
  const V: number[] = [], draws: { first: number; count: number }[] = [];
  const first = (layCoil as (...a: unknown[]) => number)({ coil: k }, g, () => [0, 0, 0], 0, 1, V, draws, 0);
  if (first < 0 || !draws.length) return [];
  const w = draws[0]!, out: P2[] = [];
  // (each sample is two vertices of six numbers, either side of the centreline: its centre is their middle)
  for (let i = 0; i < w.count / 2; i++) { const a = (w.first + 2 * i) * 6, b = a + 6; out.push([(V[a]! + V[b]!) / 2, (V[a + 1]! + V[b + 1]!) / 2]); }
  return out;
}

/** The depth of a figure point on a course (scene units): the course's own at the nearest sample. */
export function depthOn(P: readonly (readonly number[])[], x: number, y: number, flat: number): number {
  let best = Infinity, z = flat;
  for (const q of P) { const d = (q[0]! - x) ** 2 + (q[1]! - y) ** 2; if (d < best) { best = d; z = (q[2] ?? flat * U) / U; } }
  return z;
}

/** Lays a coil's centreline (figure units) into `rs` as tube rings at the course's own depth; returns how many rings are in use (the first `line.length`). */
export function writeCoilRings(rs: Ring[], line: readonly P2[], course: readonly (readonly number[])[], flatZ: number): number {
  for (let i = 0; i < rs.length; i++) {
    const j = Math.min(i, line.length - 1), q = line[j]!, a = line[Math.max(0, j - 1)]!, b = line[Math.min(line.length - 1, j + 1)]!;
    // (the coil curls inside the vessel, at the vessel's own depth where it lies)
    const zq = depthOn(course, q[0], q[1], flatZ), za = depthOn(course, a[0], a[1], flatZ), zb = depthOn(course, b[0], b[1], flatZ);
    rs[i]!.c.set(x3(q[0]), y3(q[1]), zq);
    (rs[i]!.t as Vector3).set((b[0] - a[0]) / U, -(b[1] - a[1]) / U, zb - za).normalize();
    rs[i]!.r = COIL_WIRE_R;
  }
  return line.length;
}
