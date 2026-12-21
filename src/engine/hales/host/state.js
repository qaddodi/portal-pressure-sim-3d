// The host's state: everything the live simulation remembers between messages and ticks, in one object that every host module is handed.
// One per createCore. The modules: frames.js (samples and posted frames), history.js (an instrument's past), transitions.js (morphs and time-lapses),
// clock.js (the ticks), patients.js (loading), slides.js (a deck's chain), handlers.js (the messages), worker-core.js (the entry and the message queue).

import { restingEngine } from '../portal/bedside-rest.js';

export function createState(post, baked) {
  return {
    post: (...args) => post(...args),   // (called bare, as the caller handed it in: a thread's own postMessage does not take another `this`)
    baked,

    // ── the live model and its clock ──
    eng: restingEngine(),   // (a healthy patient at the bedside's rest: its readings hold still from the first frame, bedside-rest.js)
    running: true,
    speed: 1,
    clock: 'hemo',   // 'hemo' | 'disease'
    visible: true,
    timer: null,
    last: null,   // (the last tick's time)
    stepAcc: 0,   // W1: model seconds owed to the bedside clock, less than one step
    diseaseAcc: 0,
    beat: true,   // the heartbeat always runs (the Over time trace is beat to beat from the start)
    // An engine that throws, or whose pressures or flows stop being numbers, stops the clock and says so once
    // ('crash'): the figure keeps the last good frame and the page offers Reload or Restart. Loading a patient
    // (or any state) clears it.
    crashed: false,

    // ── what acts on the model over time ──
    // The presenter's time-lapse on the live model: days left, and the params ramped day by day (see 'lapse').
    lapse: null,
    // The presenter's eased change of patient on the live model: { from, to, t0, ms } (see 'morph').
    morph: null,
    morphParamsAt: 0,
    // (A bedside time-lapse is timed on the wall clock: the time the model stood still (the page hidden, the model paused) is added to its start,
    // so it carries on from where it was, as the disease clock's lapse does, instead of jumping to its end.)
    stoppedAt: null,
    // Until this time (ms) every tick also relaxes a hidden copy of the model quietly, so a live change settles while the clock runs on.
    relaxUntil: 0,

    // ── samples and frames ──
    probe: 'PV_TRUNK',
    samples: null,
    // The newest sample, and the newest sample posted in a frame (its time and the heart's cycle count): a history ends on the last one posted,
    // so the live samples that follow it begin right after, with no overlap and no hole.
    sampT: NaN, sampCyc: 0, postedT: NaN, postedCyc: 0,
    frameDirty: true,
    paramsDirty: true,
    selfRevSeen: 0,   // (the engine's paramsSelfRev the host last posted the params at)
    // How many `setParams` messages the host has taken. Every frame carries it (`paramsRev`) beside its `params`, so a page that has sent more than a frame says it was built from knows that
    // frame's `params` are older than its own copy and drops them (a frame posted just before the host saw a slider's message must never put the old value back).
    paramsRev: 0,
    // A trace that draws the samples as they come (the Doppler, the pressure trace, the vitals strip) runs a fraction of a second behind the
    // newest one, so while the page says one scrolls the frames go out at every check, moved or not. Until a page says, as before.
    traces: true,
    lastFrame: 0,
    // (ackOn: the page says when it has painted a frame; unpainted: the last one posted is not painted yet; owed: a frame waits for that. The messages ackPaint and painted.)
    ackOn: false, unpainted: false, owed: false,
    // (Perf C5: a slider's change that waits for the page's paint: the frame it owes is built by painted(), once, however many inputs came meanwhile.)
    held: false,
    // A frame goes out only when what the screen shows moved since the last one posted, or once a second as a heartbeat (the samples taken
    // meanwhile wait in `samples` and go out with it, so the traces lose nothing). Anything that changes the model sets frameDirty/paramsDirty
    // and posts at once, so nothing waits on the heartbeat.
    // (What the screen shows is the breath and beat means, engine shownMean: at rest they hold still, so a settled patient posts only the
    // heartbeat (full app review ENG-1: the 0.02% test passed at every check, as the old filters let the breath through, and the worker
    // posted 10 frames a second forever). The bands are under what any reading prints or any colour or width shows: half a printed tenth of
    // a mmHg, a percent of a flow, half a percent of a width. What is left at rest is smaller still or slower: the beat's length follows the
    // breath by a fifth of a beat a minute, so a beat-locked flow keeps a jitter of about 0.4%, and the arterial pressure wanders by
    // about 0.07 mmHg over 20 s as the baroreflex hunts. The bands are a printed tenth for a pressure and 2% for a flow (the dead band on the printed readings, holdShown, keeps what prints still
    // inside them): the acute PVT's baroreflex hunts, its aortic mean by 0.08 and its caval flow by 1 to 2% from one second to the next, so the tighter bands posted it
    // by chance, 9 to 18 frames in 10 s depending only on the length of the run-in.)
    still: null,
    // (jumpDirty: the next frame tells the page the model jumped, so nothing it shows is blended across the change: display-state.js noteJump.)
    jumpDirty: true, postedClock: null,
    // (EXT-WRK-1: `gen` counts the states that REPLACED the one before (stateChanged), so a page can tell a frame's samples are of the state it names.)
    gen: 0,

    // ── history (history.js) ──
    hist: null, histEng: null, histTimer: 0,
    // (Perf C3: the last history made, kept for the same request on the same state. stateVer counts everything that can move the model: a message
    // that is not a query, and every tick of a running clock or a morph. The kept history is used only at the version it was begun at, and
    // for the same generation, clock, beat count, window, vessel and params; so it is exactly what a new run would make.)
    histCache: null, stateVer: 0,

    keptPresets: new Map(),   // (loadPresetKept: the states 'sequence' and 'presetMetrics' got from loading a preset)
    // (The ?perf frame panel's physics row (frame-hud.js, 8 Nov 2026): what the clock really did since it last asked, 'perfStats'. A few
    // increments a tick and one more clock read; nothing is made.)
    wstat: { ticks: 0, steps: 0, busy: 0, maxBusy: 0, maxGap: 0, late: 0, dropped: 0, frames: 0, params: 0, held: 0, samples: 0, days: 0, jobs: {}, jobMs: 0, since: performance.now() },

    // ── the message queue (worker-core.js drain) ──
    queue: [], busy: false,
  };
}
