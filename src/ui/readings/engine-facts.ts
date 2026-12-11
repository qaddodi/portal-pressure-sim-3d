// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// TEMPORARY ADAPTER (11 Dec 2026). DELETE AFTER THE ENGINE SYNC that brings the From readings facts (hales-engine branch claude/project-thread-o6e5r4;
// the contract is /mnt/project-files/fit-redesign-10dec/engine-contract.md). Every name below is the engine's own when the engine copy exports it, and a
// small stand-in otherwise, so the app builds on today's pin. After the sync: import FACTS, FACT_NOTE, factsSummary, patientFor and READINGS (with its
// *After rows) straight from portal/inverse.js and yoursRecord / cleanYours from portal/yours.js, then delete this file and its stand-ins.
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
import * as inverse from '../../engine/hales/portal/inverse.js';
import * as yours from '../../engine/hales/portal/yours.js';
import { TIPS_D } from '../../engine/hales/portal/inverse-families.js';
import { ALB } from '../../engine/hales/portal/albumin.js';

const E: Record<string, unknown> = { ...inverse };
const Y: Record<string, unknown> = { ...yours };

/** One row of the facts step, in screen order (contract: FACTS from portal/inverse.js). A row with options is a choice ("Unknown" is the screen's own first part and means the key is absent). */
export interface FactRow {
  readonly id: string; readonly group: string; readonly label: string; readonly sub?: string;
  readonly options?: readonly (readonly [string, string])[]; readonly kind?: 'number'; readonly unit?: string; readonly min?: number; readonly max?: number; readonly needs?: string;
}
export interface Reading { label: string; short: string; unit: string; kind: string; sigma: number; min: number; max: number; needs?: string; before?: string; soft?: boolean; grades?: string[] }

const OPEN_BLOCKED = [['open', 'Open'], ['blocked', 'Blocked']] as const;
const FALLBACK_FACTS: readonly FactRow[] = Object.freeze([
  { id: 'pvState', group: 'Portal vein', label: 'Portal vein', sub: 'On imaging', options: [['open', 'Open'], ['clotted', 'Clotted']] },
  { id: 'pvFlow', group: 'Portal vein', label: 'Portal flow', sub: 'On Doppler', options: [['in', 'Hepatopetal'], ['out', 'Hepatofugal']] },
  { id: 'rhv', group: 'Hepatic veins and IVC', label: 'Right hepatic vein', options: OPEN_BLOCKED },
  { id: 'mhv', group: 'Hepatic veins and IVC', label: 'Middle hepatic vein', options: OPEN_BLOCKED },
  { id: 'lhv', group: 'Hepatic veins and IVC', label: 'Left hepatic vein', options: OPEN_BLOCKED },
  { id: 'ivcState', group: 'Hepatic veins and IVC', label: 'IVC', sub: 'Above the liver', options: [['open', 'Open'], ['narrowed', 'Narrowed']] },
  { id: 'fed', group: 'Other', label: 'Fed or fasting', sub: 'At the Doppler', options: [['fasting', 'Fasting'], ['fed', 'Fed']] },
  { id: 'tips', group: 'Other', label: 'TIPS', sub: 'Shunt in place', options: [['no', 'No'], ['yes', 'Yes']] },
  { id: 'tipsd', group: 'Other', label: 'Stent diameter', sub: 'If there is a TIPS', kind: 'number', unit: 'mm', min: TIPS_D[0], max: TIPS_D[1], needs: 'tips' },
  { id: 'shunt', group: 'Other', label: 'Known shunt', sub: 'On imaging', options: [['none', 'None'], ['srs', 'Splenorenal']] },
  { id: 'alb', group: 'Other', label: 'Serum albumin', sub: 'Same day as the labs', kind: 'number', unit: 'g/dL', min: ALB.min, max: ALB.max },
]);

/** Whether the engine copy has the facts yet (false until the sync). */
export const ENGINE_HAS_FACTS = Array.isArray(E.FACTS);
export const FACTS: readonly FactRow[] = ENGINE_HAS_FACTS ? (E.FACTS as FactRow[]) : FALLBACK_FACTS;
export const FACT_NOTE: string = typeof E.FACT_NOTE === 'string' ? E.FACT_NOTE : 'A fact makes a lesion costlier. It never removes one.';

// ── Before and after the TIPS: the after column's keys (contract: READINGS rows with needs 'pair' and before '<key>') ──
/** The pressures the paired grid holds, in its order (the before column is these keys). */
export const PAIR_KEYS = Object.freeze(['whvp', 'fhvp', 'hvpg', 'pv', 'ppg', 'ivc', 'ra'] as const);
const READ = E.READINGS as Record<string, Reading>;
const afterRow = (k: string): Reading => ({ ...READ[k]!, label: `${READ[k]!.label} after TIPS`, short: `${READ[k]!.short} after TIPS`, needs: 'pair', before: k });
/** Every reading the screen knows: the engine's, with the after column's rows laid on where the engine copy has none yet. */
export const READINGS_ALL: Readonly<Record<string, Reading>> = Object.freeze({
  ...READ, ...Object.fromEntries(PAIR_KEYS.filter((k) => !(`${k}After` in READ)).map((k) => [`${k}After`, afterRow(k)])),
});
/** The after key of each paired pressure ('whvp' -> 'whvpAfter'), read from the rows' `before`. */
export const AFTER: Readonly<Record<string, string>> = Object.freeze(Object.fromEntries(
  Object.entries(READINGS_ALL).filter(([, r]) => r.needs === 'pair' && r.before).map(([k, r]) => [r.before!, k])));
export const AFTER_KEYS: ReadonlySet<string> = new Set(Object.values(AFTER));

// ── What the facts say, in words (contract: factsSummary(facts) -> { held, against }) ──
type Raw = Record<string, unknown>;
const VEIN: Record<string, string> = { rhv: 'right', mhv: 'middle', lhv: 'left' };
/** Stand-in for factsSummary, read from the typed facts (today's engine drops them in normalise). */
function fallbackSummary(raw: Raw): { held: string[]; against: string[] } {
  const held: string[] = [], against: string[] = [];
  const num = (k: string) => { const v = Number(String(raw[k] ?? '').replace(',', '.')); return raw[k] != null && raw[k] !== '' && Number.isFinite(v) ? v : null; };
  if (raw.tips === 'no') held.push('no TIPS');
  if (raw.tips === 'yes') { const d = num('tipsd'); held.push(d != null ? `a TIPS of ${d} mm` : 'a TIPS'); }
  const alb = num('alb'); if (alb != null) held.push(`albumin ${alb.toFixed(1)} g/dL`);
  if (raw.fed === 'fed') held.push('a meal before the Doppler');
  if (raw.shunt === 'srs') held.push('a splenorenal shunt');
  if (raw.pvState === 'open') against.push('a portal vein clot');
  if (raw.pvState === 'clotted') held.push('a portal vein clot');
  if (raw.pvFlow === 'out') held.push('hepatofugal portal flow');
  for (const k of ['rhv', 'mhv', 'lhv']) { if (raw[k] === 'open') against.push(`a ${VEIN[k]} hepatic vein block`); if (raw[k] === 'blocked') held.push(`a ${VEIN[k]} hepatic vein block`); }
  if (raw.ivcState === 'open') against.push('an IVC web');
  if (raw.ivcState === 'narrowed') held.push('a narrowed IVC');
  if (raw.shunt === 'none') against.push('a splenorenal shunt');
  return { held, against };
}
/** The two lines of the facts box for the typed raw: the engine's factsSummary of the normalised facts, or the stand-in. */
export function summaryOf(raw: Raw): { held: string[]; against: string[] } {
  if (typeof E.factsSummary === 'function') return (E.factsSummary as (f: unknown) => { held: string[]; against: string[] })((E.normalise as (r: Raw) => { facts: unknown })(raw).facts);
  return fallbackSummary(raw);
}

/** What the search is handed: the raw in the contract's form, or, before the sync, with a TIPS said the old way (`tips: 1`), which today's normalise reads. */
export function searchRaw(raw: Raw): Raw {
  if (ENGINE_HAS_FACTS || !('tips' in raw)) return raw;
  const { tips, ...rest } = raw;
  return tips === 'yes' ? { ...rest, tips: 1 } : tips === 'no' ? { ...rest, tips: 0 } : rest;
}

// ── Opening a fitted patient (contract: patientFor(f, p, facts) -> { f, p, steps }) ──
export interface Step { k: 'set'; d: Record<string, number | boolean> }
export interface Point { f: string; p: Record<string, number>; steps: Step[] }
type Facts = { tips?: boolean; d?: number | null; pair?: boolean } | null | undefined;
export function patientFor(f: string, p: Record<string, number>, facts: Facts): Point {
  if (typeof E.patientFor === 'function') return (E.patientFor as (f: string, p: unknown, facts: unknown) => Point)(f, p, facts);
  // (stand-in: a paired fit is the patient before the TIPS, then the stent put in; today's engine never says pair, so this gives no steps until the sync)
  const steps: Step[] = facts?.pair && facts.tips ? [{ k: 'set', d: { 'tips.on': true, ...(facts.d != null ? { 'tips.d': facts.d } : {}) } }] : [];
  return { f, p, steps };
}

// ── Yours with steps (contract: yoursRecord(f, p, readings, at, steps) in portal/yours.js) ──
type Rec = { id: string; at: number; steps?: unknown[] } & Record<string, unknown>;
const engineRecord = Y.yoursRecord as (f: unknown, p: unknown, readings?: unknown, at?: number, steps?: unknown) => Rec | null;
/** Whether the engine copy keeps steps on a record (its cleanSteps is the sign). */
export const ENGINE_KEEPS_STEPS = typeof Y.cleanSteps === 'function';
/** A record for family f at p with its steps. Before the sync the steps ride on the record as given (the patient opens without them: today's worker has no replay). */
export function yoursRecord(f: unknown, p: unknown, readings: unknown = {}, at?: number, steps: unknown = null): Rec | null {
  const rec = engineRecord(f, p, readings, at, steps);
  if (ENGINE_KEEPS_STEPS || !rec || !Array.isArray(steps) || !steps.length) return rec;
  return { ...rec, steps: steps.slice() };
}
/** What storage held, made safe (the engine's cleanYours, or the same with the steps kept before the sync). */
export function cleanYours(raw: unknown): Rec[] {
  if (ENGINE_KEEPS_STEPS || !Array.isArray(raw)) return (Y.cleanYours as (r: unknown) => Rec[])(raw);
  const out = new Map<string, Rec>();
  for (const r of raw as Rec[]) {
    if (!r || typeof r !== 'object') continue;
    const rec = yoursRecord(r.f, r.p, r.readings && typeof r.readings === 'object' ? r.readings : {}, r.at, r.steps);
    if (rec && !((out.get(rec.id)?.at ?? -Infinity) >= rec.at)) out.set(rec.id, rec);
  }
  return [...out.values()].sort((a, b) => b.at - a.at).slice(0, Y.YOURS_MAX as number);
}
