// Copied from the 2D app at b3058ef3 (hvpg-proc.js, its pure parts). Kept here since 28 Nov 2026: edit this file directly.
import { fmt } from '../ir-shims.js';
import { hvpgSev, HVPG_WORDS, NOT_SHOWN, NOT_MEASURABLE } from '../../../../engine/hales/portal/pressure-cuts.js';
import { T, k01, ease, cruise, balloonAt, levelAt, dampAt, pressureAt, WEDGE_DAMP } from '../../copied/hvpg-clock.copied.js';
import { drawMonitor, C, SEV_C, cell, fm1, HVPG_TEXT } from './monitor.copied.js';
import { rateOf } from '../../../deck/from2d/table-marks.js';
export { NOT_SHOWN, NOT_MEASURABLE };   // (whether the vein is blocked is the engine's metrics hvpgValid, read by engine/hv-flag.ts hvpgNotMeasurable: ir/hvpg.ts)
// A thrombosed hepatic vein (Budd–Chiari): the tip reaches the ostium, probes it a few times, then the
// procedure is aborted and the catheter withdrawn. No reading, so HVPG stays unmeasured.
export const TB = { probe0: T.zoom + 300, probe1: T.zoom + 3900, abort: T.zoom + 3900, back: T.zoom + 5300, end: T.zoom + 8700 };   // (from the end of the catheter's way in, as it was: 4600, 8200, 8200, 9600, 13000)
export const ABORT_MSG = 'Unable to cannulate the hepatic vein: procedure aborted';
/** The measure button's words: it says what is happening, and the result's arrival ends the measuring (the catheter still coming out is not a measurement). */
export const measureLabel = (running, hasResult) => (running ? (hasResult ? 'Withdrawing the catheter…' : 'Measuring…') : hasResult ? 'Measure again' : 'Measure HVPG');
export const STEPS = [
  ['enter', 'Catheter in', 'Right internal jugular access: the balloon catheter passes through the SVC, the right atrium and the IVC into the right hepatic vein.', 'Catheter'],
  ['free', 'Free pressure (FHVP)', 'With the balloon deflated, the tip records the hepatic venous outflow pressure.', 'Free'],
  ['wedge', 'Wedged pressure (WHVP)', 'The balloon is inflated just proximal to the tip and occludes the vein. Once the pressure is stable, the static column beyond it reflects the sinusoidal pressure. At the bedside a stable wedge is held for about 45 to 60 s; this tracing is shortened.', 'Wedged'],
  ['result', 'HVPG = WHVP − FHVP', 'The pressure drop across the sinusoids. Normal ≤5 mmHg; ≥10 mmHg is clinically significant portal hypertension.', 'HVPG'],
];
// The tracing is the one monitor (monitor.js), dark in both themes; its colours are the figure's rings' too.
export const sevOf = hvpgSev;
// The two readings carry the colour their tiles give them (the wedged as the portal pressure, the free as the IVC's).
const SEV = { ok: 'ok', mid: 'caution', hi: 'danger' };
const readOf = {};   // (the one reading rateOf is handed, {[k]: v}, rewritten in place: rateOf reads only that key and keeps nothing)
export const sevOfRead = (k, v) => { readOf[k] = v; return SEV[rateOf(k, readOf)[0]] || ''; };
export const SEV_WORD = { danger: HVPG_WORDS.danger[1], caution: HVPG_WORDS.caution[1], ok: HVPG_WORDS.ok[1] };   // (the one set of band words, pressure-cuts.js)
// (The words a phase says, made once: a frame picks one by the band instead of building it.)
export const ABORT_CAP = `${ABORT_MSG}. The hepatic vein is thrombosed (Budd–Chiari), so the catheter cannot enter it and no free or wedged pressure can be read. HVPG is not measurable.`;
export const RESULT_CAP = { danger: `${SEV_WORD.danger}. ${STEPS[3][2]}`, caution: `${SEV_WORD.caution}. ${STEPS[3][2]}`, ok: `${SEV_WORD.ok}. ${STEPS[3][2]}` };
const KEYS3 = ['fhvp', 'whvp', 'hvpg'], KEYS2 = ['fhvp', 'whvp'];
const cF = cell(), cW = cell(), cH = cell();   // (the figure's callouts' numbers: fm1, monitor.js)
const SHOT_NEAR = { near: true }, SHOT_FAR = { near: false };   // (cathFocus's options, made once: only the route shot keeps the view near the tip)

// ── The tracing: the one monitor (monitor.js), dark in both themes, on the HVPG catheter's script ──
// st: { ph: the phase, t: ms on the procedure's clock (T), v: { fhvp, whvp, hvpg }, blocked, running: still sweeping, wave: the model's beat and
// breath for the waves (hvpg-clock.js syncWave; null: the trace's own) }
// g: the GPU drawer (trace-gl.js): the whole monitor drawn by the GPU through its 2D context, every word, line and fill, with this
// canvas left blank; null, or where the GPU cannot draw now, on this canvas as before.
// The HVPG catheter's script: the free sweep, the balloon up and the pressure riding it to the wedge, the wedge read once it has held, then the HVPG.
// (The monitor's number is the mean, as the callout on the figure reads it; it follows the trace only while the balloon is still changing it.)
export const HVPG_SCRIPT = {
  heads: HVPG_TEXT.heads, win: [T.free - 300, T.back], enterWord: 'Catheter advancing',   // (its words: the one table, monitor.js HVPG_TEXT)
  abort: ['Unable to cannulate hepatic vein', 'Unable to cannulate hepatic vein: procedure aborted', 'HVPG not measurable'],
  notes: HVPG_TEXT.notes,
  lv: levelAt, damp: dampAt,   // (the trace's mean level and how damped its pulse is: hvpg-clock.js; the monitor records it with the patient's beat and breath, trace-tape.js)
  at: (tt, v) => pressureAt(tt, v),   // (the same trace on the procedure's own clock, no model: tests)
  segs: [[T.free - 300, T.inflate, 'free'], [T.inflate, T.back, 'wedge']],   // (blue while free, orchid once the balloon is up; the wedged trace solid: owner, 10 Nov 2026)
  status(t, v, st, o) {
    if (t < T.inflate) { o.label = 'FHVP'; o.num = fmt(v.fhvp, 1); o.col = 'free'; }
    else if (t < T.result) { o.label = t < T.wedge ? 'Balloon inflating' : t < T.callout ? 'Settling' : 'WHVP'; o.num = fmt(t < T.callout ? levelAt(t, v) : v.whvp, 1); o.col = 'wedge'; }
    else if (t < T.sum) { o.label = 'WHVP'; o.num = fmt(v.whvp, 1); o.col = 'wedge'; }
    else { o.label = 'HVPG'; o.num = fmt(v.hvpg, 1); o.col = SEV_C[sevOf(v.hvpg)]; }
  },
  // (N6, trace callouts: a marker drops onto the trace where each reading is taken, the free as the free sweep ends, the wedge once the plateau has held.)
  drops: [[T.inflate - 80, 'Free', 'fhvp', 'free', 1], [T.callout, 'Wedge', 'whvp', 'wedge', -1]],
  levels: [[T.inflate, 'fhvp', 'free', 'FHVP'], [T.result, 'whvp', 'wedge', 'WHVP']],
  result: { show: T.result, at: T.sum, lo: 'fhvp', hi: 'whvp', key: 'hvpg', word: 'HVPG', sev: hvpgSev },
  secs: true,   // (a seconds axis along the bottom, from the start of the free sweep: the tracing had only its stage words)
  ticks: [[T.inflate, 'balloon up']],   // (the balloon's tick and its words come with the balloon, not before: Mohammad, 12 Nov 2026)
  ymax: (v) => Math.max(15, Math.ceil((Math.max(v.whvp, v.fhvp) + 5) / 5) * 5),
};
// A wedge that is not isolated (a vein-to-vein communication drains the segment): the balloon is up, the tracing rises and gives way, and no WHVP or HVPG is reported. The shape of the sag
// is DRAWN, not computed: no source read gives the size of the error, so the model adds none (the engine reports only that the wedge is not valid). It reaches LEAK_PEAK of the way to the
// pressure the sinusoids hold, then falls to LEAK_REST of it; a leaking wedge keeps more of its beat than a sealed one (LEAK_DAMP of the wedged damping).
export const LEAK_PEAK = 0.75, LEAK_REST = 0.1, LEAK_DAMP = 0.35;
const leakLevelAt = (tt, v) => {
  const b = balloonAt(tt), g = ease(k01(tt, T.wedge, T.callout)), at = LEAK_PEAK * (1 - g) + LEAK_REST * g;
  const k = at * (b < 1 ? b : 1);
  return v.fhvp * (1 - k) + v.whvp * k;
};
const leakDampAt = (tt) => WEDGE_DAMP * LEAK_DAMP * balloonAt(tt);
export const LEAK_SCRIPT = {
  ...HVPG_SCRIPT, lv: leakLevelAt, damp: leakDampAt, at: (tt, v) => leakLevelAt(tt, v),
  status(t, v, st, o) {
    if (t < T.inflate) { o.label = 'FHVP'; o.num = fmt(v.fhvp, 1); o.col = 'free'; }
    else { o.label = t < T.settle ? 'Balloon inflating' : 'Not isolated'; o.num = ''; o.col = t < T.settle ? 'wedge' : 'danger'; }
  },
  drops: [HVPG_SCRIPT.drops[0]], levels: [HVPG_SCRIPT.levels[0]], result: null, foot: [T.callout, 'no HVPG reported'],
  ymax: (v) => Math.max(15, Math.ceil((v.fhvp * (1 - LEAK_PEAK) + v.whvp * LEAK_PEAK + 5) / 5) * 5),
};
// After the balloon is advanced past the branch: the same wedge as ever, its tick says what was done.
export const REWEDGE_SCRIPT = { ...HVPG_SCRIPT, ticks: [[T.inflate, 're-wedged']] };
/** The script a tracing is drawn on: the leaking wedge's, the re-wedge's, else the HVPG's. */
export const scriptOf = (st) => (st.leak ? LEAK_SCRIPT : st.rewedge ? REWEDGE_SCRIPT : HVPG_SCRIPT);
const MST = { ph: 'idle', t: 0, v: null, running: false, wave: null, probing: false };   // (what the monitor is handed: kept, written in place)
export function drawTrace(cv, st, g = null) {
  MST.ph = st.ph === 'idle' || st.ph === 'enter' || st.ph === 'abort' ? st.ph : 'run';
  MST.t = st.t; MST.v = st.v; MST.running = st.running; MST.wave = st.wave; MST.probing = !!st.blocked && st.t >= TB.probe0;
  drawMonitor(cv, g, scriptOf(st), MST);
}
