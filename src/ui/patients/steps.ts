// A patient made from readings carries steps (engine yours.js): what happened after its family made it, in order, so a fit of more than one encounter (before a TIPS, then after it,
// with volume kept or given up between) opens as itself from Open as patient, from the saved list and from a link. They are replayed once, on the patient just loaded, the model
// settled after each, the way the engine's own replaySteps does (tests/yours-steps-link.test.ts holds the two together).
// Loading a patient starts it afresh, so opening again never adds the volume twice.
import { engine } from '../../engine/boot.ts';
import { updateParams } from '../action/params.ts';
import { yoursSteps, type Step } from '../readings/yours.ts';

/** `{ 'tips.on': true }` as the nested patch the settings tree takes. */
export function stepPatch(d: Record<string, number | boolean>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const [path, v] of Object.entries(d)) {
    const ks = path.split('.');
    let o = patch;
    for (const k of ks.slice(0, -1)) o = (o[k] ??= {}) as Record<string, unknown>;
    o[ks[ks.length - 1]!] = v;
  }
  return patch;
}

/** What a replay needs of the model: keep or give up volume, and put settings on, each settled. The page's own is `uiIo`; a test hands in the worker's. */
export interface StepsIo { retain(ml: number): void; set(patch: Record<string, unknown>): void }
const uiIo: StepsIo = {
  // (a change of the patient's own: no undo entry, and the base moves with it)
  retain: (ml) => { engine().send({ type: 'action', action: { kind: 'retain', mL: ml } }); updateParams((p) => p, { settle: true, history: false, base: true, label: 'Its steps' }); },
  set: (patch) => { updateParams(patch, { settle: true, history: false, base: true, label: 'Its steps' }); },
};
/** Replay a patient's steps, in order, through `io` (the page's by default) on the patient just loaded. */
export function replaySteps(steps: readonly Step[], io: StepsIo = uiIo): void {
  for (const s of steps) { if (s.k === 'retain') io.retain(s.ml); else io.set(stepPatch(s.d)); }
}
/** The saved patient `id`'s steps, replayed. A patient with none is left as loaded. */
export const replayYoursSteps = (id: string): void => { const s = yoursSteps(id); if (s.length) replaySteps(s); };
