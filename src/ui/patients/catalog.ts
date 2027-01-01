// The patients the list offers: the engine's own presets, and the ones the app makes from one of them (the engine copy is never edited). A made patient
// is its preset loaded, then changed and settled, so Restart, a share link and the case's name all read it here.
import { PRESETS, defaultParams } from '../../engine/model/scenario.ts';
import type { Params } from '../../shared/params-type.ts';
import { transplant } from '../graft/transplant.ts';

export interface PatientDef { id: string; group?: string; label: string; summary?: string; facts?: { decompensated?: boolean }; apply(p: unknown): Params }
interface Made { id: string; from: string; label: string; summary: string; facts?: PatientDef['facts']; make(p: Params): Params }
const ENGINE = PRESETS as readonly PatientDef[];
const MADE: readonly Made[] = [
  { id: 'ldlt', from: 'cirr-decomp', label: 'Living-donor transplant', facts: { decompensated: false }, make: (p) => transplant(p),
    summary: 'A 600 mL right-lobe graft just after reperfusion, in a recipient who had decompensated cirrhosis. The large spleen and the collaterals are still there.' },
];
const madeOf = (id: string | null | undefined): Made | undefined => MADE.find((m) => m.id === id);

/** The engine's preset a listed patient is loaded from: itself, or the one the app makes it from. */
export const engineIdOf = (id: string): string => madeOf(id)?.from ?? id;
/** A made patient's settings from its preset's own, or null for a patient the engine has whole. */
export const madeParams = (id: string, own: Params): Params | null => madeOf(id)?.make(structuredClone(own)) ?? null;
/** A listed patient as a preset (its settings on the model's defaults), or undefined. */
export function patientDef(id: string | null | undefined): PatientDef | undefined {
  const m = madeOf(id);
  if (!m) return ENGINE.find((p) => p.id === id);
  const from = ENGINE.find((p) => p.id === m.from)!;
  return { id: m.id, group: 'Transplant', label: m.label, summary: m.summary, facts: m.facts, apply: (p) => m.make(from.apply(p)) };
}
/** The settings of the patient a made one was before it was made (the recipient before the transplant), or null. */
export function beforeMade(id: string | null | undefined): Params | null {
  const m = madeOf(id);
  return m ? ENGINE.find((p) => p.id === m.from)!.apply(defaultParams()) : null;
}
