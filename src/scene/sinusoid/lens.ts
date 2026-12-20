// What the colour lens paints in the Sinusoid view (the table of what it means: lenses/in-view.ts). Pure: a lens, a look and the lobule's model in, colours out.
//   the lumen       every lens but the stream ones, at the sinusoid node (the lobule's ink at the sinusoid's own value: inkAt 'sin', w = 1).
//                   Pressure keeps the original sinusoid's own rule (P2, not rounded).
//   the red cells   Blood origin and First pass: the blood has mixed by here, so each cell wears one stream's colour, picked by its own fixed draw against the shares halfway along the sinusoid
//                   (streamsOf, the very streams the lobule's vessels are drawn with; First pass: the gut blood half cleared). Under every other lens the cells keep their own red.
import { samplerFor } from '../lenses/model.ts';
import { shownLens } from '../lenses/in-view.ts';
import type { Rgb } from '../lenses/oklab.ts';
import type { LensId } from '../lenses/model.ts';
import { type InkContext, inkAt, laneShares, streamsOf } from '../lobule/ink.ts';
import { lookColours } from '../lobule/lz-colours.ts';
import { toOklab, fromOklab } from '../lenses/oklab.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';
import { h1 } from './layout.ts';

/** Where along the sinusoid the stretch the view shows sits, for the shares of the stream lenses: halfway (0 the central vein, 1 the portal end, as the lobule's `w`). */
export const SINUSOID_MID_W = 0.5;
/** The place the lumen's colour is read at: the sinusoid node's own value (P2, the node's saturation, the sinusoidal bed's flow), which the lobule's ink gives at w = 1. */
const NODE_W = 1;

/** Whether `lens` colours the red cells rather than the lumen. */
export const coloursCells = (lens: LensId): lens is 'origin' | 'firstpass' => lens === 'origin' || lens === 'firstpass';

/** The lumen's colour (sRGB 0..1, into `out`) under the figure's lens `lens` (the view's own fallback applied). */
export function sinusoidLumen(c: InkContext, lens: LensId, out: Rgb): Rgb {
  const shown = shownLens('sinusoid', lens);
  if (shown === 'pressure') return samplerFor(c.look, 'pressure').at(c.model.P2, out);
  // (fibSin 0: the lobule drains a capillarized sinusoid's colour toward its shade, a lobule-scale cue; here the collagen and the basement membrane show it, and the lens keeps its own colour)
  return inkAt({ ...c, lens: shown, fibSin: 0 }, 'sin', NODE_W, out);
}

/** The inlet's blood colour (sRGB 0..1, into `out`): the portal venule's own under the lens, so the colour steps down across the inlet to the sinusoid's. */
export function inletLumen(c: InkContext, lens: LensId, out: Rgb): Rgb {
  const shown = shownLens('sinusoid', lens);
  if (shown === 'pressure') return samplerFor(c.look, 'pressure').at(c.model.P1, out);
  return inkAt({ ...c, lens: shown, fibSin: 0 }, 'pv', 0, out);
}

/** The sources' colours and their cumulative shares for the red cells, or null when the lens leaves them red. `cum[i]` is the share of sources 0..i (the last is 1). */
export function sinusoidCellSources(c: InkContext, lens: LensId): { cols: readonly Rgb[]; cum: number[] } | null {
  const shown = shownLens('sinusoid', lens);
  if (!coloursCells(shown)) return null;
  // (the streams of the one rule, lobule/ink.ts streamsOf: under First pass the gut blood is one stream, halfway cleared here)
  const st = streamsOf(shown, laneShares({ ...c, lens: shown }, 'sin', SINUSOID_MID_W, []), { cols: [], w: [] });
  let sum = 0; for (const v of st.w) sum += v;
  const cum: number[] = [];
  let acc = 0;
  for (const v of st.w) { acc += sum > 0 ? v / sum : 0; cum.push(acc); }
  cum[cum.length - 1] = 1;
  return { cols: st.cols, cum };
}

/** The red cells' colouring across a lens change (sinusoid/view.ts cellColours): the sources before and after (null: their own red) and the share of the after (lenses/fade.ts). */
export interface CellColours { from: { cols: readonly Rgb[]; cum: number[] } | null; to: { cols: readonly Rgb[]; cum: number[] } | null; mix: number }

/** The colour (into `out`) of the red cell with the fixed draw `u`, own colour `red`, under `c`: its source's colour before and after, mixed by the fade. */
export function cellColour(c: CellColours, u: number, red: ArrayLike<number>, out: Rgb): Rgb {
  const a = c.from ? c.from.cols[cellSource(u, c.from.cum)]! : red, b = c.to ? c.to.cols[cellSource(u, c.to.cum)]! : red;
  for (let i = 0; i < 3; i++) out[i] = a[i]! + (b[i]! - a[i]!) * c.mix;
  return out;
}

/** Which source a red cell with the fixed draw `u` (0..1) comes from, against `cum`. */
export function cellSource(u: number, cum: readonly number[]): number {
  for (let i = 0; i < cum.length; i++) if (u < cum[i]!) return i;
  return cum.length - 1;
}

// ---- the hepatocytes' fill and nuclei (Mohammad, 30 Nov 2026: "just implement D with N5") -------------------------------------------------------------------------------------------
// D "Soft twin": the Lobule's V1 granular cytoplasm at half strength (mid-lobule zone, the dark look on the old dark palette A), a thin deeper membrane of the cell's own colour.
// N5: a calm mauve ball nucleus, nearly round with a slight wobble that varies per cell, one dark nucleolus, no speckle, no golden dots. Only the cells' and nuclei's fill, line and shape:
// the microvilli, space of Disse, lining, pores, canaliculi and layout are not touched. Sheet: docs/approved/sinusoid-hepatocytes.md.
const shift = (c: readonly number[], dL: number, da = 0, db = 0): Rgb => {
  const o = toOklab(c as Rgb), r = fromOklab([o[0] + dL, o[1] + da, o[2] + db]);
  return [clamp(r[0]), clamp(r[1]), clamp(r[2])];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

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
