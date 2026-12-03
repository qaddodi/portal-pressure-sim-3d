// The slide's procedure as the teaching card shows it (2D presenter-lapse.js procEl): its steps, the one on show, and whether it can play on this patient. Written by procs-link.ts
// when a step changes (never per frame), read by ui/cards/ProcRow.tsx.
import { create } from 'zustand';

export interface ProcState {
  /** `${deck}/${slide}` the state belongs to ('' none) */
  key: string;
  /** the steps' words: [id, title, caption, short, …] of the spec(s) */
  steps: string[][];
  /** the step the figure is on (-1 none yet), and the one the card rings (the last reached) */
  at: number;
  /** the step Next or Back has navigated to, set at once (2D's ring: after three quick Nexts it is on step 4 while the fill, `at`, is still on its way; on the last step it says the next Next moves on), -1 none */
  ring: number;
  phase: 'idle' | 'wait' | 'play' | 'done';
  /** why it cannot play on this patient ('' it can) */
  why: string;
  name: string;
}
export const NO_PROC: ProcState = { key: '', steps: [], at: -1, ring: -1, phase: 'idle', why: '', name: '' };
export const useProc = create<ProcState>(() => NO_PROC);
export const setProc = (p: Partial<ProcState>): void => useProc.setState(p);
export const clearProc = (): void => useProc.setState(NO_PROC, true);

/** The state the slide's procedure leaves the patient in (procs-link.ts, proc-after.ts), once worked out:
 *  the procedure graph's own end, so the tiles above it read the same numbers once the procedure is done. */
export interface AfterState { key: string; fp: Record<string, number | null | undefined> | null }
export const useAfter = create<AfterState>(() => ({ key: '', fp: null }));
export const setAfter = (key: string, fp: AfterState['fp']): void => useAfter.setState({ key, fp }, true);
