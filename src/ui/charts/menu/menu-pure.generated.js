// Copied from the 2D app's src/ui/tool-menu.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck (the 2D app's own code, kept as it is: the drawing half is src/ui/charts/menu/frame.ts)
import { RATE } from '../../deck/from2d/table-marks.js';
import { SEV_OF_RATE, psgSev } from '../../../engine/hales/portal/pressure-cuts.js';
import { hvpgBesideShunt } from '../../../engine/hales/portal/topology.js';
import { SURGICAL_BY_ID } from '../../../scene/procedures/copied/surgical-shunts.js';
import { procLabel } from '../../../scene/procedures/copied/procedure-names.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const occluded = (p, id) => 1 - (1 - (p.stenosis?.[id] || 0)) * (1 - (p.thrombus?.[id] || 0));

// One record for each treatment: its id, its names (the full one, a shorter for a tight spot), the change it makes to the patient's settings (a
// patch the worker merges), whether it is already in place (then it is the ring, not a dot) and whether it can be offered to this patient.
const surgical = (id, key, name, short) => ({ id, name, short, patch: SURGICAL_BY_ID[key].apply({}), has: (p) => SURGICAL_BY_ID[key].on(p), can: (p) => !SURGICAL_BY_ID[key].blocked(p) });
const NO_TIPS = (p) => !p.tips?.on && occluded(p, 'PV_TRUNK') < 0.8 && !p.dips?.on;
export const MENU = [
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
];
const BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m]));

/** The treatments offered to a patient (their settings): the menu's records in its order, less those already in place or not suited to him; `rows`
 *  (the slide's list of ids) offers only those. */
export function menuOptions(params, rows = null) {
  const p = params || {}, want = Array.isArray(rows) ? rows.filter((id) => BY_ID[id]) : null;
  return MENU.filter((m) => (!want || want.includes(m.id)) && !m.has(p) && m.can(p));
}
/** The ring's name: the patient with nothing done to him, or as he stands now when something already is. */
export const baseName = (params) => (MENU.some((m) => m.has(params || {})) ? 'As now' : 'No treatment');
/** The steps for ctx.run: each treatment its own change from the slide's state (every step starts again from it). */
export const menuSteps = (opts) => opts.map((m) => ({ params: m.patch, restart: true }));
/** The dots, in shown units, from the run's states: [{ id, name, short, ppg, liver, shunt }] (a treatment the model gave no reading for left out). */
export function menuPoints(opts, outs) {
  if (!Array.isArray(outs) || outs.length !== opts.length) return null;
  // (stent: the treatment puts in a shunt the gradient is then read across, so its dot is rated on the post-TIPS target: ratingTok)
  return opts.map((m, i) => ({ id: m.id, name: m.name, short: m.short || m.name, ppg: outs[i]?.fp?.ppg, liver: outs[i]?.fp?.liver, shunt: outs[i]?.fp?.shunt, stent: hvpgBesideShunt(m.patch) }))
    .filter((q) => Number.isFinite(q.ppg) && Number.isFinite(q.liver));
}
/** The PPG's rating colour token for a dot ('ok', 'caution', 'danger'), from the app's own cut-offs. Across a stent the gradient is the PSG, on its post-TIPS target (under 12);
 *  before one the PPG is red from 10 on the engine's PPG_CUTS (4 Dec), never on the 12 (his ruling Q11 A, 3 Dec 2026). */
export const ratingTok = (ppg, stent = false) => (stent ? psgSev(ppg) : SEV_OF_RATE[RATE.ppg(ppg, {})[0]] || 'ok');
/** A dot's radius for the share of portal blood that bypasses the liver (0 to 1), in px at type size f. */
export const dotRadius = (shunt, f) => f * (0.26 + 0.3 * clamp(Number.isFinite(shunt) ? shunt : 0, 0, 1));
// (The chart's geometry and its names are frame.ts's: menuGeo and dot-labels.ts, measured, 2 Dec. The numbered key under the chart is gone: owner's pick B.)
