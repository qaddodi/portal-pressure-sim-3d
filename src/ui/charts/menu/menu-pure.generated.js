// @ts-check

import { RATE } from '../../deck/kit/table-marks.js';
import { SEV_OF_RATE, psgSev } from '../../../engine/hales/portal/pressure-cuts.js';
import { hvpgBesideShunt } from '../../../engine/hales/portal/topology.js';
import { SURGICAL_BY_ID } from '../../../scene/procedures/kit/surgical-shunts.js';
import { procLabel } from '../../../scene/procedures/kit/procedure-names.js';
/** @import { MenuParams, MenuItem } from './types.d.ts' */
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
const occluded = (/** @type {MenuParams} */ p, /** @type {string} */ id) => 1 - (1 - (p.stenosis?.[id] || 0)) * (1 - (p.thrombus?.[id] || 0));

// One record for each treatment: its id, its names (the full one, a shorter for a tight spot), the change it makes to the patient's settings (a
// patch the worker merges), whether it is already in place (then it is the ring, not a dot) and whether it can be offered to this patient.
const surgical = (/** @type {string} */ id, /** @type {string} */ key, /** @type {string} */ name,
  /** @type {string} */ short) => ({
  id, name, short, patch: SURGICAL_BY_ID[key].apply({}), has: (/** @type {MenuParams} */ p) => SURGICAL_BY_ID[key].on(p), can: (/** @type {MenuParams} */ p) => !SURGICAL_BY_ID[key].blocked(p) });
const NO_TIPS = (/** @type {MenuParams} */ p) => !p.tips?.on && occluded(p, 'PV_TRUNK') < 0.8 && !p.dips?.on;
export const MENU = /** @type {MenuItem[]} */ ([
  { id: 'propranolol', name: 'Propranolol', patch: { drugs: { propranolol: true, carvedilol: false } }, has: (p) => !!p.drugs?.propranolol, can: () => true },
  { id: 'carvedilol', name: 'Carvedilol', patch: { drugs: { carvedilol: true, propranolol: false } }, has: (p) => !!p.drugs?.carvedilol, can: () => true },
  { id: 'pse', name: 'Splenic embolization', short: 'Embolization', patch: { splenicRx: 1 }, has: (p) => (p.splenicRx || 0) >= 1, can: (p) => !p.splenicRx },
  { id: 'recanalization', name: 'Recanalization', short: 'Recanalize', patch: { thrombus: { PV_TRUNK: 0 } }, has: () => false, can: (p) => (p.thrombus?.PV_TRUNK || 0) >= 0.5 },
  { id: 'tips8', name: 'TIPS, 8 mm', patch: { tips: { on: true, d: 8 } }, has: () => false, can: NO_TIPS },
  { id: 'tips10', name: 'TIPS, 10 mm', patch: { tips: { on: true, d: 10 } }, has: () => false, can: NO_TIPS },
  // (its short name, for a card too narrow for the full one beside its neighbour: "Embolization · DSRS" on an iPhone, owner's pick, 2 Dec)
  { ...surgical('warren', 'warren', procLabel('dsrs'), 'DSRS'), can: (p) => !SURGICAL_BY_ID.warren.on(p) },
  { ...surgical('mesocaval', 'mesocaval', 'Mesocaval shunt', 'Mesocaval') },
  { ...surgical('portocaval', 'pc-es', 'Portocaval shunt', 'Portocaval') },
  { ...surgical('rex', 'rex', 'Meso-Rex bypass', 'Meso-Rex') },
]);
const BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m]));

/** The treatments offered to a patient (their settings): the menu's records in its order, less those already in place or not suited to him; `rows`
 *  (the slide's list of ids) offers only those.
 * @param {unknown} params (the patient's settings, MenuParams)
 * @param {readonly string[]|null} [rows]
 */
export function menuOptions(params, rows = null) {
  const p = /** @type {MenuParams} */ (params || {}), want = Array.isArray(rows) ? rows.filter((id) => BY_ID[id]) : null;
  return MENU.filter((m) => (!want || want.includes(m.id)) && !m.has(p) && m.can(p));
}
/** The ring's name: the patient with nothing done to him, or as he stands now when something already is. */
export const baseName = (/** @type {unknown} */ params) => (MENU.some((m) => m.has(/** @type {MenuParams} */ (params || {}))) ? 'As now' : 'No treatment');
/** The steps for ctx.run: each treatment its own change from the slide's state (every step starts again from it). */
export const menuSteps = (/** @type {Partial<MenuItem>[]} */ opts) => opts.map((m) => ({ params: m.patch, restart: true }));
/** The dots, in shown units, from the run's states: [{ id, name, short, ppg, shunt, liver }] (a treatment the model gave no reading for left out). */
export function menuPoints(/** @type {(Pick<MenuItem, 'id' | 'name' | 'short'> & Partial<MenuItem>)[]} */ opts,
  /** @type {({ fp?: Record<string, unknown> } | null | undefined)[] | null | undefined} */ outs) {
  if (!Array.isArray(outs) || outs.length !== opts.length) return null;
  // (stent: the treatment puts in a shunt the gradient is then read across, so its dot is rated on the post-TIPS target: ratingTok)
  return opts.map((m, i) => ({ id: m.id, name: m.name, short: m.short || m.name, ppg: /** @type {number} */ (outs[i]?.fp?.ppg), liver: /** @type {number | undefined} */ (outs[i]?.fp?.liver),
    shunt: /** @type {number} */ (outs[i]?.fp?.shunt), stent: hvpgBesideShunt(m.patch) }))
    .filter((q) => Number.isFinite(q.ppg) && Number.isFinite(q.shunt));
}
/** The PPG's rating colour token for a dot ('ok', 'caution', 'danger'), from the app's own cut-offs. Across a stent the gradient is the PSG, on its post-TIPS target (under 12);
 *  before one the PPG is red from 10 on the engine's PPG_CUTS (4 Dec), never on the 12 (his ruling Q11 A, 3 Dec 2026). */
export const ratingTok = (/** @type {number} */ ppg, stent = false) => (stent ? psgSev(ppg) : /** @type {Record<string, string>} */ (SEV_OF_RATE)[RATE.ppg(ppg)[0]] || 'ok');
// (The chart's geometry and its names are frame.ts's: menuGeo and dot-labels.ts, measured, 2 Dec. The numbered key under the chart is gone: owner's pick B.)
