// The record shapes the procedure kit's plain-geometry modules pass about (balloon-gas.js, proc-routes.js, hvpg-balloon.js, surgical-shunts.js).
import type { ProcParams } from './proc-spec.js';

/** The stomach fit of the gastric balloon (balloon-gas.js fitGas). */
export type Pt = [number, number];
export type GasFit = { mouth: Pt; poly: Pt[]; dir: Pt; deg: number; p0: number[]; b: number; L: number };
/** The tube's course (balloon-gas.js tubePath): its points, the length to each, and where the drawn-up balloon's upper end is. */
export type TubePath = { f: GasFit; pts: Pt[]; arc: number[]; total: number; final: number; p0Arc: number; mouth: Pt };
/** The vessels' drawn courses as a route is laid on them: by id, the points [x, y]. */
export type Courses = Record<string, { cur: number[][] }>;
/** What lays a route's legs, in the order the catheter travels (route.ts, route-placed.ts). */
export interface RouteBuilder {
  pts(list: number[][], id: string, f: number, name?: string): void;
  vessel(id: string, o?: { rev?: boolean; a?: number; b?: number; until?: (q: number[]) => boolean; near?: number[]; name?: string; from?: number[]; r?: number }): void;
}
export type RouteSpec = { ids: string[]; start: number; tip: [string, number]; focus: string[]; build(B: RouteBuilder): void };
/** A split vein's pieces end to end (proc-routes.js wholeOf). */
export type WholeVein = { ids: string[]; cuts: number[] };
/** The HVPG route at a length: the catheter's point and direction, the vein's own centre there and the lumen's radius. */
export type RouteAt = (d: number) => { p: number[]; t: number[]; w?: number[] | null; r: number };
/** The patient's settings as far as a shunt order reads and writes them (the free sim's params, or the treatment menu's). */
export type ShuntParams = { dsrs?: boolean; portocaval?: boolean; portocavalSide?: boolean; mesocaval?: boolean; rex?: boolean } & Record<string, unknown>;
export interface SurgicalShunt {
  id: string; key: string; edge: string; proc?: string; label: string; the: string; short?: string; sub: string; kw: string; done: string;
  on(p: ShuntParams): boolean;
  apply(p: ShuntParams): ShuntParams;
  remove(p: ShuntParams): ShuntParams;
  blocked(p: ShuntParams): string;
}
