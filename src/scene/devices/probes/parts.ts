// The pieces the Tests devices (the Doppler probe, the FibroScan probe, the endoscope) are made of: a device part that can wear a colour of its own (the FibroScan's orange and violet, the
// scope's black polymer) and the straight or curved tubes they are drawn from. Every part is a DeviceObject (cel shaded, drawn over the anatomy, with the look's ink as its hairline).
import { Color, Vector3, type BufferGeometry } from 'three';
import { rawColor, type CelShared } from '../../materials/cel.ts';
import type { Palette } from '../../palette.ts';
import { PALETTES, type LookId } from '../../palette.ts';
import { DEVICE_TOKENS, type DeviceTokens } from '../../procedures/copied/device-tokens.copied.ts';
import { DeviceObject, type DeviceOptions, type DeviceTone } from '../device-object.ts';
import type { EdgeRule } from '../edges.ts';
import { DEVICE_SIDES, allocTube, makeRings, writeRings, type Ring } from '../tube-rings.ts';

/** The colour a part wears when it is not one of the device table's: a hex, or a function of the look's device tokens. */
export type PartColour = string | ((t: DeviceTokens, look: LookId) => string);

export const lookOf = (p: Palette): LookId => ((Object.keys(PALETTES) as LookId[]).find((id) => PALETTES[id] === p) ?? 'light');

/** How a part's look is fixed whatever the theme: `flat` (its shade is its colour: a mark is one white, never a grey in the dark), `rim` (its outline's own colour, a fixed hex, not the look's ink), `edge` (the edge rule 2D gives the part: devices/edges.ts; the look's ink when left out) and `spec` (0: no highlight) and `fat` (device px the fill grows by: a stroke 2D centres on the path sits half inside it). */
export interface PartStyle { /** sides round the tube (DEVICE_SIDES when left out): a long tube seen up close needs more, or it reads faceted */ radial?: number; flat?: boolean; rim?: string; edge?: EdgeRule; fat?: number; spec?: 0 | 1; /** the tube's radius when it casts a soft contact shadow (devices/contact-shadow.ts) */ shadow?: number;
  /** the colour is authored as drawn: the tube's two tones are cut from it as it is (the shade x (1 - SHADE)), never darkened and greyed first by the vessels' caps (cel-glsl.ts tubeRawK; a cream shell would come out grey) */ raw?: boolean;
  /** the part hides behind a vessel nearer the camera, its depth moved by `setDepthPush` (device-object.ts: the stent's way; the scope's, scope.ts) */ depthTested?: boolean }

export class ProbePart extends DeviceObject {
  private colour: PartColour | null;
  private pal: Palette | null = null;
  private readonly style: PartStyle;
  constructor(geometry: BufferGeometry, tone: DeviceTone, shared: CelShared, colour: PartColour | null = null, o: DeviceOptions = {}, style: PartStyle = {}) {
    // (A `flat` part is ONE colour from every angle, as 2D's fills are. A tube is shaded by celTubeTone, which ignores the `shade` uniform: it cuts a darker second tone on the side away from the light and darkens and
    //  desaturates the base, so a "flat" FibroScan body was a dark band along its side whatever its colour (owner, 20 Nov 2026, "very dark from side"). A flat part therefore takes the plain path, where shade = colour.)
    super(geometry, tone, shared, { ...o, ...(style.fat != null ? { fat: style.fat } : {}), ...(style.spec != null ? { spec: style.spec } : {}), ...(style.shadow != null ? { shadow: style.shadow } : {}), ...(style.flat ? { tubeTones: false } : {}), ...(style.depthTested ? { depthTested: true } : {}) }, style.edge ?? 'ink');
    this.colour = colour;
    this.style = style;
    if (style.raw) {
      const at = 'vec3 c = celTubeTone(base, sT0, fwS0, rDev0);';
      if (!this.toon.fragmentShader.includes(at)) throw new Error('probe part: the tube tone line is not in the shader');
      this.toon.fragmentShader = this.toon.fragmentShader.replace(at, 'tubeRawK = 1.0;\n  ' + at);
      this.toon.needsUpdate = true;
    }
    this.park();
  }
  /** Changes the colour the part wears (a ring that is the portal vein's, then the hepatic vein's): it glides there (a part that is not drawn takes it at once). */
  recolour(c: PartColour): void { if (c === this.colour) return; this.colour = c; if (this.pal) this.applyPalette(this.pal, true); }
  protected override colours(p: Palette, out: { base: Color; shade: Color }): void {
    if (!this.colour) { super.colours(p, out); return; }
    const look = lookOf(p), hex = typeof this.colour === 'function' ? this.colour(DEVICE_TOKENS[look], look) : this.colour;
    out.base.copy(rawColor(hex));
    out.shade.copy(out.base).multiplyScalar(this.style.flat ? 1 : p.shade);
  }
  override applyPalette(p: Palette, glide = false): void {
    super.applyPalette(p, glide);
    this.pal = p;
    if (this.colour && this.style.rim) (this.ink.uniforms.color!.value as Color).copy(rawColor(this.style.rim));
  }
}

const RADIAL = DEVICE_SIDES;

/** A tube of `n` rings whose centres, directions and radii the caller writes (`rings`), then `commit()`s into the geometry. */
export class TubeBuf {
  readonly rings: Ring[];
  readonly geometry: BufferGeometry;
  readonly n: number;
  readonly radial: number;
  constructor(n: number, radial = RADIAL) { this.n = n; this.radial = radial; this.rings = makeRings(n); this.geometry = allocTube(n, radial); this.rings.forEach((r, i) => r.c.set(0, 0, 0.0001 * i)); this.commit(); }
  commit(): void { writeRings(this.geometry, this.rings, this.radial); }
  /** A straight tube from a to b, radius r at both ends (a taper: r0 to r1). */
  line(a: Vector3, b: Vector3, r0: number, r1 = r0): this {
    const n = this.n;
    const t = new Vector3().subVectors(b, a).normalize();
    for (let i = 0; i < n; i++) { const u = i / (n - 1), g = this.rings[i]!; g.c.lerpVectors(a, b, u); g.t.copy(t); g.r = r0 + (r1 - r0) * u; }
    this.commit();
    return this;
  }
}

/** A straight tube part from a to b. Two rings do for a line; more give a taper's shading. */
export function linePart(shared: CelShared, tone: DeviceTone, colour: PartColour | null, rings = 2, px = 0.8, order = 0, style: PartStyle = {}): { part: ProbePart; buf: TubeBuf } {
  const buf = new TubeBuf(rings, style.radial ?? RADIAL);
  const part = new ProbePart(buf.geometry, tone, shared, colour, { px, order }, style);
  return { part, buf };
}
