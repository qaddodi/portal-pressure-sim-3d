// The neighbouring lobules, out of focus (lobule-zoom-field.js, field-gl.js, tile-gl.js; atlas-look-plan.md §5.2). The field tile
// (drawTile, copied by the retired copy script: a repeat two lobules wide and two high, each lobule warmer toward its central vein, faint sinusoids,
// soft septa, a triad at each corner) is painted once per look and tissue state, blurred as the quiet copy is (blurWrapped, its Gaussian of
// neighbourBlur(R)), and repeated on one flat plane under the lobule. A shader then does what the field pass does at rest in the lobule view:
// drains it (saturation 0.45), lays the page's colour over it (0.42, then NEIGHBOUR_FLAT), fades it into the page from 1.1 R of the lobule in focus
// (FADE_MID halfway, never more than EDGE_FADE at any screen corner) and softens it with distance (fieldDof's mip bias). One draw, no dither of its own: its alpha is scaled by the lobule's ground fade (one-fade.ts).
// The page shows through where it fades (the clear colour is the page's), so on the dive in it never stands as an opaque square inside the liver.
import { ORDER } from '../compositor.ts';
import { geometryFilled } from '../geometry-filled.ts';
import { CEL_TISSUE_GLSL, FIELD_EDGE_PER_MIP } from './cel.ts';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { CanvasTexture, Color, LinearSRGBColorSpace, Mesh, PlaneGeometry, RepeatWrapping, LinearFilter, Texture, DataTexture, LinearMipmapLinearFilter, ShaderMaterial, Vector2 } from 'three';
import { EDGE_FADE, FADE_MID, FADE_SPAN, NEIGHBOUR_FLAT, surroundGrade } from './kit/lobule-look.generated.js';
import { LOBULE_R } from './shots.ts';
import { FIELD_SHARP_R, FIELD_TILE_R, NOD_FULL, fieldKey, isNodular, nodKey, paintFieldTile, stainOf, type FieldAsk, type FieldState } from './field-tile.ts';
export * from './field-tile.ts';
import { LOB_WARP_GLSL, VORONOI_RING, voronoiCells, type VoronoiCell } from './geometry.ts';
import { PLATE_BOX, PLATE_Z } from './plate.ts';
import { blankTexture } from './plate-gl.ts';
import { GROW_H, TAU_LO } from './growth.ts';
import { PX_PER_R, TRACT_REACH_PX, tractRadiusPx, tractSoftPx } from './collagen-edge.ts';
import { lookColours, type RGB } from './lz-colours.ts';
import type { StainKind, StainWeights } from './trichrome.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';

/** How long a tile that lands while the neighbours are on screen takes to come in (ms): black is never shown, and nothing pops in. */
export const FIELD_IN_MS = 350;
/** How long the wide field takes to turn one state into another (ms): the scar grows out from the tracts, or recedes to them. */
export const FIELD_MORPH_MS = 1100;
/** The field's half side, in lobule radii: past every screen through the whole dive, from where the body begins to dissolve (the camera DIVE_OUT from the liver's point, about 950 lobule radii away)
 *  to the landing, so the liver's inside is lobules to every edge however far out the camera is (a single quad: the tile repeats, its mips keep the far ones calm). */
export const FIELD_HALF = 900;
/** The dive's breadth (0 at the lobule's framing, 1 from FIELD_WIDE_FAR of it out): how far the field reaches past the lobule in focus. At the framing it fades into the page from 1.1 of the lobule's
 *  radius as before; as the camera draws back it reaches the screen's edges, so from afar the liver's inside is hex lobules everywhere, never a patch on an empty page (Mohammad, 20 Nov). */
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
  // (the lobule in focus: its centre and a point on its rim, where the camera sees them; the fade and the blur are measured on the screen)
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
uniform sampler2D tileS;   // the sharp tile of the wide field frame ('lobule:field'), and the one the stain is crossfading from (tileSB, uXfS)
uniform sampler2D tileSB;
uniform sampler2D tileS2;   // the nodular field's second tile (scar whole) and the old stain's (tileSB2): blended with the first by the patient's own scar, uScar
uniform sampler2D tileSB2;
uniform float uNod;        // 1 when the sharp tile is the nodular pair
uniform float uScar;       // the patient's scar as the field shows it, 0 to 1, eased on the page: the scar grows out from the shut tracts
uniform float uXfS;
uniform vec2 uMorph;      // a state change on the sharp tile: x how far the new tile has come (0 to 1, eased), y its kind (0 none, 1 the scar grows out from the tracts, -1 it recedes to them, 2 even)
uniform float uSharp;      // 0 the quiet, drained, blurred neighbours; 1 the field frame: the sharp tile as painted, no drain, no wash, no cleared home tracts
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

// (the distance, in lobule radii, to the nearest shut tract of the lattice: the scar of the wide field grows out from these along the band, and recedes back to them)
float shutDist(vec2 p) {
  vec2 q = p - vec2(-1.0, 0.0);
  float i0 = floor(q.x / 1.5), j0 = floor(q.y / 1.7320508 - 0.5 * (q.x / 1.5));
  float best = 9.0;
  for (int di = -1; di <= 2; di++) for (int dj = -1; dj <= 2; dj++) {
    vec2 c = vec2(-1.0, 0.0) + (i0 + float(di)) * vec2(1.5, 0.8660254) + (j0 + float(dj)) * vec2(0.0, 1.7320508);
    best = min(best, length(p - c));
  }
  return best;
}
vec3 sharpTile(vec2 uv, vec2 lob) {
  vec3 a = texture2D(tileS, uv).rgb, b = texture2D(tileSB, uv).rgb;
  if (uNod > 0.5) {
    float gn = clamp(shutDist(lob) / 1.15, 0.0, 1.0), wn = smoothstep(0.0, 1.0, (uScar * 1.5 - gn) / 0.5);
    vec3 an = mix(a, texture2D(tileS2, uv).rgb, wn);
    if (uXfS <= 0.0) return an;
    return mix(an, mix(b, texture2D(tileSB2, uv).rgb, wn), uXfS);
  }
  if (uMorph.y == 0.0) return mix(a, b, uXfS);
  float g = clamp(shutDist(lob) / 1.15, 0.0, 1.0), gg = uMorph.y > 0.0 ? g : 1.0 - g;
  float w = uMorph.y > 1.5 ? smoothstep(0.0, 1.0, uMorph.x) : smoothstep(0.0, 1.0, (uMorph.x * 1.5 - gg) / 0.5);
  return mix(b, a, w);
}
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
  home *= 1.0 - uSharp;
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
  // (the wide field frame: the sharp tile as painted, by the camera's lock on the frame: nothing drained, washed or flattened)
  if (uSharp > 0.0) col = mix(col, sharpTile(uv, vLob), uSharp);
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
  // body still shows, the field comes in as the lobule grows on screen, as the dive field does, instead of standing as a square in the liver)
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
/** The worker's answer: the blurred tile's bytes (straight alpha, top row first, as a canvas reads back), or what went wrong. */
export interface FieldReply { id: number; w?: number; h?: number; data?: Uint8ClampedArray; error?: string }
export interface FieldWorkerLike { onmessage: ((e: MessageEvent<FieldReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }
/** The tile as the page holds it from the worker. */
export interface TileBytes { width: number; height: number; data: Uint8Array }
export class FieldClient {
  private readonly make: () => FieldWorkerLike;
  private dead: boolean;
  // (one worker per slot: the sharp pair paints in parallel, on two cores)
  private readonly ws = new Map<number, FieldWorkerLike>();
  private id = 0;
  private readonly pending = new Map<number, { id: number; done: (t: TileBytes | null) => void; ask: Omit<FieldAsk, 'id'>; retried: boolean }>();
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
      const slot = a.slot ?? 0;
      let w = this.ws.get(slot);
      if (!w) {
        w = this.make(); this.ws.set(slot, w);
        w.onmessage = (e) => this.reply(e.data);
        w.onerror = () => { this.dead = true; const all = [...this.pending.values()]; this.pending.clear(); for (const p of all) p.done(null); };
      }
      // (one ask in flight per slot: the sharp field's pair of tiles is two slots, every other caller is slot 0)
      this.pending.set(slot, { id: ++this.id, done, ask: a, retried: false });
      w.postMessage({ ...a, id: this.id });
    } catch { this.dead = true; this.pending.clear(); done(null); }
  }
  private reply(d: FieldReply): void {
    const slot = [...this.pending.entries()].find(([, q]) => q.id === d.id)?.[0], p = slot === undefined ? undefined : this.pending.get(slot);
    if (!p || slot === undefined) return;
    if (!d.data || !d.w || !d.h) {
      // (a painting that failed is asked once more; a second failure ends the worker's use and the page paints for itself)
      if (!p.retried && this.ws.get(slot)) { p.retried = true; try { this.ws.get(slot)!.postMessage({ ...p.ask, id: p.id }); return; } catch { /* (gone: the failure stands) */ } }
      this.pending.clear(); this.dead = true; p.done(null); return;
    }
    this.pending.delete(slot);
    p.done({ width: d.w, height: d.h, data: new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.byteLength) });
  }
  dispose(): void { for (const w of this.ws.values()) w.terminate(); this.ws.clear(); this.pending.clear(); }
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

interface NodStash { k: string; a: TileBytes | HTMLCanvasElement | null; b: TileBytes | HTMLCanvasElement | null }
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
  /** The worker the sharp tile is painted in: a second one, so a sharp ask never drops the quiet tile's (FieldClient answers only the newest ask it was given). */
  private readonly clientS: FieldClient | null;
  constructor(mk: (w: number, h: number) => HTMLCanvasElement | null, client: FieldClient | null = null, clientS: FieldClient | null = null) {
    this.mk = mk;
    this.client = client?.available ? client : null;
    this.clientS = clientS?.available ? clientS : null;
    this.mat = new ShaderMaterial({ name: 'lobule field',
      vertexShader: LOBULE_FIELD_VS, fragmentShader: LOBULE_FIELD_FS,
      uniforms: {
        tile: { value: blankTexture() }, tileB: { value: blankTexture() }, uXf: { value: 0 }, tileS: { value: blankTexture() }, tileSB: { value: blankTexture() }, uXfS: { value: 0 },
        tileS2: { value: blankTexture() }, tileSB2: { value: blankTexture() }, uNod: { value: 0 }, uScar: { value: 0 },
        uSharp: { value: 0 }, uMorph: { value: new Vector2(0, 0) }, uTri: { value: 0 }, bg: { value: new Color() }, grey: { value: new Vector2(1, 1) }, gapCol: { value: new Color() },
        homeC: { value: HOME_CORNERS.map(([x, y]) => new Vector2(x, y)) }, homeR: { value: homeRadius(0) }, homeK: { value: 0 }, homeP: { value: 0 }, homeT: { value: neverTexture() },
        uWarp: { value: HOME_CORNERS.map(([x, y]) => new Vector2(x, y)) }, ready: { value: 0 }, soft: { value: 0 }, wide: { value: 0 }, fade: { value: 1 }, uVorIn: { value: 0 },
        uCellK: { value: 0 }, cellInk: { value: new Color() }, uDpr: { value: 2 },
      },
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
    if (!this.prev) { u.uXf!.value = 0; this.stepSharpStain(e, w); return; }
    // (how far the tile painted now has come in: by the stain's amount when a stain goes on or off, by its own weight in a straight switch between two stains)
    const done = this.swap ? (w && this.kind ? w[this.kind] : 1) : this.triOn ? e : 1 - e;
    u.uXf!.value = 1 - done;
    this.stepSharpStain(e, w);
    if (done >= 1) { this.prev.dispose(); this.prev = null; this.swap = false; u.uXf!.value = 0; u.tileB!.value = u.tile!.value; }
  }

  /** The tile for a look and state (painted only when either changed). */
  want(look: LookId, fs: FieldState, stain: StainKind | boolean | null = null): boolean {
    const kind = stainOf(stain), tri = kind !== null;
    const k = fieldKey(fs, look, kind);
    this.seen = { look, fs, kind };
    // (a nodular state paints its tile pair as soon as it is the patient, not when the camera arrives: the entry then shows the sharp field from its first frame)
    if (this.sharpK > 0 || (this.clientS && isNodular(fs))) this.wantSharp();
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
      } else { this.tex?.dispose(); this.mat.uniforms.uXf!.value = 0; }
      // (the worker's bytes are the canvas's own read back, top row first and straight alpha: as a DataTexture with the same settings they are the same picture)
      const t: Texture = (this.tex = bytes ? new DataTexture((img as TileBytes).data, img.width, img.height) : new CanvasTexture(img as HTMLCanvasElement));
      t.name = 'lobule field tile'; t.wrapS = t.wrapT = RepeatWrapping; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4;
      t.needsUpdate = true;
      this.mat.uniforms.tile!.value = t;
      // (a tile let go and left in a uniform is sent to the graphics chip again, a copy nothing deletes)
      if (!this.prev) this.mat.uniforms.tileB!.value = t;
    }
    // (laid while the neighbours are on screen, the tile comes in by an ease, never a pop; laid before they were shown, in the priming, it is whole at the first shown frame)
    this.readyGoal = 1;
    if (!this.live) this.mat.uniforms.ready!.value = 1;
  }
  private readyGoal = 0;
  private live = false;

  // The wide field frame's sharp tile (docs/approved/nrh-field.md): the camera's lock is its share, painted in its own worker, eased in when it lands, the quiet tile stands till then.
  private seen: { look: LookId; fs: FieldState; kind: StainKind | null } | null = null;
  private texS: Texture | null = null;
  private prevS: Texture | null = null;
  private texS2: Texture | null = null;
  private prevS2: Texture | null = null;
  private scarNow = 0;
  private scarGoal = 0;
  private nodLand: { a: TileBytes | HTMLCanvasElement | null; b: TileBytes | HTMLCanvasElement | null } = { a: null, b: null };
  private keyS = '';
  private kindS: StainKind | null = null;
  private swapS = false;
  private sharpK = 0;
  private sharpReady = 0;
  /** The lock on the wide field frame now, 0 to 1 (the pose's own `field`). */
  setSharp(k: number): void {
    const v = Math.min(1, Math.max(0, k));
    if (v === this.sharpK) return;
    const on = this.sharpK === 0 && v > 0;
    this.sharpK = v; this.writeSharp();
    if (on) this.wantSharp();
  }
  get sharpNow(): number { return this.sharpK; }
  /** The sharp tile's share as drawn (the camera's lock times the tile's own ease in): the lobule in focus goes by it. */
  get sharpShown(): number { return this.mat.uniforms.uSharp!.value as number; }
  private writeSharp(): void { this.mat.uniforms.uSharp!.value = this.sharpK * this.sharpReady; }
  /** The sharp tile for the state last asked of the quiet one (painted only when the state or the stain changed). */
  private wantSharp(): void {
    const s = this.seen;
    if (!s) return;
    if (isNodular(s.fs)) { this.wantNod(s); return; }
    this.nodGoal = false;
    const k = fieldKey(s.fs, s.look, s.kind);
    if (k === this.keyS) return;
    const stainChanged = this.kindS !== s.kind && this.texS !== null, swap = stainChanged && this.kindS !== null && s.kind !== null;
    this.keyS = k; this.kindS = s.kind;
    const ask = { look: s.look, fs: s.fs, stain: s.kind, sharp: true };
    if (this.clientS) {
      this.clientS.ask(ask, (t) => {
        if (this.keyS !== k) return;
        if (t) this.laySharp(t, stainChanged, swap, s.fs.su); else this.laySharpCanvas(s, stainChanged, swap);
        this.onTile?.();
      });
    } else this.laySharpCanvas(s, stainChanged, swap);
  }
  private nodGoal = false;
  private readonly nodStash = new Map<string, NodStash>();
  private nodBusy = false;
  /** The next slide is nodular: its tile pair (look and stain only) is painted now and kept as bytes, laid when the slide's patient arrives (never over the tile on screen). */
  prepNod(look: LookId, kind: StainKind | null): void {
    const cs = this.clientS, k = nodKey(look, kind, 0);
    // (one pair in flight at a time: a second ask would drop the first's answer, they share the two workers)
    if (!cs || this.nodBusy || k === this.keyS || this.nodStash.has(k) || [...this.nodStash.values()].some((x) => !(x.a && x.b))) return;
    const st: NodStash = { k, a: null, b: null };
    // (the pairs of the slide after next and the next may both be wanted: the last three are kept)
    this.nodStash.set(k, st);
    if (this.nodStash.size > 3) this.nodStash.delete(this.nodStash.keys().next().value as string);
    const fs: FieldState = { su: 0, pre: 0, post: 0, sin: 0, cong: 0 };
    for (const nod of [0, 1] as const) {
      cs.ask({ look, fs, stain: kind, sharp: true, nod, slot: nod + 1 }, (t) => {
        if (this.nodStash.get(k) !== st) return;
        st[nod ? 'b' : 'a'] = t ?? this.paintNodCanvas({ look, fs, kind }, nod);
      });
    }
  }
  /** The nodular field's two tiles (scar none, scar whole) for a look and stain: painted once, blended by the patient's own scar (uScar), so a change of state repaints nothing. */
  private wantNod(s: { look: LookId; fs: FieldState; kind: StainKind | null }): void {
    this.scarGoal = Math.min(1, s.fs.su / NOD_FULL);
    const k = nodKey(s.look, s.kind, 0);
    this.nodGoal = true;
    if (k === this.keyS) return;
    const stainChanged = this.kindS !== s.kind && this.texS !== null, swap = stainChanged && this.kindS !== null && s.kind !== null;
    this.keyS = k; this.kindS = s.kind; this.nodLand = { a: null, b: null };
    const st = this.nodStash.get(k);
    this.nodStash.delete(k);
    if (st?.a && st.b) {
      // (painted ahead for the slide before: laid at once)
      this.nodBusy = false;
      this.layNod(st.a, st.b, stainChanged, swap); this.onTile?.();
      return;
    }
    this.nodBusy = true;
    for (const nod of [0, 1] as const) {
      const ask = { look: s.look, fs: s.fs, stain: s.kind, sharp: true, nod, slot: nod + 1 };
      const land = (t: TileBytes | HTMLCanvasElement | null): void => {
        if (this.keyS !== k) return;
        this.nodLand[nod ? 'b' : 'a'] = t ?? this.paintNodCanvas(s, nod);
        if (this.nodLand.a && this.nodLand.b) { this.nodBusy = false; this.layNod(this.nodLand.a, this.nodLand.b, stainChanged, swap); this.onTile?.(); }
      };
      if (this.clientS) this.clientS.ask(ask, land); else land(null);
    }
  }
  private paintNodCanvas(s: { look: LookId; fs: FieldState; kind: StainKind | null }, nod: 0 | 1): HTMLCanvasElement | null {
    return paintFieldTile(s.look, s.fs, this.mk, FIELD_SHARP_R, s.kind, true, nod).cv;
  }
  private texOf(img: HTMLCanvasElement | TileBytes): Texture {
    const bytes = !(typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) && 'data' in img;
    const t: Texture = bytes ? new DataTexture((img as TileBytes).data, img.width, img.height) : new CanvasTexture(img as HTMLCanvasElement);
    t.name = 'lobule field sharp tile'; t.wrapS = t.wrapT = RepeatWrapping; t.flipY = false; t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  private layNod(a: HTMLCanvasElement | TileBytes, b: HTMLCanvasElement | TileBytes, stainChanged: boolean, swap: boolean): void {
    const u = this.mat.uniforms;
    if (u.uNod!.value !== 1) { this.scarNow = this.scarGoal; u.uScar!.value = this.scarNow; }   // (the first tiles of a nodular patient show the scar they have, they do not grow it)
    this.prevS?.dispose(); this.prevS2?.dispose(); this.prevS = this.prevS2 = null; this.morphT = -1; (u.uMorph!.value as Vector2).set(0, 0);
    if (stainChanged && this.texS) {
      this.prevS = this.texS; this.prevS2 = this.texS2 ?? this.texS;
      u.tileSB!.value = this.prevS; u.tileSB2!.value = this.prevS2; this.swapS = swap; u.uXfS!.value = Number(this.triOnNow());
    } else { this.texS?.dispose(); if (this.texS2 !== this.texS) this.texS2?.dispose(); u.uXfS!.value = 0; }
    this.texS = this.texOf(a); this.texS2 = this.texOf(b);
    u.tileS!.value = this.texS; u.tileS2!.value = this.texS2; u.uNod!.value = 1;
    if (!this.prevS) { u.tileSB!.value = this.texS; u.tileSB2!.value = this.texS2; }
    this.sharpGoal = 1;
  }
  private laySharpCanvas(s: { look: LookId; fs: FieldState; kind: StainKind | null }, stainChanged: boolean, swap: boolean): void {
    const { cv } = paintFieldTile(s.look, s.fs, this.mk, FIELD_SHARP_R, s.kind, true);
    if (cv) this.laySharp(cv, stainChanged, swap, s.fs.su);
  }
  private laySharp(img: HTMLCanvasElement | TileBytes, stainChanged: boolean, swap: boolean, su = 0): void {
    const bytes = !(typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) && 'data' in img;
    const u = this.mat.uniforms;
    if (u.uNod!.value === 1) {
      u.uNod!.value = 0;
      if (this.texS2 !== this.texS) this.texS2?.dispose();
      this.texS2 = null; this.prevS2?.dispose(); this.prevS2 = null;
    }
    // (the patient eases through several states while one press settles, each painted and landing in turn: a morph in flight keeps its first tile as its start and only takes the newer tile
    //  as its end, so the scar grows once, from the tile first shown to the last, never restarting from a half-grown one)
    const retarget = !stainChanged && this.morphT >= 0 && this.prevS !== null;
    if (retarget) this.texS?.dispose();
    else { this.prevS?.dispose(); this.prevS = null; this.morphT = -1; (u.uMorph!.value as Vector2).set(0, 0); this.suFrom = this.suShown; }
    if (retarget) {
      this.morphT = Math.min(this.morphT, 0.6); this.morphKind = Math.abs(su - this.suFrom) < 0.01 ? 2 : su > this.suFrom ? 1 : -1;
    } else if (stainChanged && this.texS) {
      this.prevS = this.texS; u.tileSB!.value = this.prevS; this.swapS = swap; u.uXfS!.value = Number(this.triOnNow());
    } else if (this.texS && this.sharpReady >= 1) {
      // (a new state on the wide frame: the old tile stays and the new one comes in by a morph, the scar growing out from the tracts or receding to them, never a swap)
      this.prevS = this.texS; u.tileSB!.value = this.prevS; u.uXfS!.value = 0;
      this.morphT = 0; this.morphKind = Math.abs(su - this.suShown) < 0.01 ? 2 : su > this.suShown ? 1 : -1;
    } else { this.texS?.dispose(); u.uXfS!.value = 0; }
    this.suShown = su;
    const t: Texture = (this.texS = bytes ? new DataTexture((img as TileBytes).data, img.width, img.height) : new CanvasTexture(img as HTMLCanvasElement));
    t.name = 'lobule field sharp tile'; t.wrapS = t.wrapT = RepeatWrapping; t.flipY = false; t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4;
    t.needsUpdate = true;
    u.tileS!.value = t;
    if (!this.prevS) u.tileSB!.value = t;
    if (!this.texS2) u.tileS2!.value = u.tileSB2!.value = t;   // (the pair's uniforms hold no tile let go)
    this.sharpGoal = 1;
  }
  private sharpGoal = 0;
  private morphT = -1;
  private morphKind = 0;
  private suShown = 0;
  private suFrom = 0;
  private triOnNow(): boolean { return this.triOn; }
  /** The sharp tile's crossfade follows the stain's amount, as the quiet one's (setStain). */
  private stepSharpStain(e: number, w?: StainWeights): void {
    if (!this.prevS) return;
    const u = this.mat.uniforms, done = this.swapS ? (w && this.kind ? w[this.kind] : 1) : this.triOn ? e : 1 - e;
    u.uXfS!.value = 1 - done;
    if (done >= 1) {
      this.prevS.dispose(); if (this.prevS2 !== this.prevS) this.prevS2?.dispose();
      this.prevS = this.prevS2 = null; this.swapS = false; u.uXfS!.value = 0; u.tileSB!.value = u.tileS!.value; u.tileSB2!.value = u.tileS2!.value;
    }
  }
  /** Whether the neighbours are on screen (the view's setVisible). */
  setLive(on: boolean): void { this.live = on; if (!on && this.readyGoal === 1) this.mat.uniforms.ready!.value = 1; }
  /** Eases the tile in when it landed late (FIELD_IN_MS); true while it moves. */
  step(dt: number): boolean {
    // (the cells take over their place at the regular lattice's own picture, uVor 0, where the two plates draw the same: then the tissue moves into the cells, and back the same way)
    const vu = this.vorMat.uniforms.uVor!, vv = vu.value as number, vg = this.vorGoal;
    let moving = false;
    if (vv !== vg) { const k = dt / VORONOI_MS; vu.value = Math.abs(vg - vv) <= k ? vg : vv + Math.sign(vg - vv) * k; moving = true; }
    if (this.sharpReady !== this.sharpGoal && this.texS) {
      this.sharpReady = Math.min(this.sharpGoal, this.sharpReady + dt / FIELD_IN_MS); this.writeSharp(); moving = true;
    }
    if (this.nodGoal && this.scarNow !== this.scarGoal) {
      const k = dt / FIELD_MORPH_MS;
      this.scarNow = Math.abs(this.scarGoal - this.scarNow) <= k ? this.scarGoal : this.scarNow + Math.sign(this.scarGoal - this.scarNow) * k;
      this.mat.uniforms.uScar!.value = this.scarNow; moving = true;
    }
    if (this.morphT >= 0) {
      this.morphT = Math.min(1, this.morphT + dt / FIELD_MORPH_MS);
      const m = this.mat.uniforms.uMorph!.value as Vector2;
      if (this.morphT >= 1) {
        this.morphT = -1; m.set(0, 0); this.prevS?.dispose(); this.prevS = null; this.mat.uniforms.tileSB!.value = this.mat.uniforms.tileS!.value;
      } else m.set(this.morphT, this.morphKind);
      moving = true;
    }
    const u = this.mat.uniforms.ready!, v = u.value as number;
    if (v === this.readyGoal) return moving;
    u.value = Math.min(this.readyGoal, v + dt / FIELD_IN_MS);
    return true;
  }

  /** The surround's grey in a lens other than Pressure, k 0 (as drawn) … 1 (the lens's grey liver): the surroundGrade. */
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

  dispose(): void {
    this.prevS?.dispose(); this.texS?.dispose(); this.texS2?.dispose(); this.prevS2?.dispose(); this.clientS?.dispose(); this.prev?.dispose(); this.tex?.dispose();
    this.mat.dispose(); this.mesh.geometry.dispose(); this.vorMat.dispose(); this.voronoi.geometry.dispose();
  }
}
