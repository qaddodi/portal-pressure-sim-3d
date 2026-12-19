// Each lobule tract's portal venule in PSVD from `psvdU` (model.ts tissueOf): patchy, a stable id per corner, one spared pair, one obliterated; a drawing choice, nothing reaches the solver.
// The framed tract (captions.ts framedTriad, 3) is a narrowed muscular one, so a slide that frames "the tract" frames the disease.
import { clamp } from '../../shared/num.ts';

export const N_TRACTS = 6;
export type Patency = 'spared' | 'narrowed' | 'obliterated';
/** The coat a thickened venule wears: smooth muscle (the venule gone arteriole-like, Masson's red) or collagen (a fibrous wall, blue), none in a spared tract. */
export type WallKind = 'none' | 'muscle' | 'fibre';

export interface TractVenule {
  /** the tract's stable id (the corner index, 0 to 5) */
  id: number;
  patency: Patency;
  /** the lumen's radius as a share of the venule's rest radius now (1 spared, 0 none): the outer contour is always the rest radius */
  lumen: number;
  /** the wall's thickness as a share of the rest radius now (1 - lumen): the ring between the lumen and the kept outer contour */
  wall: number;
  /** what the wall is made of, and how much of it shows now, 0..1 (it comes in as the lumen goes) */
  kind: WallKind;
  coat: number;
}

/** Each tract at full disease: the lumen left, the wall's tissue, and the span of `psvdU` over which the tract goes from healthy to that (the framed tract first, the last to go the fibrous ones). */
export const TRACT_PATTERN: readonly { lumen: number; kind: WallKind; from: number; span: number }[] = [
  { lumen: 1, kind: 'none', from: 0, span: 1 },        // 0 spared
  { lumen: 0, kind: 'fibre', from: 0.2, span: 0.45 },  // 1 obliterated: no lumen, a collagen plug in the venule's outline; the artery and duct stay
  { lumen: 1, kind: 'none', from: 0, span: 1 },        // 2 spared
  { lumen: 0.45, kind: 'muscle', from: 0, span: 0.4 }, // 3 narrowed, muscular wall (the framed tract)
  { lumen: 0.65, kind: 'fibre', from: 0.3, span: 0.4 },// 4 narrowed, a collagen wall and no muscle
  { lumen: 0.3, kind: 'muscle', from: 0.1, span: 0.4 },// 5 narrowed, muscular wall
];

const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** The six tracts' venules at a setting. The lumens ease with `psvdU` (nothing pops); a tract whose lumen reaches 0.02 of the rest radius is read as obliterated. */
export function tractVenules(psvdU: number): TractVenule[] {
  const u = clamp(psvdU, 0, 1);
  return TRACT_PATTERN.map((p, id) => {
    const lumen = 1 + (p.lumen - 1) * smooth(p.from, p.from + p.span, u);
    const wall = 1 - lumen;
    return {
      id, lumen, wall, kind: p.kind,
      coat: p.kind === 'none' ? 0 : smooth(0, 0.2, wall),
      patency: lumen < 0.02 ? 'obliterated' : lumen > 0.98 ? 'spared' : 'narrowed',
    };
  });
}

/** An inlet's width as a share of its rest width: gone when its venule is shut, thinned with the lumen before that. */
export const inletScale = (lumen: number): number => smooth(0, 0.25, lumen) * (0.4 + 0.6 * lumen);

/** A tube's width at its own venule, as a share of its full width, when the next tract's venule feeds its far end alone.
 *  A shut venule's tube tapers to this at the plug, never to nothing (cel3d.ts PART_VS_PLACE). */
export const INLET_FEED_END = 0.45;

/** A tube's width as a share of its full width, `y` along from its own venule (0) to the edge's middle (1): the twin of cel3d.ts PART_VS_PLACE.
 *  `own` and `next` are the two tracts' `inletScale`s: the tube is the wider of its own venule's and the next tract's feeding its far end. */
export function inletWidthAt(own: number, next: number, y: number): number {
  const ownSide = own + (1 - own) * smooth(0.55, 1, y) * smooth(0.03, 0.15, own);
  return Math.max(ownSide, next * (INLET_FEED_END + (1 - INLET_FEED_END) * y));
}

/** The six lumens (the mouths' scales), the six coats (the wall discs' scales) and the six inlet widths as the part's uniform arrays want them. */
export function tractScales(psvdU: number, lumen: number[], coat: { muscle: number[]; fibre: number[]; inlet: number[] }): void {
  tractVenules(psvdU).forEach((t) => {
    lumen[t.id] = t.lumen; coat.inlet[t.id] = inletScale(t.lumen);
    coat.muscle[t.id] = t.kind === 'muscle' ? t.coat : 0; coat.fibre[t.id] = t.kind === 'fibre' ? t.coat : 0;
  });
}

/** The tracts whose venule has no lumen at a setting: the names of a tract's vessels stand with another one (captions.ts labelledTriad). */
export const shutTracts = (psvdU: number): Set<number> => new Set(tractVenules(psvdU).filter((t) => t.patency === 'obliterated').map((t) => t.id));
