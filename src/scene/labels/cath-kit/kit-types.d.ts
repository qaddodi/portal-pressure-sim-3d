// The shapes the catheter readings' placement takes (cath-pill.js, cath-place.js, cath-leads.js, seg-hits.js). Stage pixels.
export type Box = { x0: number; y0: number; x1: number; y1: number };
/** A segment, as a box's two corners or as [x0, y0, x1, y1]. */
export type SegLike = { x0?: number; y0?: number; x1?: number; y1?: number; [i: number]: number };
/** Where a reading stands: above its point or below it, and how far it slid sideways. */
export type PillSide = { above: boolean; dx: number };
/** A reading to place: its point, its size, the side it prefers and where it stood. */
export type Pill = { x: number; y: number; w: number; h: number; prefer: boolean; was?: PillSide | null };
export type PillsAsk = { pills: Pill[]; W: number; top: number; lim: number; blockers?: Box[] };
/** planStack's kept plan. */
export type Stack = {
  swap: boolean; clean: boolean; rect: Float64Array[]; lead: Float64Array[]; n: number[];
  top: number; bot: number; m0: number; m1: number;
};
