// @ts-check
import { EDGES, dopplerK, stentGate } from '../../../../engine/hales/portal/topology.js';
import { reductionJet, kindOf } from '../../../../engine/hales/portal/stent-geom.js';
import { gateKindsFromParams, stentReadsOf } from '../../../../engine/stent-typed.js';
import { stentStill } from '../../../../engine/hales/portal/flow-cuts.js';
import { velNormal, judgeFlow } from '../../../../scene/lenses/vel-normal.js';
import { pulsatility } from '../../kit/doppler-marks.js';
import { gateFactors } from './gate-factors.js';
import { clamp } from '../../kit/num.js';
import { PORTAL_PHASIC_PI } from '../phasic-cut.js';
import { EI, STENT_OUT, PROBES, RI_TEXT, arteryRI, GATE_KINDS, NOTE_BACK, NOTE_SLOW, NOTE_NOT_EXPECTED, REDUCTION_NOTE, rangeNoteOf, SEGS } from './doppler-tables.js';

/** @typedef {import('./doppler-tables.js').Probe} Probe */
/** @typedef {import('../../../../scene/lenses/vel-normal.js').VelFrame} VelFrame */

/** @typedef {{ tips?: { still?: boolean } | null, dips?: { still?: boolean } | null }} StentStates */
/** @typedef {{ Q?: ArrayLike<number>, D?: ArrayLike<number>, Qf?: ArrayLike<number> | null, metrics?: StentStates }} ReadFrame */

/** @typedef {{ params(): object, dopGate(): string | null }} ReadEnv */
/** @typedef {{ buf: number[][], beatN: number, probe: string | null, frame: ReadFrame | null, gi: number, heldTo: number | null, invert?: boolean }} ReadState */

/** The Doppler's reading of the record it is handed. env: { params(): the patient's parameters, dopGate(): 'proximal' | 'mid' | 'distal' | 'site' | null }. The closure state doppler.js keeps (the record, the beat times, the frame, the probe...) is set by sync(). */
export function createReading(/** @type {ReadEnv} */ env) {
  let buf = /** @type {number[][]} */ ([]), beatN = 0, probe = /** @type {string | null} */ (null), frame = /** @type {ReadFrame | null} */ (null), gi = -1, effOk = false,
    heldTo = /** @type {number | null} */ (null), invert = false;
  const BEAT_MAX = 16, beatT = new Float64Array(BEAT_MAX);
  const facs = gateFactors(), EFF = [1, 1, 1];   // alloc-rare: made once
  // (HOLD_AFTER is below the reading, once SETTLE is known)
  // ── Reading ───────────────────────────────────────
  // (Nothing until 1.5 s of this vessel is recorded: a pattern judged from part of a beat is a wrong one, a red "To-and-fro" for a moment.)
  const SETTLE = 1.5;
  // (The reading, and the same scaled to a stent's gate, are two kept records written in place: a caller uses one at once and does not keep it.)
  const READ = { mean: 0, vmax: 0, vmin: 0, vmaxMean: 0, vminMean: 0, revMean: 0, beatPi: -1, beatB0: 0, beatB1: 0, beatHi: 0, beatLo: 0 }, GATED = { mean: 0, vmax: 0, vmin: 0, vmaxMean: 0, vminMean: 0, revMean: 0, beatPi: -1, beatB0: 0, beatB1: 0, beatHi: 0, beatLo: 0 };
  // (What interpret() answers, written in place, and the options it hands judgeFlow.)
  const IT = { dir: '', sev: '', pattern: '', note: '', pi: 0, expected: false, out: false }, OPT_SWINGS = { swings: false }, OPT_STENT = { stent: true };
  function reading() {
    if (buf.length < 4) return null;
    const tNow = buf[buf.length - 1][0];
    if (tNow - buf[0][0] < SETTLE) return null;
    let sum = 0, n = 0, vmax = -Infinity, vmin = Infinity;
    // (Once a live change has settled for HOLD_AFTER, only what the settled model shows: the scale fits the same samples.)
    const from = heldTo != null && tNow - heldTo >= HOLD_AFTER ? Math.max(tNow - 3, heldTo) : tNow - 3;
    for (let i = buf.length - 1; i >= 0 && buf[i][0] >= from; i--) {
      const v = buf[i][1]; sum += v; n++;
      if (v > vmax) vmax = v; if (v < vmin) vmin = v;
    }
    // The record is the mean across the lumen; the scanner reads the peak of the spectrum (dopplerK)
    const k = dopplerK(EDGES[EI[/** @type {string} */ (probe)]]);
    const r = READ;
    // (On a stent, the extremes are the gated samples' own, each under its own narrowing, given back as the open stent's that times the window's
    // factor makes them: a fast sample from before a narrowing times the new jet's factor is a peak the stent never had.)
    if (gi >= 0) {
      facs.mean(buf, from, tNow, EFF); effOk = true;
      let gmax = -Infinity, gmin = Infinity;
      for (let i = buf.length - 1; i >= 0 && buf[i][0] >= from; i--) { const g = buf[i][1] * facs.at(buf[i][0], gi); if (g > gmax) gmax = g; if (g < gmin) gmin = g; }
      const e = EFF[gi] || 1; vmax = gmax / e; vmin = gmin / e;
    }
    r.mean = k * sum / n; r.vmax = vmax * k; r.vmin = vmin * k; r.vmaxMean = vmax; r.vminMean = vmin;
    // (the deepest reversal of the last breath's worth, CLASS_SPAN: a reversal that deepens with each breath is missed by a 3 s window, and the hepatic vein's word flickered)
    r.revMean = vmin;
    if (gi < 0) for (let i = buf.length - 1, lo = Math.max(tNow - CLASS_SPAN, heldTo ?? -Infinity); i >= 0 && buf[i][0] >= lo; i--) if (buf[i][1] < r.revMean) r.revMean = buf[i][1];
    const mb = medianBeat(from, tNow, sum / n); r.beatPi = mb.pi; r.beatB0 = mb.b0; r.beatB1 = mb.b1; r.beatHi = mb.hi * k; r.beatLo = mb.lo * k;
    return r;
  }
  // A vein's pulsatility within one beat, as a sonographer's calipers read it: of the whole beats inside [from, to] (a hair in from each
  // end, so the beat lies inside the calipers' window too, doppler-marks.js caliperWindow), the median one by its index, (max − min) / the
  // larger of |max| and |min| (doppler-marks.js pulsatility). The median, not the newest, so a breath's shallow beat does not swing it;
  // a real beat, not a mean, so the calipers can stand on it and read the same number (BEAT_PICK.b0, b1). −1 with no whole beat recorded
  // (a time lapse replays its template without phase, and the first second of a vessel has none).
  const BEAT_PICK = { pi: -1, b0: 0, b1: 0, hi: 0, lo: 0 }, BEAT_HI = new Float64Array(BEAT_MAX), BEAT_LO = new Float64Array(BEAT_MAX), BEAT_MEAN = new Float64Array(BEAT_MAX), BEAT_PIS = new Float64Array(BEAT_MAX), BEAT_B0 = new Float64Array(BEAT_MAX), BEAT_ORD = new Int32Array(BEAT_MAX);
  // (A portal vein's phasicity class is the median pulsatility of the whole beats of the last breath's worth of the record (6.5 s, never before the settled change), not of the one beat the
  // tiles' Max and Trough stand on, nor of the two or three a 3 s window holds: a vein near the cut read Phasic on one screen and Monophasic on another, B13. The calipers still stand
  // on a real beat, BEAT_PICK.b0 and b1.)
  const CLASS_SPAN = 6.5, BEAT_SORT = new Float64Array(BEAT_MAX);
  const windowPi = (/** @type {number} */ to, /** @type {number} */ nb0, /** @type {Float64Array} */ pis) => {
    const n = Math.min(beatN, BEAT_MAX), lo0 = Math.max(to - CLASS_SPAN, heldTo ?? -Infinity) + 0.05, hi1 = to - 0.05;
    let m = 0;
    for (let j = 1; j < n; j++) {
      const b0 = beatT[(beatN - n + j - 1) % BEAT_MAX], b1 = beatT[(beatN - n + j) % BEAT_MAX];
      if (b0 < lo0 || b1 > hi1 || !(b1 > b0)) continue;
      let hi = -Infinity, lo = Infinity;
      for (let i = buf.length - 1; i >= 0 && buf[i][0] >= b0; i--) { if (buf[i][0] > b1) continue; const v = buf[i][1]; if (v > hi) hi = v; if (v < lo) lo = v; }
      if (!(hi > -Infinity)) continue;
      const v = pulsatility(hi, lo); let k = m++;
      while (k > 0 && BEAT_SORT[k - 1] > v) { BEAT_SORT[k] = BEAT_SORT[k - 1]; k--; }
      BEAT_SORT[k] = v;
    }
    return m ? (m & 1 ? BEAT_SORT[m >> 1] : (BEAT_SORT[(m >> 1) - 1] + BEAT_SORT[m >> 1]) / 2) : pis[nb0];
  };
  function medianBeat(/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ level) {
    BEAT_PICK.pi = -1;
    const n = Math.min(beatN, BEAT_MAX), lo0 = from + 0.05, hi1 = to - 0.05;
    let nb = 0;
    for (let j = 1; j < n; j++) {
      const b0 = beatT[(beatN - n + j - 1) % BEAT_MAX], b1 = beatT[(beatN - n + j) % BEAT_MAX];
      if (b0 < lo0 || b1 > hi1 || !(b1 > b0)) continue;
      let hi = -Infinity, lo = Infinity, bs = 0, bn = 0;
      for (let i = buf.length - 1; i >= 0 && buf[i][0] >= b0; i--) { if (buf[i][0] > b1) continue; const v = buf[i][1]; if (v > hi) hi = v; if (v < lo) lo = v; bs += v; bn++; }
      if (!(hi > -Infinity)) continue;
      BEAT_MEAN[nb] = bs / bn;
      BEAT_PIS[nb] = pulsatility(hi, lo); BEAT_HI[nb] = hi; BEAT_LO[nb] = lo; BEAT_B0[nb] = b0; BEAT_ORD[nb] = j; nb++;
    }
    if (!nb) return BEAT_PICK;
    // (The typical beat: the one whose own mean lies nearest the window's mean, the level the Speed tile reads, so the Max and Trough of that beat stand
    // either side of the speed shown, the breath's high and low beats never read as the vessel's own: 36, 21 and a speed of 14 did not agree, 16 Nov 2026.)
    let pick = 0;
    for (let i = 1; i < nb; i++) if (Math.abs(BEAT_MEAN[i] - level) < Math.abs(BEAT_MEAN[pick] - level)) pick = i;
    BEAT_PICK.pi = windowPi(to, pick, BEAT_PIS); BEAT_PICK.b0 = BEAT_B0[pick]; BEAT_PICK.hi = BEAT_HI[pick]; BEAT_PICK.lo = BEAT_LO[pick];
    // (the beat's end: the next beat's start after b0)
    for (let j = 0; j < n; j++) { const t = beatT[(beatN - n + j) % BEAT_MAX]; if (t > BEAT_PICK.b0) { BEAT_PICK.b1 = t; break; } }
    return BEAT_PICK;
  }
  // (The probe's row, found again only when the probe changes.)
  let metaFor = /** @type {string | null} */ (null), metaRow = PROBES[0];
  const meta = () => {
    if (metaFor !== probe) { metaFor = probe; metaRow = PROBES[0]; for (let i = 0; i < PROBES.length; i++) if (PROBES[i].id === probe) { metaRow = PROBES[i]; break; } }
    return metaRow;
  };
  // The sample volume's length (mm): half the vessel's width, in its middle, as the figure's gate is drawn (dop-probe.js gateDims; the
  // Polish Ultrasound Society's setting, J Ultrason 2015, p. 214), within the 2–15 mm a scanner offers (Meola et al., J Vasc Access
  // 2021, p. 22). From the vessel's usual width (the trunk the probe sees for a lumped bundle), so it holds still while the vessel
  // swells and shrinks with the beat; a stent or collateral, which has none, reads its own.
  const svMm = () => {
    const e = EDGES[EI[/** @type {string} */ (probe)]], d = e?.vd || e?.d || frame?.D?.[EI[/** @type {string} */ (probe)]] || 0;
    return clamp(Math.round(d / 2), 2, 15);
  };
  // A stent's proximal, mid and distal velocities from the open stent's velocity v: the narrowed segment runs faster.
  // (A stent that has almost stopped reads 0 at every gate, as its tiles and its card do, flow-cuts.js stentStill; `unit` asks for the gates' factors, which are no reading.)
  // (Whether the stent sampled has stopped: the engine's own state, engine.js stentState .still, with its memory, which the vessel card, tiles and pictures
  // read; a stent the model keeps no state for (a drawn one), the same cut-off on the frame's flow.)
  const stentStopped = () => {
    const m = probe === 'TIPS' ? frame?.metrics?.tips : probe === 'DIPS' ? frame?.metrics?.dips : undefined;
    if (m !== undefined) return !!m?.still;
    return !!frame?.D && stentStill(frame.Qf ? frame.Qf[EI[/** @type {string} */ (probe)]] : frame.Q?.[EI[/** @type {string} */ (probe)]]);
  };
  const stentReads = (/** @type {number} */ v, unit = false) => {
    const r = stentReadsOf(env.params(), /** @type {string} */ (probe), v, STENT_OUT);   // (its narrowing, site and geometry: a long waist jets at every gate inside it)
    if (!unit && stentStopped()) { r[0] = 0; r[1] = 0; r[2] = 0; }
    return r;
  };
  // The gated segment of a stent, and how much faster it runs than the open stent (1 elsewhere, and on any other vessel).
  const isStentProbe = () => meta().kind === 'tips';
  const gateOf = () => stentGate(env.dopGate(), env.params(), probe);
  // Whose jet a gate reads: the stent's deliberate reduction (always mid stent) or its end stenosis (stent-geom.js gateKindsFromParams). Gates over the range that sit only on the reduction read as intended.
  const gateKinds = () => gateKindsFromParams(env.params(), /** @type {string} */ (probe), kindOf(EDGES[EI[/** @type {string} */ (probe)]]), GATE_KINDS);
  const reductionOnly = (/** @type {number[]} */ peaks, /** @type {number} */ hi) => reductionJet(peaks, gateKinds(), hi);
  const gateIndex = () => { const g = gateOf(); for (let i = 0; i < SEGS.length; i++) if (SEGS[i][0] === g) return i; return -1; };
  // (the window's own factor once there is a reading, gate-factors.js: the samples behind the open stent's mean were each read under their own narrowing)
  const gateFactor = () => (isStentProbe() ? (effOk && gi >= 0 ? EFF[gi] : stentReads(1, true)[gateIndex()]) || 1 : 1);
  // The three thirds as the tiles show them: the open stent's shown velocity times the window's factors (0 at every gate in a stent that has stopped).
  const shownReads = (/** @type {number} */ v) => { const r = stentReads(v); if (effOk && (r[0] || r[1] || r[2])) { r[0] = v * EFF[0]; r[1] = v * EFF[1]; r[2] = v * EFF[2]; } return r; };
  // +1 when the vessel's forward flow is drawn above the baseline, −1 when below
  const effInvert = () => invert;
  const pol = () => (!meta().away !== !effInvert() ? -1 : 1);

  // A vessel's usual range: with a TIPS or DIPS in, the main portal vein's is 30 cm/s and up (velNormal.js), so fast flow is not flagged; a stent's follows its
  // own open diameter (an 8 to 10 mm stent keeps 90 to 190 cm/s, velNormal.js stentNormal).
  const normalOf = (/** @type {Probe} */ p) => ((p.id === 'PV_TRUNK' || p.kind === 'tips') && frame?.D ? velNormal(EI[p.id], /** @type {VelFrame} */ (frame)) : null) || p.normal;
  // A stent is judged at its gate, as its reading, trace and tiles show it: a 90% narrowing's jet is flow, not an occlusion,
  // although the open stent around it barely moves (g, the gate's factor; open, the open stent's mean for its segment tiles).
  // (seen: the reading the strip shows, signed and at the stent's gate, and the open stent's velocity its segment tiles read from: a stent's
  // words are judged on the numbers beside them, so "Patent" never sits beside a 191, nor "High velocity" beside a 189.)
  const SEEN = { gated: NaN, open: NaN };
  /** @param {typeof READ} r0 @param {number} [g] @param {{ gated: number, open: number } | null} [seen] */
  function interpret(r0, g = 1, seen = null) {
    const p = meta(), normal = normalOf(p), open = Math.abs(r0.mean);
    let r = r0;
    let jetOk = false;   // (a stent's jet at its deliberate reduction: expected, never drawn out of range)
    if (g !== 1) { r = GATED; r.mean = r0.mean * g; r.vmax = r0.vmax * g; r.vmin = r0.vmin * g; r.vmaxMean = r0.vmaxMean * g; r.vminMean = r0.vminMean * g; r.revMean = r0.revMean * g; r.beatPi = r0.beatPi; r.beatHi = r0.beatHi * g; r.beatLo = r0.beatLo * g; }
    const a = Math.abs(r.mean);
    const swing = r.vmaxMean - r.vminMean;
    const big = Math.max(Math.abs(r.vmaxMean), Math.abs(r.vminMean));
    // (A portal vein's pulsatility is read within each beat when the record has the beats (beatPulsatility), as its index is defined;
    // across 3 s it took in the breath's swing too and a healthy vein read 0.48, near the 0.5 of severe pulsatility. 13 Nov 2026.)
    const pi = p.kind === 'portal' && r.beatPi >= 0 ? r.beatPi : big > 0.5 ? swing / big : 0;
    const reverses = r.vminMean < -1.5 && r.vmaxMean > 1.5;
    // (The cut-offs for no flow, stasis and slow flow are velNormal.js's judgeFlow, read the same here as in the figure's labels, the Details sentences and the summary tables.)
    OPT_SWINGS.swings = reverses;
    // (The speed judged is the one shown beside the words, the gauge's: with none shown yet, the 3 s mean.)
    const mj = seen && Number.isFinite(seen.gated) ? seen.gated : r.mean;
    const j = judgeFlow(mj, null, normal, OPT_SWINGS), js = p.kind === 'tips' ? judgeFlow(mj, null, normal, OPT_STENT) : j;
    let dir, sev, pattern, note;
    if (j.none && big < 2 && p.kind !== 'collateral') {
      dir = 'No flow'; sev = 'critical'; pattern = 'No signal';
      note = p.kind === 'tips' ? 'No flow in the stent: occluded.' : 'No detectable flow: thrombosis, or flow below the detection limit.';
    } else if (p.kind === 'portal') {
      // A stent draws the intrahepatic branches toward it: the left branch (and with a DIPS, which leaves the bifurcation,
      // the right too) runs back toward it, often slowly, so slow reversed flow there is still a direction, not stasis.
      // The right branch probe sits between the bifurcation and a TIPS, so it flows on toward the stent, hepatopetal.
      const stent = frame?.D ? (frame.D[EI.TIPS] > 0 ? 'TIPS' : frame.D[EI.DIPS] > 0 ? 'DIPS' : null) : null;
      const stentId = stent ?? '';   // (the notes are only read with a branch, which needs a stent)
      const branch = stent && (p.id === 'PVH_L' || p.id === 'PVH_R') ? p.id : null;
      const toStent = branch === 'PVH_R' && stent === 'TIPS' ? 1 : -1;
      if (branch && (toStent < 0 ? r.mean < -2 : r.mean > 2)) {
        dir = toStent < 0 ? 'Hepatofugal' : 'Hepatopetal'; sev = 'ok';
        pattern = pi > 0.5 ? 'Pulsatile' : pi > PORTAL_PHASIC_PI ? 'Phasic' : 'Monophasic';
        note = toStent < 0 ? NOTE_BACK[stentId] : 'Expected with a TIPS: the segment before the stent flows hepatopetal into it; beyond the stent the right branches are hepatofugal.';
        return say(dir, sev, pattern, note, pi, true);
      }
      if (!reverses && (j.none || j.stasis)) { dir = 'Stasis'; sev = 'danger'; }
      else if (reverses && Math.abs(r.mean) < swing * 0.35) { dir = 'To-and-fro'; sev = 'danger'; }
      else if (r.mean < 0) { dir = 'Hepatofugal'; sev = 'critical'; }
      else { dir = 'Hepatopetal'; sev = j.slow || j.fast ? 'caution' : 'ok'; }
      pattern = pi > 0.5 ? 'Pulsatile' : pi > PORTAL_PHASIC_PI ? 'Phasic' : 'Monophasic';
      note = dir === 'Hepatofugal' ? 'Hepatofugal flow: portal blood exits through portosystemic collaterals.'
        : dir === 'To-and-fro' ? 'Bidirectional flow each cycle, preceding flow reversal.'
        : dir === 'Stasis' ? 'Near-zero net flow: stasis predisposes to portal vein thrombosis.'
        : pattern === 'Pulsatile' ? 'A pulsatile portal vein suggests transmitted right heart pressure (heart failure, tricuspid regurgitation) or an arterioportal shunt.'
        : j.slow ? (stent ? NOTE_SLOW[stent] : 'Hepatopetal but slow: typical of portal hypertension.')
        : j.fast ? 'Hepatopetal but fast: above the usual range for this vein.'
        : pattern === 'Monophasic' ? 'Hepatopetal and continuous: a stiff liver, as in cirrhosis, damps the phasicity a healthy portal vein shows.'
        : 'Normal: hepatopetal with mild phasicity.';
      // Flow toward the liver in a branch that a working stent would reverse: the stent no longer draws it, as when it narrows.
      if (branch && dir === 'Hepatopetal') { sev = 'caution'; note = NOTE_NOT_EXPECTED[stentId]; }
    } else if (p.kind === 'hepatic') {
      dir = r.mean < 0 ? 'Reversed' : 'Toward the heart'; sev = r.mean < 0 ? 'danger' : 'ok';
      // A reversal over 15 cm/s and 0.4 of the forward peak is more than the a-wave: tricuspid regurgitation or a high atrium.
      const backflow = -r.revMean > 15 && -r.revMean > 0.4 * r.vmaxMean;
      pattern = backflow ? 'Large reversal' : r.revMean < -1 ? 'Triphasic' : pi > 0.3 ? 'Biphasic' : 'Monophasic';
      if (pattern === 'Monophasic') sev = sev === 'ok' ? 'caution' : sev;
      if (backflow) sev = 'danger';
      note = backflow ? 'A large retrograde wave toward the liver with each beat: tricuspid regurgitation or elevated right atrial pressure.'
        : pattern === 'Triphasic' ? 'Normal: the atrial a-wave briefly reverses flow each beat.'
        : pattern === 'Biphasic' ? 'Damped: the a-wave no longer reverses flow.'
        : 'Flat: reduced hepatic compliance (cirrhosis) or outflow resistance damps the cardiac waveform.';
    } else if (p.kind === 'artery') {
      dir = r.mean < 0 ? 'Reversed' : 'Antegrade'; sev = r.mean < 0 ? 'danger' : 'ok';
      const ri = arteryRI(r);
      pattern = RI_TEXT[Math.max(0, Math.min(100, Math.round(ri * 100)))];
      note = 'The hepatic artery buffers falling portal inflow by dilating (the hepatic arterial buffer response).';
    } else if (p.kind === 'tips') {
      // (Judged on the shown numbers when there are some: the strip's steady reading at the gate and the three segment tiles, each rounded as
      // it is printed. Without them (no reading shown yet), the 3 s mean, as before.)
      const shown = seen && Number.isFinite(seen.gated) && Number.isFinite(seen.open);
      const m = shown ? seen.gated : r.mean, jsS = shown ? judgeFlow(m, null, normal, OPT_STENT) : js;
      // (No flow is the stent's own state, the engine's (stentStopped), never the speed at one gate: the open stretch of a stent narrowed at one end runs at a
      // few cm/s while its jet runs at tens, play-test 17 Nov 2026, "No flow" beside a distal 23 cm/s. A stent with no state of its own: under 2 cm/s, as before.)
      const ms = probe === 'TIPS' ? frame?.metrics?.tips : probe === 'DIPS' ? frame?.metrics?.dips : undefined;
      const none = ms !== undefined ? stentStopped() : jsS.none;
      dir = none ? 'No flow' : m < 0 ? 'Reversed' : p.id === 'DIPS' ? 'Portal → IVC' : 'Portal → hepatic vein'; sev = none || m < 0 ? 'critical' : jsS.slow || jsS.fast ? 'caution' : 'ok';
      const sr = shownReads(shown ? seen.open : open);
      const jet = shown ? Math.max(Math.round(Math.abs(m)), Math.round(sr[0]), Math.round(sr[1]), Math.round(sr[2])) : Math.max(a, sr[0], sr[1], sr[2]);   // the fastest segment: a narrowing's jet
      const hiV = /** @type {number[]} */ (normal)[1];   // (the stent's ceiling: its probe's normal, from the one table of them, velNormal.js PROBE_NORMAL)
      // (A stent of 8 to 10 mm is read against the reported range. Another diameter has a band the app scaled, which no study validates: its words say where the reading sits
      // against that model band, and its tone stays neutral, never "Patent" or "High velocity", never amber.)
      const model = normal !== p.normal, redJet = !none && !jsS.slow && jet > hiV && reductionOnly(sr, hiV);
      pattern = none ? 'Occluded' : redJet ? 'Planned-narrowing jet' : model ? (jsS.slow ? (jet > hiV ? 'Below model range, jet' : 'Below model range') : jet > hiV ? 'Above model range' : 'In model range')
        : jsS.slow ? (jet > hiV ? 'Low velocity, jet' : 'Low velocity') : jet > hiV ? 'High velocity' : 'Patent';
      if ((model || redJet) && sev === 'caution') sev = 'ok';
      else if (sev === 'ok' && jet > hiV) sev = 'caution';
      jetOk = redJet;
      note = none ? 'No flow in the stent: occluded.' : redJet ? REDUCTION_NOTE
        : rangeNoteOf(p, /** @type {number[]} */ (normal), /** @type {number} */ (frame?.D?.[EI[p.id]]));
    } else if (p.kind === 'ivc') {
      dir = r.mean < 0 ? 'Reversed' : 'Toward the heart'; sev = r.mean < 0 ? 'danger' : 'ok';
      pattern = r.revMean < -1 ? 'Phasic, with reversal' : pi > 0.3 ? 'Phasic' : 'Continuous';
      note = 'The IVC follows the right atrium: respiratory and cardiac phasicity.';
    } else {
      dir = j.none ? 'No flow' : r.mean > 0 ? 'Portal → systemic' : 'Systemic → portal'; sev = j.none ? 'ok' : 'caution';
      // (A collateral with no flow reads "No flow · No signal", as a clotted vein does: Mohammad, 10 Nov 2026, the glued varix's card.)
      pattern = j.none ? 'No signal' : 'Open collateral';
      note = j.none ? 'This collateral carries no flow.' : 'Portal blood is bypassing the liver through this collateral.';
    }
    return judged(say(dir, sev, pattern, note, pi, jetOk), mj, normal, p);
  }
  const say = (/** @type {string} */ dir, /** @type {string} */ sev, /** @type {string} */ pattern, /** @type {string} */ note, /** @type {number} */ pi, /** @type {boolean} */ expected) =>
    { const o = IT; o.dir = dir; o.sev = sev; o.pattern = pattern; o.note = note; o.pi = pi; o.expected = expected; o.out = false; return o; };
  // (One judgment of the speed against the usual range, run on every verdict: the verdict's tone and words and the gauge's amber flag (`out`) all read it, so a speed flagged outside its
  // usual range is never called normal. A stent's deliberate reduction jet is expected and a stent of another diameter has a model band, neither is flagged, B13.)
  const judged = (/** @type {typeof IT} */ o, /** @type {number} */ m, /** @type {number[] | null} */ normal, /** @type {Probe} */ p) => {
    const low = !!normal && m < normal[0], high = !!normal && m > normal[1];
    o.out = !!normal && !o.expected && !(p.kind === 'tips' && normal !== p.normal) && (low || high);
    if (o.out) {
      if (o.sev === 'ok') o.sev = 'caution';
      if (/^Normal/.test(o.note)) o.note = `Speed is ${low ? 'below' : 'above'} the usual range for this vessel. ` + o.note.replace(/^Normal: ?(.)/, (_, c) => c.toUpperCase());
    }
    return o;
  };

  const HOLD_AFTER = SETTLE;   // s of the settled signal recorded before the scale fits it (and the reading reads only it)
  return {
    reading, interpret, meta, normalOf, svMm, stentReads, shownReads, stentStopped, gateOf, gateIndex, gateKinds, gateFactor, isStentProbe, pol, medianBeat, facs, EFF, SEEN, HOLD_AFTER, SETTLE,
    /** the record and state a reading reads (the record's array is kept by the caller and may grow between calls) */
    sync(/** @type {ReadState} */ s) { buf = s.buf; beatN = s.beatN; probe = s.probe; frame = s.frame; gi = s.gi; heldTo = s.heldTo; invert = !!s.invert; },
    get effOk() { return effOk; },
    beatT,
  };
}
