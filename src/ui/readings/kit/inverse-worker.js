// @ts-check

// One runner of Work backward's live fit, off the main thread. Since 11 Dec 2026 the page (inverse-remote.js) decides what to run (the ranking, the Gauss-Newton
// step lengths of each round, the stent seed patients) and hands patients to a small pool of these runners, one patient at a time each, so a round's patients run
// in parallel. This file only runs the patient it is given on the engine and answers with its row. A patient takes from a fifth of a second to several seconds
// (a large ascites filling), so a runner never holds more than one: a new request on the page drops the patients not yet handed out and waits only for those running.
//   in:  { t: 'run', seq, key, f, p, artery }   (artery: whether the request has a hepatic artery velocity entered; the beat runs only then)
//   out: { t: 'row', seq, key, artery, row }  or  { t: 'error', seq, key, artery, message }
import { rowOf } from '../../../engine/hales/portal/inverse.js';
import { runPatient } from '../../../engine/hales/portal/inverse-run.js';

/** The answer to one run message (the node test calls this directly, as its fake runners do). */
export function runJob(/** @type {{ seq: number, key: string, f: string, p: object, artery?: boolean }} */ m) {
  const artery = !!m.artery;
  try {
    const r = runPatient(m.f, m.p, { artery });
    return { t: 'row', seq: m.seq, key: m.key, artery, row: rowOf(m.f, m.p, r) };
  } catch (err) {
    const e = /** @type {{ message?: string } | null} */ (err);
    return { t: 'error', seq: m.seq, key: m.key, artery, message: String((e && e.message) || err) };
  }
}

// (Only inside a worker: imported in node, there is no `self` and nothing listens.)
const scope = typeof self === 'undefined' ? null : self;
if (scope) scope.onmessage = (/** @type {MessageEvent} */ e) => { if (e.data && e.data.t === 'run') scope.postMessage(runJob(e.data)); };
