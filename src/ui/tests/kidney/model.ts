// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md): the kidney's day as the engine books it (metrics.kidney, hales kidney.js kidneyRead), in two views.
// Sodium: urine sodium split into the kidney's own and the diuretic's, against the urine sodium that keeps balance. Fluid: the day's water in and out, and the volume above dry weight
// split into plasma, interstitial and ascites. Pure here: the view of a frame's metrics, every word the pane prints, and the bars' shares.
import { fmt } from '../../charts/fmt.ts';
import { DIURETICS_PANE } from '../../../decks/lvp-albumin.ts';

export type KidneyTab = 'sodium' | 'fluid';
export const WORDS = {
  tabs: [['sodium', 'Sodium'], ['fluid', 'Fluid']] as const, tabsAria: 'Kidney view',
  urineNa: 'Urine sodium', naUnit: 'mmol/day', balance: 'Balance', kidney: 'Kidney', diuretic: 'Diuretic', retained: 'Retained',
  fluid: 'Fluid balance', lUnit: 'L/day', inn: 'In', out: 'Out', urine: 'Urine', other: 'Insensible and stool',
  dry: 'Above dry weight', plasmaBar: 'Plasma', interstitial: 'Interstitial', ascites: 'Ascites',
  renin: 'Renin', reninUnit: '× normal', plasma: 'Plasma volume', intake: 'Sodium intake', litres: 'L',
  diuretics: 'Diuretics', diureticsSub: DIURETICS_PANE.sub, diureticsTip: DIURETICS_PANE.tip,
  line: 'Isotonic fluid; no free water, GFR or creatinine.',
  waiting: 'The model is not running yet.',
} as const;

/** The scale of the sodium bar, mmol/day, and of the water bars, L/day: the diet (and so the balance line) sits at the same place in every patient. */
export const NA_SCALE = 100, L_SCALE = 0.7;
/** Retained (or the diuretic's share) smaller than this is not named: the bars already say it (the settled treated patient is within a mmol of balance). */
const NAME_MIN = 3;

export interface KidneyView {
  // the sodium view
  una: string; own: number; diu: number; need: number; retained: number; naIn: string;
  ownWord: string; diuWord: string | null; retainedWord: string | null; balanceWord: string; naLine: string;
  // the fluid view
  net: string; inL: number; urineL: number; otherL: number; inWord: string; outWord: string; urineWord: string; otherWord: string;
  plasma: number; interstitial: number; ascitesAbove: number; dry: string;
  // the figures
  renin: string; plasmaFig: string; interFig: string; ascitesFig: string;
  diuretics: boolean;
}

const signed = (x: number, d: number): string => { const s = fmt(Math.abs(x), d); return Number(s) === 0 ? fmt(0, d) : `${x < 0 ? '−' : '+'}${s}`; };

/** The view of a frame: `k` metrics.kidney, `ascitesML` metrics.ascites.volume (the Ascites card's litres, one source), `diuretics` the params' switch. null before the kidney starts. */
export function kidneyView(k: Record<string, number> | null | undefined, ascitesML: number | null | undefined, diuretics: boolean): KidneyView | null {
  if (!k || !Number.isFinite(k.una)) return null;
  const own = Math.round(k.own), diu = Math.round(k.diu), need = Math.round(k.need), una = own + diu, retained = Math.max(0, need - una);
  const naLine = diu >= NAME_MIN
    ? `The diuretic accounts for ${Math.round((100 * diu) / Math.max(1, una))}%.`
    : retained >= NAME_MIN ? 'Without the diuretic, the kidney retains sodium.' : 'The kidney keeps balance on its own.';
  const asc = Number.isFinite(ascitesML) ? Math.max(0, (ascitesML as number) / 1000) : Math.max(0, k.ascites);
  const above = k.plasma + k.interstitial + k.ascites;
  return {
    una: String(una), own, diu, need, retained, naIn: String(Math.round(k.naIn)),
    ownWord: `${WORDS.kidney} ${own}`, diuWord: diu >= NAME_MIN ? `${WORDS.diuretic} ${diu}` : null, retainedWord: retained >= NAME_MIN ? `${WORDS.retained} ${retained}` : null,
    balanceWord: `${WORDS.balance} ${need}`, naLine,
    net: signed(k.netL, 2), inL: k.inL, urineL: k.urineL, otherL: k.otherL,
    inWord: fmt(k.inL, 2), outWord: fmt(k.urineL + k.otherL, 2), urineWord: `${WORDS.urine} ${fmt(k.urineL, 2)}`, otherWord: `${WORDS.other} ${fmt(k.otherL, 2)}`,
    plasma: Math.max(0, k.plasma), interstitial: Math.max(0, k.interstitial), ascitesAbove: Math.max(0, k.ascites), dry: signed(above, 1),
    renin: fmt(k.renin, 1), plasmaFig: signed(k.plasma, 1), interFig: signed(k.interstitial, 1), ascitesFig: fmt(asc, 1),
    diuretics,
  };
}

/** The shares (0 to 1) of a bar `scale` long: each part's start and width, never past the bar's end. */
export function barParts(parts: readonly number[], scale: number): { x: number; w: number }[] {
  let at = 0;
  return parts.map((v) => { const x = Math.min(1, at / scale), w = Math.max(0, Math.min(1 - x, Math.max(0, v) / scale)); at += Math.max(0, v); return { x, w }; });
}
/** The split of the volume above dry weight (0 to 1 each), or null when there is none to split. */
export function dryParts(v: KidneyView): { x: number; w: number }[] | null {
  const tot = v.plasma + v.interstitial + v.ascitesAbove;
  return tot > 0.05 ? barParts([v.plasma, v.interstitial, v.ascitesAbove], tot) : null;
}
