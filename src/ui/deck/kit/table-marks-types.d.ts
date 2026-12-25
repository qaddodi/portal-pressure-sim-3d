// Shapes table-marks.js and its readers share (types only).
import type { liverResistanceAt } from '../../../engine/liver-res.ts';

/** [colour class, word], frozen at runtime: the class is null where the word is neutral. */
export type Rating = [string | null, string];
/** The readings a rating or a table cell looks at: a fingerprint, or a table row's readings with the network it kept (`at`). */
export interface Facts {
  asc?: number | null; sbp?: number | null; mapFrom?: number | null; respAt?: number | null; ivc?: number | null; ra?: number | null; pvVel?: number | null; rih?: number | null;
  at?: Parameters<typeof liverResistanceAt>[0];
  [key: string]: unknown;
}
/** One reading's tile: name (n: the short one), sub-line, unit, decimals, scale factor, better direction and long description. */
export interface Tile { t: string; n?: string; s: string; u: string; d?: number; x?: number; better?: number; bp?: boolean; mean?: string; meanN?: string; long?: string }
/** RATE by reading key; the PPG's class is never null. */
export type Rates = Readonly<Record<string, (v: number, f?: Facts) => Rating>> & { readonly ppg: (v: number) => [string, string] };
/** A tile's scale bar: from, to, the cut-offs between its bands. */
export interface Scale extends Array<number | number[]> { 0: number; 1: number; 2: number[] }
