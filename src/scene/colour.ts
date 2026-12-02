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
// This module is imported by every file that sets a colour from a hex, so the decision is made before the first colour is built, in the app and in a test alike. Stage.tsx
// hands `CANVAS_COLOUR` to the canvas, so the renderer's own switches (R3F's `legacy`, `linear` and `flat`) agree with it and R3F does not turn colour management back on
// when it mounts.
import { Color, ColorManagement, LinearSRGBColorSpace, SRGBColorSpace } from 'three';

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

/** Two sRGB colours (numbers as written) mixed by `k` in linear light and returned as sRGB numbers: the mix the page's ground has always had between a look's ground and the circuit map's. */
export function mixInLinear(a: Color, b: Color, k: number, out = a): Color {
  const lin = (x: number): number => channel(x);
  return out.setRGB(
    pack(lin(a.r) + (lin(b.r) - lin(a.r)) * k),
    pack(lin(a.g) + (lin(b.g) - lin(a.g)) * k),
    pack(lin(a.b) + (lin(b.b) - lin(a.b)) * k),
  );
}
