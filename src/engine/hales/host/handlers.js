// The host's messages (protocol.d.ts ToWorker), one handler each: called with the host's state and the message. A handler that is a generator is a long job, run in slices (worker-core.js drain).

import { Engine } from '../portal/engine.js';
import { computeMetrics } from '../portal/metrics.js';
import { detectEvents } from '../portal/events.js';
import { explain } from '../portal/explain.js';
import { healthyReading, restingEngine } from '../portal/bedside-rest.js';
import { acceptParams, acceptSnapshot, PRESETS } from '../portal/scenario.js';
import { EDGES } from '../portal/topology.js';
import { deepFreeze } from '../core/physiology.js';
import { setYours } from '../portal/yours.js';
import { acceptRamp, applyAction } from './actions.js';
import { hemoStep, start, tick } from './clock.js';
import { frame, sample } from './frames.js';
import { endHistory, startHistory } from './history.js';
import { atBedside, bedsideRun, fingerprint, keptKey, KEPT_MAX, loadPresetKept, whatIfFrom } from './patients.js';
import { sequence } from './slides.js';
import { endTransitions, stateChanged } from './transitions.js';

/** One step of the play bar's step key (the `step` message): model seconds on the bedside clock, days on the disease clock. */
export const STEP_HEMO_S = 0.1, STEP_DAYS = 1;

const PROBE_IDS = new Set(EDGES.map((e) => e.id));   // alloc-rare: made once at load

export const handlers = deepFreeze({
  init(host, { params }) {
    if (params) { host.eng.setParams(acceptParams(params)); host.eng.settle(); }
    host.paramsDirty = true; host.jumpDirty = true;
    start(host);
  },
  setParams(host, { params, settle, ease }) {
    host.paramsRev++;
    endHistory(host, false);
    host.morph = null;
    // UI-originated: not echoed back (avoids overwriting in-flight edits).
    // (Its numbers eased in over a fraction of a second, so a slider moves the model, and the Doppler, without steps.)
    if (settle) { host.eng.setParams(acceptParams(params)); host.eng.settle(); } else host.eng.easeParams(acceptParams(params));
    // ease (ms): the presenter's live buttons and sliders, eased to the new steady state over that long (see tick).
    host.relaxUntil = ease > 0 ? performance.now() + ease : 0;
  },
  *preset(host, { id, days, reqId }) {
    // (Refused before anything changes, so the patient on screen stays.)
    if (!PRESETS.some((p) => p.id === id)) throw new Error(`Unknown preset: ${id}`);
    stateChanged(host);
    endTransitions(host);
    // (Healthy, with no days, is the bedside's rest itself: its readings hold still from the first frame and equal the reference, bedside-rest.js.)
    if (id === 'healthy' && days == null) { const seed = host.eng.params.seed; host.eng = restingEngine(); host.eng.params.seed = seed; }
    else {
      // (A patient is loaded on a fresh resting engine, the one the build bakes on (restingEngine, scripts/bake-patients.mjs in the app), never on the engine that has been running: the load rebuilds the
      // params and the kidney's books, but not the solver's starting pressures and flows, the shown means or the vitals' filters, so the same patient came out a hair different (up to 6e-3 mmHg, every
      // preset) by how long the page had run before the pick. Healthy above does the same. The seed is kept: it is part of the kept key.)
      { const seed = host.eng.params.seed; host.eng = restingEngine(); host.eng.params.seed = seed; }
      // (16 Nov 2026, style play-test: "loading a patient freezes the sim clock for 5-8 s" on a slow laptop. The settle and the years of disease are the
      // cost, about 1.3 s a load of Decompensated on a fast machine; a patient loaded before comes back from its kept snapshot, as a deck's chain has it,
      // so picking the same patient again, or one a slide or a "work backward" fit loaded already, is not paid for twice.)
      // (A patient the app's build loaded already (`baked`, made on the same kind of engine as this one, restingEngine): its first load here is a restore, as a repeat load is.
      // Only this live load reads them: a deck's chain starts every slide on a fresh Engine and keeps its own numbers.)
      { const key = keptKey(id, days != null ? days + (PRESETS.find((p) => p.id === id)?.days || 0) : undefined, host.eng.params.seed), b = host.baked?.get(key);
        // (A baked entry is `{ snap, warm }`: the snapshot the load leaves and the one its 40 s run-in leaves, both made at build time, so the first switch to it runs no run-in
        // either. The first shape, the bare snapshot, is still taken: it has the run-in to run, as before.)
        if (b && !host.keptPresets.has(key)) { if (host.keptPresets.size >= KEPT_MAX) host.keptPresets.delete(host.keptPresets.keys().next().value); host.keptPresets.set(key, b.snap ? { snap: b.snap, ...(b.warm ? { warm: b.warm } : {}) } : { snap: b }); } }
      const opts = days != null ? { days: days + (PRESETS.find((p) => p.id === id)?.days || 0) } : {};
      const kKey = keptKey(id, opts.days, host.eng.params.seed);
      // A patient switched to before comes back from the state its run-in ended at (10 Dec 2026, speed audit 2.3c: the 40 s run-in below is 5,200 steps (3,200 then), about 1 s on a laptop
      // and several times that on a phone, paid again on every switch to a patient already seen). Restored, the model steps on exactly as the run-in left it (pressures and flows
      // equal to the last bit after 8 s, test/warm-kept.mjs); only the shown means' breath window starts over, a few 1e-5 mmHg.
      const warm = host.beat ? host.keptPresets.get(kKey)?.warm : null;
      if (warm) {
        host.eng.restore(warm); host.eng.beat = true;
        host.eng.eventLog = []; host.eng.newEvents = []; host.eng.eventCount = 0;
      } else {
        yield* loadPresetKept(host.eng, host.keptPresets, id, opts);
        // The other patients open at their bedside rest too (play-test A1, 16 Nov 2026): the settle that made them runs without the breath and the pulse, and the
        // beating model's means sit a little off it (HVPG 0.1 to 0.6 mmHg, MAP about 1), so a patient picked drifted for 8 to 10 s (Decompensated 16.7, then 16.0).
        // Forty seconds of the bedside run-in (WARM_STEPS), before the page is told, start it there, and the slow means have converged.
        if (host.beat) {
          yield* bedsideRun(host.eng);
          const k = host.keptPresets.get(kKey);
          if (k) k.warm = host.eng.snapshot();
        }
      }
      // The patient's starting state, for the History's events (events.js), is taken from where the patient now stands, after the run-in: taken before it, a reading a
      // few tenths from its cut-off crossed it in the first seconds and "Ascites forming" fired on a patient that began with ascites (play-test, 16 Nov 2026).
      if (host.beat) { host.eng.evState = {}; host.eng.evAvg = null; detectEvents(host.eng, true); host.eng.newEvents = []; }
    }
    host.post({ type: 'presetLoaded', reqId, id, params: host.eng.params });
  },
  reset(host) { stateChanged(host); endTransitions(host); host.eng = restingEngine(); host.paramsDirty = true; },
  run(host, { running: r, speed: s, clock: c }) {
    if (r !== undefined) host.running = r;
    if (s !== undefined) host.speed = s;
    if (c !== undefined) { host.clock = c; host.diseaseAcc = 0; if (c === 'hemo') host.lapse = null; }
  },
  // One fixed step of the clock the play bar runs, the model paused after it (app review I-19, 3 Dec 2026: the page ran the model for 60 ms of its own time,
  // so a step was whatever 60 ms bought at that speed on that device, and the slower the page the smaller the step). The bedside clock steps STEP_HEMO_S
  // of model seconds; the disease clock one day. A blend or a presenter's time-lapse under way is left to finish: a step is not taken over it.
  step(host) {
    host.running = false;
    if (host.morph || host.lapse) return;
    endHistory(host, false);   // (a history under way is of the state this step leaves)
    host.stepAcc = 0; host.diseaseAcc = 0;
    if (host.clock === 'disease') {
      const r = host.eng.advanceDays(STEP_DAYS);
      if (r.ruptured) { host.clock = 'hemo'; host.speed = 1; }
      sample(host);
      return;
    }
    if (performance.now() < host.relaxUntil) host.eng.relaxHidden(); else host.eng.relaxDone();
    const h = hemoStep(host.eng.params.pulsatile || host.beat), n = Math.round(STEP_HEMO_S / h), every = Math.max(1, Math.floor(n / 24));
    for (let i = 0; i < n; i++) { host.eng.step(h); if (i % every === 0) sample(host); }
  },
  // The presenter's time-lapse: days on the disease clock at speed days a second, ramp's params eased over
  // them ({ key: [from, to] }); days 0 stops one under way.
  // bedside: the ramp plays over the slide's seconds on the seconds clock instead (see bedsideStep).
  lapse(host, { days, speed: s, ramp, bedside }) {
    endHistory(host, false);   // (a history under way is of the state the days leave)
    host.morph = null; host.stoppedAt = null;
    host.lapse = days > 0 ? { left: days, total: days, ramp: ramp ? acceptRamp(Object.entries(ramp), host.eng.paramsTarget()) : null, bedside: bedside ? { t0: performance.now(), ms: (days / s) * 1000 } : null } : null;
    host.running = true; host.clock = host.lapse && !bedside ? 'disease' : 'hemo'; host.speed = host.lapse && !bedside ? s : 1; host.diseaseAcc = 0;
    // (Begun while the model stands still, the page hidden: it has not begun to play, so the time until it starts again is not its own.)
    host.stoppedAt = host.lapse?.bedside && !host.timer ? host.lapse.bedside.t0 : null;
  },
  // Next during a bedside time-lapse: what is left of it runs in ms.
  lapseFast(host, { ms }) {
    if (!host.lapse?.bedside) return;
    // (Stood still, its progress is where it stopped: start() adds the time it stood still to t0 afterwards, so judged at the later time it would run backwards.)
    const at = host.stoppedAt ?? performance.now(), b = host.lapse.bedside, k = Math.min(1, (at - b.t0) / b.ms);
    b.ms = ms / Math.max(1e-6, 1 - k); b.t0 = at - k * b.ms;
  },
  // The presenter's slide that turns breathing off stops it on the live model as the slide begins (only that switch;
  // a morph under way keeps easing to its own state).
  breath(host, { on }) { endHistory(host, false); host.eng.params.respiration = !!on; host.paramsDirty = true; },
  visibility(host, { visible: v }) { host.visible = v; },
  // (Plan "Holding 120 Hz, always" §3.2: a page that says so (ackPaint) tells the worker each model frame it has painted; while one is
  // unpainted the clock's next frame waits (up to ACK_MAX_MS), so frames the page could not paint are never built, cloned and posted.)
  ackPaint(host, { on }) { host.ackOn = !!on; host.unpainted = false; },
  painted(host) { host.unpainted = false; if (host.owed && host.timer) { host.owed = false; tick(host); } },
  // restartClock: the days are the patient's past (the patient aged before the story starts), so the clock and
  // event log start fresh at day 0 afterwards.
  *advance(host, { days, untilEvent, restartClock }) {
    endHistory(host, false);   // (a history under way is of the state the days leave)
    host.morph = null; host.jumpDirty = true;
    const n0 = host.eng.eventCount;   // (a count, not the log's length: the log is capped at 200)
    let done = 0;
    const max = untilEvent ? 730 : days;
    while (done < max) {
      const step = Math.min(untilEvent ? 1 : 30, max - done);
      const r = yield* host.eng.advanceDaySteps(step);
      done += step;
      if (r.ruptured) { host.clock = 'hemo'; break; }
      if (untilEvent && host.eng.eventCount > n0) break;
    }
    if (restartClock) { host.eng.restartClock(); host.eng.eventLog = []; host.eng.newEvents = []; }
    host.paramsDirty = true;
  },
  settle(host) { endHistory(host, false); host.eng.settle(); },
  action(host, { action }) { stateChanged(host, false); host.morph = null; applyAction(host.eng, action); host.paramsDirty = true; },
  // Run the model forward at bedside time (so the vitals have settled before they are shown).
  *preroll(host, { seconds, reqId }) {
    for (let t = 0; t < seconds; t += 0.1) { host.eng.step(0.1); yield; }
    host.paramsDirty = true;
    if (reqId) host.post({ type: 'prerolled', reqId });
  },
  // (The samples already taken belong to the old vessel: they go out under its name first, so the new one's record starts clean.)
  // (Only a vessel the model has: a null or unknown id, from a presentation that ended before it had a frame to remember the vessel from, left every
  // later frame with no vessel, and the Doppler's spoken summary threw "reading 'label'" in a rest pass, 16 Nov 2026.)
  probe(host, { id }) { if (!PROBE_IDS.has(id)) return; if (id !== host.probe && host.samples?.t.length) frame(host); host.probe = id; },
  beat(host, { on }) { if (host.beat !== !!on) { host.beat = !!on; host.frameDirty = true; } },
  // (Whether a trace drawing the samples scrolls on the page, main.js: while one does, a frame goes out at every 95 ms check.)
  traces(host, { on }) { host.traces = !!on; },
  snapshot(host, { reqId }) { host.post({ type: 'snapshot', reqId, snap: host.eng.snapshot() }); },
  // The steady state's last `secs` seconds, for an instrument whose window opens empty (see History above).
  history(host, { secs, reqId }) { startHistory(host, secs, reqId); },
  // keepBeat: the presenter's restore as an easing lands (applyState): the heart goes on from the beat it is at, as the morph carried it,
  // not from the phase the slide's snapshot was taken at (that put a beat in the wrong place, or twice, on every slide that changes the patient).
  restore(host, { snap: given, keepBeat }) {
    const snap = acceptSnapshot(given);
    stateChanged(host); host.morph = null; host.relaxUntil = 0;
    const cyc = host.eng.cyc, COf = host.eng.COf;
    host.eng.restore(snap);
    if (keepBeat && Number.isFinite(cyc)) { host.eng.cyc = cyc; if (COf !== undefined) host.eng.COf = COf; }
    host.lapse = null; host.paramsDirty = true;
  },
  // The presenter's change of patient, eased over ms from the live state (wherever it is, a change under way included) to snap.
  morph(host, { snap: given, ms }) {
    const snap = acceptSnapshot(given);
    stateChanged(host);
    host.lapse = null; host.clock = 'hemo'; host.speed = 1; host.diseaseAcc = 0; host.relaxUntil = 0;
    if (!(ms > 0)) { host.morph = null; const cyc = host.eng.cyc, COf = host.eng.COf; host.eng.restore(snap); if (Number.isFinite(cyc)) { host.eng.cyc = cyc; if (COf !== undefined) host.eng.COf = COf; } host.paramsDirty = true; return; }   // (a change with no easing keeps the beat too)
    host.morph = { from: host.eng.snapshot(), to: snap, t0: performance.now(), ms, cycFix: 0, cycS: 0 };
    // (the beats the blend will run at its mean rate, and how far from the slide's phase that leaves the beat: the shorter way round, at most half a beat)
    { const c0 = host.morph.from.cyc, c1 = snap.cyc; if (Number.isFinite(c0) && Number.isFinite(c1)) { const run = c0 + ms / 1000 * (((host.morph.from.hr || 60) + (snap.hr || 60)) / 2) / 60, d = c1 - run; host.morph.cycFix = d - Math.round(d); } }
    host.morphParamsAt = host.morph.t0; host.paramsDirty = true;   // (the start posts the params once; the ticks then post them about 4 times a second)
    host.stoppedAt = host.timer ? null : host.morph.t0;   // (begun while the model stands still, the page hidden: it has not begun to play)
    host.running = true; start(host);
  },
  explain(host, { metric, reqId }) {
    const r = explain(host.eng, metric);
    host.post({ type: 'explain', reqId, result: r });
  },
  // The Trials tab's Model line (trials-pane.js): the live patient settled as it is and settled with one change (a drug, a TIPS), each on a
  // copy, so the live model is left as it is. Its hemodynamics only: the copies run no disease days.
  // (19 Nov 2026, bible ENG-7: the two quiet settles took 79 to 303 ms on the live worker, so the Doppler and the traces stalled while the card
  // computed. The page now sends the live snapshot to the second engine (whatIfOf); this one stays for a caller with no second engine.)
  whatIf(host, { patch, reqId }) { host.post({ type: 'whatIf', reqId, result: whatIfFrom(host.eng.snapshot(), patch) }); },
  // The same question about a snapshot the caller sends: it touches no state of this engine, so it can run on the calculator's worker.
  whatIfOf(host, { snap, patch, reqId }) { host.post({ type: 'whatIf', reqId, result: whatIfFrom(snap, patch) }); },
  healthyProfile(host, { reqId }) {
    // (The healthy patient as the model shows it at rest, the shown means: what the live healthy patient reads, so "Healthy" and the reference agree, bedside-rest.js.)
    host.post({ type: 'healthy', reqId, ...healthyReading() });
  },
  // The presenter tour's fingerprint: the live state, or each listed preset loaded fresh.
  metrics(host, { reqId }) { host.post({ type: 'metrics', reqId, result: fingerprint(computeMetrics(host.eng), host.eng) }); },
  presetMetrics(host, { ids, reqId }) {
    const result = {};
    for (const id of ids || []) {
      const e = new Engine(), g = loadPresetKept(e, host.keptPresets, id, {}, { baked: host.baked, fresh: true });
      for (let n = g.next(); !n.done; n = g.next());
      e.settle(); atBedside(e);
      result[id] = fingerprint(computeMetrics(e), e);
    }
    host.post({ type: 'presetMetrics', reqId, result });
  },
  sequence,
  // The frame panel's physics row (frame-hud.js, ?perf only): the clock's counts since the last ask, and what it is doing now.
  perfStats(host, { reqId }) {
    const now = performance.now(), w = host.wstat;
    host.post({ type: 'perfStats', reqId, secs: (now - w.since) / 1000, ticks: w.ticks, steps: w.steps, busy: w.busy, maxBusy: w.maxBusy, maxGap: w.maxGap, late: w.late, dropped: w.dropped,   // alloc-rare: runs in the simulation worker, once a second while the ?perf panel shows
      frames: w.frames, params: w.params, held: w.held, samples: w.samples, days: w.days, jobs: w.jobs, jobMs: w.jobMs,
      running: host.running, visible: host.visible, ticking: !!host.timer, clock: host.clock, speed: host.speed, crashed: host.crashed, morph: !!host.morph, lapse: host.lapse ? (host.lapse.bedside ? 'bedside' : 'days') : '', relaxing: now < host.relaxUntil, easing: !!host.eng.easing?.(), ackOn: host.ackOn, unpainted: host.unpainted, edges: host.eng.E,
      // (What the model gave up on or capped, on this patient's engine: 25 Dec 2026 review F9, F16.)
      unsettled: host.eng.unsettled, settle: host.eng.lastSettle ?? null, bellyCapped: host.eng.bellyCapped });
    w.ticks = w.steps = w.busy = w.maxBusy = w.maxGap = w.late = w.dropped = w.frames = w.params = w.held = w.samples = w.days = w.jobMs = 0; w.jobs = {}; w.since = now;   // alloc-rare: once a second while the ?perf panel shows
  },
  presets(host, { reqId }) { host.post({ type: 'presets', reqId, presets: PRESETS.map(({ id, label, group, summary, note, days }) => ({ id, label, group, summary, note, days })) }); },
  // The patients Work backward made ("Yours", src/engine/portal/yours.js): the page sends the whole saved list, and the engine knows exactly those.
  // The answer is the patient list, as 'presets' gives it, so the menu is made from one answer.
  yours(host, { list, reqId }) { setYours(list); handlers.presets(host, { reqId }); },
});
