// A sheet is laid in several versions (notes-pages.ts TRIES), each a set of knobs (scale, spill, snug, …). Most sheets read only some of them: a sheet with no plate never asks how large a
// plate's figure is, and a plate that fits never asks whether a block that does not fit spills. A version that differs from one already laid only in knobs that one never read would
// take every decision the same way, so it lays the very same sheet; laying it again costs a forced layout for each unit put (110,000 of them, 35 s, on Outflow; 43 s on Lobule, 15 Dec).
// The rule is general, not a list of cases: record which knobs each laying reads, and skip a version that agrees on all of them.

/** The knobs of a version: everything a version says of how a sheet is laid. */
export interface Knobs {
  scale: number; spill: boolean; snug?: boolean; grow?: boolean; strip?: boolean; runOn?: boolean; bleed?: boolean; sideHead?: boolean; headUp?: boolean
  give?: number; capAcross?: boolean; capBeside?: boolean; tableWaits?: boolean; tableOverleaf?: boolean; srcUp?: boolean; wideWaits?: boolean
}
/** Every knob a version has (a new one is added here, or the rule cannot see it and skips versions it should lay: tests/notes-knobs.test.ts holds the list to the interface's own). */
export const KNOB_NAMES: readonly (keyof Knobs)[] = ['scale', 'spill', 'snug', 'grow', 'strip', 'runOn', 'bleed', 'sideHead', 'headUp', 'give', 'capAcross', 'capBeside', 'tableWaits',
  'tableOverleaf', 'srcUp', 'wideWaits'];

/** A version that records which of its knobs are read: lay the sheet with `probe`, then `used` holds them. */
export function watched<T extends Knobs>(t: T): { probe: T; used: ReadonlySet<keyof Knobs> } {
  const used = new Set<keyof Knobs>();
  const probe = {} as T;
  for (const k of KNOB_NAMES) Object.defineProperty(probe, k, { enumerable: true, get: () => { used.add(k); return t[k]; } });
  return { probe, used };
}

/** Whether `b` agrees with `a` on every knob in `used`: laid, it would take the decisions `a` took, and lay the same sheet. */
export const sameOn = (a: Knobs, b: Knobs, used: ReadonlySet<keyof Knobs>): boolean => [...used].every((k) => a[k] === b[k]);
