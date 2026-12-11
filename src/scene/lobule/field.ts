// The neighbouring lobules, out of focus as 2D shows them (lobule-zoom-field.js, field-gl.js, tile-gl.js; atlas-look-plan.md §5.2). 2D's own field tile
// (drawTile, copied by the retired copy script: a repeat two lobules wide and two high, each lobule warmer toward its central vein, faint sinusoids,
// soft septa, a triad at each corner) is painted once per look and tissue state, blurred as 2D's quiet copy is (blurWrapped, its Gaussian of
// neighbourBlur(R)), and repeated on one flat plane under the lobule. A shader then does what 2D's field pass does at rest in the lobule view:
// drains it (saturation 0.45), lays the page's colour over it (0.42, then NEIGHBOUR_FLAT), fades it into the page from 1.1 R of the lobule in focus
// (FADE_MID halfway, never more than EDGE_FADE at any screen corner) and softens it with distance (fieldDof's mip bias). One draw, no dither of its own: its alpha is scaled by the lobule's ground fade (one-fade.ts).
// The page shows through where it fades (the clear colour is the page's), so on the dive in it never stands as an opaque square inside the liver.
import { ORDER } from '../compositor.ts';
import { geometryFilled } from '../geometry-filled.ts';
import { CEL_TISSUE_GLSL, FIELD_EDGE_PER_MIP } from './cel.ts';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import {
  CustomBlending, Group, Matrix4, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, Quaternion, Vector3, WebGLRenderTarget, type Camera, type Material, type Object3D, type WebGLRenderer,
} from 'three';
import { CanvasTexture, Color, LinearSRGBColorSpace, Mesh, PlaneGeometry, RepeatWrapping, LinearFilter, Texture, DataTexture, LinearMipmapLinearFilter, ShaderMaterial, Vector2 } from 'three';
import { makeDrawTile } from './from2d/field-tile.generated.js';
import { useTokens } from './from2d/lobule-paint.generated.js';
import { EDGE_FADE, FADE_MID, FADE_SPAN, NEIGHBOUR_FLAT, blurWrapped, neighbourBlur, surroundGrade } from './from2d/lobule-look.generated.js';
import { LOBULE_R } from './shots.ts';
import { LOB_WARP_GLSL, VORONOI_RING, voronoiCells, type UnitShape, type VoronoiCell } from './geometry.ts';
import { PLATE_BOX, PLATE_Z, blankTexture, type LobClipUniforms } from './plate.ts';
import { GROW_H, TAU_LO } from './growth.ts';
import { PX_PER_R, TRACT_REACH_PX, tractRadiusPx, tractSoftPx } from './collagen-edge.ts';
import { hexOf, lookColours, type RGB } from './lz-colours.ts';
import { triPalette } from './trichrome.ts';
import { retPalette } from './trichrome.ts';
import { stainSuffix, stainVessels, hnePalette, type StainKind, type StainWeights } from './trichrome.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';

/** The tile's lobule radius in pixels (2D's FIELD_RS step that a lobule on an iPad's screen uses). */
export const FIELD_TILE_R = 160;
/** How long a tile that lands while the neighbours are on screen takes to come in (ms): black is never shown, and nothing pops in. */
export const FIELD_IN_MS = 350;
/** The field's half side, in lobule radii: past every screen through the whole dive, from where the body begins to dissolve (the camera DIVE_OUT from the liver's point, about 950 lobule radii away)
 *  to the landing, so the liver's inside is lobules to every edge however far out the camera is (a single quad: the tile repeats, its mips keep the far ones calm). */
export const FIELD_HALF = 900;
/** The dive's breadth (0 at the lobule's framing, 1 from FIELD_WIDE_FAR of it out): how far the field reaches past the lobule in focus. At the framing it fades into the page from 1.1 of the lobule's
 *  radius as 2D's does; as the camera draws back it reaches the screen's edges, so from afar the liver's inside is hex lobules everywhere, never a patch on an empty page (Mohammad, 20 Nov 2026). */
export const FIELD_WIDE_NEAR = 1.15, FIELD_WIDE_FAR = 3;
export function fieldWide(d: number, rest: number): number {
  if (!(rest > 0) || !Number.isFinite(d)) return 0;
  const t = Math.min(1, Math.max(0, Math.log(d / (rest * FIELD_WIDE_NEAR)) / Math.log(FIELD_WIDE_FAR / FIELD_WIDE_NEAR)));
  return t * t * (3 - 2 * t);
}
export const FIELD_Z = PLATE_Z - 0.1;
/** Plan 31 part C: the lobule's own six corners (lobule radii, the tile's lattice: a flat-topped hexagon) and the tract's full radius there (the cuff's outer edge at growth 1). The neighbour plates' rounded corners reach into these
 *  discs and showed through the tract's reveal as a stippled wedge with straight edges; inside them the field draws only its gap tone, so a home tract always lies on one ground. */
export const HOME_CORNERS: readonly [number, number][] = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)] as [number, number]);
export const HOME_TRACT_R = TRACT_REACH_PX / PX_PER_R;   // (how far the tract's painted bundles and collar reach, collagen-edge.ts: Plan 49c, the tract has no disc and no clip any more)
/** The plates give way entirely inside HOME_TRACT_R and ease back to the tile from there out to this many times it (outside the cuff, so nothing of the tract's reveal lies on the ease). */
export const HOME_EASE = 1.25;
/** Plan 31c: the cleared disc follows the tract collagen that is drawn (growth.ts front: the cream reaches tau p + GROW_H; the tract of radius rt (0.8 + 0.9 g) reaches r at g = (r / rt - 0.8) / 0.9), so with no tract collagen (Healthy, p = 0) there is nothing to clear and the field is untouched.
 *  At p = 1 it is HOME_TRACT_R, the cuff's full edge. */
export const homeRadius = (p: number): number => Math.min(HOME_TRACT_R, (tractRadiusPx(Math.min(1, Math.max(0, p) + GROW_H)) + tractSoftPx(Math.min(1, Math.max(0, p) + GROW_H))) / PX_PER_R);
/** 0 with no tract collagen, 1 once the first of it is whole (growth.ts: the earliest arrival is TAU_LO, whole at TAU_LO + GROW_H = 0.135). A ramp that wide moves no pixel more than 0.08 in a frame at GROW_RATE (1.5 / 0.135 x 0.35 / 60 = 0.065); a 0.02 ramp moved it 0.43. */
export const HOME_ON = TAU_LO + GROW_H;
export const homeK = (p: number): number => { const x = Math.min(1, Math.max(0, p / HOME_ON)); return x * x * (3 - 2 * x); };
/** The share of the neighbours' plates the shader keeps at r lobule radii from a home corner (the shader's own rule, in JS for the gate): 0 inside the tract disc, 1 from HOME_EASE times it. */
export const plateShare = (r: number, p = 1): number => { const R = homeRadius(p), x = Math.min(1, Math.max(0, (r - R) / (R * (HOME_EASE - 1)))); return 1 - homeK(p) * (1 - x * x * (3 - 2 * x)); };

/** The field's state as 2D quantizes it (lobule-zoom-field.js fsQ: eighths, with a little hysteresis so a value on a step does not flip tiles). */
export interface FieldState { su: number; pre: number; post: number; sin: number; cong: number }
export function fieldQuantizer(): (s: { septU: number; fibPre: number; fibPost: number; fibSin: number; congU: number }) => FieldState {
  const last: Partial<Record<keyof FieldState, number>> = {};
  const q = (k: keyof FieldState, x: number) => { const v = x || 0, o = last[k]; return o !== undefined && Math.abs(v - o) < 0.09 ? o : (last[k] = Math.round(v * 8) / 8); };
  return (m) => ({ su: q('su', m.septU), pre: q('pre', m.fibPre), post: q('post', m.fibPost), sin: q('sin', m.fibSin), cong: q('cong', m.congU) });
}
export const fieldKey = (s: FieldState, look: LookId, stain: StainKind | boolean | null = null): string =>
  `${look}|${s.su},${s.pre},${s.post},${s.sin},${s.cong}${stainOf(stain) ? `|${stainSuffix(stainOf(stain))}` : ''}`;
const stainOf = (s: StainKind | boolean | null): StainKind | null => (s === true ? 'trichrome' : s === false ? null : s);

/** The tile is painted and then read back (getImageData, for the blur): a canvas that is read back is kept in main memory.
 *  On a GPU canvas every read stalls the GPU (the console's "GPU stall due to ReadPixels"). */
const READ_BACK: CanvasRenderingContext2DSettings = { willReadFrequently: true };

/** Paints 2D's tile for a look and state into a canvas made by mk(w, h) (null in node: the tile's size is still worked out). Returns the canvas. */
/** A canvas the tile is painted on: the page's, or an OffscreenCanvas in the field worker. */
export interface TileCanvas { width: number; height: number; getContext(id: '2d', o?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null }
export function paintFieldTile<C extends TileCanvas>(
  look: LookId, fs: FieldState, mk: (w: number, h: number) => C | null, R = FIELD_TILE_R, stain: StainKind | boolean | null = null,
): { cv: C | null; tw: number; th: number; pixels: ImageData | null } {
  const kind = stainOf(stain), L = lookColours(look), T = kind === 'trichrome' ? triPalette(L.dark) : null, Rt = kind === 'reticulin' ? retPalette() : null;
  const Hn = kind === 'hne' ? hnePalette() : null;
  useTokens((n: string, a?: number | string) => L.tk(n, a));   // (the bands' fibroblast nuclei read --lz-shade through the painter's own reader)
  let cv: C | null = null;
  const drawTile = makeDrawTile({
    tk: (n: string, a?: number | string) => L.tk(n, a),
    // (the Trichrome stain: the tile's collagen tract in the stain's blue; its plates and bands below in the stain's pink and pale blue)
    // (the Reticulin: the collagen pale mauve-grey, the cords pale pink, the strokes between them the blurred black lattice, reticulin.ts)
    cssRGB01: (n: string) => (n !== '--lz-septum' ? L.rgb01(n) : T ? T.collagen : Rt ? Rt.collM : Hn ? Hn.collD : L.rgb01(n)),
    recordPaint: (w: number, h: number, paint: (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void) => {
      cv = mk(w, h);
      const ctx = cv?.getContext('2d', READ_BACK);
      if (ctx) paint(ctx);
      return cv;
    },
  });
  const t: { R: number; tw?: number; th?: number } = { R };
  const cell = T ? hexOf(T.cyto1) : Rt ? hexOf(Rt.cyto1) : Hn ? hexOf(Hn.cyto1) : L.text('--og-field-1') || L.text('--og-liver-1');
  // (the gap is the tile's ground: the plates' centre gradient, the sinusoid strokes and the soft border bands. It is never collagen:
  // the Trichrome's loose-collagen blue belongs to the fibrous bands, tracts and cuffs (COLa), drawn only with scar; as the gap it lit
  // every central vein and border of a healthy liver blue. Disse's pale pink, as the plate's own gap, triPlateRgb)
  const gap = T ? hexOf(T.disse) : Rt ? hexOf(Rt.fieldGap) : Hn ? hexOf(Hn.fieldGap) : L.text('--og-field-2') || L.text('--og-liver-2');
  // (the vessels wear what the lobule in focus wears under the stain: their live colours, or under silver the pale empty lumen, stainVessels; Mohammad, 1 Dec: the blue central vein)
  const V = stainVessels(kind, { cv: L.text('--vein-systemic'), pv: L.text('--vein-portal'), art: L.text('--artery'), duct: L.text('--bile-duct') });
  drawTile(t, { cell, gap, cvc: V.cv, pvc: V.pv, art: V.art, duct: V.duct, dark: L.dark, fs });
  // 2D's quiet copy's blur (a Gaussian of neighbourBlur(R) tile pixels, wrapping round the repeat so it shows no seam)
  const c = cv as C | null;
  const ctx = c?.getContext('2d', READ_BACK);   // (the same context: the attributes of the first getContext call stand)
  let pixels: ImageData | null = null;
  if (c && ctx) {
    const img = ctx.getImageData(0, 0, c.width, c.height);
    img.data.set(blurWrapped(img.data, c.width, c.height, neighbourBlur(R)));
    ctx.putImageData(img, 0, 0);
    pixels = img;
  }
  return { cv: c, tw: t.tw ?? 0, th: t.th ?? 0, pixels };
}

/** One texel that is "never" in every channel (arrival time 255): before the plate's times are in, no tract collagen has arrived anywhere. */
const neverTexture = (): Texture => { const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
/** How much of the labels' ink the Voronoi cells' outline takes over the cell (quiet: the lobule in focus keeps the one strong line, its unit's). */
export const CELL_LINE_K = 0.4;
/** The field's vertex shader; `voronoi` is the Voronoi cells' (voronoiField): each corner carries the place in the regular lattice its tissue is read from (aReg), eased in by uVor. */
const fieldVs = (voronoi: boolean): string => /* glsl */ `
varying vec2 vLob;
varying vec2 vReal;
varying vec4 vClip;
varying vec4 vCen;
varying vec4 vEdge;
varying float vAspect;
varying float vCellE;   // (1 at a Voronoi cell's vein, 0 on its edge: the cell's outline; 1 on the regular lattice, which has none)
${voronoi ? 'attribute vec2 aReg;\nattribute float aEdge;\nuniform float uVor;' : ''}
void main() {
  vCellE = ${voronoi ? 'aEdge' : '1.0'};
  vReal = vec2(position.x, -position.y) / ${LOBULE_R.toFixed(4)};
  vLob = ${voronoi ? 'mix(vReal, aReg, uVor)' : 'vReal'};
  mat4 pvm = projectionMatrix * modelViewMatrix;
  // (the lobule in focus: its centre and a point on its rim, where the camera sees them; the fade and the blur are measured on the screen, as in 2D)
  vCen = pvm * vec4(0.0, 0.0, ${(-FIELD_Z).toFixed(4)}, 1.0);
  vEdge = pvm * vec4(${LOBULE_R.toFixed(4)}, 0.0, ${(-FIELD_Z).toFixed(4)}, 1.0);
  vAspect = abs(projectionMatrix[1][1] / projectionMatrix[0][0]);
  vClip = pvm * vec4(position, 1.0);
  gl_Position = vClip;
}`;
export const LOBULE_FIELD_VS = fieldVs(false);
export const LOBULE_FIELD_VORONOI_VS = fieldVs(true);
export const LOBULE_FIELD_FS = /* glsl */ `
${CEL_TISSUE_GLSL}
uniform sampler2D tile;
uniform sampler2D tileB;   // the tile the Trichrome stain is crossfading from (the same one when none is)
uniform float uXf;         // how much of tileB shows (the stain's change still to go, setStain)
uniform float uTri;        // the stain, 0 to 1 (eased): the quiet copy keeps its colour, it is not drained
uniform vec3 bg;
uniform vec2 grey;
uniform vec3 gapCol;   // the tile's gap tone (--og-liver-2), what lies between its plates
uniform vec2 homeC[6];   // this lobule's six corners (lobule radii): the Voronoi lobule's warped ones (setWarp)
${LOB_WARP_GLSL}
uniform float homeR;   // the radius of the tract's drawn collagen there, cuff swell included (lobule radii, homeRadius)
uniform float homeK;   // 0 with no tract collagen: nothing is cleared (Healthy is untouched)
uniform sampler2D homeT;   // the collagen's arrival times (collagen-tau.ts; G the tracts'): the clear lies only where the collagen has been drawn
uniform float homeP;   // the tracts' eased growth (the plate shader's uP.y)
uniform float ready;
uniform float wide;   // the dive's breadth (fieldWide): 0 at the lobule's framing (the field fades into the page past the lobule), 1 from afar (lobules to every edge of the screen)
uniform float fade;   // the dive's one dissolve of the lobule going under the sinusoid (lobule3d.ts: 1 whole, 0 gone), the same value every tile, tube and mark of the lobule is dropping pixels at
uniform float soft;   // the dive's focus (camera/dive.ts fieldSoft): 1 as the camera comes in, the neighbours out of focus; 0 once it has landed
// the Voronoi cells are drawn over the lattice out to VORONOI_RING (voronoiField): this plate leaves that place to them (1, from the moment they are built), or draws it (0, before)
uniform float uVorIn;
varying vec2 vLob;
varying vec2 vReal;
varying vec4 vClip;
varying vec4 vCen;
varying vec4 vEdge;
varying float vAspect;
varying float vCellE;
uniform float uCellK;   // the Voronoi cells' outline, eased in with the cells (their uVor; 0 on the regular field)
uniform vec3 cellInk;   // the labels' ink of the look
uniform float uDpr;
float fadeAt(float d, float r0, float r1) {
  float s = clamp((d - r0) / max(1e-6, r1 - r0), 0.0, 1.0);
  return s < 0.5 ? ${FADE_MID.toFixed(4)} * s * 2.0 : ${FADE_MID.toFixed(4)} + ${(1 - FADE_MID).toFixed(4)} * (s - 0.5) * 2.0;
}
void main() {
  // (the cell's edge in device px, a derivative: read first)
  float cellPx = vCellE / max(fwidth(vCellE), 1e-6);
  // the screen in units of its half height, centred: corners at (+-aspect, +-1)
  vec2 sc = vec2(vAspect, 1.0);
  vec2 p = vClip.xy / vClip.w * sc, c = vCen.xy / vCen.w * sc, e = vEdge.xy / vEdge.w * sc;
  float rd = max(1e-4, length(e - c)), d = length(p - c);
  // depth of field (lobule-look.js fieldDof at rest): sharp to 2.4 rd, 1.6 mip levels softer by 10 rd (or 0.6 of the diagonal)
  float diag = 2.0 * length(sc), r0d = rd * 2.4, r1d = max(r0d + 1e-3, min(rd * 10.0, diag * 0.6));
  float bias = mix(1.6 * smoothstep(r0d, r1d, d), 0.0, wide) + 4.0 * soft * (1.0 - 0.6 * wide);   // (from afar the mips alone keep the far tiles calm: the hexes read as a pattern, then blur, then resolve as the camera lands)
  vec2 uv = vec2(vLob.x / 6.0, vLob.y / 3.4641016151377544);
  vec3 col = mix(texture2D(tile, uv, bias).rgb, texture2D(tileB, uv, bias).rgb, uXf);
  vec3 colB = mix(texture2D(tile, uv, bias + 3.0).rgb, texture2D(tileB, uv, bias + 3.0).rgb, uXf);
  // (a home tract lies on one ground: inside its full disc the neighbours' plates give way to the gap tone, eased back in over the next quarter of its radius, so no stippled wedge shows through the tract's reveal)
  float home = 0.0;
  for (int i = 0; i < 6; i++) home = max(home, 1.0 - smoothstep(homeR, homeR * ${HOME_EASE.toFixed(4)}, length(vReal - homeC[i])));
  // (Mohammad, 30 Nov, "glitch at the portal tracts that circle": the whole disc was cleared as soon as the first strands grew,
  // so a dark disc showed round a few strands. The clear now lies only where the tract's collagen has arrived, the plate
  // shader's own front, in the same arrival times)
  vec2 hq = lobUnwarp(vReal);   // (the plate's arrival times are drawn on the regular lobule)
  float tT = texture2D(homeT, vec2(0.5 + hq.x / ${(2 * PLATE_BOX).toFixed(4)}, 0.5 - hq.y / ${(2 * PLATE_BOX).toFixed(4)})).g * (255.0 / 254.0);
  float tCov = tT > 0.995 ? 0.0 : smoothstep(tT - ${GROW_H.toFixed(3)}, tT + ${GROW_H.toFixed(3)}, homeP);
  home *= homeK * tCov;
  col = mix(col, gapCol, home); colB = mix(colB, gapCol, home);
  // the neighbours in the same three flat tones as the lobule (cel.ts), about their own local lightness; the blur they are drawn at softens the edge, and they carry no ink: they stay quiet
  float lbN = celLight(colB);
  float dvN = (celLight(col) - lbN) / max(lbN, 0.08);
  col = celTissue(col, lbN, max(fwidth(dvN) * CEL_EDGE_HALF, 1e-3) + ${FIELD_EDGE_PER_MIP.toFixed(4)} * bias);
  // the quiet copy (tile-gl.js): toward its luma by 0.45, the page's colour over it at 0.42, then NEIGHBOUR_FLAT more
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, vec3(l), 0.45 * (1.0 - uTri));
  col = mix(col, bg, 0.42);
  col = mix(col, bg, ${NEIGHBOUR_FLAT.toFixed(4)});
  // the Voronoi cells' outline (his pick 8 Dec, "Vague neighbour cells": "outlined and blurred"): one crisp line on each cell's edge, about a CSS px, in the labels' ink, quiet,
  // over the blurred tissue, so each cell reads as a clean cell however soft its inside is
  col = mix(col, cellInk, ${CELL_LINE_K.toFixed(3)} * uCellK * (1.0 - smoothstep(0.5 * uDpr, 1.2 * uDpr, cellPx)));
  // grey as the anatomy's liver is in a lens other than Pressure (surroundGrade)
  col = mix(bg, mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, grey.x), grey.y);
  // the fade into the page: clear inside 1.1 rd, the ramp stretched so no screen corner is more than EDGE_FADE faded (fadeOuter)
  float r0 = rd * 1.1;
  float reach = 0.0;
  for (int i = 0; i < 4; i++) { vec2 k = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * sc; reach = max(reach, length(k - c)); }
  float s = ${(EDGE_FADE / (2 * FADE_MID)).toFixed(6)};
  float r1 = max(r0 * ${FADE_SPAN.toFixed(6)}, r0 + max(0.0, reach - r0) / s);
  // (the fade is laid as transparency over the page, which is the same picture at rest, where the page is all there is behind it; on the way in, while the
  // body still shows, the field comes in as the lobule grows on screen, as 2D's dive field does, instead of standing as a square in the liver)
  float a = mix((1.0 - fadeAt(d, r0, r1)) * smoothstep(0.05, 0.25, rd), 1.0, wide) * ready;
  // (the lattice's ring of this point: the Voronoi cells' outer edge is the lattice's own, so the two plates meet on it)
  float aq = vReal.x / 1.5, ar = vReal.y / 1.7320508 - aq * 0.5;
  vec3 ac = vec3(aq, ar, -aq - ar), arc = floor(ac + 0.5), ad = abs(arc - ac);
  if (ad.x > ad.y && ad.x > ad.z) arc.x = -arc.y - arc.z; else if (ad.y > ad.z) arc.y = -arc.x - arc.z;
  float ring = (abs(arc.x) + abs(arc.y) + abs(arc.x + arc.y)) * 0.5;
  a *= 1.0 - uVorIn * step(ring, ${VORONOI_RING}.5);
  gl_FragColor = vec4(col, a * fade);   // (the neighbours' plate is the lobule's too: it goes with the tiles and the vessels, never before or after them)
}`;

// ---- the field worker's page side (field-worker.ts) ----
// The tile is painted, read back and blurred in a worker: on the page it was one block of the frame every time the state moved a step (iPhone ?perf at e8291866, frame #1782: "micro flat
// lobule and sinusoid" 48 ms on the FibroScan, a new patient's state). Its bytes come back moved, not copied. Without a worker (node, an old browser, a failed one) the page paints as before.
/** One tile to paint. */
export interface FieldAsk { id: number; look: LookId; fs: FieldState; stain: StainKind | null }
/** The worker's answer: the blurred tile's bytes (straight alpha, top row first, as a canvas reads back), or what went wrong. */
export interface FieldReply { id: number; w?: number; h?: number; data?: Uint8ClampedArray; error?: string }
export interface FieldWorkerLike { onmessage: ((e: MessageEvent<FieldReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }
/** The tile as the page holds it from the worker. */
export interface TileBytes { width: number; height: number; data: Uint8Array }
export class FieldClient {
  private readonly make: () => FieldWorkerLike;
  private dead: boolean;
  private w: FieldWorkerLike | null = null;
  private id = 0;
  private pending: { id: number; done: (t: TileBytes | null) => void; ask: Omit<FieldAsk, 'id'>; retried: boolean } | null = null;
  /** `make` makes the worker (a test's stand-in); left out, the real field worker, where the browser has one with an OffscreenCanvas. */
  constructor(make?: () => FieldWorkerLike) {
    this.make = make ?? (() => new Worker(new URL('./field-worker.ts', import.meta.url), { type: 'module' }));
    this.dead = make ? false : typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';
  }
  get available(): boolean { return !this.dead; }
  /** Paints one tile; only the newest ask is answered (an older one still in flight is dropped when it lands). `done` gets null when the worker cannot paint (the caller paints itself). */
  ask(a: Omit<FieldAsk, 'id'>, done: (t: TileBytes | null) => void): void {
    if (this.dead) { done(null); return; }
    try {
      if (!this.w) {
        const w = this.w = this.make();
        w.onmessage = (e) => this.reply(e.data);
        w.onerror = () => { this.dead = true; const p = this.pending; this.pending = null; p?.done(null); };
      }
      this.pending = { id: ++this.id, done, ask: a, retried: false };
      this.w.postMessage({ ...a, id: this.id });
    } catch { this.dead = true; this.pending = null; done(null); }
  }
  private reply(d: FieldReply): void {
    const p = this.pending;
    if (!p || d.id !== p.id) return;
    if (!d.data || !d.w || !d.h) {
      // (a painting that failed is asked once more; a second failure ends the worker's use and the page paints for itself)
      if (!p.retried && this.w) { p.retried = true; try { this.w.postMessage({ ...p.ask, id: p.id }); return; } catch { /* (gone: the failure stands) */ } }
      this.pending = null; this.dead = true; p.done(null); return;
    }
    this.pending = null;
    p.done({ width: d.w, height: d.h, data: new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.byteLength) });
  }
  dispose(): void { this.w?.terminate(); this.w = null; this.pending = null; }
}

// ---- the Voronoi cells (docs/approved/lobule-units.md; his pick 8 Dec 2026: "Vague neighbour cells") --------------------------------------------------------------------
// Each cell (geometry.ts voronoiCells) is laid with the regular field's tissue of the lattice lobule it stands for: every side of the cell, from its vein to the side's two corners,
// takes one of that lobule's six sixths, cut at the side's middle into two halves, each laid flat onto its half of the sixth. So a cell's vein is a vein of the field, its corners are
// portal tracts and its borders the field's septa. A cell of six sides takes the six sixths in turn; one of seven or more takes one sixth folded back on itself at its middle for each
// side over six (the halves mirror, so nothing breaks at a seam); one of five or fewer goes round and back. The lobule in focus and its own corners are the lattice's (geometry.ts).
/** How long the field takes to become the Voronoi cells, and back (ms). */
export const VORONOI_MS = 600;
/** The lobule's places a cell of n sides walks, as half-sixth steps from corner 0 (even: a corner, odd: the middle of a side), n sides giving 2n + 1 places. */
export function voronoiWalk(n: number): number[] {
  const steps: number[] = [];
  if (n >= 6) {
    const folds = new Set<number>();
    for (let i = 0; i < n - 6; i++) folds.add(Math.floor(((i + 0.5) * n) / (n - 6)));
    for (let j = 0; j < n; j++) steps.push(1, folds.has(j) ? -1 : 1);
  } else {
    const k = Math.floor((n - 1) / 2);
    for (let j = 0; j < k; j++) steps.push(1, 1);
    steps.push(1, -1);
    for (let j = 0; j < k; j++) steps.push(-1, -1);
    for (let j = 2 * k + 1; j < n; j++) steps.push(1, -1);
  }
  const at = [0];
  for (const h of steps) at.push(at[at.length - 1]! + h);
  return at;
}
/** A place of the walk on a lobule of radius 1 about its vein (plate units, y down): a corner, or the middle of the side after it. */
export function walkPoint(h: number): [number, number] {
  const c = (k: number): [number, number] => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)];
  const k = Math.floor(h / 2);
  if (((h % 2) + 2) % 2 === 0) return c(k);
  const a = c(k), b = c(k + 1);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
/** The corner of a cell its walk begins at: the one whose way from the vein is nearest the lattice's corner 0, so a hexagon on the lattice is laid as it is. */
function walkStart(c: VoronoiCell): number {
  let best = 0, bd = -Infinity;
  c.poly.forEach((p, i) => { const d = (p[0] - c.vein[0]) / Math.hypot(p[0] - c.vein[0], p[1] - c.vein[1]); if (d > bd) { bd = d; best = i; } });
  return best;
}
/** The Voronoi cells' mesh: per corner, its place (`position`, the lobule group's frame) and the regular field's place its tissue is read from (`aReg`, plate units). Each triangle
 *  is wound to face the camera (the plate's y runs down, the group's up: the winding is checked in the group's frame). */
/** The Voronoi cells' share (uVor) and their outline's (uCellK): one value, so the outline comes and goes with the cells. */
const vorK = () => { const u = { value: 0 }; return { uVor: u, uCellK: u }; };
export function voronoiField(cells: readonly VoronoiCell[] = voronoiCells()): BufferGeometry {
  const pos: number[] = [], reg: number[] = [], edge: number[] = [];
  // (the vein carries 1 and the cell's corners 0, so the edge's distance runs across each triangle: the outline)
  const put = (p: readonly number[], q: readonly number[]) => { pos.push(p[0]! * LOBULE_R, -p[1]! * LOBULE_R, 0); reg.push(q[0]!, q[1]!); edge.push(p === veinNow ? 1 : 0); };
  let veinNow: readonly number[] = [];
  const tri = (a: readonly number[], qa: readonly number[], b: readonly number[], qb: readonly number[], c: readonly number[], qc: readonly number[]) => {
    // (the signed area in the group's frame, y up: positive faces +z, toward the camera)
    const area = (b[0]! - a[0]!) * -(c[1]! - a[1]!) - -(b[1]! - a[1]!) * (c[0]! - a[0]!);
    if (area > 0) { put(a, qa); put(b, qb); put(c, qc); } else { put(a, qa); put(c, qc); put(b, qb); }
  };
  for (const c of cells) {
    veinNow = c.vein;
    const n = c.poly.length, s0 = walkStart(c), walk = voronoiWalk(n), at = (h: number): [number, number] => { const w = walkPoint(h); return [c.site[0] + w[0], c.site[1] + w[1]]; };
    for (let j = 0; j < n; j++) {
      const a = c.poly[(s0 + j) % n]!, b = c.poly[(s0 + j + 1) % n]!, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const qa = at(walk[2 * j]!), qm = at(walk[2 * j + 1]!), qb = at(walk[2 * j + 2]!);
      tri(c.vein, c.site, a, qa, m, qm);
      tri(c.vein, c.site, m, qm, b, qb);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aReg', new Float32BufferAttribute(reg, 2));
  g.setAttribute('aEdge', new Float32BufferAttribute(edge, 1));
  return g;
}

export class NeighbourField {
  readonly mesh: Mesh;
  private readonly mat: ShaderMaterial;
  private tex: Texture | null = null;
  private key = '';
  paints = 0;
  private readonly mk: (w: number, h: number) => HTMLCanvasElement | null;
  /** The worker the tile is painted in (null: on the page), and what to call when a tile it painted is laid (the Lobule asks for a frame). */
  private readonly client: FieldClient | null;
  onTile: (() => void) | null = null;
  constructor(mk: (w: number, h: number) => HTMLCanvasElement | null, client: FieldClient | null = null) {
    this.mk = mk;
    this.client = client?.available ? client : null;
    this.mat = new ShaderMaterial({ name: 'lobule field',
      vertexShader: LOBULE_FIELD_VS, fragmentShader: LOBULE_FIELD_FS,
      uniforms: { tile: { value: blankTexture() }, tileB: { value: blankTexture() }, uXf: { value: 0 }, uTri: { value: 0 }, bg: { value: new Color() }, grey: { value: new Vector2(1, 1) }, gapCol: { value: new Color() }, homeC: { value: HOME_CORNERS.map(([x, y]) => new Vector2(x, y)) }, homeR: { value: homeRadius(0) }, homeK: { value: 0 }, homeP: { value: 0 }, homeT: { value: neverTexture() }, uWarp: { value: HOME_CORNERS.map(([x, y]) => new Vector2(x, y)) }, ready: { value: 0 }, soft: { value: 0 }, wide: { value: 0 }, fade: { value: 1 }, uVorIn: { value: 0 }, uCellK: { value: 0 }, cellInk: { value: new Color() }, uDpr: { value: 2 } },
      transparent: true, depthWrite: false,
      userData: { fadeKind: 'ground' },   // (an alpha draw: it takes the lobule's ground fade from LobuleRoot, one-fade.ts)
    });
    const side = 2 * FIELD_HALF * LOBULE_R;
    this.mesh = new Mesh(new PlaneGeometry(side, side), this.mat);
    this.mesh.position.z = FIELD_Z; this.mesh.renderOrder = ORDER.lobuleField; this.mesh.name = 'lobule/field';
    // the Voronoi cells (voronoiField): the same tissue, every uniform the field's own but whether it leaves the cells' place to them
    this.vorMat = new ShaderMaterial({ name: 'lobule field voronoi', vertexShader: LOBULE_FIELD_VORONOI_VS, fragmentShader: LOBULE_FIELD_FS,
      uniforms: { ...this.mat.uniforms, uVorIn: { value: 0 }, ...vorK() }, transparent: true, depthWrite: false, userData: { fadeKind: 'ground' } });
    // (the cells' mesh is made the first time they are asked for: some 25 ms, kept off the boot)
    this.voronoi = new Mesh(new BufferGeometry(), this.vorMat);
    // (never hidden: until the cells are built their geometry is empty and draws nothing; once built they draw their place for good, at uVor 0 the lattice's own picture)
    this.voronoi.position.z = FIELD_Z; this.voronoi.renderOrder = ORDER.lobuleField; this.voronoi.name = 'lobule/field-voronoi';
  }
  /** The Voronoi cells round the lobule in focus (Show > Lobule drawn as > Voronoi; docs/approved/lobule-units.md): blurred as the field is, each cell's tissue the regular
   *  field's, laid into it (voronoiField). Shown only while the Voronoi lobule is drawn or easing out. */
  readonly voronoi: Mesh;
  private readonly vorMat: ShaderMaterial;
  private vorGoal = 0;
  /** The Voronoi cells' share now, 0 the regular lattice to 1 the cells (eased over VORONOI_MS). */
  get voronoiNow(): number { return this.vorMat.uniforms.uVor!.value as number; }
  /** Whether the field is drawn as Voronoi cells. */
  setVoronoi(on: boolean): void {
    this.vorGoal = on ? 1 : 0;
    if (!on || geometryFilled(this.voronoi.geometry)) return;
    this.voronoi.geometry.dispose(); this.voronoi.geometry = voronoiField();
    // (the one handoff, made at uVor 0, where the cells draw exactly the lattice's picture: from here the regular field leaves their place to them, in every unit, so nothing switches
    // when Voronoi is picked or left; the cells ease from the lattice's picture into their own and back)
    this.mat.uniforms.uVorIn!.value = 1;
  }
  get currentKey(): string { return this.key; }
  private triOn = false;
  /** The stain the tile is painted in, and whether the old tile is the other stain's (a straight switch: it crosses by the Reticulin's share, not by the amount). */
  private kind: StainKind | null = null;
  private swap = false;
  private prev: Texture | null = null;
  /** The stain's amount now, 0 to 1: the ONE eased value (lobule3d.ts stepStain), the same the cells and the collagen of the lobule in focus read, so the lobule and its neighbours go in
   *  and out together, and `w` each stain's share of it (a straight switch from one stain to another crosses by them, with the lobule in focus).
   *  The quiet copy keeps its colour as the stain comes in (uTri), and the tile painted for the other state shows as much as the stain has yet to move (uXf). */
  setStain(e: number, w?: StainWeights): void {
    const u = this.mat.uniforms;
    u.uTri!.value = e;
    if (!this.prev) { u.uXf!.value = 0; return; }
    // (how far the tile painted now has come in: by the stain's amount when a stain goes on or off, by its own weight in a straight switch between two stains)
    const done = this.swap ? (w && this.kind ? w[this.kind] : 1) : this.triOn ? e : 1 - e;
    u.uXf!.value = 1 - done;
    if (done >= 1) { this.prev.dispose(); this.prev = null; this.swap = false; u.uXf!.value = 0; u.tileB!.value = u.tile!.value; }
  }

  /** The tile for a look and state (painted only when either changed). */
  want(look: LookId, fs: FieldState, stain: StainKind | boolean | null = null): boolean {
    const kind = stainOf(stain), tri = kind !== null;
    const k = fieldKey(fs, look, kind);
    if (k === this.key) return false;
    const stainChanged = this.kind !== kind && this.tex !== null, swap = stainChanged && this.kind !== null && kind !== null;
    this.key = k; this.triOn = tri; this.kind = kind;
    const L = lookColours(look), bg: RGB = L.text('--stage-bg') ? L.rgb01('--stage-bg') : L.rgb01('--bg');
    (this.mat.uniforms.bg!.value as Color).setRGB(bg[0], bg[1], bg[2]);
    (this.mat.uniforms.cellInk!.value as Color).setHex(parseInt(LOOKS[look].text.slice(1), 16), LinearSRGBColorSpace);
    const gp = L.rgb01(L.text('--og-field-2') ? '--og-field-2' : '--og-liver-2'); (this.mat.uniforms.gapCol!.value as Color).setRGB(gp[0], gp[1], gp[2]);
    this.paints++;
    if (this.client) {
      // (painted in the worker and laid when it lands: the tile shown stays until then, as a painting on the page also held it, only off this thread)
      this.client.ask({ look, fs, stain: kind }, (t) => {
        if (this.key !== k) return;
        if (t) this.lay(t, stainChanged, swap); else this.layCanvas(look, fs, kind, stainChanged, swap);
        this.onTile?.();
      });
      return true;
    }
    this.layCanvas(look, fs, kind, stainChanged, swap);
    return true;
  }
  /** Paints the tile on the page and lays it (no worker). */
  private layCanvas(look: LookId, fs: FieldState, kind: StainKind | null, stainChanged: boolean, swap: boolean): void {
    const { cv } = paintFieldTile(look, fs, this.mk, FIELD_TILE_R, kind);
    if (cv) this.lay(cv, stainChanged, swap);
  }
  /** Lays a painted tile in: the same picture again is sent again; a new one is a new texture, crossfaded from the old by the stain's own share when the stain changed (setStain). */
  private lay(img: HTMLCanvasElement | TileBytes, stainChanged: boolean, swap: boolean): void {
    const bytes = !(typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) && 'data' in img;
    if (this.tex && this.tex.image === img) this.tex.needsUpdate = true;
    else {
      // (a change of the stain crossfades the old tile out; any other change swaps the tile as it always has)
      this.prev?.dispose(); this.prev = null;
      if (stainChanged && this.tex) {
        this.prev = this.tex; this.mat.uniforms.tileB!.value = this.prev; this.swap = swap;
        this.mat.uniforms.uXf!.value = this.triOn ? 1 : 0;   // (the old tile shows as much as the stain has yet to move, setStain)
      } else { this.tex?.dispose(); this.mat.uniforms.uXf!.value = 0; this.mat.uniforms.tileB!.value = this.mat.uniforms.tile!.value; }
      // (the worker's bytes are the canvas's own read back, top row first and straight alpha: as a DataTexture with the same settings they are the same picture)
      const t: Texture = (this.tex = bytes ? new DataTexture((img as TileBytes).data, img.width, img.height) : new CanvasTexture(img as HTMLCanvasElement));
      t.name = 'lobule field tile'; t.wrapS = t.wrapT = RepeatWrapping; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4;
      t.needsUpdate = true;
      this.mat.uniforms.tile!.value = t;
    }
    // (laid while the neighbours are on screen, the tile comes in by an ease, never a pop; laid before they were shown, in the priming, it is whole at the first shown frame)
    this.readyGoal = 1;
    if (!this.live) this.mat.uniforms.ready!.value = 1;
  }
  private readyGoal = 0;
  private live = false;
  /** Whether the neighbours are on screen (the view's setVisible). */
  setLive(on: boolean): void { this.live = on; if (!on && this.readyGoal === 1) this.mat.uniforms.ready!.value = 1; }
  /** Eases the tile in when it landed late (FIELD_IN_MS); true while it moves. */
  step(dt: number): boolean {
    // (the cells take over their place at the regular lattice's own picture, uVor 0, where the two plates draw the same: then the tissue moves into the cells, and back the same way)
    const vu = this.vorMat.uniforms.uVor!, vv = vu.value as number, vg = this.vorGoal;
    let moving = false;
    if (vv !== vg) { const k = dt / VORONOI_MS; vu.value = Math.abs(vg - vv) <= k ? vg : vv + Math.sign(vg - vv) * k; moving = true; }
    const u = this.mat.uniforms.ready!, v = u.value as number;
    if (v === this.readyGoal) return moving;
    u.value = Math.min(this.readyGoal, v + dt / FIELD_IN_MS);
    return true;
  }

  /** The surround's grey in a lens other than Pressure, k 0 (as drawn) … 1 (the lens's grey liver): 2D's surroundGrade. */
  /** The dive's focus, 0 sharp to 1 out of focus (the neighbours resolve as the camera lands). */
  setSoft(k: number): void { this.mat.uniforms.soft!.value = k; }
  /** The dive's breadth (fieldWide): 0 at the lobule's framing, 1 from afar. */
  setWide(k: number): void { this.mat.uniforms.wide!.value = k; }
  /** The lobule's dissolve under the sinusoid as this plate reads it (1 whole, 0 gone). Its only writer is LobuleFade.set (one-fade.ts): the uniform is the lobule root's own, given when the mesh is added. */
  get fadeNow(): number { return this.mat.uniforms.fade!.value as number; }
  get wideNow(): number { return this.mat.uniforms.wide!.value as number; }
  get softNow(): number { return this.mat.uniforms.soft!.value as number; }
  /** The tract collagen's eased growth now (the plate shader's uP.y): the cleared discs follow it. */
  setHome(p: number): void { this.mat.uniforms.homeR!.value = homeRadius(p); this.mat.uniforms.homeK!.value = homeK(p); this.mat.uniforms.homeP!.value = p; }
  /** The collagen's arrival times (the plate's own texture): the clear lies where the tracts have grown. */
  /** The Voronoi lobule's warp (view.ts warp): the home tracts' clear follows the corners it moves them to. */
  setWarp(w: { value: Vector2[] }): void { for (const m of [this.mat, this.vorMat]) { m.uniforms.homeC = w; m.uniforms.uWarp = w; } }
  /** The device px per CSS px the outline is drawn at (the micro parts' own, cel3d MICRO_DPR, handed in by the Lobule so the worker that paints the tile never loads the materials). */
  setDpr(d: { value: number }): void { for (const m of [this.mat, this.vorMat]) m.uniforms.uDpr = d; }
  setTau(t: Texture): void { this.mat.uniforms.homeT!.value = t; }
  setGrey(k: number): void {
    const g = surroundGrade(k) as [number, number];
    (this.mat.uniforms.grey!.value as Vector2).set(g[0], g[1]);
  }

  dispose(): void { this.prev?.dispose(); this.tex?.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); this.vorMat.dispose(); this.voronoi.geometry.dispose(); }
}

// ---- the neighbours in soft focus (docs/approved/lobule-units.md, "Soft focus", Mohammad 11 Dec 2026: "let's do it C for all") -----------------------------------------
// The lobule in focus is drawn once more, flat from straight above, into a picture of its own (twice: its body, and its portal tracts alone), and that picture is laid in every
// lobule of the lattice round it over the blurred field. What the unit in focus (Classic, Portal, Acinus) holds is laid whole and sharp, so the whole triangle or diamond is detailed,
// central veins included; outside it the copies fade and blur with their distance from the unit's edge (nothing is drawn past SOFT_REACH) into the field. Every portal tract is
// laid whole from ONE of the three lobules that share its corner (the one that sees it as its corner 0 or 3), so a tract is never three different wedges. One draw for all of it;
// the pictures are drawn again only when the lobule's picture changes (never for the flow's marks, which the copies leave out) or the zoom moves a sixth, at most every
// COPY_EVERY_MS, the body one frame and the tracts the next.
/** The lattice reach of the copies (rings of neighbours round the lobule in focus). */
export const COPY_RING = 3;
/** The copies' ease in and out (ms): they crossfade from the blurred field and between units, never pop. */
export const COPY_EASE_MS = 350;
/** The pictures are drawn again at most this often while the lobule changes (ms), and once more when it settles. */
export const COPY_EVERY_MS = 250;
/** The pictures' side in device px is the lobule's own on the screen (2 PLATE_BOX radii), within these. */
export const COPY_MIN_PX = 512, COPY_MAX_PX = 2048;
/** A zoom that changes the lobule's size on the screen by more than this share draws the pictures again (at their new size). */
export const COPY_RESCALE = 0.15;
/** Soft focus (his pick C, mocked at 370 px to a lobule radius: whole to 70 px outside the unit's edge, gone at 500, a blur of 3 px growing to 24): the distances are lobule radii
 *  outside the unit's edge, the blur is the Gaussian's sigma in lobule radii. */
export const SOFT_FULL = 0.19, SOFT_REACH = 1.35;
export const SOFT_BLUR_EDGE = 0.0081, SOFT_BLUR_FAR = 0.0568, SOFT_BLUR_EDGE_SPAN = 0.1, SOFT_BLUR_SPAN = 1.16;
/** How far a portal tract's whole picture reaches from its corner (lobule radii): the triad's vessels lie within TRIAD_D and their own radius of it. */
export const COPY_TRIAD_R = 0.2;
/** The copies' plane reaches this far from the lobule's centre (lobule radii): the farthest corner of any unit (the portal lobule's, at sqrt 3) and the soft focus's reach past it. */
export const COPY_HALF = Math.sqrt(3) + SOFT_REACH + 0.35;
const SQ3 = Math.sqrt(3);
/** The lattice (q, r) of a centre (plate units). */
export const latticeOf = (x: number, y: number): [number, number] => { const q = Math.round(x / 1.5) || 0; return [q, Math.round(y / SQ3 - q / 2) || 0]; };
/** Who lays the portal tract at corner k (0..5) of the lobule centred at c whole: the lobule that sees that corner as its corner 0 (even corners) or 3 (odd ones). */
export function tractOwner(c: readonly [number, number], k: number): [number, number] {
  const a = (k * Math.PI) / 3, v: [number, number] = [c[0] + Math.cos(a), c[1] + Math.sin(a)];
  return (((k % 2) + 2) % 2) === 0 ? [v[0] - 1, v[1]] : [v[0] + 1, v[1]];
}
/**
 * The soft focus at distance d (lobule radii) outside a unit's edge: how much of the copy shows, and its blur (sigma, lobule radii).
 * The same curves the shader holds (tests/lobule-copies.test.ts).
 */
export function softFocus(d: number): { alpha: number; sigma: number } {
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return { alpha: 1 - sm(SOFT_FULL, SOFT_REACH, d), sigma: SOFT_BLUR_EDGE * sm(0, SOFT_BLUR_EDGE_SPAN, d) + SOFT_BLUR_FAR * sm(0, SOFT_BLUR_SPAN, d) };
}

export const LOBULE_COPIES_VS = /* glsl */ `
varying vec2 vLob;
void main() {
  vLob = vec2(position.x, -position.y) / ${LOBULE_R.toFixed(4)};
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const LOBULE_COPIES_FS = /* glsl */ `
uniform sampler2D uBody;    // the lobule drawn flat without its portal tracts (premultiplied)
uniform sampler2D uTract;   // its portal tracts alone
uniform vec2 uPoly[12];     // the unit's corners: the one going out (0 to 5), the one coming in (6 to 11), lobule radii, y down
uniform vec2 uN;            // how many corners each has
uniform vec2 uK;            // how much of each shows (eased): the copies are drawn when either does
uniform float fade;         // the lobule's ground fade (one-fade.ts)
varying vec2 vLob;
const float SQ3 = 1.7320508;
const float PB2 = ${(2 * PLATE_BOX).toFixed(4)};
vec2 axRound(vec2 p) {
  float q = p.x / 1.5, r = p.y / SQ3 - q * 0.5;
  vec3 c = vec3(q, r, -q - r), rc = floor(c + 0.5), d = abs(rc - c);
  if (d.x > d.y && d.x > d.z) rc.x = -rc.y - rc.z; else if (d.y > d.z) rc.y = -rc.x - rc.z;
  return rc.xy;
}
vec2 centreOf(vec2 qr) { return vec2(1.5 * qr.x, SQ3 * (qr.y + 0.5 * qr.x)); }
// a plate offset from a lobule's centre (y down) to the picture's uv (drawn from above over the plate box, y up)
vec2 picUv(vec2 o) { return vec2(o.x, -o.y) / PB2 + 0.5; }
// the soft focus about one unit (softFocus in field.ts): x how much of the copy shows, y its blur (sigma, lobule radii), z 1 where the point lies inside the unit
vec3 unitFocus(int base, float n, vec2 p) {
  float lo = 1.0, hi = -1.0, dmin = 1e9;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= n) break;
    vec2 a = uPoly[base + i], b = uPoly[base + (i + 1 < 6 && float(i + 1) < n ? i + 1 : 0)], e = b - a;
    float s = e.x * (p.y - a.y) - e.y * (p.x - a.x);
    lo = min(lo, s); hi = max(hi, s);
    dmin = min(dmin, length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0)));
  }
  float inside = (lo >= 0.0 || hi <= 0.0) ? 1.0 : 0.0;
  float d = dmin * (1.0 - inside);
  float al = 1.0 - smoothstep(${SOFT_FULL.toFixed(3)}, ${SOFT_REACH.toFixed(3)}, d);
  float sg = ${SOFT_BLUR_EDGE.toFixed(4)} * smoothstep(0.0, ${SOFT_BLUR_EDGE_SPAN.toFixed(3)}, d) + ${SOFT_BLUR_FAR.toFixed(4)} * smoothstep(0.0, ${SOFT_BLUR_SPAN.toFixed(3)}, d);
  return vec3(al, sg, inside);
}
// the picture at a plate offset: one read where sharp, four spread over the blur's width where blurred (a mip level alone shows its texels' squares)
vec4 pic(sampler2D t, vec2 o, vec2 gx, vec2 gy, float sc, float f) {
  if (sc <= 1.0) return textureGrad(t, picUv(o), gx, gy);
  vec2 h = vec2(0.3 * f, 0.3 * f), g1 = gx * sc, g2 = gy * sc;
  vec2 u = picUv(o);
  return 0.25 * (textureGrad(t, u + h, g1, g2) + textureGrad(t, u - h, g1, g2) + textureGrad(t, u + vec2(h.x, -h.y), g1, g2) + textureGrad(t, u + vec2(-h.x, h.y), g1, g2));
}
void main() {
  // the picture's derivatives, taken here before any discard (after one they are undefined on Apple GPUs) and from the plate point, which runs on across the cells' seams
  // (the picture's uv jumps there, and an implicit level would read the smallest mip in a line along every seam); a sample's blur scales them
  vec2 gx = dFdx(vLob) / PB2, gy = dFdy(vLob) / PB2;
  float ks = uK.x + uK.y;
  if (ks < 0.002) discard;
  vec3 fa = uK.x > 0.0 ? unitFocus(0, uN.x, vLob) : vec3(0.0), fb = uK.y > 0.0 ? unitFocus(6, uN.y, vLob) : vec3(0.0);
  vec3 u = (uK.x * fa + uK.y * fb) / ks;
  float a = u.x * fade;
  if (a <= 0.002) discard;
  vec2 qr = axRound(vLob);
  float ring = (abs(qr.x) + abs(qr.y) + abs(qr.x + qr.y)) * 0.5;
  if (ring > ${COPY_RING}.5) discard;
  // (what lies inside the unit is drawn live, by the lobule in focus and by the band of its neighbours (LiveBand), never twice)
  if (u.z > 0.999) discard;
  float f = 3.46 * u.y / PB2, sc = max(1.0, f / max(max(length(gx), length(gy)), 1e-6));
  vec2 c = centreOf(qr), o = vLob - c;
  vec4 col = pic(uBody, o, gx, gy, sc, f);
  // the portal tract at the nearest corner, whole, from the lobule that owns it
  float k = floor(atan(o.y, o.x) / 1.0471976 + 0.5);
  vec2 v = c + vec2(cos(k * 1.0471976), sin(k * 1.0471976));
  vec2 own = v + vec2(mod(k, 2.0) < 0.5 ? -1.0 : 1.0, 0.0);
  if (length(vLob - v) < ${COPY_TRIAD_R.toFixed(3)}) {
    vec4 t = pic(uTract, vLob - own, gx, gy, sc, f);
    col = t + col * (1.0 - t.a);
  }
  gl_FragColor = col * a;
}`;

/** What the lobule draws its copy with (Lobule3D.paintCopy): into `target`, its body or its tracts alone, through `cam`, lines `dpr` target px to a CSS px over a `res` CSS px square. */
export type PaintCopy = (target: WebGLRenderTarget, cam: OrthographicCamera, part: 'body' | 'tracts', dpr: number, res: number) => void;

export class LobuleCopies {
  readonly mesh: Mesh;
  readonly mat: ShaderMaterial;
  /** The camera the pictures are drawn through: straight down on the plate box, in the lobule's own frame. */
  readonly camera = new OrthographicCamera(-PLATE_BOX * LOBULE_R, PLATE_BOX * LOBULE_R, PLATE_BOX * LOBULE_R, -PLATE_BOX * LOBULE_R, 1, 200);
  private body: WebGLRenderTarget | null = null;
  private tract: WebGLRenderTarget | null = null;
  /** The unit the soft focus is about: the one going out (a), the one coming in (b), and how much of each shows (ka, kb). */
  private a: UnitShape | null = null;
  private b: UnitShape | null = null;
  private ka = 0;
  private kb = 0;
  /** Whether a picture is drawn (the copies wait for it), whether the lobule's picture changed since, when it was drawn and at what screen size. */
  private has = false;
  private stale = true;
  private capAt = -1e9;
  private capPxPerR = 0;
  /** The body is drawn and the tracts are owed (the next frame draws them: a picture is two draws of the lobule, never both in one frame). */
  private owed = false;
  /** How many times the pictures were drawn (?perf, the tests). */
  captures = 0;
  constructor() {
    const poly = Array.from({ length: 12 }, () => new Vector2());
    this.mat = new ShaderMaterial({ name: 'lobule copies', vertexShader: LOBULE_COPIES_VS, fragmentShader: LOBULE_COPIES_FS,
      uniforms: { uBody: { value: blankTexture() }, uTract: { value: blankTexture() }, uPoly: { value: poly }, uN: { value: new Vector2() }, uK: { value: new Vector2() }, fade: { value: 1 } },
      transparent: true, depthWrite: false, depthTest: true, premultipliedAlpha: true,   // (depth-tested: the lobule in focus, over it, hides it)
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
      userData: { fadeKind: 'ground' },   // (an alpha draw over the field: it takes the lobule's ground fade, one-fade.ts)
    });
    const side = 2 * COPY_HALF * LOBULE_R;
    this.mesh = new Mesh(new PlaneGeometry(side, side), this.mat);
    this.mesh.position.z = FIELD_Z + 0.01; this.mesh.renderOrder = ORDER.lobuleCopies; this.mesh.name = 'lobule/copies';
    this.mesh.geometry.setDrawRange(0, 0);
    this.camera.position.set(0, 0, 100); this.camera.matrixAutoUpdate = false;
  }
  /** The unit to be in soft focus (null: none, the Voronoi lobule's own cells and every view that draws no neighbours): a different one crosses over from what shows now. */
  want(s: UnitShape | null): void {
    const same = (x: UnitShape | null, y: UnitShape | null) => x === y || (!!x && !!y && x.id === y.id);
    if (same(this.b, s)) return;
    if (same(this.a, s) && s) { [this.a, this.b, this.ka, this.kb] = [this.b, this.a, this.kb, this.ka]; this.sync(); return; }
    // (what shows most now goes to the outgoing slot; the other is dropped, already nearly gone)
    if (this.kb >= this.ka) { this.a = this.b; this.ka = this.kb; }
    this.b = s; this.kb = 0;
    this.sync();
  }
  /** The unit going out and the one coming in (null: none): the live band follows the same two. */
  slots(): [UnitShape | null, UnitShape | null] { return [this.a, this.b]; }
  /** Whether any unit is wanted or still shown. */
  get wanted(): boolean { return !!this.b; }
  get shown(): boolean { return this.ka > 0 || this.kb > 0; }
  /** How much of each unit shows, for the tests: the one coming in and the one going out. */
  state(): { in: string | null; inK: number; out: string | null; outK: number } { return { in: this.b?.id ?? null, inK: this.kb, out: this.a?.id ?? null, outK: this.ka }; }
  /** The lobule's own picture changed (its tissue, colours, lens, layers, the strands' detail): the copies' pictures are drawn again. */
  touch(): void { this.stale = true; }
  /** Eases the copies toward what is wanted (only once a picture is drawn: until then they wait, hidden). True while anything moves or a picture is still owed. */
  step(dt: number): boolean {
    const k = Math.min(1, dt / COPY_EASE_MS);
    const goalB = this.b && this.has ? 1 : 0;
    const to = (v: number, g: number) => (Math.abs(g - v) <= k ? g : v + Math.sign(g - v) * k);
    const na = to(this.ka, 0), nb = to(this.kb, goalB);
    const moved = na !== this.ka || nb !== this.kb;
    this.ka = na; this.kb = nb;
    if (this.ka === 0) this.a = null;
    this.sync();
    // (a picture owed keeps the frames coming until it is drawn)
    return moved || (this.wanted && (!this.has || this.stale || this.owed));
  }
  private sync(): void {
    const u = this.mat.uniforms, poly = u.uPoly!.value as Vector2[];
    const put = (s: UnitShape | null, at: number): number => {
      if (!s) return 0;
      const n = Math.min(6, s.poly.length);
      for (let i = 0; i < n; i++) poly[at + i]!.set(s.poly[i]![0], s.poly[i]![1]);
      return n;
    };
    (u.uN!.value as Vector2).set(put(this.a, 0), put(this.b, 6));
    (u.uK!.value as Vector2).set(this.ka, this.kb);
    // (nothing to draw is a draw of no vertices, not a switched mesh: the copies' own alpha already eases in and out)
    this.mesh.geometry.setDrawRange(0, this.shown ? Infinity : 0);
  }
  /** Screen CSS px to a lobule radius at the lobule's centre, through `cam`, with the lobule's frame `world`, on a viewport `res` CSS px. */
  static pxPerR(cam: Camera, world: Matrix4, res: Vector2): number {
    const a = _cA.set(0, 0, 0).applyMatrix4(world).project(cam), b = _cB.set(LOBULE_R, 0, 0).applyMatrix4(world).project(cam);
    return Math.hypot((b.x - a.x) * res.x * 0.5, (b.y - a.y) * res.y * 0.5);
  }
  /**
   * Whether a picture should be drawn now: wanted, the lobule whole (`whole`: no dissolve, no warp), and none yet,
   * or the lobule changed or the zoom moved, no sooner than COPY_EVERY_MS after the last;
   *  once the body is drawn the tracts follow in the next frame. */
  due(now: number, whole: boolean, pxPerR: number): boolean {
    if (!this.wanted || !whole || !(pxPerR > 0)) return false;
    if (this.owed) return true;
    if (!this.has) return true;
    if (now - this.capAt < COPY_EVERY_MS) return false;
    return this.stale || Math.abs(pxPerR / this.capPxPerR - 1) > COPY_RESCALE;
  }
  /** Draws a picture (the lobule's frame `world`; the screen shows `pxPerR` CSS px to its radius at pixel ratio `dpr`): the body in one frame and the tracts in the next. */
  capture(gl: WebGLRenderer, world: Matrix4, pxPerR: number, dpr: number, now: number, paint: PaintCopy): void {
    const want = 2 * PLATE_BOX * pxPerR * dpr, n = Math.round(Math.min(COPY_MAX_PX, Math.max(COPY_MIN_PX, want)) / 64) * 64;
    if (!this.body || this.body.width !== n) {
      this.body?.dispose(); this.tract?.dispose();
      const mk = (name: string) => {
        const t = new WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
        t.texture.name = name; return t;
      };
      this.body = mk('lobule copy body'); this.tract = mk('lobule copy tracts');
      this.mat.uniforms.uBody!.value = this.body.texture; this.mat.uniforms.uTract!.value = this.tract.texture;
      this.owed = false;
    }
    LobuleCopies.aim(this.camera, world);
    // (the lines are as many CSS px wide on a copy as on the lobule in focus at the same size: the picture's px to a CSS px is its px per radius over the screen's CSS px per radius)
    const cdpr = n / (2 * PLATE_BOX * pxPerR), res = n / cdpr;
    if (!this.owed) {
      paint(this.body, this.camera, 'body', cdpr, res);
      this.owed = true; this.stale = false; this.capAt = now; this.capPxPerR = pxPerR;
      return;
    }
    paint(this.tract!, this.camera, 'tracts', cdpr, res);
    this.owed = false; this.has = true; this.captures++;
  }
  /** Puts the flat camera over the lobule's frame `world`: 100 radii above its plate, looking down, the plate's box filling its picture.
   *  ROOT CAUSE (8 Dec, "nothing happens when i hit detailed neighbors"): the camera was given `world` as its matrix, scale and all (the lobule is a thousandth of the
   *  figure's size), but three's camera (r187, Camera.updateMatrixWorld) leaves the scale out of its view, so the plate was seen a thousand times too small and 100 units too
   *  close: every vertex fell on one point in front of the near plane, both pictures came out empty and every copy was clear. The camera now carries the frame's place and turn
   *  only, and the scale goes into its box and its near and far (tests/lobule-copies.test.ts holds the plate filling the picture). */
  static aim(camera: OrthographicCamera, world: Matrix4): void {
    world.decompose(_cP, _cQ, _cS);
    const k = Math.abs(_cS.x), b = PLATE_BOX * LOBULE_R * k, up = COPY_CAM_UP * Math.abs(_cS.z);
    camera.matrix.compose(_cA.set(0, 0, COPY_CAM_UP).applyMatrix4(world), _cQ, _cB.set(1, 1, 1));
    camera.left = -b; camera.right = b; camera.top = b; camera.bottom = -b;
    camera.near = up / 100; camera.far = 2 * up; camera.updateProjectionMatrix();
    camera.matrixWorldNeedsUpdate = true; camera.updateMatrixWorld(true);
  }
  /** The pictures' memory on the GPU (bytes, mips included): ?perf and the cost note. */
  get bytes(): number { const n = this.body?.width ?? 0; return Math.round(2 * n * n * 4 * (4 / 3)); }
  dispose(): void { this.body?.dispose(); this.tract?.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
const _cA = new Vector3(), _cB = new Vector3(), _cP = new Vector3(), _cS = new Vector3(), _cQ = new Quaternion();
/** How far above its plate the flat camera sits (lobule radii, the lobule's own frame). */
const COPY_CAM_UP = 100;

// ---- the unit's neighbours, live (Mohammad, 11 Dec 2026: "they don't have the arrows when they're in focus ... need to have them do well") --------------------------------------
// The part of a unit that lies in a neighbouring lobule (the triangle's other two kites, the diamond's other half) is drawn live: the lobule's own meshes, shared, laid again at the neighbour's
// place, each draw keeping only what lies inside the unit. So the arrows, the cells and the colours there are the real ones, not a picture. The portal tracts, the unit's outline and the dew are the
// lobule in focus's alone: every tract of the units lies at one of its corners and is drawn whole there.
/** The lobules (lattice offsets from the one in focus, not itself) the unit reaches into, found by laying points over the unit and asking which lobule each lies in. */
/** The lobule (lattice q, r) a plate point lies in: the hexagon it is nearest the centre of (cube rounding, as the shader's axRound). */
function hexCellOf(x: number, y: number): [number, number] {
  const q = x / 1.5, r = y / SQ3 - q / 2, qq = Math.round(q), rr = Math.round(r), ss = Math.round(-q - r);
  const dq = Math.abs(qq - q), dr = Math.abs(rr - r), ds = Math.abs(ss + q + r);
  const fq = dq > dr && dq > ds ? -rr - ss : qq, fr = dq > dr && dq > ds ? rr : dr > ds ? -qq - ss : rr;
  return [fq || 0, fr || 0];
}
const lobulesOf = new WeakMap<UnitShape, [number, number][]>();
export function unitLobules(s: UnitShape | null): [number, number][] {
  if (!s) return [];
  const had = lobulesOf.get(s);
  if (had) return had;
  const seen = new Map<string, [number, number]>(), poly = s.poly, n = poly.length;
  const put = (x: number, y: number) => { const c = hexCellOf(x, y); if (c[0] !== 0 || c[1] !== 0) seen.set(`${c[0]},${c[1]}`, c); };
  const cx = poly.reduce((a, p) => a + p[0], 0) / n, cy = poly.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) {
    const a = poly[i]!, b = poly[(i + 1) % n]!;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      // (a point a little inside the unit: on an edge shared by two lobules it belongs to one of them only by rounding)
      for (const w of [0.02, 0.2, 0.5, 0.8]) put(x + (cx - x) * w, y + (cy - y) * w);
    }
  }
  const out = [...seen.values()].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  lobulesOf.set(s, out);
  return out;
}
/** The lattice centre (plate units, y down) of a lattice cell. */
const cellCentre = (c: readonly [number, number]): [number, number] => [1.5 * c[0], SQ3 * (c[1] + c[0] / 2)];

interface BandCell { key: string; at: [number, number]; root: Group; sA: Vector2[]; sB: Vector2[] }

/** The neighbours' live band: for each lobule the unit reaches into, a mirror of the lobule's meshes (shared geometry and materials), moved to that lobule, drawn keeping what lies inside the unit. */
export class LiveBand {
  readonly group = new Group();
  private readonly cells = new Map<string, BandCell>();
  private on = false;
  /** How many neighbour lobules are drawn now (the tests, ?perf). */
  drawn = 0;
  private readonly source: Object3D;
  private readonly clip: LobClipUniforms;
  private readonly leave: () => Set<Object3D>;
  constructor(source: Object3D, clip: LobClipUniforms, leave: () => Set<Object3D>) {
    this.source = source; this.clip = clip; this.leave = leave;
    this.group.name = 'lobule3d/live-band';
  }
  /** Follows the unit going out and the one coming in: lobules each reaches into are drawn while the clip lets any of the unit through. Returns whether anything is drawn. */
  step(a: UnitShape | null, b: UnitShape | null): boolean {
    const n = this.clip.uClipN.value, active = n.z + n.w > 0.001;
    const want = new Map<string, [number, number]>();
    if (active) for (const sh of [a, b]) for (const c of unitLobules(sh)) want.set(`${c[0]},${c[1]}`, c);
    for (const [k, c] of this.cells) if (!want.has(k)) { this.group.remove(c.root); this.cells.delete(k); }
    const skip = this.leave();
    for (const [k, at] of want) {
      let c = this.cells.get(k);
      if (!c) {
        const root = new Group(); root.name = `lobule3d/live-band/${k}`;
        c = { key: k, at: cellCentre(at), root, sA: Array.from({ length: 6 }, () => new Vector2()), sB: Array.from({ length: 6 }, () => new Vector2()) };
        root.position.set(c.at[0] * LOBULE_R, -c.at[1] * LOBULE_R, 0);
        this.cells.set(k, c); this.group.add(root);
      }
      this.mirror(this.source, c.root, c, skip, false);
    }
    this.drawn = this.cells.size;
    return this.cells.size > 0;
  }
  /**
   * Makes `dst`'s tree the same as `src`'s (a group for a group, a mesh sharing the geometry and the material for a mesh), as it is now:
   * parts are built, shown and given new geometry while the page runs.
   */
  private mirror(src: Object3D, dst: Object3D, c: BandCell, skip: Set<Object3D>, hidden: boolean): void {
    const kids = src.children.filter((k) => !skip.has(k) && k !== this.group);
    if (dst.children.length !== kids.length || dst.children.some((d, i) => d.userData.of !== kids[i])) {
      dst.clear();
      for (const k of kids) dst.add(this.make(k, c));
    }
    kids.forEach((k, i) => {
      const d = dst.children[i]!;
      // (a part that is not shown is taken off the camera's layers, which a boolean would pop; a layer is not inherited, so what hangs under it goes with it)
      const off = hidden || !k.visible;
      d.layers.mask = off ? 0 : k.layers.mask; d.position.copy(k.position); d.quaternion.copy(k.quaternion); d.scale.copy(k.scale); d.renderOrder = k.renderOrder;
      const m = d as Mesh, o = k as Mesh;
      if (o.isMesh) { m.geometry = o.geometry; m.material = o.material; }
      else this.mirror(k, d, c, skip, off);
    });
  }
  private make(k: Object3D, c: BandCell): Object3D {
    const o = k as Mesh;
    if (!o.isMesh) { const g = new Group(); g.userData.of = k; g.name = k.name; return g; }
    const m = new Mesh(o.geometry, o.material);
    m.userData.of = k; m.name = `${k.name}/band`; m.frustumCulled = false;
    m.onBeforeRender = (_r, _s, _c, _g, mat) => this.enter(c, mat as Material);
    m.onAfterRender = (_r, _s, _c, _g, mat) => this.exit(mat as Material);
    return m;
  }
  private savedA: Vector2[] | null = null;
  private savedB: Vector2[] | null = null;
  private savedN = 0;
  /** Before a neighbour's draw: the unit's corners are moved the lobule's way (so the lobule's own place on the plate is tested against the unit), and the clip is told to keep only the unit. */
  private enter(c: BandCell, mat: Material): void {
    const u = this.clip, A = u.uClipA.value, B = u.uClipB.value, N = u.uClipN.value;
    for (let i = 0; i < 6; i++) { c.sA[i]!.set(A[i]!.x - c.at[0], A[i]!.y - c.at[1]); c.sB[i]!.set(B[i]!.x - c.at[0], B[i]!.y - c.at[1]); }
    this.savedA = A; this.savedB = B; this.savedN = N.x;
    u.uClipA.value = c.sA; u.uClipB.value = c.sB; N.x = this.savedN + 8;
    (mat as ShaderMaterial).uniformsNeedUpdate = true;
  }
  /** After it: the lobule in focus's own clip is back, and the next draw with this material sends it again. */
  private exit(mat: Material): void {
    const u = this.clip;
    if (this.savedA) { u.uClipA.value = this.savedA; u.uClipB.value = this.savedB!; u.uClipN.value.x = this.savedN; this.savedA = null; }
    (mat as ShaderMaterial).uniformsNeedUpdate = true;
  }
  dispose(): void { this.group.clear(); this.cells.clear(); }
}
