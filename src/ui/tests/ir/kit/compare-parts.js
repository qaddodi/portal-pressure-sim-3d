// @ts-check
import { fmt } from '../ir-shims.js';
import { PSG } from '../../../../engine/hv-flag.ts';
export const NOTHING_PINNED = 'Nothing pinned yet. Tap Compare from here on the timeline (or press P) to pin this moment, then change the stent: the table shows what changed.';
export const DASH = '—';
/** @typedef {import('./parts-types').StentRead} StentRead */
/** @typedef {import('./parts-types').PpgRead} PpgRead */

/** @typedef {{ k: string, n: string, u: string, d: number, v(m: PpgRead | null | undefined, st: StentRead | null | undefined): number | null | undefined }} Row */

// name, unit, decimals, the value from a metrics record (the stent's state, or null with no stent).
export const ROWS = /** @type {Row[]} */ ([
  { k: 'ppg', n: PSG.short, u: 'mmHg', d: 1, v: (m) => m?.ppg },
  { k: 'flow', n: 'Stent flow', u: 'L/min', d: 1, v: (m, st) => st?.flow },
  { k: 'dp', n: 'Across stent', u: 'mmHg', d: 1, v: (m, st) => st?.dp },
  { k: 'open', n: 'Open diameter', u: 'mm', d: 1, v: (m, st) => st?.d },
  { k: 'end', n: 'End narrowing', u: '%', d: 0, v: (m, st) => (st ? 100 * (st.end ?? 0) : null) },
  { k: 'red', n: 'Waist narrowing', u: '%', d: 0, v: (m, st) => (st ? 100 * (st.red ?? 0) : null) },
  { k: 'lumen', n: 'Narrowest lumen', u: 'mm', d: 1, v: (m, st) => st?.dWaist },
  { k: 'waist', n: 'Waist length', u: 'cm', d: 1,
    v: (m, st) => (/** @type {number} */ (st?.red) > 0.0005 ? /** @type {StentRead} */ (st).geom?.waist : null) },   // (a stent with no waist has no waist length: a dash, not a length)
  { k: 'taper', n: 'Taper, each end', u: 'cm', d: 1, v: (m, st) => (/** @type {number} */ (st?.red) > 0.0005 ? /** @type {StentRead} */ (st).geom?.trans : null) },
  { k: 'peak', n: 'Stent peak velocity', u: 'cm/s', d: 0, v: (m, st) => st?.vPeak },
]);
export const num = (/** @type {unknown} */ x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/** The change between two readings as the compare table prints it: its class, the mark and the words. */
export function changeOf(/** @type {number | null | undefined} */ a, /** @type {number | null | undefined} */ b, /** @type {number} */ d) {
  if (a == null || b == null) return { cls: 'd same', tri: '', txt: DASH };
  const dd = b - a, same = Math.abs(dd) < Math.pow(10, -d) * 0.5;
  return same ? { cls: 'd same', tri: '', txt: DASH } : { cls: 'd ' + (dd > 0 ? 'up' : 'down'), tri: dd > 0 ? '▲' : '▼', txt: `${dd > 0 ? '+' : '−'}${fmt(Math.abs(dd), d)}` };
}

