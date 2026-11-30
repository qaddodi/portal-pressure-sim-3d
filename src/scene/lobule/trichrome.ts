// The Trichrome lens on the Lobule (Mohammad picked mock D1 "Young and old collagen, under the vessels", 30 Nov 2026; docs/approved/trichrome.md).
// A Masson-style stain laid on the lobule: collagen blue (pale where loose and new, deep where dense and old), the cytoplasm red to pink (zone 3 deeper),
// nuclei blue-black, the space of Disse pale pink.
// Only the colours live here, one source for the cells (hepatocytes.ts), the plate shader (plate.ts) and the tissue painter (plate.ts plateInput). The collagen stays UNDER every vessel (fibrosis.md).
import { fromOklab, toOklab } from '../lenses/oklab.ts';

type V3 = [number, number, number];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hex = (h: string): V3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
/** OKLab lightness offset (and a chroma scale), clamped to sRGB: the mock's liftL. */
export const liftL = (c: readonly number[], dL: number, chroma = 1): V3 => {
  const o = toOklab(c as V3), r = fromOklab([o[0] + dL, o[1] * chroma, o[2] * chroma]);
  return [clamp(r[0]), clamp(r[1]), clamp(r[2])];
};

/** The stain's hexes (mock D1, dark stage). The dark look sits 0.07 of OKLab lightness deeper so it does not glare; the light look wears the same hexes as they are. */
export const TRI_HEX = { collagen: '#4F7DB8', loose: '#A8C8EA', dense: '#28508F', cyto1: '#D27C90', cyto3: '#B44E68', nucleus: '#2C2850', disse: '#EBD3DA' } as const;
export const TRI_DARK_DL = -0.07;
/** The ONE rate and curve of the stain coming on and going off, for every part it touches (the cells, the collagen, the tissue plate, the neighbouring lobules):
 *  a linear ramp on the clock for this long, taken through `triEase`. */
export const TRI_EASE_MS = 600;
export const triEase = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
/** The collagen's fibre streaks (the painter's luma over the layer's mean luma, minus 1) kept as lightness, times this. */
export const TRI_STREAK = 0.42;
/** The collagen's density, from its relief height (0 to 1): loose at 0.04 and below, dense at 0.45 and above. */
export const TRI_DENSITY: readonly [number, number] = [0.04, 0.45];
/** How much of the loose and dense colours the density shows: 0 the plain stain blue, 1 the spec's full pale-to-deep.
 *  The mock that made the approved picture never ran its density line (it sat inside a comment: tiles B and D are the same picture), so the approved picture is the plain blue with the fibre streaks.
 *  At 1 the app's collagen read much deeper (mean RGB 53,73,126 against the picture's 90,102,163); this keeps the picture's look
 *  and still lets thin new collagen read paler and thick old collagen deeper. */
export const TRI_DENSITY_STRENGTH = 0.35;
/** The relief height (over its top) is scaled by this before the density curve: the plate's one 16 px read runs higher than the mock's two blurs (mean 0.86 against 0.66 over the septa at F4,
 *  measured in node 30 Nov 2026), which made the app's collagen deep everywhere where D1 is mid blue with deep cores. */
export const TRI_DENSITY_GAIN = 0.77;
/** How far the cells' nuclei and membranes fade out as collagen covers them (its coverage). */
export const TRI_COVER: readonly [number, number] = [0.03, 0.3];
/** The nucleus fill mixed this far toward the cytoplasm. */
export const TRI_NUC_MIX = 0.08;
/** The cell outline's lightness offset (OKLab) in the stain: dark, light. */
export const TRI_INK_DL = { dark: -0.2, light: -0.24 } as const;
/** The mean luma of the painter's own collagen (alpha over 0.5) in each look, which the fibre streaks are measured against: [septa, tracts].
 *  Measured in node from collagen-paint.ts at 1024 px, 30 Nov 2026. */
export const TRI_REF_LUMA: Record<'dark' | 'light', readonly [number, number]> = { dark: [0.783, 0.782], light: [0.669, 0.667] };

export interface TriPalette { dark: boolean; collagen: V3; loose: V3; dense: V3; cyto1: V3; cyto3: V3; nucFill: V3; disse: V3; refS: number; refT: number; inkDL: number }
/** The stain's colours for a look (the light look is the dark one without the lightness shift). */
export function triPalette(dark: boolean): TriPalette {
  const dl = dark ? TRI_DARK_DL : 0, ref = TRI_REF_LUMA[dark ? 'dark' : 'light'];
  return {
    dark, collagen: liftL(hex(TRI_HEX.collagen), dl), loose: liftL(hex(TRI_HEX.loose), dl), dense: liftL(hex(TRI_HEX.dense), dl),
    cyto1: liftL(hex(TRI_HEX.cyto1), dl), cyto3: liftL(hex(TRI_HEX.cyto3), dl), nucFill: liftL(hex(TRI_HEX.nucleus), dl * 0.5), disse: liftL(hex(TRI_HEX.disse), dl),
    refS: ref[0], refT: ref[1], inkDL: dark ? TRI_INK_DL.dark : TRI_INK_DL.light,
  };
}
/** The tissue painter's colours in the stain (mock D1): its collagen, the space of Disse's lining and the gap. */
export function triPlateRgb(dark: boolean): { col: V3; dis: V3; gap: V3 } {
  const p = triPalette(dark);
  return { col: p.collagen, dis: liftL(p.collagen, 0.12, 0.7), gap: p.disse };
}
