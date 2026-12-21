// A deck's slides computed off screen: the chain ('sequence'), each slide's extra readings, and the patient time a slide lets pass.

import { Engine } from '../portal/engine.js';
import { computeMetrics } from '../portal/metrics.js';
import { explain } from '../portal/explain.js';
import { acceptParams, acceptSnapshot, rampAt, PRESETS } from '../portal/scenario.js';
import { calmTrail } from '../portal/trail-calm.js';
import { acceptRamp, applyAction } from './actions.js';
import { atBedside, fingerprint, loadPresetKept } from './patients.js';

/** Days a retained volume is spread over in a time-lapse. */
const RETAIN_RAMP_DAYS = 20;
// A slide's extra work, asked for by a deck visuals package (slide-ext.js steps), on scratch engines so the chain is untouched:
// explain: a metric id or a list (engine/portal/explain.js METRICS), the Why? contributions at the slide's state;
// wave: a vessel id, { vessel, secs } or a list of them, the Doppler velocity (cm/s, signed) over secs (default 3) of beats
// from the slide's state, a point every 20 ms after a second's run-in: { t: [s], v: [cm/s] }.
const WAVE_DT = 0.004, WAVE_EVERY = 5, WAVE_RUNIN = 1;
function* waveAt(snap, vessel, secs = 3) {
  const w = new Engine();
  w.restore(snap);
  w.beat = true; w.courseHeld = true;   // (a replay of the slide's beat: its drugs stand where they are, engine drugCourse)
  const t = [], v = [], n = Math.round((WAVE_RUNIN + secs) / WAVE_DT), n0 = Math.round(WAVE_RUNIN / WAVE_DT);
  for (let i = 0; i <= n; i++) {
    if (i >= n0 && (i - n0) % WAVE_EVERY === 0) { t.push(+((i - n0) * WAVE_DT).toFixed(3)); v.push(w.dopplerVelocity(vessel)); }
    if (i < n) w.step(WAVE_DT);
    if (i % 100 === 99) yield;
  }
  return { t, v };
}
function* stepExtras(e, st) {
  if (st.explain == null && st.wave == null) return null;
  const out = {};
  if (st.explain != null) { out.explain = {}; for (const id of [st.explain].flat()) { out.explain[id] = explain(e, id); yield; } }
  if (st.wave != null) {
    out.wave = {};
    const snap = e.snapshot();
    for (const w of [st.wave].flat()) {
      const id = typeof w === 'string' ? w : w?.vessel;
      if (id && e.ei[id] != null) out.wave[id] = yield* waveAt(snap, id, typeof w === 'object' && w.secs > 0 ? Math.min(10, w.secs) : 3);
    }
  }
  return out;
}

/** The patient time (s) a slide lets pass when it changes the patient while a varix bleeds and does not say how long itself (a step's `secs`): five
 *  minutes, the "minutes later" of the decks' words, about what the settle's 343 quiet seconds had taken before it stopped bleeding (6 Dec 2026). */
export const SLIDE_BLEED_SECS = 300;
/** The longest a slide's own `secs` may run, an hour of the bedside clock (a longer stretch is the disease clock's: `days`). */
export const SLIDE_SECS_MAX = 3600;
/** The seconds of patient time a 'sequence' step runs after its actions (see the handler): its own `secs` (0 to SLIDE_SECS_MAX), else SLIDE_BLEED_SECS
 *  when the step changes the patient and a bleed is under way, else none. */
export function slideSecs(st, e) {
  if (st.secs != null) { const v = Number(st.secs); return Number.isFinite(v) ? Math.min(SLIDE_SECS_MAX, Math.max(0, v)) : 0; }
  const changes = !!(st.preset || st.params || st.action || st.days);
  return changes && e.bleed?.active ? SLIDE_BLEED_SECS : 0;
}

/** A copy of e run at the bedside (atBedside), as every state the page is handed is; e goes on from the settled model. */
function bedsideCopy(e) {
  const c = new Engine();
  c.restore(e.snapshot()); atBedside(c);
  return c;
}
/** A bedside model as the page is handed it to begin from: its snapshot, the params it stands on and its fingerprint. */
const opening = (c, params) => ({ snap: c.snapshot({ rest: true }), params: structuredClone(params), fp: fingerprint(computeMetrics(c), c) });

/** A slide's actions, done to e. Returns the volumes (mL) left to be retained over its days. */
function doActions(e, st) {
  // Retained salt and water builds up over the first RETAIN_RAMP_DAYS of a time-lapse (a constricted heart keeps fluid day by day); put in as one bolus on day 0 it threw the portal pressure to 74 mmHg
  // on day 12 before the trail settled (Two lesions 5, capture 15c31759). Any other action, and a retention with no days to spread it over, is done at once as before.
  const rampVol = [];
  for (const a of [st.action || []].flat()) { if (a.kind === 'retain' && a.mL > 0 && (st.days || 0) >= RETAIN_RAMP_DAYS) rampVol.push(a.mL); else applyAction(e, a); }
  return rampVol;
}

// trail: two readings on each day of the time-lapse, [day, a, b] (the presenter's flow-time chart): the fingerprint
// keys st.trail names, or (true) the portal pressure and flow.
// Null when the slide draws none. `keys` the readings, `opts` the metrics' options, `rows` the days read so far.
function openTrail(e, st) {
  if (!st.trail || !st.days) return null;
  const keys = Array.isArray(st.trail) ? st.trail : ['pv', 'pvFlow'];
  // (a trail that does not read the stiffness leaves it out of its days' metrics: computeMetrics opts.noLsm, a settle of a twin model a day with a beta-blocker on)
  const trail = { keys, opts: keys.includes('lsm') ? null : { noLsm: true }, rows: [], gap0: [] };
  readTrailDay(trail, e, 0);
  // (The chart's two ends are what the slide's tiles read, i.e. the bedside readings; the days between are the quiet model's, moved by the gap to each end in proportion.)
  const c = bedsideCopy(e);
  trail.gap0 = trailVals(trail, computeMetrics(c), c).map((v, j) => v - trail.rows[0][j + 1]);
  return trail;
}
function trailVals(trail, m, e) { const f = fingerprint(m, e); return trail.keys.map((k) => f[k]); }
function readTrailDay(trail, e, day) { trail.rows.push([day, ...trailVals(trail, computeMetrics(e, null, trail.opts), e)]); }
/** The last day read, and every day moved by the gap to the two ends' bedside readings (m, of the bedside copy w). */
function closeTrail(trail, e, days, m, w) {
  readTrailDay(trail, e, days);
  const { rows, gap0 } = trail, last = rows[rows.length - 1], gap1 = trailVals(trail, m, w).map((v, j) => v - last[j + 1]);
  for (const row of rows) { const u = row[0] / days; for (let j = 0; j < trail.keys.length; j++) row[j + 1] += gap0[j] * (1 - u) + gap1[j] * u; }
}

/** A slide's days on the disease clock, one at a time when it is played or ramped, its params ramped and its retained volume (rampVol) taken in as they pass. */
function* playDays(e, st, ramp, rampVol, trail) {
  const fine = !!(ramp || st.fine);
  for (let done = 0; done < (st.days || 0);) {
    const n = Math.min(fine || (rampVol.length && done < RETAIN_RAMP_DAYS) ? 1 : 30, st.days - done);
    if (ramp) e.setParams(acceptParams(rampAt(ramp, done + n, st.days), e.params));
    if (rampVol.length && done < RETAIN_RAMP_DAYS) for (const mL of rampVol) e.retain(mL * Math.min(n, RETAIN_RAMP_DAYS - done) / RETAIN_RAMP_DAYS);
    yield* e.advanceDaySteps(n, { noRupture: true, silent: true });
    done += n;
    if (trail && done < st.days) readTrailDay(trail, e, done);
  }
}

// The presenter's slides, computed off screen so the figure only ever shows finished states: a chain in
// which each slide starts from the one before (base: the state before the first), in a fixed order
// (preset → params → settle → actions → disease days → settle). Each slide is posted as it is
// ready ('seqStep': snapshot, params, fingerprint); 'sequence' ends the chain. A slide the presenter plays
// as a time-lapse (fine, or a ramp) steps its days one at a time, as the live 'lapse' does.
// A step with restart: true starts again from base (a fresh model without one): a chart's points, each its own change
// from the slide's state (tool-curve.js).
export function* sequence(host, { steps, base: given, reqId }) {
  const base = given && acceptSnapshot(given);
  let e = new Engine(), w = null;
  if (base) e.restore(base);
  const kept = [];   // (each step's settled model, for a step that stands on an earlier one's: restoreStep)
  for (let i = 0; i < (steps || []).length; i++) {
    const st = steps[i] || {};
    // restoreStep: this slide shows exactly the state of an earlier slide of the chain (same lesions, same history), so the two read the same numbers, not two histories' neighbours
    if (st.restoreStep != null && kept[st.restoreStep]) { e = new Engine(); e.restore(kept[st.restoreStep]); w = null; }
    if (st.restart && i) { e = new Engine(); if (base) e.restore(base); }
    // (A preset starts the patient over, so it starts on a fresh engine: a load on an engine that has run other patients left a hair of their solver
    // state in the numbers, enough to change a rounded reading between a chain and the same slides alone, 8 Nov: the ascites chart's dot and the slide.)
    if (st.preset && i) e = new Engine();
    if (st.preset) yield* loadPresetKept(e, host.keptPresets, st.preset, st.presetDays != null ? { days: st.presetDays + (PRESETS.find((p) => p.id === st.preset)?.days || 0) } : {}, { baked: host.baked, fresh: true });
    if (st.params) { e.setParams(acceptParams(st.params, e.params)); e.settle(); }
    const rampVol = doActions(e, st);
    // relax: days the patient lives at the state just set, before any ramp, so the slow organs (the spleen, and so the platelets) have settled to it.
    // A preset's years of disease settle it at the preset's own cirrhosis; params set after that (a worse or better scar) leave the spleen and the
    // platelets at the old one, and the first months of a ramp then ran them to the new one, a dip that is no part of the story.
    if (st.relax > 0) yield* e.advanceDaySteps(st.relax, { noRupture: true, silent: true });
    // secs: the patient time the slide lets pass at the bedside, after its actions (Engine.elapseSteps): a bleed takes its blood only on the patient's
    // time, never in a settle, so a slide that changes the patient while a varix bleeds lets SLIDE_BLEED_SECS pass unless it says how long itself
    // (6 Dec 2026: after the settle stopped bleeding, Variceal bleed's rupture read MAP 84 → 83 and its rebleed 83 → 82, and the slides of the
    // resuscitation between showed a patient no longer losing blood). test/slide-time.mjs.
    const secs = slideSecs(st, e);
    if (secs > 0) yield* e.elapseSteps(secs);
    const ramp = st.ramp ? acceptRamp(Object.entries(st.ramp), e.params) : null;
    const trail = openTrail(e, st);
    // start: a time-lapse with its own patient (a preset, params or both) plays from here (the patient loaded, params set and settled, no day run yet), not from the slide before.
    // (9 Dec 2026: a preset with no params kept no start, so the app had nowhere to begin the days and opened the slide at their end: Ascites "builds over two months".)
    const start = st.fine && st.days && (st.params || st.preset) ? opening(bedsideCopy(e), e.params) : null;
    yield* playDays(e, st, ramp, rampVol, trail);
    if (st.preset || st.params || st.action || st.days || secs > 0) {
      e.settle();
      // A static slide shows a completed transfusion. An explicit elapsed
      // interval shows only what has entered by the requested time.
      if (st.secs == null && !st.days) e.finishInfusions();
    }
    // (What the page is handed is read from a copy run at the bedside; the chain goes on from the settled model, so a slide's state never depends on the warm-up of the one before.)
    const moved = !!(st.restoreStep != null || st.preset || st.params || st.action || st.days || st.relax || st.restart || secs > 0);
    if (moved || !w) w = bedsideCopy(e);   // (a slide that changes nothing is the one before)
    const m = computeMetrics(w);
    if (trail) closeTrail(trail, e, st.days, m, w);
    const extra = yield* stepExtras(e, st);
    // before: a slide that plays a procedure opens on its state with the procedure not done yet (st.before undoes it, settled on a
    // copy, so the chain goes on from the slide's own state).
    let before = null;
    if (st.before) {
      const b = new Engine(); b.restore(e.snapshot()); b.setParams(acceptParams(st.before, b.params)); b.settle(); atBedside(b);
      before = opening(b, b.params);
    }
    kept[i] = e.snapshot();
    host.post({ type: 'seqStep', reqId, i, snap: w.snapshot({ rest: true }), base: e.snapshot(), params: structuredClone(e.params), fp: fingerprint(m, w), trail: trail && calmTrail(trail.rows, trail.keys.length), start, before, ...(extra ? { extra } : {}) });
    yield;
  }
  host.post({ type: 'sequence', reqId });
}
