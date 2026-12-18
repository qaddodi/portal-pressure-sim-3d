// The Trichrome lens on the Lobule (Mohammad picked mock D1 "Young and old collagen, under the vessels", 30 Nov 2026; docs/approved/trichrome.md).
// A Masson-style stain laid on the lobule: collagen blue (pale where loose and new, deep where dense and old), the cytoplasm red to pink (zone 3 deeper),
// nuclei blue-black, the space of Disse pale pink.
// Only the colours live here, one source for the cells (hepatocytes.ts), the plate shader (plate.ts) and the tissue painter (plate.ts plateInput). The collagen stays UNDER every vessel (fibrosis.md).
import { fromOklab, toOklab } from '../lenses/oklab.ts';
import { D_SMALL } from '../../shared/motion.ts';
import { easeMove } from '../../clock/tween.ts';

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
/** The ONE rate and curve of the stain coming on, going off and crossing to another stain, for every part it touches (the cells, the collagen, the tissue plate, the neighbouring lobules):
 *  a linear ramp on the clock for this long, taken through `triEase`. They are the pill's own: the selection of the stain pill slides over --d-small on --ease-move (seg-glide), and the tissue
 *  crosses over the same time on the same curve, so the figure changes in step with the highlight (Mohammad, 2 Dec 2026: "as fast as the switch between the pill selection highlight moving").
 *  One token each, ui/motion.ts D_SMALL and EASE_MOVE; tests/stain-pill.test.ts holds the pill's stylesheet to the same two. */
export const TRI_EASE_MS = D_SMALL;
export const triEase = easeMove;
/** The collagen's fibre streaks (the painter's luma over the layer's mean luma, minus 1) kept as lightness, times this. */
export const TRI_STREAK = 0.42;
/** The collagen's density, from its relief height (0 to 1): loose at 0.04 and below, dense at 0.45 and above. */
export const TRI_DENSITY: readonly [number, number] = [0.04, 0.45];
/** How much of the loose and dense colours the density shows: 0 the plain stain blue, 1 the spec's full pale-to-deep.
 *  Mohammad chose the full ramp (30 Nov, 6:00 PM ET) after seeing it beside 35%. The mock that made the approved picture never ran its density line
 *  (it sat inside a comment: tiles B and D are the same picture), so the D1 picture is the plain blue; the ramp is built to the spec's words. */
export const TRI_DENSITY_STRENGTH = 1;
/** The relief height (over its top) is scaled by this before the density curve: the plate's one 16 px read runs higher than the mock's two blurs (mean 0.86 against 0.66 over the septa at F4,
 *  measured in node 30 Nov 2026), which made the app's collagen deep everywhere where D1 is mid blue with deep cores. */
export const TRI_DENSITY_GAIN = 0.77;
/** How far the cells' nuclei and membranes fade out as collagen covers them (its coverage). One rule for every stain: the cells are whole where there is no scar and gone under it. At [0.03, 0.3] a
 *  septum's soft edge (coverage 0.05 to 0.25) still showed its hepatocytes' nuclei and rings through it as pale ghosts (Mohammad, 2 Dec 2026, the Reticulin in fibrosis: "ghost hepatocyte circles
 *  show through the septa, so layers aren't occluding"), so they are covered from the first trace of collagen. */
export const TRI_COVER: readonly [number, number] = [0.01, 0.12];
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

// ---- The Lobule's stains, one at a time (kept in this file: the boot entry's file ceiling, tests/boot-entry.test.ts) ----
// The Lobule's stains: H&E, the Trichrome and the Reticulin, one at a time; none is the Gross look (Mohammad, 1 Dec 2026: "H&E is NOT H&E. can we actually make a 4th one H&E
// and the first one keep it Gross"). The figure shows one stain at an amount 0 to 1, eased on the ONE rate and curve (TRI_EASE_MS, triEase), and crosses from one stain straight
// to another with the tissue plate that brings the new stain's strands (stainWeights): every part (cells, vessels, collagen, tissue plate, neighbouring lobules) reads one amount
// and one set of weights, so nothing snaps between two palettes.
export type StainKind = 'hne' | 'trichrome' | 'reticulin';
export const STAIN_KINDS: readonly StainKind[] = ['hne', 'trichrome', 'reticulin'];

export interface StainLayers { trichrome: boolean; reticulin?: boolean; hne?: boolean }
/** The stain the layers ask for (one is on at most: the pick turns the others off, figure-switch.ts; if several are set the Reticulin, then the Trichrome, wins). */
export const stainGoal = (l: StainLayers): StainKind | null => (l.reticulin ? 'reticulin' : l.trichrome ? 'trichrome' : l.hne ? 'hne' : null);

/** One step of the stain toward the goal: the kind asked for and the stain's amount (linear, 0 to 1; read through triEase). `dk` is the step's share of the ease (dt / TRI_EASE_MS).
 *  `ready(kind)` says whether everything that kind needs is in place (the strands painted in its colours): until then its amount waits where it is.
 *  From one stain straight to the other (Mohammad, 1 Dec 2026, 3:55 PM ET: "should be able to switch from reticulin to trichrome directly, not go back to normal view first") the amount
 *  stays and the kind changes at once: what the screen shows crosses from the one stain to the other with the tissue plate that brings the new stain's strands (stainShare, lobule3d.ts). */
export function stepStainState(shown: StainKind | null, k: number, goal: StainKind | null, dk: number, ready: (s: StainKind) => boolean): { shown: StainKind | null; k: number } {
  if (goal === null) return k > 0 ? { shown, k: Math.max(0, k - dk) } : { shown: null, k: 0 };
  if (shown !== goal) return { shown: goal, k };
  if (!ready(shown)) return { shown, k };
  return { shown, k: Math.min(1, k + dk) };
}
/** Each stain's share of the stain on screen (they add to 1): the strands on screen are `from`'s, crossing to `to`'s by the plate's fade p (0 to 1, eased). Every part reads them. */
export type StainWeights = Record<StainKind, number>;
export function stainWeights(from: StainKind, to: StainKind, p: number): StainWeights {
  const w: StainWeights = { hne: 0, trichrome: 0, reticulin: 0 };
  w[from] += 1 - p; w[to] += p;
  return w;
}
/** A colour mixed by the weights. */
export const mixByStain = (w: StainWeights, c: Record<StainKind, readonly number[]>): [number, number, number] =>
  [0, 1, 2].map((i) => STAIN_KINDS.reduce((s, k) => s + w[k] * c[k][i]!, 0)) as [number, number, number];
/** The vessels' colours under a stain, one rule for the lobule in focus and its neighbours, the same for every stain: every lumen is pale and empty (a real slide's lumens are empty or white;
 *  Mohammad picked mock B "White", 2 Dec 2026, docs/approved/white-vessels.md; cel3d.ts MICRO_FS uRetCh),
 *  so its neighbours' veins are the pale lumen, never the live blue. Gross keeps the live colours. */
export interface VesselHexes { cv: string; pv: string; art: string; duct: string }
export function stainVessels(kind: StainKind | null, live: VesselHexes): VesselHexes {
  if (kind === null) return live;
  const l = RET_HEX.lumen;
  return { cv: l, pv: l, art: l, duct: l };
}
/** The dark line round a white vessel's wall under each stain (the Reticulin's is its black silver, RET_HEX.fibre): H&E a deep eosin-purple, the Trichrome a deep blue-grey (mock B). */
export const WALL_INK: Record<StainKind, string> = { hne: '#7E3F66', trichrome: '#2C3A6B', reticulin: '#14110F' };
export const wallInkRgb = (k: StainKind): V3 => hex(WALL_INK[k]);
/** The plate key's suffix for a stain (the tissue is painted in it: a plate of its own). */
export const stainSuffix = (s: StainKind | null): string => (s === 'trichrome' ? 't' : s === 'reticulin' ? 'r' : s === 'hne' ? 'h' : '');

// ---- The Reticulin (silver) stain ----
// The Reticulin (silver) stain on the Lobule (Mohammad picked mock 2 "Light pink", 1 Dec 2026, 3:13 PM ET; docs/approved/reticulin.md).
// Gordon and Sweet's silver: reticulin fibres (type III collagen in the space of Disse) black, outlining each plate on its sinusoid faces (not each cell);
// the cords pale pink with faint nuclei; the sinusoids pale empty channels; the septa's type I collagen pale mauve-grey with black fibres in it.
// Only the colours live here, one source for the cells (hepatocytes.ts), the vessels (cel3d.ts MICRO_FS), the strands (strands.ts), the plate (plate.ts) and the neighbouring lobules (field.ts).
// The stain eases on the same clock and curve as the Trichrome (trichrome.ts TRI_EASE_MS, triEase): only one stain is on at a time (stain.ts).


/** The stain's hexes (mock 2, /mnt/project-files/mocks/2026-12-01-reticulin/v2 S2 and v3-cirrhosis S2). The same in both looks (the mock had no lightness shift). */
export const RET_HEX = {
  cyto1: '#EBB4C8', cyto3: '#E5A5BD', nucleus: '#DE9BB4', disse: '#F4D9E3',
  lumen: '#FAF0F3', fibre: '#14110F',
  // the septa's collagen (strands.ts): pale mauve-grey at low contrast, so the black reticulin leads (Mohammad, 1 Dec 3:54 PM ET: the pale mauve-grey "should be pale"); their fine fibres black
  collY: '#E2D5D4', collM: '#CBBAB8', collD: '#A69290', collFloor: '#D8CACA',
  // the neighbouring lobules' blurred lattice (field.ts): the cords and the sinusoid strokes between them
  fieldGap: '#7A5C66',
} as const;

/** How far in from a channel's outline its lumen starts, as the facing |n.v| of the tube's surface: the outer share of the tube is the plate's cytoplasm (the space of Disse and the cord's edge),
 *  the reticulin line lies where the lumen begins. 0.835 is 45% of the radius in from the outline, the mock's 5.5 plate px of a 12 px tube. */
export const RET_LUMEN_NV = 0.835;
/** The same place as a share of the tube's half width on screen (the sine of the facing angle, sqrt(1 - NV squared) = 0.55): the lumen is the middle 55% of the tube. The shader measures it in THIS
 *  coordinate, not in the facing: across a round tube the sine is exactly linear in screen position (the facing is not: its slope runs from nothing at the centre to everything at the outline), so
 *  its slope is one number over the whole tube and the line's edge is a clean, anti-aliased distance in px. From the facing's own slope, which a 2 x 2 quad reads differently on every facet and
 *  ring, the line wandered and stair-stepped (Mohammad, 2 Dec 2026: "doubled, jagged black outlines ... small notches at the junctions"). */
export const RET_LUMEN_S = Math.sqrt(1 - RET_LUMEN_NV * RET_LUMEN_NV);
/** The reticulin line's half width in CSS px: healthy, and at full sinusoidal fibrosis (the fibres thicken as the sinusoids capillarise). */
export const RET_LINE_CSS: readonly [number, number] = [0.75, 1.4];

export interface RetPalette { cyto1: V3; cyto3: V3; nucFill: V3; disse: V3; lumen: V3; fibre: V3; collY: V3; collM: V3; collD: V3; collFloor: V3; fieldGap: V3 }
/** The stain's colours (the same in both looks). */
export function retPalette(): RetPalette {
  return {
    cyto1: hex(RET_HEX.cyto1), cyto3: hex(RET_HEX.cyto3), nucFill: hex(RET_HEX.nucleus), disse: hex(RET_HEX.disse), lumen: hex(RET_HEX.lumen), fibre: hex(RET_HEX.fibre),
    collY: hex(RET_HEX.collY), collM: hex(RET_HEX.collM), collD: hex(RET_HEX.collD), collFloor: hex(RET_HEX.collFloor), fieldGap: hex(RET_HEX.fieldGap),
  };
}
/** The tissue painter's colours in the stain: its collagen (the perisinusoidal strokes, black-brown under silver), Disse's lining and the gap. */
export function retPlateRgb(): { col: V3; dis: V3; gap: V3 } {
  const p = retPalette();
  return { col: hex('#3A2C26'), dis: p.collM, gap: p.disse };
}

// ---- H&E (haematoxylin and eosin) ----
// Mohammad, 1 Dec 2026, 4:11 PM ET: a real H&E as a stain of its own, the first pick kept as the Gross look. Eosin: the cytoplasm pink (zone 3 a touch deeper), collagen paler pink;
// haematoxylin: the nuclei blue-purple; the space of Disse and the sinusoid gaps pale. The vessels keep their live colours, as under the Trichrome (stainVessels).
export const HNE_HEX = {
  cyto1: '#EFA3C0', cyto3: '#E58DB1', nucleus: '#4A2C7A', disse: '#F7DCE6',
  collY: '#F8D3E0', collM: '#F0B8CC', collD: '#DE95B2', collFloor: '#F4CAD8', fieldGap: '#F9E6EE',
} as const;
export interface HnePalette { cyto1: V3; cyto3: V3; nucFill: V3; disse: V3; collY: V3; collM: V3; collD: V3; collFloor: V3; fieldGap: V3 }
export function hnePalette(): HnePalette {
  const H = HNE_HEX, cy = hex(H.cyto1), nu = hex(H.nucleus);
  return {
    cyto1: cy, cyto3: hex(H.cyto3), nucFill: nu.map((v, i) => v + (cy[i]! - v) * 0.08) as V3, disse: hex(H.disse),
    collY: hex(H.collY), collM: hex(H.collM), collD: hex(H.collD), collFloor: hex(H.collFloor), fieldGap: hex(H.fieldGap),
  };
}
/** The tissue painter's colours under H&E: its collagen, Disse's lining and the gap. */
export function hnePlateRgb(): { col: V3; dis: V3; gap: V3 } {
  const p = hnePalette();
  return { col: p.collD, dis: p.collM, gap: p.disse };
}

// ---- The portal triad's walls under a stain (kept in this file: the boot entry's file ceiling) ----
// The portal triad's walls under a stain (Mohammad picked option A "walls by tissue", 2 Dec 2026, on the stain critique: "the triad can't be told apart under the stains").
// On a slide the three tract vessels are told apart by their walls, not their colour: the portal venule a hairline wall round the largest lumen, the hepatic arteriole a thick
// muscular coat about as wide as its small lumen, the bile ductule a ring of cuboidal cells whose nuclei bead it. Every lumen stays the pale empty lumen (white-vessels.md);
// only the wall changes, in each stain's own colours. Gross keeps the live colours (the stain's amount is 0 there). One table: the vessels' shader (cel3d.ts MICRO_INK_*) reads it.

export type WallTissue = 'vein' | 'muscle' | 'duct' | 'fibre';
/** Each wall's width under the stain as a share of its mouth's radius (k; 0: the part's own thin line), so it scales with the vessel, and the nuclei round a ductule's mouth (dots; 0: none).
 *  The arteriole's coat at 0.45 of its radius (0.8 read as a flat crimson disc, Mohammad 2 Dec: "needs a bit of work"); a ductule's cuboidal cells about half its radius. */
export const WALL_TISSUE: Record<WallTissue, { k: number; dots: number }> = { vein: { k: 0, dots: 0 }, muscle: { k: 0.45, dots: 0 }, duct: { k: 0.5, dots: 7 }, fibre: { k: 0.45, dots: 0 } };   // (fibre: the portal venule's thickened collagen wall in PSVD, a plain coat in the stain's collagen colour)
/** The most mouths of one kind the shader looks for a ductule's centre among. */
export const RET_CEN_MAX = 8;

/** The tissues' colours under each stain. Muscle: eosin's deeper pink in H&E, the Masson's red (Biebrich scarlet) in the Trichrome, the denser brown-black framework under silver.
 *  The ductule's cells: each stain's cytoplasm a touch deeper than the cords', with its nuclei (haematoxylin violet, Weigert's near-black, nuclear fast red). */
export const WALL_TISSUE_HEX: Record<StainKind, { muscle: string; duct: string; nucleus: string; fibre: string }> = {
  hne: { muscle: '#C7709A', duct: '#D58AB2', nucleus: '#4A2C7A', fibre: '#F0B8CC' },
  trichrome: { muscle: '#A9455C', duct: '#C46A84', nucleus: '#2C2850', fibre: '#4F7DB8' },
  reticulin: { muscle: '#6E5A52', duct: '#DFA2BA', nucleus: '#A84A6E', fibre: '#3A2C26' },
};
const K: readonly StainKind[] = ['hne', 'trichrome', 'reticulin'];
const per = (f: (k: StainKind) => [number, number, number]) => Object.fromEntries(K.map((k) => [k, f(k)])) as Record<StainKind, [number, number, number]>;
/** The walls' colours for the stains on screen (their shares, stainWeights): a vein's dark line (trichrome.ts WALL_INK), the muscle coat, the ductule's cells and nuclei. */
export function wallTissueRgb(w: StainWeights): { vein: [number, number, number]; muscle: [number, number, number]; duct: [number, number, number]; nucleus: [number, number, number]; fibre: [number, number, number] } {
  return {
    vein: mixByStain(w, per(wallInkRgb)), muscle: mixByStain(w, per((k) => hex(WALL_TISSUE_HEX[k].muscle))),
    duct: mixByStain(w, per((k) => hex(WALL_TISSUE_HEX[k].duct))), nucleus: mixByStain(w, per((k) => hex(WALL_TISSUE_HEX[k].nucleus))),
    fibre: mixByStain(w, per((k) => hex(WALL_TISSUE_HEX[k].fibre))),
  };
}

// ---- The normal liver's stroma under a stain (kept in this file: the boot entry's file ceiling) ----
// A real slide shows collagen in every portal tract and a faint rim at the central vein even with no fibrosis (Mohammad, 2 Dec 2026, on the stain critique:
// "thin very slight is OK"). It was drawn as the fibrosis' own early growth (a share of the strands' reveal), but early growth is the front of a ring that
// spreads out from each triad, so the healthy tract wore partial concentric arcs round the venule: "blue rings ... halo artefacts rather than stroma" (2 Dec).
// Now the stroma is a place, not a time: the tract's strands shown whole inside the tract's own reach round each triad, and the vein's inside a thin rim,
// at the stain's eased amount. No reveal front, so no ring at any zoom; fibrosis above it is unchanged (the larger shows). One chunk for the plate and every
// vessel's backing (plate.ts, cel3d.ts RET_BEHIND_GLSL), in the plate's uv (the strands' arrival-times texture's own).

/** The stroma's opacity at a full stain, the tract's reach as a share of the farthest triad vessel's outer edge (whole to `soft` of it, then fading out), and the vein's
 *  rim in its radii (in, out: each a soft edge). */
export const STROMA = { k: 0.75, reach: 1.25, soft: 0.75, cvIn: [1.0, 1.06], cvOut: [1.1, 1.22] } as const;
/** The triads the chunk looks at (the lobule's six corners, geometry.ts; tests/normal-stroma.test.ts pins it). */
export const STROMA_N = 6;
const sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The stroma's coverage at a point of the plate (uv), given the strands' arrival times there (`at`, 0 to 1; above 0.995 none) and the uniforms' values:
 *  the stain's eased amount, the triads' centres and (tract reach, vein radius) in uv, the vein's centre being the plate's. The shader's twin (STROMA_GLSL). */
export function stromaVis(uv: readonly [number, number], at: readonly [number, number, number], u: { k: number; c: readonly (readonly [number, number])[]; r: readonly [number, number] }): number {
  if (u.k <= 0) return 0;
  let dT = 1e9;
  for (const c of u.c) dT = Math.min(dT, Math.hypot(uv[0] - c[0], uv[1] - c[1]));
  const R = u.r[0], cv = u.r[1], dC = Math.hypot(uv[0] - 0.5, uv[1] - 0.5);
  const mT = at[1] > 0.995 ? 0 : 1 - sm(STROMA.soft * R, R, dT);
  const mC = at[2] > 0.995 ? 0 : sm(cv * STROMA.cvIn[0], cv * STROMA.cvIn[1], dC) * (1 - sm(cv * STROMA.cvOut[0], cv * STROMA.cvOut[1], dC));
  return STROMA.k * u.k * Math.max(mT, mC);
}
/** The shader chunk: the uniforms and `stromaVis(uv, at)` (uStromaR: tract reach, vein radius, in uv). */
export const STROMA_GLSL = /* glsl */ `
uniform float uStroma;
uniform vec2 uStromaC[${STROMA_N}];
uniform vec2 uStromaR;
float stromaVis(vec2 uv, vec3 at) {
  if (uStroma <= 0.0) return 0.0;
  float dT = 1e9;
  for (int i = 0; i < ${STROMA_N}; i++) dT = min(dT, length(uv - uStromaC[i]));
  float R = uStromaR.x, cv = uStromaR.y, dC = length(uv - 0.5);
  float mT = at.g > 0.995 ? 0.0 : 1.0 - smoothstep(${STROMA.soft.toFixed(2)} * R, R, dT);
  float mC = at.b > 0.995 ? 0.0 : smoothstep(cv * ${STROMA.cvIn[0].toFixed(2)}, cv * ${STROMA.cvIn[1].toFixed(2)}, dC)
    * (1.0 - smoothstep(cv * ${STROMA.cvOut[0].toFixed(2)}, cv * ${STROMA.cvOut[1].toFixed(2)}, dC));
  return ${STROMA.k.toFixed(2)} * uStroma * max(mT, mC);
}`;
/** The stroma's place in the plate's uv (y up, the plate `box` lobule radii from its centre to an edge): each triad's centre, and (the tract's reach: STROMA.reach times
 *  the farthest outer edge of any of a triad's vessels from its centre, `edges` the drawn radii of [ha, bd, lv]; the vein's radius `cv`). */
export function stromaUv(triads: readonly { x: number; y: number; ha: readonly number[]; bd: readonly number[]; lv: readonly number[] }[], edges: readonly [number, number, number],
  cv: number, box: number): { c: [number, number][]; r: [number, number] } {
  const s = 1 / (2 * box);
  let far = 0;
  for (const t of triads) [t.ha, t.bd, t.lv].forEach((v, i) => { far = Math.max(far, Math.hypot(v[0]! - t.x, v[1]! - t.y) + edges[i]!); });
  return { c: triads.map((t) => [0.5 + t.x * s, 0.5 - t.y * s]), r: [STROMA.reach * far * s, cv * s] };
}
