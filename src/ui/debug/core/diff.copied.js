// Copied from the 2D app at b3058ef3 (src/ui/packet/diff.js). Kept here since 28 Nov 2026: edit this file directly.
// Comparing two screen reports and two lists of findings (plan section 3, steps 1 and 4): "does the replay match what the person saw?" and "what did the fix change?".
// Pure JSON in, JSON out.

import { findingKey, isMotion } from './packet.copied.js';

/** Parts of a report that differ between runs of one state for reasons that are not the bug: the build, the device's memory and speed, time. */
export const VOLATILE = ['findings', 'errors', 'health', 'page.commit', 'page.build', 'page.device', 'motion'];

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const nameOf = (v) => (isObj(v) ? v.id ?? v.name ?? v.key ?? v.text : undefined);
const near = (a, b, tol) => Math.abs(a - b) <= tol + 0.005 * Math.max(Math.abs(a), Math.abs(b));
const ignored = (path, ignore) => ignore.some((p) => path === p || path.startsWith(`${p}.`) || path.startsWith(`${p}[`));


const shorten = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s === undefined ? 'absent' : s.length > 60 ? `${s.slice(0, 57)}...` : s; };

/**
 * Findings before and after: `still` (in both), `fixed` (only before), `introduced` (only after). A finding is the same one when its rule and what it is about match;
 * a `still` one whose `where` changed is marked `changed` (a fix that made it smaller is progress, not done).
 */
export function compareFindings(before, after) {
  const bk = new Map((before || []).map((f) => [findingKey(f), f])), ak = new Map((after || []).map((f) => [findingKey(f), f]));
  const still = [], fixed = [], introduced = [];
  for (const [k, f] of bk) { if (ak.has(k)) still.push({ ...ak.get(k), changed: (ak.get(k).where || '') !== (f.where || '') ? { was: f.where || '' } : undefined }); else fixed.push(f); }
  for (const [k, f] of ak) if (!bk.has(k)) introduced.push(f);
  return { still, fixed, introduced };
}

