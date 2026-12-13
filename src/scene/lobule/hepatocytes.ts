// The hepatocytes, look V1 "Granular zones" (Mohammad, 29 Nov 2026, 11:07 PM ET: "let's implement V1; make sure we can revert if needed"; the approved sheet is
// docs/approved/hepatocytes.md, the mock /mnt/project-files/hepatocyte-mocks/granular-zoned/V1-granular-zones-*.png).
//
// The cells are polygons that tile the plates between the vessels (a power diagram of seeds laid along each plate: one cell thick where the plate is narrow, two where it is
// wide; in cirrhosis smaller cells of mixed size, two to three thick and out of order). Every cell ends at a vessel wall: the seeds and the cells' extent come from the
// distance to the 3D lobule's own vessels at their own widths (weld-courses.ts, the lymph hugging each sinusoid, the bile, the tract mouths), and a congested sinusoid's
// widening pushes the cells back with it ("hepatocytes do NOT cross vessels... borders should end at vessels"). The look (zone 3 deeper and warmer with lipofuscin, zone 1
// paler, fine granules, speckled nuclei with a nucleolus, a fifth of the cells binucleate, thin membranes) is drawn per pixel by CELLS_FS on one plate under the marks plate.
//
// REVERT: set HEPATOCYTE_LOOK to 'tiles' below. The 3D tiles (micro3d/lobule3d.ts cellSteps) are untouched and come back exactly as before this change (commit 21a6ac4d).
import {
  CustomBlending, DataTexture, DoubleSide, LinearFilter, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector2, Vector3,
} from 'three';
import type { LobuleNet } from './geometry.ts';
import type { Texture } from 'three';
import { LOB_CLIP_FS_GLSL, LOB_CLIP_VS_GLSL, LOB_WARP_GLSL, hexAbout, hexFrac } from './geometry.ts';
import { LOBULE_R } from './sizes.ts';
import { DISC_R, LT_R, congShare, sinRadius } from './widths.ts';
import { DUCT_R } from './sizes.ts';
import { endTaper, lyTaper } from './lymph.ts';
import { bileWeldCourses, bloodWeldCourses } from './weld-courses.ts';
import { HA_K, BD_K } from './weld-bend.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, fanPlate, lobClipUniforms } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { fromOklab, toOklab } from '../lenses/oklab.ts';
import { FADE_GLSL } from '../materials/shaders.ts';
import type { LookId } from '../../looks/looks.ts';
import { triPalette, TRI_NUC_MIX } from './trichrome.ts';
import { retPalette, hnePalette, mixByStain, type StainWeights } from './trichrome.ts';
import type { StainKind } from './trichrome.ts';
import { MICRO_DPR } from '../micro3d/cel3d.ts';

/** The one switch: 'granular-zones' is V1 (the cell plate, the tiles hidden); 'tiles' brings back the 3D tiles exactly as they were. */
export const HEPATOCYTE_LOOK: 'granular-zones' | 'tiles' = 'granular-zones';
/** The cytoplasm's finish (Mohammad 30 Nov, C1 "Flat cel"). 'granular' brings back the grain, the dome light and the thin membranes of commit 7064975e. */
export const CELL_FINISH: 'flat' | 'granular' = 'flat';
/**
 * The borders between cells wander a little (Mohammad 1 Dec, mock A "Soft wander": "not 100% straight, more organic").
 * The line's place moves with smooth noise, 1.6 px over about 20 px plus 0.5 px over 7. 'straight' brings back the straight bisectors.
 */
export const CELL_BORDER: 'wander' | 'straight' = 'wander';

/**
 * The cell-to-cell border zoomed out is a weight in CSS px, never in the canvas's own pixels (Mohammad 2 Dec: "too thick when zoomed out ... medium thick").
 * Root cause of the drift: the minimum half width was 0.85 of a CANVAS pixel, and the canvas ratio now differs by screen (2x on a Mac or iPad, 1.5x on a 3x iPhone,
 * 1x on Soft or while moving), so the same line was 0.85 CSS px wide on a Mac and 1.13 on an iPhone, and changed again with Figure detail. A CSS px is the one unit
 * every screen shares (the vessels' ink and the plate's clean line already are, 8fed46af): half width BORDER_FAR_HALF_CSS of a CSS px, the ink's extra depth
 * BORDER_FAR_DL OKLab lightness, both easing in as a screen px grows from BORDER_FAR_FROM_CSS to BORDER_FAR_TO_CSS plate px (a CSS px, so 1.4 to 4.4 is what 0.7 to 2.2 was at 2x).
 * Near zoom (more than a plate px of border to a screen px) is unchanged: 1 plate px.
 */
export const BORDER_FAR_HALF_CSS = 0.4;
export const BORDER_FAR_DL = 0.05;
export const BORDER_FAR_FROM_CSS = 1.4, BORDER_FAR_TO_CSS = 4.4;
/** The JS twin of the shader's border: the half width in plate px where a canvas px is `fw` plate px and the canvas draws at pixel ratio `dpr`. */
export const borderHalfPx = (fw: number, dpr: number): number => Math.max(1.0, BORDER_FAR_HALF_CSS * fw * dpr);

/** The plate's side in px (the marks plate's): every length below is in these px, y down from the plate's top left, as the plate's canvas. */
export const PX = PLATE_PX;
/** The distance field's side (2 px a texel) and the cell-id map's (4 px a texel, three nearest seeds each). */
export const SD_N = PX / 2, ID_N = PX / 4;
/**
 * The space of Disse: a cell stops this far from a vessel's surface (px). 1.2 since 30 Nov (was 3.9).
 * At 3.9, the lymph, bile and twigs beside each sinusoid left 3 to 10 px dark strips along one side of every
 * sinusoid and wedges at the central vein (75% of that area came from the thin vessels alone).
 */
export const GAP = 1.2;
/** The most seeds a layout may have (ids are packed in 10 bits, 1023 meaning none). */
export const MAX_SEEDS = 1023;
/** Texels per seed in the seed table, and its rows (two layouts of 1024). */
export const SEED_W = 5, SEED_ROWS = 3072;
const SD_MAX = 63.75;

const B = PLATE_BOX * PLATE_S, SC = PX / (2 * B), RPX = PLATE_S * SC;   // (lobule radii to px)
const toPx = (lx: number, ly: number): [number, number] => [(lx * PLATE_S + B) * SC, (ly * PLATE_S + B) * SC];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** A vessel as the cells see it: its samples (px), its radius at each (px), and how its wall moves in congestion (the radius of the sinusoid it is or hugs, px; 0 for none). */
interface Wall { pts: [number, number][]; rad: number[]; swellR: number[]; share: number[] }

/**
 * Where the 3D lobule draws a disc (central vein, tract mouths): the middle sample of its 40-sample course (lobule3d mouths).
 * The first sample is 0.03 lobule radii (about 26 px) to one side; using it left the cells' hole off the drawn vein (30 Nov).
 */
/** The central vein's narrowest radius as a share of its rest radius (view.ts cvRadiusNow: x (1 - 0.3 fibPost)). */
export const CV_NARROWEST = 0.7;
export const discCentre = (c: { pts: ArrayLike<number>[] }): [number, number] => {
  const p = c.pts[Math.floor(c.pts.length / 2)]!;
  return [p[0]!, p[1]!];
};

/** Every vessel of the lobule at rest, at the widths the 3D lobule draws it. */
export function lobuleWalls(net: LobuleNet): Wall[] {
  const box: { walls?: Wall[] } = {}, it = lobuleWallSteps(net, box);
  while (!it.next().done);
  return box.walls!;
}
function* lobuleWallSteps(net: LobuleNet, box: { walls?: Wall[] }): Generator<void> {
  const out: Wall[] = [], H = { R: 1, over: 0, tube: 0, bile: 0 }, SG = { vessel: 8, bile: 6 };
  const byKey = new Map(net.courses.map((c) => [`${c.kind}${c.id}`, c]));
  const rhoOf = (p: [number, number]) => Math.hypot(p[0], p[1]);
  for (const w of bloodWeldCourses(net, H, SG)) {
    const c = byKey.get(w.key)!, sin = c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an';
    const lp = w.pts.map((p): [number, number] => [p[0]!, -p[1]!]);
    out.push({ pts: lp.map((p) => toPx(p[0], p[1])), rad: w.rad.map((r) => r * RPX), swellR: w.rad.map((r) => (sin ? r * RPX : 0)), share: lp.map((p) => congShare(rhoOf(p))) });
  }
  yield;
  for (const c of net.courses) {
    if (c.kind === 'ly') {
      const sib = net.courses[c.sib!]!;
      out.push({ pts: c.pts.map((p) => toPx(p[0], p[1])), rad: c.pts.map((_, i) => DUCT_R * lyTaper(c.rho[i]!) * endTaper(c, i) * RPX),
        swellR: c.rho.map((r) => sinRadius(sib.kind as 's0', r) * RPX), share: c.rho.map((r) => congShare(r)) });
    } else if (c.kind === 'lt') out.push({ pts: c.pts.map((p) => toPx(p[0], p[1])), rad: c.pts.map(() => LT_R * RPX), swellR: c.pts.map(() => 0), share: c.pts.map(() => 0) });
    else if (c.kind === 'pv' || c.kind === 'ha' || c.kind === 'bd' || c.kind === 'lv' || c.kind === 'cv') {
      const r = c.kind === 'ha' ? DISC_R.ha * HA_K : c.kind === 'bd' ? DISC_R.bd * BD_K : DISC_R[c.kind];
      const m = discCentre(c);
      // (the central vein's baked wall is its narrowest live radius: fibrosis narrows it by up to 30%, and the shader's uCv hole, never smaller than that, holds the live radius,
      //  so a narrowed vein is not ringed by bare floor out to its rest radius)
      out.push({ pts: [toPx(m[0], m[1])], rad: [(c.kind === 'cv' ? r * CV_NARROWEST : r) * RPX], swellR: [0], share: [0] });
    }
  }
  yield;
  for (const w of bileWeldCourses(net, H, SG)) out.push({ pts: w.pts.map((p) => toPx(p[0]!, -p[1]!)), rad: w.rad.map((r) => r * RPX), swellR: w.rad.map(() => 0), share: w.rad.map(() => 0) });
  box.walls = out;
  yield;
}

/** One seed of a layout, with what the shader needs of its cell. */
export interface CellSeed { x: number; y: number; w: number; tone: number; bi: boolean; nx: number; ny: number; cx: number; cy: number; rn: number; Rc: number; inr: number; ang: number; area: number }
export interface CellLayout { seeds: CellSeed[]; ids: Uint8Array }
/** What the cell plate draws from: the distance field (R: px to the nearest wall x4, G: that wall's congestion radius x8, B: its share of the widening x255) and two layouts. */
/**
 * The morph between the two layouts (Mohammad 1 Dec: "a transform, not a fade"). Every cirrhotic seed j has a healthy-side twin `from[j]`: the healthy cell it grows out of (a matched one,
 * one to one), or, for the cirrhotic cells with no healthy partner, a zero-area bud sitting on the nearest healthy cell (it divides off it). The ONE layout drawn at a state t between is the
 * power diagram of the seeds lerped t of the way from `from[j]` to cirrhosis[j]; `frames[k]` (k 1..7, t = k/8) are its cell-id maps. Nothing is ever drawn twice.
 */
export interface MorphData { from: CellSeed[]; bud: boolean[]; frames: Uint8Array[]; done: boolean }
export const MORPH_FRAMES = 8;
/** The seed weight's range in the table (plus and minus half): 4096 px2. */
export const W_RANGE = 4096;
export const BUD_W = -1500;
export interface CellData { sd: Uint8Array; sdPx: Float32Array; healthy: CellLayout; cirrhosis: CellLayout; morph?: MorphData }

/** Exact euclidean distance transform of a mask (Felzenszwalb), in texels. */
function* edt(mask: Uint8Array, n: number, out: { d?: Float32Array }): Generator<void> {
  const INF = 1e20, f = new Float64Array(n * n);
  yield;
  for (let i = 0; i < n * n; i++) { f[i] = mask[i] ? 0 : INF; if (i % 262144 === 262143) yield; }
  yield;
  const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n), o = new Float64Array(n);
  const pass = (off: number, stride: number) => {
    for (let q = 0; q < n; q++) g[q] = f[off + q * stride]!;
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = 0;
      for (;;) { const p = v[k]!; s = (g[q]! + q * q - (g[p]! + p * p)) / (2 * q - 2 * p); if (s <= z[k]! && k > 0) k--; else break; }
      if (s <= z[k]!) { v[0] = q; z[0] = -INF; z[1] = INF; k = 0; continue; }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1]! < q) k++; const p = v[k]!; o[q] = (q - p) * (q - p) + g[p]!; }
    for (let q = 0; q < n; q++) f[off + q * stride] = o[q]!;
  };
  for (let x = 0; x < n; x++) { pass(x, n); if (x % 24 === 23) yield; }
  for (let y = 0; y < n; y++) { pass(y * n, 1); if (y % 24 === 23) yield; }
  const d = new Float32Array(n * n); for (let i = 0; i < n * n; i++) d[i] = Math.sqrt(f[i]!);
  out.d = d;
}

/** The hexagon's six edge normals (the same Math.cos and Math.sin of the same angles the field's first pass took per texel, read once). */
const HEX_A = Array.from({ length: 6 }, (_, k) => Math.PI / 6 + (k * Math.PI) / 3), HEX_COS = HEX_A.map(Math.cos), HEX_SIN = HEX_A.map(Math.sin);
/** The distance field, a row band at a time: px from each texel's centre to the nearest vessel surface or the hexagon's edge (0.975 of it, where the plates end). */
function* distanceSteps(net: LobuleNet, out: { sdPx?: Float32Array; sd?: Uint8Array }): Generator<void> {
  const n = SD_N, T = PX / n, near = new Float32Array(n * n), gR = new Float32Array(n * n), gB = new Float32Array(n * n), mask = new Uint8Array(n * n);
  const inr = 0.975 * 0.8660254 * RPX, c0 = PX / 2;
  // (the four fields above are 17 MB to clear: a step of their own)
  yield;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * T - c0, y = (j + 0.5) * T - c0; let m = -1e9;
      for (let k = 0; k < 6; k++) m = Math.max(m, x * HEX_COS[k]! + y * HEX_SIN[k]!);
      const d = inr - m, id = j * n + i; near[id] = d; if (d <= 0) mask[id] = 1;
    }
    if (j % 16 === 15) yield;
  }
  const wb: { walls?: Wall[] } = {};
  yield* lobuleWallSteps(net, wb);
  const walls = wb.walls!, REACH = 16;
  // (a step ends after about CAP_TEXELS texels of the exact pass, not after a count of segments: one wide wall, the central vein, covers as many texels as hundreds of thin ones)
  let work = 0;
  const cap = function* (ax: number, ay: number, bx: number, by: number, ra: number, rb: number, sa: number, sb: number, ha: number, hb: number): Generator<void> {
    const r = Math.max(ra, rb) + REACH, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / T)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + r) / T));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / T)), j1 = Math.min(n - 1, Math.ceil((Math.max(ay, by) + r) / T));
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) * T, py = (j + 0.5) * T, t = L2 > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / L2) : 0;
        const d = Math.hypot(px - ax - dx * t, py - ay - dy * t) - (ra + (rb - ra) * t), id = j * n + i;
        if (d < near[id]!) { near[id] = d; gR[id] = sa + (sb - sa) * t; gB[id] = ha + (hb - ha) * t; }
        if (d <= 0) mask[id] = 1;
      }
      // (a step may end between rows of one wide wall too)
      work += i1 - i0 + 1;
      if (work >= CAP_TEXELS) { work = 0; yield; }
    }
  };
  for (const w of walls) {
    if (w.pts.length === 1) { const [x, y] = w.pts[0]!; yield* cap(x, y, x, y, w.rad[0]!, w.rad[0]!, 0, 0, 0, 0); }
    for (let k = 0; k + 1 < w.pts.length; k++) {
      const a = w.pts[k]!, b = w.pts[k + 1]!;
      yield* cap(a[0], a[1], b[0], b[1], w.rad[k]!, w.rad[k + 1]!, w.swellR[k]!, w.swellR[k + 1]!, w.share[k]!, w.share[k + 1]!);
    }
  }
  const fo: { d?: Float32Array } = {};
  yield* edt(mask, n, fo);
  const far = fo.d!;
  yield;
  const sdPx = new Float32Array(n * n), sd = new Uint8Array(n * n * 4);
  for (let id = 0; id < n * n; id++) {
    // (exact near a wall; past the reach of the exact pass, the distance to the nearest wall texel, which is within a texel of the surface)
    const v = near[id]! < REACH - 2 ? near[id]! : Math.min(near[id]!, far[id]! * T);
    const s = mask[id] ? 0 : Math.max(0, v);
    sdPx[id] = s;
    sd[4 * id] = Math.round(clamp(s, 0, SD_MAX) * 4); sd[4 * id + 1] = Math.round(clamp(gR[id]! * 8, 0, 255)); sd[4 * id + 2] = Math.round(clamp(gB[id]!) * 255); sd[4 * id + 3] = 255;
    if (id % 32768 === 32767) yield;
  }
  out.sdPx = sdPx; out.sd = sd;
}

/** The distance field at a point (px), bilinear. */
export function sdAt(sdPx: Float32Array, x: number, y: number): number {
  const n = SD_N, fx = clamp(x / 2 - 0.5, 0, n - 1.001), fy = clamp(y / 2 - 0.5, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  const a = sdPx[j * n + i]!, b = sdPx[j * n + i + 1]!, c = sdPx[(j + 1) * n + i]!, d = sdPx[(j + 1) * n + i + 1]!;
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** A layout: seeds, one Lloyd step, the three nearest seeds of every id texel, and each cell's centroid, widest point, nucleus and size. */
/** Cell size against the first build (Mohammad 30 Nov, "A 0.8x"): healthy 0.8, cirrhotic 0.88 (any smaller passes the 1,023 seeds the id map holds). 1 brings back the old sizes. */
export const CELL_SCALE = { healthy: 0.8, cirrhosis: 0.88 };
function* layoutSteps(sdPx: Float32Array, cir: boolean, out: { layout?: CellLayout }): Generator<void> {
  const K = cir ? CELL_SCALE.cirrhosis : CELL_SCALE.healthy, r0 = (cir ? 32 : 38) * K, C1 = 136 * K, pts: [number, number][] = [], seedSalt = cir ? 77 : 7;
  // the plate's half width about a point: the largest distance to a wall within 60 px (a max over a coarse grid of 8 px cells, 8 cells each way)
  const CN = PX / 8, coarse = new Float32Array(CN * CN), hw = new Float32Array(CN * CN);
  for (let j = 0; j < SD_N; j++) { for (let i = 0; i < SD_N; i++) { const c = (j >> 2) * CN + (i >> 2); coarse[c] = Math.max(coarse[c]!, sdPx[j * SD_N + i]!); } if (j % 64 === 63) yield; }
  const tmp = new Float32Array(CN * CN);
  for (let j = 0; j < CN; j++) {
    for (let i = 0; i < CN; i++) { let m = 0; for (let k = Math.max(0, i - 8); k <= Math.min(CN - 1, i + 8); k++) m = Math.max(m, coarse[j * CN + k]!); tmp[j * CN + i] = m; }
    if (j % 32 === 31) yield;
  }
  for (let j = 0; j < CN; j++) {
    for (let i = 0; i < CN; i++) { let m = 0; for (let k = Math.max(0, j - 8); k <= Math.min(CN - 1, j + 8); k++) m = Math.max(m, tmp[k * CN + i]!); hw[j * CN + i] = m; }
    if (j % 32 === 31) yield;
  }
  yield;
  const cs = r0 / Math.SQRT2, gw = Math.ceil(PX / cs), occ = new Int32Array(gw * gw).fill(-1);
  const free = (x: number, y: number, rr: number, reach: number) => {
    const gx = (x / cs) | 0, gy = (y / cs) | 0;
    for (let oy = -reach; oy <= reach; oy++) for (let ox = -reach; ox <= reach; ox++) {
      const xx = gx + ox, yy = gy + oy; if (xx < 0 || yy < 0 || xx >= gw || yy >= gw) continue;
      const q = occ[yy * gw + xx]!; if (q >= 0 && Math.hypot(pts[q]![0] - x, pts[q]![1] - y) < rr) return false;
    }
    return true;
  };
  const put = (x: number, y: number) => { occ[((y / cs) | 0) * gw + ((x / cs) | 0)] = pts.length; pts.push([x, y]); };
  // healthy: each row's seeds on the level of the distance where that row's middle is (one row when the plate is narrow, two when wide); cirrhosis: an even scatter
  for (let t = 0; t < 900000 && pts.length < MAX_SEEDS; t++) {
    if (t % 12000 === 11999) yield;
    const x = hash(t, 1, seedSalt) * PX, y = hash(t, 2, seedSalt) * PX, s = sdAt(sdPx, x, y);
    if (s < GAP + (cir ? r0 * 0.28 : 4)) continue;
    if (!cir) {
      const h = hw[((y / 8) | 0) * CN + ((x / 8) | 0)]!, wd = h - GAP, rows = Math.max(1, Math.round(2 * wd / C1));
      // (each row's middle lies at (2j+1)/rows of the plate's half width from a wall, mirrored past the middle: one row sits on the middle, two on the quarters)
      let on = false;
      for (let j = 0; j < rows; j++) { const d0 = (2 * j + 1) / rows * wd; if (Math.abs(s - (GAP + Math.min(d0, 2 * wd - d0))) <= (rows === 1 ? 2.2 : 1.6)) on = true; }
      if (!on) continue;
    }
    if (free(x, y, r0, 2)) put(x, y);
  }
  // (the holes the rows leave where a plate forks or ends, filled at a wider spacing)
  if (!cir) for (let t = 0; t < 400000 && pts.length < MAX_SEEDS; t++) {
    if (t % 12000 === 11999) yield;
    const x = hash(t, 8, 9) * PX, y = hash(t, 9, 9) * PX; if (sdAt(sdPx, x, y) < GAP + 9) continue;
    if (free(x, y, r0 * 1.5, 4)) put(x, y);
  }
  const rr = r0 * 0.55;
  const seeds = pts.map(([x, y], i) => ({ x, y, w: cir ? (hash(i, 3, 11) - 0.45) * 1.6 * rr * rr : (hash(i, 3, 11) - 0.5) * 0.2 * rr * rr, i }));
  // assignment on the id grid: the three nearest seeds (power distance) of each tissue texel
  const G = 64, gn = Math.ceil(PX / G), T = PX / ID_N, nId = ID_N * ID_N;
  const l1 = new Int32Array(nId), l2 = new Int32Array(nId), l3 = new Int32Array(nId), eA = new Float32Array(nId), sA = new Float32Array(nId);
  const assign = function* (): Generator<void> {
    const grid: number[][] = Array.from({ length: gn * gn }, () => []);
    seeds.forEach((s, i) => grid[Math.min(gn - 1, Math.floor(s.y / G)) * gn + Math.min(gn - 1, Math.floor(s.x / G))]!.push(i));
    l1.fill(-1); l2.fill(-1); l3.fill(-1);
    yield;
    for (let j = 0; j < ID_N; j++) {
      for (let i = 0; i < ID_N; i++) {
        const x = (i + 0.5) * T, y = (j + 0.5) * T, id = j * ID_N + i, s = sdAt(sdPx, x, y); sA[id] = s;
        if (s <= GAP - 2) continue;
        const gx = Math.floor(x / G), gy = Math.floor(y / G);
        let b1 = -1, b2 = -1, b3 = -1, d1 = 1e18, d2 = 1e18, d3 = 1e18;
        for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
          const cx = gx + ox, cy = gy + oy; if (cx < 0 || cy < 0 || cx >= gn || cy >= gn) continue;
          for (const k of grid[cy * gn + cx]!) {
            const q = seeds[k]!, d = (x - q.x) ** 2 + (y - q.y) ** 2 - q.w;
            if (d < d1) { d3 = d2; b3 = b2; d2 = d1; b2 = b1; d1 = d; b1 = k; } else if (d < d2) { d3 = d2; b3 = b2; d2 = d; b2 = k; } else if (d < d3) { d3 = d; b3 = k; }
          }
        }
        l1[id] = b1; l2[id] = b2; l3[id] = b3;
        eA[id] = b2 < 0 ? 99 : (d2 - d1) / (2 * Math.hypot(seeds[b2]!.x - seeds[b1]!.x, seeds[b2]!.y - seeds[b1]!.y));
      }
      if (j % 8 === 7) yield;
    }
  };
  yield* assign();
  { const sx = new Float64Array(seeds.length), sy = new Float64Array(seeds.length), sn = new Float64Array(seeds.length);
    for (let id = 0; id < nId; id++) {
      if (id % TEXEL_YIELD === TEXEL_YIELD - 1) yield;
      const l = l1[id]!; if (l < 0 || sA[id]! <= GAP) continue; sx[l] += (id % ID_N + 0.5) * T; sy[l] += (Math.floor(id / ID_N) + 0.5) * T; sn[l]++;
    }
    seeds.forEach((s, j) => { if (sn[j]) { s.x = sx[j]! / sn[j]!; s.y = sy[j]! / sn[j]!; } }); }
  yield* assign();
  // each cell's area, centroid, widest point (its in-radius) and nucleus
  const cells = seeds.map(() => ({ n: 0, cx: 0, cy: 0, inr: 0, bx: 0, by: 0 }));
  for (let id = 0; id < nId; id++) {
    if (id % TEXEL_YIELD === TEXEL_YIELD - 1) yield;
    const l = l1[id]!; if (l < 0 || sA[id]! <= GAP) continue;
    const c = cells[l]!, x = (id % ID_N + 0.5) * T, y = (Math.floor(id / ID_N) + 0.5) * T, bd = Math.min(eA[id]!, sA[id]! - GAP);
    c.n++; c.cx += x; c.cy += y; if (bd > c.inr) { c.inr = bd; c.bx = x; c.by = y; }
  }
  yield;
  const areas = cells.map((c) => c.n).filter((v) => v > 0).sort((a, b) => a - b), med = areas[areas.length >> 1] ?? 1;
  const out2: CellSeed[] = seeds.map((s, j) => {
    const c = cells[j]!, n = Math.max(c.n, 1), cx = c.n ? c.cx / n : s.x, cy = c.n ? c.cy / n : s.y, area = c.n * T * T;
    const g0 = sdAt(sdPx, s.x + 2, s.y) - sdAt(sdPx, s.x - 2, s.y), g1 = sdAt(sdPx, s.x, s.y + 2) - sdAt(sdPx, s.x, s.y - 2), a = Math.atan2(g1, g0) + Math.PI / 2;
    const bi = c.n > med * 0.7 && hash(j, 5, 3) < (cir ? 0.34 : 0.22);   // a fifth to a quarter of adult hepatocytes have two nuclei; more in regeneration
    const anis = cir ? 0.72 + 0.7 * hash(j, 9, 1) ** 1.6 : 0.93 + 0.14 * hash(j, 9, 1);
    const rn = c.n < med * 0.3 ? 0 : Math.min(c.inr * 0.5, (cir ? 7.4 : 8.6) * Math.pow(K, 0.6) * anis * (bi ? 0.84 : 1));   // (slivers at a clip show no nucleus)
    const nx = c.n ? c.bx * 0.6 + cx * 0.4 : cx, ny = c.n ? c.by * 0.6 + cy * 0.4 : cy;
    const ang = (((a + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI;
    return { x: s.x, y: s.y, w: s.w, tone: hash(j, 4, 5), bi, nx, ny, cx, cy, rn, Rc: Math.sqrt(area / Math.PI) * 1.15, inr: c.inr, ang, area };
  });
  yield;
  // the id map: three 10-bit ids a texel (1023: none)
  const ids = new Uint8Array(nId * 4), enc = (v: number) => (v < 0 ? 1023 : v);
  for (let id = 0; id < nId; id++) {
    if (id % TEXEL_YIELD === TEXEL_YIELD - 1) yield;
    const a = enc(l1[id]!), b = enc(l2[id]!), c = enc(l3[id]!);
    ids[4 * id] = a & 255; ids[4 * id + 1] = (a >> 8) | ((b & 63) << 2); ids[4 * id + 2] = (b >> 6) | ((c & 15) << 4); ids[4 * id + 3] = c >> 4;
  }
  out.layout = { seeds: out2, ids };
}


/**
 * One keyframe of the morph: the cell-id map (three nearest seeds a texel, 10 bits each) of the power diagram of seeds (x, y, w).
 * Seeds that own no texel are left out of the lists (a bud not yet born).
 */
function* frameSteps(tissue: Uint8Array, X: Float64Array, Y: Float64Array, W: Float64Array, out: { ids?: Uint8Array }): Generator<void> {
  const G = 64, gn = Math.ceil(PX / G), T = PX / ID_N, nId = ID_N * ID_N, n = X.length;
  const near = (grid: number[][], x: number, y: number, res: number[]): void => {
    const gx = Math.floor(x / G), gy = Math.floor(y / G);
    let b1 = -1, b2 = -1, b3 = -1, d1 = 1e18, d2 = 1e18, d3 = 1e18;
    for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
      const cx = gx + ox, cy = gy + oy; if (cx < 0 || cy < 0 || cx >= gn || cy >= gn) continue;
      for (const k of grid[cy * gn + cx]!) {
        const d = (x - X[k]!) ** 2 + (y - Y[k]!) ** 2 - W[k]!;
        if (d < d1) { d3 = d2; b3 = b2; d2 = d1; b2 = b1; d1 = d; b1 = k; } else if (d < d2) { d3 = d2; b3 = b2; d2 = d; b2 = k; } else if (d < d3) { d3 = d; b3 = k; }
      }
    }
    res[0] = b1; res[1] = b2; res[2] = b3;
  };
  const gridOf = (alive: Uint8Array | null): number[][] => {
    const g: number[][] = Array.from({ length: gn * gn }, () => []);
    for (let k = 0; k < n; k++) if (!alive || alive[k]) g[Math.min(gn - 1, Math.floor(Y[k]! / G)) * gn + Math.min(gn - 1, Math.floor(X[k]! / G))]!.push(k);
    return g;
  };
  const res = [0, 0, 0];
  const owned = new Uint8Array(n), g0 = gridOf(null);
  for (let j = 0; j < ID_N; j++) {
    for (let i = 0; i < ID_N; i++) { if (!tissue[j * ID_N + i]) continue; near(g0, (i + 0.5) * T, (j + 0.5) * T, res); if (res[0]! >= 0) owned[res[0]!] = 1; }
    if (j % 16 === 15) yield;
  }
  const g1 = gridOf(owned), ids = new Uint8Array(nId * 4), enc = (v: number) => (v < 0 ? 1023 : v);
  for (let j = 0; j < ID_N; j++) {
    for (let i = 0; i < ID_N; i++) {
      const id = j * ID_N + i; let a = 1023, b = 1023, c = 1023;
      if (tissue[id]) { near(g1, (i + 0.5) * T, (j + 0.5) * T, res); a = enc(res[0]!); b = enc(res[1]!); c = enc(res[2]!); }
      ids[4 * id] = a & 255; ids[4 * id + 1] = (a >> 8) | ((b & 63) << 2); ids[4 * id + 2] = (b >> 6) | ((c & 15) << 4); ids[4 * id + 3] = c >> 4;
    }
    if (j % 16 === 15) yield;
  }
  out.ids = ids;
}

/** How many seeds of a seeds-by-seeds search one step of the morph's preparation takes. */
const MORPH_YIELD_SEEDS = 24;
/** How many texels of the distance field's exact pass (distanceSteps) one step takes. */
const CAP_TEXELS = 60000;
/** How many texels of a per-texel pass of a layout one step takes. */
const TEXEL_YIELD = 16384;
/** The healthy-side twin of every cirrhotic seed (matched one to one nearest first, the rest bud off the nearest healthy cell), then the keyframes between. */
function* morphSteps(sdPx: Float32Array, H: CellLayout, C: CellLayout, out: { morph?: MorphData }): Generator<void> {
  const tissue = new Uint8Array(ID_N * ID_N), T0 = PX / ID_N;
  for (let id = 0; id < tissue.length; id++) {
    tissue[id] = sdAt(sdPx, (id % ID_N + 0.5) * T0, (Math.floor(id / ID_N) + 0.5) * T0) > GAP - 2 ? 1 : 0;
    if (id % 16384 === 16383) yield;
  }
  const nH = H.seeds.length, nC = C.seeds.length, mate = new Int32Array(nC).fill(-1), taken = new Uint8Array(nH);
  const pairs: [number, number][] = [];   // (the nearest cirrhotic seed of each healthy one, shortest first)
  // (each of these loops is a seeds-by-seeds search: a slice may end every MORPH_YIELD_SEEDS of them, so none is one step of tens of ms: perf budget, 2 Dec)
  const near: (readonly [number, number])[] = [];
  for (let k = 0; k < nH; k++) {
    const h = H.seeds[k]!; let b = -1, bd = 1e18;
    for (let j = 0; j < nC; j++) { const c = C.seeds[j]!, d = (c.x - h.x) ** 2 + (c.y - h.y) ** 2; if (d < bd) { bd = d; b = j; } }
    near.push([bd, b]);
    if (k % MORPH_YIELD_SEEDS === MORPH_YIELD_SEEDS - 1) yield;
  }
  const order = H.seeds.map((_, i) => i).sort((a, b) => near[a]![0] - near[b]![0]);
  let done = 0;
  for (const i of order) {
    const h = H.seeds[i]!; let b = -1, bd = 1e18;
    for (let j = 0; j < nC; j++) { if (mate[j]! >= 0) continue; const c = C.seeds[j]!, d = (c.x - h.x) ** 2 + (c.y - h.y) ** 2; if (d < bd) { bd = d; b = j; } }
    if (b >= 0) { mate[b] = i; taken[i] = 1; pairs.push([i, b]); }
    if (++done % MORPH_YIELD_SEEDS === 0) yield;
  }
  const from: CellSeed[] = [], bud: boolean[] = [];
  for (let j = 0; j < nC; j++) {
    const c = C.seeds[j]!;
    if (mate[j]! >= 0) { from.push(H.seeds[mate[j]!]!); bud.push(false); continue; }
    let b = 0, bd = 1e18;
    for (let i = 0; i < nH; i++) { const h = H.seeds[i]!, d = (c.x - h.x) ** 2 + (c.y - h.y) ** 2; if (d < bd) { bd = d; b = i; } }
    const p = H.seeds[b]!;
    // (a bud waits ON its parent with a weight so low it owns nothing; as the weight rises it is born, beside the parent, once the two have drawn apart)
    from.push({ ...p, w: BUD_W, rn: 0, bi: false, area: 0 }); bud.push(true);
    if (j % MORPH_YIELD_SEEDS === MORPH_YIELD_SEEDS - 1) yield;
  }
  yield;
  // (frames 0 to 8 in the morph's own index space, the cirrhotic seeds'; 8 is the cirrhotic layout's own map; the plate uses each as it lands)
  const frames: Uint8Array[] = [], mo: MorphData = { from, bud, frames, done: false };
  out.morph = mo;
  for (let k = 0; k <= MORPH_FRAMES; k++) {
    if (k === MORPH_FRAMES) { frames.push(C.ids); break; }
    const t = k / MORPH_FRAMES, X = new Float64Array(nC), Y = new Float64Array(nC), W = new Float64Array(nC);
    for (let j = 0; j < nC; j++) { const a = from[j]!, c = C.seeds[j]!; X[j] = a.x + (c.x - a.x) * t; Y[j] = a.y + (c.y - a.y) * t; W[j] = a.w + (c.w - a.w) * t; }
    const o: { ids?: Uint8Array } = {};
    yield* frameSteps(tissue, X, Y, W, o);
    frames.push(o.ids!);
  }
  mo.done = true;
}

/** The seeds of the one morphing layout at t (0 healthy to 1 cirrhotic), as CellSeeds with `sep` the second nucleus's share (0 one nucleus, 1 a pair). */
export function morphSeeds(data: CellData, t: number): (CellSeed & { sep: number })[] {
  const lerp = (a: number, b: number) => a + (b - a) * t;
  // (the angle takes the short way round, it repeats every half turn)
  const wrapA = (a: number, b: number) => {
    const d = ((((b - a + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2;
    return (((a + d * t) % Math.PI) + Math.PI) % Math.PI;
  };
  return data.cirrhosis.seeds.map((c, j) => {
    const a = data.morph!.from[j]!, sa = a.bi ? 1 : 0, sb = c.bi ? 1 : 0;
    return { x: lerp(a.x, c.x), y: lerp(a.y, c.y), w: lerp(a.w, c.w), tone: lerp(a.tone, c.tone), bi: false, nx: lerp(a.nx, c.nx), ny: lerp(a.ny, c.ny), cx: lerp(a.cx, c.cx), cy: lerp(a.cy, c.cy),
      rn: lerp(a.rn, c.rn), Rc: lerp(a.Rc, c.Rc), inr: lerp(a.inr, c.inr), ang: wrapA(a.ang, c.ang), area: lerp(a.area, c.area), sep: lerp(sa, sb) };
  });
}

/** The whole of the cell plate's data, in steps (each `yield` is a place a frame's share may end): the distance field, then the healthy and the cirrhotic layouts. */
export function* cellDataSteps(net: LobuleNet, out: { data?: CellData; lazy?: Generator<void> }, withMorph = true): Generator<void> {
  const d: { sdPx?: Float32Array; sd?: Uint8Array } = {};
  yield* distanceSteps(net, d);
  const h: { layout?: CellLayout } = {}, c: { layout?: CellLayout } = {};
  yield* layoutSteps(d.sdPx!, false, h);
  yield* layoutSteps(d.sdPx!, true, c);
  const m: { morph?: MorphData } = {};
  out.data = { sd: d.sd!, sdPx: d.sdPx!, healthy: h.layout!, cirrhosis: c.layout! };
  // (the plate asks for the morph lazily, a few ms a frame after it stands; a test asks for it whole)
  const run = function* (): Generator<void> { yield* morphSteps(d.sdPx!, h.layout!, c.layout!, m); out.data!.morph = m.morph; };
  if (withMorph) yield* run(); else out.lazy = run();
}

/** The morph of data that came without it (the worker's first answer), built on the page in steps: the way out when a state between the two layouts is asked for before the worker's morph is in. */
export function* lazyMorph(d: CellData): Generator<void> {
  const m: { morph?: MorphData } = {};
  yield* morphSteps(d.sdPx, d.healthy, d.cirrhosis, m);
  d.morph = m.morph;
}

/** The seed table: five texels a seed (position, nucleus, centroid, weight and nucleus size and tone, cell size), the healthy layout in rows 0-1023, the cirrhotic in 1024-2047. */
export function seedTable(data: CellData): Uint8Array {
  const t = new Uint8Array(SEED_W * SEED_ROWS * 4);
  [data.healthy, data.cirrhosis].forEach((L, li) => L.seeds.forEach((s, k) => writeSeed(t, li * 1024 + k, s, s.bi ? 1 : 0)));
  return t;
}
/** One seed's five texels (row = layout x 1024 + index; the third layout, rows 2048 on, is the morph now, `writeMorph`). The last texel's alpha is the share of the second nucleus (0 to 1). */
function writeSeed(t: Uint8Array, row: number, s: CellSeed, sep: number): void {
  const u16 = (o: number, v: number) => { const q = Math.round(clamp(v, 0, 65535)); t[o] = q >> 8; t[o + 1] = q & 255; };
  const o = (row * SEED_W) * 4;
  u16(o, s.x * 16); u16(o + 2, s.y * 16); u16(o + 4, s.nx * 16); u16(o + 6, s.ny * 16); u16(o + 8, s.cx * 16); u16(o + 10, s.cy * 16);
  u16(o + 12, (s.w / W_RANGE + 0.5) * 65535); t[o + 14] = Math.round(clamp(s.rn * 16, 0, 255)); t[o + 15] = Math.round(s.tone * 127);
  t[o + 16] = Math.round(clamp(s.Rc * 2, 0, 255)); t[o + 17] = Math.round(clamp(s.inr * 4, 0, 255)); t[o + 18] = Math.round((s.ang / Math.PI) * 255); t[o + 19] = Math.round(clamp(sep) * 255);
}
/** The morphing layout at t, laid in the seed table's third block. */
export function writeMorph(table: Uint8Array, data: CellData, t: number): void {
  morphSeeds(data, t).forEach((s, j) => writeSeed(table, 2048 + j, s, s.sep));
}

/** The look's colours, from its tokens, as the mock set them (OKLab offsets of --og-liver-1 for the cytoplasm by zone, --lz-shade for the nuclei). */

export function cellColours(look: LookId, stain: StainKind | boolean | null = null) {
  const kind: StainKind | null = stain === true ? 'trichrome' : stain === false ? null : stain;
  const L = lookColours(look), dark = L.dark;
  const sh = (c: number[], dL: number, da = 0, db = 0): [number, number, number] => {
    const o = toOklab(c as [number, number, number]), r = fromOklab([o[0] + dL, o[1] + da, o[2] + db]);
    return [clamp(r[0]), clamp(r[1]), clamp(r[2])];
  };
  const cell = L.rgb01('--og-liver-1'), nuc = L.rgb01('--lz-shade');
  const lipo = (dark ? [0.86, 0.66, 0.3] : [0.7, 0.48, 0.18]) as [number, number, number];
  const base = {
    dark,
    z3: dark ? sh(cell, -0.116, 0.016, 0.012) : sh(cell, -0.1, 0.02, 0.02),   // zone 3, by the central vein: deeper and warmer
    z1: dark ? sh(cell, -0.046) : sh(cell, -0.02),                          // zone 1, by the portal tract: paler
    nucFill: sh(nuc, dark ? 0.16 : 0.12), nucRim: sh(nuc, -0.1), nucleolus: sh(nuc, -0.24), lipo,
  };
  // the Trichrome lens (trichrome.ts): the cytoplasm red to pink, the nuclei blue-black, the space of Disse pale pink;
  // the look's own colours stay and the shader mixes between the two by the lens's one eased value
  const T = triPalette(dark);
  // (the Reticulin, reticulin.ts: the cords pale pink, the nuclei a touch deeper pink, barely seen)
  if (kind === 'reticulin') { const R = retPalette(); return { ...base, z3: R.cyto3, z1: R.cyto1, nucFill: R.nucFill, disse: R.disse }; }
  // (H&E, trichrome.ts: eosin pink cytoplasm, haematoxylin blue-purple nuclei)
  if (kind === 'hne') { const H = hnePalette(); return { ...base, z3: H.cyto3, z1: H.cyto1, nucFill: H.nucFill, disse: H.disse }; }
  return kind === 'trichrome' ? { ...base, z3: T.cyto3, z1: T.cyto1, nucFill: T.nucFill, disse: T.disse } : { ...base, disse: T.disse };
}

const f = (v: number) => v.toFixed(5);
export const CELLS_VS = /* glsl */ `
varying vec2 vUv;
${LOB_WARP_GLSL}
${LOB_CLIP_VS_GLSL}
void main() { vUv = uv; vLobP = vec2(position.x, -position.y) / ${LOBULE_R.toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(lobWarpPos(position, ${LOBULE_R.toFixed(4)}), 1.0); }`;

export const CELLS_FS = /* glsl */ `
varying vec2 vUv;
${LOB_CLIP_FS_GLSL}
uniform sampler2D uSd;      // px to the nearest wall x4, that wall's congestion radius x8, its share of the widening
uniform sampler2D uIds;     // three nearest seeds a texel, 10 bits each: 512 px maps in a 3 x 4 grid, 0 the healthy layout, 8 the cirrhotic, 1 to 7 the morph's keyframes
uniform sampler2D uSeeds;   // the seed table (seedTable)
uniform float uMixL;        // 0 the healthy layout, 1 the cirrhotic, between them the ONE morphing layout (the septa's maturity), never both drawn
uniform float uFrameA;      // the morph's two keyframes either side of the state now (slots in the map grid): both lists are read, so the diagram is exact between them
uniform float uFrameB;
uniform float uCu;          // congestion now: zone 3's cells die (deadAmount, below)
uniform vec3 uCv;          // the central vein now: its centre and its live wall radius (px), which widens in outflow block
uniform vec2 uSwell;        // the sinusoids' widening now (view.ts sinSwell: whole, share), the cells pushed back with it
uniform float uOpacity;
uniform float uDark;
uniform vec3 uZ3;
uniform vec3 uZ1;
uniform vec3 uNucFill;
uniform vec3 uNucRim;
uniform vec3 uNucleolus;
uniform vec3 uLipo;
uniform vec3 uDisse;        // the Trichrome lens's space of Disse (trichrome.ts)
uniform vec3 uZ3T;          // its cytoplasm, zone 3 and zone 1, and its nuclei: the look's own (uZ3, uZ1, uNucFill) mixed toward them by uTriK
uniform vec3 uZ1T;
uniform vec3 uNucFillT;
uniform float uTriK;        // the Trichrome lens, 0 off to 1 on: the ONE eased value the whole scene reads (lobule3d.ts stepStain), never glided here
uniform float uInkDL;       // its cell outline's lightness offset
uniform float uDpr;         // the canvas's pixel ratio (micro3d/cel3d.ts MICRO_DPR, set by the renderer): the far border is BORDER_FAR_HALF_CSS CSS px on every screen
uniform float uMemT;        // how much of the cells' outline the stain keeps: 1 the Trichrome, 0 the Reticulin (silver outlines the plate on its sinusoid faces, never cell from cell)
${FADE_GLSL}
vec3 z3() { return mix(uZ3, uZ3T, uTriK); }
vec3 z1() { return mix(uZ1, uZ1T, uTriK); }
const float PX = ${f(PX)};
const float GAP = ${f(GAP)};
const float WANDER = ${CELL_BORDER === 'wander' ? '1.0' : '0.0'};
const float BORDER_HALF = ${f(BORDER_FAR_HALF_CSS)};
const float BORDER_DL = ${f(BORDER_FAR_DL)};
const float FAR_FROM = ${f(BORDER_FAR_FROM_CSS)};
const float FAR_TO = ${f(BORDER_FAR_TO_CSS)};
const float FLAT = ${CELL_FINISH === 'flat' ? '1.0' : '0.0'};
const float SEED_W = ${f(SEED_W)};
const float SEED_ROWS = ${f(SEED_ROWS)};
const float ID_N = ${f(ID_N)};
const float HEX_R = ${f(RPX)};
float b255(float v) { return floor(v * 255.0 + 0.5); }
float u16(vec2 hl) { return b255(hl.x) * 256.0 + b255(hl.y); }
// one of the twelve 512 px id maps in the 3 x 4 grid
vec4 idTx(vec2 P, float fr) { return texture2D(uIds, vec2((mod(fr, 3.0) * ID_N + P.x / 4.0) / (3.0 * ID_N), (floor(fr / 3.0) * ID_N + P.y / 4.0) / (4.0 * ID_N))); }
vec4 seedTx(float id, float lay, float j) { return texture2D(uSeeds, vec2((j + 0.5) / SEED_W, (lay * 1024.0 + id + 0.5) / SEED_ROWS)); }
// OKLab (Ottosson), so a lightness offset keeps the hue as the mock's did
vec3 toLin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 okFrom(vec3 c) {
  vec3 l = toLin(c);
  vec3 lms = vec3(0.4122214708 * l.r + 0.5363325363 * l.g + 0.0514459929 * l.b, 0.2119034982 * l.r + 0.6806995451 * l.g + 0.1073969566 * l.b,
    0.0883024619 * l.r + 0.2817188376 * l.g + 0.6299787005 * l.b);
  lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
  return vec3(0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z, 1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z,
    0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);
}
vec3 okTo(vec3 o) {
  vec3 lms = vec3(o.x + 0.3963377774 * o.y + 0.2158037573 * o.z, o.x - 0.1055613458 * o.y - 0.0638541728 * o.z, o.x - 0.0894841775 * o.y - 1.2914855480 * o.z);
  lms = lms * lms * lms;
  vec3 l = vec3(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z, -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
  return clamp(toSrgb(l), 0.0, 1.0);
}
vec3 liftL(vec3 c, float dL) { vec3 o = okFrom(c); o.x += dL; return okTo(o); }
vec3 ghostOf(vec3 c, float dL) { vec3 o = okFrom(c); o.x += dL; o.yz *= 0.35; return okTo(o); }
// (a hash with no sin of a large number, which some phones' GPUs round into bands: Hoskins' hash12)
float hash2(vec2 p, float s) { vec3 q = fract(vec3(p.xyx + s * 17.31) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p, float s) {
  vec2 i = floor(p), q = fract(p), u = q * q * (3.0 - 2.0 * q);
  float a = hash2(i, s), b = hash2(i + vec2(1.0, 0.0), s), c = hash2(i + vec2(0.0, 1.0), s), d = hash2(i + vec2(1.0, 1.0), s);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// fbm in -1..1, its finest octaves held back when a feature is under a screen pixel (fw: px a screen pixel), so the granules never shimmer
float fbm(vec2 p, float s, float fw) {
  float k2 = 1.0 - smoothstep(0.35, 0.7, fw * 2.1), k3 = 1.0 - smoothstep(0.35, 0.7, fw * 4.3);
  float n = vnoise(p, s) * 0.6 + (vnoise(p * 2.1, s + 7.0) * 0.3 * k2 + 0.15 * (1.0 - k2)) + (vnoise(p * 4.3, s + 13.0) * 0.1 * k3 + 0.05 * (1.0 - k3));
  return n * 2.0 - 1.0;
}
// a line of half width w at distance d, antialiased over a screen pixel (h), its ink kept when it is thinner than a pixel
float aaw(float d, float w, float h) { return (1.0 - smoothstep(w - h, w + h, d)) * min(1.0, (w + 0.6) / (h + 0.6)); }
// how far out across the hexagon (0 centre, 1 edge), geometry.ts hexFrac
float hexFrac(vec2 p) {
  vec2 l = (p - 0.5 * PX) / HEX_R; float m = 0.0;
  for (int k = 0; k < 6; k++) { float a = 0.5235988 + float(k) * 1.0471976; m = max(m, (l.x * cos(a) + l.y * sin(a)) / 0.8660254); }
  return m;
}
// deadAmount (below, in TypeScript): zone 3's cells in congestion, a continuous amount from the vein
float deadAmount(float cu, float q, float th) {
  float e = 0.34 + 0.03 * sin(3.0 * th + 1.1) + 0.02 * sin(5.0 * th + 0.4);
  return min(1.0, 1.25 * cu) * smoothstep(0.08, 0.16, cu) * (1.0 - smoothstep(e - 0.26, e + 0.06, q));
}
// one layout's cell at P (px, y down): premultiplied colour and alpha
vec4 cellAt(vec2 P, float lay, float sdNow, float fw) {
  float fr = lay < 0.5 ? 0.0 : lay < 1.5 ? 8.0 : uFrameA;
  vec4 it = idTx(P, fr);
  float r0 = b255(it.r), r1 = b255(it.g), r2 = b255(it.b), r3 = b255(it.a);
  float i0 = r0 + mod(r1, 4.0) * 256.0, i1 = floor(r1 / 4.0) + mod(r2, 16.0) * 64.0, i2 = floor(r2 / 16.0) + r3 * 16.0;
  if (i0 > 1022.5) return vec4(0.0);
  // (the morph reads the next keyframe's three as well: six candidates, so the nearest cells are found whatever the state between the two)
  float j0 = 1023.0, j1 = 1023.0, j2 = 1023.0;
  if (lay > 1.5) {
    vec4 jt = idTx(P, uFrameB);
    float q0 = b255(jt.r), q1 = b255(jt.g), q2 = b255(jt.b), q3 = b255(jt.a);
    j0 = q0 + mod(q1, 4.0) * 256.0; j1 = floor(q1 / 4.0) + mod(q2, 16.0) * 64.0; j2 = floor(q2 / 16.0) + q3 * 16.0;
  }
  float best = 1e9, next = 1e9, third = 1e9, bi = -1.0, ni = -1.0; vec2 bp = vec2(0.0), np = vec2(0.0), tp = vec2(0.0);
  for (int k = 0; k < 6; k++) {
    float id = k == 0 ? i0 : k == 1 ? i1 : k == 2 ? i2 : k == 3 ? j0 : k == 4 ? j1 : j2;
    if (id > 1022.5) continue;
    if (k > 2 && (id == i0 || id == i1 || id == i2)) continue;
    vec4 t0 = seedTx(id, lay, 0.0), t3 = seedTx(id, lay, 3.0);
    vec2 s = vec2(u16(t0.rg), u16(t0.ba)) / 16.0;
    float w = (u16(t3.rg) / 65535.0 - 0.5) * ${f(W_RANGE)}, d = dot(P - s, P - s) - w;
    if (d < best) { third = next; tp = np; next = best; np = bp; ni = bi; best = d; bp = s; bi = id; }
    else if (d < next) { third = next; tp = np; next = d; np = s; ni = id; }
    else if (d < third) { third = d; tp = s; }
  }
  float e = next > 1e8 ? 99.0 : (next - best) / (2.0 * max(length(np - bp), 1e-3));
  float bd = min(e, sdNow - GAP);
  // the ink's own edge distance: signed by seed order so both cells of a pair see the same shifted line, then moved by smooth noise (one field for the plate, so it joins at every corner)
  float eInk = e;
  // (the shift fades to nothing within 8 px of a corner, where three cells meet: the three lines are shifted by different amounts and would leave a gap there; measured 1 Dec)
  float jn = third > 1e8 ? 99.0 : min((third - best) / (2.0 * max(length(tp - bp), 1e-3)), (third - next) / (2.0 * max(length(tp - np), 1e-3)));
  float wob = (1.6 * (vnoise(P / 20.0, 3.0) * 2.0 - 1.0) + 0.5 * (vnoise(P / 7.0, 8.0) * 2.0 - 1.0)) * smoothstep(0.0, 8.0, jn);
  if (WANDER > 0.5 && e < 98.0) eInk = abs((bi < ni ? e : -e) + wob);
  if (bd < -1.0) return vec4(0.0);
  vec4 t1 = seedTx(bi, lay, 1.0), t2 = seedTx(bi, lay, 2.0), t3 = seedTx(bi, lay, 3.0), t4 = seedTx(bi, lay, 4.0);
  vec2 nuc = vec2(u16(t1.rg), u16(t1.ba)) / 16.0, cen = vec2(u16(t2.rg), u16(t2.ba)) / 16.0;
  float rn = b255(t3.b) / 16.0, tone = b255(t3.a) / 127.0, two = t4.a;
  float Rc = max(b255(t4.r) / 2.0, 1.0), inr = max(b255(t4.g) / 4.0, 1.0), ang = t4.b * 3.14159265;
  vec2 lc = (cen - 0.5 * PX) / HEX_R;
  float q = hexFrac(cen), z = smoothstep(0.25, 0.85, q), dead = deadAmount(uCu, q, atan(lc.y, lc.x));
  // the cytoplasm: zone 3 deeper and warmer, zone 1 paler; the cell's own tone, fine granules, a gentle dome lit from the upper left
  vec2 rel = P - cen;
  float lit = clamp(-2.0 * (rel.x + rel.y) / (Rc * Rc) * 0.7071 * (Rc / 1.15) * 0.6, -1.0, 1.0);
  float gran = fbm(P * 0.33, 5.0, fw) * 0.6 + fbm(P * 0.891, 9.0, fw * 2.7) * 0.4;
  vec3 cy = liftL(mix(z3(), z1(), z), (tone - 0.5) * mix(0.025, 0.03, FLAT) + (gran * 0.045 + lit * 0.025) * (1.0 - FLAT));
  // (two nuclei in a binucleate cell, side by side across the plate; gone in a dead cell)
  vec2 dir = vec2(cos(ang), sin(ang)) * rn * 1.2;
  vec2 nv = P - nuc;
  if (two > 0.004) { vec2 a = P - (nuc + dir * two), b = P - (nuc - dir * two); nv = dot(a, a) < dot(b, b) ? a : b; }   // (a pair parts as the second nucleus comes in, in the morph)
  // the nucleus: a calm mauve ball (the nuclear tone mostly toward the cytoplasm), lit from the upper left,
  // one dark nucleolus off its middle, a thin outline; no speckle, no pigment flecks (Mohammad 30 Nov: L3 with N5)
  // its outline is a hair off round, a little different in every cell: the 3rd and 5th harmonics of the angle, 2% and 1.2% of the radius, their phases from the cell
  float th = atan(nv.y, nv.x);
  float k = 1.0 + 0.02 * cos(3.0 * th - 6.2832 * hash2(vec2(bi, 3.0), 1.0)) + 0.012 * cos(5.0 * th - 6.2832 * hash2(vec2(bi, 5.0), 2.0));
  float nd = length(nv), nr = rn * (1.0 - smoothstep(0.25, 0.75, dead)), nrs = nr * k;
  vec3 o = cy;
  float h = max(0.6, 0.7 * fw);
  if (nr > 0.05) {
    // (flat finish, dark look: 35% toward the cytoplasm, so a phone-zoom nucleus still reads, Mohammad 30 Nov; the stain: 8%)
    vec3 mauve = mix(mix(uNucFill, uNucFillT, uTriK), cy, mix(mix(0.7, 0.35, uDark * FLAT), ${f(TRI_NUC_MIX)}, uTriK));
    vec3 nc = liftL(mauve, 0.06 * (1.0 - FLAT) * clamp(-(nv.x + nv.y) * 0.7071 / nrs, -1.0, 1.0));
    nc = mix(nc, liftL(mauve, -0.28), aaw(length(nv - vec2(0.22, 0.12) * nr), max(1.0, nr * 0.19), h) * 0.95);
    float ed = (nd - nrs) * 0.97;
    o = mix(o, nc, 1.0 - smoothstep(-h, h, ed));
    o = mix(o, liftL(mix(nc, cy, 0.2), mix(-0.16, mix(-0.3, -0.22, uDark), FLAT)), aaw(abs(ed), max(mix(0.32, 0.9, FLAT), FLAT * 0.5 * fw), h) * 0.9);   // (the rim never thinner than a device pixel)
  }
  // the membrane: a thin deeper line of the cell's own colour where it meets a neighbour or the space of Disse
  // (zoomed out the border grows with the screen pixel, in CSS px: half width at least BORDER_HALF of one, a deeper ink as the pixel grows; the canvas ratio is out of it, see BORDER_FAR_HALF_CSS)
  // (Mohammad 30 Nov: border between each hepatocyte more prominent when zoomed out; flat finish only, near zoom unchanged)
  float fwCss = fw * uDpr;
  float far = FLAT * smoothstep(FAR_FROM, FAR_TO, fwCss);
  float inkL = mix(mix(mix(-0.31, -0.27, uDark), mix(-0.3, -0.22, uDark), FLAT), uInkDL, uTriK) - BORDER_DL * far;
  float inkW = max(mix(0.6, 1.0, FLAT), FLAT * BORDER_HALF * fwCss);
  o = mix(o, liftL(cy, inkL), aaw(mix(bd, eInk, FLAT), inkW, h) * mix(0.8, 0.95, FLAT) * mix(1.0, uMemT, uTriK));
  // (flat finish: ink only between cells; a vessel has its own casing, and the half-resolution wall field made a ladder of it in thin slivers)
  // a dying zone 3 cell pales toward a ghost and loses its nucleus; it does not shrink
  float a = 1.0;
  // (it stays packed against its neighbours and the wall: no gap opens in outflow block, Mohammad 30 Nov; congestion shows in colour only)
  if (dead > 0.0) o = mix(o, ghostOf(o, mix(0.06, -0.06, uDark)), 0.75 * dead);
  a *= clamp((bd + 0.5 * h) / h, 0.0, 1.0);
  return vec4(o * a, a);
}
void main() {
  vec2 P = vec2(vUv.x, 1.0 - vUv.y) * PX;
  float fw = max(length(fwidth(P)), 1e-3);
  vec4 sd = texture2D(uSd, P / PX);
  // the wall where the cells stop, pushed back as the sinusoid it is (or hugs) widens: its radius there x (whole + share x its place's share), view.ts sinSwell
  float sdNow = sd.r * 255.0 / 4.0 - sd.g * 255.0 / 8.0 * (uSwell.x + uSwell.y * sd.b);
  sdNow = min(sdNow, length(P - uCv.xy) - uCv.z);
  // ONE layout a pixel, always: the healthy at rest, the cirrhotic at rest, and between them the morph (the same cells, their places, sizes and nuclei moving), never two drawn and mixed
  vec4 c = cellAt(P, uMixL < 0.0005 ? 0.0 : uMixL > 0.9995 ? 1.0 : 2.0, sdNow, fw);
  // the space of Disse: between a cell's end and the vessel's wall the plate shows a deeper tone of the cells' own colour, never the dark floor (Mohammad 30 Nov: "yes gaps")
  float fq = hexFrac(P);
  float fa = smoothstep(-0.5, 0.5, sdNow) * (1.0 - smoothstep(0.985, 1.0, fq));
  vec3 fc = mix(liftL(mix(z3(), z1(), smoothstep(0.25, 0.85, fq)), -0.08), uDisse, uTriK);
  c += vec4(fc * fa, fa) * (1.0 - c.a);
  if (fadedOut()) discard;
  if (lobClipped()) discard;   // (outside the unit in focus: geometry.ts UNIT_CLIPS)
  gl_FragColor = c * uOpacity;
}`;

/** The cells' textures (the distance, the ids, the seeds): texture-budget.ts counts them. */
const CELL_TEXTURES = ['uSd', 'uIds', 'uSeeds'] as const;
const dataTex = (data: Uint8Array, w: number, h: number, linear: boolean): DataTexture => {
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
  t.minFilter = linear ? LinearFilter : NearestFilter; t.magFilter = linear ? LinearFilter : NearestFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true;
  return t;
};

/**
 * Steps of a build inside a budget: one at least, and another only while the time used plus the longest step yet still fits, so a slice ends near its budget and not a whole step
 * past it (it started a step at 5.9 ms of 6 and ran to 18: the lobule's priming on the iPhone, ?perf 3 Dec). True once the build is done.
 */
export function stepsFor(gen: Generator<void>, budgetMs: number, now: () => number, seen: { longest: number } = { longest: 0 }): boolean {
  const t0 = now();
  let was = t0;
  for (;;) {
    if (gen.next().done) return true;
    const at = now(); seen.longest = Math.max(seen.longest, at - was); was = at;
    if (at - t0 + seen.longest >= budgetMs) return false;
  }
}

// ---- the cell worker's page side (cell-worker.ts) ----
// The cell plate's data (the distance field, the healthy and the cirrhotic layouts and the morph between them) is built off the page's thread and handed over whole, its buffers
// moved, not copied. iPhone ?perf at 1286beef: the morph alone was built on the page a slice every frame the Lobule was shown, 2.7 ms of a typical frame's 6 and the frames held at
// full rate for it. Null to `done` when there is no worker (node, an old browser, a failed worker): the plate then builds on the page in steps, as before. (Kept in this file: the
// boot entry holds its count of files.)
/** The worker's answer: the data, or what went wrong. */
export interface CellReply { data?: CellData; morph?: MorphData; error?: string }
/** The worker as the client uses it (a test hands in a stand-in). */
export interface CellWorkerLike { onmessage: ((e: MessageEvent<CellReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }

/** Every buffer of the data, each once (the cirrhotic map is also the morph's last keyframe): moved to the page with the answer. */
export function cellDataBuffers(d: CellData): ArrayBuffer[] {
  const out = new Set<ArrayBuffer>();
  const add = (a: ArrayBufferView | undefined): void => { if (a && a.buffer instanceof ArrayBuffer) out.add(a.buffer); };
  add(d.sd); add(d.sdPx); add(d.healthy.ids); add(d.cirrhosis.ids);
  for (const f of d.morph?.frames ?? []) add(f);
  return [...out];
}

/** The buffers of the first answer (the data without its morph) that the worker lets go of. The morph still reads the distance field
 *  and ends on the cirrhotic map, so those two are copied. */
export function cellFirstBuffers(d: CellData): ArrayBuffer[] {
  return [d.sd.buffer, d.healthy.ids.buffer].filter((b): b is ArrayBuffer => b instanceof ArrayBuffer);
}
/** The buffers of the morph's keyframes, each once. */
export function cellMorphBuffers(m: MorphData): ArrayBuffer[] {
  return [...new Set(m.frames.map((f) => f.buffer).filter((b): b is ArrayBuffer => b instanceof ArrayBuffer))];
}

/** A stand-in for the cell worker where there is none (node): a walk that measures the phone's frames hands one in here, so the plate's data comes as the worker brings it
 *  (whole, morph and all, a task later), never built on the page as node's own fallback does (tests/first-open-walk.ts). Null: the real worker. */
export const cellWorkers: { make: (() => CellWorkerLike) | null } = { make: null };

export class CellClient {
  private readonly make: () => CellWorkerLike;
  private dead: boolean;
  private w: CellWorkerLike | null = null;
  private done: ((d: CellData | null) => void) | null = null;
  /** `make` makes the worker (a test's stand-in); left out, it is the real cell worker, where the browser has one. */
  constructor(make: (() => CellWorkerLike) | undefined = cellWorkers.make ?? undefined) {
    this.make = make ?? (() => new Worker(new URL('./cell-worker.ts', import.meta.url), { type: 'module' }));
    this.dead = make ? false : typeof Worker === 'undefined';
  }
  get available(): boolean { return !this.dead; }
  /** Asks for the data once; `done` gets it, or null when the worker cannot make it (the caller builds it itself). The worker answers twice: the data at once (the distance field and the two
   *  layouts, a little under half of its work) and the morph between them after (`onMorph`, null when it failed), so the page's first picture waits for the first only. An answer that
   *  already holds its morph is the whole; the worker is let go after its last. */
  ask(done: (d: CellData | null) => void, onMorph: ((m: MorphData | null) => void) | null = null): void {
    if (this.dead || this.done) { if (this.dead) done(null); return; }
    this.done = done;
    const stop = (): void => { this.w?.terminate(); this.w = null; };
    const end = (d: CellData | null): void => { const f = this.done; this.done = null; stop(); if (!d) this.dead = true; f?.(d); };
    let first = true;
    try {
      const w = this.w = this.make();
      w.onmessage = (e) => {
        const r = e.data;
        if (!first) { stop(); onMorph?.(r.morph ?? null); return; }
        const d = r.data ?? null;
        if (!d || d.morph || !onMorph) { end(d); return; }
        first = false; const f = this.done; this.done = null; f?.(d);
      };
      w.onerror = () => { if (first) end(null); else { stop(); onMorph?.(null); } };
      w.postMessage({});
    } catch { end(null); }
  }
  dispose(): void { this.w?.terminate(); this.w = null; this.done = null; }
}

/** The cell plate: one plane the size of the marks plate, under it, drawing CELLS_FS from the data above. */
export class CellPlate {
  readonly mesh: Mesh;
  readonly mat: ShaderMaterial;
  private gen: Generator<void> | null;
  private readonly box: { data?: CellData; lazy?: Generator<void> } = {};
  private look = '';
  ready = false;
  /** The worker that builds the data off the page (CellClient), or null: the page builds it in steps. */
  private readonly client: CellClient | null;
  private readonly net: LobuleNet;
  private asked = false;
  /** Called once the worker's data is in (the Lobule asks for a frame, and the priming that stood down for it goes on). */
  onLanded: (() => void) | null = null;
  /** Called when the worker's morph is in (the Lobule asks for a frame to lay its maps). */
  onMorphIn: (() => void) | null = null;
  /** The data is in without its morph and the worker is still making it: the plate stands down on it, nothing built on the page. */
  private morphWait = false;
  constructor(net: LobuleNet, side: number, fade: { value: number }, z: number, client: CellClient | null = null) {
    const blank = dataTex(new Uint8Array(4), 1, 1, false);
    this.mat = new ShaderMaterial({ name: 'lobule cells',
      vertexShader: CELLS_VS, fragmentShader: CELLS_FS,
      uniforms: { uSd: { value: blank }, uIds: { value: blank }, uSeeds: { value: blank }, uMixL: { value: 0 }, uFrameA: { value: 1 }, uFrameB: { value: 2 }, uCu: { value: 0 },
        uSwell: { value: new Vector2() }, uCv: { value: new Vector3() }, uOpacity: { value: 0 }, uDark: { value: 1 },
        uZ3: { value: new Vector3() }, uZ1: { value: new Vector3() },
        uNucFill: { value: new Vector3() }, uNucRim: { value: new Vector3() }, uNucleolus: { value: new Vector3() }, uLipo: { value: new Vector3() }, fade,
        uDisse: { value: new Vector3() }, uZ3T: { value: new Vector3() }, uZ1T: { value: new Vector3() }, uNucFillT: { value: new Vector3() }, uTriK: { value: 0 },
          uInkDL: { value: -0.22 }, uMemT: { value: 1 }, uDpr: MICRO_DPR,
          // (the Voronoi lobule's warp, the regular hexagon until the Lobule hands it the view's: geometry.ts lobWarp)
          uWarp: { value: hexAbout([0, 0]).map(([x, y]) => new Vector2(x, y)) }, ...lobClipUniforms() },
      transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    });
    this.mesh = new Mesh(fanPlate(side), this.mat);
    this.mesh.position.z = z; this.mesh.name = 'lobule3d/hepatocytes-v1'; this.mesh.frustumCulled = false;
    this.net = net; this.client = client?.available ? client : null;
    this.gen = this.client ? null : cellDataSteps(net, this.box, false);
    const cv = net.courses.find((c) => c.kind === 'cv');
    this.cvAt = cv ? toPx(discCentre(cv)[0], discCentre(cv)[1]) : [PX / 2, PX / 2];
  }
  private readonly cvAt: [number, number];
  /** The central vein's live wall radius (lobule radii, view.ts cvRadiusNow). */
  setCv(r: number): void { (this.mat.uniforms.uCv!.value as Vector3).set(this.cvAt[0], this.cvAt[1], r * RPX); }
  /** The longest step of the build seen so far (stepsFor), and which of the finishing steps is next. */
  private readonly seen = { longest: 0 };
  private finishAt = 0;
  /** Asks the worker for the data (once; nothing without a worker). */
  start(): void {
    if (this.asked || !this.client) return;
    this.asked = true;
    this.client.ask((d) => {
      // (no data: the page builds it in steps after all, as with no worker)
      if (d) { this.box.data = d; this.morphWait = !d.morph; } else this.gen = cellDataSteps(this.net, this.box, false);
      this.onLanded?.();
    }, (m) => this.morphLanded(m));
  }
  /** The worker's morph, or null when it failed (the page then builds it in steps, as with no worker). Not wanted once the page has begun its own. */
  private morphLanded(m: MorphData | null): void {
    const d = this.box.data;
    if (!this.morphWait || !d) return;
    this.morphWait = false;
    if (m) d.morph = m; else this.box.lazy = lazyMorph(d);
    this.onMorphIn?.();
  }
  /** Whether the data is being built in the worker: nothing for the page to do meanwhile, and nothing on screen moves for it. */
  get waiting(): boolean { return !this.ready && !this.box.data && !this.gen; }
  /** A few ms of the data's build (or of laying the worker's in); true once it stands (the textures are sent then). */
  step(budgetMs: number, now: () => number): boolean {
    if (this.ready) return true;
    if (this.waiting) { this.start(); return false; }
    if (this.gen) { if (stepsFor(this.gen, budgetMs, now, this.seen)) this.gen = null; return false; }
    // (then the textures and the seed table, a step each: together they were one 14 ms step in node, the 12 MB map grid's clearing most of it)
    const d = this.box.data!, u = this.mat.uniforms;
    if (this.finishAt === 0) {
      u.uSd!.value = dataTex(d.sd, SD_N, SD_N, true);
      // (twelve map slots in a 3 x 4 grid: 0 healthy, 1 to 7 the morph's keyframes, 8 cirrhotic, 9 the morph's keyframe 0; the morph's maps come lazily, stepMorph)
      this.idGrid = new Uint8Array(ID_N * 3 * ID_N * 4 * 4);
      this.finishAt = 1; return false;
    }
    if (this.finishAt === 1) { this.putMap(0, d.healthy.ids); this.putMap(8, d.cirrhosis.ids); this.finishAt = 2; return false; }
    // (the worker's data comes with the morph's maps: laid in the grid now, a step of their own, so the grid goes to the GPU once with them all)
    // (a map a step: the morph's keyframes together were one 4 to 5 ms step in node, 11 Dec)
    if (this.finishAt === 2 && d.morph?.done) { if (this.framesPut < d.morph.frames.length) { this.stepMorphMaps(1); return false; } this.finishAt = 3; }
    u.uIds!.value = dataTex(this.idGrid!, ID_N * 3, ID_N * 4, false);
    this.seedBytes = seedTable(d);
    this.laidT = -1;
    u.uSeeds!.value = dataTex(this.seedBytes, SEED_W, SEED_ROWS, false);
    this.ready = true;
    return true;
  }
  private lookTo: ReturnType<typeof cellColours> | null = null;
  /** The look's colours. A change of look is applied AT ONCE: the page and the figure cross-fade together on the one look token (looks/glide.ts GLIDE_MS, a View Transition),
   *  so the cells keep no clock of their own (they arrived late on a different curve). The Trichrome stain is not a look: it eases on the lens's one value
   *  (`setStain`), the same for every part. Never moving. */
  setLook(look: LookId): boolean {
    if (look !== this.look) { this.lookTo = cellColours(look); this.look = look; this.setStainPalette(); }
    this.look = look;
    const c = this.lookTo;
    if (!c) return false;
    const u = this.mat.uniforms;
    const to = (key: string, x: number[]): void => { (u[key]!.value as Vector3).set(x[0]!, x[1]!, x[2]!); };
    const goal = c.dark ? 1 : 0;   // (the page's look token eases the cross-fade; this is its end state)
    u.uDark!.value = goal;
    to('uZ3', c.z3); to('uZ1', c.z1); to('uNucFill', c.nucFill); to('uNucRim', c.nucRim); to('uNucleolus', c.nucleolus); to('uLipo', c.lipo);
    this.lookTo = null;
    return false;
  }
  /** The stain's palette for the look and the stain shown (laid at once: it shows only as much as `setStain` lets it, and the kind changes only at 0, stain.ts). */
  /** Each stain's share of the stain the cells wear (stainWeights: one stain 1, or a straight switch crossing, lobule3d.ts stepStain). */
  private stainW: StainWeights = { hne: 0, trichrome: 1, reticulin: 0 };
  private setStainPalette(): void {
    if (!this.look) return;
    const look = this.look as LookId, w = this.stainW, u = this.mat.uniforms;
    const C = { hne: cellColours(look, 'hne'), trichrome: cellColours(look, 'trichrome'), reticulin: cellColours(look, 'reticulin') };
    const by = (k: 'z3' | 'z1' | 'nucFill' | 'disse') => mixByStain(w, { hne: C.hne[k], trichrome: C.trichrome[k], reticulin: C.reticulin[k] });
    // (silver outlines the plate on its sinusoid faces, never cell from cell: the cells' own outline goes with the Reticulin's share)
    u.uMemT!.value = 1 - w.reticulin;
    (u.uZ3T!.value as Vector3).set(...by('z3')); (u.uZ1T!.value as Vector3).set(...by('z1')); (u.uNucFillT!.value as Vector3).set(...by('nucFill'));
    (u.uDisse!.value as Vector3).set(...by('disse'));
    (u.uInkDL as { value: number }).value = triPalette(C.trichrome.dark).inkDL;
  }
  /** How much stain the cells wear, 0 to 1: the ONE eased value (lobule3d.ts stepStain), the same every part of the scene reads; `w` each stain's share of it (or one kind). */
  setStain(k: number, w: StainWeights | StainKind | null = 'trichrome'): void {
    const ws: StainWeights = typeof w === 'object' && w ? w : { hne: 0, trichrome: 0, reticulin: 0, ...(w ? { [w]: 1 } : { trichrome: 1 }) };
    if (ws.hne !== this.stainW.hne || ws.trichrome !== this.stainW.trichrome || ws.reticulin !== this.stainW.reticulin) { this.stainW = ws; this.setStainPalette(); }
    this.mat.uniforms.uTriK!.value = k;
  }
  /** The state now: congestion, the septa's maturity (the cirrhotic layout comes in from septU 0.55 to 0.85), the sinusoids' widening. */
  setState(congU: number, septU: number, swell: { whole: number; share: number }): void {
    const u = this.mat.uniforms, t = clamp((septU - 0.55) / 0.3), m = t * t * (3 - 2 * t);
    u.uCu!.value = congU; u.uMixL!.value = m; (u.uSwell!.value as Vector2).set(swell.whole, swell.share);
    const q = Math.min(MORPH_FRAMES - 1e-6, m * MORPH_FRAMES), fa = Math.floor(q);
    u.uFrameA!.value = fa === 0 ? 9 : fa; u.uFrameB!.value = fa + 1;
    this.goal = m;
    // (a state between the two before the morph is built: build the rest now, once; with the worker's morph still on its way, here, and its answer let go)
    if (m > 0.0005 && m < 0.9995 && this.ready && this.morphWait) { this.morphWait = false; this.box.lazy = lazyMorph(this.box.data!); }
    // (and the worker's morph that is in but not yet laid in the map grid: the frames only lay it while the Lobule is seen)
    const unlaid = this.ready && !!this.box.data?.morph && this.framesPut < this.box.data.morph.frames.length;
    if (m > 0.0005 && m < 0.9995 && (this.box.lazy || unlaid)) this.finishMorph();
    this.layMorph(m);
  }
  private idGrid: Uint8Array | null = null;
  private goal = 0;
  private framesPut = 0;
  /** One 512 px map into slot k of the grid. */
  private putMap(k: number, m: Uint8Array): void {
    const W = ID_N * 3, g = this.idGrid!;
    for (let y = 0; y < ID_N; y++) g.set(m.subarray(y * ID_N * 4, (y + 1) * ID_N * 4), (((Math.floor(k / 3) * ID_N + y) * W) + (k % 3) * ID_N) * 4);
  }
  /** The morph's maps, a few ms of a frame each, after the layouts stand (the page's first seconds stay free of it). True once all are laid. */
  stepMorph(budgetMs: number, now: () => number): boolean {
    if (!this.ready) return false;
    // (the worker's morph is on its way: nothing for the page to do, and `onMorphIn` asks the frame it lands in)
    if (this.morphWait) return true;
    const lazy = this.box.lazy, d = this.box.data!;
    if (lazy) {
      if (stepsFor(lazy, budgetMs, now, this.seen)) this.box.lazy = undefined;
    }
    if (this.stepMorphMaps()) (this.mat.uniforms.uIds!.value as DataTexture).needsUpdate = true;
    return !this.box.lazy && this.framesPut >= MORPH_FRAMES + 1;
  }
  /** Lays the morph's keyframes built so far in the map grid, `most` of them at most; true when any was laid. */
  private stepMorphMaps(most = Infinity): boolean {
    const fr = this.box.data?.morph?.frames ?? [];
    let put = false, n = 0;
    while (this.framesPut < fr.length && n++ < most) { const k = this.framesPut++; if (k < MORPH_FRAMES) { this.putMap(k === 0 ? 9 : k, fr[k]!); put = true; } }
    return put;
  }
  /** The plate's pictures (the distance field, the map grid, the seed table): sent to the GPU ahead of the first frame that draws them (lobule3d.ts). Empty before `ready`. */
  get pictures(): Texture[] {
    if (!this.ready) return [];
    const u = this.mat.uniforms;
    return [u.uIds!.value as Texture, u.uSd!.value as Texture, u.uSeeds!.value as Texture];
  }
  private finishMorph(): void { while (!this.stepMorph(1e9, () => 0)) { /* the rest at once */ } }
  private seedBytes: Uint8Array | null = null;   // (the morph block of the seed table)
  private laidT = -1;
  /** The morphing layout's seeds at m, laid in the seed table (only while it is between the two). */
  private layMorph(m: number): void {
    const d = this.box.data, tex = this.mat.uniforms.uSeeds!.value as DataTexture;
    if (!d || !this.seedBytes || m < 0.0005 || m > 0.9995 || Math.abs(m - this.laidT) < 1e-4) return;
    writeMorph(this.seedBytes, d, m); this.laidT = m; tex.needsUpdate = true;
  }
  set opacity(v: number) { this.mat.uniforms.uOpacity!.value = v; }
  get opacity(): number { return this.mat.uniforms.uOpacity!.value as number; }
  /** The built data (tests). */
  get data(): CellData | undefined { return this.box.data; }
  /** The cells' textures leave the GPU while the Lobule is out of sight (Lobule3D.releaseRasters, audit 10 Dec: about 17 MB were held all the time,
   *  and the budget table did not count them). Their bytes stay here, so three sends them again on the first frame the cells are drawn: no rebuild. */
  releaseGpu(): void { for (const k of CELL_TEXTURES) (this.mat.uniforms[k]!.value as DataTexture).dispose(); }
  dispose(): void {
    this.mesh.geometry.dispose(); this.mat.dispose();
    for (const k of CELL_TEXTURES) (this.mat.uniforms[k]!.value as DataTexture).dispose();
  }
}

// ---- the dead cells (was dead-cells.ts, merged here with the hepatocytes it kills; the tiles and CELLS_FS both use it) ----
// Zone 3's dead hepatocytes in congestion (SOS, Budd-Chiari, heart failure), as a CONTINUOUS amount, never a coin toss per cell (Mohammad, 23 Nov 2026, the SOS slide: the ghost tiles mottled zone 3).
// Root cause: 2D's rule (lobule-paint.js) is dead = q < 0.4 && cu > 0.12 && drop < cu x (1.25 - 1.6 q), with `drop` an independent random number per cell, so at SOS (cu 0.73) 73 % of the cells
// at q 0.1-0.2 were
// ghosts (a different colour, 70 % of the size, no nucleus, alpha 0.6) and the rest were live, side by side: salt and pepper with a hard edge at q 0.4 (37 % of neighbouring zone-3 pairs were
// one dead beside one live).
// Confluent perivenular necrosis is graded from the vein, so the amount is a smooth function of q (the distance from the vein) and cu, with an organic edge (a few lobes round the vein). Fill,
// alpha, size and nucleus
// all interpolate by it; the vertex count never changes, so the tiles' existing tween eases every change.
const smooth = (e0: number, e1: number, x: number): number => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/** The necrosis front's radius round the vein, in q, at angle theta: 0.34 with two soft lobes (seeded, never random, so it never flickers). */
export const deadEdge = (theta: number): number => 0.34 + 0.03 * Math.sin(3 * theta + 1.1) + 0.02 * Math.sin(5 * theta + 0.4);
/** How dead a cell is, 0 (live) to 1 (a ghost): cu the congestion (0..1), q the cell's place from the vein (0) to the portal tract (1), theta its angle round the vein. 0 with no congestion, 0
 *  from q 0.45 out. */
export function deadAmount(cu: number, q: number, theta: number): number {
  const e = deadEdge(theta);
  return Math.min(1, 1.25 * cu) * smooth(0.08, 0.16, cu) * (1 - smooth(e - 0.26, e + 0.06, q));
}
