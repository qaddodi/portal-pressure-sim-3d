// Loading a patient: the run-in at the bedside, the snapshots kept (and baked by the app's build) so a second load is a restore, and a patient's readings.

import { Engine } from '../portal/engine.js';
import { computeMetrics } from '../portal/metrics.js';
import { fingerprintOf } from '../portal/fingerprint.js';
import { acceptParams, acceptSnapshot } from '../portal/scenario.js';
import { deepFreeze } from '../core/physiology.js';

// A state's fingerprint (engine/portal/fingerprint.js: the presenter builds the live model's from the same function).
export const fingerprint = (m, e) => fingerprintOf(m, {
  P: e.Pf || e.P, Q: e.Qf || e.Q, D: Float32Array.from(e.edges, (/** @type {{ id: string }} */ ed) => e.diameterShown(ed.id)), copy: true,
  params: e.params, fluid: e.starling(true) });   // (the shown means, as the metrics read them: the card's made, drained and net are one set of numbers)

// A preset a chain loads again and again (a deck loads the same patient on many slides): the snapshot its load left, kept per
// (preset, days, seed) and restored. The healthy reference a load measures against (refP, refQ, Qpref, Vbase: reset() settles it
// again, to a hair's difference each time) comes back with it, so the restored model is the loaded one; the events a load starts
// over are cleared as a load clears them.
export const KEPT_MAX = 24;
// A loaded patient's run-in at the bedside, 40 s: the time its slow means take to settle (the baroreflex's and the vitals' filters: a 12 s run left the live model
// moving 0.1 to 0.4 mmHg for the next 40 s, and across a cut-off on three slides, ENG-1 of 19 Nov 2026). The first 24 s in 20 ms steps with the beat on, which land
// within 0.01 mmHg of the 4 ms clock for the pressures and cost a quarter of the steps; the last 16 s in the live clock's own 4 ms steps (hemoStep), which flush
// the vitals' two 4 s filters of the systolic peak the coarse steps under-read (8 ms steps there left the systolic 0.5 to 0.7 mmHg low, creeping up after every load; Mohammad's OK, 20 Dec 2026).
export const WARM_RUNS = deepFreeze([[0.02, 1200], [0.004, 4000]]);
export const WARM_STEPS = WARM_RUNS.reduce((n, r) => n + r[1], 0), WARM_SECS = WARM_RUNS.reduce((t, r) => t + r[0] * r[1], 0);
/** The run-in as a generator that yields every `every` steps, for a job that must not hold the worker (the live load); atBedside runs it through. */
export function* bedsideRun(e, every = 250) {
  e.beat = true;
  let k = 0;
  // (The run-in is not the patient's time: a drug that fades, octreotide, stands where it was, engine drugCourse. Its 40 s took a slide's octreotide to 77 % of its fall.)
  const held = e.courseHeld; e.courseHeld = true;
  try { for (const [dt, n] of WARM_RUNS) for (let i = 0; i < n; i++) { e.step(dt); if (++k % every === 0) yield; } } finally { e.courseHeld = held; }
}
/** A settled model run at the bedside for WARM_SECS (40 s): its beat and breath on, so the readings it gives are the shown means the live
 *  figure holds. The quiet settle has neither, and its numbers sit 0.1 to 0.6 mmHg off (HVPG, PPG), MAP about 1: a slide's words said 7.7 where the live card
 *  settled at 7.5 or 8.0 after about 20 s (play-test B12, 16 Nov 2026). Every state the page is handed (a slide's, a patient menu's) is read from here. */
export function atBedside(e) { const g = bedsideRun(e); while (!g.next().done); }
/** The patient in snap settled as it is (base) and settled with one change (rx), each on a copy; its hemodynamics only: the copies run no disease days. */
export function whatIfFrom(snapIn, patch) {
  const snap = acceptSnapshot(snapIn);
  const read = (e) => { const m = computeMetrics(e); return { hvpg: m.hvpg, ppg: m.ppg, pv: m.pv, hr: m.hr, map: m.map, varix: m.varix.d }; };
  // (Both copies are read at the bedside, as every state the page is handed is (atBedside): the settled numbers sat 0.1 to 0.6 mmHg off the live card's, and only the Trials card rebased them (engine review M3, 3 Dec 2026).)
  const copy = (p) => { const e = new Engine({ params: snap.params }); e.restore(snap); if (p) e.setParams(acceptParams(p, e.paramsTarget())); e.settle(); atBedside(e); return read(e); };
  return { base: copy(null), rx: copy(patch || {}) };
}
/** The key a loaded patient's snapshot is kept under: the preset, its days, the seed. The app's build bakes snapshots under it (createCore's `baked`). */
export const keptKey = (id, days, seed) => `${id}|${days ?? ''}|${seed}`;
/** `from.baked`: the app build's baked patients (createCore's `baked`, made on restingEngine, bake-patients.mjs): a patient not yet kept is restored from there instead of simulated.
 *  `from.fresh`: `e` is a fresh Engine (a deck's chain, a presetMetrics read), not the bedside's resting one. A restingEngine's snapshot carries the beat clock it ran for 40 s (`cyc`, 40.71); a
 *  patient loaded on a fresh Engine carries 0, and nothing else differs (test/baked-presets.mjs, every baked preset), so a restore into a fresh Engine sets the beat clock to the fresh one's
 *  0: the chain gets the numbers a load would have given it, to the last digit. */
export function* loadPresetKept(e, kept, id, opts, from = {}) {
  const key = keptKey(id, opts.days, e.params.seed);
  let k = kept.get(key);
  if (!k) { const b = from.baked?.get(key); if (b) k = b.snap ? { snap: b.snap } : { snap: b }; }
  if (k) {
    e.restore(k.snap);   // (the snapshot carries the patient's references: Engine.snapshot)
    if (from.fresh) e.cyc = 0;
    e.eventLog = []; e.newEvents = []; e.eventCount = 0;
    return e.params;
  }
  const params = yield* e.loadPresetSteps(id, opts);
  if (kept.size >= KEPT_MAX) kept.delete(kept.keys().next().value);
  kept.set(key, { snap: e.snapshot() });
  return params;
}
