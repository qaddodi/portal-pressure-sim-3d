// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md): the kidney's day as the engine books it (metrics.kidney, hales kidney.js kidneyRead), in two views.
// Sodium: urine sodium split into the kidney's own and the diuretic's, against the urine sodium that keeps balance. Fluid: the day's water in and out, and the volume above dry weight
// split into plasma, interstitial and ascites. Pure here: the view of a frame's metrics, every word the pane prints, and the bars' shares.
import { fmt } from '../../charts/fmt.ts';
import { TILE } from '../../deck/kit/table-marks.js';
import { DIURETICS_PANE } from '../../../decks/lvp-albumin.ts';
import { MAP_BETA_CUT } from '../../../engine/hales/portal/kidney-cuts.js';

export type KidneyTab = 'blood' | 'sodium' | 'fluid';
/** A reading's place against its normal: 0 within, 1 above, -1 below (the number takes the caution ink and a chevron that points the way; Mohammad, 7 Dec 2026, round 12: "just (x-y) in
 *  parenthesis ... if it's higher or lower it changes color with a chevron up or down"). */
export type Dir = -1 | 0 | 1;
export interface Reading { n: string; unit: string; range: string; dir: Dir }
export const WORDS = {
  tabs: [['blood', 'Blood'], ['sodium', 'Sodium'], ['fluid', 'Fluid']] as const, tabsAria: 'Kidney view',
  // the Blood picture (round 14 mock 1)
  perf: 'Renal perfusion', artery: 'Renal artery', vein: 'Renal vein', perfStep: 'Perfusion', iap: 'Pressure on the kidney (IAP)', rbf: 'Renal blood flow', mmHg: 'mmHg', lMin: 'L/min',
  urineNa: 'Urine sodium', naUnit: 'mmol/day', balance: 'Balance', kidney: 'Kidney', diuretic: 'Diuretic', retained: 'Retained',
  fluid: 'Fluid balance', lUnit: 'L/day', inn: 'In', out: 'Out', urine: 'Urine', other: 'Insensible and stool',
  dry: 'Above dry weight', plasmaBar: 'Plasma', interstitial: 'Interstitial', ascites: 'Ascites',
  renin: 'Renin', reninUnit: '× normal', intake: 'Sodium intake', litres: 'L',
  diuretics: 'Diuretics', diureticsSub: DIURETICS_PANE.sub, diureticsTip: DIURETICS_PANE.tip,
  line: 'Isotonic: 140 mmol of sodium is 1 L.',
  // the Sodium picture (round 14 mock 3) and the Fluid flowsheet (mock 4)
  sweat: 'Sweat, stool', grams: 'g',
  // the Sodium picture (round 18 mock C2, 8 Dec 2026: "C2 do it"): the day's intake as one bar, cut by where it goes; his words for it: "factual, physician-oriented, and humanized"
  naIntake: 'Sodium intake', naDay: 'mmol a day', nonUrinary: 'Non-urinary', evenHead: 'Sodium balance is even', posHead: 'Positive sodium balance', negHead: 'Negative sodium balance',
  intakeBand: 'Intake, last 24 h', outputBand: 'Output, last 24 h', ml: 'mL', dietIso: 'Diet, as isotonic fluid', totalIn: 'Total intake', totalOut: 'Total output',
  urineRow: 'Urine', net: 'Net', whereBand: 'Where the extra sits',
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
  // round 14 (Mohammad's picks 3 and 4, 7 Dec 2026): the readings with their normal, the Sodium picture's grams, the flowsheet in mL
  unaR: Reading; reninR: Reading; dryR: Reading; netR: Reading; other: number; grams: string;
  inML: string; urineML: string; otherML: string; outML: string; dryParts: { name: string; v: number; n: string }[];
  /** The Blood view's readings (kidneyRead perf, perfMap, perfVein and rbf; the IAP the Ascites card shows), null before the disease clock has run a day. */
  blood: { art: Reading; vein: Reading; perf: Reading; iap: Reading; rbf: Reading } | null;
  /** The Sodium bar (round 18 C2): its headline and sentence, its parts (non-urinary, kidney, diuretic, retained) as [start, width] shares of the bar, and its foot line. */
  na: NaBar;
}
export type NaPart = 'other' | 'own' | 'diu' | 'kept';
export interface NaBar { head: string; sub: string; warm: boolean; foot: string; parts: Record<NaPart, { v: number; x: number; w: number }>; urine: { x: number; w: number } }

const signed = (x: number, d: number): string => { const s = fmt(Math.abs(x), d); return Number(s) === 0 ? fmt(0, d) : `${x < 0 ? '−' : '+'}${s}`; };

/** The view of a frame: `k` metrics.kidney, `ascitesML` metrics.ascites.volume (the Ascites card's litres, one source), `diuretics` the params' switch. null before the kidney starts. */
/** The normals of the Blood view (Mohammad's card "Drop the perfusion cut", 7 Dec 2026; docs/approved/kidney-card.md): the MAP the kidney reads, Baveno VIII 4.6 (kidney-cuts.js MAP_BETA_CUT);
 *  the renal vein, Bradley & Bradley, J Clin Invest 1947, Table I (nine healthy men, 2.9 to 7.9 mmHg); the IAP, WSACS 2013 (intra-abdominal hypertension at 12 or more). Renal perfusion and
 *  renal blood flow carry their numbers only. */
export const BLOOD_NORMAL = { mapMin: MAP_BETA_CUT, vein: [3, 8], iapMax: 12 } as const;
const within = (n: number, lo: number, hi: number): Dir => (n > hi ? 1 : n < lo ? -1 : 0);
function bloodOf(k: Record<string, number | null>, iap: number | null | undefined): KidneyView['blood'] {
  const perf = k.perf, map = k.perfMap, vein = k.perfVein;
  if (perf == null || map == null || vein == null || !Number.isFinite(perf)) return null;
  const a = Math.round(map), v = Math.round(vein), i = Number.isFinite(iap) ? Math.round(iap as number) : null, [vlo, vhi] = BLOOD_NORMAL.vein;
  return {
    art: { n: String(a), unit: WORDS.mmHg, range: `(≥${BLOOD_NORMAL.mapMin})`, dir: a < BLOOD_NORMAL.mapMin ? -1 : 0 },
    vein: { n: String(v), unit: WORDS.mmHg, range: `(${vlo}–${vhi})`, dir: within(v, vlo, vhi) },
    // (perfusion = artery less vein exactly, from the rounded two, so the three numbers agree on the card)
    perf: { n: String(a - v), unit: WORDS.mmHg, range: '', dir: 0 },
    iap: { n: i == null ? '–' : String(i), unit: WORDS.mmHg, range: `(<${BLOOD_NORMAL.iapMax})`, dir: i != null && i >= BLOOD_NORMAL.iapMax ? 1 : 0 },
    rbf: { n: k.rbf == null ? '–' : fmt(k.rbf, TILE.rbf.d), unit: WORDS.lMin, range: '', dir: 0 },
  };
}

export function kidneyView(k: Record<string, number> | null | undefined, ascitesML: number | null | undefined, diuretics: boolean, iap?: number | null): KidneyView | null {
  if (!k || !Number.isFinite(k.una)) return null;
  const own = Math.round(k.own), diu = Math.round(k.diu), need = Math.round(k.need), una = own + diu, retained = Math.max(0, need - una);
  const naLine = diu >= NAME_MIN
    ? `The diuretic accounts for ${Math.round((100 * diu) / Math.max(1, una))}%.`
    : retained >= NAME_MIN ? 'Without the diuretic, the kidney retains sodium.' : 'The kidney keeps balance on its own.';
  const asc = Number.isFinite(ascitesML) ? Math.max(0, (ascitesML as number) / 1000) : Math.max(0, k.ascites);
  const above = k.plasma + k.interstitial + k.ascites;
  const target = (n: number, t: number, tol: number): Dir => (n - t >= tol ? 1 : t - n >= tol ? -1 : 0);
  const mL = (L: number): number => Math.round(L * 100) * 10;   // the flowsheet's mL, to the nearest 10 (its last place)
  const netML = mL(k.inL) - mL(k.urineL) - mL(k.otherL), reninS = fmt(k.renin, 1), dryS = signed(above, 1);
  return {
    blood: bloodOf(k as Record<string, number | null>, iap),
    unaR: { n: String(una), unit: WORDS.naUnit, range: `(${need})`, dir: target(una, need, NAME_MIN) },
    reninR: { n: reninS, unit: WORDS.reninUnit, range: '(1)', dir: target(Number(reninS), 1, 0.05) },
    dryR: { n: dryS, unit: WORDS.litres, range: '(0)', dir: target(Number(fmt(above, 1)), 0, 0.05) },
    netR: { n: netML > 0 ? `+${netML}` : netML < 0 ? `−${-netML}` : '0', unit: WORDS.ml, range: '(0)', dir: target(netML, 0, 10) },
    other: Math.round(k.naIn - need), grams: fmt((k.naIn * 23) / 1000, 1),
    inML: String(mL(k.inL)), urineML: String(mL(k.urineL)), otherML: String(mL(k.otherL)), outML: String(mL(k.urineL) + mL(k.otherL)),
    dryParts: ([[WORDS.plasmaBar, k.plasma], [WORDS.interstitial, k.interstitial], [WORDS.ascites, k.ascites]] as [string, number][])
      .map(([name, v]) => ({ name, v: Math.max(0, v), n: signed(v, 1) })),
    una: String(una), own, diu, need, retained, naIn: String(Math.round(k.naIn)),
    ownWord: `${WORDS.kidney} ${own}`, diuWord: diu >= NAME_MIN ? `${WORDS.diuretic} ${diu}` : null, retainedWord: retained >= NAME_MIN ? `${WORDS.retained} ${retained}` : null,
    balanceWord: `${WORDS.balance} ${need}`, naLine,
    net: signed(k.netL, 2), inL: k.inL, urineL: k.urineL, otherL: k.otherL,
    inWord: fmt(k.inL, 2), outWord: fmt(k.urineL + k.otherL, 2), urineWord: `${WORDS.urine} ${fmt(k.urineL, 2)}`, otherWord: `${WORDS.other} ${fmt(k.otherL, 2)}`,
    plasma: Math.max(0, k.plasma), interstitial: Math.max(0, k.interstitial), ascitesAbove: Math.max(0, k.ascites), dry: signed(above, 1),
    renin: fmt(k.renin, 1), plasmaFig: signed(k.plasma, 1), interFig: signed(k.interstitial, 1), ascitesFig: fmt(asc, 1),
    diuretics, na: naBar(Math.round(k.naIn), Math.round(k.naIn - need), own, diu, need, asc),
  };
}

/** The Sodium bar (Mohammad's pick C2, round 18, 8 Dec 2026): one bar is the day's sodium intake, cut by where it goes: non-urinary (sweat, stool), the kidney's own urine sodium, the
 *  diuretic's, and what is retained (the rest of the bar). The headline names the balance against the urine sodium target (intake less non-urinary), the patient's own. The bar is the intake
 *  long, or longer when the urine carries more than the target (a negative balance). Retained sodium holds its isotonic water, 140 mmol a litre, said as ascites (the card's simplification). */
export function naBar(naIn: number, other: number, own: number, diu: number, need: number, ascL: number): NaBar {
  const una = own + diu, kept = Math.max(0, need - una), over = Math.max(0, una - need), S = Math.max(1, naIn, other + una);
  const parts = {} as NaBar['parts']; let at = 0;
  for (const [id, v] of [['other', other], ['own', own], ['diu', diu], ['kept', kept]] as [NaPart, number][]) { parts[id] = { v, x: at / S, w: Math.max(0, v) / S }; at += Math.max(0, v); }
  const L = (n: number): string => fmt(n / 140, 1);
  const urine = { x: other / S, w: una / S }, against = `Urine sodium ${una} against a target of ${need}`;
  if (kept >= NAME_MIN) return { head: WORDS.posHead, sub: `${against}: ${kept} retained.`, warm: true, foot: `+${L(kept)} L a day into ascites`, parts, urine };
  if (over >= NAME_MIN) return { head: WORDS.negHead, sub: `${against}: ${over} above it.`, warm: false, foot: `−${L(over)} L a day from ascites`, parts, urine };
  const sub = diu >= NAME_MIN ? `Urine sodium meets its target; the diuretic adds ${diu} of it.` : 'Urine sodium meets its target on the kidney alone.';
  return { head: WORDS.evenHead, sub, warm: false, foot: `Ascites ${fmt(ascL, 1)} L, steady`, parts, urine };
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
