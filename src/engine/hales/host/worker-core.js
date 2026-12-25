// Simulation host: owns the Engine, runs the clocks, streams frames (blueprint §13.4).
// Used inside a Web Worker (src/worker.js) or on the main thread as a fallback.
// This file is the entry and the message queue; the state every part shares is state.js, which lists the parts.

import { crash, start, stop, ACK_MAX_MS } from './clock.js';
import { frame } from './frames.js';
import { handlers } from './handlers.js';
import { endHistory } from './history.js';
import { createState } from './state.js';

export { diseaseStep, hemoStep } from './clock.js';
export { badReading } from './frames.js';
export { STEP_DAYS, STEP_HEMO_S } from './handlers.js';
export { atBedside, bedsideRun, keptKey, WARM_RUNS, WARM_SECS, WARM_STEPS } from './patients.js';
export { SLIDE_BLEED_SECS, SLIDE_SECS_MAX, slideSecs } from './slides.js';

/** The states a new one of which clears a crash. */
const RECOVER = ['init', 'preset', 'reset', 'restore', 'morph'];
// (Messages that leave the live model as it is: they do not end a kept history, see histCache.)
const NO_STATE = ['snapshot', 'presets', 'yours', 'healthyProfile', 'presetMetrics', 'sequence', 'history', 'painted', 'ackPaint', 'visibility', 'probe', 'perfStats', 'whatIf', 'whatIfOf'];
// (Messages after which no frame is posted at once.)
const QUERIES = ['snapshot', 'explain', 'healthyProfile', 'presets', 'yours', 'metrics', 'presetMetrics', 'sequence', 'history', 'painted', 'ackPaint', 'perfStats', 'whatIf', 'whatIfOf'];

// Serialize commands while a long job yields. Timer ticks must not advance
// partially constructed scenarios or interleave with a disease-clock jump.
async function drain(host) {
  if (host.busy) return;
  host.busy = true;
  while (host.queue.length) {
    const { msg, resolve } = host.queue.shift();
    try {
      const handler = handlers[msg.type];
      if (!NO_STATE.includes(msg.type)) host.stateVer++;
      const jt0 = msg.type === 'perfStats' ? 0 : performance.now();
      const job = handler?.(host, msg);
      if (job?.next) {
        stop(host);
        let deadline = performance.now() + 8;
        for (let result = job.next(); !result.done; result = job.next()) {
          if (performance.now() >= deadline) {
            await new Promise((done) => setTimeout(done, 0));
            deadline = performance.now() + 8;
          }
        }
      }
      if (jt0) { const ms = performance.now() - jt0; if (ms >= 2) { host.wstat.jobMs += ms; host.wstat.jobs[msg.type] = (host.wstat.jobs[msg.type] || 0) + ms; } }   // (a message's own time, for the ?perf physics row: a long one holds the clock)
      if (RECOVER.includes(msg.type)) host.crashed = false;
      // Queries must not wake the renderer. Mutations send one immediate frame,
      // including UI-originated parameters without echoing those parameters back.
      if (!host.crashed && !QUERIES.includes(msg.type)) {
        // (Perf C5: a slider drag's input while the page has not painted the last frame is held for painted(), not posted at once.)
        if (msg.type === 'setParams' && host.ackOn && host.unpainted && host.running && host.visible && host.timer && performance.now() - host.lastFrame <= ACK_MAX_MS) { host.held = true; host.owed = true; }
        else {
          host.frameDirty = true;
          if (host.visible) { host.lastFrame = performance.now(); frame(host); }
        }
      }
    }
    catch (err) { host.post({ type: 'error', reqId: msg.reqId, message: String(err && err.stack || err) }); }   // reqId: the waiting request settles
    resolve();
  }
  host.busy = false;
  if (host.running && host.visible) start(host); else stop(host);
}

export function createCore(post, { baked } = {}) {
  const host = createState(post, baked);
  return {
    handle(msg) {
      return new Promise((resolve) => { host.queue.push({ msg, resolve }); drain(host); });
    },
    engine: () => host.eng,
    dispose() { endHistory(host, false); stop(host); },
  };
}
