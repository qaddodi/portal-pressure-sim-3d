// The words under a history's name, from the model's state today (Now, taken from the engine by the generator): "TIPS 8 mm, PPG 9.9, no carvedilol". Pure.
import { HVPG_CUTS } from '../../engine/hales/portal/pressure-cuts.js';
import { PSG, psgAtTarget, psgSev } from '../../engine/hv-flag.ts';
import type { Now, Seg } from './types.ts';

/** The standing cut-off (engine pressure-cuts: HVPG red 10) is the row's colour: only a gradient over the red line is coloured here, as the tiles do. The PPG has no red line before a stent
 *  (its 12 is the post-TIPS target only: ruling Q11, 3 Dec 2026), so its piece is never coloured; across a stent it is the PSG, on its target. */
const HVPG_RED: number = HVPG_CUTS.red;
const one = (v: number): string => v.toFixed(1);
const lower = (s: string): string => s.replace(/^\S+/, (w) => (/^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w));

/** "on carvedilol, anticoagulation" for the treatments that are medicines; nothing when there are none. */
export const medsWords = (meds: readonly string[]): string => (meds.length ? `on ${meds.map(lower).join(' and ')}` : '');

/** The gradient over the red line says so; across a stent it is the PSG, and only a gradient not under its target says so ("over 12": a phone's row is one line). */
const ppgSeg = (v: number): Seg => ({ text: `PPG ${one(v)}` });
// (the row's approved word for a gradient over 12 is "high" in the danger ink, as the HVPG's (docs/approved/histories.md); its rating is the PSG's one rating, psgSev)
const psgSeg = (v: number): Seg => (psgAtTarget(v) ? { text: `${PSG.short} ${one(v)}` } : { text: `${PSG.short} ${one(v)} · high`, tone: psgSev(v) });

/** The pieces of the second line, in the course's order; each piece is its words, and a gradient over the red line says so. */
export function stateOf(now: Now, order: readonly ('tips' | 'hvpg' | 'ppg' | 'meds' | 'ascites' | 'clot')[]): Seg[] {
  const out: Seg[] = [];
  for (const k of order) {
    if (k === 'tips') { if (now.tipsMm != null) out.push({ text: `TIPS ${now.tipsMm} mm` }); }
    // (a stent is in: no HVPG is written beside it, the gradient across the stent is, against its target: hv-flag.ts PSG, F-17)
    else if (k === 'hvpg') { if (now.tipsMm == null) out.push(now.hvpg >= HVPG_RED ? { text: `HVPG ${one(now.hvpg)} · high`, tone: 'danger' } : { text: `HVPG ${one(now.hvpg)}` }); }
    else if (k === 'ppg') out.push(now.tipsMm != null ? psgSeg(now.ppg) : ppgSeg(now.ppg));
    else if (k === 'meds') { const w = medsWords(now.meds); if (w) out.push({ text: w }); }
    else if (k === 'ascites') out.push({ text: now.ascitesL < 0.15 ? 'no ascites' : `ascites ${one(now.ascitesL)} L` });
    else if (k === 'clot') { if (now.clot != null) out.push({ text: now.clot < 0.02 ? 'Vein open' : `Clot ${Math.round(now.clot * 100)}% left` }); }
  }
  return out;
}
/** The segments as one line ("TIPS 8 mm, PPG 9.9, on carvedilol"), for a screen reader and the search. */
export const stateLine = (s: readonly Seg[]): string => s.map((x) => x.text).join(', ');
/** "4 months in": whole months, at least one; under two months it is counted in weeks. */
export const lengthWords = (days: number): string => (days < 60 ? `${Math.max(1, Math.round(days / 7))} weeks in` : `${Math.round(days / 30.4)} months in`);
