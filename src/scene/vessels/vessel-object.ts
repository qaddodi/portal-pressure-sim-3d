import { FAINT_ONLY_LAYER, ORDER, VESSEL_LAYER, sinks } from '../compositor.ts';
import { CIRC_ARTERY, CIRC_BED, MIN_PX } from '../circuit/width.ts';
import { INSPECT, vdbgDefines, vdbgUniforms } from './debug-view.ts';
import { HI_NONE } from '../materials/shaders.ts';
import { markBlends, setBlendState } from '../materials/warm.ts';
import { ORGAN_VEIL_U } from '../organ-veil/uniforms.ts';
import { BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DoubleSide, FloatType, FrontSide, LinearSRGBColorSpace, MaxEquation, Mesh, Sphere, NearestFilter, OneFactor, RGBAFormat, ShaderMaterial, Vector2, Vector3, Vector4, type Texture } from 'three';
import { CelObject, type CelOptions, type CelShared, rawColor } from '../materials/cel.ts';
import { PALETTES, type Palette } from '../palette.ts';
import { VESSEL_FS, VESSEL_VS } from './shaders.ts';
import type { BloodShared } from '../blood/field.ts';
import { CLOT_TONES } from '../disease/clot-uniforms.ts';
import { CHEV_UNIFORMS } from '../blood/chevron-glsl.ts';
import type { MapGuest } from '../circuit/map-sewn.ts';
import { LENS_SHARED, LENS_TOKENS } from '../lenses/tokens.ts';
import type { LookId } from '../palette.ts';
import { CIRCUIT_ATTRIBUTES, withCircuitAttributes } from '../circuit/geometry.ts';
import { CASING, RIM_A, RIM_INK, SHADOW, SHADOW_DEPTH, SHADOW_DEPTH_MAP, SHADOW_PX } from './cel-ink.ts';
import { markVesselStencil, shadowStencil } from './stencil-mark.ts';
import type { SeamCurve } from './seams.ts';
import { CEL_STYLE } from '../cel-style.ts';
import type { CircuitShared } from '../circuit/uniforms.ts';
import { cavaWholeAlpha } from './fades.ts';
import { SKIN_CUT_C_NONE, SKIN_CUT_NONE, SKIN_HIDDEN, SKIN_HOLE_NONE } from './skin/types.ts';
import { GLOW_LAYER } from '../glow.ts';
import type { BoundsKeeper, Displacement } from '../bounds.ts';
import { attributeMax, tubeDisplacement } from '../bounds.ts';
type Pt3 = { x: number; y: number; z: number };

/** Uniforms every vessel shares: the two lens textures held for the crossfade, their stream colours, and the cross-fade itself. */
export interface LensShared {
  lensGradA: { value: Texture }; lensLaneA: { value: Texture }; lensModeA: { value: number }; lensRawA: { value: number };
  lensGradB: { value: Texture }; lensLaneB: { value: Texture }; lensModeB: { value: number }; lensRawB: { value: number };   // (lensRaw: 1 when that set's colours are authored as drawn, the pressure ramp: cel-glsl.ts tubeRawK)
  laneColA: { value: Vector3[] }; laneColB: { value: Vector3[] };
  lensMix: { value: number };
}

export function createLensShared(): LensShared {
  const blank = (): Texture => { const t = new DataTexture(new Float32Array([0, 0, 0, 0]), 1, 1, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const lanes = () => Array.from({ length: 5 }, () => new Vector3());
  return {
    lensGradA: { value: blank() }, lensLaneA: { value: blank() }, lensModeA: { value: 0 }, lensRawA: { value: 0 },
    lensGradB: { value: blank() }, lensLaneB: { value: blank() }, lensModeB: { value: 0 }, lensRawB: { value: 0 },
    laneColA: { value: lanes() }, laneColB: { value: lanes() },
    lensMix: { value: 1 },
  };
}

export interface VesselOptions extends Omit<CelOptions, 'tone'> {
  tone: 'portal' | 'sys' | 'artery';
  /** the vessel's texel in the lens textures (its topology edge index) */
  lensIndex: number;
  /** how the width follows the engine's diameter (network.ts widthKind) */
  widthKind: 0 | 1 | 2;
  /** arteries keep their own colour under every lens (the figure's rule) */
  artery?: boolean;
  /** the width in the Circuit (see circuitWidth): map units, or -1 for the engine's diameter; 1 when circBoost applies; the least width. Default by `widthKind`. */
  circW?: readonly [number, number, number, number];
  /** the Circuit rounds the vessel's start and/or end (1): the ends nothing joins */
  circCap?: readonly [number, number];
  /** the vessel casts the crossing shadow (cel-ink.ts SHADOW): one extra draw of its own tube, the SHADOW program. The anatomy's and the map's vessels do; a liver bed's lanes and the strands do not. */
  shadow?: boolean;
}

/** widthAt at the Circuit (t = 1): a vein clamp(vesselPx(D) * 0.95, 6, 15) and the boost, an artery 3 (finer shunts less), a liver bed 8 and the boost. */
export const circuitWidth = (widthKind: 0 | 1 | 2, fine = 1): readonly [number, number, number, number] => (widthKind === 1 ? [CIRC_ARTERY * fine, 0, 0, MIN_PX.artery] : widthKind === 2 ? [CIRC_BED, 1, 0, MIN_PX.bed] : [-1, 1, 0, MIN_PX.vein]);

/** Every per-vertex attribute a built tube carries for the vessel shader. `lensR` (a fan's stretch of the host's colour ramp) and `tipK` (a fan's fading tip) were left off this list, so `withRk` dropped them and every course of a fan wore the whole ramp
 *  from its own start (a pink-to-violet step at every fork) and none faded: one list, and tests/fan-joins.test.ts reads it against what buildTubes makes. */
export const TUBE_ATTRIBUTES = ['position', 'normal', 'uv', 'tang', 'rk', 'rkc', 'nbr', 'lensR', 'tipK'] as const;
/** The tube's geometry with the attributes the vessel shader reads (a missing `rk`, the tube's radius share, is 1). One copy: the outline is part of the tube (vessels/shaders.ts), not a second mesh. */
export function withRk(g: BufferGeometry): BufferGeometry {
  const out = new BufferGeometry();
  for (const name of [...TUBE_ATTRIBUTES, ...CIRCUIT_ATTRIBUTES]) {
    const a = g.getAttribute(name);
    if (a) out.setAttribute(name, a.clone());   // (a copy: reshape writes in place)
  }
  const n = g.getAttribute('position').count;
  if (!g.getAttribute('rk')) out.setAttribute('rk', new BufferAttribute(new Float32Array(n).fill(1), 1));
  if (!g.getAttribute('rkc')) out.setAttribute('rkc', out.getAttribute('rk')!.clone());   // (a tube built without the map's own radius share draws the map at the body's)
  const idx = g.getIndex();
  if (idx) out.setIndex(idx.clone());
  else {
    const ix = new Uint32Array(n);
    for (let i = 0; i < n; i++) ix[i] = i;
    out.setIndex(new BufferAttribute(ix, 1));
  }
  withCircuitAttributes(out);   // (a vessel with no map course carries zeros: it stays where it is in the Circuit's change and fades, circuit/shader.ts)
  out.computeBoundingSphere();
  return out;
}

/** `out[lo..hi)` the way `t` from `A` to `B`: a small function of its own so the engine makes it fast on its first few calls (inside `reshapeLerp` a 60,000-float span ran 15 ms before it did). */
export function lerpSpan(out: Float32Array, A: Float32Array, B: Float32Array, lo: number, hi: number, t: number): void {
  for (let i = lo; i < hi; i++) out[i] = A[i]! + (B[i]! - A[i]!) * t;
}
/** Every 3 values of `out[lo..hi)` made a unit vector (a blended normal or tangent). */
export function unitSpan(out: Float32Array, lo: number, hi: number): void {
  for (let i = lo; i < hi; i += 3) { const x = out[i]!, y = out[i + 1]!, z = out[i + 2]!, l = Math.sqrt(x * x + y * y + z * z) || 1; out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l; }
}

/** The attributes `reshape` and `reshapeLerp` write. */
export const RESHAPE_ATTRIBUTES = ['position', 'normal', 'uv', 'tang', 'rk', 'rkc', 'nbr'] as const;
/** A key frame of a vessel's shape: its reshape attributes and the course's length. */
export interface ReshapeFrame { arrays: Map<string, Float32Array>; length: number }
/** What a blend between two key frames touches, worked out once for the pair (vessel-object.ts lerpPlanSteps). */
export interface LerpPlan { a: ReshapeFrame; b: ReshapeFrame; spans: { name: string; lo: number; hi: number; dir: boolean }[]; sphere: { c: [number, number, number]; r: number } | null }

/**
 * Which faces every copy of a tube draws (the fill, the glow's mask, the crossing shadow, the veil copy). VESSEL_FS drops every back face (DROP(8), in the body shared by all four programs, before
 * any of them writes), so a copy that rasterised both sides ran the whole fragment program on the far wall of each tube only to throw it away (review 16 Dec, MESH-04: the shadow's 59 draws and
 * every picked glow). Front faces only, one rule for all four; the inspector's "why dropped" paints the back faces, so it draws both. tests/vessel-single-sided.test.ts.
 */
export const VESSEL_SIDE = INSPECT ? DoubleSide : FrontSide;

export { FAINT_ONLY_LAYER };   // (numbered in compositor.ts, with every other camera layer)
/** The draw order of a vessel's veil copy (over the organs, after the vessels): what a clot in a vein behind the organs follows (disease/clots.ts). */
export const VEIL_ORDER = ORDER.vesselVeil;
/** The copies' shares of a vessel that is not behind the organs, or one that is shown whole: its front copy alone (`copyShares`). */
const COPIES_FRONT: readonly [number, number, number] = [1, 0, 0];

const lookOf = (p: Palette): LookId => ((Object.keys(PALETTES) as LookId[]).find((id) => PALETTES[id] === p) ?? 'light');

/** One vessel: the scene's CelObject (highlight, flow-mark fade) with the toon and ink passes merged into one lens- and blood-aware draw. `ink`
 *  stays as the highlight's handle on the uniforms (colour, hiOn, hiDir, ...) but is never drawn. */
/** The uniforms a tube's reach reads live (bounds.ts). */
const tu0 = (m: ShaderMaterial): { inflate: { value: unknown }; hiPx: { value: unknown } } => ({ inflate: m.uniforms.inflate!, hiPx: m.uniforms.hiPx! });

/** A vessel another one meets: its data texel, the diameter its tube was built at, its width rule. */
export interface VesselTie { id: string; index: number; baseD: number; widthKind: number }

export class VesselObject extends CelObject {
  readonly artery: boolean;

  constructor(geometry: BufferGeometry, opts: VesselOptions, shared: CelShared, lens: LensShared, blood: BloodShared, circuit: CircuitShared) {
    super(withRk(geometry), { ...opts, tone: opts.tone === 'artery' ? 'portal' : opts.tone }, shared);
    this.artery = !!opts.artery;
    const old = this.toon;
    const u = old.uniforms;
    const toon = markVesselStencil(markBlends(new ShaderMaterial({ name: 'vessel toon',
      vertexShader: VESSEL_VS,
      fragmentShader: VESSEL_FS,
      precision: 'highp',   // the ink's lateral distance is a device-pixel difference of two large clip-space numbers: never mediump (a phone's default for a missing statement)
      // (the front faces only: VESSEL_FS drops every back face, DROP(8), before it writes anything; the inspector's "why dropped" paints them, so it draws both)
      side: VESSEL_SIDE,
      uniforms: {
        ...u,
        inkColor: { value: new Color() }, shadeK: { value: 0.62 }, dotted: { value: 0 }, inkOn: { value: 1 },
        mapDepth: { value: 0 }, mouthDepth: { value: new Vector2(-1, -1) }, frontDepth: { value: 0 }, shadowPx: { value: SHADOW_PX }, shadowDepth: { value: SHADOW_DEPTH }, shadowDepthC: { value: SHADOW_DEPTH_MAP }, shadowA: { value: SHADOW.light.a }, shadowCol: { value: new Color() }, shadowEnd: { value: new Vector2(0, 0) },
        clotA: { value: new Vector4() }, clotP: { value: new Vector4() }, ...CLOT_TONES,
        liveW: { value: 1 }, skinWeld: { value: new Vector3(1, 1, 1) }, skinWeldC: { value: new Vector2(1, 1) }, lensSmooth: { value: 0 }, lensSpan: { value: new Vector2(0, 1) },
        mateK: { value: new Vector2(1, 1) }, mateCut: { value: new Vector2(0, 1) }, mate0: { value: new Vector3(-1, 1, 0) }, mate1: { value: new Vector3(-1, 1, 0) },
        cmate0: { value: new Vector4(-1, 1, 0, 1) }, cmate1: { value: new Vector4(-1, 1, 0, 1) }, nbrHostOn: { value: new Vector2(0, 0) },
        nbrHostP: { value: Array.from({ length: 6 }, () => new Vector4()) }, nbrHostM: { value: Array.from({ length: 6 }, () => new Vector4(-1, 1, 0, 1)) },
        hostGP: { value: [new Vector4(), new Vector4(), new Vector4()] }, hostGM: { value: Array.from({ length: 3 }, () => new Vector4(-1, 1, 0, 1)) }, nbrGuestOn: { value: 0 },
        cease: { value: new Vector2(0, 0) }, ceaseMax: { value: new Vector2(0, 0) }, bury: { value: new Vector2(0, 0) },
        skinCut: { value: new Vector2(SKIN_CUT_NONE[0], SKIN_CUT_NONE[1]) }, skinCutC: { value: new Vector2(SKIN_CUT_C_NONE[0], SKIN_CUT_C_NONE[1]) },
        skinHole: { value: new Vector2(SKIN_HOLE_NONE[0], SKIN_HOLE_NONE[1]) }, skinHole2: { value: new Vector2(SKIN_HOLE_NONE[0], SKIN_HOLE_NONE[1]) }, nbrOn: { value: 0 },
        nbrMap: { value: 0 }, nbrW0: { value: new Vector4() }, nbrW1: { value: new Vector4() }, nbrMate: { value: new Vector3(-1, 1, 0) },
        stump: { value: new Vector4(0, 0, 0, 0) }, stentU: { value: new Vector4(0, 0, 1, 0) }, braidU: { value: new Vector4(0, 0, 1, 7) }, stentRev: { value: 1 },
        stentT0: { value: 0 }, stentWire: { value: new Vector4(0.9, 0.8, 0.5, 0) }, stentGoldC: { value: new Vector4(0.7, 0.5, 0.1, 0) },
        seamA: { value: [new Vector4(), new Vector4()] }, seamB: { value: [new Vector4(), new Vector4()] }, px: { value: opts.px }, res: shared.res,
        hiColor: { value: new Color() }, hiOn: { value: 0 }, hiDir: { value: 0 }, hiOffset: { value: 0 }, hiAhead: { value: 1 }, hiBehind: { value: 1 },
        hiEnds: { value: new Vector2(HI_NONE, HI_NONE) }, hiFade: { value: 1 }, hiPx: { value: 1.6 },
        markDark: { value: rawColor(LENS_SHARED.chevron) }, markLight: { value: rawColor(LENS_SHARED.chevronLight) }, markRev: { value: rawColor(LENS_TOKENS.light.flowReversed) },
        circT: circuit.circT, circRot: circuit.circRot, circM: circuit.circM, circTrack: circuit.circTrack, circTrackSize: circuit.circTrackSize, circRow: { value: -1 }, circFlat: { value: 0 }, circAnchA: { value: new Vector3() }, circAnchC: { value: new Vector3() }, circBoost: circuit.circBoost, circPerPx: circuit.circPerPx, circW: { value: new Vector4(...(opts.circW ?? circuitWidth(opts.widthKind))) }, circCap: { value: new Vector2(opts.circCap?.[0] ?? 0, opts.circCap?.[1] ?? 0) },
        glowK: { value: 1 }, fadeMode: { value: 0 }, fadeA: { value: new Vector4(0, 1, 1, 1) }, fadeLine: { value: new Vector4(0, 0, 0, 1) }, fadeKeep: { value: 0 },
        mapFade: { value: new Vector3(0, 1, 0) }, cavaEnd: { value: new Vector2(0, 1) }, cavaCut: { value: 0 }, cavaA: { value: 1 },
        solidK: { value: 1 }, veilK: { value: 1 }, veilCopy: { value: 0 }, cavaRef: { value: new Vector2(0, 1) },
        lensUse: { value: this.artery ? 0 : 1 }, streamTex: blood.streamTex, chainTex: blood.chainTex, projY: blood.projY, dpr: blood.dpr, casingA: { value: 0.64 }, quietK: { value: 0 }, wedge: { value: new Vector4(0, 0.02, 0.6, 0) }, wedgeD: { value: new Vector4(0, 0, -1, 0.02) }, wedgeCol: { value: new Color() }, pageCol: { value: new Color() }, casingCircA: { value: 0.64 }, inkColorCirc: { value: new Color() }, rimInk: { value: new Vector4(0, 0, 0, 0) }, widthKind: { value: opts.widthKind }, lensIndex: { value: opts.lensIndex }, smokeOn: { value: 0 },
        lensGradA: lens.lensGradA, lensLaneA: lens.lensLaneA, lensModeA: lens.lensModeA, lensRawA: lens.lensRawA, lensGradB: lens.lensGradB, lensLaneB: lens.lensLaneB, lensModeB: lens.lensModeB, lensRawB: lens.lensRawB,
        laneColA: lens.laneColA, laneColB: lens.laneColB, lensMix: lens.lensMix,
        ...CHEV_UNIFORMS,
        ...vdbgUniforms('tube'),   // (the inspector's view of the tubes: none without ?inspect, debug-view.ts)
        // (the organ veil: organ-veil/, one set shared by every vessel; ovlSink is the vessel's own, the occlusion table's)
        tOrgCol: ORGAN_VEIL_U.tOrgCol, tOrgDep: ORGAN_VEIL_U.tOrgDep, ovlP: ORGAN_VEIL_U.ovlP, ovlC: ORGAN_VEIL_U.ovlC, ovlSink: { value: 0 },
      },
      defines: vdbgDefines(),
    })));
    old.dispose();
    // One mesh, one material, one draw: the outline is part of the tube (the vertex stage builds it ink wider than its lumen, the fragment stage paints the band), so it is continuous by construction.
    this.toonMesh.material = toon;
    // THE TUBE'S BOUNDS (bounds.ts): the body course's sphere, padded by what the vertex stage can add (a live width, the line, the crossing shadow's band); in the Circuit the vertices stand on the map, far from that
    // sphere, so the keeper leaves the tube to be drawn whole while the Circuit is on (a vessel was culled once the camera came in on the map and its body sphere left the view)
    this.bounds = shared.bounds;
    this.reach = tubeDisplacement((opts.vessel?.radius ?? 0) * attributeMax(this.toonMesh.geometry, 'rk'), tu0(toon));
    this.bounds.add(this.toonMesh, this.reach);
    (this as unknown as { toon: ShaderMaterial }).toon = toon;
    // the ink is part of this draw now: its mesh goes, and `ink.uniforms` becomes the handle on the merged material's own uniforms
    this.group.remove(this.group.children[0]!);
    toon.uniforms.nbrRoute = { value: new Vector4(-1, 1, 0, 1) };
    this.toon.uniforms.nbrMate2 = { value: new Vector4(-1, 1, 0, 1) };   // (a fork host's second mate: none until neighbour.ts secondMateOf names one)
    const iu = this.ink.uniforms, tu = toon.uniforms;
    iu.color = tu.inkColor!; iu.hiColor = tu.hiColor!; iu.inflate = tu.inflate!; iu.px = tu.px!; iu.res = tu.res!; iu.len = tu.len!; iu.reveal = tu.reveal!;
    for (const k of ['hiOn', 'hiDir', 'hiOffset', 'hiAhead', 'hiBehind', 'hiEnds', 'hiFade', 'hiPx']) iu[k] = tu[k]!;
    // THE GLOW'S MASK (glow.ts, glow-fx.ts): the same geometry and the very same uniforms (so every width, fade, join and pick weight is the tube's own), through the program built with GLOW: the vessel as it is drawn, in its
    // colour, premultiplied by its pick weight, painted by MAX into the mask texture on the glow's own layer. Hidden until a pick.
    const glow = new ShaderMaterial({ name: 'vessel glow', vertexShader: VESSEL_VS, fragmentShader: VESSEL_FS,
        precision: 'highp', side: VESSEL_SIDE, transparent: true, depthWrite: false, depthTest: false, defines: { GLOW: 1 }, uniforms: tu,
      blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor });
    const gm = (this.glowMesh = new Mesh(this.toonMesh.geometry, glow));
    this.bounds.add(gm, this.reach); gm.visible = false; gm.name = 'highlight/glow'; gm.renderOrder = ORDER.glow;
    gm.layers.set(GLOW_LAYER);   // (not the figure's passes: the glow's own mask pass draws it)
    this.group.add(gm);
    // THE CROSSING SHADOW (cel-ink.ts SHADOW): the same geometry and uniforms once more, through the program built with SHADOW: the tube made SHADOW_PX wider than its line, laid behind its own depth, blended over what is behind it.
    // After every opaque tube of the vessels' pass (transparent, so the sort puts it last), depth test on, no depth write; it takes the tube's fades, reveal and cuts, so it eases with the vessel it belongs to.
    if (opts.shadow) {
      const mat = shadowStencil(new ShaderMaterial({ name: 'vessel crossing shadow', vertexShader: VESSEL_VS, fragmentShader: VESSEL_FS,
          precision: 'highp', side: VESSEL_SIDE, transparent: true, depthWrite: false, depthTest: true, defines: { SHADOW: 1 }, uniforms: tu }));
      const sm = (this.shadowMesh = new Mesh(this.toonMesh.geometry, mat));
      this.bounds.add(sm, this.reach); sm.name = 'crossing/shadow'; sm.renderOrder = ORDER.crossingShadow;
      sm.raycast = () => {};   // (the pick is the tube's)
      this.group.add(sm);
    }
  }

  /** The scene's culling keeper and this tube's reach for it (bounds.ts): what its vertex stage can add to the geometry's rest sphere. */
  readonly bounds: BoundsKeeper;
  readonly reach: Displacement;
  /** The crossing shadow's draw (null where this vessel casts none). */
  shadowMesh: Mesh | null = null;
  private skinHidden = false;
  private revealed = true;
  /** The shadow takes the tube's reveal and cuts, so a tube that draws nothing (not yet revealed, or replaced whole by a merged skin) draws no shadow and costs no draw call. */
  // (off the camera's layer, not `visible`: the draw is skipped and nothing pops, it was drawing nothing)
  // (a dotted thread casts none either: the shadow's shader drops every fragment while `dotted` is up)
  // (back on the vessels' pass, never layer 0: the shadow tests the vessel stencil bit, which only the vessels' pass writes,
  // so on the organs' pass it drew nothing. Since 28 Nov, 321312ac6, every tube a skin cut or a reveal touched lost its shadow
  // that way: 51 of 55 at rest, audit of 10 Dec. tests/empty-draws-skipped.test.ts holds every drawn shadow on PASSES.vessels.layer.)
  private syncShadow(): void {
    if (!this.shadowMesh) return;
    if (this.revealed && !this.skinHidden && !this.isDotted) this.shadowMesh.layers.set(VESSEL_LAYER); else this.shadowMesh.layers.disableAll();
  }
  /** The index's two sets of triangles: every ring, then the body's own share (body-rings.ts); [0, 0] when they are the same. */
  private ringSets: readonly [number, number] = [0, 0];
  setBodyRings(thin: readonly number[] | null): void {
    const g = this.toonMesh.geometry, all = g.index!;
    if (!thin) return;
    const both = new (all.array.constructor as Uint32ArrayConstructor)(all.count + thin.length);
    both.set(all.array); both.set(thin, all.count);
    g.setIndex(new BufferAttribute(both, 1));
    this.ringSets = [all.count, thin.length]; this.drawRings(true);
  }
  /** Draws the body's rings, or every ring (the Circuit, and the change to it). */
  drawRings(body: boolean): void {
    const [all, thin] = this.ringSets;
    if (thin) this.toonMesh.geometry.setDrawRange(body ? all : 0, body ? thin : all);
  }
  private isDotted = false;
  override setReveal(r: number): void { super.setReveal(r); this.revealed = r > 0; this.syncShadow(); }
  /** The fade of the shadow's band over each end that joins another vessel, in this vessel's radii (0: a free end): vessels/shadow.ts. */
  setShadowEnds(start: number, end: number): void { (this.toon.uniforms.shadowEnd!.value as Vector2).set(start, end); }
  /** How far toward the viewer this vessel's line stands on the Circuit's plate (circuit/map-depth.ts). */
  setMapDepth(z: number): void { this.toon.uniforms.mapDepth!.value = z; }
  /** The depth each end's last stretch stands at over the vessel it lands in (circuit/map-depth.ts mouthDepthOf; -1: none). */
  setMouthDepth(start: number, end: number): void { (this.toon.uniforms.mouthDepth!.value as Vector2).set(start, end); }
  /** This vessel is drawn this far toward the viewer in the depth buffer, scene units (the caput fan: feeder-fan.ts FAN_FRONT); a depth offset only, always (not the Circuit's). */
  setFrontDepth(z: number): void { this.toon.uniforms.frontDepth!.value = z; }

  /** Colours for a look. An artery wears the look's artery red; a vein its portal or systemic tone; a lens covers veins on top of it. The scene
   *  calls this through CelObject.applyPalette, with the look's palette. */
  override applyPalette(p: Palette): void {
    super.applyPalette(p);
    const look = lookOf(p);
    const u = this.toon.uniforms;
    if (this.artery) rawColor(LENS_TOKENS[look].artery, u.color!.value as Color);
    { const [r, g, b] = CASING[look].rgb; (u.inkColor!.value as Color).setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace); }   // (the look's casing ink, tokens.css --casing-rgb)
    u.shadeK!.value = p.shade;
    rawColor(p.body, u.pageCol!.value as Color);   // (the plate: where the back tier eases to on a turn)
    // the look's line: its casing ink (set above, p.ink) at its casing alpha, and a dark lumen's light rim on the dark looks
    u.casingA!.value = CASING[look].a; u.casingCircA!.value = CASING[look].circ.a;
    { const [r, g, b] = CASING[look].circ.rgb; (u.inkColorCirc!.value as Color).setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace); }
    const rim = rawColor(RIM_INK);
    (u.rimInk!.value as Vector4).set(rim.r, rim.g, rim.b, RIM_A[look] * CEL_STYLE.TUBE.RIM_SHARE);   // (no pale inner rim: the ink is a vessel's only edge)
    rawColor(LENS_TOKENS[look].flowReversed, u.markRev!.value as Color);
    { const [r, g, b] = SHADOW[look].rgb; (u.shadowCol!.value as Color).setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace); u.shadowA!.value = SHADOW[look].a; }   // (the crossing shadow's tone and strength, once per look)
  }

  /** A liver branch drawing on with the change (circuit/grow.ts): the points its two courses start from, and how squeezed toward them it is now (0 whole). */
  setStretchAnchors(body: Pt3, map: Pt3): void { (this.toon.uniforms.circAnchA!.value as Vector3).copy(body); (this.toon.uniforms.circAnchC!.value as Vector3).copy(map); }
  setFlat(flat: number): void { this.toon.uniforms.circFlat!.value = flat; }

  /** The Circuit rounds this vessel's start and/or end (1 each): the ends no drawn vessel meets. */
  setCircCap(start: number, end: number): void { (this.toon.uniforms.circCap!.value as Vector2).set(start, end); }

  /** Swaps in a new shape of the same vertex count (a collateral coiling, a fan changing width): the positions are written in place, so nothing is rebuilt. */
  reshape(g: BufferGeometry, len: number): void {
    const geo = this.toonMesh.geometry;
    for (const name of RESHAPE_ATTRIBUTES) {
      const src = g.getAttribute(name), dst = geo.getAttribute(name);
      if (!src || !dst) continue;
      const a = src.array as Float32Array, b = dst.array as Float32Array;
      if (a.length !== b.length) throw new Error(`reshape: ${name} has ${a.length} values, the vessel was built with ${b.length}`);
      b.set(a, 0);
      dst.needsUpdate = true;
    }
    geo.computeBoundingSphere();
    this.lerpPlan = null;   // (the arrays were written whole: a blend writes everything again first)
    this.writeLen(len);
  }

  /** The `len` uniform has ONE writer, writeLen: the body course's length (a reshape or a blend of the shape sets it) eased toward the map course's by the Circuit's change.
   *  Two writers (the Circuit view, the shape) used to overwrite one another, and a collateral or shunt reshaped after the Circuit was up had its flow marks and round ends
   *  laid over its body length (2 to 24 times shorter than its map course): its chevrons stretched with the vessel. */
  private bodyLen = NaN;
  private mapLen = NaN;
  private mapShare = 0;
  private writeLen(body: number): void {
    this.bodyLen = body;
    this.toon.uniforms.len!.value = Number.isFinite(this.mapLen) ? body + (this.mapLen - body) * this.mapShare : body;
  }
  /** The Circuit's say in the length: the map course's length `lenC` and the change's share `t` (0 the body, 1 the map). The body's length is the one the shape last set. */
  setCourseLen(lenC: number, t: number): void {
    this.mapLen = lenC; this.mapShare = t;
    if (!Number.isFinite(this.bodyLen)) this.bodyLen = this.toon.uniforms.len!.value as number;
    this.writeLen(this.bodyLen);
  }

  /**
   * What a blend between two key frames touches (kept for as long as the pair stands): per attribute the stretch of values where the two differ (a held
   * end, the uv, the Circuit's widths are the same in both and are never written again), and the sphere round both shapes.
   */
  private lerpFull = false;
  private lerpPlan: LerpPlan | null = null;
  /** A pair's plan worked out ahead (`lerpPlanSteps`), waiting for the pair's first blend. */
  private madePlan: LerpPlan | null = null;

  /** True when the plan for this pair is worked out (standing or waiting), so its first blend costs a copy and not a scan of every vertex. */
  hasLerpPlan(a: ReshapeFrame, b: ReshapeFrame): boolean {
    const same = (p: LerpPlan | null): boolean => p !== null && p.a === a && p.b === b;
    return same(this.lerpPlan) || same(this.madePlan);
  }
  /** Keeps a plan that was worked out ahead for the pair's first blend. */
  holdLerpPlan(plan: LerpPlan): void { this.madePlan = plan; }

  /**
   * The plan for the pair `a`, `b`, worked out a step at a time (an attribute, a pass over the vertices) without touching the geometry: a scan of every
   * vertex of a vessel with four strands was 20 ms on the first blend of a pair, one
   * frame's worth by itself (scene audit, 27 Nov review C2). shape-track.ts runs it inside the frame's budget; `reshapeLerp` runs it to the end itself when nobody did.
   */
  *lerpPlanSteps(a: ReshapeFrame, b: ReshapeFrame): Generator<void, LerpPlan, void> {
    const geo = this.toonMesh.geometry;
    const spans: LerpPlan['spans'] = [];
    for (const name of RESHAPE_ATTRIBUTES) {
      const A = a.arrays.get(name), B = b.arrays.get(name), dst = geo.getAttribute(name);
      if (!A || !B || !dst) continue;
      const out = dst.array as Float32Array;
      if (A.length !== out.length || B.length !== out.length) throw new Error(`reshape: ${name} has ${A.length} values, the vessel was built with ${out.length}`);
      const k = dst.itemSize;
      let lo = -1, hi = -1;
      for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { if (lo < 0) lo = i; hi = i; }
      if (lo >= 0) spans.push({ name, lo: lo - (lo % k), hi: hi - (hi % k) + k, dir: k === 3 && (name === 'normal' || name === 'tang') });
      yield;
    }
    // one sphere round the vertices of both shapes: culling and picking only need it to hold the shape wherever it is between them
    let sphere: LerpPlan['sphere'] = null;
    const P = a.arrays.get('position'), Q = b.arrays.get('position');
    if (P && Q) {
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (const F of [P, Q]) for (let i = 0; i < F.length; i += 3) { const x = F[i]!, y = F[i + 1]!, z = F[i + 2]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      yield;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
      let r2 = 0;
      for (const F of [P, Q]) for (let i = 0; i < F.length; i += 3) r2 = Math.max(r2, (F[i]! - cx) ** 2 + (F[i + 1]! - cy) ** 2 + (F[i + 2]! - cz) ** 2);
      sphere = { c: [cx, cy, cz], r: Math.sqrt(r2) };
    }
    return { a, b, spans, sphere };
  }

  /** The shape `t` of the way from key frame `a` to key frame `b` (shape-track.ts: the same tubes built at two coil strengths), written into the geometry's own arrays: no geometry is built, nothing is allocated. Centres and radii are exactly linear in the coil, the rings only turn a hair
   *  between two keys (tests/shape-pin.test.ts pins the error), and a ring that is the same in both stays the same. Only the stretch of each attribute that differs between the two frames is written per blend, and the bounding sphere is worked out once for the pair
   *  (the whole-array blend and a sphere per blend were 4 ms a frame for ten growing vessels: the 21 Nov audit's 18 to 26 fps while collaterals grew). */
  reshapeLerp(a: ReshapeFrame, b: ReshapeFrame, t: number): void {
    const geo = this.toonMesh.geometry;
    let plan = this.lerpPlan;
    if (!plan || plan.a !== a || plan.b !== b) {
      let next = this.madePlan && this.madePlan.a === a && this.madePlan.b === b ? this.madePlan : null;
      if (!next) { const steps = this.lerpPlanSteps(a, b); for (let r = steps.next(); !next; r = steps.next()) if (r.done) next = r.value; }
      this.madePlan = null;
      for (const name of RESHAPE_ATTRIBUTES) {
        const A = a.arrays.get(name), dst = geo.getAttribute(name);
        if (!A || !dst) continue;
        (dst.array as Float32Array).set(A, 0);   // (what is the same in both frames is now written for good; the stretch that differs is written by each blend)
        dst.needsUpdate = true;
      }
      plan = this.lerpPlan = next;
      this.lerpFull = true;   // (the whole-array write above goes up in full with this frame's first blend)
      if (next.sphere) {
        geo.boundingSphere ??= new Sphere();
        geo.boundingSphere.center.set(...next.sphere.c); geo.boundingSphere.radius = next.sphere.r;
      }
    }
    for (const sp of plan.spans) {
      const A = a.arrays.get(sp.name)!, B = b.arrays.get(sp.name)!, dst = geo.getAttribute(sp.name)!, out = dst.array as Float32Array;
      lerpSpan(out, A, B, sp.lo, sp.hi, t);
      if (sp.dir) unitSpan(out, sp.lo, sp.hi);
      // only the stretch that was written goes to the GPU (three would upload the whole buffer, 7 of them per blended vessel per frame); the first blend after a new pair uploads the whole array once
      if (!this.lerpFull) (dst as BufferAttribute).addUpdateRange(sp.lo, sp.hi - sp.lo);
      dst.needsUpdate = true;
    }
    this.lerpFull = false;
    this.writeLen(a.length + (b.length - a.length) * t);
  }

  /** Smooth joins: the lens colour runs through the ramp along the vessel (shaders.ts `lensOf`). */
  /** A branch of a vessel (liver-branches.ts) wears the stretch `a` to `b` of its host's lens ramp, the part it leaves, so the colour is continuous at the branch point. */
  setLensSpan(a: number, b: number): void { (this.toon.uniforms.lensSpan!.value as Vector2).set(a, b); }
  setSmoothColour(on: boolean): void { this.toon.uniforms.lensSmooth!.value = on ? 1 : 0; }
  /** Smooth joins: the vessels this one's start and end carry on into (null: none), as the shader needs them to ease their live widths together (shaders.ts `swellOf`). Off, both are null. */
  /** The trunk each end of a declared branch is buried in, in radius units (0: not buried: a run-on, a crossing, a free end). The ink is held back only on that part. */
  /** A vein divided at surgery (divide.ts): the `cut` figure units at its `end` (0 its start, 1 its far end) are not drawn, its end there is round and it pinches at `tie` (units from that end);
   *  `cut` 0 is the whole vein. */
  setStump(cut: number, tie: number, pinch: number, end: 0 | 1 = 0): boolean {
    const v = this.toon.uniforms.stump!.value as Vector4;
    if (v.x === cut && v.y === tie && v.z === pinch && v.w === end) return false;
    v.set(cut, tie, pinch, end); return true;
  }
  /** The stent in this vessel as the Circuit draws it on the tube: its share shown, where it starts and ends along the course (0..1) and where its graft starts (stent-device.ts). */
  /** The Circuit stent's wire and band colours and strengths: the Anatomy stent's own (stent-look.ts), so both views are one look. */
  setStentLook(wire: Color, wireA: number, gold: Color, goldA: number): void { (this.toon.uniforms.stentWire!.value as Vector4).set(wire.r, wire.g, wire.b, wireA); (this.toon.uniforms.stentGoldC!.value as Vector4).set(gold.r, gold.g, gold.b, goldA); }
  /** `bare`: the stent's bare stretch in lumen half widths (0: none), a real length (stent-look.ts bareHalfWidths), not a share of the course. The bend the map course has turned at the stent's start is read once per start. */
  setStent(k: number, u0: number, u1: number, bare: number): void {
    (this.toon.uniforms.stentU!.value as Vector4).set(k, u0, u1, bare);
    if (u0 !== this.stentAt) { this.stentAt = u0; const g = this.toonMesh.geometry, tu = g.getAttribute('turn'), uv = g.getAttribute('uv'); let best = 2, t0 = 0; if (tu && uv) for (let i = 0; i < uv.count; i++) { const d = Math.abs(uv.getX(i) - u0); if (d < best) { best = d; t0 = tu.getX(i); } } this.toon.uniforms.stentT0!.value = t0; }
  }
  /** An added shunt's wire stent (glsl-shared.ts PROCEDURE_MARKS_GLSL): `k` its share shown (0 none), from `u0` to `u1` along the course, a braid of pitch `pitchR` of the tube's radii. */
  setBraid(k: number, u0: number, u1: number, pitchR: number): void { (this.toon.uniforms.braidU!.value as Vector4).set(k, u0, u1, pitchR); }
  /** How far the Circuit's stent has opened along its length (0 to 1; the front runs from its start): stent-deploy.ts. */
  setStentReveal(front: number): void { this.toon.uniforms.stentRev!.value = front; }
  private stentAt = -1;
  /** A surgical shunt's stitches (seams.ts): the seam curve at its start and at its end (null: none there). */
  setSeam(start: SeamCurve | null, end: SeamCurve | null): boolean {
    const A = this.toon.uniforms.seamA!.value as Vector4[], B = this.toon.uniforms.seamB!.value as Vector4[];
    let changed = false;
    [start, end].forEach((s, i) => {
      const a = s ? [s.c[0], s.c[1], s.c[2], s.c[3]] : [0, 0, 0, 0], b = s ? [s.c[4], s.n, s.dash, s.per] : [0, 0, 0, 0];
      if (A[i]!.x !== a[0] || A[i]!.y !== a[1] || A[i]!.z !== a[2] || A[i]!.w !== a[3] || B[i]!.x !== b[0] || B[i]!.y !== b[1] || B[i]!.z !== b[2] || B[i]!.w !== b[3]) {
        A[i]!.set(a[0]!, a[1]!, a[2]!, a[3]!); B[i]!.set(b[0]!, b[1]!, b[2]!, b[3]!); changed = true;
      }
    });
    return changed;
  }
  /** This vessel is one of a fork's two (neighbour.ts): its outline is the union's, so the ink is not also held back by its buried end. */
  setNbrOn(on: boolean): void { this.toon.uniforms.nbrOn!.value = on ? 1 : 0; }
  /** A map-only tube (a liver branch, circuit/tree-hosts.ts) takes the union's outline on the MAP too: its `nbr` names which of two hosts it is measured against (1, 2) and the vertex stage reads that host's live width from these (a `circW` each: the width rule of the lane or branch it lies in), so the outline is held back inside the host's lumen at every zoom. Also the fork's rule for the ink (`nbrOn`). */
  setNbrMap(start: readonly [number, number, number, number], end: readonly [number, number, number, number]): void {
    const u = this.toon.uniforms;
    u.nbrMap!.value = 1; u.nbrOn!.value = 1;
    (u.nbrW0!.value as Vector4).set(...start); (u.nbrW1!.value as Vector4).set(...end);
  }
  /** The tube `nbr` is measured against, by its data index, built diameter and width kind: its radius is taken at the width it is drawn at now (shaders.ts vNbr). */
  setNbrMate(index: number, baseD: number, widthKind: number): void { (this.toon.uniforms.nbrMate!.value as Vector3).set(index, baseD, widthKind); }
  /** The second mate of a fork host (neighbour.ts secondMateOf): its `nbr` is in lensR and tipK. */
  setNbrMate2(m: VesselTie): void { this.tieTo(11, this.toon.uniforms.nbrMate2!.value as Vector4, m); }
  /** The epigastric vein that lands on this vessel (parts/shared.ts ROUTE_MARK). */
  setNbrRoute(m: VesselTie | null): void { this.tieTo(12, this.toon.uniforms.nbrRoute!.value as Vector4, m); }
  /** Junction skins (skin/skin-set.ts): the tube is drawn only from u0 to u1 along its course; the skin, one welded mesh, draws the junction beyond. SKIN_CUT_NONE (the default) is the whole tube. Returns whether it changed. */
  setSkinCut(u0: number, u1: number): boolean {
    const v = this.toon.uniforms.skinCut!.value as Vector2;
    if (v.x === u0 && v.y === u1) return false;
    v.set(u0, u1);
    // (a tube a merged skin replaces whole draws nothing, and its shadow takes the same cut: so it draws no shadow, and costs no draw call)
    this.skinHidden = u0 === SKIN_HIDDEN[0] && u1 === SKIN_HIDDEN[1];
    this.syncShadow();
    return true;
  }
  /** Side-wall junctions (skin/types.ts SkinArm.side, spec 10.1): the stretch of the tube between u0 and u1 is not drawn; the skin draws it. Slot 0 or 1 (a vessel has at most two holes). SKIN_HOLE_NONE is no hole. Returns whether it changed. */
  setSkinHole(slot: 0 | 1, u0: number, u1: number): boolean {
    const v = this.toon.uniforms[slot ? 'skinHole2' : 'skinHole']!.value as Vector2;
    if (v.x === u0 && v.y === u1) return false;
    v.set(u0, u1); return true;
  }
  /** A growing arm's welded skin coming in (skin/skin-set.ts): how much of the tube's cut end at `end` the skin has taken over (0 none, 1 all: the default). Returns whether it changed. */
  setSkinWeld(end: 0 | 1 | 2, w: number): boolean {
    const v = this.toon.uniforms.skinWeld!.value as Vector3, k = end === 0 ? 'x' : end === 1 ? 'y' : 'z';
    if (v[k] === w) return false;
    v[k] = w; return true;
  }
  /** The same weld on the Circuit's map cut (circuit/skins.ts): how much of the tube's map-cut end at `end` the map's skin has taken over (0 none, 1 all: the default). Returns whether it changed. */
  setSkinWeldC(end: 0 | 1, w: number): boolean {
    const v = this.toon.uniforms.skinWeldC!.value as Vector2;
    if ((end ? v.y : v.x) === w) return false;
    if (end) v.y = w; else v.x = w;
    return true;
  }
  skinWeldC(end: 0 | 1): number { const v = this.toon.uniforms.skinWeldC!.value as Vector2; return end ? v.y : v.x; }
  /** end 2 is the weld of the tube's holes (a host with a growing arm on its side wall). */
  skinWeld(end: 0 | 1 | 2): number { const v = this.toon.uniforms.skinWeld!.value as Vector3; return end === 0 ? v.x : end === 1 ? v.y : v.z; }
  skinHole(slot: 0 | 1): readonly [number, number] { const v = this.toon.uniforms[slot ? 'skinHole2' : 'skinHole']!.value as Vector2; return [v.x, v.y]; }
  /** The Circuit's own skin cut (circuit/skins.ts): the tube is not drawn past u0 or u1 on the map once the change has gone far enough (SKIN_CIRC_IN). SKIN_CUT_C_NONE is the whole tube. Returns whether it changed. */
  setSkinCutC(u0: number, u1: number): boolean {
    const v = this.toon.uniforms.skinCutC!.value as Vector2;
    if (v.x === u0 && v.y === u1) return false;
    v.set(u0, u1); return true;
  }
  skinCutC(): readonly [number, number] { const v = this.toon.uniforms.skinCutC!.value as Vector2; return [v.x, v.y]; }
  skinCut(): readonly [number, number] { const v = this.toon.uniforms.skinCut!.value as Vector2; return [v.x, v.y]; }
  setBury(start: number, end: number): void { (this.toon.uniforms.bury!.value as Vector2).set(start, end); }
  /** The vessels this one's outline and width answer to (its mates, hosts and guests), and the uniform that holds each. */
  private readonly ties: ({ id: string; at: Vector4 } | undefined)[] = [];
  private tieTo(slot: number, at: Vector4, m: VesselTie | null): void {
    at.set(m ? m.index : -1, m ? m.baseD : 1, m ? m.widthKind : 0, at.w);   // (w, how far it is drawn, is setTiesDrawn's)
    this.ties[slot] = m ? { id: m.id, at } : undefined;
  }
  /** How far each of those vessels is drawn (0 to 1): a closed collateral or shunt holds back no outline and narrows no width. Returns whether any changed. */
  setTiesDrawn(drawn: (id: string) => number): boolean {
    let changed = false;
    for (const t of this.ties) if (t) { const k = drawn(t.id); if (t.at.w !== k) { t.at.w = k; changed = true; } }
    return changed;
  }
  /** What each end carries on into on the Circuit's MAP (circuit/mates.ts), and the half length of their taper there (map units): set once, whatever the joins switch or a skin says. */
  setCircuitMates(start: VesselTie | null, end: VesselTie | null,
    ease: readonly [number, number], cap: readonly [number, number] = ease): void {
    const u = this.toon.uniforms;
    this.tieTo(0, u.cmate0!.value as Vector4, start);
    this.tieTo(1, u.cmate1!.value as Vector4, end);
    (u.cease!.value as Vector2).set(start ? ease[0] : 0, end ? ease[1] : 0);
    (u.ceaseMax!.value as Vector2).set(start ? Math.max(cap[0], ease[0]) : 0, end ? Math.max(cap[1], ease[1]) : 0);
  }
  /** The vessels each SUNK end lies in on the map (circuit/map-sewn.ts): the union's outline there, the end's ink held back inside the host's lumen (shaders.ts nbrHost). null: that end has none. */
  setMapHosts(start: readonly MapGuest[], end: readonly MapGuest[]): void {
    const u = this.toon.uniforms, P = u.nbrHostP!.value as Vector4[], M = u.nbrHostM!.value as Vector4[];
    [start, end].forEach((l, e) => {
      for (let i = 0; i < 3; i++) {
        const g = l[i], k = e * 3 + i;
        P[k]!.set(g?.x ?? 0, g?.y ?? 0, g?.x2 ?? 0, g?.y2 ?? 0); this.tieTo(2 + k, M[k]!, g?.mate ?? null);
      }
    });
    (u.nbrHostOn!.value as Vector2).set(Math.min(1, start.length), Math.min(1, end.length));
  }
  /** The sunk ends that land in THIS vessel on the map: its ink is held back inside each one's mouth (shaders.ts). */
  setMapGuests(guests: readonly MapGuest[]): void {
    const u = this.toon.uniforms, P = u.hostGP!.value as Vector4[], M = u.hostGM!.value as Vector4[];
    for (let i = 0; i < P.length; i++) {
      const g = guests[i];
      P[i]!.set(g?.x ?? 0, g?.y ?? 0, g?.x2 ?? 0, g?.y2 ?? 0);
      this.tieTo(8 + i, M[i]!, g?.mate ?? null);
    }
    u.nbrGuestOn!.value = Math.min(1, guests.length);
  }
  /** How far each end's mate counts in the live width (1 whole, 0 not at all): a mate that is drawn on and off eases the width with its drawing. Returns whether it changed. */
  setMateK(k0: number, k1: number): boolean {
    const v = this.toon.uniforms.mateK!.value as Vector2;
    if (v.x === k0 && v.y === k1) return false;
    v.set(k0, k1); return true;
  }
  setMates(start: { index: number; baseD: number; widthKind: number } | null, end: { index: number; baseD: number; widthKind: number } | null, cut: readonly [number, number] = [0, 1]): void {
    const u = this.toon.uniforms;
    (u.mateCut!.value as Vector2).set(cut[0], cut[1]);
    (u.mate0!.value as Vector3).set(start ? start.index : -1, start ? start.baseD : 1, start ? start.widthKind : 0);
    (u.mate1!.value as Vector3).set(end ? end.index : -1, end ? end.baseD : 1, end ? end.widthKind : 0);
  }

  /** Quiet depth on a turn (camera/quiet.ts quietOf, 0..1): the back tier eases toward the page; for the vessels behind the organs only (the scene sets it). */
  /** The wedge's amber column as a tint on this vessel (wedge-glsl.ts): `amount` 0..1; its route distance from the balloon's distal edge at u is `d0 + slope u`; `front` is how far the column has come (the same number on every vessel) and `frontSoft` how softly it ends; `behind` how softly the tint ends behind the balloon's edge; `fade` how far it thins toward a branch's tip (u; 0 none). */
  setWedge(amount: number, d0: number, slope: number, front: number, frontSoft: number, behind: number, fade: number, color?: Color): void {
    (this.toon.uniforms.wedge!.value as Vector4).set(amount, behind, fade, fade > 0 ? 1 : 0);
    (this.toon.uniforms.wedgeD!.value as Vector4).set(d0, slope, front, frontSoft);
    if (color) (this.toon.uniforms.wedgeCol!.value as Color).copy(color);
  }
  setQuiet(q: number): void { this.toon.uniforms.quietK!.value = q; }

  private tip: { a0: number; a1: number } | null = null;
  /** The fade at a free end (fades.ts): the one place a vessel is not opaque. Its zone fades by opacity, body and outline together, at FULL width (no taper); the material is blended only because of it. */
  setTipFade(f: { mode: number; from: number; to: number; a0: number; a1: number; keep: boolean; mapFade?: readonly [number, number]; line?: readonly [number, number, number, number] }): void {
    const u = this.toon.uniforms;
    u.fadeMode!.value = f.mode; u.fadeKeep!.value = f.keep ? 1 : 0;
    (u.mapFade!.value as Vector3).set(f.mapFade ? f.mapFade[0] : 0, f.mapFade ? f.mapFade[1] : 1, f.mapFade ? 1 : 0);
    (u.fadeA!.value as Vector4).set(f.from, f.to, f.a0, f.a1);
    if (f.line) (u.fadeLine!.value as Vector4).set(f.line[0], f.line[1], f.line[2], f.line[3]);
    this.tip = { a0: f.a0, a1: f.a1 };
    setBlendState(this.toon, true);
    if (this.veil) setBlendState(this.veil.mat, true);
  }
  /** A fading tip with a collateral attached is solid to its end: its start alpha goes to 1, by `joined` (0 to 1, the collateral's drawing on: it eases with it, never a step). Returns whether it changed. */
  setTipJoined(joined: number): boolean {
    if (!this.tip) return false;
    const a = this.tip.a0 + (1 - this.tip.a0) * Math.min(1, Math.max(0, joined)), z = this.toon.uniforms.fadeA!.value as Vector4;
    if (z.z === a) return false;
    z.z = a; return true;
  }
  private cavaEndA = 1;
  /** A hepatic vein opens into the faint cava at full strength: its last `span` (a share of its length) eases to alpha `a`, the cava's, so no solid end lies in a faint vessel (fades.ts cavaEndSpan). Eased back up by `whole`. */
  setCavaEnd(span: number, a: number): void {
    (this.toon.uniforms.cavaEnd!.value as Vector2).set(span, a); this.cavaEndA = a;
    setBlendState(this.toon, true);
    if (this.veil) setBlendState(this.veil.mat, true);
  }
  /** A hepatic vein that opens into the cava ends on the cava's axis: the last `share` of it (the cava's radius) lies in its lumen and fades out, whatever the cava's own alpha. */
  /** A vein that opens into the cava (its `nbr` is the cava's): it takes the cava's colour (the lens colour of cava piece `lensIndex`, `u` of the way along it) and alpha as it nears the wall, and is not drawn inside the lumen (shaders.ts cavA). */
  setCavaCut(on: boolean | 'fade', lensIndex = 0, u = 1, cavaAlpha = 1): void {
    this.toon.uniforms.cavaCut!.value = on === 'fade' ? 2 : on ? 1 : 0; (this.toon.uniforms.cavaRef!.value as Vector2).set(lensIndex, u);
    this.cavaJoinA = cavaAlpha; this.toon.uniforms.cavaA!.value = cavaAlpha;
    if (on) { setBlendState(this.toon, true); if (this.veil) setBlendState(this.veil.mat, true); }
  }
  private cavaJoinA = 1;
  /** The cava rises from its faint tone to whole (named or selected): the opacity the vein comes to at its wall rises with it. */
  setCavaJoinWhole(whole: number): void { this.toon.uniforms.cavaA!.value = this.cavaJoinA + (1 - this.cavaJoinA) * whole; }
  setCavaEndWhole(whole: number): void { (this.toon.uniforms.cavaEnd!.value as Vector2).y = this.cavaEndA + (1 - this.cavaEndA) * whole; }
  /** A vein fading into the faint cava (fades.ts ivcJoin): `whole` 0..1 is how far the cava is shown whole, and the fade lets go by as much (its alpha at the wall rises from its own to 1). */
  setIvcWhole(whole: number): void {
    if (!this.tip) return;
    (this.toon.uniforms.fadeA!.value as Vector4).w = this.tip.a1 + (1 - this.tip.a1) * whole;
  }

  private veil: { mesh: Mesh; mat: ShaderMaterial; overLayer: number; faint: boolean; whole: boolean } | null = null;
  /** A vessel drawn behind the organs (BACK_EDGES; the cava above all): drawn with the organs, so one in front hides it, and again over them (the cava: whole, opaque, two tones: the copy over the
   *  organs is the same one-draw tube as any vessel's). `faint`: the cava (F_VEIL), drawn only as that copy. `overLayer` is the camera layer of what is drawn over the organs. */
  setBehindOrgans(overLayer: number, faint: boolean): void {
    if (this.veil) return;
    // (the occlusion table's cava rule: where an organ covers it on screen the veil reads it as deep behind the organ, whatever the depth says; scene/compositor.ts OCCLUSION)
    this.toon.uniforms.ovlSink!.value = sinks(this.edge?.id ?? '') ? 1 : 0;
    const mat = markVesselStencil(markBlends(new ShaderMaterial({ name: 'vessel veil', vertexShader: this.toon.vertexShader, fragmentShader: this.toon.fragmentShader,
        uniforms: { ...this.toon.uniforms, veilCopy: { value: 1 } }, precision: 'highp', side: VESSEL_SIDE, transparent: false, depthWrite: true, defines: vdbgDefines() })));
    mat.userData.veil = true;
    if (this.tip) setBlendState(mat, true);   // (a fade zone blends; nothing else does)
    const mesh = new Mesh(this.toonMesh.geometry, mat);
    mesh.matrixAutoUpdate = true; mesh.renderOrder = VEIL_ORDER; this.bounds.add(mesh, this.reach);
    mesh.layers.set(overLayer);
    this.group.add(mesh);
    this.veil = { mesh, mat, overLayer, faint, whole: false };
    // drawn with the organs (layer 0), or, the cava, not drawn solid at all (its mesh stays for picking, on a layer no pass draws)
    this.applyBehind();
  }
  /** The cava shown whole (F_WHOLE, selected or named): the organs do not fade it. It eases over from the veil's 0.4 to 1, and once whole it is drawn solid over the organs, in its tier
   *  behind every vessel of the network; back, it is the veil again. */
  setWholeShare(k: number): void {
    const v = this.veil;
    if (!v) return;
    this.whole = k;
    if (this.tip) { const a = this.toon.uniforms.fadeA!.value as Vector4, w0 = cavaWholeAlpha(this.tip.a0), w1 = cavaWholeAlpha(this.tip.a1); a.z = this.tip.a0 + (w0 - this.tip.a0) * k; a.w = this.tip.a1 + (w1 - this.tip.a1) * k; }   // (the faint cava rises to whole: body, outline and chevrons; its fade at a free end stays a fade: cavaWholeAlpha)
    const whole = k >= 1;
    if (whole !== v.whole) { v.whole = whole; this.applyBehind(); }
  }
  private occK = 0;
  /** Settings > Hide vessels behind organs, eased 0..1 by the scene: 0 is the show-through look (the vessel's veil copy over the organs), 1 normal occlusion (its solid copy, drawn with the organs, which an organ in front hides). In between the two copies
   *  trade their opacity, so nothing pops. Naming the vessel (whole) still reveals it over the organs. */
  setOcclusion(k: number): void {
    if (!this.veil || k === this.occK) return;
    this.occK = k;
    this.applyBehind();
  }
  /** How much of each of this vessel's three drawn copies shows (front, solid, veil: spec 10.4), read by a junction skin that has this vessel as an arm so that its own three copies are weighted the same way. Exactly what `applyBehind` sets on the tube:
   *  a plain vessel is its front copy alone, (1, 0, 0). A vessel behind the organs is: whole (named or selected), its front copy over the organs, (1, 0, 0); otherwise its solid copy (drawn with the organs, so one in front hides it) at `solidK`
   *  (the cava, a faint one, only as far as Settings > Hide vessels behind organs has come; any other vessel behind the organs always) and its veil copy (over the organs) at `veilK` = 1 - k, gone at the mesh's own cut-off, k >= 0.999. The veil's
   *  `veilA` is not among them: the shader has no use for it (tests/b3-cava-whole.test.ts), the cava is opaque and its tone is its fade. */
  copyShares(): readonly [number, number, number] {
    const v = this.veil;
    if (!v || v.whole) return COPIES_FRONT;
    const k = this.occK;
    return [0, v.faint ? k : 1, k < 0.999 ? 1 - k : 0];
  }
  /** Whether this vessel is one the figure draws behind the organs (it has a veil copy), so its skin's copies blend. */
  get behindOrgans(): boolean { return !!this.veil; }
  /** A counter that goes up whenever `copyShares` may have changed (the skin's handover compares it, so a vessel that does not move costs nothing). */
  copyVersion = 0;
  private applyBehind(): void {
    const v = this.veil;
    if (!v) return;
    this.copyVersion++;
    const k = v.whole ? 0 : this.occK;
    this.toon.uniforms.veilK!.value = 1 - k;
    this.toon.uniforms.solidK!.value = v.faint && !v.whole ? k : 1;
    v.mesh.visible = !v.whole && k < 0.999;
    this.toonMesh.layers.set(v.whole ? v.overLayer : v.faint && k <= 0.001 ? FAINT_ONLY_LAYER : 0);
  }
  private whole = 0; private lift = 0;
  /** Opaque (cel shaded) organs hide what the wash let through, so a veiled vessel's veil takes `lift` of it back (OrganLayer.veilLift); 0 is the veil unchanged. */
  setVeilLift(lift: number): void {
    const v = this.veil;
    if (!v || lift === this.lift) return;
    this.lift = lift;
  }
  override dispose(): void { for (const m of [this.toonMesh, this.glowMesh, this.shadowMesh, this.veil?.mesh]) if (m) this.bounds.remove(m); this.veil?.mat.dispose(); (this.glowMesh?.material as ShaderMaterial | undefined)?.dispose(); (this.shadowMesh?.material as ShaderMaterial | undefined)?.dispose(); super.dispose(); }

  /** A closed potential collateral: a dotted thread with no ink. */
  setDotted(on: boolean): void { this.toon.uniforms.dotted!.value = on ? 1 : 0; this.toon.uniforms.inkOn!.value = on ? 0 : 1; this.isDotted = on; this.syncShadow(); }
  /** Stagnant-blood smoke on or off: OFF by default (no blobs inside a tube); a slide that asks for stasis turns it on. */
  /** A conditional tributary group's width share (`0.5 + 0.5 * live`; 1 for every other vessel). */
  /** The vein's clot in this piece (disease/clot-field.ts), or none: written by the clot layer, read by the shader and by the junction skins that carry this piece as an arm. */
  setClot(c: import('../disease/clot-field.ts').ClotUniform | null): void {
    const a = this.toon.uniforms.clotA!.value as Vector4, p = this.toon.uniforms.clotP!.value as Vector4;
    if (c) { a.set(c.f0, c.df, c.sv, c.length); p.set(c.p1, c.p2, 0, 0); } else { a.set(0, 0, 0, 0); p.set(0, 0, 0, 0); }
  }
  setLiveWidth(k: number): void { this.toon.uniforms.liveW!.value = k; }
  setSmoke(on: boolean): void { this.toon.uniforms.smokeOn!.value = on ? 1 : 0; }
}
