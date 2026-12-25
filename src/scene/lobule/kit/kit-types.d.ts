// The shapes the lobule's painters, its field tile and its mouths take (lobule-paint, lobule-look, field-tile, lobule-mouths .generated.js).

/** A colour, r g b in 0 to 1. */
export type Rgb = ArrayLike<number>;
/** What the painters draw on: a canvas context, or the recorder that stands in for one and takes colours as numbers. */
export type PaintCtx = (CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) & {
  setFillRGBA?(r: number, g: number, b: number, a: number): void;
  setStrokeRGBA?(r: number, g: number, b: number, a: number): void;
};
export type TokenReader = (name: string, alpha?: number | string) => string;

// (a method's parameters are compared both ways: a path may ask for more of its options than a band's)
type PathFn = { at(o: BandArg, u: number, out: number[]): void }['at'];
/** A band's options as fibrousBand and bandGeomInto read them; path writes the centre line's point at u into out. */
export type BandArg = { w: number; rgb?: Rgb | null; a?: number; seed?: number; e0?: number; e1?: number; amp?: number; detail?: number; path?: PathFn | null };
export type SeptumOpt = BandArg & { rgb: Rgb | null; a: number; e0: number; e1: number; amp: number; seed: number; pts: number[][] | null };
/** A tract's bundle (tractPath): a wavy arc in the tract's own frame. */
export type TractOpt = BandArg & { a: number; a0: number; span: number; r0: number; phase: number; rx: number; ry: number };
/** A collar's bundle (cuffPath), round (cx, cy) in a collar `th` thick. */
export type CuffOpt = BandArg & { a: number; seed: number; cx: number; cy: number; a0: number; span: number; r0: number; th: number };

/** bandGeomInto's band: P and N are x, y pairs, Wd a width a sample. */
export type BandFlat = { P: Float64Array; N: Float64Array; Wd: Float64Array; n: number; L0: number };
/** bandGeom's band. */
export type BandPoints = { n: number; P: number[][]; N: number[][]; Wd: number[]; L0: number };
export type Fibre = { off: number; fp: number; wav: number; iA: number; iB: number; lw: number; deep: boolean };
export type Nucleus = { x: number; y: number; rx: number; ry: number; ang: number };

export type Hexagon = { x: number; y: number; corners: number[][] };
/** A stellate cell: where it sits, the way it lies (a) and the normal of its wall. */
export type Stellate = { x: number; y: number; a: number; nx: number; ny: number };
export type Cell = { x: number; y: number; a: number; l: number; w: number; tone: number; nu: number; q: number; drop: number; jx: number; jy: number; ja: number };
/** The view's plain values paintLobule draws from (lobule-zoom.js worldInput; plate.ts plateInput). */
export type PaintInput = {
  m: { congU: number; septU: number; fibSin: number; act: number; fibPre: number; fibPost: number };
  G: { R: number; cx: number; cy: number; rt: number; rs0: number; rcv0: number; lobules: Hexagon[]; cells: Cell[]; hsc: Stellate[]; septaPC: { pts: number[][] }[] };
  dark: boolean; zonesOn: boolean;
  rgb: { bg: Rgb; gap: Rgb; cell: Rgb; col: Rgb; dis: Rgb };
  sin: { pts: number[][]; r: number }[];
  cvIn: number;
};

/** The field tile drawTile paints: its lobules' radius, then what was made. */
export type Tile = { R: number; tw?: number; th?: number };
export type TileLook = { cell: string; gap: string; cvc: string; pvc: string; art: string; duct: string; dark: boolean; fs: { su: number; pre: number; post: number; sin: number; cong: number } };

/** A lobule tube as the mouths read it, and a join by the tubes' indices. */
export type MouthTube = { id: number; pts: number[][] };
export type MouthJoin = { members: number[] };
export type MouthSite = { cx: number; cy: number; rim: number; list: { ang: number; oid: number }[] };
