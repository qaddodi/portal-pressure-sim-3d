// The retroflexed stomach as a 3D scene (owner, 2 Dec 2026: the v4 mocks, mocks/gastric-endoscopy/v4-retroflex, "cool, do it", all eight states). One source for the shader and for
// the layout: the scene's numbers, its noise and its signed distances are written here once, evaluated here in TS (to seat each varix on the wall and to find where it shows on the
// picture) and written into the fragment shader as GLSL text (gastric-shader.ts), so the two cannot drift.
//
// Units are cm. The camera is the scope's tip, turned back on itself: at the origin looking down +z, image x right and y down, a 140 degree equidistant lens, the light beside the lens.
// The stomach is the smooth union of the proximal body's dome and the fundic pocket (up and to the left, farther, so darker); rugae run along the greater curve (left) and fade into the
// fundus and onto the lesser curve (below); the cardia is a pleated cuff hugging the insertion tube, which runs from the cardia back past the lens.
//
// Why this replaced the painted height field (owner, 2 Dec: "lots of dots artifacts", "the varices look horrible"): that view hashed a fine grid into isolated red specks and white
// sparkles, dots with no surface under them, and drew the varices as hard-edged bubbles over a flat picture. Here every glint is the lens's light on a shaded wet surface, and a varix is
// a knot of tortuous veins under the mucosa, smooth-unioned into the wall (tests/gastric-scene.test.ts pins both).
import type { SarinType } from './gastric-layout.ts';

export type V3 = [number, number, number];

/** Half the lens's field of view, radians (140 degrees across). */
export const FOV = (140 * Math.PI) / 360;
/** The light, beside the lens. */
export const LIGHT: V3 = [0, 0.12, 0];
/** The proximal body's dome and the fundic pocket. */
export const C1: V3 = [0.3, 0.2, 2.2], R1 = 3.7;
export const C2: V3 = [-2.2, -1.3, 3.9], R2 = 2.6;
/** How softly the dome and the pocket join (the ridge between them). */
export const CAV_K = 0.9;
/** The insertion tube's radius (a 9.8 mm scope). */
export const RS = 0.49;
/** Where the tube meets the cardia, on the picture. */
export const ENTRY_IMG: [number, number] = [0.03, -0.12];
/** How softly a varix rises out of the mucosa, and how its veins meet each other. */
export const VX_WALL_K = 0.35, VX_K = 0.035, VX_LUMP = 0.012;
/** Gravity for the blood that pools (left lateral position: the fundus is dependent), and how deep the pool gets. */
export const POOL_G: V3 = norm([-1.0, -0.25, 0.35]);
export const POOL_DEPTH = 1.0;

// ---------------------------------------------------------------- small vector helpers
function norm(a: V3): V3 { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a: number, b: number, k: number) => { const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h); };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** A small fixed generator: the scene is the same on every device and in every test. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Smooth 3D noise of unit spread: a sum of plane waves. Smooth by construction: no grid, no hash, so it can never make a dot. */
export class Waves {
  readonly k: V3[] = []; readonly ph: number[] = []; readonly amp: number; readonly name: string;
  constructor(name: string, seed: number, scale: number, n = 8) {
    this.name = name;
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const g = (): number => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      const d = norm([g(), g(), g()]), f = (2 * Math.PI / scale) * (0.6 + 0.8 * r());
      this.k.push(mul(d, f)); this.ph.push(r() * 2 * Math.PI);
    }
    this.amp = Math.sqrt(2 / n);
  }
  at(p: V3): number { let s = 0; for (let i = 0; i < this.k.length; i++) s += Math.sin(dot(p, this.k[i]!) + this.ph[i]!); return s * this.amp; }
  glsl(): string {
    const f = (x: number) => x.toFixed(5);
    const terms = this.k.map((k, i) => `sin(dot(p, vec3(${f(k[0])}, ${f(k[1])}, ${f(k[2])})) + ${f(this.ph[i]!)})`);
    return `float ${this.name}(vec3 p) {\n  return (${terms.join('\n    + ')}) * ${f(this.amp)};\n}`;
  }
  /** Its gradient as GLSL (for a bump read without screen derivatives). */
  glslGrad(): string {
    const f = (x: number) => x.toFixed(5);
    const terms = this.k.map((k, i) => `cos(dot(p, vec3(${f(k[0])}, ${f(k[1])}, ${f(k[2])})) + ${f(this.ph[i]!)}) * vec3(${f(k[0])}, ${f(k[1])}, ${f(k[2])})`);
    return `vec3 ${this.name}Grad(vec3 p) {\n  return (${terms.join('\n    + ')}) * ${f(this.amp)};\n}`;
  }
}
export const W_BIG = new Waves('wBig', 11, 3.0), W_MID = new Waves('wMid', 12, 1.4), W_FOLD = new Waves('wFold', 13, 2.2);
export const W_LUMP = new Waves('wLump', 14, 0.8), W_RIPPLE = new Waves('wRipple', 15, 1.3, 5), W_FINE = new Waves('wFine', 16, 0.09, 12), W_CAST = new Waves('wCast', 17, 0.25);

// ---------------------------------------------------------------- the wall
export function cavity(p: V3): number {
  return smax(R1 - len(sub(p, C1)), R2 - len(sub(p, C2)), CAV_K);
}
/** The cardia's frame: where the tube goes in and its axis (filled by `scene()`). */
interface Cardia { E: V3; ax: V3; bu: V3; bv: V3 }
let CARD: Cardia | null = null;

/** How far the mucosa stands into the cavity at p: a broad swell, the rugae along the greater curve, the cardia's pleated cuff round the tube. */
export function disp(p: V3, card: Cardia | null = CARD): number {
  const [x, y, z] = p;
  let d = 0.10 * W_BIG.at(p);
  const q = x + 0.35 * Math.sin(0.7 * y + 0.4 * z) + 0.22 * W_FOLD.at(p) + 0.03 * W_MID.at(p);
  const c = 0.5 + 0.5 * Math.cos(2 * Math.PI * q / 1.55), ridge = c * c * (3 - 2 * c);
  let m = sst(1.4, -1.2, x) * (1 - 0.7 * sst(-0.6, -2.4, y));
  if (card) {
    const rel = sub(p, card.E), along = dot(rel, card.ax), rad = sub(rel, mul(card.ax, along));
    const rho = len(rad), th = Math.atan2(dot(rad, card.bv), dot(rad, card.bu));
    m *= sst(0.9, 2.0, len(rel));
    const pleat = 1 + 0.18 * Math.cos(6 * th + 0.8 * W_MID.at(p));
    d += 0.26 * Math.exp(-(((rho - RS - 0.38) / 0.40) ** 2)) * pleat * Math.exp(-((along / 1.2) ** 2));
    d += 0.045 * Math.cos(8 * th + 0.5 * W_FOLD.at(p)) * Math.exp(-(rho - RS) / 0.7) * sst(RS + 0.1, RS + 0.6, rho);
    d -= 0.10 * Math.exp(-(((rho - RS - 0.02) / 0.06) ** 2));
  }
  return d + 0.40 * m * ridge;
}
export const wall = (p: V3, card: Cardia | null = CARD) => cavity(p) - disp(p, card);

// ---------------------------------------------------------------- the camera
/** The ray through a point of the picture (units of the lumen's radius, y down). */
export function ray(ix: number, iy: number): V3 {
  const r = Math.hypot(ix, iy), th = r * FOV, ph = Math.atan2(iy, ix);
  return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
}
/** Where a 3D point shows on the picture. */
export function project(p: V3): [number, number] {
  const th = Math.acos(Math.max(-1, Math.min(1, p[2] / len(p)))), ph = Math.atan2(p[1], p[0]), r = th / FOV;
  return [r * Math.cos(ph), r * Math.sin(ph)];
}
function march(d: V3, f: (p: V3) => number): number {
  let t = 0.05;
  for (let i = 0; i < 400; i++) { const s = f(mul(d, t)); t += s * 0.55; if (s < 0.0008 || t > 14) break; }
  return t;
}
/** The wall's point and inward normal seen at a point of the picture. */
export function onWall(ix: number, iy: number, f: (p: V3) => number = (p) => wall(p)): { p: V3; n: V3 } {
  const d = ray(ix, iy), p = mul(d, march(d, f)), e = 0.003;
  const n = norm([f(add(p, [e, 0, 0])) - f(sub(p, [e, 0, 0])), f(add(p, [0, e, 0])) - f(sub(p, [0, e, 0])), f(add(p, [0, 0, e])) - f(sub(p, [0, 0, e]))]);
  return { p, n };
}

// ---------------------------------------------------------------- the scope
function catmull(P: V3[], per: number): V3[] {
  const pts = [P[0]!, ...P, P[P.length - 1]!], out: V3[] = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i]!, pts[i + 1]!, pts[i + 2]!, pts[i + 3]!];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j]! + (-p0[j]! + p2[j]!) * t + (2 * p0[j]! - 5 * p1[j]! + 4 * p2[j]! - p3[j]!) * t2
        + (-p0[j]! + 3 * p1[j]! - 3 * p2[j]! + p3[j]!) * t3)) as V3);
    }
  }
  out.push(P[P.length - 1]!);
  return out;
}

// ---------------------------------------------------------------- the varices
/** One piece of a vein (or a dome, when a = b): its two ends and radii at the smallest and the largest varix. */
export interface Piece { a0: V3; a1: V3; b0: V3; b1: V3; ra0: number; ra1: number; rb0: number; rb1: number }
export interface TypeLayout {
  pieces: Piece[];
  /** where it bleeds from: the first dome's summit, on the picture, at the smallest and the largest varix */
  tear: [[number, number], [number, number]];
  /** where glue's cast sits on that dome (3D) and how big it is, smallest and largest */
  cast: [V3, V3]; castR: [number, number];
  /** where the red spots lie (summits), on the picture, smallest and largest; show0: whether it stands on the smallest */
  spots: { at: [[number, number], [number, number]]; show0: number }[];
  /** where the blood that runs off meets the pool, on the picture */
  poolEdge: [number, number];
}

interface MassSpec { at: [number, number]; size: [number, number]; seed: number; vessels: number; r: [number, number]; domes: number }
interface ColumnSpec { pts: [number, number][]; r: [number, number]; seed: number }

/** A knot of tortuous veins: normalised paths that meander inside a round footprint, seated on the wall twice (smallest and largest varix) so the two sizes ease into each other. */
interface Mass { pieces: Piece[]; tops: { at: [V3, V3]; show0: number }[] }
function massPieces(s: MassSpec, embed = 0.62): Mass {
  const r = rng(s.seed), pieces: Piece[] = [], tops: Mass['tops'] = [], domes: Mass['tops'] = [];
  const summit = (c: V3, rad: number): V3 => add(c, mul(norm(mul(c, -1)), rad * 0.9));
  const centre = (k: 0 | 1) => { const w = onWall(s.at[0], s.at[1]); return { scale: 1 / (len(w.p) * FOV), R: s.size[k] / 2 }; };
  const c = [centre(0), centre(1)] as const;
  const seat = (ox: number, oy: number, rad: number, k: 0 | 1): V3 => {
    const w = onWall(s.at[0] + ox * c[k].R * c[k].scale, s.at[1] + oy * c[k].R * c[k].scale);
    return add(w.p, mul(w.n, rad * (1 - 2 * embed)));
  };
  // (the small varix shows only the first veins, the large one all of them; the radii scale with it)
  for (let v = 0; v < s.vessels; v++) {
    const a = r() * 2 * Math.PI, rr = 0.2 + 0.6 * r();
    let pos: [number, number] = [Math.cos(a) * rr, Math.sin(a) * rr], head = r() * 2 * Math.PI;
    const path: [number, number][] = [pos];
    for (let k = 0; k < 9; k++) {
      head += (r() - 0.5) * 2.2;
      if (Math.hypot(pos[0], pos[1]) > 0.75) { const to = Math.atan2(-pos[1], -pos[0]); head += 0.7 * Math.atan2(Math.sin(to - head), Math.cos(to - head)); }
      pos = [pos[0] + Math.cos(head) * 0.32, pos[1] + Math.sin(head) * 0.32];
      path.push(pos);
    }
    const base = s.r[0] + (s.r[1] - s.r[0]) * r(), b1 = r() * 6.28, b2 = r() * 6.28;
    const show = v < Math.max(1, Math.round(s.vessels * 0.4)) ? 1 : 0;
    const rad = (t: number, k: 0 | 1) => (k === 0 ? 0.42 * show : 1) * base * (1 + 0.28 * (0.6 * Math.sin(t * 17 + b1) + 0.4 * Math.sin(t * 31 + b2)));
    const N = path.length - 1;
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      pieces.push({
        a0: seat(path[i]![0], path[i]![1], rad(t0, 0), 0), b0: seat(path[i + 1]![0], path[i + 1]![1], rad(t1, 0), 0),
        a1: seat(path[i]![0], path[i]![1], rad(t0, 1), 1), b1: seat(path[i + 1]![0], path[i + 1]![1], rad(t1, 1), 1),
        ra0: rad(t0, 0), ra1: rad(t0, 1), rb0: rad(t1, 0), rb1: rad(t1, 1),
      });
    }
    tops.push({ at: [summit(seat(path[3]![0], path[3]![1], rad(0.3, 0), 0), rad(0.3, 0)), summit(seat(path[3]![0], path[3]![1], rad(0.3, 1), 1), rad(0.3, 1))], show0: show });
  }
  for (let k = 0; k < s.domes; k++) {
    const a = r() * 2 * Math.PI, d = 0.5 * r(), rad1 = s.r[1] * (1.1 + 0.5 * r()), rad0 = k === 0 ? rad1 * 0.45 : 0;
    const p0 = seat(Math.cos(a) * d, Math.sin(a) * d, rad0, 0), p1 = seat(Math.cos(a) * d, Math.sin(a) * d, rad1, 1);
    pieces.push({ a0: p0, b0: p0, a1: p1, b1: p1, ra0: rad0, rb0: rad0, ra1: rad1, rb1: rad1 });
    domes.push({ at: [summit(p0, rad0), summit(p1, rad1)], show0: rad0 > 0 ? 1 : 0 });
  }
  return { pieces, tops: [...domes, ...tops] };
}

/** A tortuous column through points of the picture (GOV2's veins crossing the cardia's greater-curve side). */
function columnPieces(s: ColumnSpec, embed = 0.6): Piece[] {
  const r = rng(s.seed), b1 = r() * 6.28, b2 = r() * 6.28, out: Piece[] = [];
  const P3 = catmull(s.pts.map(([x, y]) => [x, y, 0] as V3), 4), N = P3.length - 1;
  const path: [number, number][] = P3.map((p, i) => {
    const q = P3[Math.min(N, i + 1)]!, o = P3[Math.max(0, i - 1)]!, tx = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tx, ty) || 1;
    const w = 0.02 * Math.sin((i / N) * 13 + b1);
    return [p[0] - (ty / l) * w, p[1] + (tx / l) * w];
  });
  const rad = (t: number, k: 0 | 1) => (k === 0 ? 0.5 : 1) * (s.r[0] + (s.r[1] - s.r[0]) * t) * (1 + 0.2 * (0.6 * Math.sin(t * 17 + b2) + 0.4 * Math.sin(t * 31 + b1)));
  const seat = (i: number, k: 0 | 1) => { const w = onWall(path[i]![0], path[i]![1]), rr = rad(i / N, k); return add(w.p, mul(w.n, rr * (1 - 2 * embed))); };
  for (let i = 0; i < N; i++) {
    out.push({ a0: seat(i, 0), b0: seat(i + 1, 0), a1: seat(i, 1), b1: seat(i + 1, 1), ra0: rad(i / N, 0), rb0: rad((i + 1) / N, 0), ra1: rad(i / N, 1), rb1: rad((i + 1) / N, 1) });
  }
  return out;
}

export interface Scene {
  card: Cardia;
  /** the tube's centre line, from inside the cardia back past the lens, and each point's length along it from the cardia, cm */
  tube: V3[]; tubeLen: number[];
  types: Record<SarinType, TypeLayout>;
  /** the pool's plane: depth along gravity at the fundic pocket's deepest point */
  poolDeep: number;
}

let SCENE: Scene | null = null;
/** The scene, built once on first use (a few ms: every varix is seated on the wall by marching its ray). */
export function scene(): Scene {
  if (SCENE) return SCENE;
  const w = onWall(ENTRY_IMG[0], ENTRY_IMG[1], cavity), n = w.n, E = sub(w.p, mul(n, 0.1));
  const out = add(add(E, mul(n, 0.8)), [0.05, -0.30, 0]);
  const ax = norm(sub(out, E)), bu = norm(cross(ax, [1, 0, 0])), bv = cross(ax, bu);
  CARD = { E, ax, bu, bv };
  const ctrl: V3[] = [sub(E, mul(n, 1.6)), E, out, [0.55, -1.95, 1.75], [0.95, -2.55, 0.55], [0.9, -2.1, -0.8]];
  const tube = catmull(ctrl, 3), tubeLen: number[] = [];
  const iE = 3;
  let acc = 0;
  tube.forEach((p, i) => { if (i > 0) acc += len(sub(p, tube[i - 1]!)); tubeLen.push(acc); });
  const at0 = tubeLen[iE]!;
  for (let i = 0; i < tubeLen.length; i++) tubeLen[i] = tubeLen[i]! - at0;

  const piece = (p: V3, q: Piece, k: 0 | 1) => (k ? capsule(p, q.a1, q.b1, q.ra1, q.rb1) : capsule(p, q.a0, q.b0, q.ra0, q.rb0));
  const vxWall = (pieces: Piece[], k: 0 | 1) => (p: V3) => smin(wall(p), pieces.reduce((d, q) => Math.min(d, piece(p, q, k)), 9), VX_WALL_K);
  const igv = massPieces({ at: [-0.36, 0.14], size: [1.6, 3.6], seed: 8, vessels: 7, r: [0.36, 0.55], domes: 3 });
  const gov = massPieces({ at: [-0.62, -0.12], size: [1.0, 2.4], seed: 3, vessels: 5, r: [0.28, 0.42], domes: 2 });
  const cols = [
    columnPieces({ pts: [[-0.06, -0.15], [-0.17, -0.22], [-0.28, -0.15], [-0.40, -0.22], [-0.52, -0.16]], r: [0.30, 0.36], seed: 21 }),
    columnPieces({ pts: [[-0.07, -0.08], [-0.18, -0.03], [-0.30, -0.09], [-0.42, -0.02], [-0.55, -0.06]], r: [0.27, 0.33], seed: 22 }),
    columnPieces({ pts: [[-0.06, -0.01], [-0.14, 0.08], [-0.26, 0.10], [-0.36, 0.18]], r: [0.22, 0.27], seed: 23 }),
  ];
  // (the lobe that bleeds is the one glue goes into: the first dome, which stands at every size)
  const lay = (m: Mass, extra: Piece[]): TypeLayout => {
    const pieces = [...extra, ...m.pieces], top = m.tops[0]!;
    const castAt = (k: 0 | 1) => onWall(...project(top.at[k]), vxWall(pieces, k)).p;
    return {
      pieces, tear: [project(top.at[0]), project(top.at[1])], cast: [castAt(0), castAt(1)], castR: [0.26, 0.46],
      spots: m.tops.slice(0, 8).map((t, i) => {
        const j = (k: 0 | 1) => { const [x, y] = project(t.at[k]); return [x + 0.012 * Math.cos(i * 2.4), y + 0.012 * Math.sin(i * 2.4)] as [number, number]; };
        return { at: [j(0), j(1)], show0: t.show0 };
      }),
      poolEdge: [-0.52, -0.18],
    };
  };
  const poolDeep = dot(C2, POOL_G) + R2;
  SCENE = { card: CARD, tube, tubeLen, types: { IGV1: lay(igv, []), GOV2: lay(gov, cols.flat()) }, poolDeep };
  return SCENE;
}

/** The signed distance of a capsule with radii ra at a and rb at b. */
export function capsule(p: V3, a: V3, b: V3, ra: number, rb: number): number {
  const ab = sub(b, a), ap = sub(p, a), l2 = dot(ab, ab);
  const t = l2 > 1e-12 ? Math.min(1, Math.max(0, dot(ap, ab) / l2)) : 0;
  return len(sub(ap, mul(ab, t))) - (ra + (rb - ra) * t);
}
