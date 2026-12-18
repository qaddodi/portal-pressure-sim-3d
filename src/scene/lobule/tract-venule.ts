// The portal venule of each of the lobule's six tracts in porto-sinusoidal vascular disease (psvd): the one place that says what each tract's venule is, from the setting `psvdU` (0..1, model.ts tissueOf).
// PSVD is patchy (EASL 2026 and Guido 2019 read the venule's loss tract by tract; the engine has one resistance for the whole lobe): about four of the six tracts are abnormal, at least one is spared,
// one has no lumen at all (the arteriole and the duct are still there) and the muscular wall is its own finding, in some narrowed tracts and not in others. A drawing choice, not a measured
// pattern: which tract is which is fixed (a stable id per tract, 0 to 5 = the corner's index in geometry.ts), so the same patient draws the same lobule every time, and the framed tract
// (captions.ts framedTriad, 3) is a narrowed one, so a slide that frames "the tract" frames the disease. Nothing here reads a pressure and nothing feeds the solver.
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

/** The six lumens (the mouths' scales) and the six coats (the wall discs' scales) as the part's uniform arrays want them. */
export function tractScales(psvdU: number, lumen: number[], coat: { muscle: number[]; fibre: number[] }): void {
  tractVenules(psvdU).forEach((t) => { lumen[t.id] = t.lumen; coat.muscle[t.id] = t.kind === 'muscle' ? t.coat : 0; coat.fibre[t.id] = t.kind === 'fibre' ? t.coat : 0; });
}
