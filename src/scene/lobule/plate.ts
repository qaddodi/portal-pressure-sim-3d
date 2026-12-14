// The lobule's tissue painting: the 2D app's own painter (lobule-paint.js paintLobule, copied by the retired copy script) paints the hepatocyte plates, their membranes
// and nuclei, the nutmeg of congestion, the collagen of fibrosis and cirrhosis and the stellate cells into a canvas, once per state ("drawn once into a cached canvas,
// never per frame"); the 3D lobule (micro3d/lobule3d.ts) lays it under its cells with the shader here.
import { CEL_TISSUE_GLSL } from './cel.ts';
import { CEL_LIGHT_GLSL } from '../cel-glsl.ts';
import { LOB_CLIP_FS_GLSL, LOB_CLIP_VS_GLSL, LOB_WARP_GLSL } from './geometry.ts';
import { LOBULE_R } from './sizes.ts';
/** The lobule's radius in the plate's local units, for the warp (geometry.ts lobWarp). */
const WARP_R = LOBULE_R.toFixed(4);
import { COLL_EDGE_LO, COLL_LOD_SEPTA, COLL_LOD_TRACT, COLL_EDGE_TOP, COLL_RELIEF_G, RELIEF_D_PX, RELIEF_GLSL, RELIEF_LOD } from './relief.ts';
import { FADE_GLSL } from '../materials/shaders.ts';
import { BufferGeometry, DataTexture, Float32BufferAttribute, Vector2, Vector4 } from 'three';
import { paintWorldInto, useTokens } from './from2d/lobule-paint.generated.js';
import type { LobuleNet, Course, P2 } from './geometry.ts';
import { lookColours } from './lz-colours.ts';
import { cvBandGlsl } from './cv-band.ts';
import { DISC_R } from './widths.ts';
import { GROW_H } from './growth.ts';
import type { LookId } from '../../looks/looks.ts';
import { OKLAB_GLSL } from './oklab-glsl.ts';
import { retPlateRgb, hnePlateRgb, STROMA_GLSL } from './trichrome.ts';
import type { StainKind } from './trichrome.ts';
import { TRI_COVER, TRI_DENSITY, TRI_DENSITY_GAIN, TRI_DENSITY_STRENGTH, TRI_STREAK, triPlateRgb } from './trichrome.ts';

/** The painting's world units per lobule radius: the 2D app's lobule is about this many CSS px across on an iPad, so every pixel rule in its painter
 *  (a 0.6 px membrane, a 0.9 px nucleus at least, the fibres' widths) lands as it does in 2D. */
export const PLATE_S = 400;
/** The canvas covers the lobule out to this many radii each way: the hexagon's own fill reaches 1.015, but a portal tract's scar rings its corner whole (out to rt x 1.7 x 1.08 = 0.18 past it at the most), so
 *  the canvas reaches past that: at 1.04 the scar was cut off square just outside the hexagon (Mohammad 20 Nov: "it's clipped like at the hexagon"). */
export const PLATE_BOX = 1.22;
/** How far past the lobule's hexagon (in lobule radii) its collagen takes to fade out: the tracts at the corners and the bundles that reach out
 *  end in a soft fade into the lobule, not a stain on the ground. */
export const COLL_HEX_FADE = 0.16;
/** The canvas's side in pixels: a whole lobule at twice the fit on an iPad Pro stays sharp; mipmapped for the fit. */
export const PLATE_PX = 2048;
/** The plate's depth under the courses (the vessels lie at 0, their lowest edge about -0.07 when congested zone 3 dilates). */
export const PLATE_Z = -0.1;

/** The tissue values the painting reads (lobule-paint.js P.m), and the layers it draws. */
export interface PlateState { congU: number; septU: number; fibSin: number; act: number; fibPre: number; fibPost: number }

/** What the tissue plate is painted for: the congestion, the stellate cells and the Disse lining only. The collagen that grows (septa, tracts, vein) is the 3D lobule's own layer,
 *  never in the plate, so those three are 0 in every plate's key (lobule3d.ts plateGoal, and the plate painted ahead for the next slide: lobule/next-plate.ts). */
export const tissuePlate = (s: PlateState): PlateState => ({ ...s, septU: 0, fibPre: 0, fibPost: 0 });

/** A state rounded to the steps the painting is redone at (1/32 of each value: finer than the eye sees on the plates, coarse enough that an easing
 *  model asks for a handful of paintings, not one a frame). */
export function plateKey(s: PlateState, look: LookId): string {
  const q = (x: number) => Math.round(Math.min(1, Math.max(0, x || 0)) * 32);
  return `${look}|${q(s.congU)},${q(s.septU)},${q(s.fibSin)},${q(s.act)},${q(s.fibPre)},${q(s.fibPost)}`;
}
const unkey = (k: string): PlateState => { const v = k.split('|')[1]!.split(',').map((x) => Number(x) / 32); return { congU: v[0]!, septU: v[1]!, fibSin: v[2]!, act: v[3]!, fibPre: v[4]!, fibPost: v[5]! }; };

/** The plate's one quantiser for a live goal: steps of 1/32 with hysteresis, so a value sitting on the line between two steps (a live model's does, every frame) keeps ONE step and so one painting.
 *  A value leaves its step only when it is 0.75 of a step away (more than the half a plain rounding uses), and 0 and 1 are exact. The field's tile has the same rule (field.ts fieldQuantizer, 2D's fsQ). */
export function plateQuantizer(): (s: PlateState) => PlateState {
  const last: Partial<PlateState> = {};
  const q = (k: keyof PlateState, x: number): number => {
    const v = Math.min(1, Math.max(0, x || 0)), o = last[k];
    if (v === 0 || v === 1) return (last[k] = v);
    return o !== undefined && Math.abs(v - o) < 0.75 / 32 ? o : (last[k] = Math.round(v * 32) / 32);
  };
  return (s) => ({ congU: q('congU', s.congU), septU: q('septU', s.septU), fibSin: q('fibSin', s.fibSin), act: q('act', s.act), fibPre: q('fibPre', s.fibPre), fibPost: q('fibPost', s.fibPost) });
}

/** Scene radii of the sinusoids (the view's RAD, in lobule radii): the space of Disse's collagen follows them. */
export interface SinCourse { c: Course; r: number }

/** The lobule's shape in the painter's world units (lobule-zoom.js worldShape), from the 3D network: centre at 0, y down, PLATE_S per radius. */
export function plateShape(net: LobuleNet) {
  const S = PLATE_S, sc = (p: P2): [number, number] => [p[0] * S, p[1] * S];
  return {
    R: S, cx: 0, cy: 0, rt: net.rt * S, rs0: net.rs0 * S, rcv0: net.rcv0 * S,
    lobules: [{ x: 0, y: 0, corners: net.corners.map(sc) }],
    cells: net.cells.map((k) => ({ x: k.x * S, y: k.y * S, a: k.a, l: k.l * S, w: k.w * S, tone: k.tone, nu: k.nu, q: k.q, drop: k.drop, jx: k.jx, jy: k.jy, ja: k.ja })),
    hsc: net.stellate.map((k) => ({ x: k.x * S, y: k.y * S, a: k.a, nx: k.nx, ny: k.ny })),
    septaPC: net.septa.map((pts) => ({ pts: pts.map(sc) })),
  };
}

/** What paintLobule reads for a state and a look (lobule-zoom.js worldInput). */
export function plateInput(G: ReturnType<typeof plateShape>, sins: readonly SinCourse[], cvR: number, s: PlateState, look: LookId, stain: StainKind | boolean | null = null) {
  const kind: StainKind | null = stain === true ? 'trichrome' : stain === false ? null : stain;
  const L = lookColours(look), S = PLATE_S;
  const bg = L.text('--stage-bg') ? L.rgb01('--stage-bg') : L.rgb01('--bg');
  return {
    m: { congU: s.congU, septU: s.septU, fibSin: s.fibSin, act: s.act, fibPre: s.fibPre, fibPost: s.fibPost },
    G, dark: L.dark, zonesOn: false,   // (the Zones layer is its own overlay, so it eases in and out with no new painting: zones.ts)
    // (a stain: its collagen, Disse's lining and gap, trichrome.ts, reticulin.ts)
    rgb: { bg, gap: L.rgb01('--og-liver-2'), cell: L.rgb01('--og-liver-1'), col: L.rgb01('--lz-septum'), dis: L.rgb01('--collagen'),
      ...(kind === 'trichrome' ? triPlateRgb(L.dark) : kind === 'reticulin' ? retPlateRgb() : kind === 'hne' ? hnePlateRgb() : null) },
    sin: s.fibSin > 0.05 ? sins.map(({ c, r }) => ({ pts: c.pts.map((p) => [p[0] * S, p[1] * S]), r: r * S })) : [],
    cvIn: s.fibPost > 0.05 ? cvR * S : 0,
  };
}

/** The one painting of a state (2D's painter): the page, the worker and the tests all paint through here. The central vein's collagen is not painted, cv-band.ts draws it from its radius. */
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function paintPlateWorld(w: Ctx2D, n: number, sc: number, bx: number, by: number, input: ReturnType<typeof plateInput> & { zonesOn?: boolean }): void {
  paintWorldInto(w, n, sc, bx, by, input);
}

/** Paints one state of the tissue into a 2D context the size of the plate's canvas (n × n). */
export function paintPlate(ctx: CanvasRenderingContext2D, n: number, G: ReturnType<typeof plateShape>, sins: readonly SinCourse[], cvR: number, s: PlateState, look: LookId): void {
  const L = lookColours(look);
  useTokens((name: string, a?: number | string) => L.tk(name, a));
  const B = PLATE_BOX * PLATE_S, sc = n / (2 * B);
  paintPlateWorld(ctx, n, sc, -B, -B, plateInput(G, sins, cvR, s, look));
}

/** The ONE world light (cel-glsl.ts CEL_LIGHT) in the plate's own x (right) and y (up) axes, handed to the fragment as `vL`: the relief of the collagen (relief.ts) is lit from the same side as every lit surface, and it
 *  stays put when the camera moves and follows the plate when the lobule turns. */
export const PLATE_LIGHT_GLSL = /* glsl */ `
${CEL_LIGHT_GLSL}
varying vec2 vL;
vec2 plateLight() { return vec2(dot(CEL_LIGHT, normalize((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz)), dot(CEL_LIGHT, normalize((modelMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))); }
`;

/** The central vein's scar takes its place on the plate by where it lies (its own vertices, before the vein's scale): the plate's plane is `uSide` across, centred. */
export const LOBULE_SCAR_VS = /* glsl */ `
uniform float uSide;
varying vec2 vUv;
${PLATE_LIGHT_GLSL}
${LOB_WARP_GLSL}
${LOB_CLIP_VS_GLSL}
void main() {
  vLobP = vec2(position.x, -position.y) / ${WARP_R}; vUv = position.xy / uSide + 0.5; vL = plateLight();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(lobWarpPos(position, ${WARP_R}), 1.0);
}`;
export const LOBULE_PLATE_VS = /* glsl */ `
varying vec2 vUv;
${PLATE_LIGHT_GLSL}
${LOB_WARP_GLSL}
${LOB_CLIP_VS_GLSL}
void main() {
  vLobP = vec2(position.x, -position.y) / ${WARP_R}; vUv = uv; vL = plateLight();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(lobWarpPos(position, ${WARP_R}), 1.0);
}`;
// (The canvas is sent premultiplied, so its transparent edge filters to nothing rather than to a dark fringe; the colours are the canvas's sRGB as they are,
// as the cel shaders write theirs.)
/** The plate's edge line: the tissue's own colour times SHADE, mixed in at K at most (no dark casing on collagen: Mohammad 20 Nov). */
export const PLATE_EDGE_SHADE = 0.8, PLATE_EDGE_K = 0.6;
export const LOBULE_PLATE_FS = /* glsl */ `
${CEL_TISSUE_GLSL}
${OKLAB_GLSL}
const float PLATE_EDGE_SHADE = ${PLATE_EDGE_SHADE.toFixed(3)};
const float PLATE_EDGE_K = ${PLATE_EDGE_K.toFixed(3)};
${FADE_GLSL}
varying vec2 vL;   // the world light in the plate's own x and y (PLATE_LIGHT_GLSL)
${RELIEF_GLSL}
${cvBandGlsl(2 * PLATE_BOX)}
${LOB_CLIP_FS_GLSL}
uniform sampler2D map;
uniform sampler2D mapB;   // the plate being crossfaded in, mixB of the way (0: none): one sampling of both, so the mix of two premultiplied plates is whole at every step (alpha (1-e)A + eB, never a gap)
uniform float mixB;
uniform float opacity;
uniform sampler2D mapC;    // the collagen atlas (collagen-paint.ts: the tracts on the left plate, the septa on the right): the painter's three soft passes and its fibres
uniform sampler2D mapCB;   // its twin for a crossfade (the same texture when only the tissue changed); sampled in collagenAt, so it must be declared (Plan 28: it was not, and the device refused the program)
uniform sampler2D mapT;    // the arrival times (collagen-tau.ts): R the septa's, G the tracts', B the vein's (255 never)
uniform vec3 uP;           // the growth of the three channels now (growth.ts: eased on the clock, so a change of fibrosis shows more or less of the one layer and repaints nothing)
uniform vec3 uBase;     // the tissue the plate lies on (the cells' tone): the scar of the central vein, which lies over a pool and not over cells, takes the band over it
uniform float uBaseK;   // 1: the central vein's scar mesh (cv-band.ts inside the wall, over uBase), 0: the marks plate (the tissue and the collagen layer, then cv-band.ts past the wall)
uniform float uTri;       // the Trichrome lens, 0 off to 1 on (eased; trichrome.ts): the collagen takes the stain's blues by its density, and covers the cells under it
// uStainRet 1: the stain shown is the Reticulin (stain.ts, reticulin.ts): the strands' right half is its pale mauve-grey and black, uTri its amount;
// the Trichrome's own relief and density are not used
uniform float uStainRet;
// uStainTri: the Trichrome's share of the stain on screen (stainWeights): its own relief colour goes only with it (H&E and the Reticulin take the plain relief)
uniform float uStainTri;
uniform vec3 uTriLoose;   // its young, loose collagen
uniform vec3 uTriBase;    // its collagen's own blue
uniform vec3 uTriDense;   // its old, dense collagen
uniform vec2 uTriRef;     // the painter's mean collagen luma (septa, tracts): the fibre streaks are measured against it
uniform vec3 uTriCyto3;   // the cytoplasm under the collagen (zone 3 and zone 1), so the nuclei and membranes fade out with its coverage
uniform vec3 uTriCyto1;
// The collagen strand by strand (strands.ts, Mohammad's pick of 30 Nov 2026, "richer B"): the colour layer two plates wide (the look's left, the stain's right),
// its twin for a look's crossfade, and the arrival times (R septa as G, G tracts, B vein; stored x 0.97). uStrK 1: these replace the painter's collagen.
uniform sampler2D uStr;
uniform sampler2D uStrB;
uniform sampler2D uStrT;
// the detail window (strand-detail.ts): the half of the strands on screen painted again for the zoom, in a window of the plate;
// uDet: its corner (u, v from the top), its side, how much of it shows (0: none); uDetHalf: 1 when it holds the stain's half, 0 the look's
// (it shows only with the half it holds)
uniform sampler2D uStrD;
// the tissue's own window (mapD, with uDetT 1): the plate's painting again at the same window, with the same fade uDet.w
uniform sampler2D mapD;
uniform float uDetT;
uniform vec4 uDet;
// the window under it (strand-detail-layer.ts): the one a new window of the same strands crosses over after a pan, held whole until the new one is whole, so nothing both cover goes soft between
uniform sampler2D uStrD0;
uniform sampler2D mapD0;
uniform float uDetT0;
uniform vec4 uDet0;
uniform float uDetHalf;
uniform float uStrK;
uniform float uTG;          // the tract rings' growth (strands.ts tractRingG of uP.y and uSG, set each frame)
uniform float uVG;          // the vein rings' growth (strands.ts veinRingG of uP.z and uSG)
uniform float uSG;          // the septa's stage G (strands.ts septaG of uP.x, set each frame)
// the normal stroma under a stain (trichrome.ts STROMA_GLSL): the tracts' and the vein's strands in place, never a reveal front
${STROMA_GLSL}
uniform float uDpr;   // the renderer's pixel ratio (micro3d/cel3d.ts MICRO_DPR): the clean line is LINE_MIN CSS px on every screen
varying vec2 vUv;
const float GROW_H = ${GROW_H.toFixed(3)};   // the front's half width (growth.ts)
const float PLATE_PXF = ${PLATE_PX.toFixed(1)};   // the plate's side in pixels: a uv step of 1 is this many plate px
float front(float t, float p) { return t > 0.995 ? 0.0 : smoothstep(t - GROW_H, t + GROW_H, p); }
float frontS(float t, float p) { return t > 0.995 ? 0.0 : smoothstep(t - 0.022, t + 0.022, p); }   // (the strands' own narrow front: strands.ts STRAND_FRONT_H)
// the tissue at a point: the two plates of a crossfade mixed, premultiplied (the collagen is not in it: collagenAt, so no edge, ink or tone step of the tissue's ever lands on a band)
vec4 plateAt(vec2 uv, float bias) {
  if (uBaseK > 0.5) return vec4(0.0);   // (the vein's scar mesh holds no tissue and none of the collagen layer: its band is cv-band.ts, in main)
  vec4 a = texture2D(map, uv, bias);
  if (mixB > 0.0) { a = mix(a, texture2D(mapB, uv, bias), mixB); }
  // (the window, where it holds the tissue: the same painting at the zoom's own resolution; its levels follow its own texel size, so the same bias is the same blur in the world)
  if (uDetT0 > 0.5 && uDet0.w > 0.0) {
    vec2 q0 = vec2((uv.x - uDet0.x) / uDet0.z, 1.0 - ((1.0 - uv.y) - uDet0.y) / uDet0.z);
    float kw0 = uDet0.w * smoothstep(0.0, 0.03, min(min(q0.x, 1.0 - q0.x), min(q0.y, 1.0 - q0.y)));
    a = mix(a, texture2D(mapD0, clamp(q0, 0.0, 1.0), bias), kw0);
  }
  if (uDetT > 0.5 && uDet.w > 0.0) {
    vec2 q = vec2((uv.x - uDet.x) / uDet.z, 1.0 - ((1.0 - uv.y) - uDet.y) / uDet.z);
    float kw = uDet.w * smoothstep(0.0, 0.03, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)));
    a = mix(a, texture2D(mapD, clamp(q, 0.0, 1.0), bias), kw);
  }
  return a;
}
vec4 plateTex(vec2 uv) { return plateAt(uv, 0.0); }
vec4 plateTexLod(vec2 uv, float bias) { return plateAt(uv, bias); }
// The collagen over the tissue, mock C "Raised relief" (Mohammad, 23 Nov 2026: "this is NOT C"; fibrosis-color-mocks/render.mts C and PLAN-C-raised-relief.md, built as 606d60f4): the painter's own soft passes and fibres, premultiplied, as much as has grown; where the layer is faint its edge takes a softer
// copy of itself (three mip levels coarser) so the passes blend into the cells; the collagen's height is its own alpha at mip 3, and its slope against the ONE world light lifts the colour on the lit side and deepens it on the shade side (reliefS, reliefColour: no step). main keeps the collagen out of the
// cel step and the edge line. Every derivative and bias sample here is taken in main before the dissolve's discard.
//   septa: how much of a band shows is its arrival time (front) at the pixel; tracts: the disc is round about each hexagon corner, so its reveal is the pixel's distance from the nearest corner against the front's radius at this growth
float gCov = 0.0;     // what collagenAt found: its coverage here (the layers' alpha as laid over the tissue, 0 with none grown) and the share of each layer that has grown (x septa, y tracts)
vec2 gFr = vec2(0.0);
float gWs = 1.0;      // the septa's share of the collagen here (the tracts have the rest)
vec4 collAt(vec2 uvx, float bias) {
  vec4 b = texture2D(mapC, uvx, bias);
  return mixB > 0.0 ? mix(b, texture2D(mapCB, uvx, bias), mixB) : b;
}
// The band's alpha profile, smooth (Mohammad, 23 Nov 2026: "banded, looks like glow ... fibrous bands of varying intensity, fade"): the painter lays a band in three passes, so its alpha steps 0.12, 0.33, 0.67 and its union with a neighbour has corners. The alpha is taken from a coarse copy (two mips: 3 and 4 for the septa, an 8 to 16 px blur, about the pass spacing of a band; 0 and 1 for the tracts, whose bundles are a fifth of that) through one smooth monotone curve
// that drops the faint outer pass (the wide pale apron) and eases up to the dense core; only deep inside a band, where the coarse alpha is dense, is the painter's own alpha (with its fibre streaks) shown, blended in smoothly. The COLOUR stays the painter's own.
float collEdgeA(float a) { return ${COLL_EDGE_TOP.toFixed(3)} * smoothstep(${COLL_EDGE_LO.toFixed(3)}, ${COLL_EDGE_TOP.toFixed(3)}, a); }
vec4 softPass(vec4 sharp, vec2 uvx, float lod) {
  vec4 soft = 0.5 * (collAt(uvx, lod) + collAt(uvx, lod + 1.0));
  float a = mix(collEdgeA(soft.a), sharp.a, smoothstep(0.45, 0.65, soft.a));
  vec3 col = mix(soft.rgb / max(soft.a, 1e-4), sharp.rgb / max(sharp.a, 1e-4), smoothstep(0.0, 0.02, sharp.a));
  return vec4(col * a, a);
}
// The central vein's collagen is painted at the vein's nominal wall radius (collagen-paint.ts paintVein) and lies in the tracts' plate; its place follows the live wall: about the vein's centre the uv is scaled by nominal / live wall radius (only near the vein, where nothing else is painted)
const float CV_NOM = ${DISC_R.cv.toFixed(6)};
vec2 veinUv(vec2 uv) {
  float kz = 1.0 - smoothstep(0.45, 0.55, length(uv - 0.5) * CV_SPAN);
  return 0.5 + (uv - 0.5) * mix(1.0, CV_NOM / max(uCv.y, 1e-4), kz);
}
// where the vein's collagen may lie: from the live lumen's edge outward (the lumen closes in as the cuff grows out, cv-band.ts), soft at the edge; its growth is the arrival times' (strand by strand), not a radius
float veinInner(float rv) {
  float h = 0.012;
  return smoothstep(uCv.x - h, uCv.x + h, rv) * uCv.w;
}
vec4 collagenAt(vec2 uv) {
  gCov = 0.0; gFr = vec2(0.0);
  if (uP.x + uP.y + uP.z <= 0.0) return vec4(0.0);
  // (the collagen atlas is two plates wide: the tracts on the left, the septa on the right)
  vec2 uvV = veinUv(uv), uvT = vec2(uvV.x * 0.5, uvV.y), uvS = vec2(0.5 + uv.x * 0.5, uv.y);
  vec4 cu = collAt(uvT, 0.0), cs = collAt(uvS, 0.0);
  // (the painter's three passes end in hard terraces: the alpha of a faint pass takes a softer copy of itself (three mip levels coarser) so the passes blend into the cells, the dense core stays as painted; the COLOUR stays the painter's own, fibre streaks and all, as in the mock)
  cs = softPass(cs, uvS, ${COLL_LOD_SEPTA.toFixed(1)});
  cu = softPass(cu, uvT, ${COLL_LOD_TRACT.toFixed(1)});
  float fs = front(texture2D(mapT, uv).r * (255.0 / 254.0), uP.x) * (0.75 + 0.25 * uP.x);
  // the tracts and the vein: each bundle's strands arrive one after another from its anchor (collagen-tau.ts G and B, read where the collagen is: the vein's own scale), the first arrival easing in, so nothing pops
  vec2 tt = texture2D(mapT, uvV).gb * (255.0 / 254.0);
  float ft = max(front(tt.x, uP.y), front(tt.y, uP.z) * veinInner(length(uv - 0.5) * CV_SPAN));
  gCov = max(cs.a * fs, cu.a * ft); gFr = vec2(fs, ft);
  gWs = cs.a * fs / max(cs.a * fs + cu.a * ft, 1e-4);
  // (the septa first, the tracts over them, as the painter lays them)
  return cu * ft + cs * fs * (1.0 - cu.a * ft);
}
const float RELIEF_EDGE = ${(RELIEF_D_PX / PLATE_PX).toFixed(6)};
// the collagen's height at a point, as a rope: its layers' alpha at level RELIEF_LOD (a 16 px blur, the band's profile), each as much as has grown (fr, set by collagenAt at the pixel)
float reliefH(vec2 uv, vec2 fr) {
  // (kept half a mip-3 texel inside the plate: the atlas holds the two plates side by side, and a septum's corner band reaches the plate's left and right edge, so a sample across the seam would read the other plate's edge as a cliff)
  uv = clamp(uv, vec2(RELIEF_EDGE), vec2(1.0 - RELIEF_EDGE));
  vec2 uvV = veinUv(uv), uvT = vec2(uvV.x * 0.5, uvV.y), uvS = vec2(0.5 + uv.x * 0.5, uv.y);
  vec4 cu = textureLod(mapC, uvT, ${RELIEF_LOD.toFixed(1)}), cs = textureLod(mapC, uvS, ${RELIEF_LOD.toFixed(1)});
  if (mixB > 0.0) { cu = mix(cu, textureLod(mapCB, uvT, ${RELIEF_LOD.toFixed(1)}), mixB); cs = mix(cs, textureLod(mapCB, uvS, ${RELIEF_LOD.toFixed(1)}), mixB); }
  return collEdgeA(cs.a) * fr.x + collEdgeA(cu.a) * fr.y;
}
// the slope of that height per plate pixel (x right, y up): 8 fetches, once per fragment
vec2 reliefSlope(vec2 uv, vec2 fr) {
  vec2 d = vec2(${RELIEF_D_PX.toFixed(1)} / ${PLATE_PX.toFixed(1)});
  return vec2(reliefH(uv + vec2(d.x, 0.0), fr) - reliefH(uv - vec2(d.x, 0.0), fr), reliefH(uv + vec2(0.0, d.y), fr) - reliefH(uv - vec2(0.0, d.y), fr)) / ${(2 * RELIEF_D_PX).toFixed(1)};
}
// the lightness jump across one device pixel's neighbourhood of the painted tissue: 0 flat, large at a line
float plateEdge(vec2 uv, vec2 uvPerPx, float dpr) {
  vec2 o = uvPerPx * CEL_LINE_MIN * dpr * 0.5;
  float a = celLight(plateTex(uv + vec2(o.x, 0.0)).rgb), b = celLight(plateTex(uv - vec2(o.x, 0.0)).rgb);
  float c = celLight(plateTex(uv + vec2(0.0, o.y)).rgb), d = celLight(plateTex(uv - vec2(0.0, o.y)).rgb);
  return length(vec2(a - b, c - d));
}
// The Trichrome stain (docs/approved/trichrome.md): the painter's fibre streaks kept as lightness on the stain's blue, loose collagen pale and dense deep by the relief's height (0 to 1)
vec3 triStain(vec3 c, float hb, float ws) {
  float ref = max(mix(uTriRef.y, uTriRef.x, ws), 0.05);
  vec3 base = liftL(uTriBase, (dot(c, vec3(0.299, 0.587, 0.114)) / ref - 1.0) * ${TRI_STREAK.toFixed(3)});
  float k = smoothstep(${TRI_DENSITY[0].toFixed(3)}, ${TRI_DENSITY[1].toFixed(3)}, hb);
  vec3 aged = k < 0.5 ? mix(uTriLoose, base, k * 2.0) : mix(base, uTriDense, (k - 0.5) * 2.0);
  return mix(base, aged, ${TRI_DENSITY_STRENGTH.toFixed(3)});
}
// how far out across the hexagon (0 centre, 1 edge): the cytoplasm's zone
float triHex(vec2 uv) {
  vec2 l = (uv - 0.5) * ${(2 * PLATE_BOX).toFixed(4)}; float m = 0.0;
  for (int k = 0; k < 6; k++) { float a = 0.5235988 + float(k) * 1.0471976; m = max(m, (l.x * cos(a) + l.y * sin(a)) / 0.8660254); }
  return m;
}
vec3 triRelief(vec3 c, float s) { return liftL(c, s > 0.0 ? 0.09 * s : 0.12 * s); }
void main() {
  // (every derivative first, before the dissolve's discard and the empty-texel return: a quad whose other pixels were dropped gives a garbage fwidth on a device that drops the lane,
  // tests/no-derivative-after-discard.test.ts)
  // the central vein's own band (cv-band.ts): its radius in lobule radii, and one device pixel of it (a derivative, so read here, before any discard)
  vec4 p = plateTex(vUv);
  vec2 uvC = uBaseK > 0.5 ? 0.5 + (vUv - 0.5) * uScarK : vUv;   // (the scar mesh is scaled by the vein's own scale, its uv is not: the plate's own place of this pixel)
  vec4 kl = collagenAt(uvC);   // (the collagen over the tissue, premultiplied, the painter's soft passes; it also sets gCov and gFr)
  float cov = gCov; vec2 fr = gFr;
  if (uStrK > 0.5) {
    // (strands.ts: STRAND_T_MAX 0.97; tests/strands.test.ts pins the twin)
    vec3 at = texture2D(uStrT, uvC).rgb / 0.97;
    float vis = max(max(max(frontS(at.r, uSG), frontS(at.g, uTG)), frontS(at.b, uVG)), stromaVis(uvC, at));
    vec2 uvL = vec2(uvC.x * 0.5, uvC.y), uvR = vec2(0.5 + uvC.x * 0.5, uvC.y);
    vec4 sn = texture2D(uStr, uvL), st = texture2D(uStr, uvR);
    if (mixB > 0.0) { sn = mix(sn, texture2D(uStrB, uvL), mixB); st = mix(st, texture2D(uStrB, uvR), mixB); }
    // (the window: read here with the other textures, before any discard; where it shows, its sharper picture of the same strands replaces the plate's, the plate's arrival times still gating it)
    vec2 qd = vec2((uvC.x - uDet.x) / uDet.z, 1.0 - ((1.0 - uvC.y) - uDet.y) / uDet.z);
    vec4 sd = texture2D(uStrD, clamp(qd, 0.0, 1.0));
    float kd = uDet.w * smoothstep(0.0, 0.03, min(min(qd.x, 1.0 - qd.x), min(qd.y, 1.0 - qd.y))) * mix(1.0 - uTri, uTri, uDetHalf);
    // (the window under it, where a new one is crossing over it: the new one is laid on top of it, never on the plate's own picture alone)
    vec2 qd0 = vec2((uvC.x - uDet0.x) / uDet0.z, 1.0 - ((1.0 - uvC.y) - uDet0.y) / uDet0.z);
    vec4 sd0 = texture2D(uStrD0, clamp(qd0, 0.0, 1.0));
    float kd0 = uDet0.w * smoothstep(0.0, 0.03, min(min(qd0.x, 1.0 - qd0.x), min(qd0.y, 1.0 - qd0.y))) * mix(1.0 - uTri, uTri, uDetHalf);
    kl = mix(mix(mix(sn, st, uTri), sd0, kd0), sd, kd) * vis; cov = kl.a; fr = vec2(0.0); gWs = 1.0;
  }
  // (the collagen fades into the lobule, Mohammad 14 Dec 2026: "just fade into the lobule": whole inside the hexagon, gone by COLL_HEX_FADE of a radius past its edge,
  //  so no tan arcs float on the ground outside it)
  float hexOut = 1.0 - smoothstep(1.0, 1.0 + ${COLL_HEX_FADE.toFixed(3)}, triHex(uvC));
  kl *= hexOut; cov *= hexOut;
  vec3 c = p.rgb / max(p.a, 1e-4);
  vec4 m = plateTexLod(vUv, 3.0);
  float lb = celLight(m.rgb / max(m.a, 1e-3));
  float dv = (celLight(c) - lb) / max(lb, 0.08);
  float fwDv = fwidth(dv);
  vec2 uvPerPx = vec2(length(vec2(dFdx(vUv.x), dFdy(vUv.x))), length(vec2(dFdx(vUv.y), dFdy(vUv.y))));
  float edge = plateEdge(vUv, uvPerPx, uDpr);   // (it samples the plate with implicit levels: a texture call is a derivative too, so it is read here, before the discard, Plan 41)
  // the collagen's relief: the slope of its height against the world light (0 on a flat band and on healthy tissue, where no sample is taken); explicit levels, so no derivative, but read here with the rest, before the discard
  float rs = 0.0;
  if (cov > 0.002) rs = clamp(-COLL_RELIEF_G * dot(reliefSlope(uvC, fr), vL), -1.0, 1.0);
  // the stain: the collagen's blue by its density (the relief's height over its top), as much as the lens is on (explicit levels: no derivative)
  if (uTri > 0.0 && uStainTri > 0.5 && kl.a > 0.002 && uStrK < 0.5) {
    float hb = cov > 0.002 ? reliefH(uvC, fr) * ${(TRI_DENSITY_GAIN / COLL_EDGE_TOP).toFixed(4)} : 0.0;
    vec3 k0 = kl.rgb / kl.a;
    kl = vec4(mix(k0, triStain(k0, hb, gWs), uTri) * kl.a, kl.a);
  }
  // (the dive's ONE dissolve, the same screen pattern as every tube, tile and mark of the scene: the marks go with the lobule, never before or after it)
  if (fadedOut()) discard;
  if (lobClipped()) discard;   // (outside the unit in focus: geometry.ts UNIT_CLIPS)
  if (uBaseK > 0.5) {   // the scar mesh (it holds no tissue: p is clear): the vein's own collagen over the pool, as much of it as has grown (the pool shows between the bundles); the same collagen as outside the wall, one system
    float kcm = smoothstep(0.0, 0.2, cov);
    vec3 kc1 = kl.rgb / max(kl.a, 1e-4);
    gl_FragColor = vec4(mix(kc1, mix(reliefColour(kc1, rs), triRelief(kc1, rs), uTri * uStainTri), kcm) * kl.a, kl.a) * opacity;
    return;
  }
  if (p.a < 0.002 && kl.a < 0.002) { gl_FragColor = vec4(0.0); return; }
  // the tissue in three flat tones about its own local lightness (the painted colour blurred a few mip levels), hard edges one pixel wide
  vec3 c0 = c;   // (the painted colour: the collagen keeps it, below)
  c = celTissue(c, lb, max(fwDv * CEL_EDGE_HALF, 1e-3));
  // the collagen is out of that step (its terraces and the nodule shade would turn into tone lines) and takes its own smooth relief, as much as it covers; healthy tissue (cov 0) is untouched
  float kc = smoothstep(0.0, 0.2, cov);
  // the plate's edges (Mohammad 20 Nov: "fibrosis shouldn't be outlined with black ink"): what it holds is soft tissue (nutmeg, the Zones), so a strong edge takes a faint, deeper shade of the tissue's OWN colour, LINE_MIN CSS px across,
  // never the cells' dark casing; none on the collagen (the tissue's edge is measured without it, and its weight goes with the collagen's coverage)
  c = mix(c, c * PLATE_EDGE_SHADE, PLATE_EDGE_K * smoothstep(CEL_EDGE_LO, CEL_EDGE_HI, edge) * (1.0 - kc));
  // the stain: under the collagen the cells' nuclei and membranes fade out with its coverage, the cytoplasm's flat tone staying (the cell plate is under this one, so it is covered, not edited)
  // (only where there is tissue, p.a: outside the lobule the strands' cuffs and spurs lie over the field, and the stain laid an opaque pink cytoplasm under them
  //  there, so the blue fibres read pink, owner, 1 Dec: "Why is trichrome of collagen here pink? Wrong")
  float kCell = uTri * smoothstep(${TRI_COVER[0].toFixed(3)}, ${TRI_COVER[1].toFixed(3)}, cov) * smoothstep(0.0, 0.5, p.a);
  vec4 cyto = vec4(mix(uTriCyto3, uTriCyto1, smoothstep(0.25, 0.85, triHex(uvC))), 1.0);
  vec4 pT = mix(vec4(c * p.a, p.a), cyto, kCell), pR = mix(vec4(c0 * p.a, p.a), cyto, kCell);
  vec4 oc = kl + pT * (1.0 - kl.a);        // (the collagen over the tissue after its cel step)
  vec4 orw = kl + pR * (1.0 - kl.a);      // (and over the painted tissue itself, before it: the cells show through the faint passes as painted)
  vec3 cf = mix(oc.rgb / max(oc.a, 1e-4), orw.rgb / max(orw.a, 1e-4), kc);
  cf = mix(cf, mix(reliefColour(cf, rs), triRelief(cf, rs), uTri * uStainTri), kc);
  vec4 o = vec4(cf * oc.a, oc.a);
  gl_FragColor = o * opacity;
}`;

/** A clear 1 × 1 texture, so a sampler always has a value (no canvas: node, or a browser that gave none). */
export const blankTexture = (): DataTexture => { const t = new DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };

/** A canvas-backed plate (null canvas in node: nothing is painted, the bookkeeping still runs). */
export type MakeCanvas = (n: number) => HTMLCanvasElement | null;
export const defaultCanvas: MakeCanvas = (n) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = n; return c;
};

/** A square plate `side` across, centred, cut along the twelve rays of the lobule's half-sixths (the hexagon's corners and the middles of its sides), so the Voronoi lobule's warp,
 *  affine inside each half-sixth (geometry.ts lobWarp), moves it exactly in the vertex shader; its uv is a plane's (0..1, v up), so a picture laid on it reads as on a plane. */
export function fanPlate(side: number): BufferGeometry {
  const h = side / 2, pos: number[] = [], uv: number[] = [];
  // (where the ray at angle a leaves the square)
  const hit = (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), t = h / Math.max(Math.abs(c), Math.abs(s)); return [c * t, s * t]; };
  const put = (x: number, y: number) => { pos.push(x, y, 0); uv.push(x / side + 0.5, y / side + 0.5); };
  for (let j = 0; j < 12; j++) {
    const a0 = (j * Math.PI) / 6, a1 = ((j + 1) * Math.PI) / 6, rim: [number, number][] = [hit(a0)];
    // (a square's corner between the two rays)
    for (const ca of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) if (ca > a0 + 1e-9 && ca < a1 - 1e-9) rim.push(hit(ca));
    rim.push(hit(a1));
    for (let k = 0; k + 1 < rim.length; k++) { put(0, 0); put(rim[k]![0], rim[k]![1]); put(rim[k + 1]![0], rim[k + 1]![1]); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  return g;
}

/** The unit clip's uniforms (lobule/geometry.ts LOB_CLIP_FS_GLSL): one set, made by the lobule's view and shared by every part, plate and the unit's ink, which writes it. */
export interface LobClipUniforms { uClipA: { value: Vector2[] }; uClipB: { value: Vector2[] }; uClipN: { value: Vector4 } }
/** A clip that leaves everything (no unit shown). */
export const lobClipUniforms = (): LobClipUniforms => ({
  uClipA: { value: Array.from({ length: 6 }, () => new Vector2()) }, uClipB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uClipN: { value: new Vector4() },
});
