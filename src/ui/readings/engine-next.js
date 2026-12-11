// TEMPORARY ADAPTER: delete this file after the engine sync that brings the From readings contract of 11 Dec 2026 (fit-redesign-10dec/engine-contract.md):
// `factsSummary(facts)` and the paired readings (READINGS entries with `needs: 'pair'` and `before: '<key>'`, keys ending in `After`). Until then the app's engine
// copy has neither, so each name is read here, once, with a fallback that gives the same shape from what the copy has today. After the sync: call factsSummary
// and READINGS directly in results-view.js and remove this file and its fallbacks (tests/from-readings-results.test.ts names the adapter's two exports).
import * as INVERSE from '../../engine/hales/portal/inverse.js';

const { READINGS } = INVERSE;
// (read by a name held in a variable, so the bundler keeps the namespace and says nothing about an export the copy does not have yet)
const SUMMARY = 'factsSummary';
/** @type {((facts: unknown) => { held?: string[], against?: string[] }) | undefined} */
const engineSummary = /** @type {any} */ (INVERSE)[SUMMARY];

/** Whether the engine copy already has the new facts summary (the test reports which path ran). */
export const hasFactsSummary = typeof engineSummary === 'function';

const typedNumber = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/**
 * What is known for sure, in words: the engine's `factsSummary(facts).held` once it is synced; until then the facts the copy knows (a TIPS and its stent,
 * from the normalised facts and what was typed) and a typed serum albumin.
 */
export function heldFacts(facts, raw = {}) {
  if (hasFactsSummary) return [...(engineSummary(facts ?? {})?.held ?? [])];
  const out = [];
  if (facts?.tips) out.push(facts.d != null ? `TIPS, ${facts.d} mm stent` : 'TIPS, stent diameter fitted');
  // (the facts step, 11 Dec: a TIPS answered No is 'no', and the serum albumin is the fact `alb`; the older forms still read)
  else if (raw.tips === 'no' || (raw.tips != null && raw.tips !== '' && Number(raw.tips) === 0)) out.push('No TIPS');
  const alb = typedNumber(raw.alb ?? raw.salb);
  if (alb != null) out.push(`Serum albumin ${alb.toFixed(1)}`);
  return out;
}

/** A reading taken after the TIPS in a paired fit: `needs: 'pair'` in the synced engine; a key ending in `After` until then. */
export const isAfter = (k) => READINGS[k]?.needs === 'pair' || /After$/.test(k);
/** The before key an after reading pairs with. */
export const beforeOf = (k) => READINGS[k]?.before ?? k.replace(/After$/, '');
