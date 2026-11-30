// The Sinusoid view's hepatocyte fill and nuclei (Mohammad, 30 Nov 2026: "just implement D with N5"). Pure (tokens in, colours out), so a node test holds it.
// D "Soft twin": the Lobule's V1 granular cytoplasm at half strength (mid-lobule zone, the dark look on the old dark palette A), a thin deeper membrane of the cell's own colour.
// N5: a calm mauve ball nucleus, nearly round with a slight wobble that varies per cell, one dark nucleolus, no speckle, no golden dots.
// Only the cells' and nuclei's fill, line and shape: the microvilli, space of Disse, lining, pores, canaliculi and layout are not touched. Sheet: docs/approved/sinusoid-hepatocytes.md.
import { lookColours } from '../lobule/lz-colours.ts';
import { toOklab, fromOklab } from '../lenses/oklab.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';
import { h1 } from './layout.ts';

export type Rgb = [number, number, number];
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const shift = (c: readonly number[], dL: number, da = 0, db = 0): Rgb => {
  const o = toOklab(c as Rgb), r = fromOklab([o[0] + dL, o[1] + da, o[2] + db]);
  return [clamp(r[0]), clamp(r[1]), clamp(r[2])];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The granules' strength (a share of the colour) and their frequency per micrometre: the Lobule's recipe at half strength (D). */
export const GRAIN = { amp: 0.055, freq: 0.39 } as const;
/** How far a nucleus's two radii may stray from round (a share), and the largest turn of its long axis (N5: nearly round, a touch wobbly, each cell its own). */
export const WOBBLE = 0.07;

export interface HepatocyteLook {
  /** The cytoplasm at mid-lobule (halfway from zone 3 to zone 1). */
  cell: Rgb;
  /** The membrane line: the cytoplasm's own colour, deeper. */
  line: Rgb;
  /** N5's nucleus: the mauve ball and its nucleolus (its ring is the scene's one near-black ink rule, inkOf, as every solid body's). */
  nucleus: Rgb; nucleolus: Rgb;
}

export function hepatocyteLook(look: LookId): HepatocyteLook {
  const Lc = lookColours(look), dark = LOOKS[look].scheme === 'dark';
  const base = Lc.rgb01('--og-liver-1'), L0 = toOklab(base as Rgb)[0];
  // (the Lobule's cytoplasm: dark on palette A, OKLab lightness 0.40 at zone 3 to 0.47 at zone 1; light on V1)
  const z3 = dark ? shift(base, 0.40 - L0, 0.016, 0.012) : shift(base, -0.1, 0.02, 0.02);
  const z1 = dark ? shift(base, 0.47 - L0) : shift(base, -0.02);
  const cell = mix(z3, z1, 0.5);
  // N5's mauve: the cytoplasm's own tone lifted and turned toward the app's nucleus purple, so it sits on the cell as the Lobule's does
  const purple = Lc.rgb01('--lz-shade');
  const nucleus = dark ? mix(shift(cell, 0.13), shift(purple, 0.32), 0.45) : mix(shift(cell, -0.2), shift(purple, 0.2), 0.5);
  return {
    cell, line: shift(cell, dark ? -0.27 : -0.31),
    nucleus, nucleolus: shift(nucleus, dark ? -0.34 : -0.36),
  };
}

/** One nucleus's wobble: its two radii as shares of the plate's radius and the turn of its long axis (rad), from the cell's own hash (cell j of plate seed sd). */
export function nucleusWobble(j: number, sd: number): { rx: number; ry: number; turn: number } {
  return { rx: 1 + WOBBLE * (h1(j, sd + 5) - 0.5) * 2, ry: 1 + WOBBLE * (h1(j, sd + 6) - 0.5) * 2, turn: Math.PI * h1(j, sd + 7) };
}
