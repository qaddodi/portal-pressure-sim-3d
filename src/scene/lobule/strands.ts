// The lobule's collagen drawn strand by strand (Mohammad, 30 Nov 2026, 8:40 PM: "Ok I like it. Let's push it": mock round 9, "richer B",
// /mnt/project-files/fibrosis-strands-v9/, art direction /mnt/project-files/fibrosis-strands-v5/SPEC.md). Each septum is a dense sheaf of many flat
// tapered ribbons (no band, no relief), each with its own width, length, crimp, drift, tone and fade (the core strands solid, the edge strands see-through);
// a soft wide body strand underneath and a few bright fine fibres on top; each septum swells, narrows and fans out into rings round its tract.
// Painted ONCE per look (the worker, plate-worker.ts): the colour layer (two plates wide: the look's own colours on the left, the Trichrome stain's on the
// right) and, once, the arrival times (R: the septa against the slider's septa growth mapped to G,
// G: the tracts' rings against their growth, B: the vein's).
// The shader (plate.ts) shows each pixel once its time has come, so the strands lengthen one by one and the bridges close only at F3.
import { bandGeomInto } from './from2d/lobule-paint.generated.js';
import { septaBands, tractCorners, type CollagenShape } from './collagen-paint.ts';
import { SEPTA_AREA, areaAt } from './growth.ts';
import { retPalette, hnePalette } from './trichrome.ts';
import type { StainKind } from './trichrome.ts';
import { CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor } from 'three';
import { FADE_GLSL } from '../materials/shaders.ts';

type P2 = [number, number];
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const sst = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number): number => { const v = Math.sin(a * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);
const mix = (a: number[], b: number[], t: number): number[] => a.map((v, i) => v + (b[i]! - v) * t);
const hex = (s: string): number[] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const rgb = (c: number[]): string => `rgb(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')})`;

/** The least septa G shown once any septum has begun (septaG below). */
export const SEPTA_G0 = 0.08;
/** An arrival time v is stored as v x STRAND_T_MAX (so 'never', 255, reads past 1 and an arrival of exactly 1 still shows); the shader divides it back. */
export const STRAND_T_MAX = 0.97;
/** The latest arrival a lagged flank or floor may take: the shader reads a time over 0.995 as never, so a flank lagged to 0.999 never showed and left dark
 *  slashes through a whole cuff (owner, 1 Dec, SOS at x80). */
export const STRAND_T_LAST = 0.97;

interface Curve { len: number; at(s: number): [number, number, number, number]; anchorA: boolean; anchorB: boolean; seed: number; kind: string }
interface St {
  cv: Curve; u: number; dA: number; dL: number; dP: number; w0: number; e0: number; e1: number; origin: 0 | 1; launch: number; v: number; al: number;
  lam: number; amp: number; ph: number; ph2: number; ch: 0 | 1 | 2; layer: number; hue: number;
  /** The share of its channel's growth over which the strand is laid (0.35 unless set). */
  win?: number;
}
interface Frame { sc: number; B: number; U: number; vein: P2; R: number }

/** A curve through points (arc length, point and unit normal at s). */
function polyCurve(pts: P2[], kind: string, seed: number, anchorA: boolean, anchorB: boolean): Curve {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const len = cum[cum.length - 1]!;
  return {
    len, anchorA, anchorB, seed, kind,
    at(s) {
      s = clamp(s, 0, len); let i = 1; while (i < cum.length - 1 && cum[i]! < s) i++;
      const a = pts[i - 1]!, q = pts[i]!, t = (s - cum[i - 1]!) / Math.max(1e-6, cum[i]! - cum[i - 1]!), dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [a[0] + dx * t, a[1] + dy * t, -dy / l, dx / l];
    },
  };
}
/** The septa's centre lines (the painter's own bands, septaBands), smoothed, in canvas px. */
function septaCurves(G: CollagenShape, f: Frame): Curve[] {
  const out: Curve[] = [], g = { P: new Float64Array(54), N: new Float64Array(54), Wd: new Float64Array(27), n: 26, L0: 1 };
  const px = (x: number, y: number): P2 => [(x + f.B) * f.sc, (y + f.B) * f.sc];
  const tracts = tractCorners(G);
  const anchored = (x: number, y: number): boolean => tracts.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.3 * G.R) || Math.hypot(x - G.cx, y - G.cy) < 0.25 * G.R;
  for (const b of septaBands(G, [0, 0, 0])) {
    bandGeomInto(g, b.A, b.B, b.o, b.o.path);
    const raw: P2[] = [];
    if (b.kind === 'spur') {
      // (a spur: one calm curve)
      const ax = b.A[0], ay = b.A[1], dx = b.B[0] - ax, dy = b.B[1] - ay, l = Math.hypot(dx, dy) || 1, bow = (hash(b.o.seed) - 0.5) * 0.12 * l;
      for (let i = 0; i <= 26; i++) { const u = i / 26, off = bow * Math.sin(Math.PI * u); raw.push(px(ax + dx * u - dy / l * off, ay + dy * u + dx / l * off)); }
    } else for (let i = 0; i <= 26; i++) raw.push(px(g.P[2 * i]!, g.P[2 * i + 1]!));
    // (Catmull-Rom, 6 samples a span)
    const pts: P2[] = [];
    for (let i = 0; i < 26; i++) {
      const p0 = raw[Math.max(0, i - 1)]!, p1 = raw[i]!, p2 = raw[i + 1]!, p3 = raw[Math.min(26, i + 2)]!;
      for (let k = 0; k < 6; k++) {
        const t = k / 6, t2 = t * t, t3 = t2 * t;
        const c = (j: 0 | 1): number => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
        pts.push([c(0), c(1)]);
      }
    }
    pts.push(raw[26]!);
    out.push(polyCurve(pts, b.kind, b.o.seed, anchored(b.A[0], b.A[1]), anchored(b.B[0], b.B[1])));
  }
  return out;
}
/** A wandering path from (x, y) at heading a, length L, pulled toward a point. */
function walk(x: number, y: number, a: number, L: number, turn: number, seed: number, pull: P2, steps = 40): P2[] {
  const pts: P2[] = [[x, y]], st = L / steps; let da = 0;
  for (let i = 0; i < steps; i++) {
    da = da * 0.8 + (hash(seed + i * 1.77) - 0.5) * turn;
    const want = Math.atan2(pull[1] - y, pull[0] - x); let d = want - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += d * 0.05;
    a += da * 0.25; x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]);
  }
  return pts;
}
/** One short thin septum from each hex septum into the lobule, wandering toward the vein (the nodules begin). */
function thinSepta(main: Curve[], f: Frame): Curve[] {
  const out: Curve[] = [], [vx, vy] = f.vein;
  main.filter((c) => c.kind === 'hex').forEach((cv) => {
    const sd = cv.seed * 7, t = cv.len * (0.25 + 0.5 * hash(sd)), [x, y, nx, ny] = cv.at(t);
    const side = (vx - x) * nx + (vy - y) * ny > 0 ? 1 : -1, a = Math.atan2(ny * side, nx * side) + (hash(sd + 1) - 0.5) * 1.0;
    out.push(polyCurve(walk(x, y, a, (16 + 14 * hash(sd + 2)) * f.U, 0.8, sd, [vx, vy]), 'thin', sd, true, false));
  });
  return out;
}

const BASE: Record<string, number> = { hex: 10.5, pc: 8.5, spur: 6.5, thin: 1.9 };
const COUNT: Record<string, number> = { hex: 120, pc: 95, spur: 55, thin: 11 };
/** A septum's organic half width at t: a slow swell, a fan where it meets a tract, a close toward a free growing end. */
function halfW(cv: Curve, t: number, U: number): number {
  let ends = Infinity; if (cv.anchorA) ends = Math.min(ends, t); if (cv.anchorB) ends = Math.min(ends, cv.len - t);
  let free = Infinity; if (!cv.anchorA) free = Math.min(free, t); if (!cv.anchorB) free = Math.min(free, cv.len - t);
  const sd = cv.seed * 3.7, swell = 1 + 0.3 * (0.6 * Math.sin(t / (70 * U) + sd) + 0.4 * Math.sin(t / (29 * U) + 2.3 * sd));
  const fan = 1 + 0.9 * Math.pow(1 - sst(0, 20 * U, ends), 2), close = free === Infinity ? 1 : 0.3 + 0.7 * sst(0, 0.5 * cv.len, free);
  return (BASE[cv.kind] ?? 3.5) * U * swell * fan * close;
}
/** A septum's strands: the sheaf (each its own width, length, drift, tone and fade), the soft body below, the bright fine fibres above. */
function septumStrands(cv: Curve, U: number): St[] {
  const out: St[] = [], n = COUNT[cv.kind] ?? 30, both = cv.anchorA && cv.anchorB, sd0 = cv.seed * 13.7;
  const septPh = hash(sd0) * TAU, lam = (17 + 7 * hash(sd0 + 1)) * U;
  for (let i = 0; i < n; i++) {
    const h = (k: number): number => hash(sd0 + i * 7.31 + k * 1.913);
    const gU = (h(1) + h(2) + h(3)) / 3, u = clamp((gU - 0.5) * 2.1, -0.98, 0.98), dA = 0.11 + 0.08 * h(4), dL = (70 + 80 * h(5)) * U, dP = h(6) * TAU;
    const fine = h(7) < 0.68, w0 = (fine ? 0.32 + 0.3 * h(8) : 0.75 + 0.5 * h(8)) * U;
    // (a few run the whole way; most are shorter and staggered, so ends are scattered and tucked among neighbours)
    const L = h(9) < 0.14 ? 1 : 0.22 + 0.6 * h(10);
    let e0: number, e1: number, origin: 0 | 1;
    if (both) { origin = h(11) < 0.5 ? 0 : 1; const off = h(12) < 0.55 ? 0 : h(13) * (1 - L); e0 = origin === 0 ? off : 1 - off - L; e1 = e0 + L; }
    else {
      origin = cv.anchorA ? 0 : 1;
      const reach = clamp(L + 0.25 * (1 - Math.abs(u)), 0.2, 1), off = h(12) < 0.6 ? 0 : h(13) * 0.3 * (1 - reach);
      e0 = origin === 0 ? off : 1 - off - reach; e1 = e0 + reach;
    }
    e0 = clamp(e0); e1 = clamp(e1);
    const startsAtEnd = (origin === 0 ? e0 : 1 - e1) < 0.01;
    const launch = clamp(0.42 * Math.pow(Math.abs(u), 1.3) + 0.14 * h(14) + (startsAtEnd ? 0 : 0.08) + (fine ? 0 : 0.04), 0, 0.64);
    // (the variable fade: every strand its own opacity, the edge ones fainter)
    const fadeU = 1 - sst(0.25, 1.0, Math.abs(u)), al = (0.25 + 0.75 * h(22)) * (0.45 + 0.55 * fadeU);
    out.push({
      cv, u, dA, dL, dP, w0, e0, e1, origin, launch, v: fine ? 0.1 + 0.4 * h(18) : 0.45 + 0.55 * h(18), al,
      lam: lam * (0.92 + 0.16 * h(19)), amp: (fine ? 0.7 : 0.5) * U, ph: septPh + (h(20) - 0.5) * 0.8, ph2: h(21) * TAU, ch: 0, layer: 1, hue: (h(23) - 0.5) * 2,
    });
  }
  // richness: soft wide body strands underneath (felt, not seen) and a few bright fine fibres on top
  const nb = Math.round(n * 0.22), nh = Math.round(n * 0.12), base = out.slice();
  for (let i = 0; i < nb + nh; i++) {
    const src = base[Math.floor(hash(sd0 + 500 + i * 3.1) * base.length)]!, body = i < nb, hh = hash(sd0 + 600 + i * 2.3);
    out.push({
      ...src, u: clamp(src.u * (body ? 0.7 : 0.85), -0.9, 0.9), w0: (body ? 2.2 + 1.6 * hh : 0.22 + 0.1 * hh) * U, al: body ? 0.1 + 0.12 * hh : 0.7 + 0.25 * hh,
      v: body ? 0.4 + 0.3 * hh : 0, launch: Math.min(0.7, src.launch + (body ? 0.05 : 0.12)), layer: body ? 0 : 2, amp: body ? 0.3 * U : src.amp, ph2: hh * TAU,
    });
  }
  return out;
}
/** Arcs round a tract or the vein (radius r0 to r1), the outer ones fainter. */
function ringStrands(cx: number, cy: number, r0: number, r1: number, n: number, seed: number, ch: 1 | 2, U: number): St[] {
  const out: St[] = [];
  for (let i = 0; i < n; i++) {
    const h = (k: number): number => hash(seed + i * 5.13 + k * 1.37), r = r0 + (r1 - r0) * Math.pow(h(1), 1.35), span = (60 + 200 * h(2)) * Math.PI / 180;
    const fine = h(3) < 0.6, a0 = h(4) * TAU;
    const cv: Curve = {
      len: r * span, anchorA: false, anchorB: false, seed: seed + i, kind: 'ring',
      at(s) {
        const a = a0 + s / r, rr = r * (1 + 0.08 * Math.sin(3 * a + seed) + 0.04 * Math.sin(5 * a + 2 * seed));
        return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, Math.cos(a), Math.sin(a)];
      },
    };
    const rq = (r - r0) / (r1 - r0);
    out.push({
      cv, u: 0, dA: 0, dL: 1, dP: 0, w0: (fine ? 0.32 + 0.3 * h(5) : 0.7 + 0.45 * h(5)) * U, e0: 0, e1: 1, origin: h(6) < 0.5 ? 0 : 1,
      launch: 0.5 * rq + 0.1 * h(7), v: fine ? 0.1 + 0.4 * h(8) : 0.45 + 0.55 * h(8), al: (0.4 + 0.6 * h(11)) * (1 - 0.5 * rq),
      lam: 16 * U, amp: 0.45 * U, ph: h(9) * TAU, ph2: h(10) * TAU, ch, layer: 1, hue: 0,
    });
  }
  return out;
}
/** The periportal or perivenular spurs (owner, 1 Dec: "portal and central fibrosis (schisto and SOS) must be better pronounced"): short radial strands that leave
 *  the cuff late in its growth and reach out among the cells, each with a gentle bend, so a well-grown cuff reads as a star of scar, never a clean disc. */
function spokeStrands(cx: number, cy: number, r0: number, l0: number, l1: number, n: number, seed: number, ch: 1 | 2, U: number): St[] {
  const out: St[] = [];
  for (let i = 0; i < n; i++) {
    const h = (k: number): number => hash(seed + 77 + i * 3.91 + k * 1.71), a0 = (i + 0.7 * h(1)) / n * TAU, len = l0 + (l1 - l0) * Math.pow(h(2), 1.4), bend = (h(3) - 0.5) * 0.9;
    const cv: Curve = {
      len, anchorA: false, anchorB: false, seed: seed + 50 + i, kind: 'spoke',
      at(s2) {
        const q = s2 / len, a = a0 + bend * q * q, r = r0 + s2;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, -Math.sin(a), Math.cos(a)];
      },
    };
    const fine = h(4) < 0.55;
    out.push({
      cv, u: 0, dA: 0, dL: 1, dP: 0, w0: (fine ? 0.35 + 0.3 * h(5) : 0.8 + 0.6 * h(5)) * U, e0: 0, e1: 1, origin: 0,
      launch: 0.3 + 0.35 * h(6), v: 0.3 + 0.6 * h(7), al: (0.35 + 0.55 * h(8)) * (1 - 0.35 * (len - l0) / (l1 - l0)),
      lam: 14 * U, amp: 0.5 * U, ph: h(9) * TAU, ph2: h(10) * TAU, ch, layer: 1, hue: 0,
    });
  }
  return out;
}
/** The lumen's scar (SOS only, owner, 1 Dec: "I don't think we need fibrosis inside central vein for cirrhosis. Only SOS"; "appears to pop in suddenly"): its rings
 *  come in only past INTIMA_ON of the vein's ring growth, which cirrhosis never reaches (veinRingG caps it at CIRR_VEIN_MAX), the wall's first, each laid slowly
 *  round its arc over INTIMA_WIN; the whole lining arrives by 0.9, so SOS (0.89) shows it nearly whole. */
export const INTIMA_ON = 0.72, INTIMA_WIN = 0.15, CIRR_VEIN_MAX = 0.65;
const intima = (sts: St[]): St[] => sts.map((s, i) => ({ ...s, launch: INTIMA_ON + 0.03 * ((i * 0.618) % 1), win: INTIMA_WIN }));
/** A strand's centre line at t: the curve, its place across the septum (with a slow drift), the crimp. */
function centre(s: St, t: number, U: number): [number, number, number, number] {
  const [x, y, nx, ny] = s.cv.at(t), cv = s.cv;
  if (cv.kind === 'ring' || cv.kind === 'spoke') { const o = s.amp * Math.sin(t / s.lam * TAU + s.ph); return [x + nx * o, y + ny * o, nx, ny]; }
  let ends = Infinity; if (cv.anchorA) ends = Math.min(ends, t); if (cv.anchorB) ends = Math.min(ends, cv.len - t);
  const crimpK = ends === Infinity ? 1 : sst(0, 6 * U, ends), W = halfW(cv, t, U);
  const o = (s.u + s.dA * Math.sin(t / s.dL * TAU + s.dP)) * W + s.amp * crimpK * Math.sin(t / s.lam * TAU + s.ph);
  return [x + nx * o, y + ny * o, nx, ny];
}
/** The stage at which every nodule is closed by thin septa (Laennec 4A), and the share of a septum's strands laid by then. */
export const SEPTA_THIN_G = 0.78, SEPTA_THIN_SHARE = 0.22;
/** A channel's own growth at slider G (septa: per kind, so the edges bridge first). */
function chG(cv: Curve, G: number): number {
  const k = cv.kind;
  if (k === 'thin') return clamp((G - 0.45) / 0.55);
  // (every septum that leaves a tract begins with the others: see front. The septa close the nodules thin, with their core strands, by
  //  SEPTA_THIN_G, and their flank strands come in after it, so the septa thicken from compensated to decompensated: owner, 1 Dec)
  return SEPTA_THIN_SHARE * clamp((G - 0.08) / (SEPTA_THIN_G - 0.28)) + (1 - SEPTA_THIN_SHARE) * clamp((G - SEPTA_THIN_G) / (1 - SEPTA_THIN_G));
}
/** How far (share of the septum) fibrosis has reached from an end at slider G: septa reach out partway (F2) and bridge tract to tract only from about
 *  55% (F3); portal-central bridges later, growing from the tract first. */
function front(cv: Curve, G: number, end: 0 | 1, f: Frame): number {
  const k = cv.kind;
  if (k === 'pc') {
    const [x, y] = cv.at(end ? cv.len : 0);
    if (Math.hypot(x - f.vein[0], y - f.vein[1]) < 0.3 * f.R * f.sc) return 0.6 * sst(0.58, 0.95, G);
  }
  if (k === 'hex') return hexReach(G);
  // (a portal-central septum or a spur leaves its tract as early as the portal-portal ones do, and reaches far only later: begun later, their strands crossing
  //  the portal-portal fan by the tract showed inside the fan's earlier reveal and were cut flat at its flank, owner, 1 Dec: "segments fading")
  if (k === 'pc') return 0.3 * sst(0.1, 0.5, G) + 0.75 * sst(0.6, 0.96, G);
  if (k === 'spur') return 0.25 * sst(0.1, 0.5, G) + 0.8 * sst(0.55, 0.92, G);
  if (k === 'thin') return sst(0.62, 1, G);
  return 1;
}
/** How far a portal-portal septum has reached from EACH tract at slider G: under half until about 55% (no bridge before F3), past half by 78%. */
export function hexReach(G: number): number { return 0.4 * sst(0.1, 0.5, G) + 0.65 * sst(0.55, 0.78, G); }
/** The grown extent [sa, sb] of a strand (arc length) at its channel's growth g and slider G, or null. */
function grown(s: St, g: number, G: number, f: Frame): [number, number] | null {
  const prog = easeOut(clamp((g - s.launch) / (s.win ?? 0.35))); if (prog <= 0) return null;
  const cv = s.cv, a = s.e0 * cv.len, b = s.e1 * cv.len, L = (b - a) * prog;
  let sa = s.origin === 0 ? a : b - L, sb = s.origin === 0 ? a + L : b;
  if (s.ch === 0) {
    // (each strand's own reach, 0.62 to 1.2 of the septum's: ends scattered along the front, so it is a fringe of fibre tips, never a cut; 1.2 x 0.4 stays short of a bridge)
    const jit = 0.62 + 0.58 * ((s.ph2 / TAU) % 1), fr = Math.min(1, front(cv, G, s.origin, f) * jit * (1 - 0.22 * Math.abs(s.u))) * cv.len, U = f.U;
    if (s.origin === 0 && (cv.anchorA || !cv.anchorB)) { if (sa >= fr - 2 * U) return null; sb = Math.min(sb, fr); }
    if (s.origin === 1 && (cv.anchorB || !cv.anchorA)) { const lim = cv.len - fr; if (sb <= lim + 2 * U) return null; sa = Math.max(sa, lim); }
  }
  return sb > sa ? [sa, sb] : null;
}
/** A strand's own growth at slider G (septa) or at its channel's growth (tracts, vein: g itself). */
const gOf = (s: St, G: number): number => s.ch === 0 ? chG(s.cv, G) : G;
/** The ribbon's outline between ta and tb: tapered to points at both ends (pow 0.7), a gentle breath along it. */
function ribbon(s: St, ta: number, tb: number, U: number, step: number, ws = 1): { L: P2[]; R: P2[]; t: number[] } {
  const L: P2[] = [], R: P2[] = [], ts: number[] = [], n = Math.max(6, Math.ceil((tb - ta) / step)), len = tb - ta;
  const Lt = Math.min(8 * U, 0.45 * len), Ls = Math.min(5 * U, 0.45 * len), head = s.origin === 0 ? tb : ta, tail = s.origin === 0 ? ta : tb;
  for (let i = 0; i <= n; i++) {
    const t = ta + len * i / n, [x, y, nx, ny] = centre(s, t, U);
    const w = ws * s.w0 * Math.pow(Math.min(1, Math.abs(head - t) / Lt), 0.7) * Math.pow(Math.min(1, Math.abs(t - tail) / Ls), 0.7) * (1 + 0.1 * Math.sin(t / (34 * U) * TAU + s.ph2));
    L.push([x + nx * w / 2, y + ny * w / 2]); R.push([x - nx * w / 2, y - ny * w / 2]); ts.push(t);
  }
  return { L, R, t: ts };
}

interface Pal { y: number[]; m: number[]; d: number[]; floor: number[] }
function palette(dark: boolean, tri: boolean, stain: StainKind = 'trichrome'): Pal {
  // (the Reticulin's silver, reticulin.ts: the septa's type I collagen pale mauve-grey, docs/approved/reticulin.md)
  if (tri && stain === 'reticulin') { const R = retPalette(); return { y: R.collY.map((v) => v * 255), m: R.collM.map((v) => v * 255), d: R.collD.map((v) => v * 255),
    floor: R.collFloor.map((v) => v * 255) }; }
  // (H&E: the collagen eosin's paler pink, trichrome.ts hnePalette)
  if (tri && stain === 'hne') { const H = hnePalette(); return { y: H.collY.map((v) => v * 255), m: H.collM.map((v) => v * 255), d: H.collD.map((v) => v * 255),
    floor: H.collFloor.map((v) => v * 255) }; }
  if (tri) return { y: hex('#A8C8EA'), m: hex('#4F7DB8'), d: hex('#28508F'), floor: hex(dark ? '#7E96C4' : '#C3D3EC') };
  return dark
    ? { y: hex('#EBDDBB'), m: hex('#DBC799'), d: hex('#BFA573'), floor: hex('#835B46') }
    : { y: hex('#D9BE92'), m: hex('#C8A572'), d: hex('#A98450'), floor: hex('#DCAE94') };
}
/** The septa's three collagen tones (bytes, young, middle, deep) in the plain look.
 *  What the Wedge routes' bands wear, so a sealed nodule's ring is the strands' own colour (docs/approved/wedge-routes.md). */
export const septumTones = (dark: boolean): { y: number[]; m: number[]; d: number[] } => { const P = palette(dark, false); return { y: P.y, m: P.m, d: P.d }; };
/** The bright fine fibres' colour (bytes): under silver the reticulin in the septa, black; otherwise the strand's pale tone lifted toward white. */
const fibreColour = (P: Pal, ret: boolean): number[] => (ret ? retPalette().fibre.map((v) => v * 255) : mix(P.y, [255, 255, 250], 0.25));
/** The thin lines' colours as the shader takes them (0 to 1): the look's own fibre, the stain's fibre, whether the stain draws the nodule's rim (the Reticulin only), and the rim's ink. */
export function lineColours(dark: boolean, stain: StainKind): { look: number[]; stain: number[]; rim: number; rimInk: number[] } {
  const ret = stain === 'reticulin', to01 = (c: number[]): number[] => c.map((v) => v / 255);
  return { look: to01(fibreColour(palette(dark, false, stain), false)), stain: to01(fibreColour(palette(dark, true, stain), ret)), rim: ret ? 1 : 0, rimInk: retPalette().fibre.slice() };
}
const ramp = (P: Pal, v: number): number[] => v < 0.5 ? mix(P.y, P.m, v * 2) : mix(P.m, P.d, (v - 0.5) * 2);

/** Under silver the reticulin condenses at each nodule's edge (docs/approved/reticulin.md): along both edges of every septum a continuous black line (layer NOD_RIM_LAYER),
 *  painted only in the Reticulin's half of the colour layer. It is laid with the septum's LAST strand, so in the time map it is the earliest arrival only where no other
 *  strand lies (pixels the look's own half leaves empty): the look and the Trichrome grow exactly as before. NOD_RIM_U: how far out on the septum's half width it runs. */
export const NOD_RIM_LAYER = 3, NOD_RIM_U = 0.9, NOD_RIM_W = 0.8, NOD_RIM_ALPHA = 0.9;
function rimStrands(mine: St[], U: number): St[] {
  const core = mine.filter((s) => s.layer === 1); if (!core.length) return [];
  const last = core.reduce((a, b) => (b.launch > a.launch ? b : a)), latest = Math.max(...mine.map((s) => s.launch));
  // (ph2 0.66 TAU: the strand's own reach factor in grown() is 1.0, the septum's whole front)
  return [-1, 1].map((sg) => ({ ...last, launch: latest, u: sg * NOD_RIM_U, dA: 0.03, dL: last.dL, e0: 0, e1: 1, w0: NOD_RIM_W * U, amp: 0.15 * U, ph2: 0.66 * TAU, al: NOD_RIM_ALPHA,
    layer: NOD_RIM_LAYER, hue: 0, v: 1 }));
}

/** Everything the painters need, built once per plate size. */
interface Built { f: Frame; curves: Curve[]; sts: St[]; vr: number }
function build(G: CollagenShape, sc: number, B: number, cvRpx: number): Built {
  const f: Frame = { sc, B, U: G.R * sc / 100, vein: [(G.cx + B) * sc, (G.cy + B) * sc], R: G.R };
  const main = septaCurves(G, f), curves = [...main, ...thinSepta(main, f)], sts: St[] = [];
  // (the rim only on the main septa that close the nodules; the thin incomplete ones stay brown wisps)
  for (const cv of curves) { const mine = septumStrands(cv, f.U); sts.push(...mine, ...(main.includes(cv) ? rimStrands(mine, f.U) : [])); }
  tractCorners(G).forEach(([x, y], k) => {
    const tx = (x + B) * sc, ty = (y + B) * sc;
    sts.push(...ringStrands(tx, ty, 4.2 * f.U, 19 * f.U, 120, 400 + k * 31, 1, f.U), ...spokeStrands(tx, ty, 8 * f.U, 8 * f.U, 26 * f.U, 34, 400 + k * 31, 1, f.U));
  });
  const vr = cvRpx * sc;
  // (the vein's scar, owner, 1 Dec: "for SOS or like central vein fibrosis the fibrosis shouldn't spread that much around it and we should see some fibrosis inside
  //  the central vein"): a tight dense cuff (+8 U, was +19), a few short perivenular wisps, and fibrous intimal rings inside the wall narrowing the lumen, the wall's first)
  sts.push(
    ...ringStrands(f.vein[0], f.vein[1], vr + 0.4 * f.U, vr + 8 * f.U, 90, 900, 2, f.U),
    ...spokeStrands(f.vein[0], f.vein[1], vr + 4 * f.U, 4 * f.U, 11 * f.U, 14, 900, 2, f.U),
    ...intima(ringStrands(f.vein[0], f.vein[1], vr, 0.5 * vr, 50, 950, 2, f.U)),
  );
  return { f, curves, sts, vr };
}
/** The floor (a faint matrix between the strands) at slider G: where 3 or more core strands run abreast, bounded by the outermost centre lines; round each tract a disc. */
function floorPath(c: Ctx, bt: Built, G: number, G0: CollagenShape): void {
  const { f, curves, sts } = bt, U = f.U;
  for (const cv of curves) {
    const mine = sts.filter((s) => s.cv === cv && s.layer === 1), g = chG(cv, G) - 0.08, ext = mine.map((s) => grown(s, g, G, f));
    let prev: number[] | null = null;
    for (let t = 0; t <= cv.len; t += 3) {
      let lo = Infinity, hi = -Infinity, sLo: St | null = null, sHi: St | null = null, cnt = 0;
      mine.forEach((s, i) => {
        const e = ext[i]; if (!e || Math.abs(s.u) > 0.55 || t < e[0] + 3 * U || t > e[1] - 3 * U) return; cnt++;
        const k = s.u + s.dA * Math.sin(t / s.dL * TAU + s.dP); if (k < lo) { lo = k; sLo = s; } if (k > hi) { hi = k; sHi = s; }
      });
      if (cnt >= 3 && sLo && sHi) {
        const a = centre(sLo, t, U), b = centre(sHi, t, U), cur = [a[0], a[1], b[0], b[1]];
        if (prev) { c.moveTo(prev[0]!, prev[1]!); c.lineTo(prev[2]!, prev[3]!); c.lineTo(cur[2]!, cur[3]!); c.lineTo(cur[0]!, cur[1]!); c.closePath(); }
        prev = cur;
      } else prev = null;
    }
  }
  void G0;
}
/** The vein's floor at its growth g: a faint matrix filling the lumen's fibrous lining and the tight cuff, so the gaps between its rings read as tissue and
 *  never as dark slashes through the scar (owner, 1 Dec, SOS at x80). */
function veinFloor(c: Ctx, bt: Built, g: number): void {
  const { f } = bt; if (g <= 0.15 || bt.vr <= 0) return;
  const cx = f.vein[0], cy = f.vein[1], r1 = bt.vr + (1 + 6 * clamp((g - 0.15) / 0.7)) * f.U, r0 = bt.vr * (1 - 0.4 * clamp((g - INTIMA_ON) / (INTIMA_ON + 0.03 + INTIMA_WIN - INTIMA_ON)));
  for (const [r, cw] of [[r1, true], [r0, false]] as const) {
    for (let i = 0; i <= 72; i++) {
      const k = cw ? i : 72 - i, a = k / 72 * TAU, rr = r * (1 + 0.06 * Math.sin(3 * a + 900) + 0.03 * Math.sin(5 * a + 1800));
      if (i) c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath();
  }
}
function tractFloor(c: Ctx, G0: CollagenShape, bt: Built, gt: number): void {
  const { f } = bt; if (gt <= 0.25) return;
  tractCorners(G0).forEach(([x, y], k) => {
    const tx = (x + f.B) * f.sc, ty = (y + f.B) * f.sc, r = (4 + 10 * clamp((gt - 0.25) / 0.6)) * f.U, sd = 400 + k * 31;
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * TAU, rr = r * (1 + 0.08 * Math.sin(3 * a + sd) + 0.04 * Math.sin(5 * a + 2 * sd)), X = tx + Math.cos(a) * rr, Y = ty + Math.sin(a) * rr;
      if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
    }
    c.closePath();
  });
}
/** About when a strand first shows (slider units for the septa, the channel's growth for the rings and spurs). */
const KIND_ON: Record<string, number> = { hex: 0.08, pc: 0.08, spur: 0.08, thin: 0.45 };
const arrives = (s: St): number => s.ch === 0 ? (KIND_ON[s.cv.kind] ?? 0.3) + 0.6 * s.launch : s.launch;
/** Draw order: the body below, the sheaf, the bright fibres above; within a layer the LATEST first, so the earliest lie on top. The colour layer is one picture
 *  revealed by each pixel's earliest arrival, so a later strand crossing an earlier one shows inside the earlier one's reveal before its own time; drawn under the
 *  earlier strands it stays hidden there and is seen growing tip first where it runs alone (owner, 1 Dec: "segments fading ... rather than organic growth"). */
const order = (sts: St[]): St[] => sts.slice().sort((a, b) => (a.layer - b.layer) || (arrives(b) - arrives(a)));
const fillPoly = (c: Ctx, L: P2[], R: P2[]): void => {
  c.beginPath(); c.moveTo(L[0]![0], L[0]![1]);
  for (let i = 1; i < L.length; i++) c.lineTo(L[i]![0], L[i]![1]);
  for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i]![0], R[i]![1]);
  c.closePath(); c.fill();
};

/** How see-through the scar is (owner, 1 Dec: "make the fibrosis a bit more faded, they're too opaque"): every strand's own alpha is scaled by STRAND_FADE and the
 *  floor under them is drawn at FLOOR_ALPHA (was 1 and 0.7), so the cells show through; the alpha falls toward 0 (premultiplied), never toward black. */
export const STRAND_FADE = 0.72, FLOOR_ALPHA = 0.42;

let cache: { key: string; bt: Built } | null = null;
const built = (G: CollagenShape, sc: number, B: number, cvR: number): Built => {
  const key = `${sc}|${B}|${cvR}|${G.R}`;
  if (!cache || cache.key !== key) cache = { key, bt: build(G, sc, B, cvR) };
  return cache.bt;
};

/** The colour layer at full growth, premultiplied by the canvas, in a canvas two plates wide (n px each): the look's colours left, the stain's right (the Trichrome's, or the Reticulin's
 *  when `stain` says so: the right half is repainted when the stain shown changes, lobule3d.ts).
 *  cvR: the vein's wall radius in plate units (x PLATE_S = world px). */
export function paintStrands(
  c: Ctx, n: number, sc: number, B: number, G0: CollagenShape, cvRpx: number, dark: boolean, stain: StainKind = 'trichrome', only?: 'look' | 'stain', withLines = false,
): void {
  const bt = built(G0, sc, B, cvRpx), sts = order(bt.sts);
  // (`only`: one half alone, drawn at the canvas's origin: the detail window (strand-detail.ts) paints the half on screen under a scaled canvas, in the same px as the full plate)
  for (const tri of only ? [only === 'stain'] : [false, true]) {
    const P = palette(dark, tri, stain), ret = tri && stain === 'reticulin';
    c.save(); c.translate(tri && !only ? n : 0, 0);
    c.globalAlpha = FLOOR_ALPHA; c.fillStyle = rgb(P.floor);
    c.beginPath(); floorPath(c, bt, 1, G0); tractFloor(c, G0, bt, 1 - 0.08); c.fill('nonzero');
    c.beginPath(); veinFloor(c, bt, 1); c.fill('nonzero');
    for (const s of sts) {
      // (the thin lines, the bright fibres and the nodule's rim, are the shader's: strand-lines.ts draws them from their centre lines
      //  at the screen's own resolution, so a raster of them is never made)
      if (s.layer >= 2 && !withLines) continue;
      // (the nodule's rim is the silver's alone)
      if (s.layer === NOD_RIM_LAYER && !ret) continue;
      const e = grown(s, gOf(s, 1), 1, bt.f); if (!e) continue;
      let col = s.layer === NOD_RIM_LAYER ? retPalette().fibre.map((v) => v * 255) : ramp(P, s.v);
      // (the fine bright fibres on top; under silver they are the reticulin in the septa: black)
      if (s.layer === 2) col = fibreColour(P, ret);
      if (s.hue) col = [col[0]! * (1 + 0.035 * s.hue), col[1]!, col[2]! * (1 - 0.05 * s.hue)];
      const r = ribbon(s, e[0], e[1], bt.f.U, 2);
      c.globalAlpha = s.layer === NOD_RIM_LAYER ? s.al : s.al * STRAND_FADE; c.fillStyle = rgb(col); fillPoly(c, r.L, r.R);
    }
    fibroblasts(c, sts, bt.f, dark, tri && !ret);
    c.restore();
  }
  c.globalAlpha = 1;
}

/** A strand's arrival across its width: [width share, lag in growth units]; the narrow core first, the full width STRAND_FLANK_LAG later. */
export const STRAND_FLANK_LAG = 0.06;
const STRAND_CORE: readonly (readonly [number, number])[] = [[1, STRAND_FLANK_LAG], [0.55, 0.45 * STRAND_FLANK_LAG], [0.2, 0]];
const FLOOR_STEPS = 24, FLOOR_LAG = 0.05;
/** The strands' reveal front half width (the shader's STR_H; the painter's collagen keeps GROW_H 0.065): narrow, so a strand's tip is a crisp running point. */
export const STRAND_FRONT_H = 0.022;
/** The arrival times (n x n): each pixel the slider value at which it first shows, R septa (as G), G tracts (their growth), B vein (its growth); 255 never.
 *  Painted with 'darken' over white, so where strands cross the earliest wins. */
export function paintStrandTimes(c: Ctx, n: number, sc: number, B: number, G0: CollagenShape, cvRpx: number): void {
  const bt = built(G0, sc, B, cvRpx), f = bt.f, K = 96;
  c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillRect(0, 0, n, n);
  c.globalCompositeOperation = 'darken';
  const grey = (ch: 0 | 1 | 2, v: number): string => {
    const b = Math.round(clamp(v) * STRAND_T_MAX * 255);
    return ch === 0 ? `rgb(${b},255,255)` : ch === 1 ? `rgb(255,${b},255)` : `rgb(255,255,${b})`;
  };
  // the floor, level by level (the latest first, so each earlier level darkens it), FLOOR_STEPS levels and FLOOR_LAG behind the strands: with 10 levels it came in
  // as broad segments fading in ahead of the fibres (owner, 1 Dec: "segments fading ... rather than organic growth of fibers"); now the fibres lead and the matrix follows
  for (let k = FLOOR_STEPS; k >= 1; k--) {
    const G = k / FLOOR_STEPS, at = Math.min(STRAND_T_LAST, G + FLOOR_LAG);
    c.fillStyle = grey(0, Math.max(SEPTA_G0, at)); c.beginPath(); floorPath(c, bt, G, G0); c.fill('nonzero');
    c.fillStyle = grey(1, at); c.beginPath(); tractFloor(c, G0, bt, G - 0.08); c.fill('nonzero');
    c.fillStyle = grey(2, at); c.beginPath(); veinFloor(c, bt, G); c.fill('nonzero');
  }
  for (const s of bt.sts) {
    const full = grown(s, gOf(s, 1), 1, f); if (!full) continue;
    // (the extent at each step of the slider: coverage only grows, so the first step that covers a point is found by halving)
    const ext: ([number, number] | null)[] = [];
    for (let k = 0; k <= K; k++) { const G = k / K; ext.push(grown(s, gOf(s, G), G, f)); }
    const first = (t: number): number => {
      let lo = 0, hi = K;
      const cov = (k: number): boolean => { const e = ext[k]; return !!e && t >= e[0] - 0.5 && t <= e[1] + 0.5; };
      if (!cov(K)) return 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cov(m)) hi = m; else lo = m + 1; }
      return lo / K;
    };
    // (the core arrives first and the strand's flanks STRAND_FLANK_LAG later, so a growing end is a point running ahead, a fibre laid down tip first, never a cut
    //  fading in; owner, 1 Dec: "still feels like segments fading ... rather than organic growth of fibers")
    const r = ribbon(s, full[0], full[1], f.U, 5), vs = r.t.map(first);
    for (const [ws, lag] of STRAND_CORE) {
      // (the narrower ribbons are the full one drawn in toward its centre line: the same samples, the same times, no second walk)
      const k0 = (1 - ws) / 2, k1 = 1 - k0;
      const Lx = (i: number): number => r.L[i]![0] * k1 + r.R[i]![0] * k0, Ly = (i: number): number => r.L[i]![1] * k1 + r.R[i]![1] * k0;
      const Rx = (i: number): number => r.L[i]![0] * k0 + r.R[i]![0] * k1, Ry = (i: number): number => r.L[i]![1] * k0 + r.R[i]![1] * k1;
      // (one polygon per run of samples that arrive together, overlapping the next run by two samples, so no seam shows a later time)
      const n = r.L.length;
      for (let i = 0; i + 1 < n;) {
        let e = i + 1; while (e + 1 < n && vs[e] === vs[i]) e++;
        const j = Math.min(n - 1, e + 1), v = vs[i]!;
        c.fillStyle = grey(s.ch, v >= 1 ? 1 : Math.min(STRAND_T_LAST, v + lag));
        c.beginPath(); c.moveTo(Lx(i), Ly(i));
        for (let q = i + 1; q <= j; q++) c.lineTo(Lx(q), Ly(q));
        for (let q = j; q >= i; q--) c.lineTo(Rx(q), Ry(q));
        c.closePath(); c.fill();
        i = e;
      }
    }
  }
  c.restore();
}
/** The thin lines (the bright fine fibres, layer 2, and the nodule's rim in the silver, layer 3) as centre lines for the shader (strand-lines.ts): the same ribbons the painter drew, sampled every
 *  LINE_STEP plate px, each sample with its place, normal, half width and the slider value at which it arrives (the times' own rule: the first of K steps that covers it). Plate px, v from the top. */
export const LINE_STEP = 8, LINE_K = 96;
/** Each side of a thin line is at least this many device px wide (strand-lines.ts widens a thinner one and keeps its ink as alpha). */
export const LINE_MIN_HALF_PX = 0.7;
export interface StrandLine { layer: 2 | 3; al: number; hue: number; x: number[]; y: number[]; nx: number[]; ny: number[]; hw: number[]; t: number[] }
export function strandLines(G0: CollagenShape, n: number, sc: number, B: number, cvRpx: number): StrandLine[] {
  const bt = built(G0, sc, B, cvRpx), f = bt.f, out: StrandLine[] = [];
  void n;
  for (const s of bt.sts) {
    if (s.layer !== 2 && s.layer !== NOD_RIM_LAYER) continue;
    const full = grown(s, gOf(s, 1), 1, f); if (!full) continue;
    const ext: ([number, number] | null)[] = [];
    for (let k = 0; k <= LINE_K; k++) { const G = k / LINE_K; ext.push(grown(s, gOf(s, G), G, f)); }
    const first = (t: number): number => {
      const cov = (k: number): boolean => { const e = ext[k]; return !!e && t >= e[0] - 0.5 && t <= e[1] + 0.5; };
      if (!cov(LINE_K)) return 1;
      let lo = 0, hi = LINE_K;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cov(m)) hi = m; else lo = m + 1; }
      return lo / LINE_K;
    };
    const r = ribbon(s, full[0], full[1], f.U, LINE_STEP), al = s.layer === NOD_RIM_LAYER ? s.al : s.al * STRAND_FADE;
    const ln: StrandLine = { layer: s.layer as 2 | 3, al, hue: s.hue, x: [], y: [], nx: [], ny: [], hw: [], t: [] };
    r.t.forEach((t, i) => {
      const c = centre(s, t, f.U), L = r.L[i]!, R = r.R[i]!;
      ln.x.push(c[0]); ln.y.push(c[1]); ln.nx.push(c[2]); ln.ny.push(c[3]); ln.hw.push(Math.hypot(L[0] - R[0], L[1] - R[1]) / 2); ln.t.push(first(t));
    });
    out.push(ln);
  }
  return out;
}

/** The strands' stage G along the cirrhosis slider c (knots SEPTA_C, stages SEPTA_G_BY_C; the septa's area is whole at
 *  0.85, so the stage is too). Owner, 1 Dec: "Fibrosis is already at F3 bridging at 25% cirrhosis and completely fibrotic
 *  by 38% ... Shift to [about] 90% or so to be completely fibrotic", then his pick "Picture only: nodules ~45%, thick 90%":
 *  the engine's 40% is HVPG 6 to 9, compensated and usually already cirrhotic. Septa reach out through the first third
 *  (F1, F2), the first portal-portal bridges come at about 35% (F3), every nodule is closed by thin septa at 45% (Laennec
 *  4A, G 0.78), and from there the septa thicken and the thin septa split the nodules (4B, 4C) to the whole scar at 85-90%. */
export const SEPTA_C: readonly number[] = [0, 0.1, 0.2, 0.3, 0.4, 0.45, 0.55, 0.65, 0.75, 0.85];
export const SEPTA_G_BY_C: readonly number[] = [0, 0.2, 0.35, 0.5, 0.66, 0.78, 0.84, 0.9, 0.95, 1];
/** The septa's stage G from the septa channel's eased growth (uP.x): the growth gives back its share of the septa's area (growth.ts SEPTA_AREA), the area gives back the
 *  cirrhosis slider (area = (c / 0.85) ^ 1.5), and the slider gives G. Set once a frame as the shader's uSG, so the shader holds no table. */
export function septaG(growth: number): number {
  if (!(growth > 0)) return 0;
  const c = Math.min(0.85, 0.85 * areaAt(SEPTA_AREA, growth) ** (1 / 1.5));
  let k = 0;
  while (k < SEPTA_C.length - 2 && c > SEPTA_C[k + 1]!) k++;
  const x = (c - SEPTA_C[k]!) / (SEPTA_C[k + 1]! - SEPTA_C[k]!);
  return Math.max(SEPTA_G0, SEPTA_G_BY_C[k]! + (SEPTA_G_BY_C[k + 1]! - SEPTA_G_BY_C[k]!) * x);
}
/** The tract rings' growth (the shader's uTG): the tract channel's own growth, or as far as the septa have gone, whichever is more (owner, 1 Dec: "the fibrosis
 *  100% ... no longer goes around the portal triad. It should!!!"). The tract channel yields as cirrhosis grows (growth.ts TRACT_YIELD, to about a third of
 *  its growth), so the rings that ride it alone faded out exactly when the septa were whole; septa grow out of the tracts, so a tract is ringed whenever any
 *  septum has begun, wholly from G 0.6 (F3). */
export const TRACT_BY_SEPTA_G = 0.6;
/** The cuff's own growth reaches its whole strands at CUFF_FULL of the channel's growth (owner, 1 Dec: "portal and central fibrosis (schisto and SOS) must be better
 *  pronounced"): the channels' growth is mapped from the painter's collagen AREA (growth.ts TRACT_AREA, VEIN_AREA), so Schistosomiasis (stage 0.91) sat at 0.62 and SOS at
 *  0.6, and the outer rings and spurs never came in. */
export const CUFF_FULL = 0.65, VEIN_CUFF_FULL = 0.55;
export const tractRingG = (tractGrowth: number, sG: number): number => Math.max(clamp(tractGrowth / CUFF_FULL), clamp(sG / TRACT_BY_SEPTA_G));
/** The vein's rings in cirrhosis: the vein channel yields too (growth.ts CV_YIELD, to about a tenth), yet bridging cirrhosis rings its central veins (owner, 1 Dec:
 *  "and cirrhosis central and portal areas"): from G 0.3 the septa bring the vein's ring in, to three quarters of its growth by G 0.8. */
export const veinRingG = (veinGrowth: number, sG: number): number => Math.max(clamp(veinGrowth / VEIN_CUFF_FULL), CIRR_VEIN_MAX * clamp((sG - 0.3) / 0.5));

/** The fibroblasts (owner, 1 Dec, his pick D "few and faint" after "wayyy less visible and way less in number"): a few small soft spindle nuclei lying along
 *  about one septal strand in seven, one every FIBRO_EVERY U or so, at FIBRO_ALPHA, their ink a fifth of the way to the strand's own pale colour, so they are
 *  seen mostly zoomed in; none on the rings round the tracts and the vein. Painted into the colour layer, so they come in with the strand they lie on. */
export const FIBRO_SHARE = 0.15, FIBRO_EVERY = 30, FIBRO_ALPHA = 0.6;
function spindle(c: Ctx, x: number, y: number, tx: number, ty: number, L: number, W: number): void {
  const nx = -ty, ny = tx, hx = tx * L / 2, hy = ty * L / 2, wx = nx * W * 0.65, wy = ny * W * 0.65;
  c.beginPath(); c.moveTo(x - hx, y - hy);
  c.bezierCurveTo(x - hx * 0.45 + wx, y - hy * 0.45 + wy, x + hx * 0.45 + wx, y + hy * 0.45 + wy, x + hx, y + hy);
  c.bezierCurveTo(x + hx * 0.45 - wx, y + hy * 0.45 - wy, x - hx * 0.45 - wx, y - hy * 0.45 - wy, x - hx, y - hy);
  c.closePath(); c.fill();
}
function fibroblasts(c: Ctx, sts: St[], f: Frame, dark: boolean, tri: boolean): void {
  const U = f.U, every = FIBRO_EVERY * U, L0 = 2.6 * U, W0 = 0.5 * U;
  const ink = hex(tri ? '#2C2850' : dark ? '#5A3550' : '#7A4560'), pale = tri ? hex('#C9A0B4') : dark ? hex('#E6C9B8') : hex('#E9C9B4');
  c.globalAlpha = FIBRO_ALPHA; c.fillStyle = rgb(mix(ink, pale, 0.2));
  let i = 0;
  for (const s of sts) {
    i++;
    if (s.layer !== 1 || s.ch !== 0 || hash(i * 3.7 + 1) > FIBRO_SHARE) continue;
    const e = grown(s, gOf(s, 1), 1, f); if (!e) continue;
    const span = e[1] - e[0]; if (span < 6 * U) continue;
    for (let t = e[0] + 3 * U + hash(i * 1.9) * Math.min(every, 0.5 * span); t < e[1] - 3 * U; t += every * (0.7 + 0.6 * hash(t * 0.13 + i))) {
      const [x, y, nx, ny] = centre(s, t, U), k = hash(t * 0.71 + i * 5.3), off = (hash(k * 13 + 7) - 0.5) * 0.5 * s.w0;
      spindle(c, x + nx * off, y + ny * off, ny, -nx, L0 * (0.8 + 0.45 * k), W0 * (0.85 + 0.35 * hash(k * 91 + 2)));
    }
  }
}

// ---- the thin lines' shaders and flags (strand-lines.ts makes their material and geometry, loaded when the first plate brings the lines) ----
// They live here, in a module the boot already loads, so the program stand-ins (materials/prototypes.ts) compile the lines' program under the splash
// while the lines' own module stays lazy and the boot entry gains no file (tests/boot-entry.test.ts).
// 3 Dec: the program was linked when the first plate brought the lines, after the splash had lifted: the late program in the iPhone's ?perf.
export const STRAND_LINES_VS = /* glsl */ `
attribute vec2 aN;
attribute vec3 aS;   // the side across the ribbon (-1 / 1), its half width in plate px, the arrival
attribute vec3 aC;   // the alpha, the hue, the kind
uniform float uSide;      // the plate's side in local units
uniform float uPlatePx;   // the plate's side in px
uniform float uMinHalf;   // the least half width, in local units (MIN_HALF_PX device px at the camera now)
varying float vSide;
varying float vT;
varying vec3 vC;
void main() {
  float k = uSide / uPlatePx;
  float hw = aS.y * k, w = max(hw, uMinHalf);
  vec2 c = vec2(position.x / uPlatePx - 0.5, 0.5 - position.y / uPlatePx) * uSide;
  vec2 n = vec2(aN.x, -aN.y);   // (the canvas's y runs down, the plate's up)
  vec3 p = vec3(c + n * aS.x * w, position.z);
  vSide = aS.x; vT = aS.z;
  vC = vec3(aC.x * (hw / max(w, 1e-9)), aC.y, aC.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

export const STRAND_LINES_FS = /* glsl */ `
${FADE_GLSL}
uniform vec3 uLineL;      // the look's fibre colour
uniform vec3 uLineS;      // the stain's
uniform vec3 uRimInk;     // the nodule rim's ink (the silver's black)
uniform float uRim;       // how much of the stain on screen draws the rim (1 under the Reticulin)
uniform float uTri;       // the stain's amount (the plate's own)
uniform float uSG;        // the septa's stage (the plate's own)
uniform float opacity;
varying float vSide;
varying float vT;
varying vec3 vC;
const float LINE_LAG = ${STRAND_FLANK_LAG.toFixed(3)};
const float LINE_T_MAX = ${STRAND_T_MAX.toFixed(2)};
const float LINE_H = ${STRAND_FRONT_H.toFixed(3)};
void main() {
  // (the derivative first, before the dissolve's discard: tests/no-derivative-after-discard.test.ts)
  float aa = max(fwidth(vSide), 1e-4);
  if (fadedOut()) discard;
  // the edge: the distance to the ribbon's side in device px, one pixel soft
  float cov = clamp((1.0 - abs(vSide)) / aa, 0.0, 1.0);
  // the arrival: the flank a little after the core, then the strands' own front (plate.ts frontS)
  float t = vT >= 1.0 ? 1.0 : min(LINE_T_MAX, vT + LINE_LAG * smoothstep(0.1, 0.9, abs(vSide))) / LINE_T_MAX;
  float vis = t > 0.995 ? 0.0 : smoothstep(t - LINE_H, t + LINE_H, uSG);
  bool rim = vC.z > 2.5;
  vec3 col = rim ? uRimInk : mix(uLineL, uLineS, uTri) * vec3(1.0 + 0.035 * vC.y, 1.0, 1.0 - 0.05 * vC.y);
  float a = vC.x * cov * vis * (rim ? uTri * uRim : 1.0);
  gl_FragColor = vec4(col * a, a) * opacity;
}`;

/** The lines' material flags, worn by the real material (strand-lines.ts lineMaterial) and its boot stand-in alike, so both have one program.
 *  (as the marks plate: depth-tested, writing none, the vessels draw over it; premultiplied) */
export const STRAND_LINES_FLAGS = {
  transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;
