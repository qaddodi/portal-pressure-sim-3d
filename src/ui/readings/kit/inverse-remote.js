// @ts-check

// Work backward as the screen sees it: the search over the shipped library at once (ranking the library's patients is a few milliseconds, so
// it runs on the page at every reading typed) and the live refinement, which adds patients near the best fits round by round until the best score stops moving.
// The same calls whether or not a worker could be made:
//   peek(raw)      the ranking of these readings now, nothing started (a screen asks it at every key typed)
//   set(raw)       the readings now entered: ranks at once and starts a refinement; returns the result
//   result()       the latest ranking (library and everything refined so far)
//   status()       'idle' | 'refining' | 'done' | 'library' (no worker, or it failed: the ranking is the grid's, and says so)
//   progress()     { round, rounds } while refining
//   on(fn)         fn(result) after each round; returns the off function
//   dispose()      ends the workers
//   held()         how many patients the table holds (the library and every one run since): for the test that checks no runner's row is lost
// The workers are made when the first refinement is asked for (a person has entered enough readings), never before: opening the screen costs nothing.
// A reply to an older request is kept as a fact but moves no progress, a refinement that has been silent for REFINE_TIMEOUT_MS is given up (the ranking
// stays the grid's plus what came back), and nothing here ever blocks the page.
//
// Where the fit runs (11 Dec 2026, the fit redesign): a round's patients (up to STEP_SCALES step lengths per family, each independent of the others) run in
// parallel on a pool of identical runner workers (inverse-worker.js, poolSize: one fewer than the cores, one to four), so a round takes about 1/N of the time.
// The deciding (rank, refinePoints, the stent seeds, the early stop) runs here on the page, not in a worker of its own: it is a few milliseconds a round, the
// page already holds the one table of patients (so a patient a worker held and the page lacked can no longer happen), and iOS Safari has had no workers made
// inside workers until recently, so an orchestrator worker could not own the runners there. Each runner holds one patient at a time; the rest wait in the
// queue here, so a new request drops the waiting ones at once and only waits for those already running (a run cannot be stopped midway; its row is kept).
import { rank, refinePoints, startPoints, pointsOf, normalise, rawOf, MIN_READINGS,
  REFINE_ROUNDS as ROUNDS, REFINE_PER_ROUND as PER_ROUND } from '../../../engine/hales/portal/inverse.js';
import { LIBRARY } from '../../../engine/hales/portal/inverse-library.js';
import { keyOf } from '../../../engine/hales/portal/inverse-families.js';

export const REFINE_TIMEOUT_MS = 40000;
/** Three rounds in a row that move the best score by less than EARLY_STOP end the fit (review E11). */
export const EARLY_STOP = 0.2;
export const STALLED = 3;
/** The stent seed patients appear in lots of this many as they come. */
export const SEED_LOT = 8;
/** @import { Raw, Ranked, Point, Job, Runner, Slot, Wait, Reply, Timer } from './readings-types.d.ts' */
/** How many runners: one core is left to the page and the live figure's engine worker; at most four (a phone's memory holds an engine in each). */
export const poolSize = (/** @type {number | undefined} */ cores) => Math.min(4, Math.max(1, (cores || 2) - 1));
/** Whether these readings ask for the hepatic artery's beat (it costs every run a tenth of a second, so it runs only when an artery velocity is entered). */
export const needsArtery = (/** @type {object} */ readings) => 'haPsv' in readings || 'haEdv' in readings;

/** `makeWorker()` returns one runner worker (the module that holds the URL builds it, so the bundle can point it at its file); it is called once per runner. */
export function createInverseRemote(/** @type {(() => Runner | null) | null} */ makeWorker,
  /** @type {{ setTimer?: (fn: () => void, ms: number) => Timer, clearTimer?: (t: Timer) => void, size?: number }} */ {
  setTimer = setTimeout, clearTimer = clearTimeout, size = poolSize(globalThis.navigator?.hardwareConcurrency) } = {}) {
  const points = new Map(pointsOf(LIBRARY).map((/** @type {Point} */ pt) => [keyOf(pt.f, pt.p), pt]));
  // (The patients run without the artery's beat: their artery velocities are null, so a ranking with an artery velocity entered leaves them out and the fit runs them again with it.)
  const bare = new Set();
  let pool = /** @type {Slot[] | null} */ (null), state = typeof Worker === 'function' && makeWorker ? 'idle' : 'library', seq = 0,
    res = /** @type {Ranked} */ (rank({}, [])), raw = /** @type {Raw} */ ({}), round = 0, timer = /** @type {Timer | null} */ (null);
  // The patients waiting for a runner ({ key, f, p, artery, seq }), the ones running (by key, and `|a` when with the beat), and what the refinement waits on now.
  let queue = /** @type {Job[]} */ ([]), wait = /** @type {Wait | null} */ (null);
  const running = new Map();
  const subs = new Set();
  const emit = () => { for (const fn of subs) fn(res); };
  const table = (/** @type {Raw} */ r) => {
    if (!bare.size || !needsArtery(normalise(r).readings)) return points;
    return new Map([...points].filter(([k]) => !bare.has(k)));
  };
  const rerank = () => { res = /** @type {Ranked} */ (rank(raw, [...table(raw).values()])); };
  const quiet = () => { if (timer != null) { clearTimer(timer); timer = null; } };
  const settle = (/** @type {boolean} */ ok) => { const w0 = wait; wait = null; if (w0) w0.resolve(ok); };
  const stop = () => { queue = []; settle(false); };
  const giveUp = () => { quiet(); if (state === 'refining') { state = 'library'; stop(); emit(); } };
  const fail = () => { state = 'library'; quiet(); stop(); emit(); };
  const arm = () => { quiet(); timer = setTimer(giveUp, REFINE_TIMEOUT_MS); };
  const runKey = (/** @type {string} */ key, /** @type {boolean} */ artery) => (artery ? key + '|a' : key);

  // Hand each idle runner the next waiting patient.
  function pump() {
    if (!pool) return;
    for (const r of pool) {
      if (r.job || !queue.length) continue;
      const job = /** @type {Job} */ (queue.shift());
      r.job = job; running.set(runKey(job.key, job.artery), job);
      try { r.w.postMessage({ t: 'run', seq: job.seq, key: job.key, f: job.f, p: job.p, artery: job.artery }); } catch { fail(); return; }
    }
  }
  function onReply(/** @type {Slot} */ r, /** @type {Reply} */ m) {
    if (!m || (m.t !== 'row' && m.t !== 'error')) return;
    r.job = null;
    running.delete(runKey(m.key, m.artery));
    if (m.t === 'error') {
      if (state === 'refining' && (m.seq === seq || (wait && wait.keys.has(m.key)))) giveUp(); else pump();
      return;
    }
    // (A patient a runner ran is a fact whatever request asked for it, so its readings are kept even from a reply to an older request; only the
    // progress and the end of a fit belong to the current one. A run without the beat never replaces one with it.)
    const pt = pointsOf([m.row])[0], key = keyOf(pt.f, pt.p);
    if (m.artery || !points.has(key) || bare.has(key)) { points.set(key, pt); if (m.artery) bare.delete(key); else bare.add(key); }
    if (state === 'refining' && m.seq === seq) arm();
    if (wait && wait.keys.has(key) && (m.artery || !wait.artery)) {
      wait.keys.delete(key);
      if (wait.onRow) wait.onRow();
      if (!wait.keys.size) settle(true);
    } else if (state !== 'refining') { rerank(); emit(); }
    pump();
  }
  // Runs the patients of `list` not yet in the table; resolves true when every one is in, false when the request it belongs to is over.
  /** @param {(() => void) | null} [onRow] */
  function runAll(/** @type {{ f: string, p: object }[]} */ list, /** @type {boolean} */ artery, /** @type {number} */ mySeq, onRow = null) {
    return new Promise((resolve) => {
      if (mySeq !== seq) { resolve(false); return; }
      const keys = new Set();
      for (const t of list) {
        const key = keyOf(t.f, t.p);
        if (keys.has(key) || (points.has(key) && !(artery && bare.has(key)))) continue;
        keys.add(key);
        // (A patient already running for an older request is waited for, not run twice.)
        if (running.has(runKey(key, true)) || (!artery && running.has(key))) continue;
        queue.push({ key, f: t.f, p: t.p, artery, seq: mySeq });
      }
      if (!keys.size) { resolve(true); return; }
      wait = { keys, artery, onRow, resolve };
      pump();
    });
  }
  async function refine(/** @type {number} */ mySeq, /** @type {Raw} */ req) {
    const { facts, readings } = normalise(req), artery = needsArtery(readings);
    const live = () => mySeq === seq && state === 'refining';
    // The patients the facts need before the first ranking (the engine's startPoints): a stent in place, or a paired study, at a diameter the library holds no patient for.
    // They are shown in lots as they come. None when the library covers the facts.
    const start = startPoints(facts, table(req));
    if (start.length) {
      let n = 0;
      const ok = await runAll(start, artery, mySeq, () => { if (++n % SEED_LOT === 0) { rerank(); emit(); } });
      if (!ok || !live()) return;
      rerank(); emit();
    }
    let before = null, still = 0;
    for (let r = 1; r <= ROUNDS; r++) {
      const known = table(req), now = rank(req, [...known.values()]);
      const best = now.ready && now.families.length ? now.families[0].score : null;
      still = r > 1 && before !== null && best !== null && Math.abs(before - best) < EARLY_STOP ? still + 1 : 0;
      if (still >= STALLED) break;
      before = best;
      const todo = now.ready ? refinePoints(now, known, { families: 12, max: PER_ROUND, round: r }) : [];
      if (!todo.length) break;
      if (!(await runAll(todo, artery, mySeq)) || !live()) return;
      round = r; arm(); rerank(); emit();
    }
    if (live()) { quiet(); state = 'done'; round = ROUNDS; rerank(); emit(); }
  }
  // (The runners, made on the first refinement. One that cannot be made leaves the pool smaller; none at all is the grid's ranking.)
  function ensure() {
    if (pool) return true;
    if (state === 'library') return false;
    const made = [];
    for (let i = 0; i < Math.max(1, size); i++) {
      let w = null;
      try { w = /** @type {() => Runner | null} */ (makeWorker)(); } catch { w = null; }
      if (!w) break;
      made.push(w);
    }
    if (!made.length) { state = 'library'; return false; }
    pool = made.map((w) => {
      const r = { w, job: null };
      w.onmessage = (/** @type {MessageEvent} */ e) => onReply(r, e.data);
      w.onerror = w.onmessageerror = () => fail();
      return r;
    });
    return true;
  }
  return {
    set(/** @type {Raw | null} */ next) {
      raw = next || {};
      rerank();
      seq++; quiet(); stop();
      const { readings, facts } = normalise(raw);
      if (state !== 'library' && Object.keys(readings).length >= MIN_READINGS && ensure()) {
        state = 'refining'; round = 0; arm();
        const mySeq = seq;
        refine(mySeq, rawOf(readings, facts)).catch(() => { if (mySeq === seq) giveUp(); });
      } else if (state !== 'library') state = 'idle';
      return res;
    },
    peek: (/** @type {Raw | null} */ next) => /** @type {Ranked} */ (rank(next || {}, [...table(next || {}).values()])),
    result: () => res,
    status: () => state,
    progress: () => ({ round, rounds: ROUNDS }),
    held: () => points.size,
    on(/** @type {(res: Ranked) => void} */ fn) { subs.add(fn); return () => subs.delete(fn); },
    dispose() {
      quiet(); subs.clear(); stop();
      for (const r of pool || []) { r.w.onmessage = r.w.onerror = r.w.onmessageerror = null; try { r.w.terminate(); } catch { /* (already gone) */ } }
      pool = null; running.clear(); state = 'library';
    },
  };
}
