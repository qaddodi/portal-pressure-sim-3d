// What moves the live model from one state to another: a new state (stateChanged), the presenter's eased change of patient (morph) and time-lapse (lapse).

import { stentMix } from '../portal/stent-ease.js';
import { easeMove } from '../core/ease-move.js';
import { acceptParams, rampAt } from '../portal/scenario.js';
import { endHistory } from './history.js';

// The presenter's eased change of patient ('morph'): the live state blended from where it is to a slide's state. Numbers ease
// (a number only one side has, such as a new thrombus or stenosis, grows from 0); a switch flips halfway; everything else
// (events, bands, the random state) is the slide's from the start.
// (The SHOWN frame eases with the state: Pf, Qf, extf and iapf are what a frame's metrics read, and a blend that left them the slide's own showed its end state from the first frame, as the belly's
// 13 mmHg falling to 6 while the litres were still 6.2: capture critique 13 Dec 2026, Kidney 9. A snapshot without them has no shown frame; the slide's own then stands.)
const MORPH_KEYS = ['params', 'V', 'P', 'Q', 'Pf', 'Qf', 'extf', 'iapf', 'MAPf', 'hr', 'baro', 'habr', 'slow', 'blood', 'iap', 'day', 't'];
function mix(a, b, k) {
  if (typeof a === 'number' || typeof b === 'number') {
    if ((typeof a === 'number' || a === undefined) && (typeof b === 'number' || b === undefined)) return (a ?? 0) + ((b ?? 0) - (a ?? 0)) * k;
  } else if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length) return a.map((x, i) => mix(x, b[i], k));   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; only while an eased change of patient (a morph) is under way
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    const o = {};   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; only while an eased change of patient (a morph) is under way
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = mix(a[key], b[key], k);   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; only while an eased change of patient (a morph) is under way
    return o;
  }
  return k < 0.5 ? a : b;
}
export function morphAt(from, to, k) {
  const o = { ...to, ...Object.fromEntries(MORPH_KEYS.map((key) => [key, mix(from[key], to[key], k)])) };   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; only while an eased change of patient (a morph) is under way
  // (A number only one side has would grow from 0, which a shown pressure must never do: with no shown frame on both sides the slide's own stands.)
  if (!Number.isFinite(from.iapf) || !Number.isFinite(to.iapf)) o.iapf = to.iapf;
  if (!(from.Pf?.length === to.Pf?.length && from.Pf?.length > 0)) { o.Pf = to.Pf; o.Qf = to.Qf; o.extf = to.extf; o.iapf = to.iapf; }
  // (A stent's switch is not flipped at the halfway step: its width eases, so the shunt opens and closes with the stent, engine.js stentMix.)
  if (o.params) for (const id of ['tips', 'dips']) { const m = stentMix(from.params?.[id], to.params?.[id], k); if (m) o.params[id] = m; }
  return o;
}
export const easeInOut = easeMove;   // (the patient's change: the app's one in-out curve, ui/ease.js)

// The model was given another state (a patient, a restore, an action): the history under way is of the old one, and nothing posted is the new one's.
// (EXT-WRK-1: a patient, a reset, a restore or a morph REPLACES the state: the samples taken from the old one are dropped, with their bookkeeping,
// and `gen` counts the replacements so a page can tell a frame's samples are of the state it names. An action goes on from the same state.)
export function stateChanged(host, replaced = true) {
  endHistory(host, false); host.postedT = NaN; host.jumpDirty = true;
  if (replaced) { host.gen++; host.samples = null; host.sampT = NaN; host.sampCyc = 0; }
}

// EXT-WRK-2: a new patient (a preset, a reset) ends what was acting on the old one: an eased change of patient, a presenter's time-lapse
// and its ramp, the easing of a slider. The clock the PAGE chose (its own time-lapse, a speed) stays; only a clock a presenter's lapse owned
// goes back to the bedside, as when a lapse ends.
export function endTransitions(host) {
  if (host.lapse) { host.clock = 'hemo'; host.speed = 1; }
  host.morph = null; host.lapse = null; host.stoppedAt = null; host.relaxUntil = 0; host.diseaseAcc = 0;
}

// A presenter time-lapse: one day at a time, exactly as the presenter's off-screen chain computed it
// ('sequence' with fine days), then back to bedside time once the days are done.
export function lapseDays(host, n) {
  for (let k = 0; k < n && host.lapse; k++) {
    const elapsed = Math.min(1, host.lapse.left);
    if (host.lapse.ramp) host.eng.setParams(acceptParams(rampAt(host.lapse.ramp, host.lapse.total - host.lapse.left + elapsed, host.lapse.total), host.eng.paramsTarget()));   // (every ramp day through the gate, as every other way in: L8, 3 Dec 2026)
    host.eng.advanceDays(elapsed, { noRupture: true, silent: true });   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; once for each day of a presenter time-lapse
    host.lapse.left -= elapsed;
    if (host.lapse.left <= 0) { host.lapse = null; host.eng.settle(); host.clock = 'hemo'; host.speed = 1; host.diseaseAcc = 0; }
  }
  host.paramsDirty = true;
}

// A bedside time-lapse (lapse.clock 'seconds'): the ramp eased over real seconds on the seconds clock, the beat running,
// so the Doppler keeps sampling as it plays (a meal). Its progress is reported in the slide's days (frame.lapseDay).
export function bedsideStep(host, now) {
  const b = host.lapse.bedside, k = Math.min(1, (now - b.t0) / b.ms);
  if (host.lapse.ramp) host.eng.setParams(acceptParams(rampAt(host.lapse.ramp, k, 1), host.eng.paramsTarget()));
  // (Settled as it goes, as a slider is, on a hidden copy: the flow climbs with the ramp, not tens of seconds behind it.)
  host.relaxUntil = now + 1200;
  host.lapse.left = host.lapse.total * (1 - k);
  host.paramsDirty = true;
  if (k >= 1) host.lapse = null;
}
