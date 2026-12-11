// The lobule's network, as pure numbers (no three.js, no DOM): a port of the 2D app's `build()` in src/ui/lobule-zoom.js, in lobule radii
// (R = 1, centre at 0,0, the 2D app's y-down plane; the view maps y to up). One representative lobule: a portal triad at each of the six
// corners, inlet venules along the edges, sinusoids in three generations merging toward the central vein, anastomoses, arterioles into the
// first stretch of the sinusoids, and the lymph: the portal tract's lymphatic, the terminal lymphatics along the edges and the space of Disse
// beside each sinusoid. The bile layer is not drawn here (it is not one of B8's rows).
// Same seed (7) and same order of random draws as the 2D build, so the 3D lobule is the same lobule.

import { flareAt, sinK } from './from2d/lobule-mouths.generated.js';
import { lymphRuns, resampleRun, lyTaper } from './lymph.ts';
import { RS0, SIN_NARROW, DUCT_R, AN_K } from './sizes.ts';
import { SCREEN_DITHER_GLSL } from '../materials/shaders.ts';
import { bendNetSteps } from './weld-bend.ts';

export type P2 = [number, number];

/** What a course is. pv/ha/bd/lv/cv are seen end-on in the 2D picture and run along the lobule's axis in 3D. */
export type TubeKind = 'pv' | 'ha' | 'bd' | 'lv' | 'in' | 's0' | 's1' | 's2' | 'an' | 'cv' | 'tw' | 'lt' | 'ly';
export const AXIAL_KINDS: ReadonlySet<TubeKind> = new Set(['pv', 'ha', 'bd', 'lv', 'cv']);

export interface Course {
  id: number;
  kind: TubeKind;
  /** Points along the course, N of them, evenly spaced by length. Blood courses run with the blood (portal to central); `lt` runs toward its triad; `ly` runs from the limiting plate inward (the lymph itself runs the other way, out). */
  pts: P2[];
  /** Length in lobule radii. */
  len: number;
  /** Each point's distance from the centre, in lobule radii. */
  rho: number[];
  lvl?: number; tri?: number; edge?: number; sign?: number;
  /** The sinusoid a space-of-Disse course sits beside. */
  sib?: number;
  parent?: number;
  /** A lymph channel's two ends (first, last) that join nothing: they taper to a thread (lymph.ts endTaper). */
  free?: [boolean, boolean];
}

export interface Triad { i: number; x: number; y: number; a: number; ha: P2; bd: P2; lv: P2; pv: number; haT: number; bdT: number; lvT: number }
export interface Cell { x: number; y: number; a: number; l: number; w: number; tone: number; nu: number; q: number; drop: number; jx: number; jy: number; ja: number }
export interface Stellate { x: number; y: number; a: number; nx: number; ny: number }

export interface LobuleNet {
  R: 1;
  rs0: number; rsN: number; rcv0: number; rt: number;
  courses: Course[];
  triads: Triad[];
  corners: P2[];
  cells: Cell[];
  stellate: Stellate[];
  /** The three portal-to-central septa of advanced cirrhosis. */
  septa: P2[][];
  /** Joins between courses (where they meet), for the view's small spheres. */
  joins: { x: number; y: number; r: number }[];
}

/** Samples a course has (the 2D app's N_SAMPLES). */
export const N = 40;
/** The triad's layout (lobule-tract-labels.js): the small vessels sit TRIAD_D of R out, the arteriole and ductule TRIAD_A radians either side of the outward ray. */
export const TRIAD_D = 0.09, TRIAD_A = 0.98;
export { RS0, SIN_NARROW, DUCT_R, AN_K };
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function rng(seed: number): () => number { let q = seed >>> 0; return () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; }

/** A dense curve f(u), u 0..1, resampled to N points evenly spaced along its length. */
export function curve(f: (u: number) => P2, m = 160): { pts: P2[]; len: number } {
  const d: P2[] = [], L = [0];
  for (let i = 0; i <= m; i++) d.push(f(i / m));
  for (let i = 1; i <= m; i++) L.push(L[i - 1]! + Math.hypot(d[i]![0] - d[i - 1]![0], d[i]![1] - d[i - 1]![1]));
  const len = L[m] || 1e-6, pts: P2[] = [];
  let j = 0;
  for (let k = 0; k < N; k++) {
    const t = (len * k) / (N - 1);
    while (j < m - 1 && L[j + 1]! < t) j++;
    const w = clamp((t - L[j]!) / (L[j + 1]! - L[j]! || 1), 0, 1);
    pts.push([lerp(d[j]![0], d[j + 1]![0], w), lerp(d[j]![1], d[j + 1]![1], w)]);
  }
  return { pts, len };
}

/** The point a fraction u along a polyline. */
export function at(pts: readonly P2[], u: number): P2 {
  const f = clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i;
  return [lerp(pts[i]![0], pts[i + 1]![0], t), lerp(pts[i]![1], pts[i + 1]![1], t)];
}

/** A point on an inlet venule (lobule-look.js inletPoint): half-way along the edge, bowed in toward the centre, leaving the triad with the 2D app's slope and arriving flat. */
export const INLET_LEAN = 0.8 * Math.PI, INLET_MID = Math.sin(0.8 * Math.PI);
export function inletBow(u: number): number { const u2 = u * u, u3 = u2 * u; return INLET_LEAN * (u3 - 2 * u2 + u) + INLET_MID * (3 * u2 - 2 * u3); }
export function inletPoint(A: P2, B: P2, n: P2, bow: number, u: number): P2 {
  const g = bow * inletBow(u);
  return [A[0] + (B[0] - A[0]) * 0.5 * u + n[0] * g, A[1] + (B[1] - A[1]) * 0.5 * u + n[1] * g];
}
const rimToward = (c: P2, p: P2, r: number): P2 => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1; return [c[0] + (dx / l) * r, c[1] + (dy / l) * r]; };

/** How far out across the hexagon a point is, 0 at the centre, 1 on the edge (lobule-zoom.js hexFrac). */
export function hexFrac(x: number, y: number): number {
  let m = 0;
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; m = Math.max(m, (x * Math.cos(a) + y * Math.sin(a)) / 0.8660254); }
  return m;
}
/** Rappaport zone of a place across the lobule (q 0 at the central vein, 1 at the portal edge): 1 periportal, 2 midzonal, 3 pericentral. */
export const zoneOf = (q: number): 1 | 2 | 3 => (q > 0.66 ? 1 : q > 0.36 ? 2 : 3);

/** `bend: false` builds the same net without `bendNet` (the unbent twin the kink test measures a course against); the runtime never passes it. */
export function buildLobule(seed = 7, opts: { bend?: boolean } = {}): LobuleNet {
  const g = buildLobuleSteps(seed, opts);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}
/** `buildLobule` in steps (a bend pass, the lymph runs): the scene's boot runs one per task. */
export function* buildLobuleSteps(seed = 7, opts: { bend?: boolean } = {}): Generator<void, LobuleNet, unknown> {
  const r = rng(seed);
  const R = 1, cx = 0, cy = 0;
  const rs0 = RS0, rsN = rs0 * SIN_NARROW, rcv0 = 0.07, rt = 0.1;
  const C: P2[] = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)] as P2);
  const courses: Course[] = [];
  const joins: LobuleNet['joins'] = [];
  const add = (kind: TubeKind, c: { pts: P2[]; len: number }, o: Partial<Course> = {}): Course => {
    const t: Course = { id: courses.length, kind, pts: c.pts, len: c.len, rho: c.pts.map(([x, y]) => Math.hypot(x - cx, y - cy)), ...o };
    courses.push(t);
    return t;
  };
  const join = (x: number, y: number, rSmall: number) => { joins.push({ x, y, r: clamp(rSmall * 1.2, 0.006, 0.03) }); };
  const polar = (x: number, y: number): [number, number] => [Math.hypot(x - cx, y - cy), Math.atan2(y - cy, x - cx)];
  const unwrap = (a: number, ref: number) => a + Math.round((ref - a) / TAU) * TAU;
  const dot = (x: number, y: number) => curve((u) => [x + (u - 0.5) * 0.06, y], 4);
  const radial = (p0: P2, p1: P2, amp: number) => {
    const [r0, a0] = polar(...p0); let [r1, a1] = polar(...p1); a1 = unwrap(a1, a0);
    const ph = r() * TAU, fq = 1.2 + r() * 1.2;
    return curve((u) => {
      const e = u * u * (3 - 2 * u), rr = lerp(r0, r1, u);
      const a = lerp(a0, a1, e) + (amp * Math.sin(Math.PI * u) * Math.sin(fq * TAU * u + ph)) / Math.max(rr, 0.01);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
  };

  // Portal triads at the six corners (venule, arteriole, ductule; the lymphatic is added with the lymph below)
  const triads: Triad[] = C.map(([x, y], i) => {
    const a = Math.atan2(y - cy, x - cx), d = TRIAD_D;
    const ha: P2 = [x + Math.cos(a + TRIAD_A) * d, y + Math.sin(a + TRIAD_A) * d];
    const bd: P2 = [x + Math.cos(a - TRIAD_A) * d, y + Math.sin(a - TRIAD_A) * d];
    const lv: P2 = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    return { i, x, y, a, ha, bd, lv, pv: add('pv', dot(x, y), { tri: i }).id, haT: add('ha', dot(...ha), { tri: i }).id, bdT: add('bd', dot(...bd), { tri: i }).id, lvT: -1 };
  });

  // Inlet venules from each triad along both of its edges, a little inside the lobule
  const inletF = (i: number, dir: number) => {
    const A = C[i]!, B = C[(i + dir + 6) % 6]!, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, nl = Math.hypot(cx - mx, cy - my);
    const n: P2 = [(cx - mx) / nl, (cy - my) / nl], bow = 0.03;
    return (u: number) => inletPoint(A, B, n, bow, u);
  };
  const inlets: Course[] = [];
  const inletFs: ((u: number) => P2)[] = [];
  for (let i = 0; i < 6; i++) for (const dir of [1, -1]) {
    const f = inletF(i, dir), t = add('in', curve(f), { tri: i });
    inlets[i * 2 + (dir > 0 ? 0 : 1)] = t; inletFs[t.id] = f;
  }
  for (const tr of triads) join(tr.x, tr.y, 0.011);
  for (let e = 0; e < 6; e++) { const a = inlets[e * 2]!, q = a.pts[N - 1]!; join(q[0], q[1], 0.009); }

  // Sinusoids, three generations merging pairwise toward the central vein
  const N0 = 8;
  const s0: { p: P2; inl: Course; e: number; k: number }[] = [];
  for (let e = 0; e < 6; e++) for (let k = 0; k < N0; k++) {
    const tt = (k + 0.5) / N0 + (r() - 0.5) * (0.3 / N0);
    const inl = tt < 0.5 ? inlets[e * 2]! : inlets[((e + 1) % 6) * 2 + 1]!;
    const u = clamp(tt < 0.5 ? tt / 0.5 : (1 - tt) / 0.5, 0.08, 0.95);
    s0.push({ p: inletFs[inl.id]!(u), inl, e, k });
  }
  const rho1 = 0.6, rho2 = 0.34, rIn = rcv0 * 0.55;
  const node = (pa: P2, pb: P2, rho: number): P2 => { const [, a] = polar(...pa); let [, b] = polar(...pb); b = unwrap(b, a); const m = (a + b) / 2 + (r() - 0.5) * 0.04; const rr = rho * (1 + (r() - 0.5) * 0.08); return [cx + Math.cos(m) * rr, cy + Math.sin(m) * rr]; };
  const n1: P2[] = [], L0: Course[] = [], L1: Course[] = [], L2: Course[] = [];
  for (let m = 0; m < s0.length / 2; m++) n1.push(node(s0[2 * m]!.p, s0[2 * m + 1]!.p, rho1));
  const n2: P2[] = [];
  for (let m = 0; m < Math.floor(n1.length / 2); m++) n2.push(node(n1[2 * m]!, n1[2 * m + 1]!, rho2));
  const amp = 0.012;
  s0.forEach((st, j) => {
    const t = add('s0', radial(st.p, n1[j >> 1]!, amp), { lvl: 0, edge: st.e, tri: st.k < N0 / 2 ? st.e : (st.e + 1) % 6 });
    L0.push(t); join(st.p[0], st.p[1], rsN);
  });
  n1.forEach((p, m) => { const t = add('s1', radial(p, n2[Math.min(n2.length - 1, m >> 1)]!, amp), { lvl: 1 }); L1.push(t); join(p[0], p[1], rsN); L0[2 * m]!.parent = L0[2 * m + 1]!.parent = t.id; });
  n2.forEach((p, m) => {
    const [, a] = polar(...p);
    const t = add('s2', radial(p, [cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn], amp * 0.6), { lvl: 2 });
    L2.push(t); join(p[0], p[1], rsN);
    for (const k of L1.filter((_, j) => Math.min(n2.length - 1, j >> 1) === m)) k.parent = t.id;
  });
  // Anastomoses between neighbouring sinusoids that do not merge
  const link = (a: Course, b: Course, ua: number, ub: number, lvl: number) => {
    const pa = at(a.pts, ua), pb = at(b.pts, ub);
    if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > 0.24) return;
    const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2, k = (r() - 0.5) * 0.25;
    add('an', curve((u) => [lerp(pa[0], pb[0], u) + (pb[1] - pa[1]) * k * Math.sin(Math.PI * u), lerp(pa[1], pb[1], u) - (pb[0] - pa[0]) * k * Math.sin(Math.PI * u)]), { lvl, sign: r() < 0.5 ? -1 : 1 });
    void mx; void my;
  };
  for (let m = 0; m < L0.length / 2; m++) link(L0[2 * m + 1]!, L0[(2 * m + 2) % L0.length]!, 0.35 + r() * 0.25, 0.35 + r() * 0.25, 0);
  for (let m = 0; m < L1.length; m += 2) if (L1[m + 1] && L1[m + 2]) link(L1[m + 1]!, L1[(m + 2) % L1.length]!, 0.4 + r() * 0.2, 0.4 + r() * 0.2, 1);
  // Central vein, end-on
  add('cv', dot(cx, cy));
  // Arterioles: from each triad's arteriole into the first stretch of a sinusoid (zone 1)
  for (const tr of triads) {
    const target = L0.find((t) => t.edge === tr.i && t.tri === tr.i) || L0[tr.i * N0]!;
    const q = at(target.pts, 0.2), A = rimToward(tr.ha, q, 0.0115);
    add('tw', curve((u) => [lerp(A[0], q[0], u) + 0.012 * Math.sin(Math.PI * u), lerp(A[1], q[1], u)]), { tri: tr.i });
    join(A[0], A[1], 0.012);
  }
  // The network is bent once, here, before anything is laid along it (weld-bend.ts: the shallow V of two merging sinusoids is opened to the least angle the weld planner needs)
  if (opts.bend !== false) yield* bendNetSteps(courses, triads.map((t) => { const q = dot(t.lv[0], t.lv[1]).pts; return q[Math.floor(q.length / 2)]!; }));   // (each tract's lymphatic mouth is the middle sample of its dot, as its course will be)
  yield;
  // Portal-central septa (advanced cirrhosis): from three triads into the central vein's cuff
  const septa = [0, 2, 4].map((i) => {
    const [x, y] = C[i]!, ph = r() * TAU, nx = -(cy - y), ny = cx - x;
    return curve((u) => { const e = 0.05 * Math.sin(Math.PI * u) * Math.sin(1.5 * TAU * u + ph); return [lerp(x, cx, u * 0.94) + nx * e, lerp(y, cy, u * 0.94) + ny * e]; }).pts;
  });

  // Hepatocytes: plates one cell thick between the sinusoids, ring by ring; and the cells stack outward like beads on a cord
  const cells: Cell[] = [];
  const sinP = [...L0, ...L1, ...L2].map((t) => ({ rs: rsN * (t.kind === 's0' ? 1 : t.kind === 's1' ? 1.15 : 1.3), P: t.pts.map(([x, y]) => polar(x, y)) }));
  const crossAt = (rr: number) => {
    const out: { a: number; rs: number }[] = [];
    for (const { rs, P } of sinP) for (let i = 0; i < P.length - 1; i++) {
      const [r1, a1] = P[i]!, [r2, b2] = P[i + 1]!;
      if ((r1 - rr) * (r2 - rr) > 0 || r1 === r2) continue;
      const a2 = unwrap(b2, a1), a = a1 + (a2 - a1) * ((rr - r1) / (r2 - r1));
      out.push({ a: Math.atan2(Math.sin(a), Math.cos(a)), rs }); break;
    }
    return out.sort((p, q) => p.a - q.a);
  };
  const cl = 0.052, dg = rs0 * 1.7, wT = 0.08;
  for (let rr = rcv0 * 1.55; rr < 1.02; rr += cl) {
    const X = crossAt(rr);
    if (X.length < 2) continue;
    for (let j = 0; j < X.length; j++) {
      const A = X[j]!, B = X[(j + 1) % X.length]!, gA = (j + 1 === X.length ? B.a + TAU : B.a) - A.a;
      const use = rr * gA - A.rs - B.rs - 2 * dg;
      if (use < 0.02) continue;
      const n = Math.max(1, Math.round(use / wT)), w = use / n;
      for (let c = 0; c < n; c++) {
        const a = A.a + (A.rs + dg + (c + 0.5) * w) / rr, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        const q = hexFrac(x, y);
        if (q > 0.975) continue;
        const l = cl * (0.84 + r() * 0.08), wd = w * (n > 1 ? 0.86 : 0.94), tone = r(), nu = (r() - 0.5) * 0.3, drop = r();
        const jx = r() - 0.5, jy = r() - 0.5, ja = r() - 0.5;   // (the 2D app's jitter: how far a cell strays in cirrhosis, when the plates lose their order)
        cells.push({ x, y, a, l, w: wd, tone, nu, q, drop, jx, jy, ja });
      }
    }
  }
  // Stellate cells in the space of Disse, beside sinusoids
  const stellate: Stellate[] = [];
  for (let i = 0; i < 22; i++) {
    const t = [...L0, ...L1][Math.floor(r() * (L0.length + L1.length))]!, u = 0.15 + r() * 0.7, [x, y] = at(t.pts, u), [x2, y2] = at(t.pts, u + 0.02);
    const dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy) || 1, sd = r() < 0.5 ? -1 : 1;
    r();
    stellate.push({ x: x - (dy / l) * sd * (rsN + rs0 * 0.9), y: y + (dx / l) * sd * (rsN + rs0 * 0.9), a: Math.atan2(dy, dx), nx: (-dy / l) * sd, ny: (dx / l) * sd });
  }

  // Lymph: the tract's own lymphatic, the terminal lymphatics along the edges, the space of Disse beside each sinusoid
  for (const tr of triads) tr.lvT = add('lv', dot(tr.lv[0], tr.lv[1]), { tri: tr.i }).id;
  const lt: Course[] = [];
  for (let i = 0; i < 6; i++) for (const dir of [1, -1]) {
    const A = C[i]!, B = C[(i + dir + 6) % 6]!, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, nl = Math.hypot(cx - mx, cy - my);
    const nx = (mx - cx) / nl, ny = (my - cy) / nl, k = i * 2 + (dir > 0 ? 0 : 1), f = inletFs[inlets[k]!.id]!;
    const lv = rimToward(triads[i]!.lv, [f(0.22)[0] + nx * 0.037, f(0.22)[1] + ny * 0.037], 0.016);
    const t = add('lt', curve((u) => {
      const q = f(1 - u), o = lerp(0.04, 0.025, 1 - u), e = smooth(0.78, 1, u), px = q[0] + nx * o, py = q[1] + ny * o;
      return [lerp(px, lv[0], e), lerp(py, lv[1], e)];
    }), { tri: i });
    lt[k] = t;
  }
  for (const tr of triads) join(tr.lv[0], tr.lv[1], 0.008);
  // The lymph channels HUG the sinusoids, one tube on each side of every one, and branch where they branch (lymph.ts: the sinusoids' own outline at one gap, cut where it meets another vessel). A first-generation
  // channel's two tubes begin on the terminal lymphatic it drains into (2D: the channel starts on it). Each run is a course of its own (`sib`: its sinusoid, `sign`: its side), in the sinusoid's direction.
  const wallOf = (kind: TubeKind, rho: number): number => kind === 'an' ? rsN * AN_K : rsN * sinK(rho) * (kind === 's2' ? flareAt(rho - rcv0, rsN * 1.3) : 1);
  const channelOf = (t: Course): Course => (t.tri === t.edge ? lt[t.edge! * 2]! : lt[((t.edge! + 1) % 6) * 2 + 1]!);
  const runs = lymphRuns({
    carry: [...L0, ...L1, ...L2],
    wall: wallOf, radius: (rho) => DUCT_R * lyTaper(rho), rcv: rcv0,
    join: (c, p) => { if (c.kind !== 's0') return null; let E: P2 | null = null, bd = Infinity; for (const q of channelOf(c).pts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; E = q; } } return E; },
  });
  for (const run of runs) { const f = resampleRun(run.pts, undefined, run.lvl === 0 ? 0.1 : 0); add('ly', f, { lvl: run.lvl, sib: run.sib, sign: run.side, free: [run.freeHead, run.freeTail] }); }

  return { R: 1, rs0, rsN, rcv0, rt, courses, triads, corners: C, cells, stellate, septa, joins };
}

// ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The four ways the lobule is drawn (Mohammad, 8 Dec 2026: "Lobule drawn as" in Show, and slides 4 and 5 of Inside the lobule; mocks in
// /mnt/project-files/mocks/2026-12-08-lobule-definitions/, docs/approved/lobule-units.md). Pure numbers, in plate units (lobule radii, x right, y DOWN, the central vein of
// the lobule in focus at 0,0, its corners at k x 60 degrees): the unit's outline, the point the camera centres, the places its names stand and how its zones run.
//  - Classic lobule (Kiernan, 1833): the hexagon, the central vein in the middle, a portal tract at each corner.
//  - Portal lobule (Mall, 1906): the triangle of the three central veins round one portal tract, the tract in the middle.
//  - Acinus (Rappaport, 1954): the diamond of two portal tracts and two central veins about their shared edge; zone 1 along the tracts' axis, zone 3 at the veins.
//  - Voronoi lobule (Lau and colleagues, 2021): the cell of the plane nearer one central vein than any other, the veins where they stand in the tissue (voronoi.ts).

/** A point of a unit's outline (lobule radii, y down). */
export type UnitP = readonly [number, number];
export type UnitId = 'classic' | 'portal' | 'acinus' | 'voronoi';
export const UNIT_IDS: readonly UnitId[] = ['classic', 'portal', 'acinus', 'voronoi'];

const S3 = Math.sqrt(3);
/** A lobule of the regular lattice: the central vein of each, in plate units (flat-topped hexagons of radius 1 tile the plane on this lattice). */
export const latticeAt = (q: number, r: number): UnitP => [1.5 * q, S3 * (r + q / 2)];
/** The hexagon of radius 1 about a centre, corners at k x 60 degrees. */
export const hexAbout = (c: UnitP, s = 1): UnitP[] => Array.from({ length: 6 }, (_, k) => [c[0] + s * Math.cos((k * Math.PI) / 3), c[1] + s * Math.sin((k * Math.PI) / 3)] as UnitP);

/** What the unit's name on the figure says: its name and who drew it first (the Show row's words are strings.generated.ts menus.unit). */
export const UNIT_WORDS: Record<UnitId, { name: string; who: string }> = {
  classic: { name: 'Classic lobule', who: 'Kiernan, 1833' },
  portal: { name: 'Portal lobule', who: 'Mall, 1906' },
  acinus: { name: 'Acinus', who: 'Rappaport, 1954' },
  voronoi: { name: 'Voronoi lobule', who: 'Lau and colleagues, 2021' },
};

/** A unit as the figure draws it. */
export interface UnitShape {
  id: UnitId;
  /** the outline, corners in order */
  poly: UnitP[];
  /** where the camera centres when the unit is chosen (the outline's own middle: its bounding box's centre) */
  centre: UnitP;
  /** the central veins and portal tracts the unit's names stand on */
  veins: UnitP[]; tracts: UnitP[];
  /** the acinus's zones: the axis the tracts lie on (two points) and how far from it zone 3 ends (the veins), or null for a unit with no zones drawn */
  zones: { a: UnitP; b: UnitP; reach: number } | null;
}

const boxMid = (poly: readonly UnitP[]): UnitP => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [(x0 + x1) / 2, (y0 + y1) / 2];
};

/** The portal tract the portal lobule and the acinus are drawn round: the lobule's corner 1 (lower right of its centre on the screen), whose three lobules are the one in focus and its
 *  neighbours at (1.5, sqrt3/2) and (0, sqrt3). */
export const UNIT_TRACT: UnitP = [0.5, S3 / 2];

const shapes = new Map<UnitId, UnitShape>();
/** The unit as the figure draws it, made once (a frame asks for it every time it steps). */
export function unitShape(id: UnitId): UnitShape {
  let s = shapes.get(id);
  if (!s) { s = makeShape(id); shapes.set(id, s); }
  return s;
}
function makeShape(id: UnitId, voronoiCell?: { poly: UnitP[]; vein: UnitP }): UnitShape {
  if (id === 'classic') {
    const poly = hexAbout([0, 0]);
    return { id, poly, centre: [0, 0], veins: [[0, 0]], tracts: [poly[0]!], zones: null };
  }
  if (id === 'portal') {
    const poly: UnitP[] = [[0, 0], latticeAt(1, 0), latticeAt(0, 1)];
    return { id, poly, centre: centroid(poly), veins: poly, tracts: [UNIT_TRACT], zones: null };
  }
  if (id === 'acinus') {
    // (the edge the lobule in focus shares with the one below it: corners 2 and 1, the two tracts; the two veins at either end of the diamond)
    const a: UnitP = [-0.5, S3 / 2], b: UnitP = [0.5, S3 / 2], cvA: UnitP = [0, 0], cvB = latticeAt(0, 1);
    const poly: UnitP[] = [cvA, b, cvB, a];
    return { id, poly, centre: boxMid(poly), veins: [cvA, cvB], tracts: [a, b], zones: { a, b, reach: S3 / 2 } };
  }
  // (the Voronoi lobule in focus: its own cell (voronoiCells), its corners in the hexagon's order, and the corner the other units' tract is warped onto)
  const poly = voronoiCell?.poly ?? focusCorners(), vein = voronoiCell?.vein ?? ([0, 0] as UnitP);
  return { id, poly, centre: boxMid(poly), veins: [vein], tracts: [poly[1]!], zones: null };
}

/** The triangle's centroid (the portal lobule's middle is its tract). */
function centroid(poly: readonly UnitP[]): UnitP {
  let x = 0, y = 0;
  for (const p of poly) { x += p[0]; y += p[1]; }
  return [x / poly.length, y / poly.length];
}

/** The acinus's zone at a point, as a share of the way from the tracts' axis (0) to the veins (1): zone 1 under 1/3, zone 2 to 2/3, zone 3 past (the same thirds the zone names use). */
export function acinusDepth(z: NonNullable<UnitShape['zones']>, p: UnitP): number {
  const ux = z.b[0] - z.a[0], uy = z.b[1] - z.a[1], l = Math.hypot(ux, uy) || 1;
  // (the distance off the axis line, across it: the zones run as bands along the axis, as Rappaport draws them)
  const d = Math.abs((p[0] - z.a[0]) * (-uy / l) + (p[1] - z.a[1]) * (ux / l));
  return Math.min(1, d / z.reach);
}

/** Whether a point lies inside a convex outline (either winding). */
export function inside(poly: readonly UnitP[], p: UnitP): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(c) < 1e-12) continue;
    const s = Math.sign(c);
    if (sign === 0) sign = s; else if (s !== sign) return false;
  }
  return true;
}

// ---- the Voronoi lobules (Lau and colleagues, 2021): each central vein's cell, grown outward until it meets its neighbours' ------------------------------------
// Each cell is the plane nearer its central vein than any other, so a cell has four to eight sides, its vein off its middle, and its corners (where three cells meet) are the portal
// tracts. The lobule in focus and its six neighbours keep their veins on the lattice, so its cell is the regular hexagon the figure draws (32 % of human lobules are hexagons) and its
// own portal tracts are the cell's corners: nothing of it changes. The veins of rings 2 to VORONOI_RING - 1 are moved off the lattice by up to VORONOI_JITTER radii, so the cells round
// it are irregular; rings VORONOI_RING and VORONOI_RING + 1 stay on it, so the outer edge of the Voronoi cells is the lattice's own and the regular field beyond meets it with no seam.
// Corners nearer each other than VORONOI_MERGE are one tract (a side that short would crowd two tracts into one place), held at a lattice corner where the cluster has one.
// VORONOI_SEED is the draw whose cells round the lobule in focus are mostly hexagons and heptagons, as the paper found (tests/lobule-voronoi.test.ts).
/** How far the six veins round the lobule in focus move (lobule radii): less than the rest, so its own cell stays a hexagon whose corners its portal tracts can reach. */
export const VORONOI_JITTER_NEAR = 0.5;
export const VORONOI_JITTER = 0.85, VORONOI_MERGE = 0.15, VORONOI_RING = 7, VORONOI_SEED = 1470;
/** One Voronoi lobule: its vein, the lattice site it stands for, its corners in order round it (by angle about the vein), and its ring from the lobule in focus. */
export interface VoronoiCell { vein: UnitP; site: UnitP; poly: UnitP[]; ring: number }
const hexRing = (q: number, r: number): number => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
/** The veins of the lattice out to VORONOI_RING + 2, those of rings 2 to VORONOI_RING - 1 moved by `seed`'s draw (the lobule in focus first). */
export function voronoiVeins(seed = VORONOI_SEED, jitter = VORONOI_JITTER, near = VORONOI_JITTER_NEAR): { vein: UnitP; site: UnitP; ring: number }[] {
  const rnd = rng(0x5eed + seed * 7919), out: { vein: UnitP; site: UnitP; ring: number }[] = [{ vein: [0, 0], site: [0, 0], ring: 0 }];
  const far = VORONOI_RING + 2;
  for (let q = -far; q <= far; q++) for (let r = -far; r <= far; r++) {
    const d = hexRing(q, r);
    if (d === 0 || d > far) continue;
    const c = latticeAt(q, r), a = rnd() * Math.PI * 2, m = d >= 1 && d < VORONOI_RING ? (d === 1 ? near : jitter) * Math.sqrt(rnd()) : 0;
    out.push({ vein: [c[0] + m * Math.cos(a), c[1] + m * Math.sin(a)], site: c, ring: d });
  }
  return out;
}
/** The cell of `i` among `veins`: a box clipped by the half plane nearer it than each other vein. */
function voronoiCellOf(veins: readonly { vein: UnitP }[], i: number): UnitP[] {
  const s = veins[i]!.vein;
  let poly: UnitP[] = [[s[0] - 4, s[1] - 4], [s[0] + 4, s[1] - 4], [s[0] + 4, s[1] + 4], [s[0] - 4, s[1] + 4]];
  for (let j = 0; j < veins.length && poly.length; j++) {
    if (j === i) continue;
    const t = veins[j]!.vein, dx = t[0] - s[0], dy = t[1] - s[1];
    if (dx * dx + dy * dy > 16) continue;
    const mx = (s[0] + t[0]) / 2, my = (s[1] + t[1]) / 2, side = (p: UnitP) => (p[0] - mx) * dx + (p[1] - my) * dy;
    const out: UnitP[] = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k]!, b = poly[(k + 1) % poly.length]!, sa = side(a), sb = side(b);
      if (sa <= 0) out.push(a);
      if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const u = sa / (sa - sb); out.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]); }
    }
    poly = out;
  }
  // (one corner per place: the clip can leave two within a hair of each other)
  const ded = poly.filter((p, k) => { const q = poly[(k + poly.length - 1) % poly.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; });
  return ded.map((p) => ({ p, a: Math.atan2(p[1] - s[1], p[0] - s[0]) })).sort((x, y) => x.a - y.a).map((x) => x.p);
}
/** The lattice corner within a hair of `p`, if there is one (a corner of the regular hexagons). */
function latticeCorner(p: UnitP): UnitP | null {
  // (a lattice corner is a centre plus one of the six unit steps; the nearest centre is within one radius)
  const q = Math.round(p[0] / 1.5);
  for (let dq = -1; dq <= 1; dq++) for (let dr = -2; dr <= 2; dr++) {
    const qq = q + dq, rr = Math.round(p[1] / S3 - qq / 2) + dr, c = latticeAt(qq, rr);
    for (let k = 0; k < 6; k++) {
      const v: UnitP = [c[0] + Math.cos((k * Math.PI) / 3), c[1] + Math.sin((k * Math.PI) / 3)];
      if (Math.hypot(v[0] - p[0], v[1] - p[1]) < 1e-6) return v;
    }
  }
  return null;
}
/** Every Voronoi lobule out to VORONOI_RING (the veins past it only shape the cells inside). */
export function voronoiCells(seed = VORONOI_SEED, jitter = VORONOI_JITTER, merge = VORONOI_MERGE, near = VORONOI_JITTER_NEAR): VoronoiCell[] {
  const veins = voronoiVeins(seed, jitter, near);
  const out: VoronoiCell[] = [];
  for (let i = 0; i < veins.length; i++) if (veins[i]!.ring <= VORONOI_RING) out.push({ vein: veins[i]!.vein, site: veins[i]!.site, poly: voronoiCellOf(veins, i), ring: veins[i]!.ring });
  // (corners nearer each other than VORONOI_MERGE are one portal tract where four lobules meet, as in the tissue)
  const all: UnitP[] = [];
  const merged = (p: UnitP): UnitP => { for (const c of all) if (Math.hypot(c[0] - p[0], c[1] - p[1]) < merge) return c; all.push(p); return p; };
  const groups = new Map<UnitP, UnitP[]>();
  for (const c of out) c.poly = c.poly.map((p) => { const m = merged(p); (groups.get(m) ?? groups.set(m, []).get(m)!).push(p); return m; });
  // (each cluster moves to its mean, or stays on the lattice corner it has: the hexagon in focus and the outer edge never move)
  const mean = new Map<UnitP, UnitP>();
  for (const [k, ps] of groups) {
    const fixed = ps.map(latticeCorner).find((v) => v);
    const u: UnitP[] = []; for (const p of ps) if (!u.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) u.push(p);
    mean.set(k, fixed ?? [u.reduce((a, p) => a + p[0], 0) / u.length, u.reduce((a, p) => a + p[1], 0) / u.length]);
  }
  for (const c of out) c.poly = c.poly.map((p) => mean.get(p)!).filter((p, i, a) => p !== a[(i + a.length - 1) % a.length]);
  return out;
}
/** The shortest side among the cells within `upTo` rings (lobule radii). */
export function voronoiMinEdge(cells: readonly VoronoiCell[], upTo = 3): number {
  let m = Infinity;
  for (const c of cells) if (c.ring <= upTo) for (let k = 0; k < c.poly.length; k++) {
    const a = c.poly[k]!, b = c.poly[(k + 1) % c.poly.length]!;
    m = Math.min(m, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return m;
}

// ---- the lobule in focus laid into its own Voronoi cell (Mohammad, 8 Dec 2026: "it should also deform the current hexagonal focused lobule") ------------------------------
// The figure builds one regular lobule. Under the Voronoi lobule every point of it is moved by one warp: each of the hexagon's twelve half-sixths (the vein, a corner and the middle
// of the side after or before it) is laid flat onto the same half-sixth of the cell (its vein, the matching corner, the middle of its side). The vein stays where it is, every portal
// tract lands on a corner of the cell, and the sinusoids run from those corners to the vein. Beyond the hexagon each half-sixth's map runs on, so the tracts' mouths and the plate's
// rim follow. The vertex shaders move the lobule's parts by it (LOB_WARP_GLSL lobWarp); the plates drawn as pictures read their tissue back through it (lobUnwarp).
/** The cell in focus's six corners, the k-th the one nearest the regular hexagon's corner k (plate units, y down). */
export function focusCorners(cells: readonly VoronoiCell[] = voronoiCells()): UnitP[] {
  const f = cells[0]!, hex = hexAbout([0, 0]);
  return hex.map((h) => f.poly.reduce((b, p) => (Math.hypot(p[0] - h[0], p[1] - h[1]) < Math.hypot(b[0] - h[0], b[1] - h[1]) ? p : b), f.poly[0]!));
}
/** The twelve places of a hexagon of corners `c` (corner, middle of the side after it, ...), the vein at 0,0. */
const ring12 = (c: readonly UnitP[]): UnitP[] => c.flatMap((p, k) => { const q = c[(k + 1) % 6]!; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as UnitP]; });
const HEX12 = ring12(hexAbout([0, 0]));
const cross = (a: UnitP, b: UnitP): number => a[0] * b[1] - a[1] * b[0];
/** The half-sixth of the fan `f` (twelve places round 0,0) that holds `p`, and p's two weights on its edges. */
function inFan(f: readonly UnitP[], p: UnitP): [number, number, number] {
  for (let j = 0; j < 12; j++) {
    const a = f[j]!, b = f[(j + 1) % 12]!;
    if (cross(a, p) >= -1e-12 && cross(p, b) >= -1e-12) { const d = cross(a, b); return [j, cross(p, b) / d, cross(a, p) / d]; }
  }
  return [0, 0, 0];
}
/** A plate point of the regular lobule moved into the cell of corners `c` (the warp the vertex shaders apply). */
export function lobWarp(p: UnitP, c: readonly UnitP[]): UnitP {
  const t = ring12(c), [j, u, v] = inFan(HEX12, p), a = t[j]!, b = t[(j + 1) % 12]!;
  return [u * a[0] + v * b[0], u * a[1] + v * b[1]];
}
/** Its inverse: a point of the cell back to the regular lobule's (taps, and the plates drawn as pictures). */
export function lobUnwarp(p: UnitP, c: readonly UnitP[]): UnitP {
  const t = ring12(c), [j, u, v] = inFan(t, p), a = HEX12[j]!, b = HEX12[(j + 1) % 12]!;
  return [u * a[0] + v * b[0], u * a[1] + v * b[1]];
}
/** The same two in GLSL, on plate points (y down): uWarp holds the cell's six corners (eased from the hexagon's). WARP is defined where a material is warped. */
export const LOB_WARP_GLSL = /* glsl */ `
uniform vec2 uWarp[6];
vec2 lobFanAt(int i) { int k = i / 2; vec2 a = uWarp[k]; if (i - 2 * k == 0) return a; return 0.5 * (a + uWarp[k == 5 ? 0 : k + 1]); }
vec2 lobHexAt(int i) { float a = float(i) * 0.52359878; float r = i - 2 * (i / 2) == 0 ? 1.0 : 0.8660254; return r * vec2(cos(a), sin(a)); }
float lobCross(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
vec2 lobWarp(vec2 p) {
  for (int j = 0; j < 12; j++) {
    vec2 a = lobHexAt(j), b = lobHexAt(j == 11 ? 0 : j + 1);
    if (lobCross(a, p) >= -1e-6 && lobCross(p, b) >= -1e-6) { float d = lobCross(a, b); return lobCross(p, b) / d * lobFanAt(j) + lobCross(a, p) / d * lobFanAt(j == 11 ? 0 : j + 1); }
  }
  return p;
}
// (a part's local point, lobule radii times r, y up: moved by the warp)
vec3 lobWarpPos(vec3 p, float r) { vec2 q = lobWarp(vec2(p.x, -p.y) / r); return vec3(q.x * r, -q.y * r, p.z); }
vec2 lobUnwarp(vec2 p) {
  for (int j = 0; j < 12; j++) {
    vec2 a = lobFanAt(j), b = lobFanAt(j == 11 ? 0 : j + 1);
    if (lobCross(a, p) >= -1e-6 && lobCross(p, b) >= -1e-6) { float d = lobCross(a, b); return lobCross(p, b) / d * lobHexAt(j) + lobCross(a, p) / d * lobHexAt(j == 11 ? 0 : j + 1); }
  }
  return p;
}
`;

// ---- the unit in focus: what lies outside it fades and blurs (Mohammad 8 Dec, Portal and Acinus: "fade the parts outside the triangle ... more faded or blurred too? both") ----
/** The units whose outside the lobule's sharp parts leave: the blurred, quieted field drawn under them (field.ts) is what then shows there, so the outside reads faded and blurred,
 *  and the unit's edge stays one crisp line (its ink, mark.ts UnitInk). The Classic lobule is the lobule itself, and the Voronoi one its own cell: neither leaves anything out. */
export const UNIT_CLIPS: readonly UnitId[] = ['portal', 'acinus'];
/** The vertex side: each part hands its fragment its place on the regular plate (lobule radii, y down), before the warp. */
export const LOB_CLIP_VS_GLSL = /* glsl */ `
varying vec2 vLobP;
`;
/** The fragment side: two units (A going out, B coming in, as the ink crosses, mark.ts UnitInk), up to six corners each, uClipN (corners of A, of B, how much of A, of B is shown).
 *  lobClipped(): the fragment dissolves (the dive's screen pattern) by how far outside the shown unit it lies, so the unit eases in and out with its ink and nothing is left stippled at rest. */
export const LOB_CLIP_FS_GLSL = /* glsl */ `
varying vec2 vLobP;
uniform vec2 uClipA[6];
uniform vec2 uClipB[6];
uniform vec4 uClipN;
float lobInside(vec2 c[6], float n, vec2 p) {
  float lo = 1.0, hi = -1.0;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= n) break;
    vec2 a = c[i], b = c[i + 1 < 6 && float(i + 1) < n ? i + 1 : 0];
    float s = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    lo = min(lo, s); hi = max(hi, s);
  }
  return (lo >= 0.0 || hi <= 0.0) ? 1.0 : 0.0;
}
// (uClipN.x above 7.5 is the live band's draw of a neighbouring lobule, field.ts LiveBand: 8 added to the corner count, and only what lies inside the unit is kept, never the whole lobule)
bool lobClipped() {
  bool only = uClipN.x > 7.5;
  float na = only ? uClipN.x - 8.0 : uClipN.x;
  if (uClipN.z + uClipN.w < 0.001) return only;
  float keep = only ? 0.0 : 1.0 - uClipN.z - uClipN.w;
  if (uClipN.z > 0.0) keep += uClipN.z * lobInside(uClipA, na, vLobP);
  if (uClipN.w > 0.0) keep += uClipN.w * lobInside(uClipB, uClipN.y, vLobP);
  return keep < 0.999 && ${SCREEN_DITHER_GLSL} >= keep;
}
`;
