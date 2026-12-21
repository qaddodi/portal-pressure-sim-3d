// What the host posts of the live model: the samples a trace draws, the frame, and whether the shown state moved since the last one.

import { detectEvents } from '../portal/events.js';

const SAMPLE_NODES = ['RA', 'IVCS', 'RHV', 'CONF', 'SIN_R', 'VAR', 'AO', 'SV', 'SMV'];
export const newSamples = () => ({ t: [], ph: [], vel: [], pvVel: [], hvVel: [], whvp: [], hvpg: [], ...Object.fromEntries(SAMPLE_NODES.map((n) => [n, []])) });   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; a sample set is begun when a history or a stretch of samples starts

// One sample of model e into s, stamped t (the model's own time unless a history labels it, see history.js).
export function takeSample(e, s, vessel, t = e.t) {
  s.t.push(t);
  s.ph.push(e.phase());   // (the cardiac phase 0..1: the EKG strip's QRS lands where it wraps, ekg.js)
  s.vel.push(e.velocity(vessel));
  s.pvVel.push(e.velocity('PV_TRUNK'));
  s.hvVel.push(e.velocity('RHV_IVC'));
  const hv = e.hvpgTrue();
  s.whvp.push(hv.whvp);
  s.hvpg.push(hv.hvpg);
  for (const n of SAMPLE_NODES) s[n].push(e.P[e.ni[n]]);
}

export function sample(host) {
  const eng = host.eng;
  if (!host.samples) host.samples = newSamples();
  takeSample(eng, host.samples, host.probe);
  host.sampT = eng.t; host.sampCyc = eng.cyc || 0;
}

/** Throws if a reading in the metrics a frame carries (every number in it, and the varix size) is not a finite number. */
export function badReading(m) {
  for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`The model produced a reading that is not a number (${k}).`); }
  if (m.varix && typeof m.varix.d === 'number' && !Number.isFinite(m.varix.d)) throw new Error('The model produced a reading that is not a number (varix).');
}

// How long the model's own clock stands still from now, while it does (a time-lapse's days on the disease clock, a state easing in): the beat
// and the breath are parked then, the same moment of the same beat until it runs on. A strip drawn over the wait (the vitals monitor) keeps
// its own beat going and brings it to this one's phase (frame.phase) as the wait ends. Undefined when the model is running.
function parkSecs(host) {
  if (host.morph) return Math.max(0, host.morph.t0 + host.morph.ms - performance.now()) / 1000;
  return host.clock === 'disease' && host.lapse && !host.lapse.bedside ? Math.max(0, host.lapse.left - host.diseaseAcc) / Math.max(host.speed, 1e-6) : undefined;
}

export function frame(host) {
  const eng = host.eng;
  // Paused commands also post frames, without a timer tick. Include any
  // cumulative albumin or other engine-side change on that very frame.
  if (eng.paramsSelfRev !== host.selfRevSeen) { host.selfRevSeen = eng.paramsSelfRev; host.paramsDirty = true; }
  host.wstat.frames++; if (host.paramsDirty) host.wstat.params++;
  const m = detectEvents(eng);
  badReading(m);   // (P-42: a reading that is not a number is never posted; it stops the clock as a bad pressure does)
  const D = new Float32Array(eng.E);   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; a posted frame's buffers are transferred to the page, so each frame needs fresh ones
  for (let k = 0; k < eng.E; k++) D[k] = eng.diameterShown(eng.edges[k].id);   // (the widths the figure draws: from the shown pressures, so a vein does not breathe)
  const f = {   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; the posted frame message itself
    type: 'frame',
    changed: host.frameDirty || host.held, gen: host.gen,
    jump: host.jumpDirty || host.clock !== host.postedClock,
    t: eng.t, day: eng.day, clockS: eng.clockS, running: host.running, speed: host.speed, clock: host.clock, probe: host.probe,
    parkSecs: parkSecs(host),
    lapseDay: host.lapse?.bedside ? host.lapse.total - host.lapse.left : undefined,
    pulsing: !!(eng.params.pulsatile || eng.beat),
    resp: !!eng.params.respiration,
    morphing: !!host.morph,
    // A live change still settling (a slider moving, a button, eased in and relaxed): the Doppler holds its scale until it ends.
    // (Not a bedside time-lapse's own relaxing: its meal is what the trace is there to show, so the scale follows it.)
    settling: (performance.now() < host.relaxUntil && !host.lapse?.bedside) || eng.easing(),
    phase: eng.phase(),
    P: Float32Array.from(eng.P),
    Pf: Float32Array.from(eng.Pf || eng.P),
    Q: Float32Array.from(eng.Q),
    Qf: Float32Array.from(eng.Qf || eng.Q),
    ext: Float32Array.from(eng.ext),
    extf: Float32Array.from(eng.extf || eng.ext),   // (the outside pressures over the breath, as Pf: the readouts' transmural pressure)
    D,
    metrics: m,
    slow: eng.slow,
    bands: eng.bands,
    bleed: eng.bleed,
    events: eng.newEvents.splice(0),
    samples: packSamples(host.samples),
    params: host.paramsDirty ? eng.paramsTarget() : undefined,
    paramsRev: host.paramsRev,
  };
  host.paramsDirty = false;
  host.frameDirty = false; host.held = false;
  host.jumpDirty = false; host.postedClock = host.clock;
  if (host.samples) { host.postedT = host.sampT; host.postedCyc = host.sampCyc; }
  host.samples = null;
  host.unpainted = host.ackOn;
  const xfer = [f.P.buffer, f.Pf.buffer, f.Q.buffer, f.Qf.buffer, f.ext.buffer, f.extf.buffer, f.D.buffer];   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; the transfer list of the posted frame
  if (f.samples) xfer.push(f.samples.t.buffer);
  host.post(f, xfer);
}

// (Plan "Holding 120 Hz" rev 2 step 3: a frame's samples go out as one Float64Array, transferred, not as a dozen arrays cloned: each channel
// is a view of its own stretch of it, so the page reads s.t[i], s.vel[i] and their lengths as before. Every sample is a number.)
function packSamples(s) {
  if (!s) return null;
  const keys = Object.keys(s), n = s.t.length, buf = new Float64Array(keys.length * n), out = {};   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; the samples go out as one transferred buffer
  for (let j = 0; j < keys.length; j++) { const a = s[keys[j]], v = buf.subarray(j * n, (j + 1) * n); for (let i = 0; i < n; i++) v[i] = a[i]; out[keys[j]] = v; }
  return out;
}

const NEAR_P = [0.1, 0], NEAR_Q = [0.01, 0.02], NEAR_D = [1e-3, 0.005];
const near = (a, b, /** @type {number[]} */ tol) => { const [abs, rel] = tol; if (!b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > abs + rel * Math.abs(b[i])) return false; return true; };

// (The figure's colours, widths and readouts follow the eased Pf, Qf and D; the beat-by-beat P, Q and ext ride the heartbeat frame and the samples.)
// (The last posted state, kept in buffers made once and written in place: no arrays made a posted frame, rev 2 step 3.)
export function keepStill(host) {
  const eng = host.eng;
  const pf = eng.Pf || eng.P, qf = eng.Qf || eng.Q;
  if (!host.still || host.still.Pf.length !== pf.length || host.still.Qf.length !== qf.length || host.still.D.length !== eng.E) host.still = { Pf: new Float64Array(pf.length), Qf: new Float64Array(qf.length), D: new Float64Array(eng.E) };   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; the kept copy is made once and written in place after (reallocated only if the engine's size changes)
  host.still.Pf.set(pf); host.still.Qf.set(qf);
  for (let k = 0; k < eng.E; k++) host.still.D[k] = eng.diameterShown(eng.edges[k].id);
}

export function movedSincePost(host) {
  const eng = host.eng;
  if (!host.still) return true;
  if (!near(eng.Pf || eng.P, host.still.Pf, NEAR_P) || !near(eng.Qf || eng.Q, host.still.Qf, NEAR_Q)) return true;
  const [abs, rel] = NEAR_D;
  for (let k = 0; k < eng.E; k++) { const d = eng.diameterShown(eng.edges[k].id); if (Math.abs(d - host.still.D[k]) > abs + rel * Math.abs(host.still.D[k])) return true; }
  return false;
}
