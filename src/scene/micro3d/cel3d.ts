// The one material of the true-3D lobule and sinusoid (Settings > Figure depth > 3D lobule and sinusoid): solid shapes in the figure's cel style. EXACTLY TWO flat tones (the base and the shade, one hard but
// antialiased edge at CEL_STYLE.VESSEL_STEP_AT: the same two tones as the vessels), matte: no lit tone toward white, no gloss, no rim, no gradient. The light is THE WORLD light (CEL_STYLE.LIGHT): n.L is taken with the
// normal in world axes (the model matrix), so orbiting, zooming or tilting the camera never changes a shade; only a shape's own motion does. A bold ink round every shape (an inverted hull pushed out a fixed number
// of CSS px on screen, as the figure's other inks). Colours are raw sRGB numbers, as every cel shader of the app writes them.
//
// A part's colour is its `tint` times its vertex colours (when the geometry has them) times its instance colours (an InstancedMesh with setColorAt). Instances may be scaled
// unevenly: the normal is carried through the instance matrix's inverse transpose, so a squashed sphere still shades as a squashed sphere.
//
//   const m = microMaterials(shared, fade, { tint: [r, g, b], ink: [r, g, b], px: 1.25 });
//   const part = microPart(geometry, m);                group.add(part.group)
//   const many = microInstanced(geometry, m, count);    many.toon.setMatrixAt(i, m4); many.ink.setMatrixAt(i, m4) (or `many.setAt(i, m4, colour)`)
import {
  BufferAttribute, DoubleSide, BufferGeometry, Color, DataTexture, FrontSide, Group,
  InstancedBufferAttribute, InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, ShaderMaterial, type Texture, Vector2, Vector4,
} from 'three';
import { CEL_STYLE } from '../cel-style.ts';
import { CHEV, CHEVRON_GLSL, CHEV_LEVEL_MIN } from '../blood/chevron-glsl.ts';
import { CHEV_UNIFORMS } from '../blood/chevron-uniforms.ts';
import { LENS_SHARED } from '../lenses/tokens.ts';
import { FADE_GLSL } from '../materials/shaders.ts';
import { PREMULT_OVER } from '../materials/premult.ts';
import { CEL_LIGHT_UNIT } from '../cel-glsl.ts';
import { RET_LUMEN_S, RET_CEN_MAX, STROMA_GLSL, STROMA_N, WALL_TISSUE, type WallTissue } from '../lobule/trichrome.ts';
import { tubeFrames } from './tube-frames.ts';
import { SHAPE_VS_APPLY, SHAPE_VS_DECL, inletUniforms, shapeUniform, type InletUniforms } from './sinusoid-shape.ts';
import { LOB_CLIP_FS_GLSL, LOB_CLIP_VS_GLSL, LOB_WARP_GLSL } from '../lobule/geometry.ts';
import type { LobClipUniforms } from '../lobule/plate.ts';
import { lobClipUniforms } from '../lobule/plate-gl.ts';
import { LOBULE_R } from '../lobule/shots.ts';
import { INLET_FEED_END as FEED_END } from '../lobule/tract-venule.ts';
const INLET_FEED_END = FEED_END.toFixed(2);
/** The lobule's radius in local units, as the warp's GLSL reads it (plate units to the part's). */
const LOBULE_R_GL = LOBULE_R.toFixed(4);
/** The lobule's part in the toon and ink vertex shaders (on \`p\`, after the hug): its place on the regular plate for the unit's clip, then the Voronoi lobule's warp. */
const WARP_VS_DECL = /* glsl */ `#ifdef TRACT
// (tract: a mouth's centre and tract index; uTract: each tract's scale, applied about the centre before the hug and warp)
attribute vec3 tract;
uniform float uTract[6];
#ifdef TRACT_IN
// (inlets: the centreline's height, how far along the tube from the venule, 0 to 1, and 1 for the tract's tube that runs round the hexagon the other way: the neighbour that feeds its far end)
attribute vec3 tractIn;
varying float vTractFlow;
#endif
#endif
#ifdef WARP
${LOB_WARP_GLSL}
${LOB_CLIP_VS_GLSL}
#endif`;
const WARP_VS_APPLY = /* glsl */ `#ifdef WARP
  vLobP = vec2(p.x, -p.y) / ${LOBULE_R_GL};   // (its place on the regular plate, for the unit's clip: lobule/geometry.ts LOB_CLIP_FS_GLSL)
  // (the Voronoi lobule: the regular lobule laid into its own cell, lobule/geometry.ts lobWarp; the plate's y runs down, the part's up)
  { vec2 wq = lobWarp(vec2(p.x, -p.y) / ${LOBULE_R_GL}); p.xy = vec2(wq.x, -wq.y) * ${LOBULE_R_GL}; }
#endif`;
/** A part's vertex and normal where it stands: its instance, the hug, then the lobule's warp (the toon and the ink vertex shaders, one copy). */
const PART_VS_PLACE = /* glsl */ `
  vec3 p = position;
  vec3 n = normal;
  float tractK = 1.0;
#ifdef TRACT_IN
  vTractFlow = 1.0;
#endif
#ifdef USE_INSTANCING
  mat3 im = mat3(instanceMatrix);
  vec3 s2 = vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
  n = im * (n / max(s2, vec3(1e-12)));
  p = (instanceMatrix * vec4(p, 1.0)).xyz;
#endif
#ifdef TRACT
  { float ts = uTract[int(tract.z + 0.5)];
#ifdef TRACT_IN
    // (a tube is also fed from its far end by the next tract's venule, never a dead stub: ${INLET_FEED_END} of full width at its own venule, full at that end)
    // (the heads run only with the blood of its own venule)
    float own = ts;
    ts = mix(ts, 1.0, smoothstep(0.55, 1.0, tractIn.y) * smoothstep(0.03, 0.15, ts));
    ts = max(ts, uTract[int(mod(tract.z + (tractIn.z > 0.5 ? 5.0 : 1.0) + 0.5, 6.0))] * mix(${INLET_FEED_END}, 1.0, tractIn.y));
    vTractFlow = smoothstep(0.08, 0.35, own);
    p.z = tractIn.x + (p.z - tractIn.x) * ts; tractK = ts;
#endif
    p.xy = tract.xy + (p.xy - tract.xy) * ts; p.z -= (1.0 - smoothstep(0.0, 0.03, ts)) * 0.6; }
#endif
#ifdef HUG
  p.xy += hug.xy * hug.z * (uHug.x + uHug.y * hug.w);
#endif
${WARP_VS_APPLY}`;

// ---- What the Lobule's vessels have behind them under a stain (Mohammad, 2 Dec 2026: "stray pink bands and gaps along the portal venule edge") ----
// Under a stain a channel's outer share and the hull round it were one fixed cord pink, to hide the dark floor between the cells, so where the tissue
// behind a channel is a septum (grey, blue or eosin collagen) that pink stood out as a band round it. Now the share and the hull wear what is really
// there: the cords' pink under the strands as the plate lays them (the same arrival times, the same stain half, the same detail window,
// lobule/strand-detail.ts), so a channel through a septum is the septum's own colour, lined by its black wall, and through the cords it is the cords' pink as before.
// Here: the shader's twin of the plate's strands read (plate.ts, the `uStrK` block) and the one set of uniforms the plate and every vessel share.
/** The strands' arrival-time scale and the strands' own narrow reveal front (strands.ts STRAND_T_MAX and STRAND_FRONT_H: tests/strand-detail.test.ts pins the twins). */
export const BEHIND_T_MAX = 0.97, BEHIND_FRONT_H = 0.022;

/** The uniforms the plate shader and the vessels read the strands through: one object each, shared by reference (the plate writes them, the vessels read). */
export interface BehindUniforms {
  uStr: { value: Texture }; uStrT: { value: Texture }; uStrD: { value: Texture }; uStrD0: { value: Texture }; uSG: { value: number }; uTG: { value: number }; uVG: { value: number };
  /** uDet0: the window under the one on top while a new window crosses over it (lobule/strand-detail-layer.ts). */
  uDet: { value: Vector4 }; uDet0: { value: Vector4 }; uDetHalf: { value: number }; uBehindSide: { value: number };
  /** The normal stroma (trichrome.ts STROMA_GLSL): the stain's eased amount, the triads' centres and (tract reach, vein radius), in the plate's uv. */
  uStroma: { value: number }; uStromaC: { value: Vector2[] }; uStromaR: { value: Vector2 };
}
const clear = (): DataTexture => { const t = new DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
/** The arrival times' texel for 'never' (255, 128, 0, 0 reads as no strand anywhere). */
const never = (): DataTexture => { const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
export const behindUniforms = (): BehindUniforms => ({
  uStr: { value: clear() }, uStrT: { value: never() }, uStrD: { value: clear() }, uStrD0: { value: clear() }, uSG: { value: 0 }, uTG: { value: 0 }, uVG: { value: 0 },
  uDet: { value: new Vector4(0, 0, 1, 0) }, uDet0: { value: new Vector4(0, 0, 1, 0) }, uDetHalf: { value: 0 }, uBehindSide: { value: 1 },
  uStroma: { value: 0 }, uStromaC: { value: Array.from({ length: STROMA_N }, () => new Vector2(-9, -9)) }, uStromaR: { value: new Vector2() },
});

/** The shader chunk: the uniforms and `retBehind(xy, cyto)`, the colour of the plate there with the strands laid over `cyto`
 *  (xy: the part's local position; the plate is centred on the lobule). Call it where the derivatives are read, before any discard (it samples with implicit levels). */
export const RET_BEHIND_GLSL = /* glsl */ `
uniform sampler2D uStr;
uniform sampler2D uStrT;
uniform sampler2D uStrD;
uniform sampler2D uStrD0;
uniform float uSG;
uniform float uTG;
uniform float uVG;
uniform vec4 uDet;
uniform vec4 uDet0;
uniform float uDetHalf;
uniform float uBehindSide;
${STROMA_GLSL}
float behindFront(float t, float p) { return t > 0.995 ? 0.0 : smoothstep(t - ${BEHIND_FRONT_H.toFixed(3)}, t + ${BEHIND_FRONT_H.toFixed(3)}, p); }
vec3 retBehind(vec2 xy, vec3 cyto) {
  vec2 uv = clamp(xy / uBehindSide + 0.5, 0.0, 1.0);
  vec3 at = texture2D(uStrT, uv).rgb / ${BEHIND_T_MAX.toFixed(2)};
  float vis = max(max(max(behindFront(at.r, uSG), behindFront(at.g, uTG)), behindFront(at.b, uVG)), stromaVis(uv, at));
  vec4 st = texture2D(uStr, vec2(0.5 + uv.x * 0.5, uv.y));
  vec2 qd = vec2((uv.x - uDet.x) / uDet.z, 1.0 - ((1.0 - uv.y) - uDet.y) / uDet.z);
  vec4 sd = texture2D(uStrD, clamp(qd, 0.0, 1.0));
  float kd = uDet.w * smoothstep(0.0, 0.03, min(min(qd.x, 1.0 - qd.x), min(qd.y, 1.0 - qd.y))) * uDetHalf;
  vec2 qd0 = vec2((uv.x - uDet0.x) / uDet0.z, 1.0 - ((1.0 - uv.y) - uDet0.y) / uDet0.z);
  vec4 sd0 = texture2D(uStrD0, clamp(qd0, 0.0, 1.0));
  float kd0 = uDet0.w * smoothstep(0.0, 0.03, min(min(qd0.x, 1.0 - qd0.x), min(qd0.y, 1.0 - qd0.y))) * uDetHalf;
  vec4 kl = mix(mix(st, sd0, kd0), sd, kd) * vis;
  return kl.rgb + cyto * (1.0 - kl.a);
}`;


const hexRGB = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const F = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const L = CEL_LIGHT_UNIT;

export const MICRO_VS = /* glsl */ `
uniform float inflate;
#ifdef SWELL
// (a swelling that follows each vertex's own place: swell = (its radius, its radius times its share of the swelling), uSwell = (the whole widening, the share's), so a widening that
//  differs from the portal side to the centre runs smoothly along every vessel and through every junction: one number per part stepped where two parts met, Mohammad 20 Nov 2026
//  "seamless and smooth calibers")
attribute vec2 swell;
uniform vec2 uSwell;
#endif
#ifdef HUG
// (a part that hugs a swelling vessel moves with that vessel's wall: hug = (the unit direction, in the plan, from its vessel's axis to the part, the vessel's wall radius there, the vessel's share of the swelling), uHug = (the vessel's whole widening, its share's): the part moves out by the wall's own growth, so the lymph stays on the sinusoid's wall in congestion)
attribute vec4 hug;
uniform vec2 uHug;
uniform float uHugGap;
uniform vec2 uRes;
#endif
#ifdef LUMEN
// (the blood's colour melted into a wall's own by a weight per vertex, here and not in its vertex colours: a pressure that moves the blood's colour writes one uniform,
//  never the wall's 58 000 colours and their upload, sinusoid3d.ts paintWall)
attribute float lum;
uniform vec3 uLumen;
#endif
${SHAPE_VS_DECL}
#ifdef SHAPE
uniform vec3 uInletLumen;
uniform vec3 uInletTint;
#endif
varying vec3 vN;
varying vec3 vVD;
varying vec3 vC;
varying float vHy;
#if defined(FLOW) || defined(RIM_UV) || defined(HOLES)
attribute float aux;
#endif
#if defined(FLOW) || defined(RIM_UV)
attribute float aux2;
#endif
#ifdef RIM_UV
varying vec2 vRimUV;
#endif
varying vec3 vP;
#ifdef FLOW
varying float vArc;
varying float vAcross;
#endif
#if defined(GAPS) || defined(HOLES)
varying vec2 vG;
#endif
#ifdef HOLES
varying vec2 vH;
#endif
${WARP_VS_DECL}
void main() {
${PART_VS_PLACE}
${SHAPE_VS_APPLY}
  vC = vec3(1.0);
#ifdef USE_COLOR
  vC *= color.rgb;
#endif
#ifdef LUMEN
  vC += (uLumen - vC) * lum;
#endif
#ifdef SHAPE
  // (the blood in the inlet is the portal venule's: the share of the wall melted into the blood takes its colour, and the trough its colour over the lumen's own)
#ifdef LUMEN
  vC += (uInletLumen - uLumen) * (lum * shapeC);
#endif
#ifdef INLET_TINT
  vC *= mix(vec3(1.0), uInletTint, shapeC);
#endif
#endif
#ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
#endif
  vN = normalize(mat3(modelMatrix) * n);   // the normal in WORLD axes: the light is fixed in the world, not on the screen
  vHy = p.y; vP = p;
#ifdef RIM_UV
  vRimUV = vec2(aux, aux2);
#endif
#ifdef FLOW
  vArc = aux; vAcross = aux2;
#endif
#if defined(GAPS) || defined(HOLES)
  vG = position.xy;
#endif
#ifdef HOLES
  vH = vec2(position.x, aux);
#endif
  float infl = inflate;
#ifdef SWELL
  infl += dot(uSwell, swell);
#endif
  vec4 mvR = modelViewMatrix * vec4(p + normal * infl, 1.0);
  vVD = cameraPosition - (modelMatrix * vec4(p, 1.0)).xyz;   // (toward the eye in WORLD axes, beside the world normal vN: the rim's n.v needs no view-space normal)
  gl_Position = projectionMatrix * mvR;
#ifdef HUG
  // (a part hugging a vessel stands uHugGap px out from its wall, screen-space like the wall's outline, so the outline lies BETWEEN the vessel and the part instead of under it)
  { vec2 gd = (projectionMatrix * modelViewMatrix * vec4(hug.xy, 0.0, 0.0)).xy; float gl = length(gd); if (gl > 1e-6 && hug.z > 0.0) gl_Position.xy += gd / gl * uHugGap * 2.0 / uRes * gl_Position.w; }
#endif
}`;

export const MICRO_FS = /* glsl */ `
${FADE_GLSL}
uniform vec3 tint;
uniform float opacity;
varying vec3 vN;
varying vec3 vC;
// the haze: what lies away from the scene's subject (|y| past uHaze.x, whole by uHaze.y, local units) melts toward uHazeCol by up to uHaze.z, its detail and line with it, as a lens's
// depth of field would soften it (the next sinusoids, their Disse and plates must not pull the eye from the one in focus, Mohammad 20 Nov 2026); uHaze.z 0: none
uniform vec4 uHaze;
uniform vec3 uHazeCol;
varying float vHy;
float hazeK() { return uHaze.z * smoothstep(uHaze.x, uHaze.y, abs(vHy)); }
// EVERY DERIVATIVE IS TAKEN AT THE TOP OF main(), before the first discard and before any branch (derivatives.read below): a quad whose neighbour was discarded, or that took another branch, hands
// back garbage on Apple GPUs, which the flow marks drew as specks (Mohammad 20 Nov; the skin's and the tube's own fix, d33358bd). The functions read these, never dFdx/dFdy/fwidth themselves
float gArcW = 1e-7;    // |grad vArc| (FLOW): the arc's run per device px
float gGapW = 1e-5;    // fwidth of the gap slots' u (GAPS) and the bores' (HOLES)
float gSW = 1e-3;      // fwidth of n.L, the shade step's
float gNvW = 1e-5;     // |grad n.v| and |grad |vRimUV|| for the rim line
uniform float uHole;
// the cytoplasm's grain (sinusoid/hepatocyte-look.ts): uGran.x the strength (0: none), uGran.y the frequency per local unit; fine value noise on the fill, the Lobule's granules
uniform vec2 uGran;
float gh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), u.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), u.x), u.y); }
float gf(vec2 p) { return (gn(p) * 0.6 + gn(p * 2.1 + 7.0) * 0.3 + gn(p * 4.3 + 13.0) * 0.1) * 2.0 - 1.0; }
// the shape's own line, drawn in its fill (uRim CSS px wide, uMicroDpr the canvas's pixel ratio, ink uRimCol, 0: none): where the surface turns away from the eye, measured in screen pixels from the outline by the
// rate the facing changes (a dome's facing falls as the square root of the distance to its rim, so half the facing over its screen rate is that distance). It lies inside the shape: it
// can never fight a surface behind it or its own fill, so it is whole and smooth on every screen (the hull's line broke into dashes and specks, eyes 20 Nov).
uniform float uRim;
uniform float uRimUp;
uniform float uRimK;
#ifdef RIM_UV
varying vec2 vRimUV;
#endif
uniform float uMicroDpr;
// ONE LINE RULE for every line drawn in a fill (GFX-05): how much of a pixel dpx device px from an edge is under a line cssPx CSS px wide.
// The width is converted with the canvas's ratio, so the line is the same weight on every screen: whole inside, half on the edge's centre
// line, feathered 0.6 px each side. The shape's rim, the dome's ellipse rim and the Reticulin's fibre and lumen edge all say their distance
// in device px and call this: the width rule is written once, not once per mechanism.
float lineCover(float dpx, float cssPx) { float w = cssPx * uMicroDpr; return 1.0 - smoothstep(w - 0.6, w + 0.6, dpx); }
uniform vec3 uRimCol;
// the stains' white vessels (docs/approved/white-vessels.md, reticulin.md; Lobule only): uRet its amount (the stain's ONE eased value, stain.ts:
// every stain, H&E, the Trichrome and the Reticulin, draws its lumens pale and empty). A channel (uRetCh 1: the sinusoids, inlets,
// twigs, lymph) is a pale empty lumen
// whose outer share (where the facing |n.v| is under RET_NV) is the cords' pale pink, with the black reticulin line where the lumen begins, uRetW CSS px each side of it; a wall
// (uRetCh 0: the mouths of the portal
// and central veins, the ductules) is a pale lumen, its ink hull black (MICRO_INK_FS uRetHull); a cord's canal (uRetCh 2: the bile canaliculi) takes the cords' pink. The live
// colour, its shade step, flow marks and rim line go under the stain as it comes in.
uniform float uRet;
uniform float uRetCh;
uniform float uRetLine;   // the share of the black reticulin line (the Reticulin's alone: 0 under H&E and the Trichrome, whose lumens are pale and empty without it)
uniform vec3 uRetLumen;
uniform vec3 uRetCyto;
uniform vec3 uRetFibre;
uniform float uRetW;
// what a channel's outer share lies over under a stain: the plate's strands over the cords' pink (cel3d.ts (RET_BEHIND_GLSL))
${RET_BEHIND_GLSL}
varying vec3 vVD;
varying vec3 vP;
// the wedged column's wash (sinusoid-gl.js wedgeA): an amber column in the stream from the central vein's end (uWash.z) toward the portal venule's (uWash.y), as far as uWash.w of the way, soft at
// its front; uWash.x its strength (0: none, as on every slide but one). The blood in it is still: its marks die away.
uniform vec4 uWash;
uniform vec3 uWashCol;
// (uWashR > 0: the lobule's wash, a front of radius uWash.w lobule radii from the central vein out, uWashR local units to a lobule radius)
uniform float uWashR;
float washA() {
  if (uWash.x <= 0.0) return 0.0;
  if (uWashR > 0.0) { float rho = length(vP.xy) / uWashR; return uWash.x * (1.0 - smoothstep(uWash.w - 0.04, uWash.w, rho)); }
  float span = uWash.y - uWash.z;
  if (uWash.x <= 0.0 || abs(span) < 1.0) return 0.0;
  float t = (vP.x - uWash.z) / span, f = uWash.w * 1.08;
  return uWash.x * (1.0 - smoothstep(f - 0.08, f, t));
}
#ifdef FLOW
${CHEVRON_GLSL}
#endif
#ifdef FLOW
// the flow along a tube (Mohammad, 20 Nov 2026: "chevrons ... quiet and inside the vessel"): aux is the place along it in the blood's own direction (local units),
// aux2 the place across it (-1 .. 1 over the face the viewer sees; 3 where no mark may be, at the central vein's mouth). Chevrons, their point leading, in the middle of the tube
// only. One lighter tone, hard-edged, never a gradient.
uniform float uFlowT;      // how far the marks have run (local units)
uniform float uFlowPitch;  // between chevrons (local units)
uniform float uFlowK;      // how strong (0 none)
uniform float uFlowHead;   // (kept for the API: every head is THE flow head now)
uniform vec3 uFlowCol;
uniform float uFlowR;      // the tube's radius (local units): the heads' size
#ifdef TRACT_IN
varying float vTractFlow;   // (cel3d.ts PART_VS_PLACE: 1 where the tube carries its own venule's blood)
#endif
uniform float uFlowDir;    // the way the blood runs along the tube: +1 with its path, -1 against it, between them a head fading through the turn (lobule/flow-dir.ts dirOfFlow)
uniform float uFlowDark;   // 1: the blood's heads, near black as the Anatomy's
uniform vec3 uFlowInk;     // their colour (LENS_SHARED.chevron)
uniform float uDpr;        // device px per CSS px (the heads' sizes are the Anatomy's, in CSS px)
varying float vArc;
varying float vAcross;
float fh(float x) { return fract(sin(x * 91.7 + 13.3) * 43758.5453); }
// the heads: THE flow head of every view (blood/chevron-glsl.ts, the Anatomy's own shape), one every uFlowPitch along the tube, sized by chevHw from its radius (uFlowR); the blood's are
// near black with their dark ring (uFlowDark 1, uFlowInk), as the Anatomy's are; the lymph's and the bile's in their own lighter tone. Returns (coverage, ring).
vec2 flowHeads() {
  if (vAcross > 2.0) return vec2(0.0);
  // the Anatomy's rules, in its CSS px (blood/chevron-glsl.ts CHEV, the one table: vessels/shaders.ts chevOne): one head every PITCH_PX CSS px along the tube on the SCREEN, on a lattice that halves and doubles with the zoom (nothing jumps),
  // a head's width by the CHEV table (chevHw), 1.4 x its width long, sharp: blood/chevron-glsl.ts; and none on a tube under MIN_R_PX of radius
  float R = max(uFlowR, 1e-5);
  float pxA = gArcW, wpc = pxA * uDpr;
  float lv = max(${F(CHEV_LEVEL_MIN)}, log2(${F(CHEV.PITCH_PX)} * wpc / max(uFlowPitch, 1e-5)));
  float n0 = floor(lv), P = uFlowPitch * exp2(n0);
  float j = floor((vArc - uFlowT) / P + 0.5), x = vArc - uFlowT - j * P;
  float kp = chevKeep(j, n0, lv);
  float hw = chevHw(R, wpc) * chevSize(kp);
  if (abs(x) > 2.0 * hw + 4.0 * pxA) return vec2(0.0);
  // (the head's point leads the way the blood goes: against the path's own direction its point is turned round, and it fades out over the turn, so it never flips in sight)
  float k = chevAlpha(kp) * smoothstep(${F(CHEV.MIN_R_PX)} * wpc, ${F(CHEV.MIN_R_PX + 0.6)} * wpc, R) * smoothstep(0.25, 1.0, abs(uFlowDir));
#ifdef TRACT_IN
  k *= vTractFlow;
#endif
  return chevHead((uFlowDir < 0.0 ? -x : x), abs(vAcross) * R, hw, pxA, chevRing(wpc, pxA), 0.0) * k;
}
#endif
#if defined(GAPS) || defined(HOLES)
// real gaps through a sheet (the sinusoid's fenestrae, Mohammad 20 Nov 2026: "complete, not just circle holes: actually a gap in the membrane"): one texel per 1 µm slot along x, per side (row 0 the
// side at local y > 0, row 1 the other), holding the gap's half width (red, 0..1 of 0.5 µm). A fragment within it is not drawn at all, across the whole bead and its wall, so the space of Disse shows through;
// the cut's own edge is a slim dark line (screen px wide, antialiased), as the sheet's other edges are inked.
uniform sampler2D uGaps;
varying vec2 vG;      // the fragment's own place on the sheet (local x and y, µm)
uniform vec4 uGapX;   // x: the first slot's x (µm), y: the slots (the texture's width), z: 0.5 µm per unit of red
#endif
#ifdef HOLES
varying vec2 vH;
#endif
#ifdef GAPS
float gapCut() {
  float u = vG.x - uGapX.x, j = floor(u);
  if (j < 0.0 || j >= uGapX.y) return 0.0;
  float hw = textureLod(uGaps, vec2((j + 0.5) / uGapX.y, vG.y > 0.0 ? 0.25 : 0.75), 0.0).r * uGapX.z;   // (level 0, never an implicit level: this runs after main's discards, tests/gl-derivative.ts)
  if (hw <= 0.0) return 0.0;
  float d = abs(u - j - 0.5) - hw, wpx = gGapW;
  if (d < 0.0) discard;
  return 1.0 - smoothstep(0.6 * wpx, 1.8 * wpx, d);
}
#endif
#ifdef HOLES
// the second bore of each slot, lower on the curve of the wall (Mohammad 20 Nov 2026, A1): a round hole through the wall's inner face. vH is (x along, s down the wall from the cut, µm); the slot's texel
// gives the bore's radius (the same table as the cut's slots, so the two always agree); uHoleP is its place: s (x) and the offset from the slot's centre (y). Not drawn inside; its edge a slim dark line.
uniform vec2 uHoleP;
float holeCut() {
  float u = vH.x - uGapX.x, j = floor(u);
  if (j < 0.0 || j >= uGapX.y) return 0.0;
  float hw = textureLod(uGaps, vec2((j + 0.5) / uGapX.y, vG.y > 0.0 ? 0.25 : 0.75), 0.0).r * uGapX.z;   // (level 0, never an implicit level: this runs after main's discards, tests/gl-derivative.ts)
  if (hw <= 0.0) return 0.0;
  float d = length(vec2(u - j - 0.5 - uHoleP.y, vH.y - uHoleP.x)) - hw, wpx = gGapW;
  if (d < 0.0) discard;
  return 1.0 - smoothstep(0.6 * wpx, 1.8 * wpx, d);
}
#endif
#ifdef WARP
${LOB_CLIP_FS_GLSL}
#endif
void main() {
  // the derivatives first (see gArcW): every one this program reads, before any discard or branch
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // the world light (CEL_STYLE.LIGHT): n.L with n in world axes. TWO tones: the base, and the shade below the step
  float s = dot(n, vec3(${F(L[0])}, ${F(L[1])}, ${F(L[2])}));
  gSW = max(fwidth(s) * 0.75, 1e-3);
#ifdef FLOW
  gArcW = max(length(vec2(dFdx(vArc), dFdy(vArc))), 1e-7);
#endif
#ifdef GAPS
  gGapW = max(fwidth(vG.x), 1e-5);
#endif
#ifdef HOLES
  gGapW = max(fwidth(vH.x), 1e-5);
#endif
  float nvR = abs(dot(normalize(vN), uRimUp > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(vVD)));
  float nvG = length(vec2(dFdx(nvR), dFdy(nvR)));
  // (the facing's sine, linear in screen position across any round shape, and its one slope: the Reticulin's lumen edge is measured in it, RET_LUMEN_S)
  float sinR = sqrt(max(0.0, 1.0 - nvR * nvR)), sinG = length(vec2(dFdx(sinR), dFdy(sinR)));
  // (the plate's colour behind a channel under a stain, read here with the other implicit levels, before the discard)
  vec3 behindC = uRetCyto;
  if (uRet > 0.0 && uRetCh > 0.5) behindC = retBehind(vP.xy, uRetCyto);
#ifdef RIM_UV
  float rrR = length(vRimUV), rrG = length(vec2(dFdx(rrR), dFdy(rrR)));
#endif
  if (fadedOut()) discard;
#ifdef WARP
  if (lobClipped()) discard;
#endif
  // (a hole: what lies within uHole of the part's own origin is not drawn: the sinusoids' ends inside the central vein's pool, so they merge into it with no shade or line of theirs inside)
  if (uHole > 0.0 && length(vP.xy) < uHole) discard;
  float w = gSW;
  float shadeT = 1.0 - smoothstep(${F(CEL_STYLE.VESSEL_STEP_AT)} - w, ${F(CEL_STYLE.VESSEL_STEP_AT)} + w, s);
  vec3 c = tint * vC;
  if (uGran.x > 0.0) c *= 1.0 + uGran.x * gf(vP.xy * uGran.y);
  // (a flat shape on the plate (uRimUp) is one tone: its shade fell as a thin crescent just inside its ring on the side away from the light, and read as the ring twice as thick there, eyes 20 Nov)
  c *= 1.0 - ${F(CEL_STYLE.MICRO.SHADE)} * shadeT * (1.0 - uRimUp);
#ifdef GAPS
  c = mix(c, c * 0.35, gapCut());
#endif
#ifdef HOLES
  c = mix(c, c * 0.35, holeCut());
#endif
  float wz = washA();
#ifdef FLOW
  vec2 hd = flowHeads();
  hd *= 1.0 - wz;   // (the wedged blood is still: its marks die away under the wash)
  vec3 inkH = mix(uFlowInk, c * 0.3, 0.2), rimH = vec3(0.2314, 0.1725, 0.1333);   // (the Anatomy's: the head ink a touch of the lumen's own deep tone, the ring always the dark ink)
  float hk = uFlowDark > 0.5 ? clamp(uFlowK, 0.0, 1.0) : uFlowK * 1.6;   // (the blood's dark heads whole at uFlowK 1, and they dissolve with the view as everything else does)
  vec3 core = uFlowDark > 0.5 ? inkH : uFlowCol;
  float ac = clamp(hd.x * hk, 0.0, 1.0), ar = clamp(hd.y * 0.75 * hk, 0.0, 1.0);
  c = c * (1.0 - ac - ar * (1.0 - ac)) + core * ac + rimH * ar * (1.0 - ac);
#endif
  c = mix(c, uWashCol, 0.85 * wz);
  if (uRim > 0.0) {
    float nv = nvR;
    // (the distance to where n.v is 0, in device px: n.v over its gradient's length, exact where the normals are interpolated linearly across a band of the mesh, which is what every edge band
    //  is at the zooms these parts are seen at; a half of it, for a smooth surface's square-root fall-off, drew the line twice its width on the nuclei, eyes 20 Nov. The gradient's length, not
    //  fwidth: fwidth reads a diagonal edge up to 1.4 times steep, so a ring was thicker on its diagonals)
    float dpx = nv / max(nvG, 1e-5);
#ifdef RIM_UV
    // (a dome on the plate that carries its own ellipse (aux, aux2: where each vertex lies in the unit circle of its outline): the distance to its outline from that, which is linear in
    //  position over every facet, so the line is exact whatever the triangles: from the normal, a long lens's line came and went in nicks between its corners, eyes 20 Nov)
    dpx = (1.0 - rrR) / max(rrG, 1e-5);
#endif
    // (uRimK: the scene's share of the line by how big its shapes are on screen, see MicroOptions.rimK)
    c = mix(c, uRimCol, lineCover(dpx, uRim * uRimK));
  }
  if (uRet > 0.0) {
    vec3 r = uRetLumen;
    if (uRetCh > 1.5) r = behindC;   // (a cord's own canal, the bile canaliculi: silver leaves it unstained, it melts into the plate)
    else if (uRetCh > 0.5) {
      // (device px from where the lumen begins, positive inside it: the facing's sine against its one screen rate, linear across the tube, so the line is the same width on every facet and ring)
      float dl = (${F(RET_LUMEN_S)} - sinR) / max(sinG, 1e-5);
      r = mix(behindC, uRetLumen, lineCover(-dl, 0.0));
      r = mix(r, uRetFibre, lineCover(abs(dl), uRetW) * uRetLine);
    }
    c = mix(c, r, uRet);
  }
  c = mix(c, uHazeCol, hazeK());
  gl_FragColor = vec4(c * opacity, opacity);
}`;

/** How far behind its shape the ink hull sits, as a share of its distance from the eye. */
export const INK_BACK = 0.0015;
/** No line thinner than this (CSS px): the canvas has no multisampling, and a hull band under about 1.5 device px breaks into dashes as it crosses the pixel grid (the dotted
 *  hepatocytes, the stippled nucleus rings, eyes 20 Nov). Every micro part's line is held to it, so no part can ask for a line too thin to draw. */
export const MIN_LINE = 1.0;
/** A tube never wears more ink than this share of its own radius on screen, and its line thins out (rather than breaking into dashes) as that share shrinks under MIN_LINE: the width is faded by INK_FADE_LO to INK_FADE_HI of MIN_LINE.
 *  Root cause of the black slivers and notches along the tubes' edges (Mohammad, 23 Nov 2026, the SOS slide): every hull was pushed out a fixed `px` whatever the tube's own width, and the tubes taper to nothing, so once
 *  the strip of tube beside its wall was narrower than the hull only ink showed. Every tube part carries its own rest radius per vertex (`inkR`), so the rule holds for each: sinusoids, inlets, twigs, bile, lymph and
 *  the junction skins. The fade is in the WIDTH (the ink material is opaque, so an opacity fade only darkened the line). The twin of the vertex shader (tests/ink-clamp.test.ts). */
export const INK_HALF = 0.5, INK_FADE_LO = 0.35, INK_FADE_HI = 1.0;
const smooth01 = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** The ink's width for a hull of `px` on a tube whose own radius is `rPx` on screen: never more than half of it, and thinning to nothing under MIN_LINE. */
export const inkWidth = (px: number, rPx: number): number => { const w = Math.min(px, INK_HALF * Math.max(0, rPx)); return w * smooth01((w / MIN_LINE - INK_FADE_LO) / (INK_FADE_HI - INK_FADE_LO)); };
/** The canvas's pixel ratio, for the lines drawn in the fill (uRim, device px). The scene writes it each frame; every micro part's rim width follows it. */
export const MICRO_DPR = { value: 2 };
export const MICRO_INK_VS = /* glsl */ `
uniform float px;
// (under a stain a wall is as wide as its tissue, trichrome.ts WALL_TISSUE: the arteriole's muscle coat, the ductule's epithelium, uRetWallK of the mouth's radius uRetWallR (local units) on
//  screen, so it scales with the vessel as the camera comes in, never under the part's own line px; uRetWallK 0: a thin venous wall, the line alone)
uniform float uRet;
uniform float uRetWallK;
uniform float uRetWallR;
// (the mouths' centres, local units: the wall's own centre, so its fragments know where they lie across it and round it; varyings in CSS px, as res and px are)
uniform vec2 uRetCen[${RET_CEN_MAX}];
uniform float uRetNCen;
varying vec2 vWallC;
varying float vWallR;
varying float vWallW;
uniform vec2 res;
uniform vec3 tint;
uniform float inflate;
#ifdef INKR
// (the tube's own rest radius, local units, on every tube part: the ink's width never outgrows it)
attribute float inkR;
#endif
#ifdef SWELL
// (a swelling that follows each vertex's own place: swell = (its radius, its radius times its share of the swelling), uSwell = (the whole widening, the share's), so a widening that
//  differs from the portal side to the centre runs smoothly along every vessel and through every junction: one number per part stepped where two parts met, Mohammad 20 Nov 2026
//  "seamless and smooth calibers")
attribute vec2 swell;
uniform vec2 uSwell;
#endif
#ifdef HUG
// (a part that hugs a swelling vessel moves with that vessel's wall: hug = (the unit direction, in the plan, from its vessel's axis to the part, the vessel's wall radius there, the vessel's share of the swelling), uHug = (the vessel's whole widening, its share's): the part moves out by the wall's own growth, so the lymph stays on the sinusoid's wall in congestion)
attribute vec4 hug;
uniform vec2 uHug;
uniform float uHugGap;
#endif
${SHAPE_VS_DECL}
varying float vHy;
varying vec2 vXY;
varying vec3 vOwnC;
${WARP_VS_DECL}
void main() {
  vOwnC = tint;
#ifdef USE_COLOR
  vOwnC *= color.rgb;
#endif
#ifdef USE_INSTANCING_COLOR
  vOwnC *= instanceColor;
#endif
${PART_VS_PLACE}
${SHAPE_VS_APPLY}
  float infl = inflate;
#ifdef SWELL
  infl += dot(uSwell, swell);
#endif
  p += normal * infl;   // (as its shape swells or shrinks: a dilated sinusoid keeps its line)
  vHy = p.y; vXY = p.xy;
  // the hull's faces toward the viewer sit a hair behind the shape (0.15 % farther from the eye, which moves nothing on screen): drawn on both sides, they lie just under the shape's own and
  // never show, and everything pushed out past the outline shows whichever way its triangles ended up wound. (A back-face cull dropped the thin rim strips the push turned over, and a
  // cull by the normal dropped the hull at every rim vertex: the red cells' outline came out dotted, Mohammad 20 Nov: "the RBC outline is interrupted".)
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 vn = normalize(normalMatrix * n);
  // only what faces the viewer goes back (it must hide under the shape's own face); the rim and the far side stay at their true depth, so the line pushed out past the outline is never sunk
  // under a surface just behind the shape (Disse behind a microvillus, the plate under a lobule vessel: there a push of the whole hull hid the line, Mohammad 20 Nov: "the microvilli need a black outline")
  bool ortho = projectionMatrix[2][3] == 0.0;
  float back = ${F(INK_BACK)} * smoothstep(0.05, 0.35, dot(vn, ortho ? vec3(0.0, 0.0, 1.0) : normalize(-mv.xyz)));
  mv.xyz *= 1.0 + back;
  vec4 c = projectionMatrix * mv;
  if (ortho) c.z += back * c.w;
  vec2 nd = (projectionMatrix * vec4(vn, 0.0)).xy;
  float l = length(nd);
  nd = l > 1e-6 ? nd / l : vec2(0.0);
  // only a normal that faces sideways on screen pushes the line out: a face toward the viewer (a tile's top, the inner ring of a bevel) stays put, so the hull never folds
  // over the face and draws creases across it
  float w = px;
  vWallC = vec2(-1e5); vWallR = 0.0; vWallW = 0.0;
  if (uRet > 0.0 && uRetWallK > 0.0) {
    float rW = uRetWallR * length(modelViewMatrix[0].xyz) * abs(projectionMatrix[1][1]) / max(c.w, 1e-5) * res.y * 0.5;
    w = mix(px, max(px, uRetWallK * rW), uRet);
    vec2 cen = p.xy; float dc = 1e18;
    for (int i = 0; i < ${RET_CEN_MAX}; i++) { if (float(i) >= uRetNCen) break; vec2 q = p.xy - uRetCen[i]; if (dot(q, q) < dc) { dc = dot(q, q); cen = uRetCen[i]; } }
    vec4 cc = projectionMatrix * modelViewMatrix * vec4(cen, p.z, 1.0);
    vWallC = (cc.xy / cc.w * 0.5 + 0.5) * res; vWallR = rW; vWallW = w;
  }
#ifdef INKR
  // (the tube's own radius on screen, in the units px is in: a hull wider than the strip of tube beside its wall shows only ink, a black sliver. Never more than half the radius, and a line that thins out fades)
  float rPx = max(inkR * tractK + infl, 0.0) * length(modelViewMatrix[0].xyz) * abs(projectionMatrix[1][1]) / max(c.w, 1e-5) * res.y * 0.5;
  w = min(px, ${F(INK_HALF)} * rPx);
  w *= smoothstep(${F(INK_FADE_LO)}, ${F(INK_FADE_HI)}, w / ${F(MIN_LINE)});
#endif
  c.xy += nd * w * smoothstep(0.2, 0.6, length(vn.xy)) * 2.0 / res * c.w;
#ifdef HUG
  { vec2 gd = (projectionMatrix * modelViewMatrix * vec4(hug.xy, 0.0, 0.0)).xy; float gl = length(gd); if (gl > 1e-6 && hug.z > 0.0) c.xy += gd / gl * uHugGap * 2.0 / res * c.w; }
#endif
  gl_Position = c;
}`;

/** The Lobule vessels' deep tone: nearer black than the Anatomy's (CEL_STYLE.TUBE.INK_TONE 0.32), so the line holds at phone zoom (Mohammad 30 Nov 2026, "Lobule only"). */
export const LOBULE_INK_TONE = 0.22;

export const MICRO_INK_FS = /* glsl */ `
${FADE_GLSL}
uniform vec3 color;
uniform float opacity;
// a vessel's line is the Anatomy's (vessels/shaders.ts): the look's casing taken uOwn of the way to a deep tone (x ${F(LOBULE_INK_TONE)}) of the part's own colour (Mohammad 20 Nov: "lobule
// vessels should have black outlines just like other vessels"); uOwn 0: the flat ink colour (the tissue's)
uniform float uOwn;
varying vec3 vOwnC;
// the haze: what lies away from the scene's subject (|y| past uHaze.x, whole by uHaze.y, local units) melts toward uHazeCol by up to uHaze.z, its detail and line with it, as a lens's
// depth of field would soften it (the next sinusoids, their Disse and plates must not pull the eye from the one in focus, Mohammad 20 Nov 2026); uHaze.z 0: none
uniform vec4 uHaze;
uniform vec3 uHazeCol;
varying float vHy;
float hazeK() { return uHaze.z * smoothstep(uHaze.x, uHaze.y, abs(vHy)); }
uniform float uHole;
varying vec2 vXY;
// the Reticulin stain (MICRO_FS uRet): the hull takes uRetHull as the stain comes in (a channel's: the cords' pink, so it melts into the plate; a wall's: the black framework)
uniform float uRet;
uniform vec3 uRetHull;
// (a channel's or a canal's hull wears what is behind it, not a fixed cord pink: cel3d.ts (RET_BEHIND_GLSL))
uniform float uRetBehindK;
// (a wall by tissue under a stain, trichrome.ts WALL_TISSUE: where a fragment lies across the wall (0 at the lumen, 1 at its outer edge) and round it, from the wall's centre, the lumen's radius
//  and the wall's width in CSS px (vWall*, MICRO_INK_VS). The ductule (uRetDots cells): a ring of cuboidal cells, a faint border between each, a round nucleus in each in uRetDotC.
//  The arteriole: the muscle coat in layers, its outer edge the dark adventitial line uRetEdge. uMicroDpr turns the fragment's device px into CSS px.)
uniform float uRetDots;
uniform vec3 uRetDotC;
uniform vec3 uRetEdge;
uniform float uMicroDpr;
varying vec2 vWallC;
varying float vWallR;
varying float vWallW;
${RET_BEHIND_GLSL}
#ifdef WARP
${LOB_CLIP_FS_GLSL}
#endif
void main() {
  vec3 hullC = uRetHull;
  if (uRet > 0.0 && uRetBehindK > 0.5) hullC = retBehind(vXY, uRetHull);
  if (uRet > 0.0 && vWallW > 0.0) {
    vec2 q = gl_FragCoord.xy / max(uMicroDpr, 1.0) - vWallC;
    float rr = clamp((length(q) - vWallR) / vWallW, 0.0, 1.0), ang = atan(q.y, q.x);
    if (uRetDots > 0.0) {
      // (px along the ring's middle from the cell's own middle; |f| 0.5 is the border with the next cell)
      float f = fract(ang * uRetDots / 6.2831853) - 0.5, arcPx = 6.2831853 / uRetDots * (vWallR + 0.5 * vWallW);
      hullC = mix(hullC, hullC * 0.78, 1.0 - smoothstep(0.5, 1.2, (0.5 - abs(f)) * arcPx));
      float nr = min(0.27 * vWallW, 0.3 * arcPx), dn = length(vec2(f * arcPx, (rr - 0.5) * vWallW));
      hullC = mix(hullC, uRetDotC, 1.0 - smoothstep(nr - 0.6, nr + 0.6, dn));
    } else {
      hullC *= 1.0 - 0.09 * (0.5 + 0.5 * cos(rr * 18.849556));
      hullC = mix(hullC, uRetEdge, smoothstep(0.82, 0.95, rr));
    }
  }
  if (fadedOut()) discard;
#ifdef WARP
  if (lobClipped()) discard;
#endif
  if (uHole > 0.0 && length(vXY) < uHole) discard;
  vec3 c = mix(mix(color, vOwnC * ${F(LOBULE_INK_TONE)}, uOwn), hullC, uRet);
  float o = opacity;
  gl_FragColor = vec4(mix(c, uHazeCol, hazeK()) * o, o);
}`;

export type RGB = readonly [number, number, number] | readonly number[];

/** A part's two materials: its toon pass and its ink. */
export interface MicroMats { toon: ShaderMaterial; ink: ShaderMaterial | null }
export interface MicroOptions {
  /** The Voronoi lobule's warp (lobule/geometry.ts lobWarp): the six corners of the cell the lobule is laid into, shared by every part of the Lobule. None: never warped. */
  warp?: { value: Vector2[] };
  /** The unit in focus's clip (lobule/geometry.ts LOB_CLIP_FS_GLSL: uClipA, uClipB, uClipN), shared with the warp: a warped part takes both. */
  clip?: LobClipUniforms;
  tint?: RGB; ink?: RGB | null; px?: number;
  /** The geometry carries a `color` attribute (vertex colours). */
  vertexColors?: boolean;
  /** The vertex colours melt into this colour by the geometry's `lum` (one weight per vertex): the colour moves with no vertex written (the sinusoid's wall and its blood). */
  lumen?: { value: Color };
  /** The haze's uniforms, shared by every part of a scene (hazeUniforms()); none by default. */
  haze?: HazeUniforms;
  /** Flow marks along a tube (the geometry has `aux`, the place along it, and `aux2`, across it): set them with MicroPart.setFlow. */
  flow?: boolean;
  /** Real gaps through the sheet along x (the geometry's local x and y): `gaps.tex` holds one texel per slot per side, `gaps.x` its layout (see MICRO_FS GAPS). */
  gaps?: { tex: Texture; x: Vector4 };
  /** The second bore of each slot as round holes in a shell (the geometry carries `aux`, the place down the wall, µm; needs `gaps`): its s down the wall and its x from the slot's centre. */
  holes?: { s: number; dx: number };
  /** Draw both sides (a thin sheet seen from either side). */
  doubleSide?: boolean;
  /** Drawn see-through (opacity below 1): sorted after the solid parts, no depth written. */
  transparent?: boolean;
  /** The shape's line drawn inside its fill, this many CSS px (the small solid shapes: red cells, nuclei, albumin, the cells of the lining); 0 or none: no such line. */
  rim?: number;
  /** The rim measured against the plane's up (world z) instead of the eye: for a flat shape lying on the plate (a nucleus, the lining, a stellate cell), whose n.v fall-off is steep on one side
   *  and shallow on the other wherever the eye is not straight over it, so its ring was twice as thick on the side away from the eye (eyes 20 Nov). Its equator is its outline from above, and it is one tone (no shade crescent inside the ring). */
  rimUp?: boolean;
  /** The rim from the dome's own ellipse (aux, aux2 per vertex: ellipsoid(..., dome, uv)), exact whatever the triangles. */
  rimUV?: boolean;
  /** The scene's share of the line (one shared uniform, 0 to 1): far off, a red cell a few px across was all line, a dark dot (eyes 20 Nov, the lumen in the dive). */
  rimK?: { value: number };
  /** Six portal tracts' mouths in one part (the geometry carries `tract`, see PART_VS_PLACE): the six scales, the live radius of each as a share of its rest radius. */
  tract?: { value: number[] };
  /** The part is the tracts' inlet tubes: the geometry also carries `tractIn`, and the tubes thin about their own centre line (PART_VS_PLACE). */
  tractIn?: boolean;
  /** A per-vertex swelling (the geometry carries `swell`, see MICRO_VS), set with setSwell. */
  swell?: boolean;
  /** The geometry carries `inkR` (each vertex's tube radius, local units): the ink's width never outgrows the tube, and thins out with it (MICRO_INK_VS). Every tube part. */
  inkR?: boolean;
  /** The part moves with its vessel's wall as the vessel swells (the geometry carries `hug`, see MICRO_VS), set with setHug. */
  hug?: boolean;
  /** A HUG part stands this many px (the line's unit) out from its vessel's wall on screen, so the vessel's outline lies between them. */
  hugGap?: number;
  /** The part's shape follows the sinusoid's state on the GPU (the geometry carries `dH` and `dD`, and with `second` also `dH2`; sinusoid-shape.ts): `u` is the scene's one shape uniform. */
  shape?: { u: { value: Vector4 }; second?: boolean; anchored?: boolean; inlet?: InletUniforms; tint?: boolean };
  /** The Reticulin stain's shared uniforms (the Lobule's, retUniforms()) and what this part is under it: a channel (a pale lumen lined by the cords' pink and the black line), a
   *  wall (a pale lumen in a black hull) or a cord's own canal (the bile canaliculi: the cords' pink). None: never stained. */
  /** `tissue`: a wall's tissue under the stain (trichrome.ts WALL_TISSUE): a thin vein's line (default), the arteriole's muscle coat, the ductule's epithelium. */
  ret?: { u: RetUniforms; mode: 'channel' | 'wall' | 'cord'; tissue?: WallTissue; fill?: 'muscle' | 'fibre' };
}
/** The Reticulin stain's uniforms, shared by every part of the Lobule (MICRO_FS uRet). */
export interface RetUniforms { uRet: { value: number }; uRetLumen: { value: Color }; uRetCyto: { value: Color }; uRetFibre: { value: Color }; uRetW: { value: number };
  uRetLine: { value: number }; hullCyto: Color; hullWall: Color;
  /** The arteriole's muscle coat and the ductule's epithelium and nuclei under the stain (trichrome.ts wallTissueRgb). */
  hullMuscle: Color; hullDuct: Color; ductNuc: Color; hullFibre: Color;
  /** What lies behind a channel (cel3d.ts (RET_BEHIND_GLSL)): the plate's strands, shared by reference with the plate's own shader. */
  behind: BehindUniforms }
export const retUniforms = (): RetUniforms => ({ uRet: { value: 0 }, uRetLumen: { value: new Color() }, uRetCyto: { value: new Color() }, uRetFibre: { value: new Color() },
  uRetW: { value: 1 }, uRetLine: { value: 0 }, hullCyto: new Color(), hullWall: new Color(), hullMuscle: new Color(), hullDuct: new Color(), ductNuc: new Color(),
  hullFibre: new Color(), behind: behindUniforms() });
/** The strands' uniforms of a part that is never stained: nothing behind it (one set, read by no part's stain). */
const NO_BEHIND = behindUniforms();

/** The gap table of a part without gaps: one closed texel. */
const NO_GAPS = new DataTexture(new Uint8Array(4), 1, 1);
NO_GAPS.needsUpdate = true;

/** Sets a three Color from raw sRGB numbers (no conversion: the shaders write them as they are). */
export const rawRGB = (c: Color, rgb: RGB): Color => c.setRGB(rgb[0]!, rgb[1]!, rgb[2]!, LinearSRGBColorSpace);

/** The toon and ink materials of a part. `fade` is the view's one dissolve uniform (the dive). */
/** A scene's haze uniforms (see MICRO_FS): x where it starts and y where it is whole (|y|, local units), z how far toward the colour; w unused. */
export interface HazeUniforms { uHaze: { value: Vector4 }; uHazeCol: { value: Color } }
export const hazeUniforms = (): HazeUniforms => ({ uHaze: { value: new Vector4(1e9, 2e9, 0, 0) }, uHazeCol: { value: new Color() } });

/** The ink hull's depth offset (polygonOffset, away from the eye): in the depth buffer's own smallest steps (units) and by the face's slope (factor), so a fill is nearer than its own line at any precision. */
export const INK_DEPTH_UNITS = 4, INK_DEPTH_FACTOR = 1;

export function microMaterials(res: { value: Vector2 }, fade: { value: number }, o: MicroOptions = {}): MicroMats {
  const haze = o.haze ?? hazeUniforms();
  const toon = new ShaderMaterial({ name: 'micro toon',
    vertexShader: MICRO_VS, fragmentShader: MICRO_FS, vertexColors: !!o.vertexColors,
    defines: { ...(o.warp ? { WARP: '' } : {}), ...(o.flow ? { FLOW: '' } : {}), ...(o.gaps && !o.holes ? { GAPS: '' } : {}), ...(o.gaps && o.holes ? { HOLES: '' } : {}), 
      ...(o.rimUV ? { RIM_UV: '' } : {}), 
      ...(o.shape ? { SHAPE: '', ...(o.shape.second ? { SHAPE2: '' } : {}), ...(o.shape.anchored ? { SHAPE_AX: '' } : {}), ...(o.shape.tint ? { INLET_TINT: '' } : {}) } : {}), 
      ...(o.swell ? { SWELL: '' } : {}), ...(o.hug ? { HUG: '' } : {}), ...(o.tract ? { TRACT: '' } : {}), ...(o.tractIn ? { TRACT_IN: '' } : {}),
      ...(o.lumen ? { LUMEN: '' } : {}) },
    uniforms: {
      uTract: o.tract ?? { value: [1, 1, 1, 1, 1, 1] },
      // (every toon carries the blood's colour too, black where it melts into none: a program read without LUMEN still finds it)
      uLumen: o.lumen ?? { value: new Color() },
      tint: { value: rawRGB(new Color(), o.tint ?? [1, 1, 1]) }, opacity: { value: 1 }, inflate: { value: 0 }, uSwell: { value: new Vector2(0, 0) }, uHug: { value: new Vector2(0, 0) }, uHugGap: { value: o.hugGap ?? 0 }, uRes: res, uShape: o.shape?.u ?? shapeUniform(), fade,
      ...(o.shape?.inlet ?? inletUniforms()),
      uHole: { value: 0 }, uGran: { value: new Vector2(0, 0.39) }, uRim: { value: o.rim ?? 0 }, uRimUp: { value: o.rimUp ? 1 : 0 }, uRimK: o.rimK ?? { value: 1 }, uMicroDpr: MICRO_DPR, uRimCol: { value: rawRGB(new Color(), o.ink ?? [0.1, 0.08, 0.1]) }, uWash: { value: new Vector4(0, 0, 0, 0) }, uWashCol: { value: new Color(1, 0.7, 0.2) }, uWashR: { value: 0 },
      uHaze: haze.uHaze, uHazeCol: haze.uHazeCol,
      ...(o.warp ? { uWarp: o.warp, ...(o.clip ?? lobClipUniforms()) } : {}),
      ...CHEV_UNIFORMS, uFlowT: { value: 0 }, uFlowPitch: { value: 0.12 }, uFlowK: { value: 0 }, uFlowHead: { value: 0 }, uFlowCol: { value: new Color(1, 1, 1) },
      uFlowR: { value: 0.02 }, uDpr: { value: 2 }, uFlowDark: { value: 0 }, uFlowDir: { value: 1 }, uFlowInk: { value: rawRGB(new Color(), hexRGB(LENS_SHARED.chevron)) },
      // (every toon carries the gaps' uniforms too, a blank texture and no slots where it has none, so a program read without GAPS still finds each one)
      uGaps: { value: o.gaps?.tex ?? NO_GAPS }, uGapX: { value: o.gaps?.x ?? new Vector4(0, 0, 0, 0) }, uHoleP: { value: new Vector2(o.holes?.s ?? 0, o.holes?.dx ?? 0) },
      // (every toon carries the stain's uniforms, at 0 where it has none)
      uRet: o.ret?.u.uRet ?? { value: 0 },
        uRetCh: { value: o.ret ? { wall: 0, channel: 1, cord: 2 }[o.ret.mode] : 0 },
        uRetLumen: o.ret?.fill ? { value: o.ret.fill === 'muscle' ? o.ret.u.hullMuscle : o.ret.u.hullFibre } : o.ret?.u.uRetLumen ?? { value: new Color() },
        uRetCyto: o.ret?.u.uRetCyto ?? { value: new Color() },
      uRetFibre: o.ret?.u.uRetFibre ?? { value: new Color() }, uRetW: o.ret?.u.uRetW ?? { value: 1 },
      uRetLine: o.ret?.u.uRetLine ?? { value: 0 },
      ...(o.ret?.u.behind ?? NO_BEHIND),
    },
    side: o.doubleSide ? 2 : FrontSide, transparent: !!o.transparent, depthWrite: !o.transparent, ...PREMULT_OVER,   // (the fragment writes c * opacity, opacity: materials/premult.ts)
  });
  const ink = o.ink === null ? null : new ShaderMaterial({ name: 'micro ink',
    vertexShader: MICRO_INK_VS, fragmentShader: MICRO_INK_FS, vertexColors: !!o.vertexColors, 
      defines: { ...(o.warp ? { WARP: '' } : {}), ...(o.shape ? { SHAPE: '', ...(o.shape.second ? { SHAPE2: '' } : {}), ...(o.shape.anchored ? { SHAPE_AX: '' } : {}) } : {}),
        ...(o.swell ? { SWELL: '' } : {}), ...(o.inkR ? { INKR: '' } : {}), ...(o.hug ? { HUG: '' } : {}), ...(o.tract ? { TRACT: '' } : {}), ...(o.tractIn ? { TRACT_IN: '' } : {}) },
    uniforms: { uTract: toon.uniforms.uTract!, uSwell: toon.uniforms.uSwell!,
      uHug: toon.uniforms.uHug!, uHugGap: toon.uniforms.uHugGap!,
      uShape: toon.uniforms.uShape!, uInlet: toon.uniforms.uInlet!,
      color: { value: rawRGB(new Color(), o.ink ?? [0.1, 0.08, 0.1]) }, opacity: toon.uniforms.opacity!, tint: toon.uniforms.tint!, inflate: toon.uniforms.inflate!,
      uHole: toon.uniforms.uHole!, uOwn: { value: 0 },
      px: { value: Math.max(MIN_LINE, o.px ?? CEL_STYLE.MICRO.LINE) }, res, fade, uHaze: haze.uHaze, uHazeCol: haze.uHazeCol,
      uRet: o.ret?.u.uRet ?? { value: 0 },
      uRetHull: { value: !o.ret ? new Color() : o.ret.mode !== 'wall' ? o.ret.u.hullCyto
        : o.ret.tissue === 'muscle' ? o.ret.u.hullMuscle : o.ret.tissue === 'duct' ? o.ret.u.hullDuct : o.ret.tissue === 'fibre' ? o.ret.u.hullFibre : o.ret.u.hullWall },
      uRetWallK: { value: o.ret?.mode === 'wall' ? WALL_TISSUE[o.ret.tissue ?? 'vein'].k : 0 }, uRetWallR: { value: 0 },
      uRetDots: { value: o.ret?.mode === 'wall' ? WALL_TISSUE[o.ret.tissue ?? 'vein'].dots : 0 },
      uRetCen: { value: Array.from({ length: RET_CEN_MAX }, () => new Vector2()) }, uRetNCen: { value: 0 }, uRetDotC: { value: o.ret?.u.ductNuc ?? new Color() },
      uRetEdge: { value: o.ret?.u.hullWall ?? new Color() }, uMicroDpr: MICRO_DPR,
      uRetBehindK: { value: o.ret && o.ret.mode !== 'wall' ? 1 : 0 }, ...(o.ret?.u.behind ?? NO_BEHIND), ...(o.warp ? { uWarp: o.warp, ...(o.clip ?? lobClipUniforms()) } : {}) },
    side: DoubleSide, transparent: !!o.transparent, depthWrite: !o.transparent, ...PREMULT_OVER,
    // (the hull's faces toward the viewer sit INK_BACK behind the shape's own in the vertex shader, but that is a share of the eye's distance: where the depth buffer cannot tell the two apart, a flat top such as the
    //  central vein's pool, the line won and the fill drew black. The hardware's own offset is in the smallest step the buffer resolves, so it holds at any precision: the line is never nearer than its fill)
    polygonOffset: true, polygonOffsetFactor: INK_DEPTH_FACTOR, polygonOffsetUnits: INK_DEPTH_UNITS,
  });
  return { toon, ink };
}

/** One shape drawn with its ink behind it. */
export class MicroPart {
  readonly group = new Group();
  readonly toonMesh: Mesh;
  readonly inkMesh: Mesh | null;
  readonly geometry: BufferGeometry;
  readonly mats: MicroMats;
  constructor(geometry: BufferGeometry, mats: MicroMats, name = 'micro') {
    this.geometry = geometry; this.mats = mats;
    this.toonMesh = new Mesh(geometry, mats.toon);
    this.inkMesh = mats.ink ? new Mesh(geometry, mats.ink) : null;
    this.toonMesh.name = name; if (this.inkMesh) this.inkMesh.name = `${name}/ink`;
    for (const m of [this.toonMesh, this.inkMesh]) if (m) { m.frustumCulled = false; this.group.add(m); }
  }
  setTint(rgb: RGB): void { rawRGB(this.mats.toon.uniforms.tint!.value as Color, rgb); }
  setInk(rgb: RGB): void { if (this.mats.ink) rawRGB(this.mats.ink.uniforms.color!.value as Color, rgb); rawRGB(this.mats.toon.uniforms.uRimCol!.value as Color, rgb); }
  /** A vessel's line: `rgb` (the look's casing) taken `own` of the way to a deep tone of the part's own colour, as the Anatomy's vessels are inked. */
  setVesselInk(rgb: RGB, own: number = CEL_STYLE.TUBE.INK_OWN): void { if (!this.mats.ink) return; this.setInk(rgb); this.mats.ink.uniforms.uOwn!.value = own; }
  /** Not drawn within r (local units) of the part's origin, its ink neither; 0: drawn whole. */
  /** The fill's grain: strength (0 none) and frequency per local unit. */
  setGrain(amp: number, freq: number): void { (this.mats.toon.uniforms.uGran!.value as Vector2).set(amp, freq); }
  setHole(r: number): void { this.mats.toon.uniforms.uHole!.value = r; }
  /** The swelling now (SWELL parts): each vertex moves out by its radius times (whole + share x its own share). */
  setSwell(whole: number, share: number): void { (this.mats.toon.uniforms.uSwell!.value as Vector2).set(whole, share); }
  /** The vessel's swelling the part hugs now (HUG parts): its whole widening and its share's, as the vessel's own setSwell has them. */
  setHug(whole: number, share: number): void { (this.mats.toon.uniforms.uHug!.value as Vector2).set(whole, share); }
  setOpacity(a: number): void { this.mats.toon.uniforms.opacity!.value = a; this.group.visible = a > 0.002; }
  /** The wedged column's wash on a stream: its strength, the portal and central ends (µm along) and how far it has come from the central end (0 to 1), in its colour. */
  setWash(k: number, portalX: number, centralX: number, progress: number, rgb: RGB): void {
    (this.mats.toon.uniforms.uWash!.value as Vector4).set(k, portalX, centralX, progress); rawRGB(this.mats.toon.uniforms.uWashCol!.value as Color, rgb);
  }
  /** The lobule's wash: strength k, its front `front` lobule radii from the centre (the part's local origin), `perR` local units to a lobule radius. */
  setRadialWash(k: number, front: number, perR: number, rgb: RGB): void {
    const u = this.mats.toon.uniforms;
    (u.uWash!.value as Vector4).set(k, 0, 0, front); u.uWashR!.value = perR; rawRGB(u.uWashCol!.value as Color, rgb);
  }
  /** A flowing part's marks: how far they have run, their pitch (local units), their tone and strength, and filled heads (the bile) or open chevrons. */
  setFlow(t: number, pitch: number, rgb: RGB, k: number, head = 0, r = 0.02, dark = false, dpr = 2): void {
    const u = this.mats.toon.uniforms;
    u.uFlowT!.value = ((t % 1e4) + 1e4) % 1e4; u.uFlowPitch!.value = pitch; u.uFlowK!.value = k; u.uFlowHead!.value = head; rawRGB(u.uFlowCol!.value as Color, rgb);
    u.uFlowR!.value = r; u.uFlowDark!.value = dark ? 1 : 0;
    u.uDpr!.value = dpr;
  }
  /** The way the marks run along this tube: lobule/flow-dir.ts dirOfFlow of its bed's signed flow (+1 with the path, -1 against it). */
  setFlowDir(dir: number): void { this.mats.toon.uniforms.uFlowDir!.value = dir; }
  set renderOrder(o: number) { this.toonMesh.renderOrder = o; if (this.inkMesh) this.inkMesh.renderOrder = o; }
  dispose(): void { this.geometry.dispose(); this.mats.toon.dispose(); this.mats.ink?.dispose(); }
}

/** Many copies of one shape (cells, pores, albumin): the toon and the ink are two instanced meshes that share the matrices and colours. */
export class MicroMany {
  readonly group = new Group();
  readonly toon: InstancedMesh;
  readonly ink: InstancedMesh | null;
  private readonly col = new Color();
  readonly geometry: BufferGeometry;
  readonly mats: MicroMats;
  readonly capacity: number;
  /** `colours`: the copies each wear a colour of their own (`setAt`'s rgb). three.js gives a mesh its colour attribute, and so its colour program, only at the first `setColorAt`,
   *  which would be a late compile once the view is built (a stall in the dive: tests/program-warm.test.ts); here the attribute is there from the constructor,
   *  so the program is the one the boot warms. */
  constructor(geometry: BufferGeometry, mats: MicroMats, capacity: number, name = 'micro-many', colours = false) {
    this.geometry = geometry; this.mats = mats; this.capacity = capacity;
    this.toon = new InstancedMesh(geometry, mats.toon, capacity);
    if (colours) this.toon.instanceColor = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    this.ink = mats.ink ? new InstancedMesh(geometry, mats.ink, capacity) : null;
    this.toon.name = name; if (this.ink) this.ink.name = `${name}/ink`;
    for (const m of [this.toon, this.ink]) if (m) { m.frustumCulled = false; m.count = 0; this.group.add(m); }
  }
  /** Writes copy i (its matrix and, when given, its colour); call `commit(n)` once all are written. */
  setAt(i: number, m: Matrix4, rgb?: RGB): void {
    this.toon.setMatrixAt(i, m); this.ink?.setMatrixAt(i, m);
    if (rgb) this.toon.setColorAt(i, rawRGB(this.col, rgb));
  }
  commit(n: number): void {
    const c = Math.min(n, this.capacity);
    this.toon.count = c; this.toon.instanceMatrix.needsUpdate = true; if (this.toon.instanceColor) this.toon.instanceColor.needsUpdate = true;
    if (this.ink) { this.ink.count = c; this.ink.instanceMatrix.needsUpdate = true; }
    this.group.visible = c > 0;
  }
  setTint(rgb: RGB): void { rawRGB(this.mats.toon.uniforms.tint!.value as Color, rgb); }
  setInk(rgb: RGB): void { if (this.mats.ink) rawRGB(this.mats.ink.uniforms.color!.value as Color, rgb); rawRGB(this.mats.toon.uniforms.uRimCol!.value as Color, rgb); }
  set renderOrder(o: number) { this.toon.renderOrder = o; if (this.ink) this.ink.renderOrder = o; }
  dispose(): void { this.geometry.dispose(); this.mats.toon.dispose(); this.mats.ink?.dispose(); this.toon.dispose(); this.ink?.dispose(); }
}

// ---- geometry ----------------------------------------------------------------------------------------------------------------------

/** The slicing meter (L4, 21 Nov): every vertex a MeshBuilder writes counts one, and every vertex it copies into a geometry counts one more, so the work of a build step is a NUMBER, the same on every
 *  machine. The micro views' builders yield when `STEP_WORK` has gone by (`Pacer`), and tests/micro-slices.test.ts judges every step of both builds by this meter, never by a clock. */
export const meshWork = { n: 0 };
/** What a build step may take before it yields (vertices written plus vertices copied). One whole step is this plus its one unsplittable unit (a course, a cell), so it stays under `STEP_WORK_CAP`. */
export const STEP_WORK = 4_000;
/** The pace a build step takes (STEP_WORK); tests set it to Infinity to build each section whole and compare the result with the sliced one. */
export const pacing = { stepWork: STEP_WORK };
/** What copying or turning one vertex costs against writing it (measured on the build: a write is about 16 times a copy). */
export const COPY_W = 1 / 16;
/** The cap tests hold every step of the micro views' builds to: the plan's 40 000 vertices. */
export const STEP_WORK_CAP = 40_000;
/** One generator's pace: `due()` is true once `STEP_WORK` of the meter has gone by since it last was (or since it was made), and starts the next step's count. `if (pace.due()) yield;` is a place a slice may end. */
export class Pacer {
  private mark = meshWork.n;
  due(): boolean { if (meshWork.n - this.mark < pacing.stepWork) return false; this.mark = meshWork.n; return true; }
  /** Starts a step now (after a yield that was not asked for by `due`). */
  restart(): void { this.mark = meshWork.n; }
}

/** A growing indexed mesh: positions, normals, optional colours. */
export class MeshBuilder {
  p: number[] = []; n: number[] = []; c: number[] = []; idx: number[] = [];
  /** One number per vertex for a shader's own use (`aux`), and a second (`aux2`): push it right after each v(), for every vertex or none. */
  aux: number[] = []; aux2: number[] = [];
  get count(): number { return this.reusing ? this.rp / 3 : this.p.length / 3; }
  // A builder made again every frame (the Kupffer cell's swaying arms) writes over what it held: `reset` only moves the write places back, `settle` cuts the arrays to what was written
  // (a frame allocated about 750 KB of arrays in the Sinusoid view before: pauses of 61 to 96 ms in the camera phase, iPhone ?perf 058a1e1d).
  private reusing = false; private rp = 0; private rc = 0; private ri = 0;
  /** Empties the builder to be filled again, over the same arrays (`aux` and `aux2` are pushed to by their callers, so they start again empty). */
  reset(): this { this.reusing = true; this.rp = 0; this.rc = 0; this.ri = 0; this.aux.length = 0; this.aux2.length = 0; return this; }
  private settle(): void {
    if (!this.reusing) return;
    if (this.p.length !== this.rp) { this.p.length = this.rp; this.n.length = this.rp; }
    if (this.c.length !== this.rc) this.c.length = this.rc;
    if (this.idx.length !== this.ri) this.idx.length = this.ri;
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, col?: RGB): number {
    const l = Math.hypot(nx, ny, nz) || 1;
    if (this.reusing) {
      const i = this.rp, p = this.p, n = this.n;
      p[i] = x; p[i + 1] = y; p[i + 2] = z; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l; this.rp = i + 3;
      if (col) {
        const j = this.rc, c = this.c;
        c[j] = col[0]!; c[j + 1] = col[1]!; c[j + 2] = col[2]!; this.rc = j + 3;
      }
      meshWork.n++;
      return i / 3;
    }
    this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l);
    if (col) this.c.push(col[0]!, col[1]!, col[2]!);
    meshWork.n++;
    return this.count - 1;
  }
  tri(a: number, b: number, c: number): void {
    if (!this.reusing) { this.idx.push(a, b, c); return; }
    const i = this.ri, x = this.idx;
    x[i] = a; x[i + 1] = b; x[i + 2] = c; this.ri = i + 3;
  }
  quad(a: number, b: number, c: number, d: number): void {
    if (!this.reusing) { this.idx.push(a, b, c, a, c, d); return; }
    const i = this.ri, x = this.idx;
    x[i] = a; x[i + 1] = b; x[i + 2] = c; x[i + 3] = a; x[i + 4] = c; x[i + 5] = d; this.ri = i + 6;
  }
  /** A strip between two rows of the same length (row a then row b, counter-clockwise seen from the front when a runs left to right below b). */
  strip(a0: number, b0: number, len: number, closed = false): void {
    const m = closed ? len : len - 1;
    for (let i = 0; i < m; i++) { const i1 = (i + 1) % len; this.quad(a0 + i, a0 + i1, b0 + i1, b0 + i); }
  }
  /** Vertices `from` to `to` once more, mirrored in y (place and normal, the same colour): a shape's far side, byte for byte what `v` would write. A reusing builder's, all coloured or none. */
  mirrorY(from: number, to: number): void {
    const p = this.p, n = this.n, c = this.c, k = (to - from) * 3, kc = this.rc > 0 ? k : 0;
    for (let s = from * 3, i = this.rp, e = s + k; s < e; s += 3, i += 3) { p[i] = p[s]!; p[i + 1] = -p[s + 1]!; p[i + 2] = p[s + 2]!; n[i] = n[s]!; n[i + 1] = -n[s + 1]!; n[i + 2] = n[s + 2]!; }
    for (let s = from * 3, j = this.rc, e = s + kc; s < e; s++, j++) c[j] = c[s]!;
    this.rp += k; this.rc += kc; meshWork.n += COPY_W * (to - from);
  }
  build(into: BufferGeometry = new BufferGeometry()): BufferGeometry { for (const _ of this.buildSteps(into)); return into; }
  /** `build` in sections (each `yield` is a place a slice may end): the triangles are turned in chunks, then each attribute and the index are copied, one section each. Same result as `build`, byte for byte. */
  *buildSteps(into?: BufferGeometry, pace: Pacer = new Pacer()): Generator<void, BufferGeometry> {
    this.settle();
    const g = into ?? new BufferGeometry();
    for (const _ of this.orientSteps()) { if (pace.due()) yield; }
    // (each array is copied in runs a step can end between: one part's positions were one unit of 26 000 of the meter, a 20 to 40 ms step on a phone, iPhone ?perf 3 Dec "lobule vessels")
    const copy = function* (to: Float32Array | Uint32Array, from: number[], k: number): Generator<void> {
      const run = Math.max(k, Math.floor(STEP_WORK * k / COPY_W / 2));
      for (let i = 0; i < from.length; i += run) {
        const e = Math.min(from.length, i + run);
        to.set(i === 0 && e === from.length ? from : from.slice(i, e), i);   // (the engine's own copy: element by element here was most of a build's time on a patient's change)
        meshWork.n += COPY_W * (e - i) / k;
        if (pace.due()) yield;
      }
    };
    const set = function* (name: string, arr: number[], k: number): Generator<void> {
      const old = g.getAttribute(name) as BufferAttribute | undefined;
      if (old && old.array.length === arr.length) { yield* copy(old.array as Float32Array, arr, k); old.needsUpdate = true; return; }
      const to = new Float32Array(arr.length);
      yield* copy(to, arr, k);
      g.setAttribute(name, new BufferAttribute(to, k));
    };
    const attrs: [string, number[], number][] = [['position', this.p, 3], ['normal', this.n, 3]];
    if (this.c.length) attrs.push(['color', this.c, 3]);
    if (this.aux.length) attrs.push(['aux', this.aux, 1]);
    if (this.aux2.length) attrs.push(['aux2', this.aux2, 1]);
    for (const [name, arr, k] of attrs) { yield* set(name, arr, k); if (pace.due()) yield; }
    const ix = g.getIndex();
    if (ix && ix.array.length === this.idx.length) { yield* copy(ix.array as Uint32Array, this.idx, 3); ix.needsUpdate = true; }
    else { const to = new Uint32Array(this.idx.length); yield* copy(to, this.idx, 3); g.setIndex(new BufferAttribute(to, 1)); }
    if (pace.due()) yield;
    g.computeBoundingSphere();
    meshWork.n += COPY_W * this.count;
    return g;
  }
  /** Every triangle wound to face the way its vertices' normals do. A triangle wound against its normals is culled by its toon (front faces only) and drawn by its ink (back faces),
   *  so it shows as a hole of ink colour: the dark red cells (a lathe wound inside out) and the X across every hepatocyte (the top's fan folding where the inset ring crosses itself at a
   *  rounded corner), 20 Nov 2026. Turning each one here fixes every shape built, whatever builds it. */
  private *orientSteps(): Generator<void> {
    const p = this.p, n = this.n, ix = this.idx;
    for (let t = 0; t + 2 < ix.length; t += 3) {
      if (t % 3000 === 0) { meshWork.n += COPY_W * 1000 * 3; yield; }   // (a thousand triangles turned)
      const a = ix[t]! * 3, b = ix[t + 1]! * 3, c = ix[t + 2]! * 3;
      const e1x = p[b]! - p[a]!, e1y = p[b + 1]! - p[a + 1]!, e1z = p[b + 2]! - p[a + 2]!;
      const e2x = p[c]! - p[a]!, e2y = p[c + 1]! - p[a + 1]!, e2z = p[c + 2]! - p[a + 2]!;
      const fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x;
      const d = fx * (n[a]! + n[b]! + n[c]!) + fy * (n[a + 1]! + n[b + 1]! + n[c + 1]!) + fz * (n[a + 2]! + n[b + 2]! + n[c + 2]!);
      if (d < 0) { const k = ix[t + 1]!; ix[t + 1] = ix[t + 2]!; ix[t + 2] = k; }
    }
  }
}

export type P2 = [number, number];

/** The outward unit normal of a closed, counter-clockwise outline at each point (the average of its two edges'). */
export function outlineNormals(pts: readonly P2[]): P2[] {
  const n = pts.length, out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n]!, c = pts[(i + 1) % n]!;
    let ex = c[0] - a[0], ey = c[1] - a[1];
    const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l;
    out.push([ey, -ex]);   // (counter-clockwise: the outside is to the right of the way round)
  }
  return out;
}

/** Signed area (positive: counter-clockwise). */
export const areaOf = (pts: readonly P2[]): number => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i]!, q = pts[(i + 1) % pts.length]!; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

/** Corners rounded off a closed outline by Chaikin's cut, `iter` times. */
export function chaikin(pts: readonly P2[], iter = 2, k = 0.25): P2[] {
  let cur = pts.slice() as P2[];
  for (let t = 0; t < iter; t++) {
    const nxt: P2[] = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i]!, b = cur[(i + 1) % cur.length]!;
      nxt.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [a[0] + (b[0] - a[0]) * (1 - k), a[1] + (b[1] - a[1]) * (1 - k)]);
    }
    cur = nxt;
  }
  return cur;
}

/** A pillow: a closed outline (counter-clockwise, star-shaped about its centroid) raised into a slab with a flat top at `zTop`, a rounded bevel `bevel` wide and a wall down to `zBot`.
 *  The bevel's normals turn smoothly from up to out, so its tones fall in clean bands (lit on the upper left, shade on the lower right) and the ink runs round the outline. */
export function pillow(b: MeshBuilder, outline: readonly P2[], zTop: number, zBot: number, bevel: number, col?: RGB, rings = 4, centre?: P2): void {
  let pts = outline as P2[];
  if (areaOf(pts) < 0) pts = pts.slice().reverse();
  const nrm = outlineNormals(pts), n = pts.length;
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= n; cy /= n;
  if (centre) { cx = centre[0]; cy = centre[1]; }   // (a shape not star-shaped about its centroid, an arrow, gives a point it is)
  // the inset ring the bevel starts from (never past the centre)
  const inset = pts.map((p, i) => {
    const d = Math.hypot(p[0] - cx, p[1] - cy), k = Math.min(bevel, d * 0.7);
    return [p[0] - nrm[i]![0] * k, p[1] - nrm[i]![1] * k, k] as const;
  });
  const c0 = b.v(cx, cy, zTop, 0, 0, 1, col);
  const rows: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const phi = (r / rings) * Math.PI / 2, s = Math.sin(phi), cphi = Math.cos(phi);
    rows.push(b.count);
    for (let i = 0; i < n; i++) {
      const q = inset[i]!, k = q[2];
      b.v(q[0] + nrm[i]![0] * k * s, q[1] + nrm[i]![1] * k * s, zTop - k + k * cphi, nrm[i]![0] * s, nrm[i]![1] * s, cphi, col);
    }
  }
  // the wall
  const w0 = b.count;
  for (let i = 0; i < n; i++) b.v(pts[i]![0], pts[i]![1], zBot, nrm[i]![0], nrm[i]![1], 0, col);
  for (let i = 0; i < n; i++) b.tri(c0, rows[0]! + i, rows[0]! + ((i + 1) % n));
  for (let r = 0; r < rings; r++) b.strip(rows[r + 1]!, rows[r]!, n, true);
  b.strip(w0, rows[rings]!, n, true);
}

/** An ellipsoid (a sphere scaled by rx, ry, rz) at (x, y, z), its own axes turned by `a` about z. */
export function ellipsoid(b: MeshBuilder, x: number, y: number, z: number, rx: number, ry: number, rz: number, a = 0, col?: RGB, seg = 18, rings = 10, even = false, dome = false, uv = false): void {
  const ca = Math.cos(a), sa = Math.sin(a), base = b.count;
  // (dome: the top half only, open below. A flat shape on the plate seen from one side showed a sliver of its lower half past its equator, where its line (drawn at the equator against the
  //  plate's up) is, so the outline broke into a beaded line with gaps of pale fill there, eyes 20 Nov. From above, the lower half is never what shows.)
  const last = dome ? rings / 2 : rings;
  for (let r = 0; r <= last; r++) {
    // (even: the rings even in their width seen from above, not in angle, so a flat lens's outline falls off over a whole band and not one sliver of a ring at its edge: the line drawn in
    // the fill (uRim) reads its width from that fall-off, and a sliver gave a ring one device pixel wide and uneven, eyes 20 Nov)
    const th = even ? ellipsoidRingAngle(r, rings) : (r / rings) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i <= seg; i++) {
      const ph = (i / seg) * Math.PI * 2, cp = Math.cos(ph), sp = Math.sin(ph);
      const ux = st * cp, uy = st * sp, uz = ct;
      const lx = ux * rx, ly = uy * ry, nx = ux / rx, ny = uy / ry;
      b.v(x + lx * ca - ly * sa, y + lx * sa + ly * ca, z + uz * rz, nx * ca - ny * sa, nx * sa + ny * ca, uz / rz, col);
      if (uv) { b.aux.push(ux); b.aux2.push(uy); }   // (where it lies in its outline's unit circle, for RIM_UV)
    }
  }
  for (let r = 0; r < last; r++) for (let i = 0; i < seg; i++) {
    const a0 = base + r * (seg + 1) + i, b0 = a0 + seg + 1;
    b.quad(a0, b0, b0 + 1, a0 + 1);
  }
}

/** Ring r of `rings` (even count) at even steps of its radius seen from above, the top half mirrored below: 0 and π at the poles, π/2 at the equator. */
export function ellipsoidRingAngle(r: number, rings: number): number {
  const h = rings / 2;
  return r <= h ? Math.asin(Math.min(1, r / h)) : Math.PI - Math.asin(Math.min(1, (rings - r) / h));
}

/** A round tube along a path (x, y, z points) with a radius per point and round ends, its normals smooth round the tube. */
export function tube(b: MeshBuilder, path: readonly (readonly [number, number, number])[], radius: (i: number) => number, col?: RGB | ((i: number) => RGB), seg = 12, caps = true, range?: TubeRange): void {
  const m = path.length;
  if (m < 2) return;
  const { T, N, Bn } = tubeFrames(path);
  // (a piece of a path, for a welded junction: the rings i0..i1 of the whole path's own frames, so a cut tube's rings are exactly those the whole tube would have had)
  const i0 = range?.i0 ?? 0, i1 = range?.i1 ?? m - 1, capStart = caps && (range?.capStart ?? true), capEnd = caps && (range?.capEnd ?? true);
  const colAt = (i: number): RGB | undefined => (typeof col === 'function' ? col(i) : col);
  const rows: number[] = [];
  for (let i = i0; i <= i1; i++) {
    rows.push(b.count);
    const p = path[i]!, r = radius(i), nn = N[i]!, bn = Bn[i]!;
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const dx = nn[0] * ca + bn[0] * sa, dy = nn[1] * ca + bn[1] * sa, dz = nn[2] * ca + bn[2] * sa;
      b.v(p[0] + dx * r, p[1] + dy * r, p[2] + dz * r, dx, dy, dz, colAt(i));
    }
  }
  for (let i = 0; i < i1 - i0; i++) b.strip(rows[i]!, rows[i + 1]!, seg, true);
  if (!capStart && !capEnd) return;
  // round ends: a half sphere at each end
  for (const end of [i0, i1]) {
    if (end === i0 ? !capStart : !capEnd) continue;
    const p = path[end]!, r = radius(end), t = T[end]!, s = end === i0 ? -1 : 1, nn = N[end]!, bn = Bn[end]!;
    const ringsE = 4, start: number[] = [rows[end - i0]!];
    for (let q = 1; q <= ringsE; q++) {
      const ph = (q / ringsE) * Math.PI / 2, cr = Math.cos(ph), sr = Math.sin(ph);
      start.push(b.count);
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const dx = (nn[0] * ca + bn[0] * sa) * cr + t[0] * s * sr, dy = (nn[1] * ca + bn[1] * sa) * cr + t[1] * s * sr, dz = (nn[2] * ca + bn[2] * sa) * cr + t[2] * s * sr;
        b.v(p[0] + dx * r, p[1] + dy * r, p[2] + dz * r, dx, dy, dz, colAt(end));
      }
    }
    for (let q = 0; q < ringsE; q++) { if (s > 0) b.strip(start[q]!, start[q + 1]!, seg, true); else b.strip(start[q + 1]!, start[q]!, seg, true); }
  }
}

/** Which rings of a path `tube` builds (the whole path's own frames, so a cut piece's rings are the whole tube's), and which of its ends get a round cap. */
export interface TubeRange { i0: number; i1: number; capStart?: boolean; capEnd?: boolean }

/** A unit sphere (radius 1), for instanced round things (albumin, pores, nuclei). */
export function unitSphere(seg = 14, rings = 8): BufferGeometry {
  const b = new MeshBuilder();
  ellipsoid(b, 0, 0, 0, 1, 1, 1, 0, undefined, seg, rings);
  return b.build();
}

/** A unit capsule along x (length 1 between the centres of its round ends, radius 1 before scaling): microvilli, collagen fibres. */
export function unitRod(seg = 8): BufferGeometry {
  const b = new MeshBuilder();
  tube(b, [[-0.5, 0, 0], [0.5, 0, 0]], () => 1, undefined, seg, true);
  return b.build();
}

/** A red cell: a biconcave disc of radius 1 lying in the xy plane (thickness about 0.32 at the rim, 0.14 in the dimple), as a lathe. */
export function unitRbc(seg = 24, rings = 16): BufferGeometry {
  // the classic profile (Evans and Fung), half thickness against radius
  const prof: [number, number][] = [];
  const K = rings;
  for (let i = 0; i <= K; i++) {
    const r = Math.sin((i / K) * Math.PI / 2);   // (denser at the rim)
    const r2 = r * r, h = 0.5 * Math.sqrt(Math.max(0, 1 - r2)) * (0.14 + 1.0 * r2 - 0.56 * r2 * r2);
    prof.push([r, Math.max(h, i === K ? 0 : 0.02)]);
  }
  const b = new MeshBuilder();
  // the top half, then the bottom half (mirror), each a lathe of the profile
  for (const s of [1, -1]) {
    const rows: number[] = [];
    for (let i = 0; i <= K; i++) {
      const [r, h] = prof[i]!;
      // the profile's slope gives the normal: d(h)/d(r)
      const [r0, h0] = prof[Math.max(0, i - 1)]!, [r1, h1] = prof[Math.min(K, i + 1)]!;
      let dr = r1 - r0, dh = h1 - h0;
      if (i === K) { dr = 0; dh = -1; }
      const l = Math.hypot(dr, dh) || 1, nr = -dh / l * s * (i === K ? -1 : 1), nz = (dr / l) * s;
      rows.push(b.count);
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        b.v(r * ca, r * sa, s * h, (i === K ? 1 : nr) * ca, (i === K ? 1 : nr) * sa, i === K ? 0 : nz, undefined);
      }
    }
    for (let i = 0; i < K; i++) { if (s > 0) b.strip(rows[i]!, rows[i + 1]!, seg, true); else b.strip(rows[i + 1]!, rows[i]!, seg, true); }
  }
  return b.build();
}

/** A matrix for an instance: at (x, y, z), turned by `a` about z, scaled (sx, sy, sz). */
export function placeAt(m: Matrix4, x: number, y: number, z: number, sx: number, sy: number, sz: number, a = 0, tiltX = 0): Matrix4 {
  const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tiltX), st = Math.sin(tiltX);
  // R = Rz(a) * Rx(tilt), then scale
  m.set(
    ca * sx, -sa * ct * sy, sa * st * sz, x,
    sa * sx, ca * ct * sy, -ca * st * sz, y,
    0, st * sy, ct * sz, z,
    0, 0, 0, 1,
  );
  return m;
}
