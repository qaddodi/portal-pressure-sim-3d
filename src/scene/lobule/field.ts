// The neighbouring lobules, out of focus as 2D shows them (lobule-zoom-field.js, field-gl.js, tile-gl.js; atlas-look-plan.md §5.2). 2D's own field tile
// (drawTile, copied by the retired copy script: a repeat two lobules wide and two high, each lobule warmer toward its central vein, faint sinusoids,
// soft septa, a triad at each corner) is painted once per look and tissue state, blurred as 2D's quiet copy is (blurWrapped, its Gaussian of
// neighbourBlur(R)), and repeated on one flat plane under the lobule. A shader then does what 2D's field pass does at rest in the lobule view:
// drains it (saturation 0.45), lays the page's colour over it (0.42, then NEIGHBOUR_FLAT), fades it into the page from 1.1 R of the lobule in focus
// (FADE_MID halfway, never more than EDGE_FADE at any screen corner) and softens it with distance (fieldDof's mip bias). One draw, no dither of its own: its alpha is scaled by the lobule's ground fade (one-fade.ts).
// The page shows through where it fades (the clear colour is the page's), so on the dive in it never stands as an opaque square inside the liver.
import { ORDER } from '../compositor.ts';
import { CEL_TISSUE_GLSL, FIELD_EDGE_PER_MIP } from './cel.ts';
import { CanvasTexture, Color, Mesh, PlaneGeometry, RepeatWrapping, LinearFilter, Texture, DataTexture, LinearMipmapLinearFilter, ShaderMaterial, Vector2 } from 'three';
import { CustomBlending, Matrix4, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, Quaternion, Vector3, WebGLRenderTarget, type Camera, type WebGLRenderer } from 'three';
import { makeDrawTile } from './from2d/field-tile.generated.js';
import { useTokens } from './from2d/lobule-paint.generated.js';
import { EDGE_FADE, FADE_MID, FADE_SPAN, NEIGHBOUR_FLAT, blurWrapped, neighbourBlur, surroundGrade } from './from2d/lobule-look.generated.js';
import { LOBULE_R } from './shots.ts';
import { PLATE_BOX, PLATE_Z, blankTexture } from './plate.ts';
import { GROW_H, TAU_LO } from './growth.ts';
import { PX_PER_R, TRACT_REACH_PX, tractRadiusPx, tractSoftPx } from './collagen-edge.ts';
import { hexOf, lookColours, type RGB } from './lz-colours.ts';
import { triPalette } from './trichrome.ts';
import { retPalette } from './trichrome.ts';
import { stainSuffix, stainVessels, hnePalette, type StainKind, type StainWeights } from './trichrome.ts';
import type { LookId } from '../../looks/looks.ts';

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
export const LOBULE_FIELD_VS = /* glsl */ `
varying vec2 vLob;
varying vec4 vClip;
varying vec4 vCen;
varying vec4 vEdge;
varying float vAspect;
void main() {
  vLob = vec2(position.x, -position.y) / ${LOBULE_R.toFixed(4)};
  mat4 pvm = projectionMatrix * modelViewMatrix;
  // (the lobule in focus: its centre and a point on its rim, where the camera sees them; the fade and the blur are measured on the screen, as in 2D)
  vCen = pvm * vec4(0.0, 0.0, ${(-FIELD_Z).toFixed(4)}, 1.0);
  vEdge = pvm * vec4(${LOBULE_R.toFixed(4)}, 0.0, ${(-FIELD_Z).toFixed(4)}, 1.0);
  vAspect = abs(projectionMatrix[1][1] / projectionMatrix[0][0]);
  vClip = pvm * vec4(position, 1.0);
  gl_Position = vClip;
}`;
export const LOBULE_FIELD_FS = /* glsl */ `
${CEL_TISSUE_GLSL}
uniform sampler2D tile;
uniform sampler2D tileB;   // the tile the Trichrome stain is crossfading from (the same one when none is)
uniform float uXf;         // how much of tileB shows (the stain's change still to go, setStain)
uniform float uTri;        // the stain, 0 to 1 (eased): the quiet copy keeps its colour, it is not drained
uniform vec3 bg;
uniform vec2 grey;
uniform vec3 gapCol;   // the tile's gap tone (--og-liver-2), what lies between its plates
uniform vec2 homeC[6];   // this lobule's six corners (lobule radii)
uniform float homeR;   // the radius of the tract's drawn collagen there, cuff swell included (lobule radii, homeRadius)
uniform float homeK;   // 0 with no tract collagen: nothing is cleared (Healthy is untouched)
uniform sampler2D homeT;   // the collagen's arrival times (collagen-tau.ts; G the tracts'): the clear lies only where the collagen has been drawn
uniform float homeP;   // the tracts' eased growth (the plate shader's uP.y)
uniform float ready;
uniform float wide;   // the dive's breadth (fieldWide): 0 at the lobule's framing (the field fades into the page past the lobule), 1 from afar (lobules to every edge of the screen)
uniform float fade;   // the dive's one dissolve of the lobule going under the sinusoid (lobule3d.ts: 1 whole, 0 gone), the same value every tile, tube and mark of the lobule is dropping pixels at
uniform float soft;   // the dive's focus (camera/dive.ts fieldSoft): 1 as the camera comes in, the neighbours out of focus; 0 once it has landed
varying vec2 vLob;
varying vec4 vClip;
varying vec4 vCen;
varying vec4 vEdge;
varying float vAspect;
float fadeAt(float d, float r0, float r1) {
  float s = clamp((d - r0) / max(1e-6, r1 - r0), 0.0, 1.0);
  return s < 0.5 ? ${FADE_MID.toFixed(4)} * s * 2.0 : ${FADE_MID.toFixed(4)} + ${(1 - FADE_MID).toFixed(4)} * (s - 0.5) * 2.0;
}
void main() {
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
  for (int i = 0; i < 6; i++) home = max(home, 1.0 - smoothstep(homeR, homeR * ${HOME_EASE.toFixed(4)}, length(vLob - homeC[i])));
  // (Mohammad, 30 Nov, "glitch at the portal tracts that circle": the whole disc was cleared as soon as the first strands grew,
  // so a dark disc showed round a few strands. The clear now lies only where the tract's collagen has arrived, the plate
  // shader's own front, in the same arrival times)
  float tT = texture2D(homeT, vec2(0.5 + vLob.x / ${(2 * PLATE_BOX).toFixed(4)}, 0.5 - vLob.y / ${(2 * PLATE_BOX).toFixed(4)})).g * (255.0 / 254.0);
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
      uniforms: { tile: { value: blankTexture() }, tileB: { value: blankTexture() }, uXf: { value: 0 }, uTri: { value: 0 }, bg: { value: new Color() }, grey: { value: new Vector2(1, 1) }, gapCol: { value: new Color() }, homeC: { value: HOME_CORNERS.map(([x, y]) => new Vector2(x, y)) }, homeR: { value: homeRadius(0) }, homeK: { value: 0 }, homeP: { value: 0 }, homeT: { value: neverTexture() }, ready: { value: 0 }, soft: { value: 0 }, wide: { value: 0 }, fade: { value: 1 } },
      transparent: true, depthWrite: false,
      userData: { fadeKind: 'ground' },   // (an alpha draw: it takes the lobule's ground fade from LobuleRoot, one-fade.ts)
    });
    const side = 2 * FIELD_HALF * LOBULE_R;
    this.mesh = new Mesh(new PlaneGeometry(side, side), this.mat);
    this.mesh.position.z = FIELD_Z; this.mesh.renderOrder = ORDER.lobuleField; this.mesh.name = 'lobule/field';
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
    const u = this.mat.uniforms.ready!, v = u.value as number;
    if (v === this.readyGoal) return false;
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
  setTau(t: Texture): void { this.mat.uniforms.homeT!.value = t; }
  setGrey(k: number): void {
    const g = surroundGrade(k) as [number, number];
    (this.mat.uniforms.grey!.value as Vector2).set(g[0], g[1]);
  }

  dispose(): void { this.prev?.dispose(); this.tex?.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}

// ---- the neighbours drawn as copies of the lobule itself (docs/approved/lobule-units.md) ----------------------------------------------------------------
// The lobule in focus is drawn once more, flat from straight above, into a picture of its own (twice: its body, and its portal tracts alone), and each neighbour
// that should be seen whole lays that picture in its own hexagon over the blurred field. Every portal tract is laid whole from ONE of the three lobules that
// share its corner (the one that sees it as its corner 0 or 3), so a tract is never three different wedges; at the lobule in focus's own corners its own tracts,
// drawn over everything, stand alone. One draw for all the copies; the pictures are drawn again only when the lobule's picture changes (never for the flow's marks,
// which the copies leave out) or the zoom moves a sixth, at most every COPY_EVERY_MS.
/** The lattice reach of the copies (rings of neighbours round the lobule in focus) and the side of the weights' grid. */
export const COPY_RING = 3, COPY_SIDE = 2 * COPY_RING + 1;
/** The copies' ease in and out (ms): each crossfades from the blurred field, never pops. */
export const COPY_EASE_MS = 350;
/** The pictures are drawn again at most this often while the lobule changes (ms), and once more when it settles. */
export const COPY_EVERY_MS = 250;
/** The pictures' side in device px is the lobule's own on the screen (2 PLATE_BOX radii), within these. */
export const COPY_MIN_PX = 512, COPY_MAX_PX = 2048;
/** A zoom that changes the lobule's size on the screen by more than this share draws the pictures again (at their new size). */
export const COPY_RESCALE = 0.15;
/** "Detailed neighbours": the blur (mip levels) at its strongest, and from where to where it grows (lobule radii from the lobule in focus's centre). */
export const COPY_BLUR_MAX = 3.2, COPY_BLUR_FROM = 0.9, COPY_BLUR_TO = 4.6;
/** Past these (lobule radii from the centre) the detailed copies give way to the field (far ones stay the field's one cheap tile). */
export const COPY_FAR_FROM = 3.9, COPY_FAR_TO = 5.1;
/** How far a portal tract's whole picture reaches from its corner (lobule radii): the triad's vessels lie within TRIAD_D and their own radius of it. */
export const COPY_TRIAD_R = 0.2;
const SQ3 = Math.sqrt(3);
/** The weights' grid index of the lattice lobule (q, r) (geometry.ts latticeAt), or -1 past the reach. */
export const copyIndex = (q: number, r: number): number => {
  const d = (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  return d > COPY_RING || d === 0 ? -1 : (q + COPY_RING) * COPY_SIDE + (r + COPY_RING);
};
/** The lattice (q, r) of a centre (plate units). */
export const latticeOf = (x: number, y: number): [number, number] => { const q = Math.round(x / 1.5) || 0; return [q, Math.round(y / SQ3 - q / 2) || 0]; };
/** Who lays the portal tract at corner k (0..5) of the lobule centred at c whole: the lobule that sees that corner as its corner 0 (even corners) or 3 (odd ones). */
export function tractOwner(c: readonly [number, number], k: number): [number, number] {
  const a = (k * Math.PI) / 3, v: [number, number] = [c[0] + Math.cos(a), c[1] + Math.sin(a)];
  return (((k % 2) + 2) % 2) === 0 ? [v[0] - 1, v[1]] : [v[0] + 1, v[1]];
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
uniform float uW[${COPY_SIDE * COPY_SIDE}];   // each lattice lobule's copy, 0 (the field) to 1 (whole), eased
uniform float uS[${COPY_SIDE * COPY_SIDE}];   // how sharp each is kept, 1 (a unit's: no blur) to 0 (blurred with distance)
uniform float uDetail;   // "Detailed neighbours", eased: the blur with distance and the far fade belong to it
uniform float fade;      // the lobule's ground fade (one-fade.ts)
varying vec2 vLob;
const float SQ3 = 1.7320508;
vec2 axRound(vec2 p) {
  float q = p.x / 1.5, r = p.y / SQ3 - q * 0.5;
  vec3 c = vec3(q, r, -q - r), rc = floor(c + 0.5), d = abs(rc - c);
  if (d.x > d.y && d.x > d.z) rc.x = -rc.y - rc.z; else if (d.y > d.z) rc.y = -rc.x - rc.z;
  return rc.xy;
}
vec2 centreOf(vec2 qr) { return vec2(1.5 * qr.x, SQ3 * (qr.y + 0.5 * qr.x)); }
// a plate offset from a lobule's centre (y down) to the picture's uv (drawn from above over the plate box, y up)
vec2 picUv(vec2 o) { return vec2(o.x, -o.y) / ${(2 * PLATE_BOX).toFixed(4)} + 0.5; }
void main() {
  // the picture's derivatives, taken here before any discard (after one they are undefined on Apple GPUs) and from the plate point, which runs on across the cells' seams
  // (the picture's uv jumps there, and an implicit level would read the smallest mip in a line along every seam); a sample's blur scales them
  vec2 gx = dFdx(vLob) / ${(2 * PLATE_BOX).toFixed(4)}, gy = dFdy(vLob) / ${(2 * PLATE_BOX).toFixed(4)};
  vec2 qr = axRound(vLob);
  float ring = (abs(qr.x) + abs(qr.y) + abs(qr.x + qr.y)) * 0.5;
  if (ring < 0.5 || ring > ${COPY_RING}.5) discard;
  int i = int(qr.x + ${COPY_RING}.0) * ${COPY_SIDE} + int(qr.y + ${COPY_RING}.0);
  float w = uW[i];
  float d = length(vLob);
  float a = w * fade * (1.0 - uDetail * (1.0 - uS[i]) * smoothstep(${COPY_FAR_FROM.toFixed(2)}, ${COPY_FAR_TO.toFixed(2)}, d));
  if (a <= 0.002) discard;
  float bias = (1.0 - uS[i]) * uDetail * ${COPY_BLUR_MAX.toFixed(2)} * smoothstep(${COPY_BLUR_FROM.toFixed(2)}, ${COPY_BLUR_TO.toFixed(2)}, d);
  vec2 c = centreOf(qr), o = vLob - c;
  float g = exp2(bias);
  vec4 col = textureGrad(uBody, picUv(o), gx * g, gy * g);
  // the portal tract at the nearest corner, whole, from the lobule that owns it (none where that is the lobule in focus: its own tracts are drawn over all of this)
  float k = floor(atan(o.y, o.x) / 1.0471976 + 0.5);
  vec2 v = c + vec2(cos(k * 1.0471976), sin(k * 1.0471976));
  vec2 own = v + vec2(mod(k, 2.0) < 0.5 ? -1.0 : 1.0, 0.0);
  if (length(vLob - v) < ${COPY_TRIAD_R.toFixed(3)} && dot(own, own) > 0.01) {
    vec4 t = textureGrad(uTract, picUv(vLob - own), gx * g, gy * g);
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
  private readonly w = new Float32Array(COPY_SIDE * COPY_SIDE);
  private readonly s = new Float32Array(COPY_SIDE * COPY_SIDE);
  private readonly goalW = new Float32Array(COPY_SIDE * COPY_SIDE);
  private readonly goalS = new Float32Array(COPY_SIDE * COPY_SIDE);
  private detail = 0;
  private detailGoal = 0;
  private goalKey = '';
  /** Whether a picture is drawn (the copies wait for it), whether the lobule's picture changed since, when it was drawn and at what screen size. */
  private has = false;
  private stale = true;
  private capAt = -1e9;
  private capPxPerR = 0;
  /** How many times the pictures were drawn (?perf, the tests). */
  captures = 0;
  constructor() {
    this.mat = new ShaderMaterial({ name: 'lobule copies', vertexShader: LOBULE_COPIES_VS, fragmentShader: LOBULE_COPIES_FS,
      uniforms: { uBody: { value: blankTexture() }, uTract: { value: blankTexture() }, uW: { value: this.w }, uS: { value: this.s }, uDetail: { value: 0 }, fade: { value: 1 } },
      transparent: true, depthWrite: false, depthTest: true, premultipliedAlpha: true,   // (depth-tested: the lobule in focus, over it, hides it)
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
      userData: { fadeKind: 'ground' },   // (an alpha draw over the field: it takes the lobule's ground fade, one-fade.ts)
    });
    const side = 2 * (COPY_RING * 1.75 + 1.2) * LOBULE_R;
    this.mesh = new Mesh(new PlaneGeometry(side, side), this.mat);
    this.mesh.position.z = FIELD_Z + 0.01; this.mesh.renderOrder = ORDER.lobuleCopies; this.mesh.name = 'lobule/copies';
    this.mesh.visible = false;
    this.camera.position.set(0, 0, 100); this.camera.matrixAutoUpdate = false;
  }
  /** What should be a copy: the lobules a unit's outline touches (plate centres), kept sharp, and every one within reach with "Detailed neighbours". */
  want(touched: readonly (readonly [number, number])[], detailed: boolean): void {
    const key = touched.map((c) => latticeOf(c[0], c[1]).join(',')).join(';');
    this.detailGoal = detailed ? 1 : 0;
    if (key === this.goalKey && !detailed === !this.detailKeyOn) return;
    this.goalKey = key; this.detailKeyOn = detailed;
    this.goalW.fill(0); this.goalS.fill(0);
    for (let q = -COPY_RING; q <= COPY_RING; q++) for (let r = -COPY_RING; r <= COPY_RING; r++) {
      const i = copyIndex(q, r);
      if (i >= 0 && detailed) this.goalW[i] = 1;
    }
    for (const c of touched) { const [q, r] = latticeOf(c[0], c[1]), i = copyIndex(q, r); if (i >= 0) { this.goalW[i] = 1; this.goalS[i] = 1; } }
  }
  private detailKeyOn = false;
  /** Whether any copy is wanted or still shown. */
  get wanted(): boolean { return this.goalW.some((v) => v > 0); }
  get shown(): boolean { return this.w.some((v) => v > 0); }
  /** The lobule's own picture changed (its tissue, colours, lens, layers, the strands' detail): the copies' pictures are drawn again. */
  touch(): void { this.stale = true; }
  /** Eases the copies toward what is wanted (only once a picture is drawn: until then they wait, hidden). True while anything moves or a picture is still owed. */
  step(dt: number): boolean {
    const k = Math.min(1, dt / COPY_EASE_MS);
    let moving = false;
    const ease = (a: Float32Array, g: Float32Array) => {
      for (let i = 0; i < a.length; i++) { const v = a[i]!, t = this.has ? g[i]! : Math.min(v, g[i]!); if (v !== t) { a[i] = Math.abs(t - v) <= k ? t : v + Math.sign(t - v) * k; moving = true; } }
    };
    ease(this.w, this.goalW); ease(this.s, this.goalS);
    const dg = this.has ? this.detailGoal : Math.min(this.detail, this.detailGoal);
    if (this.detail !== dg) { this.detail = Math.abs(dg - this.detail) <= k ? dg : this.detail + Math.sign(dg - this.detail) * k; moving = true; }
    this.mat.uniforms.uDetail!.value = this.detail;
    this.mesh.visible = this.shown;
    // (a picture owed keeps the frames coming until it is drawn)
    return moving || (this.wanted && (!this.has || this.stale));
  }
  /** Screen CSS px to a lobule radius at the lobule's centre, through `cam`, with the lobule's frame `world`, on a viewport `res` CSS px. */
  static pxPerR(cam: Camera, world: Matrix4, res: Vector2): number {
    const a = _cA.set(0, 0, 0).applyMatrix4(world).project(cam), b = _cB.set(LOBULE_R, 0, 0).applyMatrix4(world).project(cam);
    return Math.hypot((b.x - a.x) * res.x * 0.5, (b.y - a.y) * res.y * 0.5);
  }
  /** Whether the pictures should be drawn now: wanted, the lobule whole (`whole`: no dissolve), and none yet, or the lobule changed or the zoom moved, no sooner than COPY_EVERY_MS after the last. */
  due(now: number, whole: boolean, pxPerR: number): boolean {
    if (!this.wanted || !whole || !(pxPerR > 0)) return false;
    if (!this.has) return true;
    if (now - this.capAt < COPY_EVERY_MS) return false;
    return this.stale || Math.abs(pxPerR / this.capPxPerR - 1) > COPY_RESCALE;
  }
  /** Draws the two pictures (the lobule's frame `world`; the screen shows `pxPerR` CSS px to its radius at pixel ratio `dpr`). */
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
    }
    LobuleCopies.aim(this.camera, world);
    // (the lines are as many CSS px wide on a copy as on the lobule in focus at the same size: the picture's px to a CSS px is its px per radius over the screen's CSS px per radius)
    const cdpr = n / (2 * PLATE_BOX * pxPerR), res = n / cdpr;
    paint(this.body, this.camera, 'body', cdpr, res);
    paint(this.tract!, this.camera, 'tracts', cdpr, res);
    this.has = true; this.stale = false; this.capAt = now; this.capPxPerR = pxPerR; this.captures++;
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
