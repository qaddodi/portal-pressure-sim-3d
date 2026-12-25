// @ts-check
import { EDGES, stentCourse } from '../../../../engine/hales/portal/topology.js';
import { PROBE_NORMAL } from '../../../../scene/lenses/vel-normal.js';
import { fmt } from '../../kit/num.js';
import { THETA } from './doppler-colours.js';
import { factText } from '../../../../clinical/facts.ts';
export const EI = Object.fromEntries(EDGES.map((e, i) => [e.id, i]));
// What the Doppler calls a vessel: a stent also names its course ("TIPS RPV → RHV"), read from where the model connects it.
export const STENT_OUT = [0, 0, 0];   // alloc-rare: made once (stentSegments writes into it; each reader uses it before the next call)
export const probeName = (/** @type {Probe} */ p, gate = '') =>
  (gate ? /** @type {Record<string, string>} */ (p.byGate)[gate] : /** @type {string} */ (p.name));   // (made once for each probe, below PROBES; a stent's name with its gate)
// kind decides the words for direction and pattern; normal is the usual velocity (cm/s), from the one table of them (velNormal.js PROBE_NORMAL).
// Positive velocity is the vessel's physiological direction (for a collateral: portal → systemic).
// The trace is drawn as the scanner shows it, relative to the transducer: flow toward the probe
// above the baseline. Hepatic veins and the IVC drain away from a subcostal or intercostal probe,
// so their forward flow is below the baseline (away) and the a-wave reversal above it.
// `short` is the vessel's one abbreviation (CHA, RPV, RHV…): the strip and foot name the vessel by it, and the Tests vessel menu shows it when the full name has no room
// (vessel-groups.ts vesselLabel; Mohammad, 4 Dec: "When there is no space for the name of the vessel in the drop down selector it should use abbreviated name").
/** @typedef {{ id: string, short: string, kind: string, normal: number[] | null, away?: boolean, name?: string, byGate?: Record<string, string> }} Probe */
/** @type {Probe[]} */
export const PROBES = [
  { id: 'PV_TRUNK', short: 'MPV', kind: 'portal', normal: PROBE_NORMAL.PV_TRUNK },
  { id: 'PVH_R', short: 'RPV', kind: 'portal', normal: PROBE_NORMAL.PVH_R },
  { id: 'PVH_L', short: 'LPV', kind: 'portal', normal: PROBE_NORMAL.PVH_L },
  { id: 'SMV_CONF', short: 'SMV Prox', kind: 'portal', normal: PROBE_NORMAL.SMV_CONF },
  { id: 'V_INT', short: 'SMV Dist', kind: 'portal', normal: PROBE_NORMAL.V_INT },
  { id: 'SV_CONF', short: 'SV Prox', kind: 'portal', normal: PROBE_NORMAL.SV_CONF },
  { id: 'V_SPL', short: 'SV Dist', kind: 'portal', normal: PROBE_NORMAL.V_SPL },
  { id: 'RHV_IVC', short: 'RHV', kind: 'hepatic', normal: PROBE_NORMAL.RHV_IVC, away: true },
  { id: 'MHV_IVC', short: 'MHV', kind: 'hepatic', normal: PROBE_NORMAL.MHV_IVC, away: true },
  { id: 'LHV_IVC', short: 'LHV', kind: 'hepatic', normal: PROBE_NORMAL.LHV_IVC, away: true },
  { id: 'IVCS_RA', short: 'IVC', kind: 'ivc', normal: PROBE_NORMAL.IVCS_RA, away: true },
  { id: 'A_HEP', short: 'CHA', kind: 'artery', normal: PROBE_NORMAL.A_HEP },
  { id: 'A_HR', short: 'RHA', kind: 'artery', normal: PROBE_NORMAL.A_HR },
  { id: 'A_HL', short: 'LHA', kind: 'artery', normal: PROBE_NORMAL.A_HL },
  { id: 'TIPS', short: 'TIPS', kind: 'tips', normal: PROBE_NORMAL.TIPS },
  { id: 'DIPS', short: 'DIPS', kind: 'tips', normal: PROBE_NORMAL.DIPS },
  { id: 'C1b', short: 'Varix C1', kind: 'collateral', normal: null },
  { id: 'C3', short: 'PUV C3', kind: 'collateral', normal: null },
  { id: 'C2', short: 'Varix C2', kind: 'collateral', normal: null },   // (the EUS coils and glue slide reads the fundal varix's feeder, 10 Nov 2026; it falls to "No flow" when the model closes it)
];
for (const p of PROBES) p.name = p.kind === 'tips' ? `${p.short} ${stentCourse(EDGES[EI[p.id]])}` : p.short;
// The fade a row takes when it comes in, and the two answers of the ?perf surfaces list: made once (animate() reads its keyframes and timing as it is called).
// The sentences that name a stent, made once for each of the two (the stent is 'TIPS' or 'DIPS'), and the resistive index's words for each hundredth.
/** @type {Record<string, string>} */
export const NOTE_BACK = {}, NOTE_SLOW = /** @type {Record<string, string>} */ ({}), NOTE_NOT_EXPECTED = /** @type {Record<string, string>} */ ({});
for (const st of ['TIPS', 'DIPS']) {
  NOTE_BACK[st] = `Expected with a ${st}: flow is directed retrograde toward the stent.`;
  NOTE_SLOW[st] = `Slower than expected with a ${st}: suggests stent stenosis.`;
  NOTE_NOT_EXPECTED[st] = `With a ${st}, hepatopetal flow here is not expected: suggests stent stenosis.`;
}
// The hepatic artery's resistive index, ONE number wherever it is printed (the tile, the pattern line, the calipers' working):
// RI = (PSV − EDV) / PSV, read from the one whole beat the reading stands on (the median beat of the last 3 s, reading().beatHi
// and beatLo), never from the strip's visible sweep, which is 3 s on a phone and 6 s on a Mac and a mark's room wide
// (capture 94f3447, Two inflows: 0.66 on the Mac and 0.67 on the iPhone). Without a whole beat yet it is the 3 s window's
// extremes, as before. A reversed diastole counts as zero flow.
export const resistive = (/** @type {number} */ hi, /** @type {number} */ lo) => (hi > 0.5 ? (hi - Math.max(0, lo)) / hi : 0);
export const arteryRI = (/** @type {{ beatPi: number, beatHi: number, beatLo: number, vmax: number, vmin: number }} */ r) =>
  (r.beatPi >= 0 ? resistive(r.beatHi, r.beatLo) : resistive(r.vmax, r.vmin));
/** @type {string[]} */
export const RI_TEXT = [];
for (let i = 0; i <= 100; i++) RI_TEXT.push(`Resistive index ${fmt(i / 100, 2)}`);
// A stent's name with the gate it samples at, for each gate (the label in the strip), and the strip's settings words for each window.
export const GATE_NAME = /** @type {Record<string, string>} */ ({ proximal: 'Proximal', mid: 'Mid', distal: 'Distal' });
for (const p of PROBES) if (p.kind === 'tips') { p.byGate = {}; for (const g in GATE_NAME) p.byGate[g] = `${p.name} · ${GATE_NAME[g]}`; }
// (A stent's note on its range, made once for each range it has had: "Stent velocities <90 or >190 cm/s, …". An 8 to 10 mm stent keeps the reference words; any other
// diameter names its own range and says it is scaled, not reported (stent-geom.js stentBand).)
export const RANGE_NOTES = /** @type {Map<string, string>} */ (new Map());
export const REDUCTION_NOTE = 'The fast jet is at the deliberate reduction, mid stent: intended, not a stenosis. A velocity over the range at either end of the stent would still suggest stenosis.';
export const GATE_KINDS = /** @type {import('../../../../engine/stent-typed.js').GateKind[]} */ ([null, null, null]);   // alloc-rare: made once (whose jet each gate reads, read at once)
export const NOTE_TAIL = 'or a change of >50 cm/s from the baseline scan, suggest stenosis.';
export function rangeNoteOf(/** @type {Probe} */ p, /** @type {number[]} */ normal, /** @type {number} */ d) {
  const scaled = normal !== p.normal, key = scaled ? `${normal[0]}|${normal[1]}|${d}` : '';
  let t = RANGE_NOTES.get(key);
  if (t === undefined) {
    // (A scaled band is the app's own extrapolation, no study validates it: its note says so, and does not call a velocity outside it a sign of stenosis.)
    t = scaled ? `Model band for a ${Math.round(d * 10) / 10} mm stent: ${normal[0]} to ${normal[1]} cm/s. Provisional: the reported ${factText('tips.stent.range')} range (90 to 190 cm/s), scaled for this diameter by the app; no study validates it, and it is not a surveillance threshold.`
      : `Stent velocities <${normal[0]} or >${normal[1]} cm/s, ${NOTE_TAIL}`;
    RANGE_NOTES.set(key, t);
  }
  return t;
}
export const PI_TEXT = /** @type {string[]} */ ([]);   // (the calipers' index in words, for each hundredth up to 3)
for (let i = 0; i <= 300; i++) PI_TEXT.push(`PI ${fmt(i / 100, 2)}`);
export const SWEEP_SECONDS = [6, 3, 12];
// SETTINGS[spectrum ? 0 : 1][sample volume in mm][window index]: the settings that fit in 1, 2, 3 or 4 parts, joined (a narrow strip drops them from the end).
export const SETTINGS = /** @type {string[][][][]} */ ([]);
for (let c = 0; c < 2; c++) {
  SETTINGS.push([]);
  for (let mm = 0; mm <= 15; mm++) {
    SETTINGS[c].push([]);
    for (const sec of SWEEP_SECONDS) {
      const all = [c === 0 ? 'PW' : 'PW + CD', `θ ${THETA}°`, `SV ${mm} mm`, `${sec} s`], out = [];
      for (let n = 1; n <= all.length; n++) out.push(all.slice(0, n).join('  ·  '));
      SETTINGS[c][mm].push(out);
    }
  }
} // Start at 6 s; first tap shortens the visible window.
export const PAD_L = 12, PAD_R = 46;        // The trace's side margins (CSS px).
export const MINUS = '−';
export const STAT_TITLE = {
  Peak: 'Max: the highest velocity of the typical beat (portal vein), or of the last 3 s (other vessels).',
  Trough: 'Trough: the lowest velocity of the same beat, or of the last 3 s.',
  Pulsatility: 'Pulsatility = (Max \u2212 Trough) / Max, worked out from the two velocities shown. In an artery, Gosling\u2019s index: (peak \u2212 trough) / mean velocity.',
  CI: 'Congestion index (CI) = portal vein cross-sectional area (cm\u00b2) \u00f7 mean velocity (cm/s), in cm\u00b7s. About 0.07 in health; above 0.1 suggests portal hypertension (Moriyasu).',
};
export const num = (/** @type {number} */ v, d = 0) => (v < 0 ? MINUS : '') + fmt(Math.abs(v), d);
export const SEGS = [['proximal', 'Proximal'], ['mid', 'Mid'], ['distal', 'Distal']];
