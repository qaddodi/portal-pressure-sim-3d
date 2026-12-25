// The host's clock: a tick every 33 ms moves the live model (an eased change of patient, the bedside clock or the disease clock) and posts a frame when one is due.

import { easeInOut, morphAt, lapseDays, bedsideStep } from './transitions.js';
import { sample, frame, keepStill, movedSincePost } from './frames.js';

// The bedside clock's step (seconds): 4 ms with the pulse on, 20 ms without, at every play speed. A faster speed takes more steps a tick, never
// longer ones, so a reading at 4x or 8x is the 1x reading (engine review M-3, 19 Dec 2026: the 8 ms steps it took from 4x moved the systolic by up to 0.5 mmHg and the HVPG and PPG by a printed tenth).
export const hemoStep = (/** @type {boolean} */ pulse) => (pulse ? 0.004 : 0.02);
// The running disease clock's step (days): an hour below a day a second, a day from there, whatever a tick brought (engine review F1, 25 Dec 2026:
// a sub-day step was all a tick had accumulated, 1 to 2.2 h by the speed and the timer's lateness, so two runs of one patient ended apart).
export const diseaseStep = (/** @type {number} */ speed) => (speed < 1 ? 1 / 24 : 1);

/** How often a morph's ticks post its params. */
const MORPH_PARAMS_MS = 250;
/** The longest a frame waits for the page to say it painted the last one. */
export const ACK_MAX_MS = 400;
const TICK_WORK_MS = 24;   // (the most a tick spends stepping the bedside clock: the tick comes every 33 ms)
const HEARTBEAT_MS = 1000;

const finite = (a) => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; return true; };
export function crash(host, err) {
  stop(host);
  host.crashed = true; host.morph = null; host.lapse = null; host.samples = null;
  host.post({ type: 'crash', message: String(err && err.stack || err) });   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once, if the engine crashes
}
export function tick(host) {
  try { tickOnce(host); } catch (err) { crash(host, err); }
}

function tickOnce(host) {
  const now = performance.now();
  const realDt = host.last == null ? 0 : Math.min(0.1, (now - host.last) / 1000);
  if (host.last != null) { const g = now - host.last; if (g > host.wstat.maxGap) host.wstat.maxGap = g; if (g > 50) host.wstat.late++; if (g > 100) host.wstat.dropped += g - 100; }
  host.wstat.ticks++;
  host.last = now;
  try { tickBody(host, now, realDt); } finally { const b = performance.now() - now; host.wstat.busy += b; if (b > host.wstat.maxBusy) host.wstat.maxBusy = b; }
}

function tickBody(host, now, realDt) {
  host.eng.beat = host.beat;
  if (host.morph || host.running) host.stateVer++;
  if (host.morph) blendTick(host, now, realDt);
  else if (host.running) { if (host.clock === 'hemo') bedsideTick(host, now, realDt); else diseaseTick(host, realDt); }
  if (!finite(host.eng.P) || !finite(host.eng.Q)) throw new Error('The model produced a pressure or flow that is not a number.');
  { const fault = host.eng.stateFault(); if (fault) throw new Error(fault); }   // (a state no patient can be in stops the clock as a bad pressure does, 13 Dec 2026)
  postIfDue(host, now);
}

/** A tick of an eased change of patient: the state between the two patients at this moment. */
function blendTick(host, now, realDt) {
  const eng = host.eng;
  const k = Math.min(1, (now - host.morph.t0) / host.morph.ms);
  // W2: the beat runs on through the blend. The snapshots carry no cardiac phase, so it is advanced here at the blended heart
  // rate (as step() does), so the pulse does not stop for 1.2 s. NO sample is taken: the blend's clock runs from the old moment to the
  // slide's (here backwards), and a trace fed one sample per frame of it saw a jump every frame and drew no line (3 Nov: the HVPG
  // catheter tracing and Pressure gut to heart). The traces take their first samples from the landed state.
  const cyc = eng.cyc || 0, COf = eng.COf;   // (a blend carries neither the phase nor the output filter: the live ones go on)
  eng.restore(k >= 1 ? host.morph.to : morphAt(host.morph.from, host.morph.to, easeInOut(k)));
  // The beat runs on through the blend and is steered to land on the slide's own phase (morph.cycFix, spread over the blend with its easing): landing on any other phase left the model off the settled state
  // the slide's snapshot holds, and its first seconds relaxed from it, a 3 to 5 mmHg dip in the arterial pressure and a 5 to 7% swing in the arterial flows 4 s after every slide landed (7 Dec 2026).
  // A landing is the snapshot's own beat and output filter and nothing else.
  if (k < 1) { const s = easeInOut(k); eng.cyc = cyc + realDt * (eng.hr || 60) / 60 + host.morph.cycFix * (s - host.morph.cycS); host.morph.cycS = s; eng.COf = COf; }
  // F5 (slide-deck-perf-recs): the params object is NOT posted on every tick of a morph (every post fanned out to every page
  // store.on('params') listener, 10 to 30 times a second for 1.2 to 2 s). It goes at the start, about 4 times a second, and at the landing.
  if (k >= 1 || now - host.morphParamsAt >= MORPH_PARAMS_MS) { host.paramsDirty = true; host.morphParamsAt = now; }
  if (k >= 1) host.morph = null;
  // (Perf C4: the blend is a function of time, so a frame the page has not painted the last one of yet is not built: the next one carries the
  // state it has by then. The landing, a page that does not acknowledge, and a page silent past ACK_MAX_MS still post.)
  if (k >= 1 || !(host.ackOn && host.unpainted && now - host.lastFrame <= ACK_MAX_MS)) host.frameDirty = true;
}

/** A tick of the bedside clock: the whole steps the real time since the last tick asks for. */
function bedsideTick(host, now, realDt) {
  const eng = host.eng;
  if (host.lapse?.bedside) bedsideStep(host, now);
  // (On a hidden copy of the model: the beat runs on, so the Doppler and tracings stay smooth while a slider moves.)
  if (now < host.relaxUntil) eng.relaxHidden(); else eng.relaxDone();
  const h = hemoStep(eng.params.pulsatile || host.beat);
  // W1: the part of a tick that is not a whole step is kept for the next one (stepAcc), so model time equals real time x speed
  // (the steps used to be rounded up, which ran the clock about 6% fast at 1x). A tick the page held up past the cap drops the excess.
  const cap = h < 0.02 ? 700 : 400;
  host.stepAcc += realDt * host.speed;
  let n = Math.min(Math.floor(host.stepAcc / h + 1e-9), cap);
  host.stepAcc = n >= cap ? 0 : Math.max(0, host.stepAcc - n * h);
  const every = Math.max(1, Math.floor(n / 24));
  // A device too slow for the speed asked runs the model slower, in the same steps: past TICK_WORK_MS of steps the rest of the tick is dropped (review M-3: 8x takes 66 steps a tick).
  let i = 0;
  for (; i < n; i++) {
    eng.step(h);
    if (i % every === 0) { sample(host); host.wstat.samples++; }
    if ((i & 7) === 7 && performance.now() - now > TICK_WORK_MS) { i++; host.stepAcc = 0; break; }
  }
  host.wstat.steps += i;
}

/** A tick of the disease clock: the whole steps that have come due (diseaseStep), the rest kept for the next tick as the bedside clock keeps its own. */
function diseaseTick(host, realDt) {
  const eng = host.eng;
  host.diseaseAcc += realDt * host.speed; // speed = sim days per real second
  if (host.lapse) {
    // A presenter lapse owns its endpoint even below one day per second.
    // The last fraction need not wait for a full day of accumulated time.
    const days = host.diseaseAcc >= host.lapse.left ? host.lapse.left : Math.floor(host.diseaseAcc);
    if (days > 0) { host.diseaseAcc -= days; host.wstat.days += days; lapseDays(host, days); sample(host); }
    return;
  }
  const h = diseaseStep(host.speed), n = Math.floor(host.diseaseAcc / h + 1e-9);
  if (n < 1) return;
  host.diseaseAcc = Math.max(0, host.diseaseAcc - n * h);
  for (let i = 0; i < n; i++) {
    // (free play's own clock: a meal does not stop it, engine.js slowStep)
    const r = h < 1 ? eng.advanceFraction(h, { mealHolds: false }) : eng.advanceDays(h, { mealHolds: false });
    if (h >= 1) host.wstat.days += h;
    if (r.ruptured) { host.clock = 'hemo'; host.speed = 1; break; }
  }
  sample(host);
}

/** Posts a frame when something changed it, or when one is due and what it shows has moved. */
function postIfDue(host, now) {
  const eng = host.eng;
  if (host.held && (!host.ackOn || !host.unpainted || now - host.lastFrame > ACK_MAX_MS)) { host.held = false; host.frameDirty = true; }
  // (The engine changes its own params on the disease clock: albumin given wears off, anticoagulation lyses a clot. Every such change is posted, so the page's copy never
  // holds a stale one and sends it back over the engine's (engine review H6, 3 Dec 2026: only the anticoagulated patient's were, so the albumin given came back undone).)
  if (eng.paramsSelfRev !== host.selfRevSeen) host.paramsDirty = true;
  const due = host.running && now - host.lastFrame > 95 && (!host.ackOn || !host.unpainted || now - host.lastFrame > ACK_MAX_MS);
  // (Held only by the page's paint: owed, and built the moment its 'painted' comes, not on the next 33 ms tick (rev 2 step 3).)
  host.owed = host.held || (host.running && !due && host.ackOn && host.unpainted && now - host.lastFrame > 95);
  if (host.owed) host.wstat.held++;
  if (host.frameDirty || host.paramsDirty || eng.newEvents.length || (due && (now - host.lastFrame > HEARTBEAT_MS || host.morph || host.lapse || host.traces || eng.easing() || movedSincePost(host)))) {
    host.lastFrame = now; frame(host);
    keepStill(host);
  }
}

export function start(host) {
  if (host.timer || host.crashed || !host.running || !host.visible) return;
  // (EXT-WRK-3: the time the clock stood still, the page hidden or paused, is not the time-lapse's or the morph's own.)
  if (host.stoppedAt != null) { const d = performance.now() - host.stoppedAt; if (host.lapse?.bedside) host.lapse.bedside.t0 += d; if (host.morph) host.morph.t0 += d; }
  host.stoppedAt = null;
  host.last = null;
  host.timer = setInterval(() => tick(host), 33);
}

export function stop(host) {
  if (host.timer) { clearInterval(host.timer); if ((host.lapse?.bedside || host.morph) && host.stoppedAt == null) host.stoppedAt = performance.now(); }
  host.timer = null;
  host.last = null;
}
