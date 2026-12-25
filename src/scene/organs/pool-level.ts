// The pool of blood in the stomach, as the organ shader draws it per pixel (organ-shader.ts poolA / poolLand / poolDelta). The level used to be painted per vertex
// (VertexPaint.fillStomach): on a mesh a vertex every few units the waterline was jagged and smeared, and the pool had no surface. Now the CPU only works out where the level is
// (the jet's own landing level: lumenSurface of POOL_FULL of the eased poolFill) in the stomach's box, and the pixels do the rest. Pure arithmetic: tests read it.
import { SITES } from '../disease/kit/anatomy-b4.ts';
import { bleedShapesInto, makeBleedRows } from '../disease/kit/bleed-shapes.js';
import { lumenSurface } from '../disease/kit/stomach-lumen.js';
import { PUDDLE_FILL } from '../disease/targets.ts';
import { fitStream, tearOf } from '../disease/stream-fit.ts';
import { TUBE_RINGS } from '../disease/jet.ts';
import { UNITS_PER_SCENE, x3, y3 } from '../figure-frame.ts';

/** An organ's box as the shader has it: (min x, max y, width, height) in scene units (`box`). */
export type PoolBox = readonly [number, number, number, number];
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export interface PoolUniforms {
  /** the surface's place down the box (0 top, 1 bottom: the shader's vBox.y) */
  level: number;
  /** the figure's units in one box height */
  unitsPerBox: number;
  /** where the jet lands along the box (vBox.x) and the half width of the lighter patch there, in box widths */
  landX: number; landHalf: number;
  /** how strongly the jet lands (0.35 an ooze, 1 a fast bleed) */
  flow: number;
}

/** The most of the lumen's area the 3D pool fills, for every bleed: half (Mohammad, 28 Nov; it stood at the brim).
 *  The eased poolFill still runs 0..1, so the level rises smoothly to this ceiling. */
export const POOL_FULL = 0.5;
/** The surface of the pool (plane y, down the page) for how full it stands (0..1): the ONE level the pool's shader and the jet's landing both stand on. */
/** The share of the lumen's area under the pool for `fill`: the puddle as it was (a fill of PUDDLE_FILL is that share of the lumen), then a straight, smooth rise to POOL_FULL at a full fill. */
export const poolShare = (fill: number): number => fill <= PUDDLE_FILL ? fill : PUDDLE_FILL + (fill - PUDDLE_FILL) * (POOL_FULL - PUDDLE_FILL) / (1 - PUDDLE_FILL);
export const poolSurfaceY = (fill: number): number => lumenSurface(poolShare(Math.min(1, fill)));

/** Where the pool's level and the jet's landing are in `box`, for `fill` (poolFill, eased) and the bleed that feeds it. */
export function poolUniforms(box: PoolBox, fill: number, bleed: { site: 'VAR' | 'GV'; rate: number; total: number }): PoolUniforms {
  const surf = poolSurfaceY(fill);
  // (row 0 is [surface, .5, landing x, flow, ...]; only its flow is read: the surface is the eased one above, and the landing is the stream's own, fitted
  // inside the organs, so the ripples run out from where it lands)
  const row = bleedShapesInto(makeBleedRows(), bleed, bleed.rate, SITES)[0] as number[];
  const landing = fitStream(bleed.site, bleed.rate, surf).xl;
  const top = box[1], h = Math.max(box[3], 1e-5), w = Math.max(box[2], 1e-5);
  return { level: (top - y3(surf)) / h, unitsPerBox: h * UNITS_PER_SCENE, landX: (x3(landing) - box[0]) / w, landHalf: 16 / (w * UNITS_PER_SCENE), flow: row[3]! };
}

/** The pool fades out toward the duodenum (Mohammad, 4 Dec: "make the end of the blood towards the duodenum fade out"; he picked B, the eased tail).
 *  The blood's share is 1 up to figure x POOL_FADE_START (the funnel's wide end) and falls to 0 at POOL_FADE_END along a smootherstep:
 *  152 units, about the duodenal bend. It reads the figure's own x (the shader's box x), never the duodenal tube's arc (that fell over 33 units
 *  and ended the pool at a line, whatever the level). Opacity falls to zero, never to black: past it the wall is the wall. */
export const POOL_FADE_START = 712, POOL_FADE_END = 560;
const smoother = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
/** The pool's share (1 whole, 0 none) at figure x `xf`. The shader's poolFadeAt is this, on the box's x. */
export const poolFadeShare = (xf: number): number => 1 - smoother(clamp01((POOL_FADE_START - xf) / (POOL_FADE_START - POOL_FADE_END)));
/** The fade's two ends as the shader reads them: the box's x (vBox.x) of POOL_FADE_START and POOL_FADE_END. */
export const poolFadeBox = (box: PoolBox): [number, number] => [(x3(POOL_FADE_START) - box[0]) / Math.max(box[2], 1e-5), (x3(POOL_FADE_END) - box[0]) / Math.max(box[2], 1e-5)];

/** How far past the tear and the waterline a running bleed changes a pixel, in figure units: the ripples and the mound, the stream's rise, its width and the window's soft edge. */
const RUNS_PAST = 26;
/** What a running bleed changes in the stomach, frame after frame: right of figure x `from` and below figure y `top` (y runs down the page). */
export const poolReach = (site: 'VAR' | 'GV', fill: number): { from: number; top: number } => ({ from: POOL_FADE_END, top: Math.min(tearOf(site)[1], poolSurfaceY(fill)) - RUNS_PAST });

/** Where the stream lands the surface stands up in a soft mound (Mohammad picked C, "mound", 4 Dec): MOUND figure units high at a fast bleed
 *  (half that at an ooze), a gaussian MOUND_HALF wide, eased with the bleed's ripples. The stream ends in its crest (bleed.ts),
 *  and a pale foam skin lies on the crest, FOAM_HALF wide. One height for the shader and the stream. */
export const MOUND = 7, MOUND_HALF = 14, FOAM_HALF = 17, FOAM_K = 0.7;
export const moundHeight = (flow: number, ease: number): number => MOUND * (0.5 + 0.5 * flow) * clamp01(ease);
/** The stream runs inside the stomach, behind its front wall (lumen.ts streamZ), and the wall's wash lies over it as it lies over the pool. So the
 *  stream shows through, the wash is opened along the stream's own silhouette
 *  (its RUN_POINTS rings, each with its radius: jet.ts RUN): WINDOW_PAD figure units past the stream (its ink), WINDOW_SOFT of soft edge, WINDOW_K of
  *  the wash taken away at full. Seen through the wall, never in front of it. */
export const RUN_POINTS = TUBE_RINGS, WINDOW_PAD = 1.5, WINDOW_SOFT = 1.5, WINDOW_K = 0.88;
/** How much taller the waterline's ripples stand (they ran 1.6 of the flow; with the mound 2.24, mock C's 1.4x). */
export const RIPPLE_AMP = 2.24;

/** The ripples' wavelength along the surface, in figure units (organ-shader.ts: 24), and how fast they run out (cycles a second). */
export const RIPPLE_LAMBDA = 24, RIPPLE_HZ = 0.9;
/** How much darker the deepest blood is than its surface (organ-shader.ts, the same number): a little, so the pool reads as the jet's own colour, not a maroon. */
export const DEPTH_DARK = 0.12;
/** The cel bands the blood is lit in, below the surface: the bleeding jet's own (bleed.ts: `bands: 3`), so the pool and the stream are one material. */
export const POOL_BANDS = 3;
const smoothstep = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The pool's part of the organ fragment shader (organ-shader.ts, the `poolA.z > 0.004` block), in JS, line for line: the node render (scripts/pool-render.mjs) and the tests run this, so what is judged
 *  without a GPU is the shader's own arithmetic. `fill` the wash so far, `layer` the organ layer's opacity; `dU` figure units below the surface (negative above), `lobe` the jet's landing (0..1),
 *  `aa` the edge's width floor (1.5). Returns the colour and the opacity it lies on the page at (blood is nearly opaque below the surface). */
export function poolShade(fill: readonly number[], layer: number, p: { dU: number; dxU?: number; ripple?: number; phase?: number; lobe: number; amount: number; flow: number; delta: readonly number[]; light: readonly number[]; dark?: readonly number[]; aa?: number;
  /** the blood as the jet is drawn: its colour, its shade and the lit share (0..1) of the world light's bands at the pixel; absent, the pool is the wash moved by `delta` */
  cel?: { blood: readonly number[]; shade: readonly number[]; b: number } }): { fill: number[]; layer: number } {
  const aa = Math.max(p.aa ?? 1.5, 1.5), dx = p.dxU ?? 0, ad = Math.abs(dx);
  const env = (1 - Math.exp(-ad / 4)) * Math.exp(-ad / 70), th = 2 * Math.PI * ad / RIPPLE_LAMBDA - (p.phase ?? 0), amp = (p.ripple ?? 0) * (0.5 + 0.5 * p.flow) * RIPPLE_AMP;
  // the mound at the landing lifts the surface (the shader's `mound`, one height with the stream's end: moundHeight)
  const mound = p.cel ? moundHeight(p.flow, p.ripple ?? 0) * Math.exp(-Math.pow(dx / MOUND_HALF, 2)) : 0;
  const slope = amp * env * Math.cos(th) * (2 * Math.PI / RIPPLE_LAMBDA) * Math.sign(dx), dU = p.dU - amp * env * Math.sin(th) + mound;
  const body = smoothstep(-aa, aa, dU);
  const wet = smoothstep(-3.5, -aa, dU) * (1 - body);
  // (with the cel the shader's wash is the film only, and the film goes with the pool's strength: it never stops as a line past the fade; without it the wash moves by the pool as before)
  const out = fill.map((v, i) => v + p.delta[i]! * (p.cel ? 0.25 * wet * clamp01(p.amount) : body + 0.25 * wet));
  const dark = 1 - DEPTH_DARK * smoothstep(0, 90, dU) * body * p.amount;
  const skin = (1 - smoothstep(0, 6, dU)) * smoothstep(-0.5, 2, dU);
  const foam = p.cel ? Math.exp(-Math.pow(dx / FOAM_HALF, 2)) * (1 - smoothstep(3, 9, dU)) * smoothstep(-1, 1.5, dU) * FOAM_K * clamp01(p.ripple ?? 0) : 0;
  const k = clamp01((0.07 + p.flow * p.lobe * 0.12) * skin * p.amount + foam * p.amount);
  const lit = out.map((v, i) => v * dark + (p.light[i]! - v * dark) * k);
  const band = (1 - smoothstep(0, 9, dU)) * smoothstep(-1.5, 1, dU), rk = Math.min(0.2, Math.abs(slope) * 0.5) * band * p.amount, tone = slope > 0 ? p.light : (p.dark ?? p.light.map(() => 0));
  const lay = layer + (1 - layer) * body * p.amount, washed = lit.map((v, i) => v + (tone[i]! - v) * rk);
  if (!p.cel) return { fill: washed, layer: lay };
  // (the shader's end: below the surface the blood replaces the wash, a cel of shade to colour, deepened, with the surface's light skin and the ripples' crests laid on it)
  const c = p.cel, deep = 1 - DEPTH_DARK * smoothstep(0, 90, dU) * body * p.amount;
  const cel = c.shade.map((s, i) => (s + (c.blood[i]! - s) * c.b) * deep).map((v, i) => v + (p.light[i]! - v) * k).map((v, i) => v + (tone[i]! - v) * rk);
  const mine = body * p.amount;
  return { fill: washed.map((v, i) => v + (cel[i]! - v) * mine), layer: lay };
}
