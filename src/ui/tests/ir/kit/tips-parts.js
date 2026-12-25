// @ts-check
import { lumenShown } from '../../../../engine/hales/portal/stent-geom.js';
import { PSG } from '../../../../engine/hv-flag.ts';
/** The stents the Tests view reads, in the order it names them: the TIPS, then the DIPS. (A drawn stent has no metrics yet: plan §8.) */
export const stentIds = (/** @type {{ tips?: { on?: boolean }, dips?: { on?: boolean } } | null | undefined} */ p,
  out = /** @type {string[]} */ ([])) => { out.length = 0; if (p?.tips?.on) out.push('TIPS'); if (p?.dips?.on) out.push('DIPS'); return out; };
const mm = (/** @type {number} */ x) => String(Math.round(x * 10) / 10);
/** The line under the chip: the stent's width, then each of its two narrowings as the editor names them (the waist mid stent, the stenosis at its
 *  end: stent-geom.js), or "open". A record with no split (before 17 Nov 2026) names its narrowest lumen. */
export const stentLine = (/** @type {import('./parts-types').StentRead | null | undefined} */ st) => {
  if (!st) return 'No stent';
  if (st.red == null && st.end == null) return st.s > 0.0005 ? `${mm(st.d)} mm, narrowed to ${mm(st.dWaist)} mm` : `${mm(st.d)} mm, open`;
  const w = st.red > 0.0005 ? `waist ${mm(lumenShown(st.d * (1 - st.red)))} mm over ${mm(st.geom?.waist ?? 1)} cm` : '';
  const e = st.end > 0.0005 ? `${st.site === 'proximal' ? 'proximal' : 'distal'} stenosis to ${mm(st.d * (1 - st.end))} mm` : '';
  return `${mm(st.d)} mm, ${w && e ? `${w}, ${e}` : w || e || 'open'}`;
};

export const NO_STENT_WHY = 'There is no TIPS or DIPS in this patient. Place one from Treat, and this view fills in.';
/** @typedef {{ id: string, k: string, u: string, d: number, hide: string, title: string, v(m: PpgRead, st: StentRead | null | undefined): number | null | undefined }} Key */
/** @typedef {import('./parts-types').StentRead} StentRead */

/** @typedef {import('./parts-types').PpgRead} PpgRead */
const PSG_TITLE = 'PSG = portal vein pressure − IVC pressure, read through the stent. After a TIPS it is the gradient to read. 12 mmHg is the reference line, not a target for this patient; the aim is set by the clinical goal.';
/** The one line of numbers (17 Nov 2026, the approved mock: no tiles): the PSG, the stent's own drop, its flow. `hide`: the readout set that hides it in Explore. */
export const KEYS = /** @type {Key[]} */ ([
  { id: 'ppg', k: PSG.short, u: 'mmHg', d: 1, hide: 'pv', title: PSG_TITLE, v: (m) => m.ppg },
  { id: 'dp', k: 'Across stent', u: 'mmHg', d: 1, hide: 'model', title: 'The pressure drop from the stent\'s portal end to the cava. It is smaller than the PSG: the rest is outside the stent.', v: (m, st) => st?.dp ?? null },
  { id: 'flow', k: 'Flow', u: 'L/min', d: 1, hide: 'model', title: 'The flow through the stent, from the portal side to the hepatic vein.', v: (m, st) => st?.flow ?? null },
]);
/** The views behind the title's menu: the stent itself, then the two that answer another question. */
export const SUBS = [['inside', 'Inside the stent'], ['curves', 'Tube vs patient'], ['compare', 'Compare']];
