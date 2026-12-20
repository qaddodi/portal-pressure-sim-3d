// The lobule as a true 3D scene (Settings > Figure depth > 3D lobule and sinusoid; Mohammad, 20 Nov 2026: "You just rebuild in 3D then. And make it perfect"). The same lobule the original draws
// (lobule-zoom.js build, ported in lobule/geometry.ts: the same seed, cells, courses and triads), built as solid, cel-shaded shapes in the flat lobule's own frame, so its shots, names,
// taps and dive fit unchanged:
//
//   the plates     every hepatocyte of the cords as a raised tile with a rounded bevel (its size, angle, zone tone, the dead cells of zone 3 in congestion, the cirrhotic jitter), a domed
//                  nucleus each, on the hexagon's ground in the original's gap colour
//   the vessels    the sinusoids, cross-links, inlet venules, the arterioles' twigs, the terminal lymphatics and the canaliculi as smooth round tubes at their own widths (widths.ts), lying in
//                  the grooves between the plates, in the lens's colour along their length (the flat view's inkAt); the space of Disse a pale sleeve under each sinusoid
//   the mouths     the central vein, the tracts' portal venule, arteriole, ductule and lymphatic as round openings going down into the slab (a lip, a wall, a dark floor), 64 segments
//   the marks      what the original paints over the cells beyond the cells themselves (the nutmeg of congestion, the Zones, Disse's collagen, the activated stellate cells, the septa, the tracts'
//                  and the vein's collagen) is the original's own painter (lobule-paint.js) on one plate laid over the tiles, with the cells left out, so no disease mark is lost
//
// It reads the flat view's state (eased values, layers, widths as they swell and shrink, lens colours), so the two never disagree: this file draws, the flat view keeps the model, the
// names, the taps and the clock. Flow marks: the original's chevrons ride on the flat view's own tubes, which are hidden here, so this scene shows none (the blood's colour along each sinusoid
// still runs from the portal's to the central vein's).
import { ORDER } from '../compositor.ts';
import { LinearSRGBColorSpace, Sphere, ShapeUtils, Vector2, CanvasTexture, CustomBlending, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Float32BufferAttribute, Texture, Vector3, Vector4, type BufferAttribute, BufferGeometry } from 'three';
import type { CelShared } from '../materials/cel.ts';
import type { CelObject } from '../materials/cel.ts';
import type { LobuleView } from '../lobule/view.ts';
import type { LookId } from '../../looks/looks.ts';
import type { Course, LobuleNet, P2 as LP2 } from '../lobule/geometry.ts';
import { LOBULE_R } from '../lobule/shots.ts';
import { UnitInk } from '../lobule/mark.ts';
import { TRACT_PATTERN, tractScales } from '../lobule/tract-venule.ts';
import { LobuleDew } from '../lobule/dew.ts';
import type { UnitShape } from '../lobule/geometry.ts';
import { AN_K, DISC_R, DUCT_R, LT_R, RS_N, lyTaper, congShare, inletRadius, sinRadius, twigR } from '../lobule/widths.ts';
/** The space of Disse's band and the widest bile canaliculus (lobule radii), which shrink to nothing as their layers go off (original: lobule-zoom-field.js, lobule-bile.js). */
const BILE_BC_R = 0.0036;
import { CASING } from '../vessels/cel-ink.ts';
import { LensFade } from '../lenses/fade.ts';
import type { LensId } from '../lenses/model.ts';
import { type InkContext, type Seg, inkAt, inkSignature, laneShares, sinW, streamsOf } from '../lobule/ink.ts';
import { InkClient, type InkLut, type InkPart, fillInk, fillSkins, inkLut, inkPart, inkReader, skinCount } from '../lobule/ink-fill.ts';
import { lookColours } from '../lobule/lz-colours.ts';
import { TRI_EASE_MS, stromaUv, triEase, triPalette } from '../lobule/trichrome.ts';
import { RET_LINE_CSS, retPalette } from '../lobule/trichrome.ts';
import { stainWaiting, setStainWaiting } from '../lobule/stain-wait.ts';
import { stainGoal, stainSuffix, stepStainState, stainWeights, mixByStain, hnePalette, wallTissueRgb, type StainKind, type StainWeights } from '../lobule/trichrome.ts';
import { LOBULE_PALETTES } from '../lobule/tones.ts';
import { cordToneInto } from '../lobule/kit/lobule-look.generated.js';
import { useTokens } from '../lobule/kit/lobule-paint.generated.js';
import { PlateClient, type PlateExtra, type PlatePic } from '../lobule/plate-client.ts';
import { StainAhead, type AheadEntry, aheadBase, aheadCap, aheadKey, stainsAhead } from '../lobule/stain-ahead.ts';
import { nextPlate, onNextPlate, type NextPlate } from '../lobule/next-plate.ts';
import { beginSwitch, markSwitch, noteAhead, noteDropped, whySwitch } from '../lobule/stain-timing.ts';
import { deviceClass, isPhone } from '../../shared/layout/device.ts';
import type { StrandDetail } from '../lobule/strand-detail-layer.ts';
import type { DetailTissue } from '../lobule/strand-detail-worker.ts';
import type { Camera } from 'three';
import { easeGrow, growGoal } from '../lobule/growth.ts';
import { CV_FILL, CV_MESH_IN, CV_WALL, cvScarGrowth } from '../lobule/cv-intima.ts';
import { cvGeom } from '../lobule/cv-band.ts';
import { CellClient, HEPATOCYTE_LOOK, deadAmount } from '../lobule/hepatocytes.ts';
import { CellPlate } from '../lobule/hepatocyte-plate.ts';
import { LINE_MIN_HALF_PX, lineColours, paintStrands, paintStrandTimes, septaG, strandLines, tractRingG, veinRingG } from '../lobule/strands.ts';
import type { LineBuffers } from '../lobule/strand-lines.ts';
import { LOBULE_PLATE_FS, LOBULE_PLATE_VS, LOBULE_SCAR_VS, PLATE_BOX, paintPlateWorld, defaultCanvas, PLATE_PX, PLATE_S, type PlateState, plateInput, plateKey, plateQuantizer, plateShape, tissuePlate,
  type LobClipUniforms } from '../lobule/plate.ts';
import { fanPlate } from '../lobule/plate-gl.ts';
import { tissueInk } from '../lobule/cel.ts';
import { hexToRgb01 } from '../lenses/oklab.ts';
import { WASH_AMOUNT, washAmount, washFront } from '../lobule/wash.ts';
import { type FlowPart, dirOfFlow, runOfFlow, signedFlowOf } from '../lobule/flow-dir.ts';
/** How quickly the wash comes in and goes away (ms, an exponential ease). */
const WASH_EASE_MS = 350;
import { CEL_STYLE } from '../cel-style.ts';
import { buildBile } from '../lobule/bile.ts';
import { endTaper, lymphCover, type Cover } from '../lobule/lymph.ts';
import { COPY_W, MICRO_DPR, MeshBuilder, MicroPart, Pacer, meshWork, type P2, type RGB, type RetUniforms, ellipsoid, microMaterials, pillow, retUniforms, tube } from './cel3d.ts';
import { joinsMode } from '../vessels/skin/joins-mode.ts';
import { RUSH_FRAME_MS, bytesTexture, hasBytes, layIn, roomOf, rushPace, sendAhead, stepUpload, type Pic, type TextureUploader } from '../materials/warm.ts';
import { bileWeldCourses, bloodWeldCourses, trimmedInside } from '../lobule/weld-courses.ts';
import { planWeldsInWorker, requestBakedWelds, watchWelds, type WeldRequest } from '../lobule/weld-client.ts';
import { HA_K, BD_K } from '../lobule/weld-bend.ts';
import type { WeldCourseOut, WeldPlan } from '../lobule/welds.ts';
import { type EmitOpts, type PartData, type SkinInk, emitCourse, emitSkin } from './lobule-welded.ts';

import { clock } from '../../clock/frame.ts';
import { clamp } from '../../shared/num.ts';
import { smoothstep } from '../../shared/motion.ts';
const R = LOBULE_R;
/** Heights (local units, toward the viewer; R = 3): the hexagon's ground, the tiles' tops and bottoms, the tubes' centre line, Disse's sleeve, the mouths' lips and depth, the marks' plate.
 *  The plate stands over the tallest nucleus crown (0.0436 at septU 1) and 0.017 (3.8 µm) under the sinusoid scene's lowest surface (0.0634): it is depth-TESTED, so the sinusoid, standing over the lobule at the dive's landing, hides it (23 Nov, the dive's flash). */
export const LZ = { ground: -0.03, cellTop: 0.026, cellBot: -0.026, tube: 0.008, disse: -0.012, lip: 0.03, mouthDepth: 0.22, marks: 0.046 } as const;   // (cellBot a hair over the ground: a tile's wall ended under it, and its line, drawn down the wall, dipped in and out of the ground in dashes, eyes 20 Nov)
/** The lobule vessels' line (CSS px): a hair over the Anatomy's vessels' weight (2 px; 2.2 so it holds at phone zoom, 30 Nov 2026). */
export const VESSEL_LINE = 2.2;
/** Segments round a tube and round a mouth. */
export const TUBE_SEG = 10, MOUTH_SEG = 64;
/** The thin lymph tubes (terminal lymphatics and channels, a third of a sinusoid's width or less, a few pixels across under their outline) take 6 sides, as the bile's tubes do: the channels were 190k of the Lobule's 715k triangles, ink hull included. */
export const THIN_SEG = 6;
/** The share of a tile's short side its bevel takes. */
const BEVEL = 0.28;
const BILE_ID = 2_000_000;
/** The vessels that run over the plates (the sinusoids, their cross-links, the arteriole's twigs) lie with their axis at the tiles' tops: lower, a thin one was buried under every tile it
 *  crossed and showed only in the gaps, as short pieces floating between the cords (Mohammad, 20 Nov: "disconnected vessels in the middle"). */
export const OVER_Z = LZ.cellTop + 0.002;
/** How deep a lymph channel lies where it passes under a blood vessel (below the vessel's own underside, above the ground). */
/** Beside a sinusoid the tube lies low enough that its top stands below the sinusoid's silhouette height (OVER_Z, where the sinusoid's outline is drawn): at OVER_Z - 0.0075 its top was
 *  0.0284 against the outline's 0.0280, so the lymph's pale body, drawn after the sinusoid, covered the outline's inner 2 CSS px and a sinusoid beside its lymph had no dark edge there
 *  (Mohammad 30 Nov, "I don't see the outline between vessel and lymph vessel"; measured in tests/lobule-lymph-under-ink.test.ts). */
export const LYMPH_Z = OVER_Z - 0.0095;
export const LYMPH_UNDER_Z = LZ.disse - 0.01;
/** The scene's fade is taken as whole from here up (FADE_GLSL's screen pattern drops pixels below 0.999). */
/** Where the bile is drawn: before every blood vessel and the lymph (all -1), writing no depth. */
export const BILE_ORDER = ORDER.bile;
/** The lymph channels beside a sinusoid are drawn just after the bile and before every blood vessel, and write no depth:
 *  the sinusoid's outline (its hull behind the wall) is drawn over them, never lost to them (Mohammad 30 Nov 2026, "no outline between vessel and lymph vessel"). */
export const LYMPH_ORDER = ORDER.lymph;
/** The distances from the centre (lobule radii) the dive's view of the lobule spans round the sinusoid's station (rho 0.45): diveTopZ. */
export const DIVE_RHO: readonly [number, number] = [0.3, 0.6];
export const FADE_SNAP = 0.98;
/** How far from each end of a vessel (in its own radii) no flow mark is drawn: where it runs into another vessel. */
export const END_HUSH_R = 3;
/** Where the sinusoids stop inside the central vein, as a share of its radius: just inside its rim, so each meets the rim and none is drawn over the pool. */
export const CV_HOLE_K = 0.96;
/** The tract's arteriole and ductule openings are drawn this much larger than plain dots, so each corner reads as one triad (Mohammad, 20 Nov): HA_K and BD_K, in weld-bend.ts. */
/** The bile canaliculi and the canals of Hering: hairlines (radius, local units at R = 1) lying in the clefts between cells, not tubes as wide as a sinusoid ("bile is a mess"). */
const CANALICULUS_R = 0.0016, HERING_R = 0.003;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: RGB, b: RGB, t: number): [number, number, number] => [lerp(a[0]!, b[0]!, t), lerp(a[1]!, b[1]!, t), lerp(a[2]!, b[2]!, t)];

/** A lobule point (lobule radii, y down) in the local frame, at height z. */
const at3 = (p: LP2, z: number): [number, number, number] => [p[0] * R, -p[1] * R, z];

/** What this scene reads of the lobule's host (lobule/view.ts: the network, the eased state, the layers' fades, the look, the field). */
interface Flat {
  net: LobuleNet;
  /** Asks the neighbours' tile while hidden (the priming). */
  primeField?(): void;
  field: {
    readonly wideNow: number; readonly sharpShown: number; setDpr(d: { value: number }): void; setHome(p: number): void; setTau(t: Texture): void;
    setStain(e: number, w?: StainWeights): void; prepNod(look: LookId, kind: StainKind | null): void;
  };
  /** The lobule root's one fade (lobule/one-fade.ts): this scene reads its `detail` uniform and writes both values through `group.setFade`. */
  fade: { readonly detail: { value: number } };
  group: Group & { setFade(detail: number, ground: number): void };
  goalState: { congU: number; septU: number; fibSin: number; act: number; fibPre: number; fibPost: number; nrhU?: number };
  cur: {
    psvdU: number; fibSin: number; fibPre: number; fibPost: number; congU: number; septU: number; nrhU?: number; act: number; lum: number; flow: number;
    portal: number; art: number; lymphRate: number; seal: number;
    weep: number;
  };
  layers: { lymph: boolean; zones: boolean; bile: boolean; trichrome: boolean; reticulin?: boolean };
  setStainShown(s: StainKind | null): void;
  lyFade: number; bileFade: number; zoneFade: number;
  /** the lobule unit whose outline the figure draws (geometry.ts units), null for none */
  unitDrawn?: UnitShape | null;
  look: LookId;
  isVisible: boolean;
  readonly sinSwell: { whole: number; share: number };
  /** A sinusoid's width now against its healthy width at distance `rho` from the centre (lum, and congestion's share of it). */
  sinScaleAt(rho: number): number;
  cvRadiusNow: number;
  /** The wedge's wash, 0..1 (0 when no slide runs it). */
  readonly washProgress: number;
  inkContext(): InkContext | null;
  /** The Voronoi lobule's warp (view.ts): six corners every part and plate is moved by in its vertex shader (geometry.ts lobWarp). */
  readonly warp: { value: Vector2[] };
  /** The unit in focus's clip (view.ts clip; geometry.ts UNIT_CLIPS). */
  readonly clip: LobClipUniforms;
}

/** How a part's vertices take the lens's colour: a segment kind and each vertex's place along it (w) and brightness (k); or a fixed tone with the brightness only. */
interface Coloured {
  part: MicroPart; seg: Seg | null; w: Float32Array; k: Float32Array;
  /** Where a welded junction blends two colour families (a sinusoid leaving an inlet): the other segment, each vertex's place on it, and how much of it the vertex wears (0 to 1). */
  seg2?: Seg; w2?: Float32Array; m?: Float32Array;
  /** The lens's colours for each vertex now, and those that showed when the lens last changed (stepInk fades from one to the other). */
  to?: Float32Array; from?: Float32Array;
  /** Each vertex's place across its vessel (-1 .. 1), and the junction skins' arms (the stream lenses lay their streams by them: lobule/ink.ts inkAcross). */
  ac?: Float32Array; skins?: SkinInk[];
  /** Its fixed numbers for the ink kernel (lobule/ink-fill.ts), made once. */
  plan?: InkPart;
}

/** The next slide's plate as a picture to keep (Lobule3D.nextWant). */
interface NextWant { h: NextPlate; base: string; akey: string; strandStain: StainKind }
const quant = (s: PlateState): PlateState => { const q = (x: number) => Math.round(clamp(x, 0, 1) * 32) / 32; return { congU: q(s.congU), septU: q(s.septU), fibSin: q(s.fibSin), act: q(s.act), fibPre: q(s.fibPre), fibPost: q(s.fibPost) }; };

// (a picture held as bytes and its texture: materials/warm.ts, shared with the strand detail window)
/** How long the tiles take to ease from one build to the next (ms). */
/** Whether two builds of one attribute differ anywhere (exactly: a single float). */
const differs = (a: Float32Array, b: Float32Array): boolean => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true; return false; };
const CELL_EASE_MS = 900, MARKS_DIP_MS = 260, PLATE_CROSS_MS = 700;
// (a frame's share of a picture's upload, stepUpload, is the page's one rule for every picture sent ahead: materials/warm.ts)
export { stepUpload, setUploadFrameMs } from '../materials/warm.ts';
/**
 * How long the Lobule must rest before the other stains are painted ahead (page ms). iPhone ?perf at 00e43f8b: four of five switches found nothing painted ahead: a click came
 * before the rest (1.5 s), the first painting (0.5 to 0.9 s on a phone) and the second were done. Painting ahead is the worker's time, and its answer is bytes handed over (no copy):
 * nothing of it lands on the page's frames, so it starts as soon as the switch has landed.
 */
let aheadAfterMs = 300;
/**
 * The snapshot's direct landing (debug/snapshot/host.ts): nobody sees the Lobule ease, so what it makes over frames lands in the next one. The plate crosses over at once and its
 * pictures go up whole with the one draw, the hepatocytes' maps are made whole, the tiles take their new build at once. Paced a frame at a time, these held each lobule slide's
 * settle 2 x 400 ms (12 Dec NCPH run 52: "plate fade,hepatocytes" on NCPH 2, 5, 8, 10), and the picture was drawn before they were in.
 */
let atOnce = false;
/** Lands the Lobule's paced steps at once (true) or a frame's share at a time (false, the page's own way). */
export const setLobuleAtOnce = (on: boolean): void => { atOnce = on; };
/** A plate key without its stain suffix: two keys alike but for it are a stain switch. */
const bareKey = (k: string): string => k.replace(/\|s[thr]$/, '').replace(/[thr]$/, '');
/** The wait between one stain painted ahead and the next. */
const AHEAD_GAP_MS = 50;
/** Sets the rest before painting ahead (the tests ask for a short one). */
export const setAheadAfterMs = (ms: number): void => { aheadAfterMs = ms; };
/** The reticulin line's thickening with the sinusoids' fibrosis (not a stain change: it keeps the time it always had, 600 ms). */
const RET_WIDTH_MS = 600;
/** How long the lobule must be out of sight before its rasters are let go (ms of page time): long enough that a talk's next slide on it finds them still there. */
export const LOBULE_RELEASE_MS = 45_000;
/** Scratch points for the thin lines' least width (one per frame, no allocation). */
const LINE_A = new Vector3(), LINE_B = new Vector3();

/** The scene's fade below which a waiting weld plan may be laid in (nothing of it can be told). */
const WELD_SWAP_FADE = 0.02;

/** What the weld planner is given for a network (lobule/welds.ts): its courses as the scene draws them, and the discs of the vessels' mouths (a meeting inside a mouth is the pool's, not a junction). The same call
 *  makes the baked plan at build time (scripts/bake-welds.mjs) and asks for it at run time, so a baked file made for other numbers is known by its digest and never laid in. */
export function weldRequest(net: LobuleNet): WeldRequest {
  const h = { R, over: OVER_Z, tube: LZ.tube, bile: LZ.cellTop + 0.001 }, segs = { vessel: TUBE_SEG, bile: 6 };
  const mouthR: Partial<Record<Course['kind'], number>> = { pv: DISC_R.pv, ha: DISC_R.ha * HA_K, bd: DISC_R.bd * BD_K, lv: DISC_R.lv, cv: DISC_R.cv };
  const avoid = net.courses.filter((c) => mouthR[c.kind] !== undefined).map((c) => { const p = c.pts[Math.floor(c.pts.length / 2)]!; return { x: p[0] * R, y: -p[1] * R, r: mouthR[c.kind]! * R }; });
  return { courses: [...bloodWeldCourses(net, h, segs), ...bileWeldCourses(net, h, segs)], avoid };
}

/** Each terminal lymphatic runs on into the middle of the lymphatic's pool it ends at (once on the pool's rim; here the pool is a solid with a wall, and a tube that stopped at
 *  the rim met that wall end to end, a butt joint with the outline between: Mohammad 20 Nov 2026, "they don't join the actual ductule at the end"). The bile's canals already end at their ductule's middle. */
export function lymphIntoPools(lt: readonly Course[], lv: readonly Course[]): Course[] {
  const mids = lv.map((c) => c.pts[Math.floor(c.pts.length / 2)]!);
  return lt.map((c) => {
    const e = c.pts[c.pts.length - 1]!;
    let best: LP2 | null = null, bd = Infinity;
    for (const m of mids) { const d = Math.hypot(m[0] - e[0], m[1] - e[1]); if (d < bd) { bd = d; best = m; } }
    if (!best || bd > DISC_R.lv * 1.5 || bd < 1e-6) return c;
    return { ...c, pts: [...c.pts, [best[0], best[1]] as LP2], rho: [...c.rho, c.rho[c.rho.length - 1]!] };
  });
}


/** The key of the state the tiles are built for (the model's congestion and septal asks, in 32 steps). */
const cellKeyOf = (g: { congU: number; septU: number }): string => { const q = (x: number): number => Math.round(clamp(x || 0, 0, 1) * 32); return `${q(g.congU)}|${q(g.septU)}`; };

/** How much of the lobule's own detail stays on a dive: it follows the field's breadth, but never less than the body has yet to cover (`body` is the body's share, 0 gone, 1 whole). Before, it was gone by
 *  the time the body was half back, and the screen was darker than both ends of the move: the black dive, slide 7 to 8, Black look. One picture both ways: the same on the way in. */
export const lobuleStays = (wideNow: number, body: number, sharp = 0): number => (1 - Math.min(1, Math.max(0, sharp))) * Math.max(1 - wideNow, 1 - Math.min(1, Math.max(0, body)));
/** How much of the neighbours' ground is drawn on a dive (`body` the body's share, 0 gone, 1 whole): what the body leaves, 1 - body (eased in over the first tenth), so it moves
 *  hardly faster than the body does.
 *  The ground is the dive frame's backdrop, so it must be 0 at the frame the dive frame is switched on (the body's first step under 1). Before, it was whole at that frame: the page
 *  behind and around the body turned to the lobules' tone in one frame, and back in one frame on the way out (the Anatomy to Lobule flicker, Mohammad 26 Nov). (It was whole by half-way
 *  until the body was made to go before the camera reaches the liver's surface: over that shorter run, twice the body's pace was a step of a third a frame. The straight share dips no
 *  more than 0.03 toward the page in the middle, tests/dive-nothing-switches.test.ts.) */
export const GROUND_EASE = 0.1;
export const groundStays = (body: number): number => {
  const u = 1 - Math.min(1, Math.max(0, body)), e = GROUND_EASE;
  // (eased in over the first tenth, so the frame the dive frame is switched on, the body's first small step under 1, has next to none of it; straight after, at the body's own pace)
  return (u < e ? (0.5 * u * u) / e : u - 0.5 * e) / (1 - 0.5 * e);
};

/** Whether two colour arrays hold the same floats. */
/** The priming's ink steps end every this many vertices plus one (2048 vertices: 4096 was 4 to 5 ms in node's step walk, over its 4 ms cap). */
const INK_YIELD = 2047;
/** Under the lane lenses (Blood origin, First pass) a vertex is a melted stream pick (lobule/ink-pick.ts), about 0.8 us in node: a step is 1024 vertices (about 1 ms), or 256 skin vertices. */
const INK_YIELD_LANES = 1024;
/** What a tube vertex costs on the build meter besides its write: its colour place, ink radius, flow and place across (flowAux, acrossFor), about three times a plain vertex
 *  (11 Dec: a step of 4 000 of the meter in the tubes was 4.5 to 9 ms in node, where the sinusoid's are about 1). */
const TUBE_EXTRA = 2;
/** The time box of a priming step of the plate's own build, where it is built on the page (no worker: node, or a worker that failed). It was 6 ms, past the node step walk's 4 ms cap, 11 Dec. */
const PLATE_STEP_MS = 3;
/** Lays a whole geometry's attributes, index and bounds on another's in one step (the arrays are taken, not copied). */
function adoptGeometry(into: BufferGeometry, from: BufferGeometry): void {
  for (const [k, a] of Object.entries(from.attributes)) into.setAttribute(k, a);
  into.setIndex(from.getIndex());
  into.boundingSphere = from.boundingSphere;
}
/** The clock's tag for the frame that lays the ink worker's colours in. */
const INK_TAG = 'lobule-ink';
function sameFloats(a: Float32Array, b: Float32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export class Lobule3D {
  readonly group = new Group();
  private readonly flat: Flat;
  private readonly fade: { value: number };
  private on = false;
  private hidLobule = false;
  private cellKey = '';
  private cellLook = '';
  private cellGen: Generator<void> | null = null;
  private cellPrime: Generator<void> | null = null;
  private cellNext: { cb: MeshBuilder; nb: MeshBuilder } | null = null;
  private cellTween: { from: Float32Array[]; to: Float32Array[]; /** which of the six arrays differ between the two builds: only those are eased and sent to the GPU each frame (the rest are the same bytes in both) */ live: boolean[]; t: number } | null = null;
  private cellAt = -1;
  private marksFade = 1;
  // the marks plate's second slot (a patient change is painted in a worker, and the new plate crossfades over the old: plate-client.ts)
  private readonly plates = new PlateClient();
  /** The strands painted again for the zoom (strand-detail.ts), over the plate's own picture. */
  private detail: StrandDetail | null = null;
  private detailLoading = false;
  /** A plate is mixing in (the one shader samples both, plate.ts mixB). */
  private crossing = false;
  private texFront: Texture | null = null;
  private texSpare: Texture | null = null;
  private askedKey = '';
  /** The other stains' pictures painted ahead in the worker while the Lobule rests (stain-ahead.ts), and the timer that asks for the next. */
  private readonly ahead = new StainAhead();
  private aheadTimer: ReturnType<typeof clock.after> | null = null;
  /** The stain being painted ahead now (for ?perf: a click on it says it was still being painted). */
  private aheadNow: StainKind | null = null;
  /** Asks for the next slide's plate when the talk says what it is (the Lobule may already be at rest, and nothing else would ask). */
  private readonly offNext = onNextPlate(() => this.scheduleAhead());
  /** The next slide is a nodular patient: its field tiles (look and stain only, no state) are painted ahead, so Next lands on the sharp field. */
  private prepField(): void { const h = nextPlate(); if (h?.nod) this.flat.field.prepNod(this.flat.look, h.stain); }
  /** The stain asked for the last time one was timed for ?perf (stain-timing.ts). */
  private timedGoal: StainKind | null = null;
  private readonly plateQ = plateQuantizer();
  private plateReady: {
    /** the pictures, each with its lower levels made in the worker (lobule/mip-chain.ts): sent with them, so the GPU's own blocking mip call is never made */
    key: string; bmp: Pic; look: string; strands: Pic | null; strandStain: StainKind; tissue: DetailTissue;
    /** the strands' arrival times when the worker painted them with this plate (the first plate, and the first after the rasters were let go): sent ahead with it, then laid */
    times: Pic | null;
    /** its textures, made once, and their sending to the GPU a band a frame while the Lobule is on screen (materials/warm.ts sendAhead); null once sent, or when nothing sends ahead */
    tex?: { plate: Texture; strands: Texture | null; times: Texture | null; up: { step(): boolean; dispose(): void } | null };
  } | null = null;
  /** What the tissue plate on screen was painted for (the worker's own ask), so the detail window can paint it again; null for a plate painted on the page (no window then). */
  private plateParams: DetailTissue | null = null;
  /** The strands (strands.ts): the look's colour layer on screen, the next look's while it crossfades in, and the arrival times. */
  private strNow: Texture | null = null;
  private strNext: Texture | null = null;
  private strTimes: Texture | null = null;
  // the growth of the three channels (septa, tracts, the vein) is eased on the clock; the strands (strands.ts) are painted once per look and their arrival times once. The painter's old collagen
  // atlas and its times (collagen-paint.ts, collagen-tau.ts) were not drawn once the strands replaced them: 61 MB of the GPU and 10 s of a laptop's CPU for nothing, so they are no longer made.
  private readonly blankColl: Texture;
  /** The look the strands on screen were painted for ('' none). */
  private strLook = '';
  /** The strands' thin lines (strand-lines.ts): geometry over the plate, drawn at the screen's own resolution. Made once, when the lines arrive. */
  private lines: Mesh | null = null;
  private lineMat: ShaderMaterial | null = null;
  private linesAsked = false;
  /** The thin lines' mesh stands (its program is not in the boot warm-up: the module loads when the plate is first painted):
   *  the scene compiles it then, in the background, so the Lobule's first frame links nothing (iPhone ?perf: 212 ms). */
  onLines: ((mesh: Mesh) => void) | null = null;
  private readonly lineCols = new Map<string, ReturnType<typeof lineColours>>();
  /** The timer that lets the rasters go once the lobule has been out of sight for LOBULE_RELEASE_MS (cancelled when it is seen again). */
  private awayTimer: ReturnType<typeof clock.after> | null = null;
  /** A first plate has been laid in (kept when the rasters are let go: the priming does not start again). */
  private plateWas = false;
  private readonly grow: [number, number, number] = [0, 0, 0];
  private crossT = 0;
  private marksAt = -1;
  private inkKey = '';
  private lookKey = '';
  private marksKey = '';
  // parts
  private readonly ground: MicroPart;
  private readonly cells: MicroPart;
  private readonly nuclei: MicroPart;
  private readonly sin: Record<'s0' | 's1' | 's2' | 'an', MicroPart>;
  private readonly inlets: MicroPart;
  private readonly twigs: MicroPart;
  private readonly lt: MicroPart;
  /** The lymph channels beside the sinusoids (the original's `ly`): thin tubes tapering toward the central vein. */
  private readonly duct: MicroPart;
  private readonly bile: MicroPart;
  private readonly mouthPv: MicroPart;
  /** PSVD's thickened venule walls (tract-venule.ts): a disc at the rest radius per muscle tract and per collagen tract, under the live lumen. */
  private readonly mouthPvM: MicroPart;
  private readonly mouthPvF: MicroPart;
  private readonly pvLumen = { value: [1, 1, 1, 1, 1, 1] as number[] };
  private readonly pvMuscle = { value: [0, 0, 0, 0, 0, 0] as number[] };
  private readonly pvFibre = { value: [0, 0, 0, 0, 0, 0] as number[] };
  private readonly pvInlet = { value: [1, 1, 1, 1, 1, 1] as number[] };
  private readonly mouthHa: MicroPart;
  private readonly mouthBd: MicroPart;
  private readonly mouthLv: MicroPart;
  private readonly mouthCv: MicroPart;
  /** SOS: the scar inside the central vein (the plug, lobule-zoom.js: from the wall in, the open lumen narrowing to 1 - CV_FILL of it), faded, one clean ring, nothing across the open lumen. */
  private readonly cvScar: MicroPart;
  private cvScarBase = '';
  private readonly coloured: Coloured[] = [];
  /** The welded junctions laid into the vessels now (lobule/welds.ts), and a plan that has come from the worker and waits for the Lobule to be out of sight. */
  private weldPlan: WeldPlan | null = null;
  private pendingWelds: WeldPlan | null = null;
  private vesselsBuilt = false;
  /** One idle slice: the vessels' meshes (true when this call built them). */
  prepareVessels(): boolean {
    if (this.vesselsBuilt) return false;
    if (!this.vgen) this.vgen = this.vesselSteps();
    if (this.vgen.next().done) { this.vgen = null; this.vesselsBuilt = true; }
    return true;
  }
  private vgen: Generator<void> | null = null;
  private pumpVessels(): void {
    clock.after(() => {
      if (this.disposed || this.vesselsBuilt) return;
      this.prepareVessels();
      if (!this.vesselsBuilt) this.pumpVessels();
    }, 30);
  }
  get vesselsReady(): boolean { return this.vesselsBuilt; }
  private weldsAsked = false;
  private disposed = false;
  // the marks plate: the original's painter with the cells left out
  private readonly marks: Mesh;
  private readonly marksMat: ShaderMaterial;
  /** the lobule unit's outline, rings and zones (lobule/mark.ts UnitInk), made with the marks plate so its program compiles under the splash */
  private readonly unitInk: UnitInk;
  /** The lymph weeping on the lobule (lobule/dew.ts; docs/approved/lymph-dew.md). */
  readonly dew: LobuleDew;
  private readonly canvas: HTMLCanvasElement | null;
  private readonly tex: CanvasTexture | null;
  private readonly shape: ReturnType<typeof plateShape>;
  private readonly sins: { c: Course; r: number }[];
  /** How many times the marks were painted on the page's own thread (tests: a state change paints once; with a worker, never). */
  paints = 0;
  /** The first plate is in (painted in the worker, or here with no worker): the micro views' priming waits for it, so a dive never shows the Lobule without it. */
  get plateIn(): boolean { return this.plateWas; }
  /** Called when the worker's first plate has come back (or the worker failed and the page must paint it): the priming that stood down for it goes on (parts/micro.ts). */
  onPlateIn: (() => void) | null = null;
  /** The cell plate's data came back from its worker (the priming that stood down for it goes on: parts/micro.ts). */
  onCellsIn: (() => void) | null = null;
  /** Whether the cell plate's data is being built in its worker (asked now if it was not yet): the priming stands down until `onCellsIn`. */
  cellsWait(): boolean { if (!this.hep?.waiting) return false; this.hep.start(); return this.hep.waiting; }
  /** The hepatocytes, look V1 (lobule/hepatocytes.ts), when HEPATOCYTE_LOOK has it; null with 'tiles'. The tiles stay built under it (picking and tests read them) and hide once it is whole. */
  readonly hep: CellPlate | null;
  private hepAt = -1;

  /** `lazy`: Scene's way, the vessels' meshes are left to its idle slices (prepareVessels); built here otherwise (tests, the debug page). */
  constructor(flat: LobuleView, shared: CelShared, lazy = false) {
    this.flat = flat as unknown as Flat;
    this.fade = this.flat.fade.detail;   // (the lobule root's one dissolve: lobule/one-fade.ts)
    this.group.name = 'lobule3d';
    const res = shared.res, S = CEL_STYLE.MICRO;
    const mk = (name: string, o: Parameters<typeof microMaterials>[2] = {}) => new MicroPart(new MeshBuilder().build(), microMaterials(res, this.fade, { vertexColors: true, warp: this.flat.warp, clip: this.flat.clip, ...o }), `lobule3d/${name}`);
    // (the Reticulin stain's place for each vessel, reticulin.ts: the blood and lymph channels pale lumens lined by the black line, the mouths in a black hull, the canaliculi part of the cords)
    const ch = { u: this.retU, mode: 'channel' as const }, wall = { u: this.retU, mode: 'wall' as const }, cord = { u: this.retU, mode: 'cord' as const };
    this.ground = mk('ground', { ink: null, vertexColors: false });
    this.cells = mk('hepatocytes', { ink: null, rim: S.LINE });   // (each tile's line inside its own fill: the hull's line ran down the tile's wall and broke into dashes, eyes 20 Nov; S.LINE since the rim reads its width exactly, it drew this one about 1.5 px with the half-width estimate)
    this.nuclei = mk('nuclei', { ink: null });
    // (the vessels' line is the Anatomy's weight, VESSEL_LINE CSS px, so a lobule vessel reads outlined as a vessel of the body does: Mohammad 20 Nov 2026, "the lobule sinusoid vessels need black
    //  outlines like the vessels in anatomy"; at 1.25 px it broke into dots against the tiles)
    this.sin = {
      s0: mk('sinusoids-0', { inkR: true, px: VESSEL_LINE, flow: true, swell: true, ret: ch }), s1: mk('sinusoids-1', { inkR: true, px: VESSEL_LINE, flow: true, swell: true, ret: ch }),
      s2: mk('sinusoids-2', { inkR: true, px: VESSEL_LINE, flow: true, swell: true, ret: ch }), an: mk('sinusoids-links', { inkR: true, px: VESSEL_LINE * 0.8, flow: true, swell: true, ret: ch }),
    };
    this.inlets = mk('inlets', { inkR: true, px: VESSEL_LINE, flow: true, ret: ch, tract: this.pvInlet, tractIn: true });
    this.twigs = mk('arteriole-twigs', { inkR: true, px: S.LINE_SMALL * 0.8, flow: true, ret: ch });
    this.lt = mk('terminal-lymphatics', { inkR: true, px: S.LINE_SMALL * 0.8, flow: true, ret: ch });
    this.duct = mk('lymph-channels', { inkR: true, px: S.LINE_SMALL * 0.8, flow: true, swell: true, hug: true, hugGap: VESSEL_LINE * 1.5, ret: ch });
    this.bile = mk('canaliculi', { inkR: true, px: S.LINE_SMALL * 0.7, flow: true, ret: cord });
    this.mouthPv = mk('portal-venules', { px: VESSEL_LINE, ret: wall, tract: this.pvLumen });
    this.mouthPvM = mk('portal-venule-muscle', { px: VESSEL_LINE, ret: { ...wall, fill: 'muscle' as const }, tract: this.pvMuscle });
    this.mouthPvF = mk('portal-venule-collagen', { px: VESSEL_LINE, ret: { ...wall, fill: 'fibre' as const }, tract: this.pvFibre });
    // (under a stain the triad is told apart by its walls, trichrome.ts WALL_TISSUE: the arteriole's muscle coat, the ductule's beaded epithelium; the venule, lymphatic and vein keep the thin line)
    this.mouthHa = mk('arterioles', { px: VESSEL_LINE * 0.8, ret: { ...wall, tissue: 'muscle' } });
    this.mouthBd = mk('ductules', { px: S.LINE_SMALL, ret: { ...wall, tissue: 'duct' } });
    this.mouthLv = mk('lymphatics', { px: S.LINE_SMALL, ret: wall });
    this.mouthCv = mk('central-vein', { px: VESSEL_LINE, ret: wall });
    // the marks plate (above the tiles, under the vessels: drawn after the tiles, testing depth and writing none, the vessels after it)
    this.shape = { ...plateShape(this.flat.net), cells: [] };
    this.sins = this.flat.net.courses.filter((c) => c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an').map((c) => ({ c, r: sinRadius(c.kind as 's0', 0.5) * 1.15 }));
    this.canvas = defaultCanvas(PLATE_PX);   // (the plate's one canvas maker, plate.ts: a flat canvas sent as a texture, no GL context of its own)
    this.tex = this.canvas ? new CanvasTexture(this.canvas) : null;
    const never = new DataTexture(new Uint8Array([255, 128, 0, 0]), 1, 1); never.needsUpdate = true;
    if (this.tex) this.tex.name = 'lobule page plate';
    if (this.tex) { this.tex.flipY = true; this.tex.premultiplyAlpha = true; this.tex.generateMipmaps = true; this.tex.minFilter = LinearMipmapLinearFilter; this.tex.magFilter = LinearFilter; this.tex.anisotropy = 4; }
    const blank = new DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; this.blankColl = blank;
    // (the strands' uniforms are the stain's: the vessels read the same objects, so what lies behind a channel is what the plate lays: cel3d.ts (RET_BEHIND_GLSL))
    const bh = this.retU.behind; bh.uBehindSide.value = 2 * PLATE_BOX * R;
    { const st = stromaUv(this.flat.net.triads, [DISC_R.ha * HA_K, DISC_R.bd * BD_K, DISC_R.lv], DISC_R.cv, PLATE_BOX);   // (the normal stroma's place: trichrome.ts STROMA_GLSL)
      st.c.forEach((c, i) => bh.uStromaC.value[i]?.set(c[0], c[1])); bh.uStromaR.value.set(st.r[0], st.r[1]); }
    this.marksMat = new ShaderMaterial({ name: 'lobule marks',
      vertexShader: LOBULE_PLATE_VS, fragmentShader: LOBULE_PLATE_FS, uniforms: { map: { value: this.tex ?? blank }, mapB: { value: blank }, mapC: { value: blank }, mapCB: { value: blank }, mapT: { value: never }, uP: { value: new Vector3() }, mixB: { value: 0 }, opacity: { value: 1 }, uDpr: MICRO_DPR, fade: this.fade, uBase: { value: new Vector3() }, uBaseK: { value: 0 }, uCv: { value: new Vector4() }, uCvCol: { value: new Vector3() }, uScarK: { value: 1 }, uSide: { value: 2 * PLATE_BOX * R }, uTri: { value: 0 }, uTriLoose: { value: new Vector3() }, uTriBase: { value: new Vector3() }, uTriDense: { value: new Vector3() }, uTriRef: { value: new Vector2(0.5, 0.5) }, uTriCyto3: { value: new Vector3() }, uTriCyto1: { value: new Vector3() }, uStr: bh.uStr, uStrB: { value: blank }, uStrT: bh.uStrT, uStrK: { value: 1 }, uSG: bh.uSG, uTG: bh.uTG, uVG: bh.uVG, uStroma: bh.uStroma, uStromaC: bh.uStromaC, uStromaR: bh.uStromaR, uStainRet: { value: 0 }, uStainTri: { value: 0 }, uStrD: bh.uStrD, uDet: bh.uDet, uDetHalf: bh.uDetHalf, mapD: { value: blank }, uDetT: { value: 0 }, uStrD0: bh.uStrD0, uDet0: bh.uDet0, mapD0: { value: blank }, uDetT0: { value: 0 }, uWarp: this.flat.warp, ...this.flat.clip },   // (a new plate is MIXED in by the one shader, mapB at mixB, never drawn as a second layer: two see-through layers at 1-e and e leave a quarter of the page showing at the middle of the fade, a flash on every swap)
      transparent: false, depthWrite: false, depthTest: true, side: DoubleSide,   // (depth-TESTED, writing none: the vessels still draw over it, and the sinusoid scene that stands over the lobule at the dive's landing hides it; it was depth-blind, so Disse's lining, the septa and the tracts were painted over the whole sinusoid until the lobule dropped out, then popped off: 23 Nov)
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    });
    // SOS's scar inside the central vein: the plate's own painting (cv-intima.ts) shown over the vein's pool by this one shader, the plate's textures and mix shared with the marks, laid whole over the tissue's tone
    // (no see-through: it is the same collagen as the bands outside the wall, Plan 24)
    this.cvScar = new MicroPart(new MeshBuilder().build(), { ink: null, toon: new ShaderMaterial({ name: 'lobule central-vein scar',
      vertexShader: LOBULE_SCAR_VS, fragmentShader: LOBULE_PLATE_FS, uniforms: { ...this.marksMat.uniforms, opacity: { value: 0 }, uBaseK: { value: 1 }, uScarK: { value: 1 } },
      transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    }) }, 'lobule3d/central-vein-scar');
    buildCvScar(this.cvScar.geometry, DISC_R.cv * R, CV_SCAR_Z()); this.cvScar.setOpacity(0);   // (the ring at its fullest, once: the shader shows as much of it as has grown, collagen-tau.ts)
    const side = 2 * PLATE_BOX * R;
    this.marks = new Mesh(fanPlate(side), this.marksMat);
    this.marks.position.z = LZ.marks; this.marks.name = 'lobule3d/marks'; this.marks.frustumCulled = false;
    this.texFront = this.tex;
    // (V1's cells lie just over the tiles' tops, so they cover the tiles; they write no depth, so every vessel and the marks still draw over them. The neighbours' field is -3. Their data is built
    //  in the idle priming with the tiles, primeCells, so the lobule's first shown frame already has them: the tiles are hidden from then on)
    // (the cell plate's data, the morph between the layouts with it, is built in a worker where there is one: hepatocytes.ts CellClient)
    this.hep = HEPATOCYTE_LOOK === 'granular-zones' ? new CellPlate(this.flat.net, side, this.fade, LZ.cellTop + 0.004, new CellClient()) : null;
    if (this.hep) this.hep.onLanded = () => { this.askFrame('lobule-cells'); this.onCellsIn?.(); };
    // (the worker's morph comes after the data: the frame it lands in lays its maps)
    if (this.hep) this.hep.onMorphIn = () => this.askFrame('lobule-cells');
    if (this.hep) Object.assign(this.hep.mat.uniforms, { uWarp: this.flat.warp, ...this.flat.clip });
    if (this.hep) { this.hep.mesh.renderOrder = ORDER.lobuleCellPlate; this.group.add(this.hep.mesh); }
    // draw order: the ground and the tiles, then the marks over them, then every vessel (depth-tested against the tiles)
    this.ground.renderOrder = ORDER.lobuleGround; this.cells.renderOrder = ORDER.lobuleCells; this.nuclei.renderOrder = ORDER.lobuleCells;
    const vessels = [this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.inlets, this.twigs, this.lt, this.duct, this.bile,
      this.mouthPvF, this.mouthPvM, this.mouthPv, this.mouthHa, this.mouthBd, this.mouthLv, this.mouthCv];
    // (the flat view's field of neighbour lobules is see-through and so draws after every solid part; the marks, drawn among the solids, were painted over by it outside the hexagon, which
    // cut the periportal scar off at the edge: Mohammad 20 Nov "it's clipped like at the hexagon". The marks and the vessels draw in the see-through list after the field instead, the vessels
    // still writing and testing depth, opaque as before)
    this.marksMat.transparent = true; this.marks.renderOrder = ORDER.lobuleMarks;
    for (const v of vessels) {
      v.renderOrder = ORDER.lobuleVessels;
      for (const m of [v.toonMesh, v.inkMesh]) if (m) { const mat = m.material as ShaderMaterial; mat.transparent = true; mat.depthWrite = true; }
    }
    // (the bile lies in the lowest tier, UNDER every vessel (lobule-pick.js tiers; Mohammad 20 Nov: "bile ducts go right through blood vessels still in lobule"): it is drawn before them and
    //  writes no depth, so wherever a canal of Hering, a duct or a canaliculus meets a sinusoid, an inlet or a cross-link, the vessel is drawn over it, never the other way round. Its line goes first, its body over it)
    this.bile.inkMesh!.renderOrder = BILE_ORDER - 0.05; this.bile.toonMesh.renderOrder = BILE_ORDER;
    for (const m of [this.bile.inkMesh!, this.bile.toonMesh]) (m.material as ShaderMaterial).depthWrite = false;
    this.duct.inkMesh!.renderOrder = LYMPH_ORDER - 0.05; this.duct.toonMesh.renderOrder = LYMPH_ORDER;
    for (const m of [this.duct.inkMesh!, this.duct.toonMesh]) (m.material as ShaderMaterial).depthWrite = false;
    this.cvScar.renderOrder = ORDER.lobuleScar;
    for (const p of [this.ground, this.cells, this.nuclei, ...vessels, this.cvScar]) this.group.add(p.group);
    this.group.add(this.marks);
    this.unitInk = new UnitInk(R, this.fade, MICRO_DPR, this.flat.clip);
    this.flat.field.setDpr(MICRO_DPR);
    this.unitInk.mesh.position.z = LZ.marks;
    this.group.add(this.unitInk.mesh);
    // the lymph weeping (lobule/dew.ts): the dew over every tube and mouth, the faint wash over the cells and under the vessels; both on the lobule's warp, clip and one fade
    this.dew = new LobuleDew(this.flat.net, R, LZ.marks + 0.006, LZ.cellTop + 0.007, this.fade, this.flat.warp, this.flat.clip, res, true);
    this.group.add(this.dew.wash, this.dew.trails, this.dew.beads);
    // (the vessels' meshes are the constructor's heavy part: Scene's idle slices build them in a slice of their own, prepareVessels, hidden; update() builds them at once if nobody has)
    if (!lazy) this.buildVessels();
    this.group.visible = false;
    flat.group.add(this.group);   // (the Lobule's root takes everything under it into its one fade)
    // (on a page the baked plan (1.7 MB) is NOT asked for here: it is not part of the first download. The quiet ladder asks for it once the page is usable and the link is not
    // saving data (boot/warm.ts rung `welds`, `wantWelds`),
    // and the first dive into the Lobule asks at once and waits for it (`weldsWait`, scene.ts microStep). Off a page, a test, at once as before)
    if (typeof window === 'undefined') this.askWelds();
  }

  // ---- welded junctions (lobule/welds.ts) -------------------------------------------------------------------------------------------

  /**
   * Asks for the weld plan, once (never with `?joins=old`): the baked file first, a worker only when there is none. The plan is laid in while the Lobule is out of sight, so
   * no junction changes in front of the eye.
   */
  private askWelds(): void {
    if (this.weldsAsked || this.disposed || joinsMode() === 'old') { if (!this.weldsAsked) this.settleWelds(); return; }
    this.weldsAsked = true;
    const stop = watchWelds((k) => { this.weldProgress = k; this.onWeldProgress?.(k); });
    const lay = (plan: WeldPlan | null): void => { if (!plan || this.disposed) return; this.pendingWelds = plan; this.layWelds(); };
    const req = weldRequest(this.flat.net);
    void requestBakedWelds(req).then((plan) => {
      stop();
      if (plan) { lay(plan); this.settleWelds(); return; }
      // (no baked plan: a person never waits for ten seconds of planning. The Lobule is let in with its round-ended tubes, and the plan made in a worker is laid in while it is
      // out of sight, as it always was)
      this.settleWelds();
      void planWeldsInWorker(req).then(lay);
    });
  }
  /** The plan is in, or known to be unavailable: whoever waited for it (the dive) may go on. */
  private settleWelds(): void { if (this.weldsSettled) return; this.weldsSettled = true; this.weldProgress = 1; this.onWeldProgress?.(1); this.onWeldsSettled?.(); }
  private weldsSettled = false;
  /** How far the baked file has come (0 to 1), and who is told. */
  private weldProgress = 0;
  onWeldProgress: ((k: number) => void) | null = null;
  /** Called once when the weld plan is in or known to be unavailable (scene.ts takes up the micro views' preparation again). */
  onWeldsSettled: (() => void) | null = null;
  /**
   * Whether the Lobule still waits for its baked weld plan: only on a page, from the moment the Lobule is built until the plan has come or failed. A Lobule shown before the plan is in
   * would draw round-ended tubes, and the plan could be laid in only after it went out of sight again, so the dive waits (scene.ts) and the vessels are built once, welded.
   */
  get weldsWait(): boolean { return typeof window !== 'undefined' && !this.weldsSettled && joinsMode() !== 'old'; }
  /** The plan is wanted now (the quiet ladder's turn, or a dive): asks for it if nobody has. */
  wantWelds(): void { this.askWelds(); }
  get weldsProgress(): number { return this.weldProgress; }
  /** Lays a waiting plan into the vessels, when the Lobule is not on the screen. */
  private layWelds(): void {
    // (out of sight, or so faded in or out that the swap cannot be told: the baked plan is here at boot, so a Lobule entered from the body comes in already welded)
    if (!this.pendingWelds || (this.group.visible && this.fade.value > WELD_SWAP_FADE)) return;
    if (this.vgen) return;   // (mid-build: the plan waits and lays in after)
    this.weldPlan = this.pendingWelds; this.pendingWelds = null;
    if (!this.vesselsBuilt) return;   // (not built yet: the plan is simply used when they are)
    // (rebuilt part by part in timer slices, never in one task: the welded plan comes from the worker at an arbitrary moment, and the whole rebuild was one long task that could land in a drawn frame)
    this.vesselsBuilt = false; this.vgen = null;
    this.pumpVessels();
  }
  /** Welds laid in now (tests and the debug page). */
  get weldCount(): number { return this.weldPlan?.skins.length ?? 0; }
  /** Lays a plan in at once (tests). */
  layWeldsForTest(plan: WeldPlan): void { this.pendingWelds = plan; this.group.visible = false; this.layWelds(); if (!this.vesselsBuilt) this.buildVessels(); }

  get enabled(): boolean { return this.on; }

  /** One frame, after the flat lobule's own update. `on` is the Settings switch. True while anything of this scene changed. */
  /** `force`: the priming pass (Scene's idle slices): everything a first shown frame would build is built now, hidden, so the first show costs a frame's worth. */
  /** What the last update's time went to, ms by part (a background step that runs one names its costliest in ?perf: `costliest`). */
  readonly laps = new Map<string, number>();
  private lapAt = 0;
  /** Set by micro.ts around a background step's update (kept for it; the laps are read every frame now, and ?perf names the parts of a slow one: parts/frame.ts). */
  timeParts = false;
  // (every frame, not only the priming's: a slow frame in ?perf names the lobule's own part, iPhone ?perf at 00e43f8b said only "lobule 3d update"; ten reads of the clock a frame)
  private lap(part: string): void { const t = clock.now(); this.laps.set(part, t - this.lapAt); this.lapAt = t; }
  /** The last update's costliest part, in words ("welds 80 ms"). */
  costliest(): string {
    let k = '', v = -1;
    for (const [a, b] of this.laps) if (b > v) { k = a; v = b; }
    return v < 0 ? '' : `${k} ${Math.round(v)} ms`;
  }
  update(on: boolean, under = 0, now = 0, rate = 1, force = false, body = 0): boolean {
    this.laps.clear(); this.lapAt = clock.now();
    if (!this.vesselsBuilt) this.buildVessels();
    if (!this.weldsAsked && on && this.flat.isVisible) this.askWelds();   // (the Lobule is wanted and nobody has asked yet: ask now)
    if (this.pendingWelds && (!this.group.visible || this.fade.value <= WELD_SWAP_FADE)) this.layWelds();
    this.lap('vessels and welds');
    const f = this.flat, changed = on !== this.on;
    this.on = on;
    // `under`: how far the camera has gone down onto the sinusoid (0 on the lobule, 1 landed). The lobule dissolves away as the sinusoid comes in (Mohammad: "Should fade when zooming"), and once
    // landed neither this scene nor the flat lobule is drawn: the lobule's solid tiles and tubes stand above the sinusoid's plane and would cut across it in the foreground
    // (and on the way in from the body it comes in as the field narrows onto it: the hex lobules tile the liver from afar, the neighbours resolve, then this lobule's own detail fades in until the
    //  landing, and the reverse on the way out; the field's breadth is the camera's distance against the lobule's framing, field.ts fieldWide)
    const come = lobuleStays(f.field.wideNow, body, f.field.sharpShown);
    // (whole once it is all but whole: the fade dissolves pixels in a screen pattern below 0.999, and a field that settles a hair short of 0 left the lobule speckled at rest, its lines dotted)
    const fv = (1 - under) * come, fs = fv > FADE_SNAP ? 1 : fv;
    // (the neighbours' plate goes under the sinusoid on the same curve as the tiles and tubes, `1 - under`; it is NOT also faded by the field's own breadth `come`, which is how the
    //  field itself widens. It comes in from the body on its own curve, groundStays: nothing of it while the body is whole, so the dive frame's switch is never seen)
    // (the ONE dissolve, written here and nowhere else: every tile, tube, mark and the marks plate drop the same pixels of one screen pattern at `fs`, the neighbours' ground fades at `1 - under`, and
    //  nothing else is scaled by either; the root group hands both to everything under it, lobule/one-fade.ts)
    f.group.setFade(fs, (1 - under > FADE_SNAP ? 1 : 1 - under) * groundStays(body));
    // (a lobule dissolved whole, as under the wide field frame, is drawn, stepped and flowed by nothing:
    //  its ~550k triangles were all dropped and its marks kept the page awake)
    const gone = fs <= 0 && !force;
    const shown = force || (on && f.isVisible && under < 1);
    this.group.visible = shown && !force && !gone;
    // (the whole lobule, its neighbouring field too: the sinusoid's own ground lies below the lobule's plane, so the field would show through the clefts between its cells)
    const hide = on && under >= 1 && f.isVisible;
    if (hide !== this.hidLobule) { this.hidLobule = hide; f.group.visible = !hide && f.isVisible; }
    // (unseen, a lens change is not faded: the lobule comes back in the lens on now, as the sinusoid does)
    // (nothing is waited for while the Lobule is not drawn: stepStain, the one writer of the wait, does not run then, so a wait left standing
    //  when the camera left (a stain asked, the plate not yet in) was never cleared and showed again, 5 Dec: a "Preparing the H&E stain" note over the Anatomy)
    if (hide || !shown) setStainWaiting(null);
    if (hide || !shown) { this.inkLens = null; this.traffic = false; this.awayFromView(); return changed; }
    // (the stain and its tile still step while the lobule is dissolved: the field's tile crosses to a new stain by the strands this reads, as it must on a Next from Reticulin to Trichrome)
    if (gone && shown) { this.inkLens = null; this.traffic = false; return this.stepMarks(true) || changed; }
    if (this.awayTimer) { clock.cancel(this.awayTimer); this.awayTimer = null; }
    const look = f.look, c = f.cur;
    // The tiles are built for the state the model ASKS for, once, in small steps across frames, and eased between the two builds on the CPU (no rebuild per eased step: 388 cells a step, a stall each on a phone).
    // The first build, a look change, or a build that lands while the lobule is still dissolved (the zoom's far end) is laid at once.
    const goal = f.goalState, ck = cellKeyOf(goal), unseen = fs < 0.05;
    // (the tiles under a whole hepatocyte plate are never drawn again and nothing on the page reads them: nothing of them is built for a new state or look (it was 3 to 5 ms of a frame
    //  on every patient step in node, about double on an iPhone, 10 Dec). Their state is kept as last built, so they are built again should they ever be drawn)
    const buried = this.tilesBuried;
    if (buried) { this.cellGen = null; this.cellTween = null; }
    else if (look !== this.cellLook) { this.cellLook = look; this.cellKey = ck; this.cellGen = null; this.cellTween = null; this.buildCells(look, goal.congU, goal.septU); }
    else if (ck !== this.cellKey) { this.cellKey = ck; this.cellGen = this.cellSteps(look, goal.congU, goal.septU); }
    this.lap('tiles for a new look');
    const cellsBusy = this.stepCells(unseen);
    this.lap('tiles');
    const hepBusy = this.stepHep(look, unseen, now, force);
    this.lap('hepatocytes');
    if (look !== this.lookKey) { this.lookKey = look; this.applyLook(look); }
    this.lap('look');
    const inkBusy = this.stepInk(now);
    this.lap('ink');
    const marksBusy = this.stepMarks(unseen);
    this.lap('plate');
    // widths and layers as the state has them now: each sinusoid swells and shrinks with congestion and capillarization (inflate, the absolute change of its radius), the lymph and the bile
    // shrink away with their layers and only then hide
    const inf = (p: MicroPart, v: number) => { p.mats.toon.uniforms.inflate!.value = v; };
    { const sw = f.sinSwell; for (const k of ['s0', 's1', 's2', 'an'] as const) this.sin[k].setSwell(sw.whole, sw.share); }   // (per vertex: its own radius and its place's share, cel3d SWELL)
    // (a layer's linear fade is eased where it is drawn: smoothstep, the owner's pick on the 19 Dec motion mock, C-3)
    const lyF = smoothstep(f.lyFade), biF = smoothstep(f.bileFade);
    inf(this.lt, -LT_R * R * (1 - lyF)); this.duct.setSwell(-(1 - lyF), 0); this.duct.setHug(f.sinSwell.whole, f.sinSwell.share); inf(this.bile, -BILE_BC_R * R * (1 - biF));
    const lymphOn = lyF > 0.002, bileOn = biF > 0.002;
    for (const g of [this.lt, this.duct, this.mouthLv]) g.group.visible = lymphOn;
    this.bile.group.visible = bileOn;
    // the central vein opens and narrows with congestion and its collagen (the flat view's radius)
    const kcv = f.cvRadiusNow / DISC_R.cv;
    this.mouthCv.group.scale.set(kcv, kcv, 1);
    // each portal venule narrows inside its kept outer wall by its tract's own state (tract-venule.ts), on the GPU
    tractScales(f.cur.psvdU, this.pvLumen.value, { muscle: this.pvMuscle.value, fibre: this.pvFibre.value, inlet: this.pvInlet.value });
    // (the sinusoids end in the central vein's pool as one surface: nothing of a sinusoid, its shade or its line, is drawn inside the pool's rim, Mohammad 20 Nov 2026: "I hate that the vessels look
    //  like they have shadows inside the central vein"; congestion swells them over the pool's top, which is what showed. The vessels' own rule, a child's line masked inside its parent.)
    const hole = f.cvRadiusNow * R * CV_HOLE_K;
    for (const k of ['s0', 's1', 's2', 'an'] as const) this.sin[k].setHole(hole);
    this.stepCvScar(kcv);
    this.buildGround(kcv, lymphOn);
    this.lap('widths and ground');
    const washing = this.stepWash(now);
    const flowing = this.stepFlow(now, rate, lymphOn, bileOn);
    // (the dew sits on the lymphatics: it goes with the lymph layer; the wash is the tissue's. How much of both: the liver's lymph overflow, c.weep, wherever the lobule shows)
    const dewing = this.dew.step(now, c.weep, lyF, 1, rate);
    this.lap('wash and flow');
    const unitBusy = this.stepUnit(now);
    // (the blood, lymph and bile heads going round and the dew forming are the lobule's own traffic: they never stop and are no change a picture waits for, like the sinusoid's; the snapshot's
    //  still check reads trafficOnly so a lobule slide is not held 800 ms for a loop that never ends, 12 Dec run 45: NCPH 5 to 10 settled in 855 to 905 ms on this alone)
    const busy = washing || changed || cellsBusy || marksBusy || inkBusy || hepBusy || unitBusy;
    this.traffic = !busy && (flowing || dewing);
    const parts = [washing && 'wash', changed && 'changed', cellsBusy && 'tiles', marksBusy && (this.marksWhy || 'plate'), inkBusy && 'ink', hepBusy && 'hepatocytes', unitBusy && 'unit'];
    this.why = busy ? parts.filter(Boolean).join(',') : '';
    return busy || flowing || dewing;
  }
  private traffic = false;
  private marksWhy = '';
  private why = '';
  /** What of the lobule moved in the last update besides its traffic (the snapshot's log names it). */
  get busyWhy(): string { return this.why; }
  /** True when the last update moved only the lobule's traffic (the fluids' heads, the dew), nothing that comes to rest. */
  get trafficOnly(): boolean { return this.traffic; }

  // ---- the flow marks (quiet chevrons inside each vessel; they stop at the central vein's mouth and with the simulation) ------------------------

  // ---- the wedge's wash (HVPG and PPG decks, slide 5): amber over the blood's own vessels, the sinusoids and the central vein, in a front from the centre out ----------------

  private unitAt = -1;
  /** The unit's ink eased toward what the view asks (geometry.ts units): a change crosses over, never a snap. */
  private stepUnit(now: number): boolean {
    const dt = this.unitAt < 0 ? 0 : clamp(now - this.unitAt, 0, 100);
    this.unitAt = now;
    this.unitInk.show(this.flat.unitDrawn ?? null);
    return this.unitInk.step(dt);
  }

  private washAt = -1;
  /** The wash's strength as drawn, eased toward the slide's (it comes in and goes away, never at once), and the front it was last drawn at. */
  private washShown = 0;
  private washFrontNow = 0;
  private stepWash(now: number): boolean {
    const dt = this.washAt < 0 ? 0 : clamp(now - this.washAt, 0, 100);
    this.washAt = now;
    const k = this.flat.washProgress, goal = k > 0 ? washAmount(k) / WASH_AMOUNT : 0;
    if (k > 0) this.washFrontNow = washFront(k, this.flat.net.rcv0);
    const was = this.washShown;
    this.washShown = Math.abs(goal - was) < 1e-3 ? goal : was + (goal - was) * (1 - Math.exp(-dt / WASH_EASE_MS));
    if (this.washShown === 0 && was === 0) return false;
    const rgb = hexToRgb01((LOBULE_PALETTES[this.flat.look].tones as Record<string, string>).amber!) as RGB, a = this.washShown;
    for (const p of [this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.mouthCv]) p.setRadialWash(a, this.washFrontNow, R, rgb);
    return this.washShown !== goal;
  }

  private flowAt = -1;
  /** The drawing buffer's pixel ratio (the scene's render asks the renderer): the heads are sized in device px. */
  private dpr = 2;
  setDpr(dpr: number): void { this.dpr = dpr || 2; }
  // (one clock per bed, each running the way ITS bed's blood goes: signed, lobule/flow-dir.ts; the lymph and the bile never reverse)
  private readonly flowT = { sin: 0, pre: 0, art: 0, lymph: 0, bile: 0 };
  private stepFlow(now: number, rate: number, lymphOn: boolean, bileOn: boolean): boolean {
    const dt = this.flowAt < 0 ? 0 : clamp((now - this.flowAt) / 1000, 0, 0.1);
    this.flowAt = now;
    const f = this.flat, cur = f.cur;
    // (local units a second: the blood's chevrons about a cell length every half second at a normal flow, the lymph and the bile slower)
    // (`rate` is the scene's one eased pause/play rate, 0..1: Pause eases the flow to a stop and Play eases it back up, never at once)
    const k = clamp(rate, 0, 1) * dt;
    this.flowT.sin += k * 0.11 * runOfFlow(signedFlowOf(cur, 's0'));
    this.flowT.pre += k * 0.11 * runOfFlow(signedFlowOf(cur, 'inlets'));
    this.flowT.art += k * 0.11 * runOfFlow(signedFlowOf(cur, 'twigs'));
    this.flowT.lymph += k * 0.05; this.flowT.bile += k * 0.035;
    // (no mark is scaled by the dive's fade: the tube's own dissolve already drops its pixels, marks and all, at the scene's one fade. A mark that was ALSO scaled by it (soft = k * fade) went as the fade squared and
    //  a weaker one (the lymph's 0.4) earlier still, so the lymph went first and the blood's vessels after it, and the lobule's vessels flashed: Mohammad 20 Nov 2026)
    const W: RGB = [1, 1, 1], soft = (k: number) => k, dpr = this.dpr;
    // every fluid is seen to move at the fit (Mohammad, 20 Nov 2026): the blood's dark heads (few and small on these thin tubes, the shader's screen rules), the lymph's and the bile's in their own tones
    for (const p of [this.sin.s0, this.sin.s1, this.sin.s2]) p.setFlow(this.flowT.sin, 0.16, W, soft(1), 0, 0.0082 * R, true, dpr);
    this.sin.an.setFlow(this.flowT.sin, 0.12, W, soft(1), 0, 0.0043 * R, true, dpr);
    this.inlets.setFlow(this.flowT.pre, 0.3, W, soft(1), 0, 0.012 * R, true, dpr);
    this.twigs.setFlow(this.flowT.art * 1.6, 0.1, [1, 0.88, 0.86], soft(1), 0, 0.006 * R, true, dpr);
    // (the point of every head leads the way ITS bed's blood goes: the same signed flow the lens reads its orange from, lobule/flow-dir.ts)
    const parts: Record<FlowPart, MicroPart> = { s0: this.sin.s0, s1: this.sin.s1, s2: this.sin.s2, an: this.sin.an, inlets: this.inlets, twigs: this.twigs };
    for (const k of Object.keys(parts) as FlowPart[]) parts[k].setFlowDir(dirOfFlow(signedFlowOf(cur, k)));
    this.lt.setFlow(this.flowT.lymph, 0.12, W, soft(0.4), 0, LT_R * R, false, dpr);
    this.duct.setFlow(this.flowT.lymph, 0.12, W, soft(0.4), 0, DUCT_R * R, false, dpr);
    this.bile.setFlow(this.flowT.bile, 0.07, [1, 0.97, 0.7], soft(0.55), 1, 0.004 * R, false, dpr);
    void lymphOn; void bileOn;
    return rate > 0.001;
  }

  // ---- colours -------------------------------------------------------------------------------------------------------------------

  private applyLook(look: LookId): void {
    const L = lookColours(look), P = LOBULE_PALETTES[look].tones;
    const gap = L.rgb01('--og-liver-2'), bg = L.text('--stage-bg') ? L.rgb01('--stage-bg') : L.rgb01('--bg');
    this.ground.setTint(floorOf(bg, gap, L.dark, tissueInk(look)));
    const ink = tissueInk(look);
    // the hepatocytes keep the tissue's casing; every vessel (sinusoids, inlets, twigs, lymphatics, canaliculi, the tract's mouths, the central vein) the Anatomy's dark line of its own colour
    this.cells.setInk(ink);
    const cas = CASING[look].rgb.map((v) => v / 255);
    for (const p of [this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.twigs, this.lt, this.duct, this.bile, this.mouthCv, this.mouthLv, this.mouthPv,
      this.mouthPvM, this.mouthPvF, this.inlets, this.mouthHa, this.mouthBd]) p.setVesselInk(cas);
    // the parts of one tone (the lens does not colour them, as in the original)
    const tone = (k: string) => hexToRgb01((P as Record<string, string>)[k]!);
    // (the arterioles' tone is their vertices' now, segment 'art' of the lens's ink: the artery's own under every lens, the hepatic artery's blood under the stream lenses)
    this.mouthBd.setTint(tone('bile')); this.bile.setTint(tone('bile'));
    // (the thickened walls: in the Gross look the muscle is the arteriole's red laid half over the cords, the collagen the tract's own tan; under a stain the shader wears the stain's tissue colours)
    { const a = tone('artery'), c = tone('cord1'); this.mouthPvM.setTint([0, 1, 2].map((i) => a[i]! * 0.5 + c[i]! * 0.5) as [number, number, number]); this.mouthPvF.setTint(tone('collagen')); }
    this.lt.setTint(tone('lymph')); this.duct.setTint(tone('lymph')); this.mouthLv.setTint(tone('lymph'));
    this.unitInk.applyLook(look);
    this.dew.applyLook(look);
    // the lens-coloured parts carry their colour in the vertices (stepInk), so their tint is white; this is the one place any vessel tint is written (a geometry build never writes a material uniform)
    for (const p of [this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.inlets, this.mouthPv, this.mouthCv, this.twigs, this.mouthHa]) p.setTint([1, 1, 1]);
    this.inkKey = '';
  }

  /** The lens's colours along the vessels (the original's inkOf: the portal venule's at the edge to the central vein's) and, under Blood origin and First pass, across them (the streams side by
   *  side, each vertex at its place across): lobule/ink.ts inkAcross, the one rule. Rewritten whenever a colour would change (inkSignature: the colours
   *  themselves, never a hand-kept list of inputs). */
  /** The vessels' colours laid ahead of the first frame, in steps of the micro priming (the look, then one coloured part a step, then the colours shown): what that frame's
   *  stepInk would do, so it finds them laid. False while there is more. (Laid whole they were 13 of the first frame's 24 ms on an iPhone, ?perf at 2bf4d9eb; 18 to 29 ms in node.) */
  primeInk(): boolean {
    this.inkPrime ??= this.inkPrimeSteps();
    if (!this.inkPrime.next().done) return false;
    this.inkPrime = null;
    return true;
  }
  private inkPrime: Generator<void, void, void> | null = null;
  /** The priming waits for the ink worker's colours: the micro views' priming stands down until `onInkIn` (parts/micro.ts), no slice spins on it. */
  get inkWaiting(): boolean { return this.inkWait; }
  private inkWait = false;
  /** The ink worker's colours came back (the priming that stood down for them goes on: parts/micro.ts). */
  onInkIn: (() => void) | null = null;
  private *inkPrimeSteps(): Generator<void, void, void> {
    // (the look first, as the frame lays it: a new look sets every vessel's casing and asks for the colours again)
    const look = this.flat.look;
    if (look !== this.lookKey) { this.lookKey = look; this.applyLook(look); yield; }
    const ctx = this.flat.inkContext();
    if (!ctx) return;
    // (a lens already showing is the frame's to fade: the priming lays only colours nobody sees change)
    if (this.inkLens != null && ctx.lens !== this.inkLens && this.inkKey !== '') return;
    const key = inkSignature(ctx);
    if (key === this.inkKey) return;
    if (this.inkClient.available) {
      // (the worker's way: each part's fixed numbers made a step at a time and sent once, then the colours asked for; the priming stands down until they are in)
      for (const e of this.coloured) if (!e.plan) { this.planOf(e); yield; }
      if (this.inkClient.partsSent !== this.inkBuild) { this.inkClient.setParts(this.inkBuild, this.inkParts()); yield; }
      if (key !== this.inkAsked) this.askInk(ctx, key);
      while (this.inkKey !== key && !this.inkLanded && this.inkClient.available && this.inkAsked === key) { this.inkWait = true; yield; }
      this.inkWait = false;
      if (this.inkLanded) { this.layLanded(clock.now()); return; }
      if (this.inkKey === key || this.inkClient.available) return;
      // (the worker failed: the colours are worked out here, in steps, as with no worker)
    }
    yield* this.inkSteps(ctx);
    this.inkLens = ctx.lens; this.inkKey = key;
    this.showInk(this.inkFade.step(clock.now()));
  }
  private stepInk(now: number): boolean {
    const ctx = this.flat.inkContext();
    if (!ctx) return false;
    // (a rebuild of the vessels or a new look (inkKey '') has nothing of these colours laid: they are laid at once, here, as ever, never a frame of white vessels. It is rare; a model step or
    //  a lens change, every few frames while the model runs, goes to the worker)
    if (this.inkKey === '') { this.inkLanded = null; this.inkAsked = ''; this.inkClient.cancel(); }
    else if (this.inkClient.available || this.inkLanded) {
      // (the worker's way: a lens state whose colours differ from those laid is asked for, and the frame goes on with the colours it has; the answer is laid in the frame after it lands,
      //  faded in from what shows when the lens changed. No vertex is coloured in a drawn frame)
      const key = inkSignature(ctx);
      if (key !== this.inkAsked && key !== this.inkKey && this.inkClient.available) this.askInk(ctx, key);
      else if (key === this.inkKey && this.inkAsked !== key && this.inkClient.busy) { this.inkClient.cancel(); this.inkAsked = key; }
      if (this.inkLanded) { this.layLanded(now); return this.inkFade.moving; }
      if (!this.inkFade.moving) return false;
      this.showInk(this.inkFade.step(now));
      return this.inkFade.moving;
    }
    // a new lens fades in from the colours showing (lenses/fade.ts, the one fade of every view); a rebuild or a new look (inkKey '') lands at once
    const lensChanged = this.inkLens != null && ctx.lens !== this.inkLens && this.inkKey !== '';
    if (lensChanged) { this.captureFrom(); this.inkFade.start(now); }
    this.inkLens = ctx.lens;
    const key = inkSignature(ctx), keyChanged = key !== this.inkKey;
    if (keyChanged) { this.inkKey = key; this.writeInk(ctx); }
    if (!keyChanged && !lensChanged && !this.inkFade.moving) return false;
    this.showInk(this.inkFade.step(now));
    return this.inkFade.moving;
  }
  /** The colours showing now become the fade's start. */
  private captureFrom(): void {
    for (const e of this.coloured) {
      const col = e.part.geometry.getAttribute('color') as BufferAttribute | undefined;
      if (!col) continue;
      const arr = col.array as Float32Array;
      if (e.from?.length !== arr.length) e.from = new Float32Array(arr.length);
      e.from.set(arr);
    }
  }
  // ---- the ink worker (lobule/ink-fill.ts, ink-worker.ts) ---------------------------------------------------------------------
  private readonly inkClient = new InkClient();
  /** Which build of the vessels the coloured parts are (a rebuild makes new parts: an answer for the old ones is dropped). */
  private inkBuild = 0;
  /** The lens state last asked of the worker (its signature), and the answer that has come and waits for the next frame. */
  private inkAsked = '';
  private inkLanded: { key: string; lens: LensId; cols: Float32Array[] } | null = null;
  /** A coloured part's fixed numbers for the kernel (made once per part). */
  private planOf(e: Coloured): InkPart {
    return (e.plan ??= inkPart({
      seg: e.seg, ...(e.seg2 ? { seg2: e.seg2 } : {}), w: e.w, ...(e.w2 ? { w2: e.w2 } : {}), ...(e.m ? { m: e.m } : {}), k: e.k,
      ...(e.ac ? { ac: e.ac } : {}), ...(e.skins ? { skins: e.skins } : {}),
    }));
  }
  private inkParts(): InkPart[] { return this.coloured.map((e) => this.planOf(e)); }
  /** The lens state's table: each kind's colour at the places the vertices read, and under the lane lenses the streams there, the numbers the page's loop always read (shares kept as float32). */
  /** A worker's answer (or a file) landed: the 3D is asked to draw a frame for it only while the Lobule is on screen (its view is on and the sinusoid is not over it whole).
   *  Hidden, `update` steps none of the parts these answers feed (it returns at `awayFromView`), so the frame drew every other part of the figure again for an unchanged picture:
   *  about 42 ms of GPU each on an iPhone, for every answer the boot build's workers sent (cells, ink, strand lines, strand detail) while the body stood.
   *  The answers wait where they landed (the priming goes on through `onCellsIn`, `onInkIn`, and the next shown frame lays the rest). */
  private askFrame(tag: string): void { if (this.flat.isVisible && !this.hidLobule) clock.invalidate(tag); }
  private inkLutOf(ctx: InkContext): InkLut {
    const lanes = ctx.lens === 'origin' || ctx.lens === 'firstpass', f: number[] = [], sh = new Float32Array(5);
    return inkLut(lanes, (seg, w, out) => { inkAt(ctx, seg, w, out); }, (seg, w) => {
      laneShares(ctx, seg, w, f); sh.set(f);
      return streamsOf(ctx.lens as 'origin' | 'firstpass', sh, { cols: [], w: [] });
    });
  }
  private askInk(ctx: InkContext, key: string): void {
    this.inkAsked = key;
    const id = this.inkBuild, lens = ctx.lens;
    this.inkClient.setParts(id, this.inkParts());
    this.inkClient.ask(id, this.inkLutOf(ctx), (cols) => {
      if (this.disposed || id !== this.inkBuild) return;
      // (the worker failed: the frame after colours on the page, as with no worker)
      if (!cols) { this.inkAsked = ''; this.inkKey = ''; this.askFrame(INK_TAG); this.onInkIn?.(); return; }
      this.inkLanded = { key, lens, cols };
      this.askFrame(INK_TAG);
      this.onInkIn?.();
    });
  }
  /** Lays the worker's colours in: each part's `to`, faded in from what shows when the lens changed (a rebuild, a new look or a Lobule seen again lands at once). */
  private layLanded(now: number): void {
    const d = this.inkLanded!;
    this.inkLanded = null;
    const lensChanged = this.inkLens != null && d.lens !== this.inkLens && this.inkKey !== '';
    if (lensChanged) { this.captureFrom(); this.inkFade.start(now); }
    this.inkLens = d.lens; this.inkKey = d.key;
    this.coloured.forEach((e, i) => { e.to = d.cols[i]; });
    this.showInk(this.inkFade.step(now));
  }
  /** The colours on the vertices: each part's `to`, faded in from `from` at `k` while a lens change fades. */
  private showInk(k: number): void {
    for (const e of this.coloured) {
      const col = e.part.geometry.getAttribute('color') as BufferAttribute | undefined;
      if (!col || !e.to) continue;
      const arr = col.array as Float32Array, to = e.to, from = this.inkFade.moving && e.from?.length === arr.length ? e.from : null;
      if (from) for (let i = 0; i < arr.length; i++) arr[i] = from[i]! + (to[i]! - from[i]!) * k;
      // (a part whose colours did not change with the signature, another vessel's lens value moved, is not sent again: review P10-08, 3 Dec)
      else if (sameFloats(arr, to)) continue;
      else arr.set(to);
      col.needsUpdate = true;
    }
  }
  private inkLens: LensId | null = null;
  private readonly inkFade = new LensFade();

  /** The lens's colours for every coloured vertex now, into each part's `to` (stepInk shows them, faded in from `from` across a lens change): the page's own way, where there is no worker. */
  private writeInk(ctx: InkContext): void { for (const _ of this.inkSteps(ctx)) { /* (whole, in the frame that asks) */ } }
  /** The lens colours on the page (lobule/ink-fill.ts, the kernel the worker runs), a share of a part a step.
   *  Under the lane lenses a vertex costs a melted stream pick, so a step is a quarter as long. */
  private *inkSteps(ctx: InkContext): Generator<void, void, void> {
    const lut = this.inkLutOf(ctx), read = inkReader(lut), share = lut.lanes ? INK_YIELD_LANES : INK_YIELD + 1;
    yield;
    for (const e of this.coloured) {
      const col = e.part.geometry.getAttribute('color') as BufferAttribute | undefined;
      if (!col) continue;
      if (e.to?.length !== col.array.length) e.to = new Float32Array(col.array.length);
      const p = this.planOf(e), n = p.k.length, ns = skinCount(p, lut);
      for (let v = 0; v < n; v += share) { fillInk(p, lut, e.to, v, Math.min(n, v + share), read); if (v + share < n) yield; }
      // (a junction skin vertex under a lane lens is four picks: a quarter of the share)
      for (let v = 0; v < ns; v += share >> 2) { fillSkins(p, lut, e.to, v, Math.min(ns, v + (share >> 2)), read); yield; }
      if (ns === 0) yield;
    }
  }

  // ---- the tiles -----------------------------------------------------------------------------------------------------------------

  /** The first cell build in steps (`primeCells`), so the idle priming of the lobule never lays every tile inside one slice: false while there is more, true once the tiles for the model's state stand (update() then finds
   *  them built and builds nothing). */
  private primeAt = 0;
  private nrhKind(): 'nrh' | 'cirrhosis' { const g = this.flat.goalState; return (g.nrhU ?? 0) > 0 && g.septU < 0.55 ? 'nrh' : 'cirrhosis'; }
  /** The cells' geometry the priming is building a step at a time (primeCells), laid on the cells' when it is whole. */
  private cellBuild: Generator<void, BufferGeometry> | null = null;
  primeCells(): boolean {
    // (the plate's last piece is a step of its own: the layout's first step, the look's colours, ran on in the same call, 4.6 ms in node, 11 Dec)
    if (this.hep && !this.hep.ready) { this.hep.setKind(this.nrhKind()); this.hep.step(PLATE_STEP_MS, () => clock.nowReal()); return false; }
    this.sendHep();
    const look = this.flat.look, goal = this.flat.goalState;
    if (look === this.cellLook) return true;
    this.cellPrime ??= this.cellSteps(look, goal.congU, goal.septU);
    // (the last of the layout, the cells' geometry and the nuclei's are a step each: together with the first frame they were one 30 to 35 ms step on an iPhone, ?perf 3 Dec, "lobule first frame")
    if (this.primeAt === 0) { if (!this.cellPrime.next().done) return false; this.primeAt = 1; return false; }
    // (a frame that built the cells meanwhile took the layout: the priming starts again, or is over if the cells stand for this look)
    if (!this.cellNext) { this.cellPrime = null; this.primeAt = 0; this.cellBuild = null; return look === this.cellLook; }
    // (the cells' geometry in steps, into a geometry of its own, laid on the cells' at once when it is whole, so no frame draws half of it: one step of it was 6 to 7 ms in node, 11 Dec)
    if (this.primeAt === 1) {
      this.cellBuild ??= this.cellNext.cb.buildSteps(new BufferGeometry(), new Pacer());
      const r = this.cellBuild.next();
      if (!r.done) return false;
      this.cellBuild = null; adoptGeometry(this.cells.geometry, r.value); this.primeAt = 2; return false;
    }
    this.cellPrime = null; this.primeAt = 0;
    const { nb } = this.cellNext!; this.cellNext = null;
    nb.build(this.nuclei.geometry);
    this.cells.setTint([1, 1, 1]); this.nuclei.setTint([1, 1, 1]);
    this.cellLook = look; this.cellKey = cellKeyOf(goal); this.cellGen = null; this.cellTween = null;
    return true;
  }

  /** V1's cells: their state each frame. Built in the idle priming (primeCells), so they are whole on the first shown frame and the tiles never show. Only if the lobule is opened
   *  before the priming ends are they built here, a few ms a frame (more while the lobule is still dissolved), and laid at once if it is still dissolved; faded in over the tiles
   *  only past that. True while it moves. */
  private stepHep(look: LookId, unseen: boolean, now: number, force: boolean): boolean {
    const h = this.hep;
    if (!h) return false;
    // (while its worker builds the data nothing here moves: the frame it lands in is asked for, `onLanded`)
    if (!h.ready && !h.step(atOnce ? 1e9 : unseen || force ? 10 : 4, () => clock.nowReal())) return !h.waiting;
    this.sendHep();
    if (this.hepSending && !unseen && !atOnce && h.opacity < 1) return true;
    const f = this.flat, c = f.cur;
    const dt = this.hepAt < 0 ? 0 : Math.max(0, now - this.hepAt);
    this.hepAt = now;
    h.setKind(this.nrhKind());
    const glide = h.setLook(look); h.setState(c.congU, c.septU, f.sinSwell, c.nrhU ?? 0); h.setCv(f.cvRadiusNow);
    // (the morph's maps for cirrhosis come a little a frame once the lobule is shown, so the page's first seconds stay free of them)
    const morphing = !unseen && !h.stepMorph(atOnce ? 1e9 : 1.5, () => clock.now());
    if (h.opacity >= 1) return glide || morphing;
    h.opacity = unseen || force || atOnce ? 1 : Math.min(1, h.opacity + dt / 450);
    if (h.opacity >= 1) { this.cells.group.visible = false; this.nuclei.group.visible = false; }
    return glide || morphing || h.opacity < 1;
  }

  /** Every hepatocyte as the original paints it (lobule-paint.js paintLobule): its colour by zone and tone, zone 3's cells dead in congestion, the plates thickening and losing order in cirrhosis. */
  private buildCells(look: LookId, cu: number, sj: number): void {
    const g = this.cellSteps(look, cu, sj);
    while (!g.next().done);
    const { cb, nb } = this.cellNext!; this.cellNext = null;
    cb.build(this.cells.geometry); nb.build(this.nuclei.geometry);
    this.cells.setTint([1, 1, 1]); this.nuclei.setTint([1, 1, 1]);
  }

  private cellAttrs(): BufferAttribute[] {
    const at = (g: BufferGeometry, k: string) => g.getAttribute(k) as BufferAttribute;
    return [at(this.cells.geometry, 'position'), at(this.cells.geometry, 'normal'), at(this.cells.geometry, 'color'), at(this.nuclei.geometry, 'position'), at(this.nuclei.geometry, 'normal'), at(this.nuclei.geometry, 'color')];
  }

  /** One frame of the tiles' change: a few ms of the next build, then the ease between the old build and the new. True while either runs. */
  /** The tiles are under a whole hepatocyte plate (stepHep hid them for good): never drawn, never read. */
  private get tilesBuried(): boolean { return !this.cells.group.visible && this.hep !== null && this.hep.ready && this.hep.opacity >= 1; }
  private stepCells(unseen: boolean): boolean {
    const nowMs = clock.now(), dt = this.cellAt < 0 ? 0 : Math.min(clock.hitchCap(100), nowMs - this.cellAt);
    this.cellAt = nowMs;
    // (the tiles are hidden once the hepatocytes stand over them (stepHep): kept for picking and the tests, never seen, so a new build lands at once, with no ease on the CPU and one upload,
    //  not 900 ms of whole arrays eased and sent every frame. Review P10-08, 3 Dec)
    const seen = !unseen && this.cells.group.visible;
    if (this.cellGen) {
      while (atOnce || clock.now() - nowMs < 3) {
        if (!this.cellGen.next().done) continue;
        this.cellGen = null;
        const nx = this.cellNext!; this.cellNext = null;
        const src = [nx.cb.p, nx.cb.n, nx.cb.c, nx.nb.p, nx.nb.n, nx.nb.c], at = this.cellAttrs();
        if (src.some((a, i) => a.length !== at[i]!.array.length)) { nx.cb.build(this.cells.geometry); nx.nb.build(this.nuclei.geometry); this.cellTween = null; }
        else if (!seen) { src.forEach((a, i) => { (at[i]!.array as Float32Array).set(a); at[i]!.needsUpdate = true; }); this.cellTween = null; }
        else {
          const to = src.map((a) => Float32Array.from(a)), from = at.map((a) => Float32Array.from(a.array as Float32Array));
          this.cellTween = { from, to, live: to.map((b, j) => differs(from[j]!, b)), t: 0 };
        }
        break;
      }
    }
    const tw = this.cellTween;
    if (tw) {
      tw.t = seen && !atOnce ? Math.min(1, tw.t + dt / CELL_EASE_MS) : 1;
      const e = tw.t * tw.t * (3 - 2 * tw.t), at = this.cellAttrs();
      // (an array the two builds share byte for byte, the tiles' colours when only the septa moved, the nuclei's normals and colours: nothing to ease and nothing to send to the GPU.
      //  670 000 floats a frame for 900 ms were the lobule's whole per-frame cost, MASLD 7, audit 1161e159. Hidden part way: the new build at once, exactly)
      if (!seen) for (let j = 0; j < at.length; j++) { if (tw.live[j]) { (at[j]!.array as Float32Array).set(tw.to[j]!); at[j]!.needsUpdate = true; } }
      else for (let j = 0; j < at.length; j++) {
        if (!tw.live[j]) continue;
        const out = at[j]!.array as Float32Array, a = tw.from[j]!, b = tw.to[j]!;
        for (let i = 0; i < out.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * e;
        at[j]!.needsUpdate = true;
      }
      if (tw.t >= 1) this.cellTween = null;
    }
    return !!this.cellGen || !!this.cellTween;
  }

  /** The tiles for a state, a slice of cells at a time (each `yield` is a place a frame's share may end); the finished builders are left in `cellNext`. A dead cell's nucleus is built collapsed, so every state has the same
   *  vertices and the two builds can be eased between. */
  private *cellSteps(look: LookId, cu: number, sj: number): Generator<void> {
    const L = lookColours(look), dark = L.dark, net = this.flat.net;
    const gap = L.rgb01('--og-liver-2'), bg = L.text('--stage-bg') ? L.rgb01('--stage-bg') : L.rgb01('--bg'), ground = groundOf(bg, gap, dark);
    const base = cellBase(look), nucInk = L.rgb01('--lz-nodule-ink'), nucA = L.alpha('--lz-nodule-ink');
    const cb = new MeshBuilder(), nb = new MeshBuilder(), TONE: number[] = [0, 0, 0], CT: number[] = [0, 0, 0];
    // (the look's colours and the builders: a step of their own, before the first cells)
    yield;
    let n = 0;
    for (const k of net.cells) {
      // (twelve cells a step: twenty-four were 1.5 to 2 ms in node, and 5 to 13 with the garbage they make)
      if (++n % 12 === 0) yield;
      // (how dead, 0 to 1, a smooth function of the place, deadAmount: a ghost's fill, alpha, size, height and nucleus all ease by it, so zone 3 fades out from the vein and no tile is a coin toss beside its neighbour)
      const dk = cu > 0.08 && k.q < 0.45 ? deadAmount(cu, k.q, Math.atan2(k.y, k.x)) : 0;
      const t = 0.88 + 0.12 * k.tone;
      for (let i = 0; i < 3; i++) CT[i] = base[i]! * t + (1 - t) * (dark ? 0.15 : 1) * 0.3;
      const live = cordToneInto(TONE, CT, k.q, dark) as number[], ghost = dark ? [0.42, 0.33, 0.3] : [0.93, 0.86, 0.72];
      const fill: RGB = dk > 0 ? [live[0]! + (ghost[0]! - live[0]!) * dk, live[1]! + (ghost[1]! - live[1]!) * dk, live[2]! + (ghost[2]! - live[2]!) * dk] : [live[0]!, live[1]!, live[2]!];
      const alpha = (dark ? 0.8 : 0.92) + (0.6 - (dark ? 0.8 : 0.92)) * dk;
      const col = mix3(ground, fill, alpha);
      const dz = sj * Math.min(k.l, k.w) * 0.45, cx = k.x + k.jx * dz, cy = k.y + k.jy * dz, a = k.a + k.ja * sj * 0.9;
      const sz = 1 - 0.3 * dk, lw = k.l * sz * (1 + 0.12 * sj), ww = k.w * sz * (1 + 0.3 * sj);
      const outline = roundRect(cx, cy, lw, ww, Math.min(lw, ww) * 0.38, a);
      const top = LZ.cellTop * (1 - 0.6 * dk);
      pillow(cb, outline, top, LZ.cellBot, Math.min(lw, ww) * R * BEVEL, col, 3);
      {
        // the nucleus: the original's dot at nu along the cell, a low dome in the cell's colour under the nodule ink
        const nr = Math.max(1e-6, Math.max(0.0023, ww * 0.16) * R * (1 - dk)), ca = Math.cos(a), sa = Math.sin(a);
        const nx = cx + k.nu * lw * ca, ny = cy + k.nu * lw * sa;
        const nc = mix3(col, nucInk, Math.min(1, nucA * 2.4));
        ellipsoid(nb, nx * R, -ny * R, top - nr * 0.55, nr, nr, nr * 0.8, 0, nc, 12, 6);
      }
    }
    this.cellNext = { cb, nb };
  }

  /** The hexagon's ground (original: the lobule filled in the gap colour at 1.015), with a hole under every mouth so the openings go down into the slab. */
  private groundKey = '';
  private buildGround(kcv: number, lymph: boolean): void {
    const key = `${Math.round(kcv * 50)}|${lymph}`;
    if (key === this.groundKey) return;
    this.groundKey = key;
    const net = this.flat.net, crn = net.corners.map((p) => new Vector2(p[0] * 1.015 * R, -p[1] * 1.015 * R));
    if (ShapeUtils.isClockWise(crn)) crn.reverse();
    const holes: Vector2[][] = [];
    // (a hole only where its disc lies wholly inside the hexagon: a hole across the edge (a triad on a vertex) made the triangulation throw spikes out past the vertices, which read as the
    //  lobule cut off at the sides of a phone; the mouth there sits over the ground's edge as it is)
    const inside = (x: number, y: number, rr: number) => {
      for (let i = 0; i < crn.length; i++) {
        const A = crn[i]!, B = crn[(i + 1) % crn.length]!, ex = B.x - A.x, ey = B.y - A.y, l = Math.hypot(ex, ey);
        if (((x - A.x) * ey - (y - A.y) * ex) / l > -rr) return false;   // (counter-clockwise: inside is to the left of each edge)
      }
      return true;
    };
    const hole = (c: Course, r: number) => {
      const p = c.pts[Math.floor(c.pts.length / 2)]!, h: Vector2[] = [];
      if (!inside(p[0] * R, -p[1] * R, r * R)) return;
      for (let s = 0; s < 40; s++) { const a = -(s / 40) * Math.PI * 2; h.push(new Vector2(p[0] * R + Math.cos(a) * r * R * 0.97, -p[1] * R + Math.sin(a) * r * R * 0.97)); }
      holes.push(h);
    };
    for (const c of net.courses) {
      if (c.kind === 'pv') hole(c, DISC_R.pv); else if (c.kind === 'ha') hole(c, DISC_R.ha * HA_K); else if (c.kind === 'bd') hole(c, DISC_R.bd * BD_K);
      else if (c.kind === 'lv' && lymph) hole(c, DISC_R.lv); else if (c.kind === 'cv') hole(c, DISC_R.cv * kcv);
    }
    const tris = ShapeUtils.triangulateShape(crn, holes), all = [crn, ...holes].flat();
    const g = new MeshBuilder();
    for (const v of all) g.v(v.x, v.y, LZ.ground, 0, 0, 1);
    for (const [a, b, c] of tris) g.tri(a!, b!, c!);
    g.build(this.ground.geometry);
  }

  // ---- the marks plate -----------------------------------------------------------------------------------------------------------

  /** the painter with no cells: the nutmeg, the Zones, Disse's collagen, the stellate cells, the septa, the tracts' and the vein's collagen, the limiting plate. Painted once per state step. */
  private stepMarks(unseen: boolean): boolean {
    const nowMs = clock.now(), dt = this.marksAt < 0 ? 0 : Math.min(clock.hitchCap(100), nowMs - this.marksAt);
    this.marksAt = nowMs;
    // (the stain first: the normal stroma reads its eased amount (trichrome.ts STROMA_GLSL), so both land on the same frame)
    const staining = this.stepStain(dt, unseen);
    const growing = this.stepGrow(dt / 1000, unseen);
    const plates = this.stepPlates(unseen, dt);
    // (which of the three moved, for the snapshot's log: the plate painted for a new state, its crossfade, the collagen growing, the stain easing)
    this.marksWhy = [plates && (this.plateReady ? 'plate fade' : 'plate painted'), growing && 'growth', staining && 'stain'].filter(Boolean).join('/');
    return plates || growing || staining;
  }
  /** The stain (trichrome.ts: H&E, the Trichrome or the Reticulin, one at a time), eased in and out on the clock (never a pop) and handed to the plate shader, the cells, the vessels
   *  and the neighbouring lobules. A stain waits until the strands wear its colours (their right half, `strandStain`). From one stain straight to another the amount stays and every
   *  part crosses with the tissue plate that brings the new stain's strands: each stain's share on screen (stainWeights) follows that plate's fade. True while it moves. */
  private stepStain(dt: number, unseen: boolean): boolean {
    const u = this.marksMat.uniforms, goal = stainGoal(this.flat.layers);
    const ready = (k: StainKind): boolean => k === this.strandStain;
    const st = unseen ? (goal === null ? { shown: null, k: 0 } : { shown: goal, k: ready(goal) ? 1 : 0 }) : stepStainState(this.stainShown, this.triK, goal, dt / TRI_EASE_MS, ready);
    this.stainShown = st.shown; this.triK = st.k;
    const e = triEase(this.triK);   // (the ONE amount: the plate shader, the cells, the vessels and the neighbouring lobules all read it)
    // (what the screen shows: the strands laid now, crossing to the plate fading in when that plate brings another stain's)
    const rd = this.plateReady, crossing = !!rd && this.crossing, to = crossing ? rd.strandStain : this.strandStain;
    const w = stainWeights(this.strandStain, to, crossing ? (u.mixB!.value as number) : 0);
    // (?perf times each switch from the click: stain-timing.ts)
    if (!unseen && goal !== this.timedGoal) { this.timedGoal = goal; if (goal) beginSwitch(goal); }
    // (the stain pill's wait mark: a stain asked that nothing on screen shows yet, stain-wait.ts)
    setStainWaiting(stainWaiting(goal, this.strandStain, crossing ? to : null, unseen));
    u.uTri!.value = e; u.uStainRet!.value = w.reticulin; u.uStainTri!.value = w.trichrome;
    // (the neighbouring lobules' tile is painted for the stain asked for at once, and crosses by the amount or the weights: the lobule and its neighbours move together)
    this.hep?.setStain(e, w); this.flat.field.setStain(e, w); this.flat.setStainShown(goal);
    // (every stain draws its lumens pale: the amount is the stain's own; only the reticulin's black line is the Reticulin's share)
    this.retU.uRet.value = e; this.retU.uRetLine.value = w.reticulin;
    // (the reticulin line thickens as the sinusoids capillarise: eased on the same clock, never a snap)
    const wGoal = RET_LINE_CSS[0] + (RET_LINE_CSS[1] - RET_LINE_CSS[0]) * clamp(this.flat.goalState.fibSin ?? 0, 0, 1), w0 = this.retU.uRetW.value;
    const wStep = (RET_LINE_CSS[1] - RET_LINE_CSS[0]) * dt / RET_WIDTH_MS;
    this.retU.uRetW.value = unseen ? wGoal : Math.abs(wGoal - w0) <= wStep ? wGoal : w0 + Math.sign(wGoal - w0) * wStep;
    const dark = lookColours(this.flat.look).dark, wKey = `${w.hne},${w.trichrome},${w.reticulin}`;
    if (this.triDark !== dark || this.triShare !== wKey) {
      const first = this.triDark !== dark;
      this.triDark = dark; this.triShare = wKey;
      const T = triPalette(dark), R = retPalette(), H = hnePalette();
      (u.uTriCyto3!.value as Vector3).set(...mixByStain(w, { hne: H.cyto3, trichrome: T.cyto3, reticulin: R.cyto3 }));
      (u.uTriCyto1!.value as Vector3).set(...mixByStain(w, { hne: H.cyto1, trichrome: T.cyto1, reticulin: R.cyto1 }));
      if (first) {
        (u.uTriLoose!.value as Vector3).set(...T.loose); (u.uTriBase!.value as Vector3).set(...T.collagen); (u.uTriDense!.value as Vector3).set(...T.dense);
        (u.uTriRef!.value as Vector2).set(T.refS, T.refT);
        this.retU.uRetLumen.value.setRGB(...R.lumen, LinearSRGBColorSpace); this.retU.uRetFibre.value.setRGB(...R.fibre, LinearSRGBColorSpace);
      }
      // (the channel's outer share and the canals melt into the plate: the cords' mid colour of each stain, mixed by the stains' shares; a wall's dark line is each stain's own)
      const midOf = (a: readonly number[], b: readonly number[]): [number, number, number] => [0, 1, 2].map((i) => (a[i]! + b[i]!) / 2) as [number, number, number];
      const mid = mixByStain(w, { hne: midOf(H.cyto1, H.cyto3), trichrome: midOf(T.cyto1, T.cyto3), reticulin: midOf(R.cyto1, R.cyto3) });
      const wt = wallTissueRgb(w);
      this.retU.uRetCyto.value.setRGB(...mid, LinearSRGBColorSpace); this.retU.hullCyto.setRGB(...mid, LinearSRGBColorSpace); this.retU.hullWall.setRGB(...wt.vein, LinearSRGBColorSpace);
      this.retU.hullMuscle.setRGB(...wt.muscle, LinearSRGBColorSpace); this.retU.hullFibre.setRGB(...wt.fibre, LinearSRGBColorSpace);
      this.retU.hullDuct.setRGB(...wt.duct, LinearSRGBColorSpace); this.retU.ductNuc.setRGB(...wt.nucleus, LinearSRGBColorSpace);
    }
    return this.stainShown !== goal || this.triK !== (goal ? 1 : 0) || this.retU.uRetW.value !== wGoal || (goal !== null && this.strandStain !== goal);
  }
  private triK = 0;
  private triShare = '';
  private triDark: boolean | null = null;
  /** The stain shown now (stain.ts) and the one the strands' right half is painted in (the first painting: the Trichrome's). */
  private stainShown: StainKind | null = null;
  private strandStain: StainKind = 'trichrome';
  /** The Reticulin's uniforms, shared by every vessel of the Lobule (cel3d.ts MICRO_FS uRet). */
  private readonly retU: RetUniforms = retUniforms();
  /** The growth of the septa, the portal tracts and the vein's wall, eased at a fixed rate on the clock towards what the model asks (growth.ts): the collagen layer shows more or less, nothing is painted. True while any is moving. */
  private stepGrow(dtS: number, unseen: boolean): boolean {
    const goal = growGoal(this.flat.goalState), u = this.marksMat.uniforms.uP!.value as Vector3;
    let moving = false;
    for (let i = 0; i < 3; i++) { this.grow[i] = unseen ? goal[i]! : easeGrow(this.grow[i]!, goal[i]!, dtS); if (this.grow[i] !== goal[i]) moving = true; }
    u.set(this.grow[0]!, this.grow[1]!, this.grow[2]!);
    const sG = septaG(this.grow[0]!);
    this.marksMat.uniforms.uSG!.value = sG; this.marksMat.uniforms.uTG!.value = tractRingG(this.grow[1]!, sG); this.marksMat.uniforms.uVG!.value = veinRingG(this.grow[2]!, sG);
    // (the normal stroma under a stain is a place, not this growth: trichrome.ts STROMA_GLSL, at the stain's eased amount every part reads)
    this.retU.behind.uStroma.value = triEase(this.triK);
    // (the neighbour field cleared a dark disc at each corner where the painter's collagen had grown; the strands replace that collagen and fade to nothing over the
    //  field, so the clear showed as a dark, ragged halo round the tract, cut off at the plate (owner, 1 Dec, Schistosomiasis): with the strands nothing is cleared)
    this.flat.field.setHome(this.marksMat.uniforms.uStrK!.value > 0.5 ? 0 : this.grow[1]!);
    return moving;
  }
  /** The plate the model's goal wants: its key, and what the worker is asked to paint (one place for the first ask, `askFirstPlate`, and every frame's). */
  private plateGoal(): { key: string; s: PlateState; zones: boolean; stain: StainKind | null; strandWant: StainKind } {
    const f = this.flat;
    // (the key comes from the goal through ONE quantiser with hysteresis, plate.ts plateQuantizer: a goal sitting on a step of 1/32, as a live model's does, held one key; with none it flipped
    //  between two and the plate was repainted and crossfaded back and forth, Mohammad 22 Nov: "the fibrosis bands around the portal tract are flashing")
    const s: PlateState = tissuePlate(this.plateQ(f.goalState));   // (the tissue plate has none of the collagen that grows: it is repainted for the look, the congestion, the stellate cells and the Disse lining only)
    const zones = f.layers.zones, stain = this.stainShown;
    // (the stain repaints the tissue: a plate of its own, crossfaded in like any other; the strands' right half is repainted when the stain shown needs other colours, `strandWant`)
    const strandWant: StainKind = stain ?? this.strandStain;
    // (the key names the tissue plate alone: the stain it wears and nothing of the strands. It once carried `|s<stain>` while the strands' stain half was still to change, and that
    //  suffix was gone the moment the strands had changed, so the plate just laid in no longer matched the goal's key and was painted a second time, the same picture, 5 Dec ?perf)
    const key = `${plateKey(s, f.look)}|${zones ? 'z' : ''}${stainSuffix(stain)}`;
    return { key, s, zones, stain, strandWant };
  }
  /** Asks the worker for the plate the goal wants, once (a plate already asked, on its way or on screen is not asked again). */
  private askPlate(g: ReturnType<Lobule3D['plateGoal']>): void {
    const f = this.flat, { key, s, zones, stain, strandWant } = g;
    if (key === this.marksKey || !this.plates.available || key === this.askedKey || this.plateReady) return;
    this.askedKey = key;
    const look = f.look;
    // (the strands are painted for a look, and again when the stain's half changes; their times once)
    const strands = !this.strNow || this.strLook !== look || strandWant !== this.strandStain, times = !this.strTimes, lines = !this.lines;
    markSwitch('asked');
    // (a stain painted ahead while the Lobule rested is laid in as if the worker had just answered; a picture painted for another state is closed)
    const base = aheadBase(plateKey(s, look), zones);
    // (the next slide's plate, painted ahead too, stays: nextBase)
    noteDropped(this.ahead.dropStale(...this.keepBases(base)));
    const akey = aheadKey(base, zones, stain, strandWant);
    // (?perf says why a switch found nothing painted: nothing kept, the worker still painting it, kept without the strands it now needs, or no stain at all)
    if (times || lines) whySwitch('first plate not all in');
    else if (!this.ahead.has(akey)) whySwitch(!stain ? 'no stain' : this.aheadNow === stain ? 'still being painted ahead' : 'not painted ahead yet');
    else if (strands && !this.ahead.hasStrands(akey)) whySwitch('kept without the strands it now needs');
    const kept = !times && !lines ? this.ahead.take(akey) : null;
    if (kept && !(strands && !kept.strands)) {
      if (!strands) kept.strands?.close();
      this.plateReady = { key, bmp: kept.bmp, look, strands: strands ? kept.strands : null, strandStain: strandWant, tissue: { s: quant(s), zones, stain }, times: null };
      this.crossT = 0;
      markSwitch('painted', true);
      return;
    }
    if (kept) { kept.bmp.close(); kept.strands?.close(); }
    const ask = { look, s: quant(s), zones, stain, strands, strandStain: strandWant, skip: 2, cvR: DISC_R.cv, times, lines, levels: true };
    const answer = (bmp: PlatePic | null, extra?: PlateExtra): void => {
      if (extra?.lines) this.installLines(extra.lines);
      const first = !this.plateWas;
      // (no worker after all: the next step paints here)
      if (!bmp) { if (extra?.strandTimes) this.installStrandTimes(extra.strandTimes); this.askedKey = ''; if (first) this.onPlateIn?.(); return; }
      // (the times are painted once: a plate no longer wanted still lays them, as before)
      if (this.askedKey !== key) { if (extra?.strandTimes) this.installStrandTimes(extra.strandTimes); bmp.close(); extra?.strands?.close(); return; }
      markSwitch('painted');
      this.plateReady = { key, bmp, look, strands: extra?.strands ?? null, strandStain: strandWant, tissue: { s: quant(s), zones, stain }, times: extra?.strandTimes ?? null };
      this.crossT = 0;
      if (first) this.onPlateIn?.();
    };
    // (the stain asked for is the one the worker is painting ahead right now: that painting is the answer, not a second one behind it; its strands, when the plate needs none, are let go)
    const adopted = !times && !lines && this.plates.adopt(ask, (bmp, extra) => {
      if (!strands) extra?.strands?.close();
      answer(bmp, strands || !extra ? extra : { ...extra, strands: undefined });
    });
    if (adopted) this.aheadNow = null;
    else this.plates.ask(ask, answer);
  }
  /** Asks for the next stain to be painted ahead a moment after the Lobule is at rest (a timer holds no frames); each answer asks for the one after. */
  private scheduleAhead(delayMs?: number): void {
    this.prepField();
    if (this.aheadTimer !== null || this.disposed || !this.plates.available || atOnce) return;
    // (the rest is a person's: REAL time. In page time the snapshot's 100x clock started a stain with its 4096 px strands 3 ms after each lobule slide landed, and the next slide's own
    //  plate waited behind it in the one worker, 750 ms on his Mac, his 12 Dec 70e26d70 run: Ascites 6, Stiffness 4)
    this.aheadTimer = clock.afterReal(() => { this.aheadTimer = null; this.paintAhead(); }, delayMs ?? aheadAfterMs, 'stain-ahead');
  }
  /** Paints one more stain ahead, in the worker, when nothing else wants it: the Lobule is on screen and still, its plate and times and lines are in, nothing is on its way, and the
   *  model has not moved (a stale picture is never kept). A phone keeps two, anything else all three (aheadCap). */
  private paintAhead(): void {
    // (landed at once, the snapshot: nobody clicks a stain, and a stain painted ahead would hold the worker from the next slide's own plate)
    if (atOnce) return;
    if (this.disposed || !this.group.visible || !this.plateWas || this.marksKey === '' || this.plateReady || this.crossing || !this.strTimes || !this.lines || this.plates.aheadBusy) return;
    if (this.askedKey !== '' && this.askedKey !== this.marksKey) return;
    if (clock.moving > 0) { this.scheduleAhead(); return; }
    const g = this.plateGoal();
    if (g.key !== this.marksKey) return;
    const look = this.flat.look, base = aheadBase(plateKey(g.s, look), g.zones);
    const next = this.nextWant(base);
    noteDropped(this.ahead.dropStale(...this.keepBases(base)));
    // (no window: node, where a desktop's size stands in)
    const vw = typeof innerWidth === 'number' ? innerWidth : 1280, vh = typeof innerHeight === 'number' ? innerHeight : 800;
    const cap = aheadCap(isPhone(deviceClass(vw, vh)), typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory);
    // (every stain is painted ahead WITH its strands, whatever the strands on screen wear now: a picture kept is then right for any click. Mac ?perf at a6b0d498: the Trichrome was
    //  kept without them while the strands wore its stain, the H&E switch then changed the strands, and the Trichrome click found a picture it could not use and waited 450 ms.
    //  The strands are let go when a click does not need them, askPlate)
    // (the next slide's plate comes first, when it has a patient of its own: it is the one the learner asks for next. It is one of the pictures kept, so the stains painted ahead are one fewer)
    if (next && !(next.h.stain ? this.ahead.hasStrands(next.akey) : this.ahead.has(next.akey))) { this.paintNext(next); return; }
    const want = stainsAhead(g.stain, Math.max(0, cap - (next ? 1 : 0))).find((x) => !this.ahead.hasStrands(aheadKey(base, g.zones, x, x)));
    if (!want) return;
    const strands = true, t0 = clock.now();
    this.aheadNow = want;
    const started = this.plates.prefetch({ look, s: quant(g.s), zones: g.zones, stain: want, strands, strandStain: want, skip: 2, cvR: DISC_R.cv, levels: true }, (bmp, extra?: PlateExtra) => {
      this.aheadNow = null;
      if (!bmp) { extra?.strands?.close(); return; }
      const ms = clock.now() - t0;
      noteAhead(want, ms, !!extra?.strands);
      // (the state moved on while it was painted: it is of no use)
      const cur = this.plateGoal();
      if (this.disposed || aheadBase(plateKey(cur.s, look), cur.zones) !== base) { bmp.close(); extra?.strands?.close(); return; }
      const entry: AheadEntry = { key: aheadKey(base, g.zones, want, want), stain: want, bmp, strands: extra?.strands ?? null, ms };
      this.ahead.put(entry);
      // (the next soon: it is the same rest, and a click may be near; the long wait is only before the first)
      this.scheduleAhead(AHEAD_GAP_MS);
    });
    // (not started: the worker is busy with an earlier one or has none; the answer, or the next rest, asks again)
    if (!started) this.aheadNow = null;
  }
  /** What the talk says the next slide's Lobule will ask for (next-plate.ts), as a picture to keep: its tissue state's base, its key, and the stain its strands are painted in.
   *  Null when there is none or it is the tissue state shown (`base`): the stains of that state are painted ahead as always. */
  private nextWant(base: string): NextWant | null {
    const h = nextPlate();
    if (!h) return null;
    const nbase = aheadBase(plateKey(h.s, this.flat.look), h.zones);
    if (nbase === base) return null;
    const strandStain = h.stain ?? this.strandStain;
    return { h, base: nbase, akey: aheadKey(nbase, h.zones, h.stain, strandStain), strandStain };
  }
  /** The tissue states whose pictures are kept: the one shown, and the next slide's. */
  private keepBases(base: string): string[] { const n = this.nextWant(base); return n ? [base, n.base] : [base]; }
  /** Paints the next slide's plate in the worker, with its strands when it wears a stain (the same ask the slide makes when it lands, so the answer is the plate it would wait for). */
  private paintNext(n: NextWant): void {
    const { h } = n, look = this.flat.look, t0 = clock.now(), strands = h.stain !== null;
    this.aheadNow = h.stain;
    const ask = { look, s: quant(h.s), zones: h.zones, stain: h.stain, strands, strandStain: n.strandStain, skip: 2, cvR: DISC_R.cv, levels: true };
    const started = this.plates.prefetch(ask, (bmp, extra?: PlateExtra) => {
      this.aheadNow = null;
      if (!bmp) { extra?.strands?.close(); return; }
      const ms = clock.now() - t0;
      noteAhead(h.stain, ms, !!extra?.strands, true);
      // (the talk moved on, or the Lobule did: the picture is kept only while it is still the next slide's, or one more stain of the state shown)
      const cur = this.plateGoal(), curBase = aheadBase(plateKey(cur.s, look), cur.zones);
      const fits = this.nextWant(curBase)?.akey === n.akey || (curBase === n.base && cur.stain !== h.stain);
      if (this.disposed || !fits) { bmp.close(); extra?.strands?.close(); return; }
      this.ahead.put({ key: n.akey, stain: h.stain, bmp, strands: extra?.strands ?? null, ms });
      this.scheduleAhead(AHEAD_GAP_MS);
    });
    if (!started) this.aheadNow = null;
  }
  /**
   * The first plate is asked of the worker as soon as the views are built and snapped to the model, not at the end of the priming.
   * iPhone ?perf at 7c785a55: "micro primed" came at 36.6 s while the priming's own steps were 2.1 s of work, because the plate (20 s or more of the worker's
   * time on a phone) was asked only by the last steps, behind the weld plan, the vessels, the tiles and the ink.
   * The worker paints beside them. A goal that moves meanwhile is a new key, asked as always.
   */
  askFirstPlate(): void { this.flat.primeField?.(); this.hep?.setKind(this.nrhKind()); this.hep?.start(); if (!this.plateWas) this.askPlate(this.plateGoal()); }
  private stepPlates(unseen: boolean, dt: number): boolean {
    const f = this.flat, g = this.plateGoal(), { key, s } = g;
    // A new state is painted ONCE, for where the model is going, in a worker (the 2048 px repaint is 100 to 300 ms on a phone: never on this thread), and the new plate crossfades over the old when it arrives.
    // The FIRST plate too: it brings the collagen, the strands and both sets of arrival times, 10 s of CPU on a laptop and 20 s or more on a phone, which froze the page about 7 s after
    // every load when the priming painted it here (Mohammad, 1 Dec: "it gets stuck for 20-25 seconds"). Only a page with no worker paints here (the old plate dips while the new is painted).
    if (key !== this.marksKey && this.plates.available) {
      // (a plate already crossfading in is finished first, never dropped half way: its fade froze at the middle, the next plate then began from 0 on the old plate's texture, and the stale plate
      //  was kept as the front one under the new key)
      this.askPlate(g);
    } else if (key !== this.marksKey) {
      if (this.marksKey !== '' && !unseen && this.marksFade > 0) { this.marksFade = Math.max(0, this.marksFade - dt / MARKS_DIP_MS); this.marksMat.uniforms.opacity!.value = this.marksFade; return true; }
      this.paintMarks(key, s);
    }
    const rd = this.plateReady;
    if (rd) {
      if (this.crossT === 0 && !this.crossing) {
        if (!rd.tex) {
          const plate = this.newPlateTexture('lobule plate', rd.bmp);
          const strands = rd.strands ? this.newPlateTexture('lobule strands', rd.strands) : null;
          // (on screen, the new pictures go to the GPU a band a frame before the plate crosses over: sent whole by the first frame that drew them, a 2048 px plate and 4096 x 2048
          //  strands held that frame for 80 ms and more on a phone. Unseen (the priming), the idle slot's uploader sends them, and the plate is laid at once as before)
          // (the strands' arrival times too: a 2048 px picture laid straight into the shader was sent whole by the next frame that drew the Lobule, iPhone ?perf at c54bbe78, a 186 ms
          //  frame with 7 new textures, on coming back to the Lobule after its rasters were let go)
          const times = rd.times && !this.strTimes ? this.strandTimesTexture(rd.times) : null;
          if (rd.times && !times) rd.times.close();
          rd.times = null;
          const ahead = [plate, ...(strands ? [strands] : []), ...(times ? [times] : [])];
          const away = unseen || !this.group.visible;
          // (landed at once, the one draw sends them whole)
          rd.tex = { plate, strands, times, up: away || atOnce ? null : sendAhead(ahead) };
          // (laid unseen, the pictures still go up in bands, a few ms of every frame from the next one on, wherever the camera is (stepAway): left to the idle slot, which motion
          //  parks, they were not sent by the first visit, and that first Lobule frame sent all of them whole: 59 ms on a Mac, Mac ?perf at a6b0d498, frame #551)
          if (away) this.sendAway(ahead);
        }
        // (a tapped stain waits on its pictures with nothing else moving: they go up at the page's pace for a frame, not the figure frames' share of bytes)
        const waited = rd.key !== this.marksKey && bareKey(rd.key) === bareKey(this.marksKey);
        if (rd.tex.up) { if (waited ? stepUpload(rd.tex.up, undefined, RUSH_FRAME_MS, rushPace) : stepUpload(rd.tex.up)) return true; rd.tex.up = null; }
        if (rd.tex.times) { this.strTimes = rd.tex.times; rd.tex.times = null; this.syncColl(); }
        const t = this.texSpare = rd.tex.plate;
        this.marksMat.uniforms.mapB!.value = t; this.crossing = true;
        markSwitch('fading');
        if (rd.tex.strands) {
          const st = rd.tex.strands;
          // (only the stain's half changed, the look the same, and no stain on screen: laid at once, nothing on screen moves; with a stain on screen they cross with the plate, stepStain)
          if (this.strNow && rd.look === this.strLook && rd.strandStain !== this.strandStain && this.triK === 0) { this.retire(this.strNow); this.strNow = st; this.strandStain = rd.strandStain; }
          else { this.retire(this.strNext); this.strNext = st; }
        }
        this.syncColl();
      }
      // (a plate that only changes the stain crosses over the stain's own time, so the tissue goes with the cells and the collagen)
      const stainOnly = rd.key !== this.marksKey && bareKey(rd.key) === bareKey(this.marksKey), ms = stainOnly ? TRI_EASE_MS : PLATE_CROSS_MS;
      // (the first plate laid in the priming, the Lobule not drawn: at once, as the page's own first painting always was)
      this.crossT = unseen || atOnce || (this.marksKey === '' && !this.group.visible) ? 1 : Math.min(1, this.crossT + dt / ms);
      // (a plate that only changes the stain crosses on the stain's own curve, the pill's; any other plate on its smoothstep)
      const e = stainOnly ? triEase(this.crossT) : this.crossT * this.crossT * (3 - 2 * this.crossT);
      this.marksMat.uniforms.mixB!.value = e;
      this.syncLines();
      if (this.crossT >= 1) {
        // the new plate is the front one; the old one's texture (22 MB with its mips) is let go: a spare is made only while a plate crosses in (GFX-04)
        const t = this.marksMat.uniforms.mapB!.value as Texture, was = this.texFront;
        this.marksMat.uniforms.map!.value = t; this.texFront = t; this.texSpare = null;
        this.marksMat.uniforms.mapB!.value = this.blankColl; this.marksMat.uniforms.mixB!.value = 0; this.crossing = false;
        this.retire(was);
        // (the old look's strands are retired here: kept for the next picture, `retire`)
        if (this.strNext) { this.retire(this.strNow); this.strNow = this.strNext; this.strNext = null; this.strandStain = rd.strandStain; }
        this.strLook = rd.look;
        this.syncColl();
        this.marksKey = rd.key; this.plateWas = true; this.plateParams = rd.tissue; this.plateReady = null; this.crossT = 0;
        markSwitch('done');
        return key !== rd.key;   // (the goal moved on while it faded in: the next plate is asked next frame)
      }
      return true;
    }
    if (key !== this.marksKey && this.askedKey === key) return true;   // (the worker is painting)
    if (this.marksFade < 1) {
      this.marksFade = unseen || atOnce ? 1 : Math.min(1, this.marksFade + dt / (MARKS_DIP_MS * 2));
      this.marksMat.uniforms.opacity!.value = this.marksFade; return this.marksFade < 1;
    }
    // (at rest: the other stains are painted ahead, stain-ahead.ts)
    this.scheduleAhead();
    return false;
  }
  /** The upload of pictures laid while the Lobule was not drawn (stepPlates), stepped by `stepAway` every frame; null when there is none. */
  private awayUp: TextureUploader | null = null;
  /** One frame's share of that upload, wherever the camera is (parts/frame.ts calls it each frame the micro parts are live). True while more is to send. */
  stepAway(): boolean {
    if (!this.awayUp) return false;
    if (stepUpload(this.awayUp)) return true;
    this.awayUp = null; this.hepUp = false;
    return false;
  }
  /**
   * The cell plate's pictures, once it stands, go to the GPU ahead, in bands, from the next frame on, wherever the camera is: sent whole, the map grid and the distance field were
   * 17 MB in the Lobule's first frame, 124 ms on an iPhone (?perf at 1286beef, frame #710). Shown before they are all in, the cells wait over the tiles (`hepSending`).
   */
  private hepSent = false;
  private sendHep(): void { if (this.hepSent || !this.hep?.ready) return; this.hepSent = true; this.hepUp = this.sendAway(this.hep.pictures); }
  /** Whether the cell plate's pictures were added to the upload (stepAway); `hepSending` while it still runs: the cells are not faded in over the tiles before. */
  private hepUp = false;
  private get hepSending(): boolean { return this.hepUp && this.awayUp !== null; }
  /** Adds pictures to the upload stepped by `stepAway` (a new one when there is none); true when any is to be sent (false in node: no renderer, the first draw sends them). */
  private sendAway(ts: readonly Texture[]): boolean {
    if (this.awayUp) { for (const t of ts) this.awayUp.addTexture(t); return true; }
    this.awayUp = sendAhead(ts);
    return this.awayUp !== null;
  }
  /** The lobule is out of sight: once it has been for LOBULE_RELEASE_MS its rasters are let go (GFX-04). Idle timers hold no frames, so a view left standing still releases too. */
  private awayFromView(): void {
    if (this.awayTimer || !this.plates.available) return;
    // (in REAL time: the release is the GPU's memory held while nobody looks, which a sped clock does not shorten. In page time the snapshot's 100x clock let the rasters go 450 ms
    //  after a lobule slide, and every next lobule slide waited 4 to 8 s for the worker to paint the first plate again, 12 Dec NCPH run 53)
    this.awayTimer = clock.afterReal(() => { this.awayTimer = null; this.releaseRasters(); }, LOBULE_RELEASE_MS, 'lobule-release');
  }
  /** Let the lobule's rasters go: the plate, the strands, their times, the zoom window and the cells' textures (about 101 MB at the fit).
   *  Shown again, the worker paints them as for the first plate (a plate still on its way is dropped when it lands). */
  releaseRasters(): void {
    if (!this.plates.available || this.group.visible) return;
    const u = this.marksMat.uniforms;
    this.askedKey = '';
    // (the stains painted ahead go with the rest: about 50 MB each held)
    this.ahead.clear(); if (this.aheadTimer !== null) { clock.cancel(this.aheadTimer); this.aheadTimer = null; }
    this.awayUp?.dispose(); this.awayUp = null;
    const rd = this.plateReady;
    // (a plate still being sent ahead: its textures, never shown, go with it)
    if (rd) { if (rd.tex && !this.crossing) { rd.tex.up?.dispose(); rd.tex.plate.dispose(); rd.tex.strands?.dispose(); } rd.bmp.close(); rd.strands?.close(); this.plateReady = null; }
    if (rd) { this.letGo(rd.tex?.times ?? null); rd.times?.close(); }
    this.letGo(this.texFront); this.letGo(this.texSpare); this.texFront = this.tex; this.texSpare = null;
    this.letGo(this.strNow); this.letGo(this.strNext); this.letGo(this.strTimes); this.emptyPool();
    this.strNow = this.strNext = this.strTimes = null; this.strLook = ''; this.strandStain = 'trichrome';
    u.map!.value = this.blankColl; u.mapB!.value = this.blankColl; u.mixB!.value = 0;
    this.crossing = false; this.crossT = 0; this.marksKey = ''; this.plateParams = null;
    this.detail?.reset();
    // (the cells' textures too, kept on the CPU and sent again when the cells are next drawn)
    this.hep?.releaseGpu();
    this.syncColl();
    this.releases++;
  }
  /** How many times the rasters were let go (the tests read it). */
  releases = 0;
  /** A plate texture no longer shown: its GPU memory goes, and the bitmap it was made from is closed (the page's own canvas texture is only unloaded: the canvas stays for a page with no worker). */
  private letGo(t: Texture | null): void {
    if (!t) return;
    t.dispose();
    const img = t.image as { close?: () => void } | null;
    if (t !== this.tex && img && typeof img.close === 'function') { img.close(); t.image = null; t.mipmaps = []; }
  }
  /** The strands' arrival times (strands.ts), once: no mips, a linear filter (as the collagen's own times). */
  private installStrandTimes(img: Pic | HTMLCanvasElement): void {
    if (this.strTimes) { if ('close' in img) img.close(); return; }
    this.strTimes = this.strandTimesTexture(img); this.syncColl();
  }
  private strandTimesTexture(img: Pic | HTMLCanvasElement): Texture {
    const isCanvas = typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement;
    // (the worker's times are bytes, already in the GPU's row order: a DataTexture, sent in bands like the plate, materials/warm.ts)
    const bytes = !isCanvas && hasBytes(img as Pic), t = isCanvas ? new CanvasTexture(img) : bytes ? bytesTexture(img as Pic) : new Texture(img);
    if (bytes) layIn(t, img as Pic);
    t.name = 'lobule strand times'; t.flipY = isCanvas; t.generateMipmaps = false; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true;
    return t;
  }
  /**
   * Retired plate and strand textures, one each, their GPU storage kept (GFX-04 let them go: the next plate's room, texStorage2D 4096 x 2048 with its levels, made again each time).
   */
  private readonly pool = new Map<string, Texture>();
  /**
   * A plate or strands texture no longer shown: its picture is closed but its GPU storage stays, for the next picture of the same size and kind. Three allocates only for a source it has not
   * sent before (WebGLTextures allocateMemory), so a new picture laid in the same texture is sent by bands into the room that is there and the room costs nothing. About 65 MB held
   * while the Lobule is up (his 4 Dec "do all 3", overriding the 3 Dec room decision); `releaseRasters` lets them go with the rest. A texture whose picture is not one to close goes as before.
   */
  private retire(t: Texture | null): void {
    if (!t) return;
    const img = t.image as Pic | null;
    if (t === this.tex || !img || typeof img.close !== 'function' || (t.name !== 'lobule plate' && t.name !== 'lobule strands')) { this.letGo(t); return; }
    const was = this.pool.get(t.name);
    if (was && was !== t) this.letGo(was);
    t.userData.room = roomOf(img);
    img.close(); t.image = null; t.mipmaps = [];
    this.pool.set(t.name, t);
  }
  private emptyPool(): void { for (const t of this.pool.values()) t.dispose(); this.pool.clear(); }
  /** The texture a plate or strands picture is laid in, and the picture laid in it: a kept one of the same size and kind when there is one (its GPU room is there), else a new one. */
  private newPlateTexture(name: string, pic?: Pic): Texture {
    const kept = this.pool.get(name);
    let t: Texture;
    if (kept && pic && kept.userData.room === roomOf(pic)) { this.pool.delete(name); t = kept; }
    else if (pic && hasBytes(pic)) t = bytesTexture(pic);
    else { t = new Texture(); t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; }
    t.name = name; t.flipY = false; t.premultiplyAlpha = false; t.magFilter = LinearFilter; t.anisotropy = 4;
    if (pic) layIn(t, pic);
    return t;
  }
  private paintMarks(key: string, s: PlateState): void {
    const f = this.flat, zones = f.layers.zones, stain = this.stainShown;
    this.marksKey = key; this.plateWas = true; this.plateParams = null;
    this.paints++;
    if (!this.canvas || !this.tex) return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const L = lookColours(f.look);
    useTokens((name: string, a?: number | string) => L.tk(name, a));
    const q = (x: number) => Math.round(clamp(x, 0, 1) * 32) / 32;
    const input = { ...plateInput(this.shape, this.sins, DISC_R.cv, { congU: q(s.congU), septU: 0, fibSin: q(s.fibSin), act: q(s.act), fibPre: 0, fibPost: 0 }, f.look, stain), zonesOn: zones };
    const B = PLATE_BOX * PLATE_S, n = PLATE_PX, sc = n / (2 * B);
    paintPlateWorld(skipFirstFills(ctx, 2), n, sc, -B, -B, input);
    this.tex.needsUpdate = true;
    // the strands, once per look (never for a change of fibrosis) or when the stain's half changes, and their arrival times, once
    if (this.strLook !== f.look || (stain ?? this.strandStain) !== this.strandStain) this.paintStrandsHere(L, B, sc, stain ?? this.strandStain);
    if (!this.strTimes) {
      const tv = defaultCanvas(PLATE_PX), tctx = tv?.getContext('2d');
      if (tv && tctx) { paintStrandTimes(tctx, PLATE_PX, sc, B, this.shape, DISC_R.cv * PLATE_S); this.installStrandTimes(tv); }
      this.installLines((m) => m.packStrandLines(strandLines(this.shape, PLATE_PX, sc, B, DISC_R.cv * PLATE_S)));
    }
  }

  /** The strands on the page (no worker): the look's colours left, the stain's right. */
  private paintStrandsHere(L: ReturnType<typeof lookColours>, B: number, sc: number, kind: StainKind): void {
    const sv = defaultCanvas(PLATE_PX), sctx = sv ? (sv.width = PLATE_PX * 2, sv.getContext('2d')) : null;
    if (!sv || !sctx) return;
    paintStrands(sctx, PLATE_PX, sc, B, this.shape, DISC_R.cv * PLATE_S, L.dark, kind);
    const st = new CanvasTexture(sv); st.name = 'lobule strands';
    st.flipY = true; st.premultiplyAlpha = true; st.generateMipmaps = true; st.minFilter = LinearMipmapLinearFilter; st.magFilter = LinearFilter;
    this.letGo(this.strNow); this.strNow = st; this.letGo(this.strNext); this.strNext = null; this.strandStain = kind; this.strLook = this.flat.look; this.syncColl();
  }
  /** The plate shader's strand samplers: the look on screen, the one crossfading in (the same when none is), and the arrival times. */
  private syncColl(): void {
    const u = this.marksMat.uniforms;
    u.uStr!.value = this.strNow ?? this.blankColl; u.uStrB!.value = this.strNext ?? this.strNow ?? this.blankColl; u.uStrT!.value = this.strTimes ?? this.blankColl;
    this.syncLines();
  }
  /** The thin lines' colours: the look's and the stain's fibre of the strands on screen, mixed toward the ones crossing in as that plate fades in (the raster's own halves, mixed by the same mixB). */
  private syncLines(): void {
    const m = this.lines, mat = this.lineMat; if (!m || !mat) return;
    // (in the lobule's group while the strands are on screen, out of it when they are let go)
    if (this.strNow) { if (!m.parent) this.group.add(m); } else m.removeFromParent();
    const f = this.flat, rd = this.plateReady, u = mat.uniforms;
    const col = (look: string, stain: StainKind): ReturnType<typeof lineColours> => {
      const key = `${look}|${stain}`; let c = this.lineCols.get(key);
      if (!c) { c = lineColours(lookColours(look as LookId).dark, stain); this.lineCols.set(key, c); }
      return c;
    };
    const a = col(this.strLook || f.look, this.strandStain), b = rd && this.strNext ? col(rd.look, rd.strandStain) : a, k = rd && this.strNext ? (this.marksMat.uniforms.mixB!.value as number) : 0;
    const mixTo = (v: { value: unknown }, x: number[], y: number[]): void => { (v.value as Vector3).set(x[0]! + (y[0]! - x[0]!) * k, x[1]! + (y[1]! - x[1]!) * k, x[2]! + (y[2]! - x[2]!) * k); };
    mixTo(u.uLineL!, a.look, b.look); mixTo(u.uLineS!, a.stain, b.stain); mixTo(u.uRimInk!, a.rimInk, b.rimInk);
    u.uRim!.value = a.rim + (b.rim - a.rim) * k;
  }
  /** The thin lines arrived (the worker's, or worked out here on a page with none): the geometry and material are made once, in a part of their own (the first picture does not draw them). */
  private installLines(b: LineBuffers | ((m: typeof import('../lobule/strand-lines.ts')) => LineBuffers)): void {
    if (this.lines || this.linesAsked) return;
    this.linesAsked = true;
    void import('../lobule/strand-lines.ts').then((m) => {
      const side = 2 * PLATE_BOX * LOBULE_R, u = this.marksMat.uniforms;
      // (the thin lines share the plate's dissolve, dip, stain amount and septa stage: the same objects)
      const shared = { fade: this.fade, opacity: u.opacity!, uTri: u.uTri!, uSG: u.uSG!, uWarp: u.uWarp!, clip: this.flat.clip };
      const mat = m.lineMaterial(shared, side, PLATE_PX), g = m.lineGeometry(typeof b === 'function' ? b(m) : b);
      // (the plate's own sphere: the geometry's points are plate px, not the scene's units)
      g.boundingSphere = new Sphere(new Vector3(), side);
      const mesh = new Mesh(g, mat);
      mesh.position.z = LZ.marks + 0.0003; mesh.name = 'lobule3d/strand-lines'; mesh.renderOrder = ORDER.lobuleLines;
      this.lineMat = mat; this.lines = mesh; this.syncLines();
      this.askFrame('strand-lines'); this.onLines?.(mesh);
    });
  }
  /** The thin lines' least width, once a frame: MIN_HALF_PX device px each side, in the plate's local units at the camera's distance (one projected step along the plate's x). */
  stepLines(camera: Camera, camW: number): void {
    const m = this.lines, mat = this.lineMat; if (!m || !mat || !m.parent) return;
    const side = 2 * PLATE_BOX * LOBULE_R, a = LINE_A.set(0, 0, 0), b = LINE_B.set(0.01 * side, 0, 0);
    this.marks.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    a.applyMatrix4(this.marks.matrixWorld).project(camera); b.applyMatrix4(this.marks.matrixWorld).project(camera);
    const aspect = (camera as { aspect?: number }).aspect ?? 1, devW = camW * MICRO_DPR.value;
    const px = Math.hypot((b.x - a.x) * devW / 2, (b.y - a.y) * devW / 2 / aspect) / (0.01 * side);
    mat.uniforms.uMinHalf!.value = px > 1e-6 ? LINE_MIN_HALF_PX / px : 0;
  }
  /** The strands' detail window (strand-detail.ts), one frame, after `update`: once the camera rests on a zoomed view, the strands on screen are painted again for it and laid over the plate's
   *  own picture, so a septum is as sharp at the triad's zoom as at the fit. It is let go while the plate changes (a look, a stain, a crossfade). True while it fades or waits for the camera to rest. */
  stepDetail(camera: Camera, camMoving: boolean, camW: number): boolean {
    const f = this.flat, u = this.marksMat.uniforms, tri = u.uTri!.value as number;
    const half = tri >= 0.5 ? 'stain' : 'look', stain = this.strandStain;
    // (calm: the lobule shown and nothing of the plate changing; the half it would hold is the one on screen, in its settled state)
    // (the fine fibres leave WITH the change: at the click of a stain that is still being painted the screen wears the old stain whole, so its window stays until the new plate arrives and crosses,
    //  where it fades on the stain's own time. A window that left at the click went a paint before the rest of the picture.)
    const shown = this.on && f.isVisible && this.group.visible;
    const calm = shown && this.marksKey !== '' && !this.crossing && !this.plateReady && !this.strNext && (u.mixB!.value as number) === 0
      && (tri <= 0.001 || tri >= 0.999) && (u.uStrK!.value as number) > 0.5;
    const rd = this.plateReady, goal = stainGoal(f.layers);
    // (what a plate that has come brings: its window is painted while it crosses)
    const ahead = rd ? { plateKey: rd.key, half: (goal ? 'stain' : 'look') as 'stain' | 'look', stain: rd.strandStain, tissue: rd.tissue as DetailTissue | null } : null;
    // (the layer is a part the first picture does not draw: fetched the first time the camera rests on a calm, shown lobule)
    if (!this.detail) {
      if (calm && !this.detailLoading) {
        this.detailLoading = true;
        void import('../lobule/strand-detail-layer.ts').then((m) => {
          const mu = this.marksMat.uniforms;
          const under = { uStrD0: mu.uStrD0!, uDet0: mu.uDet0!, mapD0: mu.mapD0!, uDetT0: mu.uDetT0! };
          const top = { uStrD: mu.uStrD!, uDet: mu.uDet!, uDetHalf: mu.uDetHalf!, mapD: mu.mapD!, uDetT: mu.uDetT! };
          this.detail = new m.StrandDetail({ ...top, ...under }, this.blankColl, () => this.askFrame('strand-detail'));
          this.askFrame('strand-detail');
        });
      }
      return false;
    }
    return this.detail.step({
      camera, plate: this.marks, side: 2 * PLATE_BOX * LOBULE_R, devW: camW * MICRO_DPR.value, moving: camMoving, calm, shown, now: clock.now(),
      look: f.look, half, stain, plateKey: this.marksKey, tissue: this.plateParams, ahead, atOnce,
    });
  }
  /** The graphics context came back (Stage.tsx rebuild): the textures went with it; the pictures they were made from are kept, so they are sent again. */
  contextRestored(): void {
    this.detail?.reset();
    for (const t of [this.strNow, this.strNext, this.strTimes]) if (t) t.needsUpdate = true;   // (the strands keep their pictures: sent again)
    this.askedKey = '';
  }

  // ---- the vessels (built once; their widths follow the state through `inflate`, their colours through stepInk) -----------------

  /** The vessels' meshes in one go (what is left of them, when Scene's idle slices have begun). */
  private buildVessels(): void { if (!this.vgen) this.vgen = this.vesselSteps(); while (!this.vgen.next().done); this.vgen = null; this.vesselsBuilt = true; }
  /** The same, one part at a time: each `yield` is a place an idle slice may end. */
  private *vesselSteps(): Generator<void> {
    // (the lymph dew's beads are placed first, a tract a step: they were the constructor's, 11 of its 25 ms cold in node, one background step)
    yield* this.dew.placeSteps();
    const net = this.flat.net, plan = this.weldPlan, pace = new Pacer(), done = this.coloured;   // (a step ends once STEP_WORK of vertices are written and copied: cel3d.ts meshWork)
    this.coloured.length = 0;
    const by = (...k: Course['kind'][]) => net.courses.filter((c) => k.includes(c.kind));
    type Alt = { seg2: Seg; w2: number[]; m: number[] };
    const coloured = function* (part: MicroPart, b: MeshBuilder, seg: Seg | null, w: number[], k: number[], alt?: Alt, ink?: { ac?: number[]; skins?: SkinInk[] }): Generator<void> {
      yield* b.buildSteps(part.geometry, pace);
      done.push({
        part, seg, w: Float32Array.from(w), k: Float32Array.from(k), ...(alt ? { seg2: alt.seg2, w2: Float32Array.from(alt.w2), m: Float32Array.from(alt.m) } : {}),
        ...(ink?.ac ? { ac: Float32Array.from(ink.ac) } : {}), ...(ink?.skins?.length ? { skins: ink.skins } : {}),
      });
    };
    // the welded tubes (lobule/welds.ts): each course's kept stretches, then the skin of every junction whose host it is, written with the same per-vertex numbers the unwelded tubes have
    const kindOf = new Map<string, Course['kind']>(net.courses.map((c) => [`${c.kind}${c.id}`, c.kind]));
    const welded = function* (
      cs: Course[], seg: number, withSwell: boolean, alt: ((rho: number) => number) | null, family: (kind: Course['kind']) => boolean, ownerOf?: (c: Course) => number,
    ): Generator<void, PartData> {
      // (ac, skins: each vertex's place across and the junctions' arms, for the stream lenses)
      const d: PartData = {
        b: new MeshBuilder(), W: [], K: [], ir: [], ac: [], skins: [],
        ...(withSwell ? { sw: [] as number[] } : {}), ...(alt ? { W2: [] as number[], M: [] as number[] } : {}),
      };
      const keys = new Set(cs.map((c) => `${c.kind}${c.id}`));
      const opts = (out: WeldCourseOut): EmitOpts => ({
        R, seg, endHush: END_HUSH_R * out.rad[0]!, ...(withSwell ? { cong: congShare } : {}), ...(alt ? { altW: alt } : {}),
        // (no marks just outside the central vein, where the sinusoids pour into it)
        marksAt: (o, i) => !(withSwell && Math.hypot(o.pts[i]![0], o.pts[i]![1]) / R < DISC_R.cv * 1.6),
      });
      if (ownerOf) d.tr = [];
      const own = new Map(cs.map((c) => [`${c.kind}${c.id}`, c]));
      const owned = (key: string, from: number): void => { if (d.tr) for (let v = from; v < d.b.count; v++) d.tr.push(ownerOf!(own.get(key)!)); };
      for (const c of cs) { const k = `${c.kind}${c.id}`, a = d.b.count; emitCourse(d, plan!.courses.get(k)!, opts(plan!.courses.get(k)!)); owned(k, a); if (pace.due()) yield; }
      for (const sk of plan!.skins) if (keys.has(sk.host)) {
        const a = d.b.count;
        emitSkin(d, sk, plan!.courses, opts(plan!.courses.get(sk.host)!), (key) => family(kindOf.get(key)!)); owned(sk.host, a);
        if (pace.due()) yield;
      }
      return d;
    };
    // each vertex's place across its tube (the stream lenses' lanes: lobule/ink.ts inkAcross), from its normal as a ring has it, on every vertex, the round ends too. `seg` the tube's ring size
    const acrossFor = (AC: number[], b: MeshBuilder, before: number, ringVerts: number, capVerts: number, seg: number, pts: readonly (readonly number[])[]) => {
      const path = pts.map((q) => [q[0]!, q[1]!] as const);
      for (let v = before; v < before + ringVerts; v++) {
        const i = Math.floor((v - before) / seg), a = path[Math.max(0, i - 1)]!, d = path[Math.min(path.length - 1, i + 1)]!;
        let tx = d[0] - a[0], ty = d[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        AC.push(-ty * b.n[v * 3]! + tx * b.n[v * 3 + 1]!);
      }
      // (the round ends' place across, from their normals and the end's direction, as a ring's)
      for (let e = 0; e < 2; e++) {
        const i = e === 0 ? 0 : path.length - 1, a = path[Math.max(0, i - 1)]!, d = path[Math.min(path.length - 1, i + 1)]!;
        let tx = d[0] - a[0], ty = d[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        for (let v = before + ringVerts + e * capVerts; v < before + ringVerts + (e + 1) * capVerts; v++) AC.push(-ty * b.n[v * 3]! + tx * b.n[v * 3 + 1]!);
      }
    };
    type TubesOut = { b: MeshBuilder; W: number[]; K: number[]; caps: Map<Course, number>; IR: number[]; ac: number[] };
    /** Tubes along courses: radius per sample, colour place per sample (w), brightness 1. */
    const tubes = function* (cs: Course[], radius: (c: Course, i: number) => number, w: (c: Course, i: number) => number, z: number | ((c: Course, i: number) => number) = LZ.tube, SEG = TUBE_SEG): Generator<void, TubesOut> {
      const b = new MeshBuilder(), W: number[] = [], K: number[] = [], caps = new Map<Course, number>(), IR: number[] = [], AC: number[] = [];
      for (const c of cs) {
        if (pace.due()) yield;
        const pts = c.pts.map((p, i) => at3(p, typeof z === 'number' ? z : z(c, i)));
        const before = b.count;
        tube(b, pts, (i) => Math.max(1e-4, radius(c, i) * R), [1, 1, 1], SEG, true);
        // (tube() writes the rings in order, then the two caps: the first cap's rings are the first sample's, the last's the last's)
        const ringVerts = c.pts.length * SEG, capVerts = (b.count - before - ringVerts) / 2;
        caps.set(c, capVerts);
        // (each sample's colour place and radius worked out once for its ring, not once a vertex: the same numbers)
        const n = c.pts.length, w0 = w(c, 0), wn = w(c, n - 1);
        for (let i = 0; i < n; i++) { const wi = w(c, i); for (let s = 0; s < SEG; s++) { W.push(wi); K.push(1); } }
        for (let v = 0; v < capVerts; v++) { W.push(w0); K.push(1); }
        for (let v = 0; v < capVerts; v++) { W.push(wn); K.push(1); }
        // (each vertex's own tube radius, the one the ring was written with: the ink's width never outgrows it)
        for (let i = 0; i < n; i++) { const ri = Math.max(1e-4, radius(c, i) * R); for (let s = 0; s < SEG; s++) IR.push(ri); }
        const r0 = Math.max(1e-4, radius(c, 0) * R), rn = Math.max(1e-4, radius(c, n - 1) * R);
        for (let v = 0; v < capVerts; v++) IR.push(r0);
        for (let v = 0; v < capVerts; v++) IR.push(rn);
        flowAux(b, before, pts, ringVerts, capVerts, c.id * 0.137, (i) => (c.kind[0] === 's' || c.kind === 'an') && c.rho[i]! < DISC_R.cv * 1.6, SEG, END_HUSH_R * radius(c, 0) * R);
        acrossFor(AC, b, before, ringVerts, capVerts, SEG, pts);
        meshWork.n += TUBE_EXTRA * (b.count - before);
      }
      return { b, W, K, caps, IR, ac: AC };
    };
    const sinR = (c: Course, i: number) => sinRadius(c.kind as 's0' | 's1' | 's2' | 'an', c.rho[i]!);
    const sinWAt = (c: Course, i: number) => sinW(c.rho[i]!);
    for (const kind of ['s0', 's1', 's2', 'an'] as const) {
      // (a sinusoid ends inside the central vein's mouth: its last samples there are dropped, so it pours over the lip rather than lying across the opening)
      const cs = by(kind).map((c) => trimInside(c, DISC_R.cv * 0.78));
      if (plan) {
        const d = yield* welded(cs, TUBE_SEG, true, () => 0, (k) => k !== 'tw');
        yield* coloured(this.sin[kind], d.b, 'sin', d.W, d.K, { seg2: 'art', w2: d.W2!, m: d.M! }, d);
        this.sin[kind].geometry.setAttribute('swell', new Float32BufferAttribute(d.sw!, 2));
        this.sin[kind].geometry.setAttribute('inkR', new Float32BufferAttribute(d.ir!, 1));
        continue;
      }
      const t = yield* tubes(cs, sinR, sinWAt, OVER_Z);
      yield* coloured(this.sin[kind], t.b, 'sin', t.W, t.K, undefined, t);
      this.sin[kind].geometry.setAttribute('inkR', new Float32BufferAttribute(t.IR, 1));
      // each vertex's radius and its place's share of congestion's widening (cel3d SWELL): the width runs smoothly along every course and through every join (widths.ts congShare)
      const sw: number[] = [];
      for (const c of cs) {
        const n = c.pts.length, at = (i: number) => { const r = sinR(c, i) * R; sw.push(r, r * congShare(c.rho[i]!)); };
        for (let i = 0; i < n; i++) for (let k = 0; k < TUBE_SEG; k++) at(i);
        const cap = t.caps.get(c)!;
        for (let v = 0; v < cap; v++) at(0);
        for (let v = 0; v < cap; v++) at(n - 1);
      }
      this.sin[kind].geometry.setAttribute('swell', new Float32BufferAttribute(sw, 2));
      if (pace.due()) yield;
    }
    // each inlet vertex knows its tube's centre line and tract, and how far along it is from the venule, so the GPU thins the tube about its own axis (cel3d.ts PART_VS_PLACE)
    const inletMark = (c: Course): number => (c.tri ?? 0) + (c.sign === -1 ? 6 : 0);
    const inletAxis = function* (part: MicroPart, b: MeshBuilder, ir: number[], tr: number[]): Generator<void> {
      const T: number[] = [], U: number[] = [], reach: number[] = [0, 0, 0, 0, 0, 0];
      const pv = new Map(by('pv').map((c) => [c.tri ?? 0, c.pts[Math.floor(c.pts.length / 2)]!] as const));
      // (a vertex's mark is its tract, plus 6 for the tube that runs the tract's edge the other way round the hexagon: the neighbour that feeds its far end, inletMark)
      const dist = (v: number): number => { const q = pv.get(tr[v]! % 6); return q ? Math.hypot(b.p[v * 3]! - q[0] * R, b.p[v * 3 + 1]! + q[1] * R) : 0; };
      // (a few copies' worth of work a vertex, counted on the meter so the steps stay about one budget each)
      const VERT_W = 4 * COPY_W;
      for (let v = 0; v < b.count; v++) { reach[tr[v]! % 6] = Math.max(reach[tr[v]! % 6]!, dist(v)); meshWork.n += VERT_W; if (pace.due()) yield; }
      for (let v = 0; v < b.count; v++) {
        const r = ir[v]!, o = tr[v]! % 6, side = tr[v]! >= 6 ? 1 : 0;
        T.push(b.p[v * 3]! - b.n[v * 3]! * r, b.p[v * 3 + 1]! - b.n[v * 3 + 1]! * r, o); U.push(b.p[v * 3 + 2]! - b.n[v * 3 + 2]! * r, Math.min(1, dist(v) / Math.max(reach[o]!, 1e-6)), side);
        meshWork.n += VERT_W; if (pace.due()) yield;
      }
      part.geometry.setAttribute('tract', new Float32BufferAttribute(T, 3)); part.geometry.setAttribute('tractIn', new Float32BufferAttribute(U, 3));
    };
    if (plan) {
      const d = yield* welded(by('in'), TUBE_SEG, false, sinW, (k) => k === 'in', inletMark);
      yield* coloured(this.inlets, d.b, 'in', d.W, d.K, { seg2: 'sin', w2: d.W2!, m: d.M! }, d); this.inlets.geometry.setAttribute('inkR', new Float32BufferAttribute(d.ir!, 1));
      yield* inletAxis(this.inlets, d.b, d.ir!, d.tr!);
    }
    else {
      const dist = (c: Course, i: number) => Math.hypot(c.pts[i]![0] - c.pts[0]![0], c.pts[i]![1] - c.pts[0]![1]);
      const t = yield* tubes(by('in'), (c, i) => inletRadius(i, c.pts.length, dist(c, i)), (c, i) => i / (c.pts.length - 1));
      yield* coloured(this.inlets, t.b, 'in', t.W, t.K, undefined, t); this.inlets.geometry.setAttribute('inkR', new Float32BufferAttribute(t.IR, 1));
      yield* inletAxis(this.inlets, t.b, t.IR, by('in').flatMap((c) => Array<number>(c.pts.length * TUBE_SEG + 2 * t.caps.get(c)!).fill(inletMark(c)))); }
    if (pace.due()) yield;
    if (plan) { const d = yield* welded(by('tw'), TUBE_SEG, false, null, () => false); yield* coloured(this.twigs, d.b, 'art', d.W, d.K, undefined, d); this.twigs.geometry.setAttribute('inkR', new Float32BufferAttribute(d.ir!, 1)); }
    else { const t = yield* tubes(by('tw'), (c, i) => twigR(i / (c.pts.length - 1), RS_N), () => 0, OVER_Z); yield* coloured(this.twigs, t.b, 'art', t.W, t.K, undefined, t); this.twigs.geometry.setAttribute('inkR', new Float32BufferAttribute(t.IR, 1)); }
    if (pace.due()) yield;
    // the terminal lymphatics along the edges
    { const t = yield* tubes(lymphIntoPools(by('lt'), by('lv')), () => LT_R, () => 0, LZ.tube, THIN_SEG); yield* coloured(this.lt, t.b, null, t.W, t.K); this.lt.geometry.setAttribute('inkR', new Float32BufferAttribute(t.IR, 1)); }
    if (pace.due()) yield;
    // the lymph channels (`ly`, geometry.ts: a thin channel beside each sinusoid): a thin lymph tube along the OUTSIDE of its sinusoid, from the limiting plate in, tapering
    // to a thread before the central vein (widths.ts lyTaper); it runs out against the blood, so the course is laid from the vein to the edge. Mohammad 20 Nov 2026: "those lymph vessels should be drawn like on the
    // outside of the blood vessels and taper to nothing closer to 90% of the way to the central vein". They were a flat sleeve centred ON each sinusoid, a third wider than the sinusoid each side: where two sinusoids
    // part at a small angle the two sleeves covered the cleft between them, the broad grey-green wedges. Each vertex keeps its own radius in `swell`, so the layer's fade shrinks every width by its own share (no tube inverts).
    {
      const lym = by('ly').map((c) => ({ ...c, pts: [...c.pts].reverse(), rho: [...c.rho].reverse(), ...(c.free ? { free: [c.free[1], c.free[0]] as [boolean, boolean] } : {}) }));
      const r = (c: Course, i: number) => DUCT_R * lyTaper(c.rho[i]!) * endTaper(c, i);
      // ... and where one passes a blood vessel it goes UNDER it, not through it (Mohammad, 20 Nov 2026: "pass UNDER the sinusoid's blood vessel not through it to connect to their interportal vessels"): the channel's reach
      // from the terminal lymphatic crosses the inlet venule, and nothing else; its depth eases from the beside-the-sinusoid level to LYMPH_UNDER_Z over a few tube widths (lymphCover), so it dives as it nears the vessel, runs
      // wholly beneath it and rises again on the far side, joined to the lymphatic's own axis at its end (no blunt stub standing in the blue)
      const covers: Cover[] = [
        ...by('in').map((c) => ({ pts: c.pts, rad: c.pts.map((q, i) => inletRadius(i, c.pts.length, Math.hypot(q[0] - c.pts[0]![0], q[1] - c.pts[0]![1]))), band: 3 })),
        ...by('lt').map((c) => ({ pts: c.pts, rad: c.pts.map(() => LT_R), band: 3 })),
        ...[...by('s0'), ...by('s1'), ...by('s2')].map((c) => ({ pts: c.pts, rad: c.pts.map((_, i) => sinRadius(c.kind as 's0', c.rho[i]!)), band: 0.4 })),
        // (a cross-link meets the sinusoid's side where its lymph runs: the channel dives under it over a few tube widths rather than stopping at its mouth)
        ...by('an').map((c) => ({ pts: c.pts, rad: c.pts.map((_, i) => sinRadius('an', c.rho[i]!)), band: 2.5 })),
      ];
      const under = new Map<(typeof lym)[number], number[]>();
      for (const c of lym) { under.set(c, lymphCover(c.pts, (i) => r(c, i), covers)); meshWork.n += c.pts.length * covers.length / 4; if (pace.due()) yield; }   // (a course at a time: each tests its samples against every vessel it may pass under)
      const t = yield* tubes(lym, r, () => 0, (c, i) => LYMPH_Z + (LYMPH_UNDER_Z - LYMPH_Z) * under.get(c)![i]!, THIN_SEG), sw: number[] = [], hg: number[] = [];
      for (const c of lym) {
        if (pace.due()) yield;
        // (the tube hugs its sinusoid's wall: each vertex carries the plan direction out from the sinusoid's axis, the wall's radius and the place's share of congestion's widening, so the vertex shader moves it out by the
        //  wall's own growth, cel3d HUG: a swollen sinusoid takes its lymph with it instead of covering it)
        const sib = net.courses[c.sib!]!, hug = c.pts.map((q) => {
          let bd = Infinity, fx = q[0], fy = q[1], rho = c.rho[0]!;
          for (let j = 0; j + 1 < sib.pts.length; j++) {
            const a = sib.pts[j]!, e = sib.pts[j + 1]!, bx = e[0] - a[0], by2 = e[1] - a[1], bb = bx * bx + by2 * by2, u = bb ? Math.min(1, Math.max(0, ((q[0] - a[0]) * bx + (q[1] - a[1]) * by2) / bb)) : 0, x = a[0] + bx * u, y = a[1] + by2 * u, d = Math.hypot(q[0] - x, q[1] - y);
            if (d < bd) { bd = d; fx = x; fy = y; rho = sib.rho[j]! + (sib.rho[j + 1]! - sib.rho[j]!) * u; }
          }
          const l = Math.hypot(q[0] - fx, q[1] - fy) || 1;
          // (a stretch that does not stand against its sinusoid, the reach across the inlet to the terminal lymphatic, does not move with it)
          return [(q[0] - fx) / l, -(q[1] - fy) / l, bd < sinRadius(sib.kind as 's0', rho) + 3 * DUCT_R ? sinRadius(sib.kind as 's0', rho) * R : 0, congShare(rho)] as const;
        });
        // (each sample against each of its sinusoid's segments, then its ring's vertices: metered as such, so a step ends between channels in time. 11 Dec: a step here was 8 to 9 ms in node)
        meshWork.n += c.pts.length * (3 + sib.pts.length / 4);
        // (a sample's radius worked out once for its ring, its hug written in place: the same numbers)
        const n = c.pts.length, rad = c.pts.map((_, i) => Math.max(1e-4, r(c, i) * R));
        const at = (i: number) => { const h = hug[i]!; sw.push(rad[i]!, 0); hg.push(h[0], h[1], h[2], h[3]); };
        for (let i = 0; i < n; i++) for (let k = 0; k < THIN_SEG; k++) at(i);
        const cap = t.caps.get(c)!;
        for (let v = 0; v < cap; v++) at(0);
        for (let v = 0; v < cap; v++) at(n - 1);
        meshWork.n += TUBE_EXTRA * (n * THIN_SEG + 2 * cap);
      }
      yield* coloured(this.duct, t.b, null, t.W, t.K); this.duct.geometry.setAttribute('swell', new Float32BufferAttribute(sw, 2)); this.duct.geometry.setAttribute('inkR', new Float32BufferAttribute(t.IR, 1)); this.duct.geometry.setAttribute('hug', new Float32BufferAttribute(hg, 4));
    }
    if (pace.due()) yield;
    // the Bile layer, laid out as the original lays it (bile.ts, a port of lobule-bile.js): a channel beside each plate's sinusoid from a quarter of the way out, thickening outward, a short
    // canal of Hering square into a duct along the edge outside the lymphatic, each half edge's duct into its corner's ductule; the original's radii; arrowheads toward the ductule
    {
      if (plan) {
        const d: PartData = { b: new MeshBuilder(), W: [], K: [], ir: [] }, keys = new Set<string>();
        for (const out of plan.courses.values()) if (out.key.startsWith('bile')) keys.add(out.key);
        const o: EmitOpts = { R, seg: 6, endHush: 0 };
        // (a course or a skin at a time, as the other welded parts: the bile's were one step of 26 000 of the meter, 20 to 30 ms in node)
        for (const k of keys) { emitCourse(d, plan.courses.get(k)!, o); if (pace.due()) yield; }
        for (const sk of plan.skins) if (keys.has(sk.host)) { emitSkin(d, sk, plan.courses, o, () => true); if (pace.due()) yield; }
        yield* coloured(this.bile, d.b, null, d.W, d.K);
        this.bile.geometry.setAttribute('inkR', new Float32BufferAttribute(d.ir!, 1));
      } else {
      const b = new MeshBuilder(), W: number[] = [], K: number[] = [], IR: number[] = [];
      // (a channel a step's worth at a time: the bile's channels were one step of 19 000 of the meter, 8 to 15 ms in node)
      let n = -1;
      for (const c of buildBile(net)) {
        n++;
        if (pace.due()) yield;
        const pts = c.pts.map((p) => at3(p, LZ.cellTop + 0.001)), before = b.count;
        tube(b, pts, (i) => Math.max(2e-4, c.radius[i]! * R), [1, 1, 1], 6, true);
        for (let v = before; v < b.count; v++) { W.push(0); K.push(1); }
        const ringVerts = pts.length * 6, capV = (b.count - before - ringVerts) / 2;
        for (let i = 0; i < pts.length; i++) for (let k = 0; k < 6; k++) IR.push(Math.max(2e-4, c.radius[i]! * R));
        for (let v = 0; v < capV; v++) IR.push(Math.max(2e-4, c.radius[0]! * R));
        for (let v = 0; v < capV; v++) IR.push(Math.max(2e-4, c.radius[pts.length - 1]! * R));
        flowAux(b, before, pts, ringVerts, capV, n * 0.29, null, 6);
        meshWork.n += TUBE_EXTRA * (b.count - before);
      }
      yield* coloured(this.bile, b, null, W, K);
      this.bile.geometry.setAttribute('inkR', new Float32BufferAttribute(IR, 1));
      }
    }
    if (pace.due()) yield;
    // the mouths: each end-on vessel (venule, arteriole, ductule, lymphatic, central vein) a round wall FULL of its own colour, never an empty cylinder (Mohammad 20 Nov 2026: "the blood vessels
    // and bile should not look like empty cyllindars, just filll them with the color")
    const mouths = function* (part: MicroPart, cs: Course[], r: number, seg: Seg | null, vessel = false, top?: number, tractOf?: (c: Course) => number): Generator<void> {
      const b = new MeshBuilder(), W: number[] = [], K: number[] = [], AC: number[] = [], T: number[] = [];
      for (const c of cs) {
        const p = c.pts[Math.floor(c.pts.length / 2)]!, before = b.count, cx = p[0] * R;
        mouth(b, p[0] * R, -p[1] * R, r * R, LZ.lip, LZ.mouthDepth * Math.min(1, r / DISC_R.pv), K, MOUTH_SEG, vessel, top);
        // (a vessel seen end on: its streams lie side by side across its round mouth, its place across the disc's width)
        for (let v = before; v < b.count; v++) { AC.push(Math.max(-1, Math.min(1, (b.p[v * 3]! - cx) / (r * R)))); if (tractOf) T.push(p[0] * R, -p[1] * R, tractOf(c)); }
      }
      for (let v = 0; v < b.count; v++) W.push(seg === 'cv' ? 1 : 0);
      // (each mouth's centre, for a wall whose cells bead it under a stain: the ductule's nuclei, trichrome.ts WALL_TISSUE)
      const ink = part.inkMesh?.material as ShaderMaterial | undefined, cen = ink?.uniforms.uRetCen?.value as Vector2[] | undefined;
      if (ink && cen) {
        const n = Math.min(cen.length, cs.length);
        cs.slice(0, n).forEach((c, i) => { const p = c.pts[Math.floor(c.pts.length / 2)]!; cen[i]!.set(p[0] * R, -p[1] * R); });
        ink.uniforms.uRetNCen!.value = n; ink.uniforms.uRetWallR!.value = r * R;
      }
      yield* coloured(part, b, seg, W, K, undefined, { ac: AC });
      // (a portal tract's mouth: each vertex knows its mouth's centre and tract, so the GPU narrows the mouth about it, cel3d.ts PART_VS_PLACE)
      if (tractOf) part.geometry.setAttribute('tract', new Float32BufferAttribute(T, 3));
    };
    // each pool's top: a hair above the tallest tube that runs into it (the inlets into the venule, the twigs into the arteriole, the canals of Hering into the ductule, the terminal
    // lymphatics into the lymphatic, the sinusoids into the central vein), so a tube that reaches it is lost inside it and none runs over it
    const POUR = 1.04, N_IN = by('in')[0]?.pts.length ?? 40;
    const triOf = (c: Course): number => (c as { tri?: number }).tri ?? 0;
    const pvTop = (LZ.tube + inletRadius(0, N_IN, 0) * R) * POUR;
    yield* mouths(this.mouthPv, by('pv'), DISC_R.pv, 'pv', true, pvTop, triOf);
    // (the thickened walls sit a hair under the lumen's pool at the venule's rest radius: the outer contour is kept, the lumen narrows inside it; a part with no tract of its kind is empty)
    yield* mouths(this.mouthPvM, by('pv').filter((c) => TRACT_PATTERN[triOf(c)]?.kind === 'muscle'), DISC_R.pv, null, true, pvTop - 0.004, triOf);
    yield* mouths(this.mouthPvF, by('pv').filter((c) => TRACT_PATTERN[triOf(c)]?.kind === 'fibre'), DISC_R.pv, null, true, pvTop - 0.004, triOf);
    yield* mouths(this.mouthHa, by('ha'), DISC_R.ha * HA_K, 'art', true, (OVER_Z + twigR(0, RS_N) * R) * POUR);
    yield* mouths(this.mouthBd, by('bd'), DISC_R.bd * BD_K, null, true, (LZ.cellTop + 0.001 + 0.0078 * R) * POUR);
    yield* mouths(this.mouthLv, by('lv'), DISC_R.lv, null, true, (LZ.tube + LT_R * R) * POUR);
    yield* mouths(this.mouthCv, by('cv'), DISC_R.cv, 'cv', true, (OVER_Z + sinRadius('s2', DISC_R.cv) * R) * POUR);
    // the rebuild overwrote every vertex colour: the lens colours are written again at the next stepInk, whichever path finished the build
    // (new parts: the worker is sent them, and an answer for the old ones on its way is dropped)
    this.inkAsked = ''; this.inkLanded = null; this.inkBuild++; this.inkClient.cancel();
    this.inkKey = '';
  }

  /** SOS (Mohammad 20 Nov 2026: "fiber collagen to be inside the central vein as well ... so it shows it's blocked"; 22 Nov: it must look like the bands outside): the ring is one mesh at its fullest and the one shader shows as much of it as the
   *  vein's growth has reached (collagen-tau.ts B: the lumen closes in as the cuff grows out). It comes in with the disease and goes with it, never repainted. */
  private stepCvScar(kcv: number): void {
    const on = this.grow[2] > 0.0005, u = this.marksMat.uniforms;
    // (the one band, cv-band.ts: the same numbers for the marks plate past the wall and the scar mesh inside it, the live wall and the eased growth; the mesh's uv does not know its scale, so it is told)
    const g = cvGeom(this.flat.cvRadiusNow, this.flat.net.rcv0, this.grow[2]);
    (u.uCv!.value as Vector4).set(g.rL, g.rw, g.rC, g.k);
    this.cvScar.setOpacity(on ? (u.opacity!.value as number) : 0);
    this.cvScar.group.scale.set(kcv, kcv, 1);
    (this.cvScar.mats.toon.uniforms.uScarK!).value = kcv;
    if (!on) return;
    const base = `${this.flat.look}`;
    if (base !== this.cvScarBase) {
      this.cvScarBase = base;
      const L = lookColours(this.flat.look), gap = L.rgb01('--og-liver-2'), cell = L.rgb01('--og-liver-1'), sep = L.rgb01('--lz-septum');
      (u.uCvCol!.value as Vector3).set(sep[0]!, sep[1]!, sep[2]!);
      (this.marksMat.uniforms.uBase!.value as Vector3).set(gap[0]! + (cell[0]! - gap[0]!) * 0.85, gap[1]! + (cell[1]! - gap[1]!) * 0.85, gap[2]! + (cell[2]! - gap[2]!) * 0.85);
    }
  }

  /** Vertex count of everything this scene draws (tests and the budget). */
  get vertexCount(): number {
    let n = 0;
    for (const p of [this.ground, this.cells, this.nuclei, this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.inlets, this.twigs, this.lt, this.duct,
      this.bile, this.mouthPv, this.mouthPvM, this.mouthPvF,
      this.mouthHa, this.mouthBd, this.mouthLv, this.mouthCv, this.cvScar]) n += p.geometry.getAttribute('position')?.count ?? 0;
    return n;
  }
  /** The parts (tests). */
  // (the two PSVD walls come last: tests name the parts above by their place)
  get partsForTest(): MicroPart[] {
    return [this.ground, this.cells, this.nuclei, this.sin.s0, this.sin.s1, this.sin.s2, this.sin.an, this.inlets, this.twigs, this.lt, this.duct, this.bile,
      this.mouthPv, this.mouthHa, this.mouthBd, this.mouthLv, this.mouthCv, this.cvScar,
      this.mouthPvM, this.mouthPvF];
  }
  /** The height (local units) of the tallest blood-vessel tube standing within the dive's view of the lobule (the sinusoid's own station, rho 0.3 to 0.6): its axis at OVER_Z and its radius as drawn now, congestion's
   *  widening included. The sinusoid scene stands over this (sinusoid3d.ts lift), so no lobule tube ever pokes through its ground while the two cross (23 Nov, the dive's flash). */
  diveTopZ(): number {
    let r = 0;
    for (let i = 0; i <= 6; i++) {
      const rho = DIVE_RHO[0] + ((DIVE_RHO[1] - DIVE_RHO[0]) * i) / 6, sc = this.flat.sinScaleAt(rho);
      for (const k of ['s0', 's1', 's2', 'an'] as const) r = Math.max(r, sinRadius(k, rho) * sc);
    }
    return OVER_Z + r * R;
  }
  /** Builds the tiles for a look and state without the flat view's frame (tests). */
  buildForTest(look: LookId, congU = 0, septU = 0): void { if (!this.vesselsBuilt) this.buildVessels(); this.buildCells(look, congU, septU); this.applyLook(look); this.buildGround(1, true); }

  dispose(): void {
    this.disposed = true;
    setStainWaiting(null);
    this.offNext();
    for (const p of this.partsForTest) p.dispose();
    this.hep?.dispose(); this.inkClient.dispose();
    this.awayUp?.dispose(); this.awayUp = null;
    this.marks.geometry.dispose(); this.marksMat.dispose(); this.unitInk.dispose(); this.tex?.dispose(); this.texSpare?.dispose(); this.emptyPool(); this.plates.dispose(); this.detail?.dispose();
    if (this.awayTimer) clock.cancel(this.awayTimer);
    this.ahead.clear(); if (this.aheadTimer !== null) clock.cancel(this.aheadTimer);
    this.plateReady?.bmp.close(); this.plateReady?.strands?.close(); this.strNow?.dispose(); this.strNext?.dispose(); this.strTimes?.dispose();
  }
}

// ---- helpers ---------------------------------------------------------------------------------------------------------------------

/** What shows between the cells: where the tiles do not reach (the wedges beside a sinusoid, where the cords part around it) and in the narrow gaps between them, one colour, the dark of the tile's own casing.
 *  the gap colour (groundOf) is pale, and the cells have only a hair of line, so there the clefts read as tissue; here every tile is outlined and its gap is dark, so the same pale ground in a
 *  wider cleft stood out as a grey-green plate (Mohammad 20 Nov 2026: "those big plates"). The cells keep their colours (buildCells mixes them over groundOf, as the original). */
export function floorOf(bg: RGB, gap: RGB, dark: boolean, ink: RGB): [number, number, number] {
  return mix3(groundOf(bg, gap, dark), ink, FLOOR_INK);
}
/** The share of the casing's ink in the floor: nearly all, a trace of the gap's hue. */
export const FLOOR_INK = 0.85;

/** the original's hexagon fill under the cells: the page and the gap colour mixed (MIXC), then the gap laid over at half. */
function groundOf(bg: RGB, gap: RGB, dark: boolean): [number, number, number] {
  const mixc = mix3(bg, gap, 0.55);
  return mix3(mixc, gap, dark ? 0.55 : 0.5);
}
/** the original's cell base: the liver's first tone (Dark: 0.28 of the way from the gap to it). */
function cellBase(look: LookId): [number, number, number] {
  const L = lookColours(look), cell = L.rgb01('--og-liver-1'), gap = L.rgb01('--og-liver-2');
  return L.dark ? mix3(gap, cell, 0.28) : [cell[0], cell[1], cell[2]];
}

/** A rounded rectangle (roundRect), lw along the cell's own axis by ww across, turned by a (y down), at (cx, cy) lobule radii: the outline in local units, y up. */
export function roundRect(cx: number, cy: number, lw: number, ww: number, rad: number, a: number, perCorner = 5): P2[] {
  const hx = lw / 2, hy = ww / 2, r = Math.min(rad, hx * 0.99, hy * 0.99), out: P2[] = [];
  const corners: [number, number, number][] = [[hx - r, hy - r, 0], [-hx + r, hy - r, Math.PI / 2], [-hx + r, -hy + r, Math.PI], [hx - r, -hy + r, Math.PI * 1.5]];
  const ca = Math.cos(a), sa = Math.sin(a);
  for (const [ox, oy, a0] of corners) for (let i = 0; i < perCorner; i++) {
    const t = a0 + (i / (perCorner - 1)) * Math.PI / 2, u = ox + Math.cos(t) * r, v = oy + Math.sin(t) * r;
    const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca;
    out.push([x * R, -y * R]);
  }
  return out;
}

/** A course without its samples closer to the centre than `r` (lobule radii): a sinusoid stops at the central vein's lip. */
function trimInside(c: Course, r: number): Course {
  let n = c.pts.length;
  while (n > 2 && Math.hypot(c.pts[n - 1]![0], c.pts[n - 1]![1]) < r) n--;
  return n === c.pts.length ? c : { ...c, pts: c.pts.slice(0, n), rho: c.rho.slice(0, n) };
}

/** A round opening at (x, y) of radius r going down into the slab: a rounded lip, the wall inside it and a dark floor. `K` gets each vertex's brightness (lip 1, wall deeper, floor deepest). */
export function mouth(b: MeshBuilder, x: number, y: number, r: number, zTop: number, depth: number, K: number[], seg = MOUTH_SEG, vessel = false, top?: number): void {
  // a vessel cut end on (the central vein, the tract's venule, arteriole, ductule and lymphatic): a solid round pool FULL to the brim with its own colour, its top flush with the tubes
  // that join it (`top`), so they run into it and are lost in it, with no rim and no drop (Mohammad 20 Nov 2026: "fill to the brim, without noticable drop in depth", "blend better")
  if (vessel) {
    const zT = top ?? zTop, lip = Math.min(Math.max(r * 0.22, 0.004), (zT - LZ.ground) * 0.8), rows: number[] = [];
    const prof: [number, number, number, number][] = [[r, LZ.ground - 0.012, 1, 0], [r, zT - lip, 1, 0]];
    for (let i = 1; i <= 6; i++) { const t = (i / 6) * Math.PI / 2; prof.push([r - lip + lip * Math.cos(t), zT - lip + lip * Math.sin(t), Math.cos(t), Math.sin(t)]); }
    prof.push([(r - lip) * 0.5, zT, 0, 1]);
    for (const [pr, pz, nr, nz] of prof) {
      rows.push(b.count);
      for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); b.v(x + ca * pr, y + sa * pr, pz, ca * nr, sa * nr, nz, [1, 1, 1]); K.push(1); }
    }
    for (let i = 0; i < rows.length - 1; i++) b.strip(rows[i]!, rows[i + 1]!, seg, true);
    const c = b.v(x, y, zT, 0, 0, 1, [1, 1, 1]); K.push(1);
    const last = rows[rows.length - 1]!;
    for (let s = 0; s < seg; s++) b.tri(c, last + s, last + ((s + 1) % seg));
    return;
  }
  const kIn = [0.86, 0.74, 0.62, 0.55];
  const lip = Math.max(r * 0.2, 0.004), rows: number[] = [];
  // the profile from outside in: outer wall foot, over the lip, down the inner wall, the floor's edge
  const prof: [number, number, number, number, number][] = [];   // radius, z, normal r, normal z, brightness
  prof.push([r, Math.min(zTop - lip * 1.6, LZ.ground - 0.012), 1, 0, 1]);
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI, cr = Math.cos(t), sr = Math.sin(t); prof.push([r - lip / 2 + (lip / 2) * cr, zTop - lip / 2 + (lip / 2) * sr, cr, sr, 1]); }
  prof.push([r - lip, zTop - lip * 0.9, -1, 0, kIn[0]!]);
  prof.push([r - lip, zTop - depth * 0.5, -1, 0, kIn[1]!]);
  prof.push([r - lip, zTop - depth, -1, 0, kIn[2]!]);
  prof.push([r - lip * 1.0001, zTop - depth, 0, 1, kIn[3]!]);
  for (const [pr, pz, nr, nz, k] of prof) {
    rows.push(b.count);
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      b.v(x + ca * pr, y + sa * pr, pz, ca * nr, sa * nr, nz, [1, 1, 1]); K.push(k);
    }
  }
  for (let i = 0; i < rows.length - 1; i++) b.strip(rows[i]!, rows[i + 1]!, seg, true);
  // the floor
  const c = b.v(x, y, zTop - depth, 0, 0, 1, [1, 1, 1]); K.push(kIn[3]!);
  const last = rows[rows.length - 1]!;
  for (let s = 0; s < seg; s++) b.tri(c, last + s, last + ((s + 1) % seg));
}

/** The flow marks' place on a tube's vertices (tube() just wrote them from `before`): aux, how far along the path in its own direction (local units, from a per-tube offset), and
 *  aux2, across it (-1 .. 1, the in-plane side of the vertex's normal against the path); `hush(i)` true at a sample marks no chevron there (aux2 3: the central vein's mouth). */
export function flowAux(b: MeshBuilder, before: number, pts: readonly (readonly [number, number, number])[], ringVerts: number, capVerts: number, phase: number, hush: ((i: number) => boolean) | null, seg = TUBE_SEG, endHush = 0): void {
  const m = pts.length, arc: number[] = [phase];
  for (let i = 1; i < m; i++) arc.push(arc[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  // (no marks within endHush of either end: there a vessel runs into another, and a chevron half under the other's wall showed as a dark speck, eyes 20 Nov on the RHF lobule)
  const nearEnd = (i: number) => endHush > 0 && (arc[i]! - arc[0]! < endHush || arc[m - 1]! - arc[i]! < endHush);
  const across = (v: number, i: number) => {
    const a = pts[Math.max(0, i - 1)]!, c = pts[Math.min(m - 1, i + 1)]!;
    let tx = c[0] - a[0], ty = c[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = b.n[v * 3]!, ny = b.n[v * 3 + 1]!;
    return hush?.(i) || nearEnd(i) ? 3 : -ty * nx + tx * ny;
  };
  for (let v = before; v < before + ringVerts; v++) { const i = Math.floor((v - before) / seg); b.aux.push(arc[i]!); b.aux2.push(across(v, i)); }
  // (the round ends carry no flow marks: their along-the-vessel place is one number across the whole cap, so a chevron that fell on it filled the cap, a black square at every
  //  end and kink, eyes 20 Nov on the RHF lobule; 3 hushes the marks, as inside the central vein)
  for (let v = before + ringVerts; v < before + ringVerts + capVerts; v++) { b.aux.push(arc[0]!); b.aux2.push(3); }
  for (let v = before + ringVerts + capVerts; v < before + ringVerts + 2 * capVerts; v++) { b.aux.push(arc[m - 1]!); b.aux2.push(3); }
}

void BILE_ID;

/** A flat context that ignores its first `n` fill() calls (the original's painter fills the hexagon's ground and the gap before the cells: the 3D tiles and ground stand for those). */
export function skipFirstFills(ctx: CanvasRenderingContext2D, n: number): CanvasRenderingContext2D {
  let left = n;
  return new Proxy(ctx, {
    get(t, p) {
      if (p === 'fill') return (...a: unknown[]) => { if (left > 0) { left--; return; } (t.fill as (...x: unknown[]) => void).apply(t, a); };
      const v = Reflect.get(t, p, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
    set(t, p, v) { return Reflect.set(t, p, v, t); },
  });
}

/** SOS's scar in the central vein (its shape: lobule/cv-intima.ts, shared with the plate's painter). The onset is the span of fibPost over which it eases in, never a see-through strength. */
export { CV_FILL, cvScarGrowth };
/** Just over the central vein's pool top (its mouth's top, buildVessels' POUR), under nothing else. */
const CV_SCAR_Z = (): number => (OVER_Z + sinRadius('s2', DISC_R.cv) * R) * 1.04 + 0.002;

/** The scar's mesh, flat at height z over a vein of radius rw: a plain annulus from CV_MESH_IN of the wall out to the wall. The shader draws the lumen's edge and the band on it (cv-band.ts), so the mesh has no shape of its own:
 *  a round lumen, no lobes, nothing to disagree with the collagen outside the wall. */
export function buildCvScar(geo: import('three').BufferGeometry, rw: number, z: number): void {
  const b = new MeshBuilder(), N = 96;
  const outer: number[] = [], inner: number[] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
    outer.push(b.v(rw * CV_WALL * c, rw * CV_WALL * sn, z, 0, 0, 1)); inner.push(b.v(rw * CV_MESH_IN * c, rw * CV_MESH_IN * sn, z, 0, 0, 1));
  }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; b.quad(inner[i]!, outer[i]!, outer[j]!, inner[j]!); }
  b.build(geo);
}
