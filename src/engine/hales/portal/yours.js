// "Yours": the patients Work backward makes from a person's readings. A saved one is a small record, { id, f, p, readings, label, at }: the lesion
// family, its settings and the readings it was made from. The patient itself (its params patch, days and volume) is rebuilt from the family every
// time, never read back from storage, so a record that was edited or is old can only ever give a patient the app can make. Pure: no storage here
// (src/ui/yours-store.js keeps them on this device), no engine; the worker and the page both read it.

import { FAMILY, LESION, SIDE, keyOf, patientOf, settingText, spanOf } from './inverse-families.js';
import { READINGS, READING_KEYS, chipText } from './inverse.js';
import { registerPreset, forgetPreset, PRESETS, acceptParams } from './scenario.js';

export const YOURS_GROUP = 'Yours';
/** The most patients kept: the oldest goes when one more is made. */
export const YOURS_MAX = 12;
export const YOURS_NOTE = 'A model scenario made from your readings, not a diagnosis.';

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
/** How far past its span's edge a stored severity may sit (floating-point noise from a fit that ended on the bound). */
const SPAN_EPS = 1e-9;

/** A stable id for a family at settings p (and its steps, when it has any): the same scenario opened twice is the same patient.
 *  @param {string} f @param {any} p @param {any[] | null} [steps] */
export function yoursId(f, p, steps = null) {
  const s = keyOf(f, p) + (steps && steps.length ? '#' + JSON.stringify(steps) : '');   // (no steps: the id every saved patient already has)
  let x = 5381;
  for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'yours-' + x.toString(36);
}

/** The patient's name in the menu: each lesion with how far it is pushed ("Cirrhosis 30% + Right heart failure marked"). */
export function yoursLabel(f, p) {
  const name = FAMILY[f].axes.map((k) => `${LESION[k].short} ${settingText(k, p[k])}`).join(' + ') || FAMILY[f].short;
  const shunt = p.srs >= 0.5 ? ' + spontaneous splenorenal shunt' : '';   // (so is a shunt the fit opened)
  return 'tipsd' in p ? `${name}${shunt} with TIPS` : name + shunt;   // (a stent in the fit is part of who the patient is)
}

/** The readings as a short sentence for the patient's summary: the first few, then "and n more". */
export function readingsLine(readings, max = 5) {
  const ks = READING_KEYS.filter((k) => k in readings);
  const shown = ks.slice(0, max).map((k) => `${READINGS[k].short} ${chipText(k, readings[k])}`);
  return shown.join(', ') + (ks.length > max ? ` and ${ks.length - max} more` : '');
}

// ── Steps (11 Dec 2026): what happened to the patient after the family made them, in order ──
// A patient fitted from more than one encounter (before a TIPS, then after it) is the family's patient plus what changed between: the circulating volume kept or given up
// (the engine's own `retain` action, addVolume) and settings put on (a TIPS enabled). A record carries them as `steps`, version 1, at most STEP_MAX:
//   { k: 'retain', ml }                  mL of volume kept (a negative number gives it up): -STEP_ML to STEP_ML, and the running total of all the steps within the same range
//   { k: 'set', d: { 'tips.on': true, 'tips.d': 7.8 } }   settings as dotted paths, set whole, at most STEP_KEYS of them, numbers or true/false; the model's own gate clamps each
// They are replayed once, in order, on a freshly loaded patient (replaySteps), the model settled after each; the same list reopens the same patient on any device. No names, dates
// or notes ride in a step. A list with anything else in it is refused whole (yoursRecord gives null), never trimmed: a patient with a step missing is another patient.
export const STEP_MAX = 8, STEP_KEYS = 12, STEP_ML = 3000;
const PATH = /^[A-Za-z][A-Za-z0-9]{0,23}(\.[A-Za-z0-9]{1,23}){0,3}$/;
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);
/** The steps as a clean list, or null when `raw` is not a list the model can replay exactly. An absent list is an empty one. */
export function cleanSteps(raw) {
  if (raw == null) return [];
  if (!Array.isArray(raw) || raw.length > STEP_MAX) return null;
  const out = [];
  let kept = 0;   // (the volume kept so far, summed over the steps)
  for (const s of raw) {
    if (!s || typeof s !== 'object') return null;
    if (s.k === 'retain') {
      if (!finite(s.ml) || Math.abs(s.ml) > STEP_ML) return null;
      // (the total is held to the same range as one step, after every step: two steps of -3000 mL were each allowed and together read a blood volume of -1,000 mL, 13 Dec 2026 review)
      kept += Math.round(s.ml * 10) / 10;
      if (Math.abs(kept) > STEP_ML) return null;
      out.push({ k: 'retain', ml: Math.round(s.ml * 10) / 10 });
    } else if (s.k === 'set') {
      const d = s.d, keys = d && typeof d === 'object' && !Array.isArray(d) ? Object.keys(d) : null;
      if (!keys || !keys.length || keys.length > STEP_KEYS) return null;
      const o = {};
      for (const key of keys.sort()) {
        const v = d[key];
        if (!PATH.test(key) || key.split('.').some((x) => UNSAFE.has(x)) || !(finite(v) || typeof v === 'boolean')) return null;
        // (a value so large that rounding overflows it is no number the model can replay, and would be saved as null: refused whole, 12 Dec 2026 outside review M6)
        const rounded = finite(v) ? Math.round(v * 1e4) / 1e4 : v;
        if (typeof rounded === 'number' && !finite(rounded)) return null;
        o[key] = rounded;
      }
      out.push({ k: 'set', d: o });
    } else return null;
  }
  return out;
}
/** The steps in a sentence for the patient's summary. */
export function stepsLine(steps) {
  return steps.map((s) => (s.k === 'retain' ? `${s.ml >= 0 ? 'volume +' : 'volume '}${s.ml} mL` : 'settings ' + Object.entries(s.d).map(([k, v]) => `${k} ${v}`).join(', '))).join(', then ');
}
/** Replay `steps` on a freshly loaded engine `e`, in order, settling after each (the app does the same through the worker's own `action` and `setParams`). Returns e. */
export function replaySteps(e, steps) {
  for (const s of steps) {
    if (s.k === 'retain') e.retain(s.ml);
    else {
      const patch = {};
      for (const [path, v] of Object.entries(s.d)) { const ks = path.split('.'); let o = patch; for (const k of ks.slice(0, -1)) o = o[k] ??= {}; o[ks[ks.length - 1]] = v; }
      e.setParams(acceptParams(patch, e.params));
    }
    e.settle();
  }
  return e;
}

/** A record for family f at settings p, made from `readings`, with `steps` (see cleanSteps) when it has any. Returns null when f, p or the steps are not a patient the app can make.
 *  @param {string} f @param {any} p @param {any} [readings] @param {number} [at] @param {unknown} [steps] */
export function yoursRecord(f, p, readings = {}, at = Date.now(), steps = null) {
  const fam = FAMILY[f];
  // (each lesion's severity must lie in the span the model declares for it, inverse-families.js spanOf: a value outside is not a patient the fit could have made, 12 Dec 2026 outside review M6)
  if (!fam || !p || !fam.axes.every((k) => { const [lo, hi] = spanOf(f, k); return finite(p[k]) && p[k] >= lo - SPAN_EPS && p[k] <= hi + SPAN_EPS; })) return null;
  const st = cleanSteps(steps);
  if (st === null) return null;
  // (side settings the fit chose ride along when they are real numbers inside their slider's range; anything else is left to the lesion's own line)
  const set = { ...Object.fromEntries(fam.axes.map((k) => [k, p[k]])), ...Object.fromEntries(Object.values(SIDE).filter((x) => finite(p[x.id]) && p[x.id] >= x.lo && p[x.id] <= x.hi).map((x) => [x.id, p[x.id]])) };
  const kept = Object.fromEntries(READING_KEYS.filter((k) => finite(readings[k])).map((k) => [k, readings[k]]));
  return { id: yoursId(f, set, st), f, p: set, readings: kept, label: yoursLabel(f, set), at: finite(at) ? at : 0, ...(st.length ? { steps: st } : {}) };
}

/** What storage held, made safe: records the app can rebuild, at most YOURS_MAX, newest first, one to an id. */
export function cleanYours(raw) {
  if (!Array.isArray(raw)) return [];
  const out = new Map();
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const rec = yoursRecord(r.f, r.p, r.readings && typeof r.readings === 'object' ? r.readings : {}, r.at, r.steps);
    if (rec && !(out.get(rec.id)?.at >= rec.at)) out.set(rec.id, rec);   // (two of one id: the newer is kept)
  }
  return [...out.values()].sort((a, b) => b.at - a.at).slice(0, YOURS_MAX);
}

/** The preset definition (scenario.js registerPreset) a record becomes. */
export function yoursPreset(rec) {
  const { patch, days, volume } = patientOf(rec.f, rec.p), fam = FAMILY[rec.f];
  const said = readingsLine(rec.readings);
  return {
    id: rec.id, label: rec.label, group: YOURS_GROUP, patch, days, volume, note: YOURS_NOTE,
    summary: `${fam.sub} Made from your readings${said ? ` (${said})` : ''}${rec.steps ? `, then ${stepsLine(rec.steps)}` : ''}. ${YOURS_NOTE}`,
  };
}

/** Make the list of records the patients the engine knows: the old Yours are forgotten and these registered, in order. Returns how many. */
export function setYours(list) {
  for (const p of PRESETS.filter((x) => x.group === YOURS_GROUP)) forgetPreset(p.id);
  let n = 0;
  for (const rec of cleanYours(list)) if (registerPreset(yoursPreset(rec))) n++;
  return n;
}
