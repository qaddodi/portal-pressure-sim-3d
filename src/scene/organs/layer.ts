// The organs of the figure (heart, right atrium, liver, spleen, stomach with the oesophagus, left kidney, small bowel, colon) and what the patient's disease does to them,
// as the 2D figure does it (stage-diaphragm.js updateOrgans): the liver's shape (cirrhosis) and dusk (congestion), a scale of the spleen with the model's size, a ghost of
// a removed spleen, the grey of a lens other than Pressure, blood in the stomach. Meshes come from meshes.ts (the organs thread) in the shared frame; this file never
// builds one. Everything moves on the clock: `update(now)` returns true while something eases, and nothing is touched when nothing moves.
import { GUT_RENDER, ORGAN_BACK_LAYER, ORGAN_MAP_LAYER, ORGAN_ORDER, STENCIL, organOrder } from '../compositor.ts';
import { DoubleSide, EqualStencilFunc, MeshBasicMaterial, ZeroStencilOp } from 'three';
import { AlwaysStencilFunc, BackSide, KeepStencilOp, NotEqualStencilFunc, ReplaceStencilOp, type BufferGeometry, BufferAttribute, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RedFormat, type Camera, type Object3D, type Raycaster, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { PICK_OF } from './pick.ts';
import { organDisplacement } from '../bounds.ts';
import { ORGAN_FS, ORGAN_INK_VS, ORGAN_VS } from './organ-shader.ts';
import type { OrganTones2D } from '../../looks/organ-tones.copied.ts';
import { LOD_BY_SIZE, LOD_IDS, LOD_TOGETHER, ORGAN_MESHES, bakedOrgans, onOrganLod } from './meshes.ts';
import { OrganLod, levelFor, seenFrom, shellOf, stateOf, sameKind } from './lod.ts';
import { prepareOrgans } from './prepare.ts';
import { CelObject, type CelShared } from '../materials/cel.ts';
import { INK_FS } from '../materials/shaders.ts';
import { type Palette, type ToneKey } from '../palette.ts';
import { ORGAN_VEIL } from '../organ-veil/config.ts';
import { ORGAN_VEIL_U } from '../organ-veil/uniforms.ts';
import { FOCUS_REVEAL_U } from '../focus-reveal/uniforms.ts';
import { FOCI, type FocusRule } from '../focus-reveal/config.ts';
import { revealPassOf } from '../focus-reveal/glsl.ts';
import { LIVER_PIVOT, LENS_GREY } from '../disease/copied/anatomy-b4.ts';
import { liverShrink, liverSurface } from '../disease/copied/liver-morph.js';
import { Eased, LiverFollow } from '../disease/follow.ts';
import { type BodyTargets, SPLENIC_GHOST, poolFill } from '../disease/targets.ts';
import { PLAIN, type OrganState, organColour, organInk, mix, rgbOf, setLiverTint, type RGB } from './organ-look.ts';
import { GONE_COLOUR, GONE_COVER, gonePx } from './infarct.ts';
import { RIPPLE_HZ, RUN_POINTS, poolFadeBox, poolUniforms } from './pool-level.ts';
import { LiverShape, ownLiverGeometry } from './liver-shape.ts';
import { computeVertexNormals } from './vertex-normals.ts';
import { LiverBake, celLook, rawNormalShare, shadeNow, TONE, TEX_H, TEX_PH, TEX_PW, TEX_W, TEX_X0, TEX_Y0 } from './liver-texture.ts';
import { x2d, x3, y2d, y3 } from '../frame2d.ts';
import { OrganArt } from './organ-art.ts';
import { caudateAnchor3, caudateGeometry, caudateScale } from './caudate.ts';
import { mapX, mapY, planeMap, unmapBox, unmapX, unmapY } from './placed-map.ts';
import { ORGAN_PRE_FLAGS, PRE_DEPTH_MIN_FADE, organPreFs, organPreVs } from './organ-shader.ts';
import { poleEnds, scaleAbout, placedPoint, growPivot } from './organ-axis.ts';
/** Smoothing passes of the shade normal (the outline's own is 8: this one keeps the pillow's turn, a lighter hand). */

import { whenQuiet } from '../../clock/idle.ts';
import { gate } from '../gate.ts';
import { ORGAN_STYLE, GUT_GROUP } from './organ-style.ts';
import { clock } from '../../clock/frame.ts';
import { lapTimer } from '../any-moving.ts';
import { captureStillOn } from '../../shared/a11y/motion.ts';
import { setLiverLaying } from '../../shared/figure-pending.ts';
export { ORGAN_STYLE, GUT_GROUP };

/** The layer opacity an organ sits at in a look. */
export function organLayerAlpha(p: Palette, id: string): number {
  const st = ORGAN_STYLE[id];
  if (!st) return p.organLayer;
  return st.layer === 'kidney' ? p.kidneyLayer : st.layer === 'gut' ? p.organs.gutA : p.organLayer;
}
/** The colour of a selected organ's outline: its own colour lifted toward white, more on the dark looks (where the fill is deep) than the light ones (where the line must stay off the cream page). */
export const organHighlight = (c: RGB, dark: boolean): [number, number, number] => mix(c, [1, 1, 1], dark ? 0.5 : 0.3);
/** The tapped or pinned organ's line: on a dark look its own colour lifted; on a light one the organ's own deep tone at full strength (a lifted tone is paler than the fill and the page and
 *  cannot be seen there, 20 Nov: a tapped spleen showed nothing), never white. */
export const organSelectLine = (c: RGB, ink: RGB, dark: boolean): [number, number, number] => (dark ? organHighlight(c, true) : mix(ink, [0, 0, 0], 0.2));
const rgba = (v: readonly number[]) => new Vector4(v[0]! / 255, v[1]! / 255, v[2]! / 255, v[3]!);

/** The drawing order (back to front), as the approved mock sorts it in the front view: the caudate lobe on the liver's back first, so the liver's wash lies over it; then the liver; then the gut as one
 *  surface, the stomach in it, depth-tested behind the organs already drawn (2D's #gutHide: cut away where the liver lies in front of it), on bare page elsewhere. */
export { ORGAN_ORDER };

/** Puts 2D's organ painter (organ-shader.ts) in place of the toon fill: the uniforms the paint fills each look, and the organ's own box for the gradient.
 *  The fill is blended at the layer's opacity, so organs show through each other; it writes depth, and each organ's outline is drawn right after it, so the
 *  hull is hidden behind its own fill and shows only round the silhouette. */
/** The dive's cutaway window, one for every organ (scene.ts writes it each frame from the camera's distance to the place dived to; camera/dive.ts cutUniform). Nothing cleared at rest. */
export const ORGAN_CUT: { value: Vector4 } = { value: new Vector4(0, 0, -1, 1) };

/** The gut is ONE see-through group in 2D (stage.js: the colon, the small bowel and the duodenum in `organ-gut`, its opacity --gut-a set once on the group), so where the colon crosses the loops it COVERS them and the pair
 *  is as see-through as either alone. Drawn as separate blended organs they stacked their alpha and the overlap shone brighter (Mohammad 20 Nov: "why are the intestines overlapping SHINE brighter?"). Now each gut fill
 *  marks the pixels it drew (stencil bit 2) and a later gut fill leaves a marked pixel alone; the colon is drawn first so it is the one that covers, and the two outlines are drawn after both fills so a line is never
 *  painted over by the other organ's fill. The stencil is cleared with the depth each pass (scene.ts), and bit 2 is the gut's own (every bit is declared in scene/compositor.ts STENCIL). */
/** The gut's tubes: painted in one box (OrganLayer oneGutBox). */
export const GUT_TUBES = ['duodenum', 'bowel', 'colon'] as const;
/** The gut's draw order in the organ layer: fills first (the colon, which covers, then the bowel), then the outlines (the bowel's, then the colon's over it).
 *  The approved placement's gut is ONE surface (the mock's round 12: the stomach, the duodenum's funnel, the small bowel and the colon): a depth pass of every part first (`pre`: each pixel keeps only the nearest wall), then the
 *  fills (the tubes first: where the funnel overlaps the stomach it is the one drawn), each pixel once (stencil bit 2), the stomach's AO seat, and then all the outlines, so a line is never painted over by another part's fill and
 *  where the duodenum leaves the stomach there is no line at all. */
export { GUT_RENDER };

/** The organs whose shade steps are cut by the smoothed normal (organ-shader.ts shadeN): every organ (the gut parts are tubes, the lobe an egg: their own normals are only the triangulation's noise). */
export const SMOOTH_SHADE = new Set(['heart', 'heart-ra', 'kidney-l', 'spleen', 'stomach', 'duodenum', 'liver', 'colon', 'bowel', 'caudate']);   // (the small bowel is a round tube, no folds of its own; the lobe a smooth egg)

/** The 1x1 texture an organ with no liver look samples (its nodAmt is 0, so it is never read). */
const NOD_STEP_MS = 3;
const NO_TEX = new DataTexture(new Uint8Array([128]), 1, 1, RedFormat);
NO_TEX.unpackAlignment = 1; NO_TEX.needsUpdate = true;

/** The caudate lobe's organ id and the stencil bit it marks its pixels with (see useOrganShader). */
const CAUDATE_ID = 'caudate', CAUDATE_STENCIL = STENCIL.CAUDATE;

/** The gut depth pass's offset away from the eye (the ink hull's own, cel3d.ts): a fill is tested against a depth another program wrote for the SAME surface, so it must win by a margin, never by equal rounding.
 *  Two different programs are not bound to round a point to the same depth (GLSL gives no invariance across programs), and on the iPhone they do not: without it the wall lost to itself in specks.
 *  The margin (4 steps plus the face's slope) is far below the gap between a near and a far wall of the gut, so each pixel still keeps only its nearest wall. tests/organs-placed.test.ts pins it. */
export const PRE_DEPTH_UNITS = 4, PRE_DEPTH_FACTOR = 1;
function useOrganShader(o: CelObject, g: BufferGeometry, id: string, depth: { value: number }): ShaderMaterial | null {
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!;
  const m = o.toon;
  m.vertexShader = ORGAN_VS; m.fragmentShader = ORGAN_FS;
  Object.assign(m.uniforms, {
    cut: ORGAN_CUT, depthAmt: depth, o1: { value: new Color() }, o2: { value: new Color() }, o3: { value: new Color() }, page: { value: new Color() }, layer: { value: 0.55 },
    ogLight: { value: new Vector4() }, ogDark: { value: new Vector4() }, volShade: { value: new Vector4() },
    volLight: { value: new Vector4() }, volGeo: { value: new Vector4() }, volShadeAt: { value: 0.8 }, shadeSteps: { value: new Vector3() }, rimK: { value: 0.58 },
    box: { value: new Vector4(b.min.x, b.max.y, b.max.x - b.min.x, b.max.y - b.min.y) },
    // (the stomach's pool, per pixel: pool-level.ts; z 0 = none, nothing runs)
    poolA: { value: new Vector4() }, poolLand: { value: new Vector4() }, poolDelta: { value: new Vector3() },
    poolBlood: { value: new Vector3() }, poolShadeC: { value: new Vector3() }, poolFade: { value: new Vector2(1, 0) },
    poolRun: { value: Array.from({ length: RUN_POINTS }, () => new Vector4()) },
    poolWin: { value: new Vector2(0, 0) },
    // the embolized spleen's wedges and a removed spleen's dither (infarct.ts); amount 0 and coverage 1 draw nothing of either
    infA: { value: new Vector4(0, 1, 2, b.max.x > b.min.x ? (b.max.x - b.min.x) / Math.max(1e-6, b.max.y - b.min.y) : 1) }, infPale: { value: new Vector3() }, infLine: { value: new Vector3() },
    rimP0: { value: new Vector4(...((g.userData.rimProfile as number[] | undefined)?.slice(0, 4) ?? [0, 0, 0, 0]) as [number, number, number, number]) }, rimP1: { value: new Vector4(...((g.userData.rimProfile as number[] | undefined)?.slice(4, 8) ?? [0, 0, 0, 0]) as [number, number, number, number]) }, rimW: { value: g.userData.rimProfile ? 1 : 0 },
    shadeK: { value: SMOOTH_SHADE.has(id) ? 1 : 0 }, nodTex: { value: NO_TEX }, nodAmt: { value: 0 }, sepDelta: { value: new Vector3() }, nodK: { value: new Vector2() },
    // the organ veil (organ-veil/config.ts): the mask of the organs behind and the strength, shared; this organ lets them show only if it is one of the organs in front of them
    tSeeMask: ORGAN_VEIL_U.tSeeMask, seeP: ORGAN_VEIL_U.seeP, seeOn: { value: ORGAN_VEIL.on && ORGAN_VEIL.inFront.includes(id) ? 1 : 0 },
    // the focus reveal (focus-reveal/config.ts): the segment, the strength and the target, shared; frvOcc is 1 while this organ hides the focus being looked at (OrganLayer.setFocusReveal)
    frvSeg: FOCUS_REVEAL_U.frvSeg, frvP: FOCUS_REVEAL_U.frvP, frvC: FOCUS_REVEAL_U.frvC, frvOcc: { value: 0 },
  });
  m.userData.hasRim = !!g.userData.rimProfile;
  // the organ veil's map and mask are drawn from these fills (organ-veil/organ-map.ts): the fill alone, never the line, so the map shows the tissue
  if (ORGAN_VEIL.on) { o.toonMesh.layers.enable(ORGAN_MAP_LAYER); if (ORGAN_VEIL.behind.includes(id)) o.toonMesh.layers.enable(ORGAN_BACK_LAYER); }
  m.transparent = true; m.depthWrite = true;
  m.needsUpdate = true;
  const ink = o.ink;
  ink.vertexShader = ORGAN_INK_VS;
  ink.defines = { ...(ink.defines ?? {}), INK_EDGE: '' };   // (the outline's outer edge is feathered by arithmetic: INK_FS)
  ink.uniforms.dpr = { value: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1 };
  // in the sorted (transparent) list too, so it keeps its place right after its own fill; it stays opaque (pre-mixed against the page)
  ink.transparent = true;
  ink.needsUpdate = true;
  const i = Math.max(0, ORGAN_ORDER.indexOf(id));
  o.toonMesh.renderOrder = organOrder(i);
  for (const c of o.group.children) if (c !== o.toonMesh) c.renderOrder = organOrder(i) + 1;
  if (GUT_GROUP.has(id)) {
    const r = GUT_RENDER[id]!;
    o.toonMesh.renderOrder = r.fill;
    for (const c of o.group.children) if (c !== o.toonMesh) c.renderOrder = r.ink;
    m.stencilWrite = true; m.stencilRef = STENCIL.GUT_FILL; m.stencilFuncMask = STENCIL.GUT_FILL; m.stencilWriteMask = STENCIL.GUT_FILL;
    m.stencilFunc = NotEqualStencilFunc; m.stencilFail = KeepStencilOp; m.stencilZFail = KeepStencilOp; m.stencilZPass = ReplaceStencilOp;
    if (r.pre !== undefined) {   // (the gut's depth pass: no colour, the nearest wall's depth, dropped where the part is cut or faded away as its fill is)
      const pre = new ShaderMaterial({ name: 'organ gut depth', vertexShader: organPreVs(!!g.getAttribute('esoA'), !!g.getAttribute('cutA')), fragmentShader: organPreFs(!!g.getAttribute('cutA')),
        ...ORGAN_PRE_FLAGS, uniforms: { fade: m.uniforms.fade! },
        polygonOffset: true, polygonOffsetFactor: PRE_DEPTH_FACTOR, polygonOffsetUnits: PRE_DEPTH_UNITS });
      const pm = new Mesh(g, pre);
      pm.renderOrder = r.pre; pm.name = 'gut-depth'; pm.raycast = () => {};
      if (ORGAN_VEIL.on) pm.layers.enable(ORGAN_MAP_LAYER);   // (the map's gut needs its depth pass too)
      o.group.add(pm);
    }
  }
  if (id === CAUDATE_ID) {
    // the placed lobe lies on the liver's back (the mock's egg) and is drawn before the liver, depth-tested as every organ is, so the liver's wash lies over it and it reads through; its fill still marks bit 4 so its ink draws only
    // where the fill is not (the bits: scene/compositor.ts STENCIL)
    m.stencilWrite = true; m.stencilRef = CAUDATE_STENCIL; m.stencilWriteMask = CAUDATE_STENCIL; m.stencilFuncMask = CAUDATE_STENCIL;
    m.stencilFunc = AlwaysStencilFunc; m.stencilFail = KeepStencilOp; m.stencilZFail = KeepStencilOp; m.stencilZPass = ReplaceStencilOp;
    ink.stencilWrite = true; ink.stencilWriteMask = 0; ink.stencilRef = CAUDATE_STENCIL; ink.stencilFuncMask = CAUDATE_STENCIL;
    ink.stencilFunc = NotEqualStencilFunc; ink.stencilFail = KeepStencilOp; ink.stencilZFail = KeepStencilOp; ink.stencilZPass = KeepStencilOp;
  }
  if (!ORGAN_STYLE[id]?.ao) return null;
  // 2D's .org-ao: a flat soft seat round the outline (the stroke's outer half), under the fill and the line, in the organ's group. Drawn after the fill with the hull's
  // depth test, so it shows only where the fill is not, and before the outline, so the line lies over it.
  const seat = new ShaderMaterial({ name: 'organ seat',
    vertexShader: ORGAN_INK_VS, fragmentShader: INK_FS, side: BackSide, transparent: true, depthWrite: false,
    uniforms: { color: { value: new Color() }, hiColor: { value: new Color() }, fade: m.uniforms.fade!, reveal: ink.uniforms.reveal!, inkA: { value: 0 }, px: { value: 0 }, dpr: ink.uniforms.dpr!, res: ink.uniforms.res!,
      hiOn: { value: 0 }, hiPx: { value: 0 } },   // (every uniform the shader declares: a missing one keeps what the last material drawn with this program left in it, so a tapped spleen lit the stomach's seat and the esophagus)
  });
  seat.defines = { INK_EDGE: '', INK_SEAT: '' };   // (a soft halo, not a flat band: INK_FS)
  const mesh = new Mesh(g, seat);
  mesh.renderOrder = GUT_RENDER[id]?.seat ?? organOrder(i) + 0.5;
  mesh.visible = false; mesh.name = 'org-ao';
  o.group.add(mesh);
  return seat;
}

/** The stencil bit the focus reveal marks the occluder's silhouette with (the bits are declared in scene/compositor.ts STENCIL). */
export const REVEAL_STENCIL = STENCIL.REVEAL;
/** What a focus reveal draws (focus-reveal/config.ts): the occluder's silhouette into stencil bit 8 (no colour, no depth), then each hidden organ's fill and line once per pixel inside it,
 *  BEFORE the occluder's
 *  fill, so the occluder's wash (taken down round the focus by its own shader) lies over them, as the caudate lobe reads through the liver. Inside the silhouette the hidden organ was cut
 *  away by the occluder's
 *  depth, so nothing is drawn twice; outside it these passes draw nothing and the organ is drawn as ever. The fill clears the bit where it draws, so the line (a hull behind it) shows only
 *  round its silhouette. */
export interface RevealParts { meshes: Mesh[]; occluders: ShaderMaterial[] }

/** An organ's fill as a copy that never fades for a focus: the SAME program and the SAME uniform objects (so the organ's paint, the clock and the veil reach it too),
 *  but its own `frvOcc`, held at 0. */
export function solidTwinOf(m: ShaderMaterial, name: string): ShaderMaterial {
  const t = new ShaderMaterial({
    name, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms, frvOcc: { value: 0 } },
    side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, depthTest: m.depthTest, blending: m.blending, premultipliedAlpha: m.premultipliedAlpha,
    polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
  });
  t.defines = { ...(m.defines ?? {}) };
  return t;
}
/** The stencil the occluder's two fills read while a reveal is on. Bit 8 is marked over the occluder's silhouette and CLEARED by the hidden organ's fill wherever
 *  that is drawn, so after the hidden organ's passes it stands exactly where there is NOTHING behind the occluder. The fading fill draws only where the bit is
 *  clear (something is behind: it shows through), the solid twin only where it is set (nothing behind: it stays whole, and clears the bit). So a fade can
 *  reveal the hidden organ, never the page. */
export function setOccluderGate(faded: ShaderMaterial, on: boolean): void {
  faded.stencilWrite = on; faded.stencilRef = REVEAL_STENCIL; faded.stencilFuncMask = REVEAL_STENCIL; faded.stencilWriteMask = 0;
  faded.stencilFunc = NotEqualStencilFunc; faded.stencilFail = KeepStencilOp; faded.stencilZFail = KeepStencilOp; faded.stencilZPass = KeepStencilOp;
}
export function gateSolidTwin(t: ShaderMaterial): ShaderMaterial {
  t.stencilWrite = true; t.stencilRef = REVEAL_STENCIL; t.stencilFuncMask = REVEAL_STENCIL; t.stencilWriteMask = REVEAL_STENCIL;
  t.stencilFunc = EqualStencilFunc; t.stencilFail = KeepStencilOp; t.stencilZFail = KeepStencilOp; t.stencilZPass = ZeroStencilOp;
  return t;
}
export function buildFocusReveal(rule: FocusRule, byId: ReadonlyMap<string, CelObject>): RevealParts | null {
  const occ = rule.occluders.map((id) => byId.get(id)).filter((o): o is CelObject => !!o);
  const shows = rule.shows.map((id) => byId.get(id)).filter((o): o is CelObject => !!o);
  if (!occ.length || !shows.length) return null;
  const first = Math.min(...occ.map((o) => o.toonMesh.renderOrder));
  const meshes: Mesh[] = [];
  const quiet = (m: Mesh, order: number, name: string): Mesh => { m.renderOrder = order; m.name = name; gate(m, 0); m.raycast = () => {}; meshes.push(m); return m; };
  for (const o of occ) {
    const cover = new MeshBasicMaterial({ name: 'reveal silhouette', colorWrite: false, depthWrite: false, depthTest: false, transparent: true, side: DoubleSide, fog: false });
    cover.stencilWrite = true; cover.stencilRef = REVEAL_STENCIL; cover.stencilWriteMask = REVEAL_STENCIL; cover.stencilFuncMask = REVEAL_STENCIL;
    cover.stencilFunc = AlwaysStencilFunc; cover.stencilFail = KeepStencilOp; cover.stencilZFail = ReplaceStencilOp; cover.stencilZPass = ReplaceStencilOp;
    o.group.add(quiet(new Mesh(o.toonMesh.geometry, cover), first - 0.8, 'reveal-silhouette'));
    // (the occluder's fill where nothing is behind it: whole, as if no reveal ran; same draw slot as its own fill)
    const twin = new Mesh(o.toonMesh.geometry, gateSolidTwin(solidTwinOf(o.toon, 'organ reveal solid')));
    o.group.add(quiet(twin, o.toonMesh.renderOrder, 'reveal-solid'));
  }
  const once = (m: ShaderMaterial): ShaderMaterial => {
    m.stencilWrite = true; m.stencilRef = REVEAL_STENCIL; m.stencilFuncMask = REVEAL_STENCIL; m.stencilWriteMask = REVEAL_STENCIL;
    m.stencilFunc = EqualStencilFunc; m.stencilFail = KeepStencilOp; m.stencilZFail = KeepStencilOp; m.stencilZPass = ZeroStencilOp;
    return m;
  };
  const u = { frvSeg: FOCUS_REVEAL_U.frvSeg, frvP: FOCUS_REVEAL_U.frvP, frvC: FOCUS_REVEAL_U.frvC, frvOcc: { value: 0 } };
  for (const o of shows) {
    o.group.add(quiet(new Mesh(o.toonMesh.geometry, once(revealPassOf(o.toon, 'organ reveal fill', {}))), first - 0.6, 'reveal-fill'));
    o.group.add(quiet(new Mesh(o.toonMesh.geometry, once(revealPassOf(o.ink, 'organ reveal line', u))), first - 0.4, 'reveal-line'));
  }
  return { meshes, occluders: occ.map((o) => o.toon) };
}

/** A 2D point an organ scales about, in the scene, where its organ is (placed-map.ts: the identity with the switch off). */
const pivot = (c: readonly [number, number], id: string) => { const m = planeMap(id); return new Vector3(mapX(m, x3(c[0])), mapY(m, y3(c[1])), 0); };

const DETAIL_AT = new Vector3();
/** Each organ that changes level with others, to its group's index (meshes.ts LOD_TOGETHER), and the level a group took this frame. */
const TOGETHER_OF = new Map<string, number>(LOD_TOGETHER.flatMap((ids, i) => ids.map((id) => [id, i] as const)));
const LEVEL_OF = new Map<number, 0 | 1>();
export class OrganLayer {
  readonly group = new Group();
  readonly objects: CelObject[] = [];
  readonly byId = new Map<string, CelObject>();
  private palette: Palette | null = null;
  private phone = false;
  private grey = false;
  private body: BodyTargets | null = null;
  private readonly liverFollow = new LiverFollow();
  private readonly spleenScale = new Eased(1, 0.25);
  /** The spleen's growth pivot (organ-axis.ts growPivot), taken from its mesh once. */
  private spleenPivot: Vector3 | null = null;
  private readonly ghost = new Eased(1, 0.24);
  private readonly dimmed = new Eased(1, 0.42);
  /** What dims the organs apart from the lens's grey (2D: a selection's dim, a slide spotlight's), eased like the lens: 1 now (nothing in the 3D app dims them yet). The ascites' pool follows this same value. */
  private readonly figureDimE = new Eased(1, 0.42);
  private figureDimGoal = 1;
  /** quiet depth on a turn (camera/quiet.ts), in steps, set by the scene from the orbit */
  private quiet = 0;
  private readonly sat = new Eased(1, 0.42);
  private readonly blood = new Eased(0, 0.6);
  /** How much of the scarred liver's nodules shows: 1 when its texture was ready when asked for, eased in from 0 when it was not (laid in a few ms a frame, never all inside one). */
  /** The scarred liver's texture is being laid (a scarred liver was asked for before the idle slots had finished it). */
  /** how far the pool's ripples stand (0..1): they come in with the bleed and ease out when it stops (a little slower than the pool's colour, so the surface calms as the blood leaves) */
  private readonly ripple = new Eased(0, 0.9);
  /** how full the pool of blood stands in the stomach (poolFill of the blood lost; it keeps its level while it fades) */
  private readonly pool = new Eased(0.12, 0.6);
  /** how far the embolized spleen's dead lower part has come in */
  private readonly infarct = new Eased(0, 0.24);
  /** Settings > Figure depth: the organ depth switch, eased (420 ms like the lens) and shared by every organ's shader (depthAmt) */
  private readonly uDepth = { value: 0 };
  private readonly depthE = new Eased(0, 0.14);
  private depthGoal = 0; private fillInstant = true;
  /** the AO seats (2D .org-ao) of the organs that have one, and the meshes that draw them */
  private readonly seats = new Map<string, ShaderMaterial>();
  /** 2D's art on the organs (the bowel's loops, the colon's haustra, the stomach's rugae) and the esophagus's fade: organ-art.ts */
  private readonly art = new OrganArt();
  /** The caudate lobe (caudate.ts): how far it is shown (a slide about it asks; it eases in and out, 0 to 1) and how far it has grown (its veins carry the liver's outflow, 0 to 1). */
  private readonly lobeShown = new Eased(0, 0.3);
  private readonly lobeGrown = new Eased(0, 0.5);
  private lobeGoal = 0; private lobeGrowGoal = 0; private bodyFade = 1;
  private liverShape: LiverShape | null = null;
  private liverGeometry: BufferGeometry | null = null;
  private lastClock = -1;
  private dirtyColours = true;
  private instant = true;

  private readonly shared: CelShared;
  private built = false;
  /** The focus reveals' passes, by rule (buildFocusReveal), and the rule on now. */
  private readonly reveals = new Map<string, RevealParts>();
  private revealOn: string | null = null;
  /** With `meshes` the organs are built at once (the tests); without, `build()` makes them from the organs file once `organsReady` has resolved (scene.ts). */
  constructor(shared: CelShared, meshes?: Record<string, () => BufferGeometry>) {
    this.shared = shared;
    if (meshes) this.build(meshes);
  }

  /** Makes the organs from `meshes` (default: the organs file, which must be loaded), in the patient's state: the look, the phone's lines and the body come straight on, nothing eases in. */
  build(meshes: Record<string, () => BufferGeometry> = ORGAN_MESHES): void {
    if (this.built) return;
    this.built = true;
    // the finished organs: from the build's baked file when the page has it (organs/baked.ts), else made here from the organs file (prepare.ts: the rim, the depth term, the smoothed normals, about 2 s of CPU)
    const made = (meshes === ORGAN_MESHES ? bakedOrgans()?.organs : null) ?? prepareOrgans(meshes === ORGAN_MESHES ? { ...meshes, caudate: caudateGeometry } : meshes);   // (the lobe is built from 2D's outline, not shipped in the organs file)
    // (the second level of the organs that have one: lod.ts. Its file is read after the first picture, so it is rarely in yet: an organ that WILL have one is made with its own shell now
    // and takes the level when it arrives, adoptLod)
    const lodable = meshes === ORGAN_MESHES && !!bakedOrgans();
    for (const [id, baked] of made) {
      // (the one organ a layer reshapes: its own copy of the shape, never the file's, which every figure on the page shares; an organ with a second level, a geometry of its own over
      // the file's arrays, which lod.ts swaps in place)
      const g = id === 'liver' ? ownLiverGeometry(baked) : lodable && LOD_IDS.includes(id) ? shellOf(baked) : baked;
      const st = ORGAN_STYLE[id]!;
      if (id === 'liver') {   // the surface's texture (liver-texture.ts): each vertex's place in it is its rest place in the 2D figure
        const pos = g.getAttribute('position'), uv = new Float32Array(pos.count * 2), lm = planeMap('liver');   // (the placed liver is moved: its place on the 2D figure is the move undone, placed-map.ts)
        for (let i = 0; i < pos.count; i++) { uv[i * 2] = (x2d(unmapX(lm, pos.getX(i))) - TEX_X0) / TEX_W; uv[i * 2 + 1] = (y2d(unmapY(lm, pos.getY(i))) - TEX_Y0) / TEX_H; }
        g.setAttribute('restUV', new Float32BufferAttribute(uv, 2));
      }
      // (the liver's and the spleen's normals are made here: their shape and light read them; no organ carries per-vertex colour, tests/organ-vertex-paint.test.ts)
      if ((id === 'liver' || id === 'spleen') && !g.getAttribute('normal')) g.computeVertexNormals();
      const o = new CelObject(g, { tone: st.tone, bands: 3, spec: 0, px: st.px }, this.shared);
      const seat = useOrganShader(o, g, id, this.uDepth);
      if (seat) this.seats.set(id, seat);
      // (the hull's reach on the geometry's rest sphere, bounds.ts: the outline and the seat are the only vertex work; the fill never moves)
      this.shared.bounds.add(o.group.children[0] as Mesh, organDisplacement(o.ink, seat));
      this.art.attach(id, o.toon, o.ink, g, seat);
      // (an organ whose first picture is its coarse level is built from it and takes the fine one when the late file comes, A-5; the rest wait for their coarse one)
      if (lodable && bakedOrgans()!.coarseFirst?.has(id)) {
        if (!g.boundingSphere) g.computeBoundingSphere();
        this.lods.set(id, { lod: new OrganLod(g, null, stateOf(g), 1), obj: o });
        this.fineSeats.set(id, g);
      }
      else if (lodable && LOD_IDS.includes(id)) this.lodSeats.set(id, { obj: o, g });
      if (this.phone) o.setPhone(true);
      o.ink.uniforms.px!.value = ORGAN_STYLE[id]!.px;
      this.objects.push(o); this.byId.set(id, o); this.group.add(o.group);
      if (id === 'liver') {
        (o.toon.uniforms.nodK!.value as Vector2).set(shadeNow(), TONE);   // (the texture itself is baked the first time the liver is scarred: paint())
        this.liverGeometry = g;
        this.liverShape = new LiverShape(g.getAttribute('position') as never, g.getAttribute('hullN').array, planeMap('liver'));   // the SMOOTHED rest normals: the raw per-vertex ones jag along the rim, and the nodules pushed along them (direction and weight) came out as teeth and notches
        const shape = this.liverShape;
        const bk = this.liverBake ??= new LiverBake();
        // (the nodules' rest-place heights and the surface texture, a few ms at a time in the background slot: never inside a frame, never the first scarred frame; a rebuilt liver ends this one's job)
        whenQuiet(() => this.liverShape !== shape || (shape.warm(6) && bk.step(6)), { tag: 'liver-shape', delayMs: 500 });
      }
    }
    if (lodable) this.lodWait = onOrganLod((b) => { this.adoptLod(b.lod); this.adoptFine(b.fine); });
    this.oneGutBox();
    // (after every organ's art: the reveal passes copy the finished programs)
    for (const r of FOCI) { const p = buildFocusReveal(r, this.byId); if (p) this.reveals.set(r.id, p); }
    this.dirtyColours = true; this.instant = true; this.shrinkWas = NaN;
    if (this.body) this.prebakeLiver(this.body);
    this.applyLobe();
  }

  /** The organs that have a second level, by id (lod.ts). */
  private readonly lods = new Map<string, { lod: OrganLod; obj: CelObject }>();
  /** The organs that wait for a second level: their object and the shell geometry the level is swapped into. */
  private readonly lodSeats = new Map<string, { obj: CelObject; g: BufferGeometry }>();
  private lodWait: (() => void) | null = null;
  /** The organs built at their coarse level that wait for the fine one, by id: the shell geometry the level is swapped into. */
  private readonly fineSeats = new Map<string, BufferGeometry>();
  /** Gives each organ built coarse its fine level (once). */
  private adoptFine(fine: Record<string, BufferGeometry>): void {
    for (const [id, g] of this.fineSeats) {
      const gf = fine[id], l = this.lods.get(id);
      if (!gf || !l || l.lod.has(0)) continue;
      if (!gf.getAttribute('normal')) gf.computeVertexNormals();
      this.art.decorate(id, gf);
      const why = sameKind(stateOf(g), stateOf(gf));
      if (why) { console.warn(`[organs] ${id}: fine level not used (${why})`); continue; }
      l.lod.give(0, stateOf(gf));
    }
  }
  /** Gives each organ that has a coarse level in `lod` its second level (once: a level that is in stays). The first frame after this may draw it. */
  private adoptLod(lod: Record<string, BufferGeometry>): void {
    for (const [id, seat] of this.lodSeats) {
      const g1 = lod[id];
      if (g1 && !this.lods.has(id)) this.addLod(id, seat.obj, seat.g, g1);
    }
  }
  private addLod(id: string, o: CelObject, g: BufferGeometry, g1: BufferGeometry): void {
    if (!g1.getAttribute('normal')) g1.computeVertexNormals();
    this.art.decorate(id, g1);
    if (!g.boundingSphere) g.computeBoundingSphere();
    const why = sameKind(stateOf(g), stateOf(g1));
    if (why) { console.warn(`[organs] ${id}: second level not used (${why})`); return; }
    this.lods.set(id, { lod: new OrganLod(g, stateOf(g), stateOf(g1)), obj: o });
  }
  /** The level each organ with two is drawn at, from where the camera has it (lod.ts levelFor): called once a frame before anything is drawn (parts/render.ts), with the drawing
   *  buffer's height in device pixels. Nothing moves
   *  and nothing is asked of the clock: a frame that draws the figure picks its level on the way. */
  setDetail(cam: Camera, bufferH: number): void {
    LEVEL_OF.clear();
    for (const [id, { lod, obj }] of this.lods) {
      // (tubes that share rings take the first one's level, so no seam opens where one hands over to the next)
      const with_ = TOGETHER_OF.get(id), had = with_ !== undefined ? LEVEL_OF.get(with_) : undefined;
      if (had !== undefined) { lod.set(had); continue; }
      const s = lod.geometry.boundingSphere!, c = DETAIL_AT.copy(s.center).applyMatrix4(obj.group.matrixWorld);
      const lv = levelFor(seenFrom(cam, c, bufferH), lod.level, LOD_BY_SIZE.includes(id));
      lod.set(lv);
      if (with_ !== undefined) LEVEL_OF.set(with_, lv);
    }
  }
  /** The level each organ with two is drawn at now, by id (tests, ?perf). */
  get detail(): Record<string, 0 | 1> { return Object.fromEntries([...this.lods].map(([id, l]) => [id, l.lod.level])); }

  /** The gut's tubes (the duodenum's funnel, the bowel, the colon) are one surface, so they are painted in ONE box, the box round all three: the gradient and the volume's radial run on across the tube's joins
   *  instead of starting again in each part's own box (a step of 20 to 30/255 where the funnel meets the bowel and the bowel the colon). The stomach keeps its own box (2D's), and the funnel eases into it by `tos`. */
  private oneGutBox(): void {
    const parts = GUT_TUBES.map((id) => this.byId.get(id)).filter((o) => !!o);
    if (parts.length < 2) return;
    let x0 = Infinity, y0 = -Infinity, x1 = -Infinity, y1 = Infinity;
    for (const o of parts) { const b = o.toon.uniforms.box!.value as Vector4; x0 = Math.min(x0, b.x); y0 = Math.max(y0, b.y); x1 = Math.max(x1, b.x + b.z); y1 = Math.min(y1, b.y - b.w); }
    for (const o of parts) (o.toon.uniforms.box!.value as Vector4).set(x0, y0, x1 - x0, y0 - y1);
  }

  /** The focus reveal on now (focus-reveal/config.ts), by rule id, or null: its passes are drawn and its occluders' fills read the fade; every other rule's are off and cost nothing. */
  setFocusReveal(id: string | null): void {
    if (id === this.revealOn) return;
    this.revealOn = id;
    // (all off first, then the one on: two rules may share an occluder)
    for (const p of this.reveals.values()) { for (const m of p.meshes) gate(m, 0); for (const t of p.occluders) { t.uniforms.frvOcc!.value = 0; setOccluderGate(t, false); } }
    const p = id ? this.reveals.get(id) : undefined;
    // (a rule is on: its passes are in the draw list, and what they lay is weighted by the strength the scene eases, frvP.x, so nothing pops; scene/gate.ts is the one place a draw flag is set)
    if (p) { for (const m of p.meshes) gate(m, 1); for (const t of p.occluders) { t.uniforms.frvOcc!.value = 1; setOccluderGate(t, true); } }
  }
  get focusRevealOn(): string | null { return this.revealOn; }
  /** The canvas's pixel ratio (the drawing buffer's, which Settings > Figure detail caps: 1.5 on a 2x screen), so the outline's one-pixel feather and floor are one pixel of the buffer drawn, not of the screen. */
  setDpr(d: number): void { for (const o of this.objects) if (o.ink.uniforms.dpr) o.ink.uniforms.dpr.value = d; }

  /** Organ depth on or off (Settings > Figure depth): the baked crease and contact shade and the soft light. It eases in with the clock; `instant` takes it at once (the first call). */
  setDepth(on: boolean, instant = false): void { this.depthGoal = on ? 1 : 0; if (instant) this.fillInstant = true; }

  private readonly poles = new Map<string, [Vector3, Vector3]>();
  /** The two poles of an organ's long axis where the organ is drawn now (scene units), into `a` and `b`: false when the organ is not built. A length caliper stands on these (figure-cards.ts), so it
   *  lands on the organ wherever the placement moved it, at whatever depth, and grows with it (the spleen's size). The poles are the mesh's own vertices (organ-axis.ts), found once. */
  axisEnds(id: string, a: Vector3, b: Vector3): boolean {
    const o = this.byId.get(id);
    if (!o) return false;
    let p = this.poles.get(id);
    if (!p) this.poles.set(id, p = poleEnds(o.toonMesh.geometry));
    placedPoint(o.group, p[0], a); placedPoint(o.group, p[1], b);
    return true;
  }

  applyLook(p: Palette): void { this.palette = p; this.art.applyLook(p); this.dirtyColours = true; }
  /** The blood's colour, the one the bleeding jet wears (disease/paint.ts bloodColour): the stomach's pool takes exactly it, so the stream and the pool are one blood. */
  setBlood(c: RGB): void { this.bloodRGB = c; this.dirtyColours = true; }
  private bloodRGB: RGB | null = null;
  /** How full the pool stands (poolFill, eased): the jet lands on the level this gives, so the stream never lands above or below the pool's own surface. */
  get poolShown(): number { return this.pool.value; }
  /** The stream's run through the stomach (jet.ts RUN: each ring's x, y, radius and depth) and how much of it shows (0..1). The stomach's wash is
   *  opened along its silhouette on the screen (organ-shader.ts),
   *  so the stream, which runs inside, is seen through the wall from every camera: `writeStreamWindow` projects it at draw time. */
  setStreamRun(run: ArrayLike<number>, open: number): void {
    for (let i = 0; i < RUN_POINTS * 4; i++) this.streamRun[i] = run[i]!;
    this.streamOpen = open;
  }
  private readonly streamRun = new Float32Array(RUN_POINTS * 4);
  private streamOpen = 0;
  private readonly _w = new Vector3();
  /** Puts the stream's run in the stomach's uniforms as pixels of the figure target (`tw` x `th`) seen by `cam`, `share` of it shown (the organs' own fade). */
  writeStreamWindow(cam: Camera, tw: number, th: number, share: number): void {
    const st = this.byId.get('stomach');
    if (!st) return;
    const u = st.toon.uniforms, pts = u.poolRun!.value as Vector4[], win = u.poolWin!.value as Vector2, k = this.streamOpen * share, v = this._w;
    if (!(k > 0.001)) { win.y = 0; return; }
    const right = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0).normalize(), c = new Vector3(), o = new Vector3();
    let unit = 0;
    for (let i = 0; i < RUN_POINTS; i++) {
      const x = this.streamRun[i * 4]!, y = this.streamRun[i * 4 + 1]!, r = this.streamRun[i * 4 + 2]!, z = this.streamRun[i * 4 + 3]!;
      c.set(x3(x), y3(y), z).project(cam);
      v.set(x3(x), y3(y), z).addScaledVector(right, 1 / 300).project(cam);   // (one figure unit to the camera's right)
      const px = Math.hypot((v.x - c.x) * 0.5 * tw, (v.y - c.y) * 0.5 * th);
      if (!(c.z < 1) || !Number.isFinite(px)) { win.y = 0; return; }
      unit = px;
      pts[i]!.set((c.x * 0.5 + 0.5) * tw, (c.y * 0.5 + 0.5) * th, r * px, 0);
    }
    o.set(0, 0, 0);
    win.set(unit, k);
  }
  /** How far the bleed's ripples and the mound where the stream lands stand (0..1, eased with the bleed): the stream's end reads the same number as the shader's mound. */
  get rippleShown(): number { return this.ripple.value; }
  /** The organ outline is in the figure's units (ORGAN_INK_VS), so it needs no phone trim: keep 2D's 1.1 (kidney 1.4) on every device. */
  setPhone(phone: boolean): void { this.phone = phone; for (const [id, o] of this.byId) { o.setPhone(phone); o.ink.uniforms.px!.value = ORGAN_STYLE[id]!.px; } }
  /** The organs' dim besides the lens's, 0..1: its goal (eased by the clock in `update`), and the eased value the ascites' pool reads. */
  setFigureDim(k: number): void { this.figureDimGoal = k; }
  get figureDim(): number { return this.figureDimE.value; }
  /** The liver's shown cirrhosis, congestion and tint (the eased values the organs are drawn from). */
  get liverShown(): { readonly cirrhosis: number; readonly congestion: number } { return this.liverFollow.shown; }
  /** The liver's group, its geometry (reshaped in place by the scarring) and its dissolve uniform: the weeping lies on it (disease/weep.ts). Null until the organs are built. */
  get liverParts(): { group: Object3D; geometry: BufferGeometry; fade: { value: number } } | null {
    const lv = this.byId.get('liver');
    return lv && this.liverGeometry ? { group: lv.group, geometry: this.liverGeometry, fade: lv.toon.uniforms.fade as { value: number } } : null;
  }
  /** The next frame lands every ease at once (the snapshot's finish: a lens's grey from the slide before is not left half way). */
  landAtOnce(): void { this.instant = true; }
  /** A lens other than Pressure greys the organs (organ-dim.js: saturation 0.12, opacity 0.72) and eases in 420 ms (D_SURFACE). */
  setLensGrey(on: boolean): void { this.grey = on; }
  /** The turn's quiet depth (0..1 in steps): the organs' wash eases toward the page; repaints only when the step changes. */
  setQuiet(q: number): void { if (q !== this.quiet) { this.quiet = q; this.dirtyColours = true; } }
  /** The patient's disease for the next frames. `instant` takes it at once (a new patient, the first frame: nothing eases across a jump). */
  setBody(t: BodyTargets, instant = false): void {
    this.body = t; if (instant) this.instant = true;
    this.prebakeLiver(t);
  }
  /** A slide that lands on a scarred liver: its texture is laid in the idle slots from the moment the slide asks (the landing and its fades), not when the figure first shows it. */
  private prebakeLiver(t: BodyTargets): void {
    const lv = this.byId.get('liver'), shape = this.liverShape;
    if (!lv || !shape || this.prebaking || liverSurface(t.cirrhosis).nod <= 0.004 || lv.toon.uniforms.nodTex!.value !== NO_TEX) return;
    this.prebaking = true;
    const bk = this.liverBake ??= new LiverBake();
    whenQuiet(() => {
      if (this.liverShape !== shape) { this.prebaking = false; return true; }
      const done = shape.warm(6) && bk.step(6);
      if (done) this.prebaking = false;
      return done;
    }, { tag: 'liver-prebake', delayMs: 0 });
  }
  private prebaking = false;

  /** The frame's time record its parts' laps go into, 'organs: ...' (the disease layer hands the scene's systemMs on); none when the layer stands alone. */
  parts: Record<string, number> | null = null;
  /** The eased values the organs' paint reads, in one list (compared before and after a frame that lands them at once). */
  private easedNow(): number[] {
    return [this.dimmed.value, this.figureDimE.value, this.sat.value, this.blood.value, this.pool.value, this.ripple.value, this.spleenScale.value, this.ghost.value, this.infarct.value];
  }
  /** Steps everything; true while something moves (draw another frame). */
  update(now: number, motionDt?: number): boolean {
    const lap = this.parts ? lapTimer(this.parts) : (_: string): void => {};
    // (`motionDt`: the frame's motion in ms by the clock's one stall rule; without it, a hand-turned call keeps its own 0.1 s cap)
    const dt = motionDt !== undefined ? Math.max(0, motionDt) / 1000 : this.lastClock < 0 ? 0.016 : Math.min(clock.hitchCap(100) / 1000, (now - this.lastClock) / 1000);
    this.lastClock = now;
    const sw = this.fillInstant; this.fillInstant = false;
    let eased = this.depthE.to(this.depthGoal, dt, sw);
    this.uDepth.value = this.depthE.value;
    const t = this.body;
    if (!t) { if (this.dirtyColours) { this.paint(); this.dirtyColours = false; } return eased; }
    // (the static capture (the audit's snapshot method, Print notes' figures) draws a state once with no frames between: every ease lands in that frame, or the organs kept the grey of
    //  the slide before's lens, Circulation 3 after the origin view, 14 Dec. captureStillOn says the figure lands each state at once; the liver's shape snaps with it below)
    const inst = this.instant || captureStillOn(); this.instant = false;
    // (a frame that lands an ease says it is not moving (Eased.to): what it changed is painted all the same, or the last step stayed unpainted, a lens's grey after a long frame)
    const landed = this.easedNow();
    let moving = false;
    // (a scarred liver whose texture the idle slots have not finished: the texture is laid a few ms a frame and the liver's own
    //  ease starts when it is whole, so the scars arrive by the morph they always had and no frame pays for the texture)
    const lv = this.byId.get('liver');
    // (the shape's rest-place numbers likewise: `apply` found them all at once when the idle slots had not (13.7 k vertices of the height field, 10 to 20 ms in node
    //  inside the frame the ease started, a switch to a scarred patient soon after the page opened: tests/first-open-walk.ts); a few ms a frame, the texture after them)
    const shape = this.liverShape, scarred = !!lv && liverSurface(t.cirrhosis).nod > 0.004;
    // (the static capture lays the whole of it in this one frame: it waits on no slice of idle time)
    const slice = captureStillOn() ? 0 : NOD_STEP_MS;
    if (scarred && slice === 0 && shape && !shape.warmed) shape.warm(0);
    const holdLiver = scarred && (shape && !shape.warmed ? (shape.warm(slice), true) : lv!.toon.uniforms.nodTex!.value === NO_TEX && !this.layNodTexture(lv!, slice || Infinity));
    if (holdLiver && shape?.warmed && slice > 0) {   // (the first scarred apply's code run hot on scratch while the liver is held, then the normals' two loops)
      shape.rehearse(1);
      const ix = this.liverGeometry?.index?.array;
      if (ix instanceof Uint16Array || ix instanceof Uint32Array) shape.rehearseNormals(ix, 1);
    }
    lap('organs: liver hold');
    setLiverLaying(this, holdLiver);   // (a still of the figure waits while the liver is held smooth: shared/figure-pending.ts)
    if (inst) this.liverSnap = true;
    if (holdLiver) { moving = true; this.dirtyColours = true; } else { moving = this.liverFollow.follow(t, dt, this.liverSnap) || moving; this.liverSnap = false; }
    const ls = this.liverFollow.shown;
    const liver = this.byId.get('liver');
    if (liver) {
      if (this.liverShape?.apply(ls.cirrhosis)) { computeVertexNormals(this.liverGeometry!); this.dirtyColours = true; }
      const s = liverShrink(ls.cirrhosis, ls.congestion);   // the figure's own, on the shown values
      const pv = pivot(LIVER_PIVOT, 'liver');
      if (s !== this.shrinkWas) { this.shrinkWas = s; scaleAbout(liver.group, pv, s); this.dirtyColours = true; }   // (repainted only when the liver's own size changed: every organ's colours and the liver's vertex paint were redone in every frame)
    }
    lap('organs: liver shape');
    const sp = this.byId.get('spleen');
    if (sp) {
      moving = this.spleenScale.to(t.spleenScale, dt, inst) || moving;
      // (it grows from its upper pole: the top, the lateral wall and the back stay put, organ-axis.ts growPivot)
      const s = this.spleenScale.value, pv = this.spleenPivot ??= growPivot(sp.toonMesh.geometry);
      scaleAbout(sp.group, pv, s);
      moving = this.ghost.to(t.splenicRx === 2 ? SPLENIC_GHOST : 1, dt, inst) || moving;
      moving = this.infarct.to(t.splenicRx === 1 ? 1 : 0, dt, inst) || moving;
    }
    moving = this.stepLobe(dt, inst) || moving;
    moving = this.dimmed.to(this.grey ? LENS_GREY.dim : 1, dt, inst) || moving;
    moving = this.figureDimE.to(this.figureDimGoal, dt, inst) || moving;
    moving = this.sat.to(this.grey ? LENS_GREY.sat : 1, dt, inst) || moving;
    moving = this.blood.to(t.bleed.active ? 1 : 0, dt, inst) || moving;
    if (t.bleed.active) moving = this.pool.to(poolFill(t.bleed.total), dt, inst) || moving;
    moving = this.ripple.to(t.bleed.active ? 1 : 0, dt, inst) || moving;
    lap('organs: eases');
    if (this.easedNow().some((v, i) => v !== landed[i])) this.dirtyColours = true;
    if (moving || this.dirtyColours) { this.paint(); this.dirtyColours = false; }
    lap('organs: paint');
    const rip = this.stepRipple(now);
    // (which part kept the layer moving, for the snapshot log)
    this.whyMoving = [holdLiver && 'liver-texture', moving && 'eases', eased && 'depth', rip && 'ripple'].filter(Boolean).join('+');
    return rip || moving || eased;
  }
  /** What kept the last update moving (diagnosis only). */
  whyMoving = '';
  /** The last update moved only because the stomach pool's ripple goes round (nothing eased): ambient, like the ascites surface's ripple. */
  get rippleOnly(): boolean { return this.whyMoving === 'ripple'; }

  /** How far the spleen has gone (0 whole, 1 removed): its ghost's own ease, the one number the dither and the ring and X both read. */
  get spleenGone(): number { return Math.min(1, Math.max(0, (1 - this.ghost.value) / (1 - SPLENIC_GHOST))); }
  /** How far the spleen is changed by a procedure (0 whole, 1 embolized or removed): the larger of the infarct's and the removal's
   *  own eases. The pinned-organ glow leaves by it (highlight.ts OrganPins.dropGlow). */
  get spleenAltered(): number { return Math.max(this.infarct.value, this.spleenGone); }
  /** Where the removed spleen's ring and X stand: the organ's middle (in the organ group's parent); null until the spleen is built.
   *  The mark's size is a label's (EmbolMarks.setSpleen), not the organ's. */
  spleenMark(): { c: number[] } | null {
    const sp = this.byId.get('spleen');
    if (!sp) return null;
    const g = sp.toonMesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!.clone().applyMatrix4(sp.group.matrix);
    return { c: [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2] };
  }

  /** The caudate lobe on a slide about it (2D stage.js caud.show): `on` shows it, eased. `grown` (0..1, from its veins' flow: network.ts feederLive 'caudate') sets how far it has enlarged about its anchor (CAUDATE.grow). */
  setCaudate(on: boolean, grown: number, instant = false): void {
    this.lobeGoal = on ? 1 : 0; this.lobeGrowGoal = Math.min(1, Math.max(0, grown));
    if (instant) { this.lobeShown.value = this.lobeGoal; this.lobeGrown.value = this.lobeGrowGoal; this.applyLobe(); }
  }
  /** The body's dissolve (the dive, the Circuit's change) for every organ: the lobe wears it with its own share. */
  setFade(f: number): void {
    this.bodyFade = f; for (const o of this.objects) if (o !== this.byId.get('caudate')) o.setFade(f); this.applyLobe();
    this.skipEmptyDepthPass(f);
  }
  private preOff: boolean | null = null;
  /** The gut's depth pass draws nothing below a body fade of one half: organPreFs discards `vA * fade < 0.5`, vA is at most 1 and no colour is written.
   *  So below it the draw is taken off the figure's pass (its map pass is untouched): same pixels, fewer draw calls.
   *  tests/empty-draws-skipped.test.ts counts them. Written only when the answer changes. */
  private skipEmptyDepthPass(f: number): void {
    const off = f < PRE_DEPTH_MIN_FADE;
    if (off === this.preOff) return;
    this.preOff = off;
    // (off the figure's pass by its layer, as the crossing shadow is: the visible-write ratchet holds)
    for (const o of this.objects) for (const c of o.group.children) if (c.name === 'gut-depth') { if (off) c.layers.disable(0); else c.layers.enable(0); }
  }
  get caudateShown(): number { return this.lobeShown.value; }
  private stepLobe(dt: number, inst: boolean): boolean {
    const a = this.lobeShown.to(this.lobeGoal, dt, inst), b = this.lobeGrown.to(this.lobeGrowGoal, dt, inst);
    this.applyLobe();
    return a || b;
  }
  private lobeKey = '';
  private applyLobe(): void {
    const o = this.byId.get('caudate');
    if (!o) return;
    const f = this.lobeShown.value * this.bodyFade, k = `${f}|${this.lobeGrown.value}`;
    o.group.visible = f > 0.001;   // (every call: the scene's change of view shows every organ's group, the lobe's share is its own)
    if (k === this.lobeKey) return;
    this.lobeKey = k;
    o.setFade(f);
    // 2D's scale(1 + grow * k) about CAUDATE.anchor: x and y only, the dome keeps its height
    const [sx, sy] = caudateScale(this.lobeGrown.value), [ax, ay] = caudateAnchor3();
    o.group.scale.set(sx, sy, 1); o.group.position.set(ax * (1 - sx), ay * (1 - sy), 0);
  }

  private liverBake: LiverBake | null = null;
  private liverSnap = false;
  private shrinkWas = NaN;
  /** The scarred liver's texture, made a few ms at a time (the idle slots have been laying it since the liver was built):
  *  the texture goes to the shader once it is whole, and until then the nodules stay out (nodIn). */
  private layNodTexture(o: CelObject, ms: number): boolean {
    const bk = this.liverBake ??= new LiverBake();
    if (!bk.step(ms)) return false;
    const tex = new DataTexture(bk.out, TEX_PW, TEX_PH, RedFormat);   // (one channel, the light: liver-texture.ts)
    tex.name = 'liver nodules'; tex.unpackAlignment = 1; tex.magFilter = LinearFilter; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    o.toon.uniforms.nodTex!.value = tex;
    return true;
  }
  private paint(): boolean {
    const p = this.palette;
    if (!p) return false;
    // the organs lie on the page, not on a plate (2D's #backdrop is off): a dimmed or ghosted organ goes toward the page
    const page = rgbOf(p.bg), dark = p.highlight === 'white';
    // (the blood is the jet's own colour, handed in by the disease layer: disease/paint.ts bloodColour. The fallback is only for a layer used alone.)
    const k = { plate: page, dark, bleed: this.bloodRGB ?? rgbOf('#8E1A20'), bg: page };
    for (const [id, o] of this.byId) {
      const s: OrganState = { ...PLAIN, sat: this.sat.value, dim: this.dimmed.value * this.figureDimE.value, quiet: this.quiet };
      if (id === 'liver') {
        const ls = this.liverFollow.shown, nod = liverSurface(ls.cirrhosis).nod;
        // (update() holds the ease until the texture is whole; this finishes it only for a paint that did not come through there)
        if (nod > 0.004 && o.toon.uniforms.nodTex!.value === NO_TEX) this.layNodTexture(o, Infinity);
        s.congestion = ls.congestion; s.tint = ls.tint; s.cirrhosisNod = nod;
      }
      // a removed spleen thins out by dither and keeps GONE_COLOUR of its colour (infarct.ts); the share is the ghost's own ease, 1 whole to 0 gone
      const gone = id === 'spleen' ? Math.min(1, Math.max(0, (1 - this.ghost.value) / (1 - SPLENIC_GHOST))) : 0;
      if (id === 'spleen') s.ghost = 1 + (GONE_COLOUR - 1) * gone;
      const st = ORGAN_STYLE[id]!, og = p.organs.tones[st.og];
      const t1 = rgbOf(og[0]), t2 = rgbOf(og[1]), base = mix(t1, t2, 0.5);
      if (id === 'liver') { const cel = celLook(); setLiverTint({ rgb: rgbOf(cel.colour), a: cel.a }); }
      const c = organColour(base, s, k);
      this.setColours(id, o, organColour(t1, s, k), organColour(t2, s, k), c, organInk(rgbOf(og[2]), s, k), st.inkA, organLayerAlpha(p, id), page, p.organs, s.dim * s.ghost);
      this.art.setState(id, s, k, p);
      o.ink.uniforms.px!.value = ORGAN_STYLE[id]!.px;
      if (id === 'stomach') this.paintPool(o, c, organColour(base, { ...s, blood: this.blood.value }, k));
      if (id === 'liver') {
        // the scarred liver is ONE colour (`color`, set above); the septum, the dome's light and tone are per pixel
        // (sepDelta, nodAmt, the baked texture): no per-vertex colour
        let wall = organColour(base, { ...s, septum: 1 }, k);
        wall = mix(c, rgbOf(og[2]), 0.8 * s.cirrhosisNod * celLook().ink);   // the cel's line is the organ's own ink tone, bold
        (o.toon.uniforms.sepDelta!.value as Vector3).set(wall[0] - c[0], wall[1] - c[1], wall[2] - c[2]);
        o.toon.uniforms.nodAmt!.value = s.cirrhosisNod;
        o.toon.uniforms.shadeK!.value = 1 - s.cirrhosisNod * rawNormalShare();
        // (the strip follows the smooth normal's share: the scarred liver's bumps light it, as much as the look says)
        if (o.toon.userData.hasRim) o.toon.uniforms.rimW!.value = o.toon.uniforms.shadeK!.value;
      }
      if (id === 'spleen') {
        // the embolized spleen's wedges (infarct.ts) are per pixel: the look's pale tone and the organ's ink go in as uniforms,
        // the amount eases with the infarct, and the dither's coverage with the removal
        const u = o.toon.uniforms, ia = u.infA!.value as Vector4, pale = [p.organs.light[0]! / 255, p.organs.light[1]! / 255, p.organs.light[2]! / 255], line = organInk(rgbOf(og[2]), s, k);
        ia.x = this.infarct.value; ia.y = 1 + (GONE_COVER - 1) * gone; ia.z = gonePx(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
        (u.infPale!.value as Vector3).set(pale[0], pale[1], pale[2]); (u.infLine!.value as Vector3).set(line[0], line[1], line[2]);
      }
    }
    return false;
  }

  /** The pool's ripples run on the clock: their height (eased with the bleed) and phase go to the stomach's shader every frame while they show, and nothing else is repainted for them.
   *  True while they show (another frame is wanted); false once they have died away (the height is written 0 once, and nothing is asked for). */
  private stepRipple(now: number): boolean {
    const st = this.byId.get('stomach');
    if (!st) return false;
    const pl = st.toon.uniforms.poolLand!.value as Vector4, on = this.ripple.value > 0.004 && this.blood.value > 0.004;
    if (!on && pl.z === 0) return false;
    pl.z = on ? this.ripple.value : 0; pl.w = ((now / 1000) * RIPPLE_HZ % 1) * 2 * Math.PI;
    return on;
  }

  /** The stomach's pool of blood: the level, the landing and the colour it moves the wash by, written as uniforms for the organ shader (organ-shader.ts) to draw per pixel; nothing per vertex.
   *  `c` is the organ's one colour, `bloody` the same wash with the blood in it (it eases in and out with the bleed, so the pool's colour does). */
  private paintPool(o: CelObject, c: RGB, bloody: RGB): void {
    const u = o.toon.uniforms, a = u.poolA!.value as Vector4;
    if (this.blood.value <= 0.004 || !this.body) { a.z = 0; return; }
    const b = u.box!.value as Vector4, q = poolUniforms([b.x, b.y, b.z, b.w], this.pool.value, this.body.bleed);   // (the stomach's box where it is drawn: the stream lands at its scene x, so the mound is laid by the same box; the 2D figure's box put it 16% off)
    a.set(q.level, q.unitsPerBox, this.blood.value, q.flow);
    const pl = u.poolLand!.value as Vector4; pl.x = q.landX; pl.y = q.landHalf;   // (z and w, the ripples, are the clock's: stepRipple)
    (u.poolFade!.value as Vector2).set(...poolFadeBox([b.x, b.y, b.z, b.w]));   // (the pool's fade toward the duodenum, in the box's x: the figure's own x of the funnel's wide end and of the bend)
    (u.poolDelta!.value as Vector3).set(bloody[0] - c[0], bloody[1] - c[1], bloody[2] - c[2]);
    // the blood as the jet is drawn (disease/paint.ts recolour): its colour and its shade (colour x the look's shade, 8% toward the ink)
    const p = this.palette!, ink = rgbOf(p.ink), sh = (v: number, i: number): number => v * p.shade * 0.92 + ink[i]! * 0.08;
    (u.poolBlood!.value as Vector3).set(bloody[0], bloody[1], bloody[2]);
    (u.poolShadeC!.value as Vector3).set(sh(bloody[0], 0), sh(bloody[1], 1), sh(bloody[2], 2));
  }

  /** The painter's uniforms: the two gradient stops, the organ's one colour (what the vertex paint is measured from), the page, the layer, and the outline:
   *  the wash's is the organ's own third tone at its alpha under the layer, pre-mixed against the page (2D: .62 × .55, so about a third); the cel's is the organ's own ink tone, bold. */
  private setColours(id: string, o: CelObject, t1: RGB, t2: RGB, c: RGB, o3: RGB, inkA: number, layer: number, page: RGB, og: OrganTones2D, shown: number): void {
    const u = o.toon.uniforms;
    (u.o1!.value as Color).setRGB(t1[0], t1[1], t1[2]); (u.o2!.value as Color).setRGB(t2[0], t2[1], t2[2]); (u.o3!.value as Color).setRGB(o3[0], o3[1], o3[2]);
    (u.color!.value as Color).setRGB(c[0], c[1], c[2]); (u.page!.value as Color).setRGB(page[0], page[1], page[2]);
    u.layer!.value = layer;
    (u.ogLight!.value as Vector4).copy(rgba(og.light)); (u.ogDark!.value as Vector4).copy(rgba(og.dark)); (u.volShade!.value as Vector4).copy(rgba(og.volShade));
    // #ogVol's two ends (its light is --light-ink at its stop's opacity, its shade the volume shade at its own) and the form's steps (the atrium's fainter: 2D .organ-heart-ra)
    const v = og.vol, st = ORGAN_STYLE[id]!;
    (u.volLight!.value as Vector4).copy(rgba(v.light)); (u.volShade!.value as Vector4).set(og.volShade[0] / 255, og.volShade[1] / 255, og.volShade[2] / 255, v.shadeA);
    (u.volGeo!.value as Vector4).set(v.cx, v.cy, v.r, v.lightEnd); u.volShadeAt!.value = v.shadeStart;
    (u.shadeSteps!.value as Vector3).set(...(st.atrium ? [og.raShade, og.raShade, og.raShade] : og.shade) as [number, number, number]);
    u.rimK!.value = st.noRim ? 0 : st.atrium ? og.raRim : og.rim;   // (no rim light on the liver and the stomach: too shiny)
    const ink = mix(page, o3, inkA * layer);   // (the organ's own third tone at its alpha under the layer, pre-mixed against the page)
    (o.ink.uniforms.color!.value as Color).setRGB(ink[0], ink[1], ink[2]);
    // a pinned or tapped organ's heavy line is the organ's own colour, brighter (never the vessel's white: highlightColour is white on the dark looks, which an organ must not take)
    const hi = organSelectLine(c, o3, this.palette?.highlight === 'white');
    (o.ink.uniforms.hiColor!.value as Color).setRGB(hi[0], hi[1], hi[2]);
    const seat = this.seats.get(id);
    if (seat) {
      // 2D's .org-ao seat
      (seat.uniforms.color!.value as Color).setRGB(og.ao[0] / 255, og.ao[1] / 255, og.ao[2] / 255);
      seat.uniforms.inkA!.value = og.ao[3] * layer * shown ;   // in the organ's group: at the layer's opacity, and as faded as the organ
      seat.uniforms.px!.value = og.aoW / 2;                             // the stroke is centred on the outline: its outer half shows
      const m = o.group.children.find((c) => c.name === 'org-ao'); if (m) m.visible = (seat.uniforms.inkA!.value as number) > 0.0005;
    }
  }

  /** The gut floats up on ascites: the bowel moves up by `units` of the 2D figure (drawAscites: -bulge / 34 * 26). */
  setBowelLift(units: number): void { const b = this.byId.get('bowel'); if (b) b.group.position.y = units / 300; }

  /** The organ a pointer ray hits first among the ones that take a tap (liver, heart with its atrium, spleen: pick.ts), as the 2D organ id the tap opens, and where (scene x). Null for none. */
  pick(rc: Raycaster): { id: 'liver' | 'heart' | 'spleen'; x: number } | null {
    const meshes = [];
    for (const [id, o] of this.byId) {
      if (!PICK_OF[id] || !o.group.visible) continue;
      o.group.updateWorldMatrix(true, false);
      o.toonMesh.geometry.computeBoundingSphere();   // (the liver's shape changes with cirrhosis: the sphere the ray tests first is made anew, never kept from the healthy one)
      meshes.push(o.toonMesh);
    }
    const hit = rc.intersectObjects(meshes, false)[0];
    if (!hit) return null;
    for (const [id, o] of this.byId) if (o.toonMesh === hit.object) return { id: PICK_OF[id]!, x: hit.point.x };
    return null;
  }

  /** The gut part a pointer ray hits first (the approved placement's tubes, and the stomach), as its id, and where (scene x); null for none. Hidden or faded parts are never hit. The figure's own tap (pick) still takes only the
   *  liver, the heart and the spleen, as 2D does: this tells a tap on the gut apart for a caller that wants to say which part it is. */
  pickGut(rc: Raycaster): { id: 'stomach' | 'duodenum' | 'bowel' | 'colon'; x: number } | null {
    const meshes = [];
    for (const id of GUT_GROUP) { const o = this.byId.get(id); if (o && o.group.visible && o.fade > 0.02) { o.group.updateWorldMatrix(true, false); meshes.push(o.toonMesh); } }
    const ids = ['stomach', 'duodenum', 'bowel', 'colon'] as const;
    for (const hit of rc.intersectObjects(meshes, false)) {
      const id = ids.find((k) => this.byId.get(k)?.toonMesh === hit.object);
      const cut = (hit.object as Mesh).geometry.getAttribute('cutA');   // (the stomach's part inside the duodenum's funnel is not drawn: a ray through it hits what is drawn)
      if (id && !(cut && hit.face && cut.getX(hit.face.a) < 0.5)) return { id, x: hit.point.x };
    }
    return null;
  }

  /** The 2D organs this layer draws, for the parity table. */
  get ids(): string[] { return [...this.byId.keys()]; }

  dispose(): void {
    this.lodWait?.(); this.lodWait = null;
    setLiverLaying(this, false); for (const o of this.objects) o.dispose(); for (const m of this.seats.values()) m.dispose(); this.art.dispose(); }
}
