// What ends an EUS-PPG run before its result (audit H3, 20 Dec 2026): the needle reads the left portal and left hepatic veins, so a run is kept only
// while the patient and the engine's verdict on those two veins are the ones it began with. Pure; the run (eus-run.ts) asks every frame and as it ends.
import { eusNotMeasurable, eusWhy } from '../../../engine/hv-flag.ts';

/** What a run began on: which patient, and whether the engine let the needle read both veins. */
export interface RunKey { patient: string | null; open: boolean }
export type RunStop = 'patient' | 'access';
/** The key for a patient and the metrics of the moment (the shown ones: tests/slide/reads.ts). */
export const runKeyOf = (patient: string | null | undefined, metrics: object | null | undefined): RunKey => ({ patient: patient ?? null, open: !eusNotMeasurable(metrics) });
/** Why a run that began on `start` may no longer go on: another patient is loaded, or the engine's verdict on the two veins changed. null: it may. */
export const runStop = (start: RunKey, now: RunKey): RunStop | null => (start.patient !== now.patient ? 'patient' : start.open !== now.open ? 'access' : null);
/** What the Tests card says when it stops a run, in a physician's words. */
export const STOP_WORDS: Readonly<Record<RunStop, string>> = Object.freeze({
  patient: 'EUS-PPG stopped: a different patient was loaded, so no reading is kept.',
  access: 'EUS-PPG stopped: the left portal or left hepatic vein changed during the run, so no reading is kept.',
});
/** What the card says instead of starting a run the engine says cannot be taken (empty when it can). */
export const refusalOf = (metrics: object | null | undefined): string => eusWhy(metrics);
