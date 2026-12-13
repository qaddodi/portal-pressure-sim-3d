// The one way the page changes the patient's parameters. The figure (scene/disease/targets.ts bodyTargets) draws from `patient.params`, and the worker does not echo a
// page-sent change back (worker-core.js setParams: "UI-originated: not echoed back"), so every change must reach the page's own copy as well as the worker.
// A patch is merged into the copy first (deep merge, as updateParams does), then the whole set goes to the worker: the worker fills a partial set from the model's
// defaults, so a bare patch would also reset everything else it did not name. `replace` puts a whole set in place of the copy (undo, a restored patient).
// tests/lint-rules.test.ts (rule raw-setparams) fails any other place that builds a `type: 'setParams'` message.
import { deepMerge, acceptParams } from './hales/portal/scenario.js';
import { engine } from './boot.ts';
import { endHeldView, live, nextParamsRev, patient, setParams } from './store.ts';

export interface SendOpts { settle?: boolean; ease?: number; replace?: boolean }

/** The parameters after `change` is applied to the page's copy (a pure merge: nothing is sent). */
export function mergedParams(change: unknown): unknown {
  const prev = patient.params;
  return prev && typeof prev === 'object' ? deepMerge(prev as Record<string, unknown>, (change ?? {}) as Record<string, unknown>) : change;
}

/** The live model is paused (the play bar's pause, a snapshot's pinned moment): it takes no steps, so a change eased in over model time (the worker's `easeParams`) would never land. */
export const modelPaused = (): boolean => live.frame?.running === false;

/** Change the patient's parameters: the page's copy first (so the next frame's figure sees it), then the worker. Returns the parameters now in force.
 *  A change made while the model is paused lands at once (settled) instead of being eased: the worker eases over model time and a paused model has none, so the page's copy and the cards said
 *  "No stent" while the engine's frame still had the stent at 8 mm, and the figure drew it (and its "TIPS 8 mm" label) until the model was played again (13 Dec, node: D 8.00 after 1.5 s paused, 0.00 running). */
export function sendParams(change: unknown, opts: SendOpts = {}): unknown {
  endHeldView();   // (Then is for viewing only: an edit goes back to Now first, then applies to the live patient)
  const raw = opts.replace ? change : mergedParams(change);
  if (raw == null) return null;
  const next = acceptParams(raw);   // the worker takes what it is sent through the same gate (acceptParams, one for every message); the figure reads this copy, so it must hold the same clamped set (audit W4)
  setParams(next);
  nextParamsRev();   // (counted whether or not the host is up: a frame stamped with fewer is older than this copy)
  const msg: { type: 'setParams'; params: unknown; settle: boolean; ease?: number } = { type: 'setParams', params: next, settle: opts.settle || modelPaused() };
  if (opts.ease != null) msg.ease = opts.ease;
  try { engine().send(msg as Parameters<ReturnType<typeof engine>['send']>[0]); } catch { /* the engine is not up (a test): the local copy is the change */ }
  return next;
}
