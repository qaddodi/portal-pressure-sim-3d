// Tests > Ascites (2D instruments.js createAbdomen; the one instrument layout, docs/approved/instrument-layout.md): the fluid as a belly that fills, the abdominal pressure and the tap's three numbers
// (SAAG, fluid protein, fluid albumin) as figure rows, and what the learner changes: serum albumin, diuretics, and paracentesis (litres, albumin, Drain). Pure here: the view of a frame and the belly's fill.
import { fmt, fmtG } from '../../charts/fmt.ts';
import { SAAG_PORTAL } from '../../../engine/hales/portal/ascites-cuts.js';
import { SEV, GRADE, GRADE_TIP, IAP_MAX, iapSev, IAP_WORD, IAP_SAY, r1 } from '../copied/abdomen-slice.copied.js';
import type { M } from '../frame.ts';
import { ALBUMIN_PER_L, DIURETICS_PANE, LVP_OVER_L, PER_L_TEXT, litres1, lvpAlbuminText } from '../../../decks/lvp-albumin.ts';

export const FLUID_MIN_ML = 150;   // (below this there is nothing to tap: 2D `a.volume > 150`)
export { IAP_MAX, IAP_SAY, IAP_WORD, GRADE, GRADE_TIP };

/** The 2D labels and tips this pane writes that are not tables (instruments.js createAbdomen). tests/b11-abdomen.test.ts checks each against the 2D source when it is at hand. */
export const WORDS = {
  drain: 'Drain', noAscites: 'No ascites', albumin: 'Albumin', optional: 'Optional', advised: 'Advised',
  serumAlbumin: 'Serum albumin', diuretics: 'Diuretics', diureticsSub: DIURETICS_PANE.sub,
  diureticsTip: DIURETICS_PANE.tip,
  iapKey: 'Intra-abdominal pressure', iap: 'IAP', iapTip: '≥12 mmHg: intra-abdominal hypertension · ≥20 mmHg: abdominal compartment syndrome',
  paracentesis: 'Paracentesis', volume: 'Volume to drain', volumeToDrain: 'Volume to drain, liters', decrease: 'Decrease volume to drain', increase: 'Increase volume to drain',
  tiles: ['SAAG', 'Fluid protein', 'Fluid albumin'], unit: 'g/dL', none: 'No ascites to sample', little: 'Too little ascites to sample',
} as const;
// (the 2D card gives one dose, the rule's high end, ALBUMIN_PER_L[1]; the cut-off and the grams are the shared rule's, decks/lvp-albumin.ts)
const HI = ALBUMIN_PER_L[1];
export const albuminTip = (L: number, warn: boolean): string => (warn
  ? `For >${LVP_OVER_L} L, give albumin (${Math.round(L * HI)} g, ${HI} g per liter of ascites removed) to prevent post-paracentesis circulatory dysfunction.`
  : `Albumin ${HI} g per liter of ascites removed: advised for >${LVP_OVER_L} L, optional for ≤${LVP_OVER_L} L.`);
const IAP_RESERVE_L = 20;
/** What a slide's paracentesis has taken off so far, in words (Ascites 13): the litres removed, and the albumin to give. Baveno VIII: 6 to 8 g per liter removed when more than 5 L is removed; under that it is optional. */
export const tapWords = (removedL: number): { removed: string; dose: string } => {
  const r = litres1(removedL), g = lvpAlbuminText(r);
  return { removed: `${fmt(r, 1)} L removed`, dose: g ? `Albumin ${g} (${PER_L_TEXT} per liter)` : `Albumin optional under ${LVP_OVER_L} L` };
};
/** The longest and the shortest the two lines of a slide's paracentesis can read (nothing taken off, the most the belly holds): the lines' box holds the tallest and widest of them from the first frame, so the card never grows as the litres go. */
/** The most the belly held since the paracentesis began (Ascites 13: "7.7 L removed" under words that say the LVP drains the whole 5.9 L, capture 84496815). The count starts WHEN the procedure does (`began`: the render
 *  its name first stands in the card): the pane is kept from the slide before (Tense ascites, a 120-day lapse whose belly the clock was still filling), and a peak that lived on from that slide was counted as litres taken off.
 *  `prev` is the peak so far, `litres` the belly now (NaN: no reading). Pure; tests/abdomen-tap-peak.test.ts. */
export const tapPeak = (prev: number, litres: number, began: boolean): number => (Number.isFinite(litres) ? (began ? litres : Math.max(prev, litres)) : prev);

/** The litres a slide's paracentesis takes off in the model: the belly of the state before the slide less the slide's own (the very two states its run morphs between,
 *  ui/deck/procs-link.ts snapsOfSlide), in liters; 0 while either is unknown. Pure. */
export const tapDrainL = (beforeML: unknown, ownML: unknown): number =>
  (typeof beforeML === 'number' && typeof ownML === 'number' && Number.isFinite(beforeML - ownML) ? Math.max(0, (beforeML - ownML) / 1000) : 0);

/** The litres taken off as the card counts them: the belly's fall since the procedure began, never more than the model's drained volume (`drainL`, tapDrainL),
 *  and the whole of it once the procedure is done, so the count, the dose beside it and the slide's words are one number
 *  (capture 2274649a, Albumin 3: "0.8 L removed" after an LVP of 5.1 L). `drainL` 0 (unknown): the fall alone. Pure. */
export const tapRemoved = (fall: number, drainL: number, done: boolean): number => (drainL > 0 ? (done ? drainL : Math.min(drainL, Math.max(0, fall))) : Math.max(0, fall));

export const TAP_RESERVE: readonly { removed: string; dose: string }[] = [tapWords(0), tapWords(IAP_RESERVE_L)];
export const albuminText = (L: number, on: boolean): string => (on ? `${Math.round(L * HI)} g` : L > LVP_OVER_L ? WORDS.advised : WORDS.optional);
/** The Albumin row's small line (the layout's settings row: "40 g · optional for ≤5 L"): the grams when it is on, and whether the rule advises it for these litres. */
export const albuminLine = (L: number, on: boolean): string => {
  const rule = L > LVP_OVER_L ? `advised for >${LVP_OVER_L} L` : `optional for ≤${LVP_OVER_L} L`;
  return on ? `${Math.round(L * HI)} g · ${rule}` : `${rule[0]!.toUpperCase()}${rule.slice(1)}`;
};

export interface AbView {
  num: string; grade: string; gradeTip: string; sev: string; trend: string; rate: string; rateDir: 'up' | 'down' | 'steady';
  iap: number; iapNum: string; iapV: string; iapWord: string; iapRate: string; iapSev: string;
  tapped: boolean; saag: string; protein: string; albumin: string; tipSaag: string | null; why: string;
  fluid: boolean; fill: number; serum: number | null; diuretics: boolean;
}

/** Under this much fluid the belly has just been tapped (or has none): the model's instant balance there is the first minutes of a refill
 *  (2,700 mL/day an hour after a tap, about 350 mL/day over the 14 days that follow), a rate no patient has, so the card prints none
 *  (owner, 27 Nov 2026, C15; tests/abdomen-refill-rate.test.ts). The 14-day average needs the engine: reports/ext-review-3531bdfa/FINDINGS.md C15. */
export const REFILL_HIDE_L = 0.5;
/** The daily balance in words; nothing while the pool is under REFILL_HIDE_L (`litres`), where the instant rate is a transient. */
export const rateText = (b: number | null, litres: number): string => (b == null || !(litres >= REFILL_HIDE_L) ? '' : b === 0 ? 'Steady' : `${fmtG(Math.abs(b), 0)} mL/day`);

/** The tap's numbers, one source: the belly card's SAAG (serum albumin less the fluid's, each to a tenth as printed) and fluid protein, which the SAAG plane card plots
 *  (the abdomen picture) as it plots nothing of its own. `tapped`: there is fluid to sample. The model's frame and a fingerprint (aalb, salb) hold the same four numbers. */
function tapOf(volume: number, fluidAlbumin: number, serumAlbumin: number | null | undefined, totalProtein: number): { tapped: boolean; volume: number; saag: number; tp: number } {
  return { tapped: volume > FLUID_MIN_ML, volume, saag: r1(r1(serumAlbumin) - r1(fluidAlbumin)), tp: totalProtein };
}
function tapNumbers(m: unknown, params: unknown): ReturnType<typeof tapOf> | null {
  const a = (m as { ascites?: { volume: number; albumin: number; totalProtein: number } } | null)?.ascites;
  return a ? tapOf(a.volume, a.albumin, (params as { albumin?: number } | null)?.albumin, a.totalProtein) : null;
}

/** The pane's readings from a frame's metrics and the patient's settings (2D createAbdomen update). `rate` is the held balance (balance-hold.js), or null before one.
 *  `course`: the balance in mL a day a playing case says for its day (case/rate.ts, from the course's days); it stands in for the live rate in the line and the words under the litres, so the
 *  card reads the same on every device and at every moment of a stop. */
export function abView(m: M, params: M, held: number | null, course: number | null = null): AbView | null {
  const a = m?.ascites;
  if (!a) return null;
  const tapped = a.volume > FLUID_MIN_ML;
  const r = course ?? a.ratePerDay, trend = Math.abs(r) < (course != null ? 50 : 20) ? 'steady' : r > 0 ? 'building up' : 'resolving';
  const rk = Number.isFinite(r) ? Math.round(r) : r;
  const sev = iapSev(a.iap), p = params ?? {};
  const saag = tapNumbers(m, params)!.saag;
  const b = course != null ? Math.round(course / 100) * 100 || 0 : held;
  const iapN = Math.max(0, Math.round(a.iap) || 0);
  return {
    num: fmt(a.volume / 1000, 1), grade: a.grade === 0 ? 'No free fluid' : 'Ascites', gradeTip: '',   /* (the volume alone: a clinical grade needs an examination or an ultrasound, which a gauge has not done; reviewer, 24 Nov 2026) */ sev: (SEV as string[])[a.grade] || 'danger',
    trend: `${r > 0 ? '+' : ''}${fmt(rk, 0)} mL a day · ${trend}`,
    rate: rateText(b, a.volume / 1000), rateDir: b == null || b === 0 || !(a.volume / 1000 >= REFILL_HIDE_L) ? 'steady' : b > 0 ? 'up' : 'down',
    iap: a.iap, iapNum: `${fmt(iapN, 0)} mmHg`, iapWord: (IAP_SAY as string[])[a.iap >= 20 ? 2 : a.iap >= 12 ? 1 : 0]!, iapSev: sev,
    iapV: fmt(iapN, 0), iapRate: sev === 'ok' ? '' : (IAP_WORD as Record<string, string>)[sev]!,
    tapped, saag: tapped ? fmt(saag, 1) : '—', protein: tapped ? fmt(a.totalProtein, 1) : '—', albumin: tapped ? fmt(a.albumin, 1) : '—',
    tipSaag: tapped ? `SAAG ${fmt(r1(p.albumin), 1)} − ${fmt(r1(a.albumin), 1)} = ${fmt(saag, 1)} g/dL. SAAG ≥${SAAG_PORTAL} g/dL indicates portal hypertension.` : null,
    why: a.volume < 1 ? WORDS.none : WORDS.little,
    fluid: tapped, fill: Math.round(tapped ? 15 + Math.max(0, Math.min(1, a.volume / 8000)) * 70 : 0) / 100,
    serum: Number.isFinite(p.albumin) ? p.albumin : null, diuretics: !!p.diuretics,
  };
}

/** The belly's fluid, as 2D writes it (instruments.js riseTxt: risen by sliding up inside the belly, whole percents; `fill` is 0 to 1). */
export const riseTxt = (fill: number): string => `0px ${100 - Math.round(fill * 100)}%`;
/** The daily balance's arrow (2D rateLabel). */
export const RATE_ARROW = { up: '▲', down: '▼', steady: '' } as const;
