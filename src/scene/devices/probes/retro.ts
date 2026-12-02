// THE RETROFLEXED SCOPE'S TURN (owner, 2 Dec 2026: with Tests > Endoscopy on Stomach, the scope on the figure advances through the cardia into the body and angulates back on
// itself until its lens looks up at the cardia). Pure numbers and the walk of the bending section, no GPU: scope.ts lays the tubes from them, tests/retro-way.test.ts holds them
// against the placed stomach.  The way ends with the scope straight (eus-scope.copied.js RETRO_STRAIGHT: the bending section and the rigid tip lie straight along it). `retro`, 0
// to 1, is how far the bending section has turned toward its full angulation RETRO_DEG; the shaft stays where it is, only the cover turns, as the up-angulation of a real
// gastroscope does (owner's ruling, 2 Dec: the real, tighter turn, a bending section about 17 units in radius at its tightest: an exception to the kink bar of tests/scope-way-
// smooth.test.ts for this scope's own bending section only, which that test's way does not include).
import type { ScopeWay } from './scope.ts';

type P2 = [number, number];
/** The bending section's full angulation, degrees: a gastroscope's up-angulation reaches 180 to 210. */
export const RETRO_DEG = 180;
/** The curvature of the bending section runs up over the first RAMP of its length, is steady between, and runs down over the last RAMP: a real cover bends on a steady curve, not
 *  the way a smoothstep of the heading would (which peaks at one and a half times the average curvature, and so a tighter radius than the cover has). The tightest radius is then
 *  length x (1 - RAMP) / turn: 63 x 0.85 / pi = 17.0 at 180 degrees. */
export const RAMP = 0.15;
const TABLE_N = 128;
const TABLE: Float64Array = (() => {
  // curvature shape: smoothstep up over [0, RAMP], 1 between, smoothstep down over [1 - RAMP, 1]; its running integral, scaled to end at 1
  const k = (u: number): number => { const up = Math.min(1, u / RAMP), dn = Math.min(1, (1 - u) / RAMP), a = up * up * (3 - 2 * up), b = dn * dn * (3 - 2 * dn); return Math.min(a, b); };
  const t = new Float64Array(TABLE_N + 1);
  for (let i = 1; i <= TABLE_N; i++) t[i] = t[i - 1]! + 0.5 * (k((i - 1) / TABLE_N) + k(i / TABLE_N)) / TABLE_N;
  const end = t[TABLE_N]!;
  for (let i = 0; i <= TABLE_N; i++) t[i]! /= end;
  return t;
})();
/** The share of the turn done by the point `u` (0 to 1) along the cover. */
export function plateauTurn(u: number): number {
  const x = Math.min(1, Math.max(0, u)) * TABLE_N, i = Math.min(TABLE_N - 1, Math.floor(x)), f = x - i;
  return TABLE[i]! * (1 - f) + TABLE[i + 1]! * f;
}
/** The tightest radius of a cover of length `len` turned `deg` degrees (world units). */
export const tightestRadius = (len: number, deg: number): number => (len * (1 - RAMP)) / ((deg * Math.PI) / 180);

/** Walks the bending section: `n + 1` points from the way's own position and direction at `shaftEnd`, its heading turned by `phi` radians across `len` by `turn` (the share done
 *  by each point of it: a smoothstep for the echoendoscope's aim, plateauTurn for the retroflexed gastroscope). Writes xs and ys; returns the heading at the far end. */
export function bendWalk(way: ScopeWay, shaftEnd: number, len: number, phi: number, turn: (u: number) => number, n: number, xs: number[], ys: number[]): number {
  const q0 = way.at(way, shaftEnd), ds = len / n;
  let x = q0.p[0], y = q0.p[1], h = Math.atan2(q0.t[1], q0.t[0]);
  xs.length = 0; ys.length = 0; xs.push(x); ys.push(y);
  for (let i = 1; i <= n; i++) {
    const s = ds * (i - 0.5), t = way.at(way, shaftEnd + s).t;
    h = Math.atan2(t[1], t[0]) + (phi ? phi * turn(s / len) : 0);
    x += Math.cos(h) * ds; y += Math.sin(h) * ds; xs.push(x); ys.push(y);
  }
  return h;
}

/** The tip's pose with the bending section turned to `retro` (0 straight to 1 fully angulated), the tip end at `D` along the way: where the rigid tip starts and ends, and the direction it looks. */
export interface RetroPose { shaftEnd: number; phi: number; tipFrom: P2; end: P2; a1: P2; heading: number }
export function retroPose(way: ScopeWay, D: number, retro: number, bendLen: number, rigid: number, n: number, out?: RetroPose, xs: number[] = [], ys: number[] = []): RetroPose {
  const shaftEnd = D - rigid - bendLen, phi = -(Math.min(1, Math.max(0, retro)) * RETRO_DEG * Math.PI) / 180;
  const h = bendWalk(way, shaftEnd, bendLen, phi, plateauTurn, n, xs, ys), tipFrom: P2 = [xs[n]!, ys[n]!];
  const a1: P2 = [Math.cos(h), Math.sin(h)];
  const o = out ?? { shaftEnd: 0, phi: 0, tipFrom: [0, 0], end: [0, 0], a1: [0, 0], heading: 0 };
  o.shaftEnd = shaftEnd; o.phi = phi; o.tipFrom = tipFrom; o.a1 = a1; o.heading = h; o.end = [tipFrom[0] + a1[0] * rigid, tipFrom[1] + a1[1] * rigid];
  return o;
}
