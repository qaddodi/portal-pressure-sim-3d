import { STENCIL } from '../compositor.ts';
import {
  BackSide, type BufferGeometry, Color, ColorManagement, DataTexture, FloatType, Group, KeepStencilOp, LinearSRGBColorSpace, Mesh, NearestFilter, NotEqualStencilFunc, ReplaceStencilOp,
  RGBAFormat, ShaderMaterial, SRGBColorSpace, type Texture, Vector2, Vector3,
} from 'three';
import { BoundsKeeper } from '../bounds.ts';
import { HI_NONE, INK_FS, INK_VS, TOON_FS, TOON_VS } from './shaders.ts';
import { CEL_LIGHT_UNIT } from '../cel-glsl.ts';
import { type Palette, type ToneKey, flowMarkColours, highlightColour } from '../palette.ts';

// The figure's one colour decision (GFX-09, review of 2 Dec 2026). Every shader of the figure writes its sRGB numbers as they are (materials/cel.ts rawColor), and the
// page's own colours are those numbers too. So three's colour management is off for the whole page and its output space is linear: no conversion is ever made, on any path,
// for any material, uniform, vertex colour or clear colour.
//
// Before this, two conventions lived together and the one that applied depended on whether a render target was bound. Straight to the canvas three converted linear to sRGB
// on output (a built-in material, a vertex colour, the clear colour came out brighter); into the anti-aliasing pass's texture (post-aa.ts) it wrote the numbers as they
// were. The figure was right only because the pass is the default, and `ground.ts` patched exactly one case (the clear colour) by hand. Now the canvas and the texture take
// the same numbers, so `?aa=off`, `?aa=msaa`, the inspector's switch and a device that refuses the FXAA program all draw what the default draws, edges aside (`tests/colour-
// pipeline.test.ts` pins it).
//
// This module (materials/cel.ts, folded in from colour.ts to keep the boot entry's file count) is imported by every file that sets a colour from a hex, so the decision is
// made before the first colour is built, in the app and in a test alike. Stage.tsx
// hands `CANVAS_COLOUR` to the canvas, so the renderer's own switches (R3F's `legacy`, `linear` and `flat`) agree with it and R3F does not turn colour management back on
// when it mounts.
ColorManagement.enabled = false;

/** R3F's colour props for the figure's canvas: `legacy` (colour management off), `linear` (the output space is linear: nothing is converted on output), `flat` (no tone mapping). */
export const CANVAS_COLOUR = { legacy: true, linear: true, flat: true } as const;

/** The colour space three writes a frame in: straight to the canvas it is the renderer's own (`linear` makes it linear), into any render target it is linear. */
export function outputSpace(intoTexture: boolean): typeof LinearSRGBColorSpace | typeof SRGBColorSpace {
  return intoTexture || CANVAS_COLOUR.linear ? LinearSRGBColorSpace : SRGBColorSpace;
}

const channel = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const pack = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** `hex` ('#rrggbb') as its LINEAR-light numbers, written as numbers.
 *  The few built-in materials of the figure (the lobule's mark, the shunt's guide, the Doppler's wedge and the scope's fan) have always
 *  drawn this way into the anti-aliasing pass's texture, which is the look the owner sees; it is kept here, named, instead of falling out of a colour conversion that depends on the path. */
export function linearTone(hex: string, out = new Color()): Color {
  const n = parseInt(hex.slice(1), 16);
  return out.setRGB(channel(((n >> 16) & 255) / 255), channel(((n >> 8) & 255) / 255), channel((n & 255) / 255));
}

/**
 * The four built-in materials' designed colours (owner's choice, 2 Dec 2026: "keep the current look"). The lobule's mark, the shunt's guide, the Doppler's wedge and the scope's fan have always drawn
 * DARKER than their tokens' hex (the light looks' Doppler glow `#1f2433` draws as `#030408`), because they are three's built-in materials and went through its conversion into the pass's texture. The
 * look is kept, and the colours it comes to are written here as the designed values: a token's hex (left side, lower case) and the colour the figure draws for it (right side, sRGB numbers).
 * The tokens themselves are the page's too and do not change. A token that moves needs its row moved (tests/colour-pipeline.test.ts holds every row to the conversion, and every token to a row).
 */
export const BUILT_IN_TONES: Readonly<Record<string, string>> = {
  '#2e4bb8': '#07127a', '#c23f2a': '#8a0d06', '#1f2433': '#030408', '#5c1938': '#1b020a',
  '#3652b8': '#09167a', '#aa3622': '#670904', '#541835': '#170209',
  '#7c9bff': '#3354ff', '#f2634d': '#e22013', '#f4f6ff': '#e7ebff', '#f3c3da': '#e58bb3',
};

/** A built-in material's colour for a token's hex: the designed value of `BUILT_IN_TONES`, or, for a colour not in the table (the shunt guide reads the page's own `--accent`),
 *  the same conversion that made the table. */
export function builtInTone(hex: string, out = new Color()): Color {
  const drawn = BUILT_IN_TONES[hex.toLowerCase()];
  return drawn ? rawColor(drawn, out) : linearTone(hex, out);
}

/** Two sRGB colours (numbers as written) mixed by `k` in linear light and returned as sRGB numbers: the mix the page's ground has always had between a look's ground and the circuit map's. */
export function mixInLinear(a: Color, b: Color, k: number, out = a): Color {
  const lin = (x: number): number => channel(x);
  return out.setRGB(
    pack(lin(a.r) + (lin(b.r) - lin(a.r)) * k),
    pack(lin(a.g) + (lin(b.g) - lin(a.g)) * k),
    pack(lin(a.b) + (lin(b.b) - lin(a.b)) * k),
  );
}

/** A colour whose numbers are the hex's own sRGB values, not converted to linear: the cel shaders do their banding in sRGB space, as the
 *  spec's factors (shade × 0.62, rim +0.10, specular +0.32) are written, and their output is written to the canvas as is. The body plate
 *  and the clear colour go through three's own colour management and land on the same hex. */
export function rawColor(hex: string, out = new Color()): Color {
  return out.setHex(parseInt(hex.slice(1), 16), LinearSRGBColorSpace);
}

/** Uniforms shared by every cel object: one clock value, one light, one screen size, one data texture. */
export interface CelShared {
  res: { value: Vector2 };
  /** The device pixel ratio (the scene writes it each frame): what a part that sets its edge in device px needs (a clot's cut along the cava's wall). */
  dpr: { value: number };
  time: { value: number };
  light: { value: Vector3 };
  vdata: { value: Texture };
  vdataSize: { value: Vector2 };
  /** The device shadows' master amount, 0..1 (Settings > Figure depth > Device shadows, eased by the scene): every device's contact shadow multiplies by it. */
  shadow: { value: number };
  /** The camera's rest eye (the shot's own yaw and pitch, no turn or tilt), in world space, and how far the eye is turned off it (0 at rest, 1 at the 25° turn limit): the ascites hull reads them. */
  restEye: { value: Vector3 };
  offRest: { value: number };
  /** The scene's culling keeper (bounds.ts): the meshes whose vertex stage moves them register here, with what it can add to their rest sphere. */
  bounds: BoundsKeeper;
}

export function createShared(): CelShared {
  const blank = new DataTexture(new Float32Array([0, 0, 1, 0]), 1, 1, RGBAFormat, FloatType);
  blank.minFilter = blank.magFilter = NearestFilter;
  blank.needsUpdate = true;
  return {
    res: { value: new Vector2(1, 1) },
    dpr: { value: 1 },
    time: { value: 0 },
    // the one fixed WORLD light, upper left front (cel-style.ts LIGHT; look-and-feel.md section 2)
    light: { value: new Vector3(...CEL_LIGHT_UNIT) },
    vdata: { value: blank },
    vdataSize: { value: new Vector2(1, 1) },
    shadow: { value: 1 },
    restEye: { value: new Vector3(0, 0, 1) },
    offRest: { value: 0 },
    bounds: new BoundsKeeper(),
  };
}

export interface CelOptions {
  tone: ToneKey;
  /** 3 on organs, 2 on vessels and small parts (section 2). */
  bands: 2 | 3;
  /** 1 for the wet vessel highlight dot, 0 for matte organs. */
  spec: 0 | 1;
  /** Ink width in CSS pixels (section 3). */
  px: number;
  /** A tube of the vessels' own look (plexus strands, varices): the three screen-lit tones and no rim, not the world-lit bands (materials/shaders.ts TUBE_TONES). */
  tubeTones?: boolean;
  /** Vessels only: the texel of this vessel in the data texture, its curve length, tube radius, healthy diameter (mm) and the flow speed used until data arrives. */
  vessel?: { index: number; len: number; stubSpeed: number; radius: number; baseD: number };
}

/** How wide the ink is on a phone: section 3 trims organs and the heart/gut by 0.2 px. */
export const PHONE_INK_TRIM = 0.2;

export class CelObject {
  readonly group = new Group();
  readonly toon: ShaderMaterial;
  /** The mesh the toon pass draws; the raycaster hits this one. */
  readonly toonMesh: Mesh;
  /** The vessel's selection glow (glow.ts): its own hull, drawn by the vessel's program built with `GLOW`; null on anything but a vessel. Hidden until a pick lights it (highlight.ts). */
  glowMesh: Mesh | null = null;
  readonly ink: ShaderMaterial;
  readonly tone: ToneKey;
  basePx: number;
  readonly isVessel: boolean;
  /** The engine edge this object draws (its topology ID and end nodes); unset for organs and small parts. */
  edge?: { id: string; from: string; to: string; length: number };
  /** Reveal fraction along uv.x: parts beyond it are cut (the catheter feeding in). 1 shows all. */
  setReveal(r: number): void { this.toon.uniforms.reveal.value = r; this.ink.uniforms.reveal.value = r; }

  /** How much of the object is drawn, 1 all (the default) to 0 none: it dissolves in a fixed pixel pattern, so it never pops (the dive into the liver dissolves the body). */
  setFade(f: number): void { this.toon.uniforms.fade!.value = f; }
  get fade(): number { return this.toon.uniforms.fade!.value as number; }

  readonly opts: CelOptions;

  constructor(geometry: BufferGeometry, opts: CelOptions, shared: CelShared) {
    this.opts = opts;
    this.tone = opts.tone;
    this.basePx = opts.px;
    this.isVessel = !!opts.vessel;
    const v = opts.vessel;
    this.toon = new ShaderMaterial({ name: 'cel toon',
      vertexShader: TOON_VS,
      fragmentShader: TOON_FS,
      // a geometry with an `ink` attribute carries its own colour at each vertex (setInk): the shader reads it in place of the tone
      ...(geometry.getAttribute('ink') || opts.tubeTones ? { defines: { ...(geometry.getAttribute('ink') ? { VERTEX_INK: '' } : {}), ...(opts.tubeTones ? { TUBE_TONES: '' } : {}) } } : {}),
      uniforms: {
        color: { value: new Color() }, shade: { value: new Color() }, light: shared.light,
        bands: { value: opts.bands }, spec: { value: opts.spec }, inflate: { value: 0 },
        len: { value: v?.len ?? 1 }, time: shared.time, radius: { value: v?.radius ?? 0 }, baseD: { value: v?.baseD ?? 1 },
        vdata: shared.vdata, vdataSize: shared.vdataSize, vindex: { value: v?.index ?? 0 }, useData: { value: 0 },
        stubSpeed: { value: v?.stubSpeed ?? 0 }, reveal: { value: 1 }, fade: { value: 1 }, inkShade: { value: 0.62 }, inkAmount: { value: 0 }, flowAmount: { value: 0 }, flowBands: { value: 0 },
        markColor: { value: new Color() }, markReversed: { value: new Color() }, tubeDark: { value: 0 },
      },
    });
    this.ink = new ShaderMaterial({ name: 'cel ink',
      vertexShader: INK_VS,
      fragmentShader: INK_FS,
      side: BackSide,
      uniforms: {
        color: { value: new Color() }, hiColor: { value: new Color() }, inflate: this.toon.uniforms.inflate, fade: this.toon.uniforms.fade,
        px: { value: opts.px }, res: shared.res, len: this.toon.uniforms.len, reveal: this.toon.uniforms.reveal,
        hiOn: { value: 0 }, hiDir: { value: 0 }, hiOffset: { value: 0 }, hiAhead: { value: 1 }, hiBehind: { value: 1 }, hiEnds: { value: new Vector2(HI_NONE, HI_NONE) }, hiFade: { value: 1 }, hiPx: { value: 1.6 }, inkA: { value: 1 },
      },
    });
    const inkMesh = new Mesh(geometry, this.ink);
    const toonMesh = (this.toonMesh = new Mesh(geometry, this.toon));
    // the ink is drawn first and sits behind the toon pass; neither needs sorting
    inkMesh.matrixAutoUpdate = toonMesh.matrixAutoUpdate = true;
    this.group.add(inkMesh, toonMesh);
  }

  /** Colours for a look: tone, shadow tone (base × shade, 8% toward the ink) and ink. */
  applyPalette(p: Palette): void {
    const base = rawColor(p.tones[this.tone]);
    const ink = rawColor(p.ink);
    this.toon.uniforms.inkShade!.value = p.shade;
    this.toon.uniforms.tubeDark!.value = p.highlight === 'white' ? 1 : 0;   // the dark looks: brighter vessel caps (cel-style TUBE.LCAP_DARK)
    (this.toon.uniforms.color.value as Color).copy(base);
    (this.toon.uniforms.shade.value as Color).copy(base).multiplyScalar(p.shade).lerp(ink, 0.08);
    if (!this.soft) (this.ink.uniforms.color.value as Color).copy(ink);
    rawColor(highlightColour(p, this.tone), this.ink.uniforms.hiColor.value as Color);
    const marks = flowMarkColours(p, this.tone);
    rawColor(marks.forward, this.toon.uniforms.markColor.value as Color);
    rawColor(marks.reversed, this.toon.uniforms.markReversed.value as Color);
  }

  /** Ink width for a device: phones trim the organs and the stomach, gut and heart by 0.2 px; vessels and small parts keep theirs. */
  setPhone(phone: boolean): void {
    const trim = phone && !this.soft && this.basePx >= 1.4 ? PHONE_INK_TRIM : 0;
    this.ink.uniforms.px.value = this.basePx - trim;
  }

  /** The 2D figure's line for a thin tube (a strand of a plexus, a varix): the look's casing ink at its casing alpha, blended after the opaque bodies and tested against them (the same rule as the vessels' own, vessels/cel-ink.ts),
   *  held to `cssPx` CSS pixels (the figure's line, cel-style.ts LINE_MIN: the same weight on every screen; the ink pass converts with the renderer's ratio itself), and no specular glint. Organs and parts keep their solid ink. */
  setSoftInk(rgb: readonly [number, number, number], alpha: number, cssPx: number): void {
    (this.ink.uniforms.color.value as Color).setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, LinearSRGBColorSpace);
    this.ink.uniforms.inkA!.value = alpha;
    this.ink.transparent = false;   // (a vessel is opaque: its line is solid ink, never blended)
    this.ink.depthWrite = false;
    // one outline round the union, as the vessels' (vessels/vessel-object.ts hullMat): a pixel takes the ink once, strands crossing each other and their vein included
    this.ink.stencilWrite = true; this.ink.stencilRef = STENCIL.MICRO_INK; this.ink.stencilFuncMask = STENCIL.MICRO_INK; this.ink.stencilWriteMask = STENCIL.MICRO_INK; this.ink.stencilFunc = NotEqualStencilFunc; this.ink.stencilFail = KeepStencilOp; this.ink.stencilZFail = KeepStencilOp; this.ink.stencilZPass = ReplaceStencilOp;
    this.basePx = cssPx;
    this.ink.uniforms.px.value = this.basePx;
    this.toon.uniforms.spec.value = 0;
    this.soft = true;
  }
  /** True once `setSoftInk` has set it: a look change then leaves the ink colour to the caller. */
  soft = false;

  /** Flow marks: 0 hides them, 1 shows them fully. `bands` picks soft bands (option C) over chevrons. */
  setFlow(amount: number, bands: boolean): void {
    this.toon.uniforms.flowAmount.value = amount;
    this.toon.uniforms.flowBands.value = bands ? 1 : 0;
  }

  /** How much of the vertex colour (the geometry's `ink` attribute) shows in place of the tone: 1 all, 0 none. Only objects built with the attribute. */
  setInkAmount(a: number): void { this.toon.uniforms.inkAmount!.value = a; }

  setUseData(on: boolean): void { this.toon.uniforms.useData.value = on ? 1 : 0; }

  dispose(): void { this.toon.dispose(); this.ink.dispose(); }
}
