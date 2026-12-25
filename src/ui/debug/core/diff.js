// @ts-check

// Comparing two screen reports and two lists of findings (plan section 3, steps 1 and 4): "does the replay match what the person saw?" and "what did the fix change?".
// Pure JSON in, JSON out.

import { findingKey } from './packet.js';

/** @typedef {import('./finding.js').Finding} Finding */

/**
 * Findings before and after: `still` (in both), `fixed` (only before), `introduced` (only after). A finding is the same one when its rule and what it is about match;
 * a `still` one whose `where` changed is marked `changed` (a fix that made it smaller is progress, not done).
 */
export function compareFindings(/** @type {Finding[] | null | undefined} */ before, /** @type {Finding[] | null | undefined} */ after) {
  const bk = new Map((before || []).map((f) => [findingKey(f), f])), ak = new Map((after || []).map((f) => [findingKey(f), f]));
  const still = [], fixed = [], introduced = [];
  for (const [k, f] of bk) { if (ak.has(k)) still.push({ ...ak.get(k),
    changed: (/** @type {Finding} */ (ak.get(k)).where || '') !== (f.where || '') ? { was: f.where || '' } : undefined }); else fixed.push(f); }
  for (const [k, f] of ak) if (!bk.has(k)) introduced.push(f);
  return { still, fixed, introduced };
}

