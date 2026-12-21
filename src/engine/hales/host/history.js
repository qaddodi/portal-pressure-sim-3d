// History: the past an instrument would have recorded had it been open.
// A recording instrument (the beat trace, the vitals monitor, the Doppler) that opens on a steady state would sweep in from empty
// for the length of its window. The history is what it would have recorded had the state stood: a scratch copy of the live model
// (taken as relaxHidden takes its copy, filters and all) runs the last `secs` of model time with the beat on and is posted in the
// samples' own form, ending at the moment of the request. Two things make the live samples follow on without a seam: the copy's clock
// stays positive and a whole number of breaths long (the breath is the clock modulo 4 s; a negative time reads as Valsalva's), and
// the beat count is steered to the live one at the end, so the last sample is the same moment of the same beat. It runs in slices
// between the live ticks and never stops the clock. Only a steady state is lent a past: not while the model is easing, on a time-lapse
// or on the disease clock, and a change of state cancels it.

import { Engine } from '../portal/engine.js';
import { newSamples, takeSample } from './frames.js';

// The history's step (the bedside clock's own 4 ms), the longest window it will make, its run-in before the window, and the work it does between ticks.
const HIST_DT = 0.004, HIST_MAX_S = 14, HIST_RUNIN_S = 1.5, HIST_SLICE_MS = 6;

const copySamples = (s) => Object.fromEntries(Object.entries(s).map(([k, a]) => [k, a.slice()]));   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once for a history made or reused

export function endHistory(host, done) {
  clearTimeout(host.histTimer); host.histTimer = 0;
  if (!host.hist) return;
  const { reqId } = host.hist, h = host.hist; host.hist = null;
  if (done && h.ver === host.stateVer) host.histCache = { ver: h.ver, key: h.key, s: copySamples(h.s), probe: h.probe, T: h.T };   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once when a history ends
  host.post({ type: 'history', reqId, samples: done ? h.s : null, probe: h.probe, t: h.T });   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once when a history ends
}

function histSlice(host) {
  host.histTimer = 0;
  const j = host.hist;
  if (!j) return;
  try {
    const c = j.c, t0 = performance.now(), keepFrom = j.n - Math.round(j.secs / HIST_DT);
    while (j.i < j.n) {
      c.step(HIST_DT);
      // (The copy's heart rate drifts as it settles: a little of the difference is taken out of every step, all of it on the last.)
      const rem = (j.n - 1 - j.i) * HIST_DT;
      c.cyc += (j.cycT - (c.cyc + c.hr * rem / 60)) * HIST_DT / (rem + HIST_DT);
      if (j.i >= keepFrom) takeSample(c, j.s, j.probe, j.T - rem);
      j.i++;
      if (j.i % 16 === 0 && performance.now() - t0 > HIST_SLICE_MS) break;
    }
    if (j.i < j.n) host.histTimer = setTimeout(() => histSlice(host), 0);
    else endHistory(host, true);
  } catch { endHistory(host, false); }
}

export function startHistory(host, secs, reqId) {
  const eng = host.eng;
  endHistory(host, false);   // (one still running is answered empty: the newer request is the instrument's)
  if (host.crashed || host.clock !== 'hemo' || host.lapse || host.morph || !(eng.t >= 0)) { host.post({ type: 'history', reqId, samples: null }); return; }
  const W = Math.min(HIST_MAX_S, Math.max(2, +secs || 10)), D = 4 * Math.ceil((W + HIST_RUNIN_S) / 4);
  const fresh = host.postedT <= eng.t, T = fresh ? host.postedT : eng.t, cycT = fresh ? host.postedCyc : eng.cyc || 0;
  const key = [host.gen, eng.t, T, cycT, eng.cyc || 0, W, host.probe, JSON.stringify(eng.params)].join('|');   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once for each history request
  if (host.histCache && host.histCache.ver === host.stateVer && host.histCache.key === key) {
    host.post({ type: 'history', reqId, samples: copySamples(host.histCache.s), probe: host.histCache.probe, t: host.histCache.T });   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once for a history reused
    return;
  }
  const c = (host.histEng ||= new Engine());
  c.restore(eng.snapshot());
  // (What restore() starts over and the copy must have as the live model has it: relaxHidden.)
  Object.assign(c, { COf: eng.COf, pvQm: eng.pvQm, pvVm: eng.pvVm, vitM: eng.vitM && [...eng.vitM], vitM1: eng.vitM1 && [...eng.vitM1] });
  c.Pf = Float64Array.from(eng.Pf || eng.P); c.Qf = Float64Array.from(eng.Qf || eng.Q);
  c.beat = true; c.quiet = false; c.courseHeld = true;   // (the copy replays the seconds up to now: the drugs stand where they are now, engine drugCourse)
  // (A tear stays open: held, it drains and takes no blood, engine stepOnce. Sealed, a bleeding varix replayed 2 mmHg above the live trace it joins.)
  c.infusions = []; c.valsalva = { until: -1, start: -1 };
  c.t = T % 4;
  c.cyc = cycT - D * (eng.hr || 70) / 60;
  host.hist = { reqId, c, ver: host.stateVer, key, secs: W, T, cycT, i: 0, n: Math.round(D / HIST_DT), probe: host.probe, s: newSamples() };
  host.histTimer = setTimeout(() => histSlice(host), 0);
}
