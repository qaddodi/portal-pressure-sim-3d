// The healthy patient at the bedside, at rest: the model run with its beat and its breath until the shown readings (the means over a breath and a
// beat) have settled, once per page, from the same start the live model has.
//
// Why: the quiet settle every patient is loaded with has no beat and no breath, and the model with them sits a little higher in its venous side (the
// portal pressure about 0.3 mmHg, the right atrium 0.5; nonlinear compliance and the pump's filling pattern: the mean of a swing is not the settled
// value). The "Healthy" reference the page compares every reading with was the settled one while the live model, shown as means, climbed from it to
// the bedside's over its first minute: Healthy at rest read 7.9, then 8.1, with a resistance of 2.7 against a reference of 2.5 (16 Nov 2026). The
// reference is now this model's own rest, and the live model starts from it, so a healthy patient at rest holds still and equals its reference.

import { Engine } from './engine.js';
import { computeMetrics } from './metrics.js';

// (The means have settled by 40 s. 20 ms steps land within 0.02 mmHg of the bedside clock's 4 ms for the pressures; the last 16 s in its own 4 ms steps flush the systolic filters
// they under-read, as a load's run-in does (WARM_RUNS): all 20 ms left the healthy systolic climbing 1.1 mmHg once the page ran (Mohammad's OK, 20 Dec 2026).)
const RUNS = [[0.02, 24], [0.004, 16]];
let kept = null;
let bakedData = null;

/** The rest at its settled instant, made by the 40 s run itself: { eng, snap, P, Q, vit }. */
function run() {
  const eng = new Engine();
  for (const [dt, secs] of RUNS) for (let t = 0; t < secs - 1e-9; t += dt) eng.step(dt);
  return { eng, snap: eng.snapshot(), P: Float64Array.from(eng.Pf), Q: Float64Array.from(eng.Qf), vit: { COf: eng.COf, pvQm: eng.pvQm, pvVm: eng.pvVm, vitM: [...eng.vitM], vitM1: [...eng.vitM1] } };   // (and the means: a snapshot holds the instant, not the shown means)
}
/** The same record from a baked copy of it (`bedsideRestData`, through JSON): `snap`, `P`, `Q` and `vit` are all `restingEngine` reads, so a restore is a few milliseconds. `eng`, the engine that ran, is NOT rebuilt from the
 *  snapshot (a restored engine reads the same pressures but a few derived readings, the portal vein's velocity and the renal flow among them, a little off the live one's): whoever asks for it (`explain`'s
 *  live reading) gets the run, made then. What the page asks of it at every start, `healthyReading`, is baked with it. */
function fromData(d) {
  let eng = null;
  return { get eng() { return (eng ??= run().eng); }, snap: d.snap, P: Float64Array.from(d.P), Q: Float64Array.from(d.Q), vit: d.vit, reading: d.reading };
}

/** { eng, snap, P, Q }: a healthy model run at the bedside for 40 s (its readings are the shown means), its snapshot and its mean pressures and flows. Made once: by the run, or, when a build baked it
 *  and the page handed it in (`useBakedRest`), restored from the bake in a few milliseconds. */
export function healthyAtBedside() {
  if (!kept) kept = bakedData ? fromData(bakedData) : run();
  return kept;
}

/** The healthy patient as the model shows it at rest (the shown means): pressures, flows, vessel diameters and the metrics, what the host's `healthyProfile` answers at every page start. From the bake when one was handed in. */
export function healthyReading() {
  const h = healthyAtBedside();
  if (h.reading) return h.reading;
  const e = h.eng;
  return { P: Array.from(e.Pf), Q: Array.from(e.Qf), D: e.edges.map((x) => e.diameterShown(x.id)), metrics: computeMetrics(e) };
}

/** The rest as plain data (numbers, arrays and the snapshot: it survives JSON to the last digit) for a build to bake beside the page. Runs the 40 s once if it has not run. */
export function bedsideRestData() {
  const h = healthyAtBedside();
  return { snap: h.snap, P: Array.from(h.P), Q: Array.from(h.Q), reading: healthyReading(), vit: { COf: h.vit.COf, pvQm: h.vit.pvQm, pvVm: h.vit.pvVm, vitM: [...h.vit.vitM], vitM1: [...h.vit.vitM1] } };
}

/** Hands in a baked rest (`bedsideRestData`, read back from JSON) before the first `healthyAtBedside` / `restingEngine`: the 40 s run (1.5 to 2 s a start) is then not made. Throws once the rest exists
 *  (a late call would change nothing and say so). The bake and the live run give the same numbers to the last digit: test/baked-rest.mjs. */
export function useBakedRest(data) {
  if (kept) throw new Error('useBakedRest: the healthy rest was made already');
  bakedData = data;
}

/** A new healthy model, standing at its bedside rest: the clock at zero, no events (as a load starts them over). */
export function restingEngine() {
  const e = new Engine();
  const h = healthyAtBedside();
  e.restore(h.snap);
  // (A restore keeps the instant's pressures and flows as the shown ones; the shown means start from the rest's, so a reading before the first step, and the means
  // that begin there, are the rest, not one phase of the beat.)
  e.P.set(h.P); e.Pf.set(h.P); e.Q.set(h.Q); e.Qf.set(h.Q);
  Object.assign(e, { ...h.vit, vitM: [...h.vit.vitM], vitM1: [...h.vit.vitM1] });   // (the vitals' two-breath averages, the cardiac output's filter and the portal flow's mean: engine.js relaxHidden takes the same)
  e.restartClock();
  e.eventLog = []; e.newEvents = []; e.eventCount = 0;
  return e;
}
