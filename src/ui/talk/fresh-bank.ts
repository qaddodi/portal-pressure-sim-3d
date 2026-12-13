// Patients a fresh model makes (12 Dec, "show question slide patients instantly"):
// a preset as it starts, or a compare button's patient (preset, its changes, its days).
// Both are worked out on the second engine from nothing, so the answer depends on the step alone:
// it is made once, kept in memory for the page and in the browser's storage for the next visit (model-bank.ts, as the Static capture keeps its patients).
// A question's patient is read from the talk's baked file first (charts/baked/starts.ts), so the first visit of all makes nothing either.
// `prefetch` asks for one ahead of the learner, so the figure never waits on the old patient.
// A step that stands on a slide's own state (a base) is not a fresh patient and is never kept here.
import { snapsOf } from '../../decks/hp/calc.ts';
import type { Step } from '../../decks/hp/numbers.ts';
import { engineKey } from '../charts/baked/key.ts';
import { bakedStart, startKey, startStep, type StartState } from '../charts/baked/starts.ts';
import { createBank, idbBankStore } from './model-bank.ts';

type Made = { fp?: unknown; snap?: unknown; params?: unknown; trail?: unknown };
/** How a fresh step is worked out where the bank has it nowhere (the second engine; a test hands in its own). */
export const freshMaker: { run: (steps: Step[]) => Promise<Made[]> } = { run: (steps) => snapsOf(steps) };

const asStep = (v: unknown): Step => JSON.parse(JSON.stringify(v)) as Step;
/** A step the bank can keep: one preset from nothing, with its changes and days. */
export const isFresh = (steps: readonly unknown[], base?: unknown): boolean => !base && steps.length === 1 && typeof (steps[0] as { preset?: unknown } | undefined)?.preset === 'string';

export const fresh = createBank<StartState>(
  engineKey,
  async (_k, step) => {
    const s = step as Step;
    // (a patient that opens a question is in the talk's file already: no engine at all)
    const baked = s.preset && !s.params && !s.days && !s.relax ? await bakedStart(startKey(s.preset, s.presetDays)) : null;
    if (baked) return baked;
    const r = (await freshMaker.run([s]))[0];
    if (!r?.snap) throw new Error(`no patient for ${String(s.preset)}`);
    return { snap: r.snap, params: r.params, fp: r.fp, trail: r.trail };
  },
  idbBankStore<StartState>('pps-patient-fresh'),
);

/** The state a fresh step ends in, from memory, from the browser's storage, from the talk's file, or worked out (once). */
export const freshOf = async (step: unknown): Promise<StartState> => (await fresh.get('fresh', asStep(step))).e;
/** A question's patient as it starts. */
export const startOf = (preset: string, days?: number | null): Promise<StartState> => freshOf(startStep(preset, days));
/** Asks ahead; a failure is the live path's to meet when the learner arrives. */
export const prefetch = (step: unknown): void => { void freshOf(step).catch(() => undefined); };
/** The second engine's `sequence` for a compare button's patient: from the bank when it is a fresh preset, else as it was. */
export async function seqFresh(steps: unknown[], base: unknown, live: (steps: Step[], base?: unknown) => Promise<Made[]>): Promise<Made[]> {
  if (!isFresh(steps, base)) return live(steps as Step[], base);
  const e = await freshOf(steps[0]);
  return [{ snap: e.snap, params: structuredClone(e.params), fp: e.fp, trail: e.trail }];
}
