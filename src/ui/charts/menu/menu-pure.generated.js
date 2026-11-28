// Copied from the 2D app's src/ui/tool-menu.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck (the 2D app's own code, kept as it is: the drawing half is src/ui/charts/menu/frame.ts)
import { RATE } from '../../deck/from2d/table-marks.js';
import { SEV_OF_RATE } from '../../../engine/hales/portal/pressure-cuts.js';
import { leftScale, xDomain, xAxisRow, xAxisName, fmtTick, placeDotNames, placeWord, namesCrowded, cutsOf } from '../curve/curve-pure.generated.js';
import { SURGICAL_BY_ID } from '../../../scene/procedures/copied/surgical-shunts.js';
import { procLabel } from '../../../scene/procedures/copied/procedure-names.js';
const CV_MIN = 12;   // (px on the screen: the smallest the chart's words are drawn, as the curve's)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cw = (t, f, b) => String(t).length * f * (b ? 0.6 : 0.56);   // (a text's width, near enough: laid out before it is drawn)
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
  { ...surgical('warren', 'warren', procLabel('dsrs')), can: (p) => !SURGICAL_BY_ID.warren.on(p) },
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
  return opts.map((m, i) => ({ id: m.id, name: m.name, short: m.short || m.name, ppg: outs[i]?.fp?.ppg, liver: outs[i]?.fp?.liver, shunt: outs[i]?.fp?.shunt }))
    .filter((q) => Number.isFinite(q.ppg) && Number.isFinite(q.liver));
}
/** The PPG's rating colour token for a dot ('ok', 'caution', 'danger'), from the app's own cut-offs. */
export const ratingTok = (ppg) => SEV_OF_RATE[RATE.ppg(ppg, {})[0]] || 'ok';
/** A dot's radius for the share of portal blood that bypasses the liver (0 to 1), in px at type size f. */
export const dotRadius = (shunt, f) => f * (0.26 + 0.3 * clamp(Number.isFinite(shunt) ? shunt : 0, 0, 1));


/** The chart's geometry for a card w × h px in type f px: its scales from the dots (and the ring), the plot's box and the words' rows. */
export function geo(w, h, f, dots, base, steps = false, baseLabel = '') {
  const rowH = 1.5 * f, ys = [...dots.map((d) => d.ppg), base?.ppg].filter(Number.isFinite), xs = [...dots.map((d) => d.liver), base?.liver].filter(Number.isFinite);
  // (The scale runs on nice numbers round the dots, from zero only when they come near it: a patient whose dots lie between 20 and 60 gets that stretch, not the first third empty.)
  const [x0, x1] = xDomain(xs);
  // (Under the key row, the caption of the dots' size; on a card too narrow for it beside the reading's name, a row of its own.)
  const read = 'PPG, mmHg', size = 'Dot size: portosystemic shunt fraction', two = cw(read, f, 1) + cw(size, f, 1) + 4 * f > w, keyH = (two ? 2 : 1) * rowH + 0.2 * f;
  const stepKey = steps ? stepKeyOf(dots, w, f, base ? baseLabel : '') : null, stepH = stepKey?.rows ? stepKey.rows * rowH + 0.3 * f : 0;
  const most = clamp(Math.floor((h - 3.3 * f - stepH - keyH - 2 * f) / (1.6 * f)) + 1, 3, 7), sL = leftScale('ppg', ys, most, [12]);
  const ax = { name: 'Liver blood flow, % of healthy', unit: '%', d: 0, k: 'liver' };
  const tw = Math.max(...sL.ticks.map((v) => cw(fmtTick(v, 0), f))), L = Math.ceil(tw + 14), R = Math.floor(w - 10);
  const { xt, nameAt } = xAxisRow(x0, x1, L, R, w, f, ax, Math.max(2, Math.min(7, Math.floor((w - 4 * f) / (3.2 * f)))));
  const foot = (nameAt == null ? 3.1 : 1.7) * f, T = keyH + 1.4 * f, B = h - foot - 0.2 * f - stepH;
  return { w, h, f, rowH, x0, x1, xt, nameAt, sL, ax, read, size, two, keyH, foot, stepKey, stepH, L, R, T, B: Math.max(T + 3 * f, B) };
}
// The key under the chart when the dots carry numbers: each "1 Propranolol", left to right and wrapped to rows of the chart's width.
// (The ring, the patient as he stands, leads the key with a small ring of its own.)
function stepKeyOf(dots, w, f, baseLabel = '') {
  let x = 0, row = 0;
  const first = baseLabel ? [{ n: '', ring: true, id: '', name: baseLabel, w: 0.9 * f + cw(baseLabel, f, 1) }] : [];
  const items = [...first, ...[...dots].sort((a, b) => a.liver - b.liver).map((d, k) => ({ n: k + 1, id: d.id, name: d.short, w: cw(String(k + 1), f, 1) + 0.45 * f + cw(d.short, f, 1) }))].map((it) => {
    if (x > 0 && x + it.w > w) { row++; x = 0; }
    const at = { ...it, x, row }; x += it.w + 1.4 * f; return at;
  });
  return { items, rows: items.length ? row + 1 : 0 };
}

