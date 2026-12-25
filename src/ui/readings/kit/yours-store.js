// @ts-check

// "Yours" on this device (Work backward, src/engine/portal/yours.js): the saved records live in this browser's storage and nowhere else, so a patient made from
// readings is not on another device and is not in a share link (the link carries the model's settings, which any device can open). Storage can be
// refused (a private window, site data blocked, a full quota): reads then give nothing and a save keeps the list in memory for the page's life.

import { prefs } from '../readings-dom.ts';
import { cleanYours, yoursRecord, YOURS_MAX } from '../../../engine/hales/portal/yours.js';
import { caught } from '../readings-dom.ts';

/** @typedef {ReturnType<typeof cleanYours>} Saved */
export const YOURS_KEY = 'pps.yours';
let mem = /** @type {Saved | null} */ (null);   // (the list when storage will not take it)

/** The saved records, made safe (engine/portal/yours.js cleanYours). */
export function readYours() {
  if (mem) return mem;
  try { return cleanYours(JSON.parse(prefs.getItem(YOURS_KEY) || '[]')); } catch (e) { caught('yours-store:read', e); return []; }
}
function write(/** @type {Saved} */ list) {
  try { prefs.setItem(YOURS_KEY, JSON.stringify(list)); mem = null; } catch (e) { caught('yours-store:write', e); mem = list; }
  return list;
}
/** Save the patient for family f at settings p (and its steps, in order), made from `readings`; the newest first, the oldest dropped past YOURS_MAX. Returns { list, rec }.
 *  `refuseFull` (a shared link's patient, 12 Dec 2026 outside review H1): a patient this device does not hold is NOT saved when the list is full, so no saved patient and its readings are pushed out
 *  by a link; the list is read again here, so another tab's save a moment ago counts. Then { list, rec: null, full: true }.
 *  @param {string} f @param {unknown} p @param {unknown} readings @param {unknown} [steps] @param {boolean} [refuseFull] */
export function saveYours(f, p, readings, steps = null, refuseFull = false) {
  const rec = yoursRecord(f, p, readings, undefined, steps);   // (steps: what happened after the family made the patient, engine yours.js; null for none; undefined: now)
  const held = readYours();
  if (!rec) return { list: held, rec: null };
  if (refuseFull && held.length >= YOURS_MAX && !held.some((/** @type {Saved[number]} */ r) => r.id === rec.id)) return { list: held, rec: null, full: true };
  const list = [rec, ...held.filter((/** @type {Saved[number]} */ r) => r.id !== rec.id)].slice(0, YOURS_MAX);
  return { list: write(list), rec };
}
/** Forget one saved patient. Returns the list that is left. */
export const removeYours = (/** @type {string} */ id) => write(readYours().filter((/** @type {Saved[number]} */ r) => r.id !== id));
