// Shapes shared by the curve and course `.generated.js` modules. Types only.
import type { Fp } from './data.ts';

/** A params object, keys nested as the engine takes them. */
export type Tree = Record<string, unknown>;
/** A step the worker runs (the engine's 'sequence' message). */
export type Step = { preset?: string; presetDays?: number; params?: Tree; restart?: boolean; days?: number; action?: unknown; [k: string]: unknown };
/** A second sweep of a curve. */
export type Against = { label: string; params: Tree; pair?: boolean; of?: string | null; dash?: boolean; own?: string };
/** A patient a curve is drawn on in place of the slide's own. */
export type CurvePatient = { preset: string; params?: Tree; presetDays?: number };
/** A state shown as a point: from a slide of the deck or from a preset. */
export type Dot = { slide?: string; preset?: string; params?: Tree; presetDays?: number; days?: number; name?: string; walk?: string; on?: number[]; fp?: Fp | null };

/** A deck slide's `tool: { kind: 'curve', … }` (hand-written, so most fields are optional; a `+` is applied where one may arrive as a string). */
export interface CurveTool {
  kind?: string; param?: string; from?: number | string; to?: number | string; step?: number | string; x?: string; points?: Step[]; days?: number | string;
  also?: Tree; patient?: CurvePatient; against?: Against | Against[]; lines?: string | string[]; names?: Record<string, string>; styles?: string[];
  reading?: string; label?: string; unit?: string; cuts?: boolean | number[] | 'ticks'; cutTicks?: boolean; xCuts?: boolean | number | number[];
  ring?: boolean; dots?: Dot | Dot[]; walk?: boolean; pointTag?: string;
  [k: string]: unknown;
}

/** A deck slide's `tool: { kind: 'course', … }`: every option is checked by courseOf. */
export interface CourseTool {
  reading?: unknown; zones?: unknown; from?: unknown; event?: unknown; wait?: unknown; after?: unknown; then?: unknown; words?: unknown;
  [k: string]: unknown;
}

/** One line of a curve: a reading's name, unit, decimals, scale and colour. */
export type LineMeta = { k: string; name: string; unit: string; d: number; x: number; c: string; dash?: boolean; ref?: boolean };
/** The x axis's words, unit, decimals, scale and (against a reading) its key. */
export type AxisMeta = { name: string; unit: string; d: number; x: number; k?: string };
/** A tile's or a line-only reading's words, as lineMeta reads them. */
export type TileLike = Partial<{ bp: boolean; meanN: string; t: string; n: string; u: string; d: number; x: number }>;
/** A curve's series: with lx, each line has its own xs. */
export type SeriesLike = { xs: number[]; ys: (number | null)[][]; lx?: number[][] };
/** A cut-off in shown units with its rating ('mid' or 'hi'). */
export type Cut = { v: number; rate: string };
/** An axis's ends and numbers. */
export type Scale = { min: number; max: number; ticks: number[] };
/** A segment [x1, y1, x2, y2], with its weight as an obstacle. */
export type Seg = number[] & { w?: number };
/** What a word must keep off: boxes are [x0, y0, x1, y1]; a line is level, at y, from x0 to x1. */
export interface Obstacles {
  lines?: { y: number; x0: number; x1: number; w?: number; side?: number }[];
  segs?: Seg[]; boxes?: number[][]; bounds?: number[] | null; inside?: number[] | null; boxW?: number; segPad?: number;
}
/** A spot a word may take. */
export type Cand = { x: number; y: number; anchor: 'start' | 'middle' | 'end' };
/** A dot and its name's width. */
export type DotItem = { x: number; y: number; w: number };
/** Where a dot's name stands; ok false: no clear spot. */
export type DotName = { x: number; y: number; anchor: Cand['anchor']; box: number[]; lead: number[] | null; ok: boolean; cross: number };
