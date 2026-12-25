// @ts-check

// The measurement card of a procedure slide (tool { kind: 'reading' }): the one pressure monitor (monitor.js), the same screen as the HVPG catheter
// tracing (Mohammad, 13 Nov 2026: "this specifically"; "standardize"), following the slide's measuring procedure step by step on Next:
//   procedure 'hvpgcath'                      the free pressure (FHVP), the balloon up and the pressure riding it to the wedge (WHVP), then the HVPG
//   procedure 'eus'                           the needle in the left portal vein, then in the left hepatic vein, then the EUS-PPG
//   procedure { kind: 'irivc', then: 'irpv' } the IVC from the neck, then the portal vein through the skin, then the PPG
//   procedure 'tipsgrad'                      the portal vein through the stent, the catheter drawn back to the IVC, then the PPG against the 12 mmHg reference line
// The card follows the procedure's own clock (presenter.js procPlay hands every frame's time: tools.proc): before the tip is in, the monitor waits;
// each reading is a live trace with its beat and breath, its number the mean as the figure's callout prints it, and a marker drops where it is taken;
// a change of level that happens in the vein (the balloon filling, the catheter drawn back through the stent) is drawn as it happens and the number
// follows it, never a step. Back runs the clock backwards, so the trace goes back with it. The trace is recorded as the clock passes (monitor.js,
// trace-tape.js), on the patient's own heart rate and breath (the model's, hvpg-clock.js syncWave), so a beat drawn once is never drawn differently. The readings are the ones the procedure's callouts
// print (proc-anim.js READS), the slide's numbers until each is taken.
// The same card stays up from one measurement slide to the next (card-keep.js) and starts the new measurement afresh.

/** @import { IrScript, IrValues, ReadingScript, ReadingProc, ReadingFp, ScriptClock } from '../ir-types.d.ts' */
import { fmt } from '../ir-shims.js';
import { easeMove } from '../../kit/motion.js';
import { k01, clockWave, WEDGE_DAMP, PORTAL_DAMP } from '../../kit/hvpg-clock.js';
import { HVPG_TEXT, monitorTitle } from './monitor.js';
import { specOf, markAt, READS } from '../../../../scene/procedures/kit/proc-anim.js';
import { hvpgSev, ppgSev, psgSev } from '../../../../engine/hales/portal/pressure-cuts.js';
import { eusNotMeasurable, NOT_MEASURABLE, PSG } from '../../../../engine/hv-flag.ts';
import { NODES } from '../../../../engine/hales/portal/topology.js';
import { store } from '../ir-shims.js';

const NI = Object.fromEntries(NODES.map((n, i) => [n.id, i]));

const fin = (/** @type {unknown} */ v) => typeof v === 'number' && Number.isFinite(v);
const or = (/** @type {unknown} */ a, /** @type {unknown} */ b) => /** @type {number} */ (fin(a) ? a : fin(b) ? b : NaN);
const r1 = (/** @type {number} */ v) => (fin(v) ? Math.round(v * 10) / 10 : NaN);
const ymaxOf = (/** @type {IrValues} */ v) => Math.max(15, Math.ceil((Math.max(fin(v.a) ? v.a : 0, fin(v.b) ? v.b : 0) + 5) / 5) * 5);
const SEV = /** @type {const} */ ({ ok: 'ok', caution: 'caution', danger: 'danger' });

// A script's clock: its procedures' stretches laid end to end (a gap between two ways in), each kind's time mapped onto one line of ms.
function clockOf(/** @type {[kind: string, k0: number, k1: number][]} */ parts, gap = 800) {
  const off = /** @type {Record<string, number>} */ ({}), end = /** @type {Record<string, number>} */ ({});
  let at = 0;
  for (const [kind, k0, k1] of parts) { off[kind] = at - k0; at += k1 - k0; end[kind] = at; at += gap; }
  const S = (/** @type {string} */ kind, /** @type {number} */ t) => off[kind] + t;
  const total = at - gap;
  /** The script's time for the kinds' times now (tk: { kind: t }), or NaN before the first has started. */
  // (A later kind never takes the clock back: while its tip is still on its way in, the clock holds where the earlier one ended.)
  const now = (/** @type {Record<string, number>} */ tk) => {
    let t = NaN;
    for (const [kind] of parts) { const tt = tk[kind]; if (!fin(tt)) break; t = Math.min(end[kind], fin(t) ? Math.max(t, S(kind, tt)) : S(kind, tt)); }
    return t;
  };
  return { S, total, now };
}

function scripts() {
  const H = specOf('hvpgcath').T, E = specOf('eus').T, I = specOf('irivc').T, P = specOf('irpv').T, G = specOf('tipsgrad').T;
  // (The trace's height on the procedure's own clock: the script's level with the beat and breath on it, the pulse softened where damp says. The monitor
  // records the same wave on the patient's heart rate, trace-tape.js; this is that trace with no model beside it, for the tests.)
  const at = (/** @type {IrScript['lv']} */ lv, /** @type {IrScript['damp']} */ damp) =>
    (/** @type {number} */ t, /** @type {IrValues} */ v) => { const p = lv(t, v); return fin(p) ? p + clockWave(t, damp(t)) : NaN; };
  // (Until a reading is taken, the number is the live vein's, as the figure's callout beside the tip prints it (the model's frame, else the slide's
  // numbers), so it never jumps when the reading lands; the gradient until taken is the difference of the two as printed.)
  const live = (/** @type {ReadingFp | null | undefined} */ fp) => store.get().frame?.metrics || fp;

  // HVPG: the free sweep, the balloon up and the pressure riding it to the wedge, the wedge read once the column has held, then the HVPG.
  const hc = clockOf([['hvpgcath', H.travel1 + 300, H.deflate0]]), hs = (/** @type {number} */ x) => hc.S('hvpgcath', x);
  const hI0 = hs(H.inflate0), hI1 = hs(H.inflate1), hB = (/** @type {number} */ t) => easeMove(k01(t, hI0, hI1));
  const hLv = (/** @type {number} */ t, /** @type {IrValues} */ v) => (t < 0 ? NaN : v.a + (v.b - v.a) * hB(t)), hDamp = (/** @type {number} */ t) => WEDGE_DAMP * hB(t);
  const hF = hs(markAt('hvpgcath', 1)), hW = hs(markAt('hvpgcath', 2)), hH = hs(markAt('hvpgcath', 3));
  /** @type {ReadingScript} */
  const hvpg = {
    id: 'hvpg', kinds: ['hvpgcath'], clock: hc, start: 0, win: [0, hc.total],
    heads: HVPG_TEXT.heads, notes: HVPG_TEXT.notes,   // (the words Measure › HVPG shows: one table, monitor.js)
    lv: hLv, keys: ['FHVP', 'WHVP', 'HVPG'], sev: hvpgSev,
    segs: [[0, hI0, 'free'], [hI0, hc.total, 'wedge']],   // (blue while free, orchid once the balloon is up)
    status(t, v, st, o) {
      if (t < hI0) { o.label = 'FHVP'; o.num = fmt(v.a, 1); o.col = 'free'; }
      else if (t < hW) { o.label = t < hI1 ? 'Balloon inflating' : 'Settling'; o.num = fmt(this.lv(t, v), 1); o.col = 'wedge'; }
      else if (t < hH) { o.label = 'WHVP'; o.num = fmt(v.b, 1); o.col = 'wedge'; }
      else { o.label = 'HVPG'; o.num = fmt(v.g, 1); o.col = SEV[hvpgSev(v.g)]; }
    },
    drops: [[hF, 'Free', 'a', 'free', 1], [hW, 'Wedge', 'b', 'wedge', -1]],
    levels: [[hI0, 'a', 'free', 'FHVP'], [hH, 'b', 'wedge', 'WHVP']],
    result: { show: hH - 400, at: hH, lo: 'a', hi: 'b', key: 'g', word: 'HVPG', sev: hvpgSev },
    ticks: [[hI0, 'balloon up']],
    marks: [hF, hW, hH],
    damp: hDamp, at: at(hLv, hDamp), ymax: ymaxOf,
    vals: (fp, o) => { const m = live(fp), R = READS.hvpgcath; o.a = r1(or(R.fh, m?.fhvp)); o.b = r1(or(R.wh, m?.whvp)); o.g = r1(or(R.hv, o.b - o.a)); return o; },
  };

  // EUS-PPG: the needle in the left portal vein, out, in the left hepatic vein (each reading a trace of its own: between them the needle is in neither), then the gradient
  // (taken once the needle is out of the hepatic vein: the clock runs on to the scope's way back, so it is reached).
  const ec = clockOf([['eus', E.pvFlash0, E.back]]), es = (/** @type {number} */ x) => ec.S('eus', x);
  const ePv1 = es(E.pvOut0), eHv0 = es(E.hvFlash0), eHv1 = es(E.hvOut0);
  const eLv = (/** @type {number} */ t, /** @type {IrValues} */ v) => (t >= 0 && t < ePv1 ? v.a : t >= eHv0 && t <= eHv1 ? v.b : NaN);
  const eDamp = (/** @type {number} */ t) => (t < ePv1 ? PORTAL_DAMP : 0);   // (the portal vein's pulse is soft beside a hepatic vein's)
  const eA = es(markAt('eus', 1)), eB = es(markAt('eus', 2)), eG = es(markAt('eus', 3));
  /** @type {ReadingScript} */
  const eus = {
    id: 'eus', kinds: ['eus'], clock: ec, start: 0, win: [0, ec.total], enterWord: 'Needle advancing',
    unavailable: `EUS-PPG ${NOT_MEASURABLE.toLowerCase()}.`,
    heads: ['NEEDLE PRESSURE · LEFT PORTAL VEIN, THEN LEFT HEPATIC VEIN · mmHg', 'NEEDLE PRESSURE · mmHg', 'NEEDLE · mmHg'],
    notes: { idle: ['The tracing starts once the needle is in the portal vein.', 'Starts in the portal vein.'], wait: ['Waiting for the portal vein.'], probe: [''] },
    lv: eLv, keys: ['PV', 'HV', 'EUS-PPG'], sev: hvpgSev,
    segs: [[0, ePv1, 'pv'], [eHv0, eHv1, 'free']],
    status(t, v, st, o) {
      if (t < ePv1) { o.label = 'PV'; o.num = fmt(v.a, 1); o.col = 'pv'; }
      else if (t < eHv0) { o.label = 'Needle to the hepatic vein'; o.num = fmt(v.a, 1); o.col = 'pv'; }
      else if (t < eG) { o.label = 'HV'; o.num = fmt(v.b, 1); o.col = 'free'; }
      else { o.label = 'EUS-PPG'; o.num = fmt(v.g, 1); o.col = SEV[hvpgSev(v.g)]; }
    },
    drops: [[eA, 'PV', 'a', 'pv', -1], [eB, 'HV', 'b', 'free', 1]],
    levels: [[ePv1, 'a', 'pv', 'PV'], [eG, 'b', 'free', 'HV']],
    result: { show: eG - 400, at: eG, lo: 'b', hi: 'a', key: 'g', word: 'EUS-PPG', sev: hvpgSev },
    ticks: [[eHv0, 'needle in HV']],
    marks: [eA, eB, eG],
    damp: eDamp, at: at(eLv, eDamp), ymax: ymaxOf,
    vals: (fp, o, needle = false) => {
      // A closed site still has a pressure. Neither that pressure nor a previous needle's capture is a reading.
      o.unavailable = eusNotMeasurable(fp) ? 1 : 0;
      if (o.unavailable) { o.a = o.b = o.g = NaN; return o; }
      // Only the live endoscopy needle owns READS.eus. A slide (including print) owns its fingerprint.
      const P = needle ? store.get().frame?.P : fp?.at?.P, R = needle ? READS.eus : null;
      o.a = r1(or(R?.pv, or(P?.[NI.LPV], fp?.lpv)));
      o.b = r1(or(R?.hv, or(P?.[NI.LHV], fp?.lhv)));
      o.g = r1(or(needle ? R?.ppg : fp?.eus, o.a - o.b));
      return o;
    },
  };

  // PPG by IR: the catheter from the neck reads the IVC; then, another way in, the portal vein through the skin and the liver; then the gradient.
  const pc = clockOf([['irivc', I.travel1 + 300, I.back], ['irpv', P.travel1 + 300, P.back]]), pi = (/** @type {number} */ x) => pc.S('irivc', x),
    pp = (/** @type {number} */ x) => pc.S('irpv', x);
  const pI1 = pi(I.back), pP0 = pp(P.travel1 + 300);
  const pLv = (/** @type {number} */ t, /** @type {IrValues} */ v) => (t >= 0 && t <= pI1 ? v.a : t >= pP0 ? v.b : NaN);
  const pDamp = (/** @type {number} */ t) => (t >= pP0 ? PORTAL_DAMP : 0);
  const pA = pi(markAt('irivc', 1)), pB = pp(markAt('irpv', 1)), pG = pp(markAt('irpv', 2));
  /** @type {ReadingScript} */
  const ppg = {
    id: 'ppg', kinds: ['irivc', 'irpv'], clock: pc, start: 0, win: [0, pc.total],
    heads: ['CATHETER PRESSURE · IVC, THEN PORTAL VEIN · mmHg', 'CATHETER PRESSURE · mmHg', 'CATHETER · mmHg'],
    notes: { idle: ['The tracing starts once the tip is in the IVC.', 'Starts in the IVC.'], wait: ['Waiting for the IVC.'], probe: [''] },
    lv: pLv, keys: ['IVC', 'PV', 'PPG'], sev: ppgSev,
    segs: [[0, pI1, 'ivc'], [pP0, pc.total, 'pv']],
    status(t, v, st, o) {
      if (t < pP0) { o.label = t <= pI1 ? 'IVC' : 'Portal vein access'; o.num = fmt(v.a, 1); o.col = 'ivc'; }
      else if (t < pG) { o.label = 'PV'; o.num = fmt(v.b, 1); o.col = 'pv'; }
      else { o.label = 'PPG'; o.num = fmt(v.g, 1); o.col = SEV[ppgSev(v.g)]; }
    },
    drops: [[pA, 'IVC', 'a', 'ivc', 1], [pB, 'PV', 'b', 'pv', -1]],
    levels: [[pI1, 'a', 'ivc', 'IVC'], [pG, 'b', 'pv', 'PV']],
    result: { show: pG - 400, at: pG, lo: 'a', hi: 'b', key: 'g', word: 'PPG', sev: ppgSev },
    ticks: [[pP0, 'portal vein']],
    marks: [pA, pB, pG],
    damp: pDamp, at: at(pLv, pDamp), ymax: ymaxOf,
    vals: (fp, o) => { const m = live(fp); o.a = r1(or(READS.irivc.iv, m?.ivc)); o.b = r1(or(READS.irpv.pv, m?.pv)); o.g = r1(or(READS.irpv.ppg, o.b - o.a)); return o; },
  };

  // The gradient through a TIPS (the PSG: UI review I-03, 4 Dec 2026; one name; the result word is the name alone: gradients only, his 4 Dec 10:14 AM): the catheter through the stent reads
  // the portal vein, is drawn back (the reading falls with it) and reads the IVC; then the gradient.
  const gc = clockOf([['tipsgrad', G.travel1 + 300, G.back]]), gs = (/** @type {number} */ x) => gc.S('tipsgrad', x);
  const gP0 = gs(G.pull0), gP1 = gs(G.pull1), gK = (/** @type {number} */ t) => easeMove(k01(t, gP0, gP1));
  const gLv = (/** @type {number} */ t, /** @type {IrValues} */ v) => (t < 0 ? NaN : v.a + (v.b - v.a) * gK(t)), gDamp = (/** @type {number} */ t) => PORTAL_DAMP * (1 - gK(t));
  const gA = gs(G.pvRead1), gB = gs(G.ivRead1), gG = gs(markAt('tipsgrad', 0));
  /** @type {ReadingScript} */
  const tips = {
    id: 'tips', kinds: ['tipsgrad'], clock: gc, start: 0, win: [0, gc.total], 
    heads: ['CATHETER PRESSURE · THROUGH THE STENT · mmHg', 'CATHETER PRESSURE · mmHg', 'CATHETER · mmHg'],
    notes: { idle: ['The tracing starts once the tip is through the stent.', 'Starts in the portal vein.'], wait: ['Waiting for the portal vein.'], probe: [''] },
    lv: gLv, keys: ['PV', 'IVC', 'PSG'], sev: psgSev,
    segs: [[0, gP0, 'pv'], [gP0, gc.total, 'ivc']],
    status(t, v, st, o) {
      if (t < gP0) { o.label = 'PV'; o.num = fmt(v.a, 1); o.col = 'pv'; }
      else if (t < gP1) { o.label = 'Drawing back'; o.num = fmt(this.lv(t, v), 1); o.col = 'ivc'; }
      else if (t < gG) { o.label = 'IVC'; o.num = fmt(v.b, 1); o.col = 'ivc'; }
      else { o.label = 'PSG'; o.num = fmt(v.g, 1); o.col = SEV[psgSev(v.g)]; }
    },
    drops: [[gA, 'PV', 'a', 'pv', -1], [gB, 'IVC', 'b', 'ivc', 1]],
    levels: [[gP0, 'a', 'pv', 'PV'], [gG, 'b', 'ivc', 'IVC']],
    result: { show: gG - 400, at: gG, lo: 'b', hi: 'a', key: 'g', word: PSG.short, sev: psgSev },
    ticks: [[gP0, 'drawn back']],
    marks: [gA, gB, gG],
    damp: gDamp, at: at(gLv, gDamp), ymax: ymaxOf,
    vals: (fp, o) => { const m = live(fp), R = READS.tipsgrad; o.a = r1(or(R.pv, m?.pv)); o.b = r1(or(R.iv, m?.ivc)); o.g = r1(or(R.ppg, o.a - o.b)); return o; },
  };

  return { hvpg, eus, ppg, tips };
}
let SCRIPTS = /** @type {ReturnType<typeof scripts> | null} */ (null);
/** The script a slide's procedure is drawn with (null: none this card follows). */
export function scriptOf(/** @type {ReadingProc} */ proc) {
  SCRIPTS ||= scripts();
  const k = typeof proc === 'object' && proc ? proc.kind : proc, then = typeof proc === 'object' && proc ? proc.then : null;
  if (k === 'hvpgcath') return SCRIPTS.hvpg;
  if (k === 'eus') return SCRIPTS.eus;
  if (k === 'irivc' || k === 'irpv') return SCRIPTS.ppg;
  if (k === 'tipsgrad' || then === 'tipsgrad') return SCRIPTS.tips;
  return null;
}
export const SCRIPT_IDS = ['hvpg', 'eus', 'ppg', 'tips'];
/** The card's title for a slide's procedure: one rule for every gradient card (monitor.js monitorTitle), "HVPG, catheter tracing" for the HVPG, else "Pressure tracing". */
export const readingTitle = (/** @type {ReadingProc} */ proc) => monitorTitle(scriptOf(proc)?.id);
/** A script by its id (tests). */
export const scriptById = (/** @type {string} */ id) => { SCRIPTS ||= scripts(); return /** @type {Record<string, ReadingScript>} */ (SCRIPTS)[id] || null; };
/** What the monitor shows for the kinds' times now: 'idle' before the procedure has started (or while the tip is still on its way in), else 'run' at
 *  script time t. Pure. */
export function phaseOf(/** @type {{ clock: Pick<ScriptClock, 'now'>, start?: unknown }} */ S, /** @type {Record<string, number>} */ tk) {
  const t = S.clock.now(tk);
  return !Number.isFinite(t) ? 'idle' : t < /** @type {number} */ (S.start) ? 'enter' : 'run';
}
/** Which readings have been taken at the kinds' times now (the first, the second, the gradient), as the figure's callouts print them. Pure. */
export function takenOf(/** @type {{ clock: Pick<ScriptClock, 'now'>, marks: number[] }} */ S, /** @type {Record<string, number>} */ tk, out = [false, false, false]) {
  const t = S.clock.now(tk);
  for (let i = 0; i < 3; i++) out[i] = Number.isFinite(t) && t >= S.marks[i];
  return out;
}
const KEY3 = ['a', 'b', 'g'];
/** The card's spoken summary of the readings taken. */
export function readingWords(/** @type {{ keys: string[], unavailable?: string }} */ S, /** @type {IrValues} */ v, /** @type {boolean[]} */ taken) {
  if (v.unavailable && S.unavailable) return S.unavailable;
  const say = (/** @type {number} */ i) => (taken[i] && fin(v[KEY3[i]]) ? `${S.keys[i]} ${fmt(v[KEY3[i]], 1)} mmHg` : `${S.keys[i]} not read yet`);
  return `${say(0)}, ${say(1)}, ${say(2)}.`;
}

