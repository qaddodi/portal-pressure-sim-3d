// The liver weeping lymph (Mohammad 8 Dec 2026, mock v5: "I like v5", then "build it on the real thing and make it integrate well"; docs/approved/lymph-dew.md; the bead, its cycle
// and its colours are dew.ts). Three parts, laid as the mock laid them on the app's own frame of the Ascites talk's fill slide, in its pixels of that frame (LIVER_DEW_PX):
//   the glow: a pale green 12 px line along the liver's lower outline, blurred (6 px), at 0.32, faded upwards (full under the lowest point, 0.6 a little above it, nothing a
//     third of the way up the liver). His words: "I like the edges of the liver glow slightly", then "the glow not as prominent and more faded upwards". Drawn after the
//     liver's fill and before its line, so the edge stays one crisp line over it;
//   the dew: up to a hundred tries of fine beads in a band just inside that edge (22 px deep, denser and larger toward the edge), none on a vessel;
//   every fine drop, once whole, seeps straight down six of its radii with the same trail and fades to nothing as it goes (his words 8 Dec 2026: "Maybe all droplets on the
//     liver surface edge should seep down even smaller ones then disappear that way"), instead of fading in place;
//   the runners: five heavy drops at the lowest stretches that sag, let go and run down 40 to 64 px with a faint wet trail, a soft streak with no hard edge anywhere: it
//     fades in from nothing where the drop hung, fades out into the drop, and fades across its width to nothing at its sides (his words 9 Dec 2026: "the lines of the seeping
//     also need to like start faded maybe and finish faded?", "even the sides of the line should be faded? or blurred?", "shouldn't be so well demarcated").
// The edge is the liver mesh's own outline (its rim ring, the one the organ's outline is drawn on), from the lobe's tip on the right round the bottom to 38 px up past the
// outline's leftmost point, as the mock traced it; every part rides on the outline's vertices, so the scarring's reshape and the shrink carry it as they carry the liver.
// It shows wherever the engine's lymph overflows at the liver: free play and every talk, every device (his "No dew" on free play, 9 Dec 2026).
// ON THE SURFACE (his "right now when i rotate the view they seem inside on a flat plane", 10 Dec 2026). Root cause: every part was laid in the outline's own plane, x and y
// only: each drop sat at its rim vertex's depth (z about 0, the liver's middle) while the front surface there is 0.03 to 0.16 in front of it, its quad lay flat in that plane,
// and the glow was ONE flat sheet at the edge's mean depth. Face on the plane and the surface look the same; turned, the plane showed through. Now each drop is laid where its
// place in the outline meets the liver's FRONT surface (frontSurface: the triangle it lands on and where in it, so the scarring's reshape carries it), sits on that surface
// (its centre one radius out along the surface normal), is drawn facing the camera (a bead is round from every side) and, as a runner does, goes straight down from there
// (downOn: down the surface drew streaks, 10 Dec). The glow is the edge's own line in 3D (the rim's vertices where they are, not
// their outline flattened), drawn as a strip that faces the camera: face on the picture the flat sheet drew, turned a glow along the liver's real lower edge. Who is over
// whom between organs stays the figure's layer stack (scene/compositor.ts ORDER: the drops run down over the bowel, as approved); what hides a part behind the liver itself is
// which way its surface faces: each drop, and each stretch of the glow, fades out as its place turns past the liver's horizon (FACE_FADE), over a few degrees, never at once.
// (Checked 10 Dec from 14 angles against rays through the mesh: no drop the liver hides is drawn over 0.05, the liver being convex enough where the drops are.)
import { BufferGeometry, Color, CustomBlending, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector4 } from 'three';
import type { BufferAttribute } from 'three';
import { ORDER } from '../compositor.ts';
import { gate } from '../gate.ts';
import { FADE_GLSL } from '../materials/shaders.ts';
import { D_SMALL } from '../../ui/motion.ts';
import type { LookId } from '../../looks/looks.ts';
import { DRAWN_COURSES } from '../anatomy/drawn-courses.ts';
import { PLACED_VESSELS } from '../anatomy/placement.generated.ts';
import { DEW_DROP_GLSL, DEW_DROP_UNIFORMS_GLSL, DROP_BLUR, DROP_BLUR_OUT, DROP_HUE_AT, DROP_QUAD, DEW_K, DEW_LIFE_GLSL, DEW_PEAK, DEW_PERIOD_S, DEW_TRAIL_GLSL, DRIP_R, TRAIL, dewColours, dewFits,
  dewInk, dewMotion, dewRandom, dripLife, dewSize, dewDropUniforms, dropHue, dropQuad, glslNum, runLife, setDewDrop, trailLife } from './dew.ts';

type P2 = [number, number];
type P3 = [number, number, number];

/** One pixel of the mock's liver frame, in the liver mesh's own units: the frame's liver ran 396 px from its leftmost point to its lobe's tip and 308 px from its top to its lowest
 *  point; the scarred, shrunk liver of the fill slide's end is that size in these units (tests/lymph-dew.test.ts measures it). */
export const LIVER_DEW_PX = 0.0036;
/** The mock's band of fine dew inside the edge (px), its glow line's width and blur (px) and opacity, and its fade upward: full 18 px under the lowest point, 0.6 at 43 px over it,
 *  nothing at 157 px over it (the mask's stops at 425, 364 and 250 against the lowest point at 407). */
export const DEW_BAND_PX = 22;
export const GLOW = { width: 12, blur: 6, alpha: 0.32, full: -18, mid: 43, midA: 0.6, none: 157 } as const;
/** The five runners: where along the edge they hang (the share of its length from the lobe's tip, at the mock's points 25, 21, 8, 4 and 33 of its 669 px), how far they run (px) and
 *  their delay in the mock's loop (s). */
export const RUNNERS: readonly { at: number; L: number; d: number }[] = [
  { at: 0.5899, L: 64, d: 0.3 }, { at: 0.5309, L: 52, d: 1.4 }, { at: 0.2544, L: 58, d: 0.9 }, { at: 0.1224, L: 46, d: 2.0 }, { at: 0.7615, L: 40, d: 1.7 },
];
/** The mock's traced edge ran on 38 px past the outline's leftmost point, up its left side. */
export const EDGE_PAST_LEFT_PX = 38;
/** The runner's size before DEW_K (px). */
const RUN_R = 4.4;
/** Points along the edge the glow's strip is laid on. */
export const GLOW_PTS = 128;

/** The mesh's outline seen down -z, as vertex indices in order: the organ's own rim ring (`ringD` 0, the steps from the silhouette that organs/prepare.ts works out from the
 *  file's exact positions, contour.ts ringDistance) walked along the mesh's edges; the longest loop. Not the facing of the triangles worked out again here: the page's organs are the
 *  baked file's (organs/baked.ts), their positions on its grid, and there the near edge-on triangles along the rim flip, so a loop by facing broke into pieces (727 of the 2016
 *  vertices on the page's liver, 9 Dec 2026). `ringD` is stored exactly, so the ring is the same on every device. */
export function meshOutline(index: ArrayLike<number>, ringD: ArrayLike<number>): number[] {
  const on = (v: number) => ringD[v] === 0, adj = new Map<number, number[]>();
  const link = (a: number, b: number) => { const l = adj.get(a) ?? adj.set(a, []).get(a)!; if (!l.includes(b)) l.push(b); };
  for (let t = 0; t + 2 < index.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = index[t + k]!, b = index[t + ((k + 1) % 3)]!;
      if (on(a) && on(b)) { link(a, b); link(b, a); }
    }
  }
  const seen = new Set<number>();
  let best: number[] = [];
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    const loop = [s];
    seen.add(s);
    for (let prev = -1, cur = s; ;) {
      const next = adj.get(cur)!.find((v) => v !== prev && !seen.has(v));
      if (next === undefined) break;
      loop.push(next); seen.add(next); prev = cur; cur = next;
    }
    if (loop.length > best.length) best = loop;
  }
  return best;
}

/** The weeping edge on the outline `loop`: from its rightmost point (the lobe's tip) round the bottom, through its lowest point, to its leftmost point and on up its left side until
 *  38 px over it (EDGE_PAST_LEFT_PX), as the mock traced it; each way the loop's path that runs lower. Vertex indices in that order. */
export function weepingEdge(pos: ArrayLike<number>, loop: readonly number[]): number[] {
  const n = loop.length, X = (k: number) => pos[loop[k]! * 3]!, Y = (k: number) => pos[loop[k]! * 3 + 1]!;
  let lo = 0, rt = 0, lf = 0;
  for (let k = 1; k < n; k++) { if (Y(k) < Y(lo)) lo = k; if (X(k) > X(rt)) rt = k; if (X(k) < X(lf)) lf = k; }
  // (the path from the lowest point to `to` that stays lower: going round the loop one way or the other)
  const path = (to: number): number[] => {
    const fwd: number[] = [], back: number[] = [];
    for (let k = lo; ; k = (k + 1) % n) { fwd.push(k); if (k === to) break; }
    for (let k = lo; ; k = (k - 1 + n) % n) { back.push(k); if (k === to) break; }
    const mean = (p: number[]) => p.reduce((s, k) => s + Y(k), 0) / p.length;
    return mean(fwd) <= mean(back) ? fwd : back;
  };
  const right = path(rt).reverse(), left = path(lf).slice(1);
  // (on past the leftmost point, the way the path to it was going, to the vertex nearest 38 px over it)
  const step = left.length > 1 ? (left[left.length - 1]! - left[left.length - 2]! + n) % n : 1, dir = step === 1 ? 1 : -1, up = EDGE_PAST_LEFT_PX * LIVER_DEW_PX;
  for (let k = (lf + dir + n) % n, i = 0; i < n; k = (k + dir + n) % n, i++) {
    const rise = Y(k) - Y(lf);
    if (rise >= up) { if (rise - up < up - (Y(left[left.length - 1]!) - Y(lf))) left.push(k); break; }
    left.push(k);
  }
  return [...right, ...left].map((k) => loop[k]!);
}

/** Where the edge is: its points (the liver's own units, x right, y up), the arc length to each, and each point's depth (z). */
interface EdgeNow { x: Float32Array; y: Float32Array; z: Float32Array; s: Float32Array }
function edgeNow(pos: ArrayLike<number>, edge: readonly number[], out?: EdgeNow): EdgeNow {
  const n = edge.length, e = out ?? { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    const v = edge[i]! * 3;
    e.x[i] = pos[v]!; e.y[i] = pos[v + 1]!; e.z[i] = pos[v + 2]!;
    e.s[i] = i ? e.s[i - 1]! + Math.hypot(e.x[i]! - e.x[i - 1]!, e.y[i]! - e.y[i - 1]!) : 0;
  }
  return e;
}
/** The edge at `f` of its length: its point, depth and outward normal (the line's normal over 8 px of it, turned away from the liver: down at the lowest point). */
function along(e: EdgeNow, f: number, out: number): { p: P2; z: number; n: P2 } {
  const L = e.s[e.s.length - 1]!, at = (s: number): [number, number, number] => {
    const t = Math.min(L, Math.max(0, s));
    let lo = 0, hi = e.s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.s[m]! <= t) lo = m; else hi = m; }
    const k = e.s[hi]! > e.s[lo]! ? (t - e.s[lo]!) / (e.s[hi]! - e.s[lo]!) : 0;
    return [e.x[lo]! + (e.x[hi]! - e.x[lo]!) * k, e.y[lo]! + (e.y[hi]! - e.y[lo]!) * k, e.z[lo]! + (e.z[hi]! - e.z[lo]!) * k];
  };
  const s = f * L, h = 4 * LIVER_DEW_PX, p = at(s), a = at(s - h), b = at(s + h), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
  return { p: [p[0], p[1]], z: p[2], n: [out * ty / l, -out * tx / l] };
}
/** The edge at `f` of its length in 3D: its point, its unit way along and the edge vertex at or before it (its index in the edge). The way is the edge's course over `span`:
 *  from the mean of the edge over the span before the point to its mean over the span after it, so a scallop or a nodule's bump shorter than the span does not turn it. */
function edge3(e: EdgeNow, f: number, span: number): { p: P3; t: P3; i: number } {
  const L = e.s[e.s.length - 1]!, at = (s: number): { p: P3; i: number } => {
    const t = Math.min(L, Math.max(0, s));
    let lo = 0, hi = e.s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.s[m]! <= t) lo = m; else hi = m; }
    const k = e.s[hi]! > e.s[lo]! ? (t - e.s[lo]!) / (e.s[hi]! - e.s[lo]!) : 0;
    return { p: [e.x[lo]! + (e.x[hi]! - e.x[lo]!) * k, e.y[lo]! + (e.y[hi]! - e.y[lo]!) * k, e.z[lo]! + (e.z[hi]! - e.z[lo]!) * k], i: k < 0.5 ? lo : hi };
  };
  // (the mean of the edge over the span from s0, in 8 steps)
  const mean = (s0: number): P3 => {
    const m: P3 = [0, 0, 0];
    for (let j = 0; j <= 8; j++) { const q = at(s0 + (j / 8) * span).p; m[0] += q[0] / 9; m[1] += q[1] / 9; m[2] += q[2] / 9; }
    return m;
  };
  const s = f * L, c = at(s), a = mean(s - span), b = mean(s), d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
  return { p: c.p, t: [d[0] / l, d[1] / l, d[2] / l], i: c.i };
}
/** Which way the line's normal (ty, -tx) points out of the liver: down at the edge's lowest point. */
function outward(e: EdgeNow): number {
  let lo = 0;
  for (let i = 1; i < e.y.length; i++) if (e.y[i]! < e.y[lo]!) lo = i;
  const n = along(e, e.s[lo]! / e.s[e.s.length - 1]!, 1).n;
  return n[1] < 0 ? 1 : -1;
}

/** Where a point of the outline's plane (x, y) lands on the liver's FRONT surface: the triangle (its first index in the index array) and the point's weights in it. Found on the rest
 *  shape once; the reshaped surface is read through the same triangle and weights (surfaceAt), so a drop stays on its place as the scarring moves the liver. Null where no
 *  triangle covers the point. The triangles near the points are put in a grid first, so this is quick on the 60,000 of the liver. */
export interface SurfacePlace { tri: number; w: P3 }
export function frontSurface(pos: ArrayLike<number>, index: ArrayLike<number>, pts: readonly P2[]): (SurfacePlace | null)[] {
  if (!pts.length) return [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const N = 48, pad = 1e-4, cw = Math.max(1e-6, (x1 - x0) / N), ch = Math.max(1e-6, (y1 - y0) / N), cells: number[][] = Array.from({ length: N * N }, () => []);
  const cx = (x: number) => Math.min(N - 1, Math.max(0, Math.floor((x - x0) / cw))), cy = (y: number) => Math.min(N - 1, Math.max(0, Math.floor((y - y0) / ch)));
  for (let t = 0; t + 2 < index.length; t += 3) {
    const a = index[t]! * 3, b = index[t + 1]! * 3, c = index[t + 2]! * 3;
    const tx0 = Math.min(pos[a]!, pos[b]!, pos[c]!), tx1 = Math.max(pos[a]!, pos[b]!, pos[c]!);
    const ty0 = Math.min(pos[a + 1]!, pos[b + 1]!, pos[c + 1]!), ty1 = Math.max(pos[a + 1]!, pos[b + 1]!, pos[c + 1]!);
    if (tx1 < x0 - pad || tx0 > x1 + pad || ty1 < y0 - pad || ty0 > y1 + pad) continue;
    for (let i = cx(tx0 - pad); i <= cx(tx1 + pad); i++) for (let j = cy(ty0 - pad); j <= cy(ty1 + pad); j++) cells[j * N + i]!.push(t);
  }
  return pts.map(([x, y]) => {
    let best: SurfacePlace | null = null, bz = -Infinity;
    for (const t of cells[cy(y) * N + cx(x)]!) {
      const a = index[t]! * 3, b = index[t + 1]! * 3, c = index[t + 2]! * 3;
      const ax = pos[a]!, ay = pos[a + 1]!, bx = pos[b]! - ax, by = pos[b + 1]! - ay, qx = pos[c]! - ax, qy = pos[c + 1]! - ay, d = bx * qy - by * qx;
      if (Math.abs(d) < 1e-14) continue;
      const px = x - ax, py = y - ay, w1 = (px * qy - py * qx) / d, w2 = (bx * py - by * px) / d, w0 = 1 - w1 - w2;
      if (w0 < -1e-7 || w1 < -1e-7 || w2 < -1e-7) continue;
      const z = w0 * pos[a + 2]! + w1 * pos[b + 2]! + w2 * pos[c + 2]!;
      if (z > bz) { bz = z; best = { tri: t, w: [w0, w1, w2] }; }
    }
    return best;
  });
}
/** The surface at `s` now: its point and its unit normal (the mesh's own normals there, weighed as the point is; the triangle's own where the mesh has none). */
export function surfaceAt(pos: ArrayLike<number>, nrm: ArrayLike<number> | null, index: ArrayLike<number>, s: SurfacePlace): { p: P3; n: P3 } {
  const v = [index[s.tri]! * 3, index[s.tri + 1]! * 3, index[s.tri + 2]! * 3], w = s.w, p: P3 = [0, 0, 0];
  let n: P3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) { p[i]! += w[k]! * pos[v[k]! + i]!; if (nrm) n[i]! += w[k]! * nrm[v[k]! + i]!; }
  if (!nrm || Math.hypot(...n) < 1e-9) {
    const e1 = [0, 1, 2].map((i) => pos[v[1]! + i]! - pos[v[0]! + i]!), e2 = [0, 1, 2].map((i) => pos[v[2]! + i]! - pos[v[0]! + i]!);
    n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];   // (the front surface: facing the viewer at rest)
  }
  const l = Math.hypot(...n) || 1;
  return { p, n: [n[0] / l, n[1] / l, n[2] / l] };
}
/** Which way every drop goes down: straight down in the liver's frame (-y), the runners and the fine drops alike, and the side a runner's trail bows to (the liver's right, as
 *  the mock's bow went). Not down the surface (10 Dec, his "wtf are those radiating lines from the liver edge?" and "The drops have to move downwards from the liver"):
 *  down the surface follows the slope, and round the liver's lower edge the slope turns outward with the outline, so each fine drop slid down and sideways, a different
 *  way on every stretch of the edge, and its trail drew a slanted streak: a fan of lines off the edge (on screen as much sideways as down, 31 px across for 66 down on
 *  one). Straight down is down on the screen however the figure is turned about its upright, and the trail is a short vertical streak, as approved. `n` is kept for the
 *  callers' shape; it does not change the way. */
export function downOn(_n: P3, _runner: boolean): { d: P3; side: P3 } {
  return { d: [0, -1, 0], side: [1, 0, 0] };
}
/** A drop shows while its place faces the camera and fades out as its place turns past the liver's horizon: whole at the cosine FACE_FADE[1], gone at FACE_FADE[0]. */
export const FACE_FADE = [-0.1, 0.1] as const;
/** The programs' dewFacing in TypeScript: how much a drop on surface normal `n` shows to an eye that way (`toEye`, unit; both in the liver's frame). */
export function facing(n: P3, toEye: P3): number {
  const t = Math.min(1, Math.max(0, (n[0] * toEye[0] + n[1] * toEye[1] + n[2] * toEye[2] - FACE_FADE[0]) / (FACE_FADE[1] - FACE_FADE[0])));
  return t * t * (3 - 2 * t);
}

/** The glow shows while its stretch of the edge is the liver's outline and fades as it turns behind: whole at the cosine GLOW_FACE[1], gone at GLOW_FACE[0]. Not FACE_FADE:
 *  the edge IS the horizon, its normal square to the eye face on, so FACE_FADE's band (centred on the horizon) drew the glow at 0.1 to 0.56 of itself, a different share at
 *  each point, and the band went in vertical strands (his "strandy", 10 Dec). */
export const GLOW_FACE = [-0.5, -0.2] as const;
/** The glow's facing in TypeScript (GLOW_VS glowFacing): `n` the edge's normal there (unit), `toEye` unit, both in the liver's frame. */
export function glowFacing(n: P3, toEye: P3): number {
  const t = Math.min(1, Math.max(0, (n[0] * toEye[0] + n[1] * toEye[1] + n[2] * toEye[2] - GLOW_FACE[0]) / (GLOW_FACE[1] - GLOW_FACE[0])));
  return t * t * (3 - 2 * t);
}

/** How far the glow reaches past the edge (px): half its line and three of its blurs, where it has faded to nothing (glowAt): the strip's half-width and its round ends. */
export const GLOW_REACH_PX = GLOW.width / 2 + 3 * GLOW.blur;
/** A bead's place at rest in the outline's plane, as the mock laid it: a runner's centre 1 px left and 2.5 px in from the edge (its top there), a bead its depth inside it. */
function restXY(e: EdgeNow, out: number, b: LiverBead): P2 {
  const { p, n } = along(e, b.at, out), px = LIVER_DEW_PX;
  return b.run > 0 ? [p[0] - px, p[1] + 2.5 * px] : [p[0] - n[0] * b.depth, p[1] - n[1] * b.depth];
}
export interface LiverBead {
  /** where it hangs: its share of the edge's length from the lobe's tip */
  at: number;
  /** how far inside the edge (the liver's units) and its radius (the liver's units), its ink line's width (in its radii) */
  depth: number; r: number; ink: number;
  /** where in its turn it starts (0..1), and how much overflow it waits for before it shows (0..1 of the whole) */
  phase: number; th: number;
  /** a runner: how far it runs (the liver's units) and its sag (a share of that); 0 for a bead that stays */
  run: number; sag: number;
}

/** The vessels whose crossing of the edge the mock kept clear of dew ("the cava and the portal vessels cross the edge here"): the cava, the portal vein and the artery beside
 *  it, and the half-width of that gap round where they cross (px; the mock's gap ran from 252 to 318 round their crossing at 281 to 289). */
export const CROSSING = ['ivc', 'pv', 'ha'] as const;
export const CROSSING_HALF_PX = 30;
/** The stretch of x (the liver's units) where those vessels cross the edge `e`, widened by the gap's half-width; null when none crosses it. */
function crossingAt(e: EdgeNow): [number, number] | null {
  let lo = Infinity, hi = -Infinity;
  const near = (x: number, y: number) => { for (let i = 0; i < e.x.length; i++) if (Math.hypot(x - e.x[i]!, y - e.y[i]!) < 2 * LIVER_DEW_PX) return true; return false; };
  for (const id of CROSSING) {
    const pts = DRAWN_COURSES[id];
    if (!pts) continue;
    for (let i = 1; i < pts.length; i++) {
      for (let t = 0; t <= 1; t += 0.02) {
        const x = pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * t, y = pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * t;
        if (near(x, y)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      }
    }
  }
  return lo <= hi ? [lo - CROSSING_HALF_PX * LIVER_DEW_PX, hi + CROSSING_HALF_PX * LIVER_DEW_PX] : null;
}

/** The liver's dew and runners on the edge `pos`/`edge` at rest (pure: the same liver gives the same dew). The mock's own draws: its seed, its hundred tries, its sizes and spacing. */
export function liverDew(pos: ArrayLike<number>, edge: readonly number[]): LiverBead[] {
  const px = LIVER_DEW_PX, e = edgeNow(pos, edge), out = outward(e), L = e.s[e.s.length - 1]!, rnd = dewRandom(29), th = dewRandom(31);
  const placed: [number, number, number][] = [], beads: LiverBead[] = [];
  // the runners first: their drop and the run below it are kept clear of fine dew
  RUNNERS.forEach((q, k) => {
    const { p } = along(e, q.at, out), x = p[0] - px, y = p[1] + 2.5 * px;
    placed.push([x, y, RUN_R * px]);
    for (let t = 8; t <= q.L; t += 6) placed.push([p[0], p[1] - t * px, 2.2 * px]);
    const r = RUN_R * DEW_K;
    beads.push({ at: q.at, depth: -2.5 * px, r: r * px, ink: dewInk(r), phase: (k / RUNNERS.length + q.d / DEW_PERIOD_S) % 1, th: 0.55, run: q.L * px, sag: 1.5 / q.L });
  });
  // fine dew in a band just inside the edge: denser and larger toward it
  // (the mock's draws in its order: the edge point, skipped where the vessels cross; the depth, the size, the delay; and one more for each bead it drew)
  const steps = Math.floor(L / px), gap = crossingAt(e);
  for (let k = 0; k < 100; k++) {
    const f = Math.floor(rnd() * steps) / steps, { p, n } = along(e, f, out);
    if (gap && p[0] > gap[0] && p[0] < gap[1]) continue;
    const depth = Math.pow(rnd(), 1.8) * DEW_BAND_PX, r0 = dewSize(rnd) * (depth < 6 ? 1 : 0.75), x = p[0] - n[0] * (depth + r0 * 0.6) * px, y = p[1] - n[1] * (depth + r0 * 0.6) * px;
    const phase = rnd(), r = r0 * DEW_K;
    if (!dewFits(placed, x, y, r0 * px, px)) continue;
    rnd();
    beads.push({ at: f, depth: (depth + r0 * 0.6) * px, r: r * px, ink: dewInk(r), phase, th: 0.05 + 0.5 * th(), run: 0, sag: 0 });
  }
  return beads;
}

/** The glow's program in TypeScript (for the node pictures and the tests): its opacity `dPx` mock pixels from the edge and `hPx` over the edge's lowest point, at full weeping. */
export function glowAt(dPx: number, hPx: number): number {
  const phi = (x: number) => {
    const z = Math.abs(x) * 0.70710678, t = 1 / (1 + 0.3275911 * z);
    const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
    return 0.5 + 0.5 * Math.sign(x) * e;
  };
  const up = hPx < GLOW.full ? 1 : hPx < GLOW.mid ? 1 + (GLOW.midA - 1) * (hPx - GLOW.full) / (GLOW.mid - GLOW.full)
    : GLOW.midA * (1 - Math.min(1, Math.max(0, (hPx - GLOW.mid) / (GLOW.none - GLOW.mid))));
  if (up <= 0) return 0;
  return GLOW.alpha * (phi((dPx + GLOW.width / 2) / GLOW.blur) - phi((dPx - GLOW.width / 2) / GLOW.blur)) * up;
}
/** A drop's wet trail at the cycle's `turn` (the JS twin of TRAIL_VS's life): how much of its path is drawn (0..1), the path's length (the liver's units) and its opacity. A
 *  runner's path is its run; a fine drop's is its seep, DRIP_R of its radii straight down, drawn to the drop and fading with it. Under Reduce Motion there is none. */
export function trailNow(b: LiverBead, turn: number, amount: number, still: number): { len: number; L: number; a: number } {
  const sm = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const vis = sm(b.th, b.th + 0.2, amount), u = (((turn + b.phase) % 1) + 1) % 1;
  if (b.run > 0) { const t = trailLife(u); return { len: t[0], L: b.run, a: t[1] * vis * (1 - still) }; }
  const l = dripLife(u);
  return { len: l[2], L: DRIP_R * b.r, a: TRAIL.a * l[3] * vis * (1 - still) };
}
/** The dew's vertex program in TypeScript: a bead's or a runner's centre (from its `anchor`, the drop's centre at rest on the surface, and `down`, its way down: downOn), its
 *  half-size (the liver's units, across and along the screen) and its opacity, at the cycle's `turn`, the overflow's `amount` and the Reduce Motion share `still`; and how soft
 *  its edges are (radii: DROP_BLUR as it fades, dew.ts). */
export function beadNow(b: LiverBead, anchor: P3, down3: P3, turn: number, amount: number, still: number): { c: P3; size: P2; a: number; soft: number; hue: number } {
  const sm = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const vis = sm(b.th, b.th + 0.2, amount), u = (((turn + b.phase) % 1) + 1) % 1;
  let sx: number, sy: number, down = 0, a: number;
  if (b.run > 0) { const rl = runLife(u, b.sag); sx = rl[0]; sy = rl[1]; down = rl[2]; a = rl[3] * (1 - still); }
  else { const l = dripLife(u); sx = l[0] + (1 - l[0]) * still; sy = l[1] + (1 - l[1]) * still; down = l[2] * (1 - still); a = l[3] + (1 - l[3]) * still; }
  sx *= Math.max(vis, 0.001); sy *= Math.max(vis, 0.001);
  // (up the drop's way: a runner's top stays where it hung as it sags; it, and a fine drop, go down its way)
  const up = b.run > 0 ? b.r * (1 - sy) - down * b.run : -down * DRIP_R * b.r;
  const soft = DROP_BLUR * (1 - a), q = dropQuad(soft), hue = dropHue(u, b.run > 0 ? DROP_HUE_AT.run : DROP_HUE_AT.drip) * (1 - still) + still;
  const c: P3 = [anchor[0] - down3[0] * up, anchor[1] - down3[1] * up, anchor[2] - down3[2] * up];
  return { c, size: [q * b.r * sx, q * b.r * sy], a: a * vis, soft, hue };
}

/** The flags of all three of its materials (the stand-ins in materials/prototypes.ts wear them, so their programs compile under the splash: the liver binds after it). Not
 *  depth-tested: who is over whom between organs is the figure's layer stack (scene/compositor.ts ORDER); the liver hides its own weeping by which way its surface faces. */
export const WEEP_FLAGS = { transparent: true, depthTest: false, depthWrite: false, side: DoubleSide, toneMapped: false,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor } as const;

// A bead or a runner: aC its centre at rest on the surface (the liver's units), aN the surface's normal there, aW its way down (downOn), aQ the quad's corner, aB its radius,
// ink, phase and threshold, aR its run and sag. The quad faces the camera, sized in the liver's units (uScale: the liver's scale on screen), and fades as its place turns away.
const FACE_GLSL = /* glsl */ `
float dewFacing(vec3 n, vec4 mv) {
  vec3 toEye = projectionMatrix[2][3] < -0.5 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0);   // (a perspective camera: to the eye; an orthographic one: straight out)
  return smoothstep(${glslNum(FACE_FADE[0])}, ${glslNum(FACE_FADE[1])}, dot(normalize(normalMatrix * n), toEye));
}`;
const DEW_VS = /* glsl */ `
uniform float uT;
uniform float uStill;
uniform float uAmt;
uniform float uOn;
attribute vec3 aC;
attribute vec3 aN;
attribute vec3 aW;
attribute vec2 aQ;
attribute vec4 aB;
attribute vec2 aR;
varying vec2 vQ;
varying float vA;
varying float vW;
varying float vSoft;
varying float vHue;
${DEW_LIFE_GLSL}
${FACE_GLSL}
void main() {
  float vis = smoothstep(aB.w, aB.w + 0.2, uAmt), u = fract(uT + aB.z);
  // (colourless as it appears, whole in colour as it lets go: a runner as it lets go, a fine drop at the end of its hold; whole under Reduce Motion)
  vHue = mix(dewHue(u, aR.x > 0.0 ? ${glslNum(DROP_HUE_AT.run)} : ${glslNum(DROP_HUE_AT.drip)}), 1.0, uStill);
  vec2 size; float down = 0.0, a;
  if (aR.x > 0.0) {
    // (a runner sags from the top of its drop and runs; under Reduce Motion it is gone, as the mock hid it)
    vec4 rl = runLife(u, aR.y);
    size = rl.xy; down = rl.z; a = rl.w * (1.0 - uStill);
  } else {
    // (a fine drop grows at its place, holds, then seeps down fading; under Reduce Motion it holds whole at its place)
    vec4 dl = mix(dripLife(u), vec4(1.0, 1.0, 0.0, 1.0), uStill);
    size = dl.xy; down = dl.z; a = dl.w;
  }
  size *= max(vis, 0.001);
  // (as blurred as it has faded: DROP_BLUR radii when gone)
  vSoft = ${glslNum(DROP_BLUR)} * (1.0 - a);
  vA = a * vis * uOn;
  vW = aB.y;
  // (its quad grows with the blur, which reaches past the outline as far as it reaches in: dropQuad)
  float q = ${glslNum(DROP_QUAD)} + ${glslNum(DROP_BLUR_OUT)} * vSoft;
  vQ = aQ * q;
  // (down its way on the surface; a runner's top stays where it hung as it sags)
  vec3 c = aC - aW * (aR.x > 0.0 ? aB.x * (1.0 - size.y) - down * aR.x : -down * ${glslNum(DRIP_R)} * aB.x);
  vec4 mv = modelViewMatrix * vec4(c, 1.0);
  vA *= dewFacing(aN, mv);
  // (the quad faces the camera: the liver's units, times the liver's scale)
  mv.xy += aQ * q * aB.x * size * length(modelViewMatrix[0].xyz);
  gl_Position = projectionMatrix * mv;
}`;
const DEW_FS = /* glsl */ `
uniform float uPeak;
varying vec2 vQ;
varying float vA;
varying float vW;
varying float vSoft;
varying float vHue;
${DEW_DROP_UNIFORMS_GLSL}
${FADE_GLSL}
${DEW_DROP_GLSL}
void main() {
  float px = max(fwidth(vQ.x), fwidth(vQ.y));
  if (vA < 0.002 || fadedOut()) discard;
  vec4 b = dewDrop(vQ, vW, px, uStraw, uGather, uDropInk, vSoft, vHue);
  if (b.a < 0.002) discard;
  gl_FragColor = b * (vA * uPeak);
}`;
// The wet trail: for a runner a quadratic from just under the drop's centre at rest, bowing to its side (aS), to 0.2 of its radius that side at the run's end (the mock's path);
// for a fine drop (aD 1) straight down its way (aW) from its centre at rest along its seep, drawn to the drop and fading with it. A soft streak (dew.ts TRAIL), its width across
// the path as the camera sees it, fading with the drop as its place turns away.
const TRAIL_VS = /* glsl */ `
uniform float uT;
uniform float uStill;
uniform float uAmt;
uniform float uOn;
uniform float uPx;
attribute vec3 aC;
attribute vec3 aN;
attribute vec3 aW;
attribute vec3 aS;
attribute vec2 aV;
attribute vec4 aB;
attribute float aD;
varying float vV;
varying float vX;
varying float vHalf;
varying float vA;
varying float vLen;
varying float vOut;
${DEW_LIFE_GLSL}
${FACE_GLSL}
void main() {
  float r = aB.x, L = aB.z, v = aV.x, bow = 1.0 - aD, u = fract(uT + aB.y);
  vec3 s0 = aC + aW * (0.2 * r * bow), s1 = s0 + aS * (0.6 * r * bow) + aW * (0.5 * L), s2 = s0 + aS * (0.2 * r * bow) + aW * L;
  vec3 p = mix(mix(s0, s1, v), mix(s1, s2, v), v), t = 2.0 * (1.0 - v) * (s1 - s0) + 2.0 * v * (s2 - s1);
  vec4 dl = dripLife(u);
  vec2 trail = aD > 0.5 ? vec2(dl.z, ${glslNum(TRAIL.a)} * dl.w) : trailLife(u);
  vHalf = ${glslNum(TRAIL.half)} * r;
  vX = aV.y * (vHalf + 2.0 * uPx);
  vV = v;
  vLen = trail.x;
  vOut = min(${glslNum(TRAIL.fadeOutR)} * r / L, ${glslNum(TRAIL.fadeOutMax)});
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vA = trail.y * smoothstep(aB.w, aB.w + 0.2, uAmt) * uOn * (1.0 - uStill) * dewFacing(aN, mv);
  // (across the path as the camera sees it; straight across the screen where the camera looks along it)
  vec2 ts = (modelViewMatrix * vec4(t, 0.0)).xy, side = dot(ts, ts) > 1e-12 ? normalize(vec2(-ts.y, ts.x)) : vec2(1.0, 0.0);
  mv.xy += side * vX * length(modelViewMatrix[0].xyz);
  gl_Position = projectionMatrix * mv;
}`;
const TRAIL_FS = /* glsl */ `
uniform vec3 uTrail;
varying float vV;
varying float vX;
varying float vHalf;
varying float vA;
varying float vLen;
varying float vOut;
${FADE_GLSL}
${DEW_TRAIL_GLSL}
void main() {
  float px = fwidth(vX);
  if (vA < 0.002 || vV > vLen || fadedOut()) discard;
  float a = dewTrail(vV, vLen, vX, vHalf, px, vOut) * vA;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uTrail * a, a);
}`;
// The glow: a strip along the edge in 3D (aC its points, aT the edge's way there, aN the surface's normal there), as wide as the glow's reach each side, across the edge as
// the camera sees it, and round at its two ends (aE.y: how far past an end, in reaches). Its pixel is the distance to the edge's line (vD) and its height in the liver
// (vY): a 12 px line blurred by 6 px (the difference of two normal curves), times the fade upward, times how much its stretch faces the camera.
const GLOW_VS = /* glsl */ `
uniform float uReach;
attribute vec3 aC;
attribute vec3 aT;
attribute vec3 aN;
attribute vec2 aE;
varying vec2 vD;
varying float vY;
varying float vF;
void main() {
  vec3 c = aC + aT * (aE.y * uReach);
  vec4 mv = modelViewMatrix * vec4(c, 1.0);
  float s = length(modelViewMatrix[0].xyz);
  vec2 ts = (modelViewMatrix * vec4(aT, 0.0)).xy, side = dot(ts, ts) > 1e-12 ? normalize(vec2(-ts.y, ts.x)) : vec2(1.0, 0.0);
  vec2 o = side * (aE.x * uReach * s);
  mv.xy += o;
  vD = vec2(aE.x, aE.y) * uReach;
  // (the corner's height in the liver's own frame: the point's, and the offset taken back into it)
  vY = c.y + dot(modelViewMatrix[1].xyz, vec3(o, 0.0)) / (s * s);
  vec3 toEye = projectionMatrix[2][3] < -0.5 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0);
  vF = smoothstep(${glslNum(GLOW_FACE[0])}, ${glslNum(GLOW_FACE[1])}, dot(normalize(normalMatrix * aN), toEye));
  gl_Position = projectionMatrix * mv;
}`;
const GLOW_FS = /* glsl */ `
uniform float uLow;
uniform float uPx;
uniform float uGlow;
uniform vec3 uGlowC;
varying vec2 vD;
varying float vY;
varying float vF;
${FADE_GLSL}
float dewPhi(float x) {
  float z = abs(x) * 0.70710678, t = 1.0 / (1.0 + 0.3275911 * z);
  float e = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-z * z);
  return 0.5 + 0.5 * sign(x) * e;
}
void main() {
  if (uGlow < 0.002 || vF < 0.002 || fadedOut()) discard;
  float h = (vY - uLow) / uPx;
  float up = h < ${GLOW.full.toFixed(1)} ? 1.0 : h < ${GLOW.mid.toFixed(1)} ? mix(1.0, ${GLOW.midA.toFixed(2)}, (h - ${GLOW.full.toFixed(1)}) / ${(GLOW.mid - GLOW.full).toFixed(1)})
    : mix(${GLOW.midA.toFixed(2)}, 0.0, clamp((h - ${GLOW.mid.toFixed(1)}) / ${(GLOW.none - GLOW.mid).toFixed(1)}, 0.0, 1.0));
  if (up <= 0.0) discard;
  float x = length(vD) / uPx, hw = ${(GLOW.width / 2).toFixed(1)}, b = ${GLOW.blur.toFixed(1)};
  float a = ${GLOW.alpha.toFixed(2)} * (dewPhi((x + hw) / b) - dewPhi((x - hw) / b)) * up * uGlow * vF;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uGlowC * a, a);
}`;
/** The programs, for the GLSL compile test (src/debug/gl-auto.ts reads GL_PROGRAMS). */
export const GL_PROGRAMS = [
  { name: 'liver dew', vs: DEW_VS, fs: DEW_FS },
  { name: 'liver dew trail', vs: TRAIL_VS, fs: TRAIL_FS },
  { name: 'liver dew glow', vs: GLOW_VS, fs: GLOW_FS },
] as const;

/** The liver's weeping: three meshes in its group. `bind` once the liver is built; `step` each frame; true while anything moves. */
export class LiverWeep {
  readonly group = new Group();
  beads: readonly LiverBead[] = [];
  private dew: Mesh | null = null;
  private trail: Mesh | null = null;
  /** each drop's trail strip in the trail mesh: its first vertex and how many */
  private trailFrom: [number, number][] = [];
  private glow: Mesh | null = null;
  private pos: BufferAttribute | null = null;
  private nrm: BufferAttribute | null = null;
  private hull: BufferAttribute | null = null;
  private index: ArrayLike<number> = [];
  /** each drop's place on the liver's front surface (frontSurface), found on the rest shape */
  private places: SurfacePlace[] = [];
  /** each drop's way down and its side now (downOn), and its surface normal: what the programs read */
  private ways: { d: P3; side: P3; n: P3 }[] = [];
  private edge: number[] = [];
  private now: EdgeNow | null = null;
  private out = 1;
  private version = -1;
  private turn = 0;
  private stillK = NaN;
  private at = -1;
  private look: LookId = 'light';
  private fade: { value: number } = { value: 1 };
  private readonly uDew: Record<string, { value: unknown }>;
  private readonly uTrail: Record<string, { value: unknown }>;
  private readonly uGlow: Record<string, { value: unknown }>;
  constructor() {
    this.group.name = 'liver-weep'; this.group.matrixAutoUpdate = false;
    const life = () => ({ uT: { value: 0 }, uStill: { value: 0 }, uAmt: { value: 0 }, uOn: { value: 0 } });
    this.uDew = { ...life(), uPeak: { value: DEW_PEAK }, ...dewDropUniforms() };
    this.uTrail = { ...life(), uPx: { value: LIVER_DEW_PX }, uTrail: { value: new Color() } };
    this.uGlow = {
      uLow: { value: 0 }, uPx: { value: LIVER_DEW_PX }, uGlow: { value: 0 }, uGlowC: { value: new Color() }, uReach: { value: GLOW_REACH_PX * LIVER_DEW_PX } };
  }
  get bound(): boolean { return this.pos !== null; }
  /** Where the cycle stands (0..1 of a turn) and how far Reduce Motion holds it still (0..1). */
  get cycle(): { turn: number; still: number } { return { turn: this.turn, still: Number.isNaN(this.stillK) ? 0 : this.stillK }; }
  /** Whether the dew, its trails and its glow are drawn now. */
  get drawn(): { dew: boolean; trail: boolean; glow: boolean } { return { dew: !!this.dew?.visible, trail: !!this.trail?.visible, glow: !!this.glow?.visible }; }
  /** Each bead's centre at rest now (the liver's units, on its surface): what the dew's program reads (for the tests and the node pictures). */
  anchors(): P3[] {
    const C = this.dew?.geometry.getAttribute('aC');
    return C ? this.beads.map((_, i) => [C.getX(i * 4), C.getY(i * 4), C.getZ(i * 4)] as P3) : [];
  }
  /** Each bead's place on the surface now: the point under it, its normal, its way down and its trail's side (the liver's units). */
  surface(): { p: P3; n: P3; d: P3; side: P3 }[] {
    const pos = this.pos;
    if (!pos) return [];
    return this.places.map((pl, i) => ({ p: surfaceAt(pos.array as ArrayLike<number>, null, this.index, pl).p, n: this.ways[i]!.n, d: this.ways[i]!.d, side: this.ways[i]!.side }));
  }
  /** The glow's points along the edge (the liver's units, in 3D) and the edge's lowest height now. */
  glowEdge(): { pts: P3[]; low: number } {
    const C = this.glow?.geometry.getAttribute('aC');
    return { pts: C ? Array.from({ length: GLOW_PTS }, (_, k) => [C.getX((k + 1) * 2), C.getY((k + 1) * 2), C.getZ((k + 1) * 2)] as P3) : [], low: this.uGlow.uLow!.value as number };
  }

  /** The glow's way along the edge at each of its points (unit, the liver's units, in 3D): what its program lays each cross-section across. */
  glowWays(): P3[] {
    const T = this.glow?.geometry.getAttribute('aT');
    return T ? Array.from({ length: GLOW_PTS }, (_, k) => [T.getX((k + 1) * 2), T.getY((k + 1) * 2), T.getZ((k + 1) * 2)] as P3) : [];
  }

  /** The glow's normal at each of its points (unit, the liver's units): what its program fades it by. */
  glowNormals(): P3[] {
    const N = this.glow?.geometry.getAttribute('aN');
    return N ? Array.from({ length: GLOW_PTS }, (_, k) => [N.getX((k + 1) * 2), N.getY((k + 1) * 2), N.getZ((k + 1) * 2)] as P3) : [];
  }

  /** Lays the weeping on the liver's geometry (its rest shape: the liver is built at rest); `fade` is the liver's own dissolve uniform, so the weeping goes with the liver on the dive. */
  bind(geometry: BufferGeometry, fade: { value: number } = { value: 1 }): void {
    if (this.pos) return;
    this.fade = fade;
    this.uDew.fade = fade; this.uTrail.fade = fade; this.uGlow.fade = fade;
    const pos = geometry.getAttribute('position') as BufferAttribute, idx = geometry.index, ring = geometry.getAttribute('ringD');
    if (!idx || !ring) return;
    const P = pos.array as ArrayLike<number>;
    this.edge = weepingEdge(P, meshOutline(idx.array as ArrayLike<number>, ring.array as ArrayLike<number>));
    if (this.edge.length < 8) return;
    this.now = edgeNow(P, this.edge);
    this.out = outward(this.now);
    const beads = liverDew(P, this.edge);
    // (each drop's place in the outline's plane, as the mock laid it, taken to the liver's front surface there; one that lands on none is left out)
    // (a place just past the outline, as the left side's runner's is (the mock hung it 1 px left of the edge where the edge runs up), is taken in along the edge's normal to
    //  the first point on the surface, a pixel at a time)
    const xy = beads.map((b) => restXY(this.now!, this.out, b)), IX = idx.array as ArrayLike<number>, found = frontSurface(P, IX, xy);
    for (let k = 1; k <= DEW_BAND_PX && found.some((f) => !f); k++) {
      const miss = found.flatMap((f, i) => (f ? [] : [i])), n = miss.map((i) => along(this.now!, beads[i]!.at, this.out).n);
      frontSurface(P, IX, miss.map((i, j) => [xy[i]![0] - n[j]![0] * k * LIVER_DEW_PX, xy[i]![1] - n[j]![1] * k * LIVER_DEW_PX] as P2)).forEach((f, j) => { found[miss[j]!] = f; });
    }
    this.beads = beads.filter((_, i) => found[i]); this.places = found.filter((f): f is SurfacePlace => !!f);
    this.pos = pos; this.nrm = (geometry.getAttribute('normal') as BufferAttribute | undefined) ?? null; this.index = idx.array as ArrayLike<number>;
    // the beads and the runners: one quad each
    const n = this.beads.length, C = new Float32Array(n * 12), Q = new Float32Array(n * 8), B = new Float32Array(n * 16), R = new Float32Array(n * 8), I: number[] = [];
    const N3 = () => new Float32BufferAttribute(new Float32Array(n * 12), 3);
    this.beads.forEach((b, i) => {
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([qx, qy], k) => {
        const v = i * 4 + k;
        Q.set([qx!, qy!], v * 2); B.set([b.r, b.ink, b.phase, b.th], v * 4); R.set([b.run, b.sag], v * 2);
      });
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('aC', new Float32BufferAttribute(C, 3)); g.setAttribute('aN', N3()); g.setAttribute('aW', N3()); g.setAttribute('aQ', new Float32BufferAttribute(Q, 2));
    g.setAttribute('aB', new Float32BufferAttribute(B, 4)); g.setAttribute('aR', new Float32BufferAttribute(R, 2));
    g.setIndex(I);
    this.dew = new Mesh(g, new ShaderMaterial({ name: 'liver dew', vertexShader: DEW_VS, fragmentShader: DEW_FS, uniforms: this.uDew, ...WEEP_FLAGS }));
    this.dew.name = 'liver-weep/dew'; this.dew.frustumCulled = false; this.dew.renderOrder = ORDER.liverWeep;
    // the trails: a strip for every drop, 16 steps along a runner's bowed run, 8 down a fine drop's straight seep
    const tc: number[] = [], tv: number[] = [], tb: number[] = [], td: number[] = [], ti: number[] = [];
    this.trailFrom = [];
    this.beads.forEach((b) => {
      const S = b.run > 0 ? 16 : 8, a0 = tc.length / 3;
      this.trailFrom.push([a0, (S + 1) * 2]);
      for (let k = 0; k <= S; k++) for (const side of [-1, 1]) { tc.push(0, 0, 0); tv.push(k / S, side); tb.push(b.r, b.phase, b.run > 0 ? b.run : DRIP_R * b.r, b.th); td.push(b.run > 0 ? 0 : 1); }
      for (let k = 0; k < S; k++) { const a = a0 + k * 2; ti.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    });
    const tg = new BufferGeometry();
    tg.setAttribute('position', new Float32BufferAttribute(new Float32Array(tc.length), 3));
    tg.setAttribute('aC', new Float32BufferAttribute(tc, 3)); tg.setAttribute('aV', new Float32BufferAttribute(tv, 2)); tg.setAttribute('aB', new Float32BufferAttribute(tb, 4));
    for (const k of ['aN', 'aW', 'aS']) tg.setAttribute(k, new Float32BufferAttribute(new Float32Array(tc.length), 3));
    tg.setAttribute('aD', new Float32BufferAttribute(td, 1));
    tg.setIndex(ti);
    this.trail = new Mesh(tg, new ShaderMaterial({ name: 'liver dew trail', vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, uniforms: this.uTrail, ...WEEP_FLAGS }));
    this.trail.name = 'liver-weep/trail'; this.trail.frustumCulled = false; this.trail.renderOrder = ORDER.liverWeepTrail;
    // the glow: a strip along the edge, two corners at each of its points and a round end past each end (sync lays them)
    this.hull = (geometry.getAttribute('hullN') ?? geometry.getAttribute('normal')) as BufferAttribute;
    const gv = (GLOW_PTS + 2) * 2, gg = new BufferGeometry(), gi: number[] = [], ge = new Float32Array(gv * 2);
    for (let k = 0; k < GLOW_PTS + 2; k++) for (const [j, side] of [-1, 1].entries()) ge.set([side, k === 0 ? -1 : k === GLOW_PTS + 1 ? 1 : 0], (k * 2 + j) * 2);
    for (let k = 0; k < GLOW_PTS + 1; k++) { const a = k * 2; gi.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    gg.setAttribute('position', new Float32BufferAttribute(new Float32Array(gv * 3), 3));
    for (const k of ['aC', 'aT', 'aN']) gg.setAttribute(k, new Float32BufferAttribute(new Float32Array(gv * 3), 3));
    gg.setAttribute('aE', new Float32BufferAttribute(ge, 2)); gg.setIndex(gi);
    this.glow = new Mesh(gg, new ShaderMaterial({ name: 'liver dew glow', vertexShader: GLOW_VS, fragmentShader: GLOW_FS, uniforms: this.uGlow, ...WEEP_FLAGS }));
    this.glow.name = 'liver-weep/glow'; this.glow.frustumCulled = false; this.glow.renderOrder = ORDER.liverWeepGlow;
    for (const m of [this.glow, this.trail, this.dew]) { gate(m, 0); this.group.add(m); }
    this.applyLook(this.look);
    this.sync();
  }

  applyLook(look: LookId): void {
    this.look = look;
    const c = dewColours(look);
    setDewDrop(this.uDew, c);
    (this.uTrail.uTrail!.value as Color).setRGB(...c.trail); (this.uGlow.uGlowC!.value as Color).setRGB(...c.glow);
  }

  /** Puts every part where the liver's edge is now (after the scarring reshaped it): its anchors, the glow's points and its quad. */
  private sync(): void {
    const pos = this.pos, dew = this.dew, trail = this.trail, glow = this.glow;
    if (!pos || !dew || !trail || !glow) return;
    const P = pos.array as ArrayLike<number>, e = this.now = edgeNow(P, this.edge, this.now ?? undefined), nrm = this.nrm ? this.nrm.array as ArrayLike<number> : null;
    const dg = dew.geometry, tg = trail.geometry, at = (g: BufferGeometry, k: string) => g.getAttribute(k) as BufferAttribute;
    const C = at(dg, 'aC'), DN = at(dg, 'aN'), DW = at(dg, 'aW'), T = at(tg, 'aC'), TN = at(tg, 'aN'), TW = at(tg, 'aW'), TS = at(tg, 'aS');
    this.ways = [];
    this.beads.forEach((b, i) => {
      // (the drop sits on the surface at its place: its centre at rest one radius out along the normal; its trail sets off from there, down its way)
      const { p, n } = surfaceAt(P, nrm, this.index, this.places[i]!), w = downOn(n, b.run > 0), c: P3 = [p[0] + n[0] * b.r, p[1] + n[1] * b.r, p[2] + n[2] * b.r];
      this.ways.push({ ...w, n });
      for (let k = 0; k < 4; k++) { C.setXYZ(i * 4 + k, ...c); DN.setXYZ(i * 4 + k, ...n); DW.setXYZ(i * 4 + k, ...w.d); }
      const [a0, m] = this.trailFrom[i]!;
      for (let k = 0; k < m; k++) { T.setXYZ(a0 + k, ...c); TN.setXYZ(a0 + k, ...n); TW.setXYZ(a0 + k, ...w.d); TS.setXYZ(a0 + k, ...w.side); }
    });
    for (const a of [C, DN, DW, T, TN, TW, TS]) a.needsUpdate = true;
    // the glow's points: the edge at equal steps of its length
    let low = Infinity;
    for (let i = 0; i < e.x.length; i++) low = Math.min(low, e.y[i]!);
    // (the strip: the edge at equal steps of its length, where it is in 3D, its way there and the surface's normal; an end's round cap sits on the end, pushed past it. The way is
    //  the edge's course over the strip's own width, 2 reaches: over 8 px the scarred rim's scallops and bumps turned it 10 to 36 degrees from one point to the next, the cross-
    //  sections crossed and each fold drew a streak across the edge, his "radiating lines", 10 Dec)
    const gg = glow.geometry, GC = at(gg, 'aC'), GT = at(gg, 'aT'), GN = at(gg, 'aN'), hull = this.hull ? this.hull.array as ArrayLike<number> : null;
    const span = 2 * GLOW_REACH_PX * LIVER_DEW_PX;
    // (its normal: the rim's, the mean over the same span each side, weighed down to nothing at its ends, so one vertex's tilt does not light or dim its point alone)
    const L = e.s[e.s.length - 1]!, normalAt = (f: number): P3 => {
      if (!hull) return [0, 0, 1];
      const m: P3 = [0, 0, 0];
      for (let i = 0; i < this.edge.length; i++) {
        const g = 1 - Math.abs(e.s[i]! - f * L) / span;
        if (g <= 0) continue;
        const v = this.edge[i]! * 3; m[0] += g * hull[v]!; m[1] += g * hull[v + 1]!; m[2] += g * hull[v + 2]!;
      }
      const l = Math.hypot(...m) || 1;
      return [m[0] / l, m[1] / l, m[2] / l];
    };
    for (let k = 0; k < GLOW_PTS + 2; k++) {
      const f = Math.min(GLOW_PTS - 1, Math.max(0, k - 1)) / (GLOW_PTS - 1), q = edge3(e, f, span), n = normalAt(f);
      for (let j = 0; j < 2; j++) { GC.setXYZ(k * 2 + j, ...q.p); GT.setXYZ(k * 2 + j, ...q.t); GN.setXYZ(k * 2 + j, ...n); }
    }
    for (const a of [GC, GT, GN]) a.needsUpdate = true;
    this.uGlow.uLow!.value = low;
    this.version = pos.version;
  }

  /** One frame. `amount`: how much the liver's overflow makes (0..1, eased); `on`: the slide's ask (0..1, eased); `dim`: the organs' dim; `rate`: the flow's eased rate (the cycle
   *  runs with it; 0 paused); `liver`: the liver's matrix in the organs' group. True while anything moves. */
  step(now: number, amount: number, on: number, dim: number, rate: number, liver: Matrix4): boolean {
    const dt = this.at < 0 ? 0 : Math.min(100, Math.max(0, now - this.at));
    this.at = now;
    const dew = this.dew, trail = this.trail, glow = this.glow;
    if (!dew || !trail || !glow || !this.pos) return false;
    // (nothing is drawn while the liver is dissolved away: the dive, the Circuit)
    const k = this.fade.value > 0.001 ? amount * on * dim : 0, shows = gate(dew, k, 0.002);
    gate(trail, k, 0.002); gate(glow, k, 0.002);
    if (!shows) return false;
    if (this.pos.version !== this.version) this.sync();
    if (!this.group.matrix.equals(liver)) { this.group.matrix.copy(liver); this.group.matrixWorldNeedsUpdate = true; }
    for (const u of [this.uDew, this.uTrail]) { u.uAmt!.value = amount; u.uOn!.value = on * dim; }
    this.uGlow.uGlow!.value = amount * on * dim;
    // (Reduce Motion: every bead eases whole and holds still over D_SMALL, the runners go; never in one frame)
    const goal = dewMotion.still ? 1 : 0;
    let moving = false;
    if (Number.isNaN(this.stillK)) this.stillK = goal;
    else if (this.stillK !== goal) { const s = dt / D_SMALL, gap = goal - this.stillK; this.stillK = Math.abs(gap) <= s ? goal : this.stillK + Math.sign(gap) * s; moving = true; }
    this.uDew.uStill!.value = this.stillK; this.uTrail.uStill!.value = this.stillK;
    const run = Math.max(0, rate) * (1 - this.stillK);
    if (run > 0) { this.turn = (this.turn + (dt / 1000 / DEW_PERIOD_S) * run) % 1; this.uDew.uT!.value = this.turn; this.uTrail.uT!.value = this.turn; moving = true; }
    return moving;
  }

  dispose(): void {
    for (const m of [this.dew, this.trail, this.glow]) if (m) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); }
  }
}
