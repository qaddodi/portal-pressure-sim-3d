// Copied from the 2D app at b3058ef3 (ir-tips.js, its pure parts). Kept here since 28 Nov 2026: edit this file directly.
import { STENT_RANGE as RANGE } from '../../../deck/from2d/table-marks.js';
import { stentBand, gateKindsOf, reductionJet, lumenShown } from '../../../../engine/hales/portal/stent-geom.js';
/** The stents the Tests view reads, in the order it names them: the TIPS, then the DIPS. (A drawn stent has no metrics yet: plan §8.) */
export const stentIds = (p, out = []) => { out.length = 0; if (p?.tips?.on) out.push('TIPS'); if (p?.dips?.on) out.push('DIPS'); return out; };
/** The Doppler card's own range for an 8 to 10 mm stent's peak velocity, cm/s (doppler.js, topology.js: 90 to 190; one copy, table-marks.js). */
export const STENT_RANGE = RANGE;
const PEAK_BAND = [0, 0];   // alloc-rare: made once (peakBand's range for a stent of another diameter, read at once)
/** The range for this stent's own diameter (stent-geom.js stentBand: the reference range for 8 to 10 mm, scaled and provisional for another). */
export const peakBand = (st) => stentBand(st?.d, STENT_RANGE, PEAK_BAND);
/** Whether the gates over `hi` read only the deliberate reduction's jet (stent-geom.js reductionJet): then the tile says so, in the neutral tone, not Out of range. */
export const reductionJetIn = (st, hi) => !!st?.peaks && st.red > 0.004 && reductionJet(st.peaks, gateKindsOf(st.end, st.red, st.site, JET_KINDS), hi);
const JET_KINDS = [null, null, null];   // alloc-rare: made once (read at once)
const mm = (x) => String(Math.round(x * 10) / 10);
/** The line under the chip: the stent's width, then each of its two narrowings as the editor names them (the waist mid stent, the stenosis at its
 *  end: stent-geom.js), or "open". A record with no split (before 17 Nov 2026) names its narrowest lumen. */
export const stentLine = (st) => {
  if (!st) return 'No stent';
  if (st.red == null && st.end == null) return st.s > 0.0005 ? `${mm(st.d)} mm, narrowed to ${mm(st.dWaist)} mm` : `${mm(st.d)} mm, open`;
  const w = st.red > 0.0005 ? `waist ${mm(lumenShown(st.d * (1 - st.red)))} mm over ${mm(st.geom?.waist ?? 1)} cm` : '';
  const e = st.end > 0.0005 ? `${st.site === 'proximal' ? 'proximal' : 'distal'} stenosis to ${mm(st.d * (1 - st.end))} mm` : '';
  return `${mm(st.d)} mm, ${w && e ? `${w}, ${e}` : w || e || 'open'}`;
};

export const NO_STENT_WHY = 'There is no TIPS or DIPS in this patient. Place one from Treat, and this view fills in.';
const PPG_TITLE = 'PPG = portal vein pressure − IVC pressure, read through the stent. After a TIPS it is the gradient to read. 12 mmHg is the reference line, not a target for this patient; the aim is set by the clinical goal.';
/** The one line of numbers (17 Nov 2026, the approved mock: no tiles): the PPG, the stent's own drop, its flow. `hide`: the readout set that hides it in Explore. */
export const KEYS = [
  { id: 'ppg', k: 'PPG', u: 'mmHg', d: 1, hide: 'pv', title: PPG_TITLE, v: (m) => m.ppg },
  { id: 'dp', k: 'Across stent', u: 'mmHg', d: 1, hide: 'model', title: 'The pressure drop from the stent\'s portal end to the cava. It is smaller than the PPG: the rest is outside the stent.', v: (m, st) => st?.dp ?? null },
  { id: 'flow', k: 'Flow', u: 'L/min', d: 1, hide: 'model', title: 'The flow through the stent, from the portal side to the hepatic vein.', v: (m, st) => st?.flow ?? null },
];
/** The views behind the title's menu: the stent itself, then the two that answer another question. */
export const SUBS = [['inside', 'Inside the stent'], ['curves', 'Tube vs patient'], ['compare', 'Compare']];
