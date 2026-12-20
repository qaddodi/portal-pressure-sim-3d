// The one place a page asks "can this patient's HVPG be measured?" It never decides: the ENGINE does (hales-engine PR 35, engine.js hvpgTrue). A catheter reads the wedged and free
// pressures in ONE hepatic vein (the catheter's, else the first it can reach of the right, middle and left); when no vein can be entered (each shut at its ostium: Budd-Chiari) the
// engine says so in its metrics and in every state's fingerprint: hvpgValid false, with hvpgReason ('vein-occluded': the catheter's own vein is shut; 'no-accessible-hepatic-vein':
// every one is), and hvpgCaveat 'ostial-narrowing' for a vein read through a narrowed ostium. The numbers are still there (a plot keeps working), so every surface that prints or
// draws the HVPG, WHVP or FHVP asks hvpgNotMeasurable. EUS has its own independent verdict below. A failed reading says
// "Not measurable" instead. Until 6 Dec 2026 this file guessed it from the patient's parameters (the right vein's clot over 0.8, pressure-cuts.js hvBlocked) and stamped `hvBlocked: 1`
// on each state; a vein the engine reads past (it moves to the middle vein when only the right one is shut) still read "Not measurable", and a reading the engine refuses did not.
// tests/hvpg-engine-validity.test.ts holds the app to it: no file outside the pinned engine decides validity from the parameters.
// @ts-ignore the pinned engine copy is plain JS
import * as cuts from './hales/portal/pressure-cuts.js';
// @ts-ignore the pinned engine copy is plain JS
import { hvpgBesideShunt } from './hales/portal/topology.js';

export const NOT_MEASURABLE = cuts.NOT_MEASURABLE as string;
/** The engine's reason (r.measured.reason) for a wedge that is not isolated: a vein-to-vein communication drains the wedged segment. The pressure is not read; nothing the physiology reads changes. */
export const WEDGE_REASON = 'vein-to-vein-communication';
/** The engine's field, on metrics and fingerprints (a boolean), and in a slide's readings (numbers only: 0 when the HVPG cannot be measured, see `validityReading`). */
export const HV_VALID_KEY = 'hvpgValid';
/** The engine's reasons, as a card with room for one says them. */
export const HVPG_REASON_WORDS: Readonly<Record<string, string>> = Object.freeze({
  'vein-occluded': 'the hepatic vein the catheter is in is shut at its ostium',
  'no-accessible-hepatic-vein': 'every hepatic vein is shut at its ostium, so no catheter can be wedged',
  [WEDGE_REASON]: 'the wedge is not isolated: contrast escapes through a communication into a neighboring hepatic vein',
});
// (any record the engine made: its metrics, a fingerprint, or a slide's readings; read by key)
type Rec = object | null | undefined;
const at = (r: Rec, k: string): unknown => (r ? (r as Record<string, unknown>)[k] : undefined);
/** Whether a state's HVPG cannot be measured, as the engine says it: the record (metrics, a fingerprint, or a slide's readings) carries hvpgValid false (0 in a readings map). */
export const hvpgNotMeasurable = (r: Rec): boolean => at(r, HV_VALID_KEY) === false || at(r, HV_VALID_KEY) === 0 || wedgeNotIsolated(r);
/** Whether the catheter's wedge is not isolated, as the engine says it: a fingerprint's `wedgeValid` false, or live metrics whose `measured` block has valid false. The HVPG is then not reported until the balloon is re-wedged past the branch. */
export function wedgeNotIsolated(r: Rec): boolean {
  if (at(r, 'wedgeValid') === false) return true;
  const m = at(r, 'measured');
  return !!m && typeof m === 'object' && (m as Record<string, unknown>).valid === false;
}
/** What the venogram shows (the engine's r.measured.venogram, or the fingerprint's `venogram`): 'contained' | 'escapes' | null (no wedged balloon). */
export type Venogram = 'contained' | 'escapes' | null;
export function venogramOf(r: Rec): Venogram {
  const own = at(r, 'venogram'), m = at(r, 'measured');
  const v = own ?? (m && typeof m === 'object' ? (m as Record<string, unknown>).venogram : null);
  return v === 'contained' || v === 'escapes' ? v : null;
}
/** The engine's reason the HVPG cannot be measured (null when it can). */
export const hvpgReason = (r: Rec): string | null => {
  if (at(r, HV_VALID_KEY) !== false && at(r, HV_VALID_KEY) !== 0 && wedgeNotIsolated(r)) {
    const m = at(r, 'measured'), why = at(r, 'wedgeReason') ?? (m && typeof m === 'object' ? (m as Record<string, unknown>).reason : null);
    return typeof why === 'string' ? why : WEDGE_REASON;
  }
  const why = at(r, 'hvpgReason');
  return hvpgNotMeasurable(r) ? (typeof why === 'string' ? why : 'no-accessible-hepatic-vein') : null;
};
/** The engine's caveat on a reading it could take (null when there is none, or none could be taken). */
export const hvpgCaveat = (r: Rec): string | null => {
  const c = at(r, 'hvpgCaveat');
  return !hvpgNotMeasurable(r) && typeof c === 'string' ? c : null;
};
/** "Not measurable" with the engine's reason, for a card with room for it (a table's screen-reader text, a tile's sub-line). */
export const notMeasurableWhy = (r: Rec): string => `${NOT_MEASURABLE} (${HVPG_REASON_WORDS[hvpgReason(r) ?? ''] ?? 'hepatic vein outflow obstructed'})`;
/** The same words for a patient whose record is not at hand (the engine's usual reason, every vein shut). */
export const NOT_MEASURABLE_WHY = `${NOT_MEASURABLE} (${HVPG_REASON_WORDS['no-accessible-hepatic-vein']})`;
/** The readings taken through a hepatic vein: the wedged and free pressures, their gradient, and the EUS-guided gradient (also read across a hepatic vein). */
export const HV_READINGS: readonly string[] = ['hvpg', 'whvp', 'fhvp', 'eus'];

// ---- the EUS-PPG's own verdict (audit H3, 20 Dec 2026) ---------------------------------------------------------------------------------------------------------------------
// The EUS needle reads the LEFT portal vein and the LEFT hepatic vein, so its verdict is not the catheter's: a patient whose only left hepatic vein is shut keeps a measurable HVPG
// (the catheter takes the right or middle vein) and has no EUS-PPG. The engine says so: metrics.gradients.eus is null, a fingerprint's `eus` is null, and either may carry `eusValid`
// and `eusReason`. Every page that prints or draws the EUS-PPG asks here; a null is never a zero (a valid gradient of 0.0 is a number), and no page works it out from the parameters.
/** The engine's flag on a record or on its `gradients` (a boolean; 0 in a readings map). */
export const EUS_VALID_KEY = 'eusValid';
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const gradientsOf = (r: Rec): Rec => at(r, 'gradients') as Rec;
const eusField = (r: Rec, k: string): unknown => { const v = at(r, k); return v !== undefined ? v : at(gradientsOf(r), k); };
/** Use the EUS verdict first. Older metrics give the same verdict as a finite gradient or null.
 *  Older fingerprints can contain a raw subtraction even behind a closed vein, so keep the HVPG fallback for them. */
export function eusNotMeasurable(r: Rec): boolean {
  const flag = eusField(r, EUS_VALID_KEY);
  // (the engine's own flag is the word where it is there, both ways: a pinned state's valid 1 outranks the live frame's null)
  if (flag === false || flag === 0) return true;
  if (flag === true || flag === 1) return false;
  const gradient = at(gradientsOf(r), 'eus');
  if (gradient !== undefined) return !num(gradient);
  if (hvpgNotMeasurable(r)) return true;
  return at(r, 'eus') === null && num(at(r, 'lpv')) && num(at(r, 'lhv'));
}
/** The EUS-PPG as the engine took it, or null: a finite number only where the verdict allows it. A valid zero is 0. */
export function eusValue(r: Rec): number | null {
  if (!r || eusNotMeasurable(r)) return null;
  const v = eusField(r, 'eus');
  return num(v) ? v : null;
}
/** Whether this record carries an EUS-PPG a page may print or draw. */
export const eusValid = (r: Rec): boolean => eusValue(r) != null;
/** The engine's reason the EUS-PPG cannot be taken (null when it can): its own `eusReason`, else the one it has today, the left hepatic vein's ostium. */
export function eusReason(r: Rec): string | null {
  if (!eusNotMeasurable(r)) return null;
  const why = eusField(r, 'eusReason');
  if (typeof why === 'string' && why) return why;
  // A legacy fingerprint alone cannot establish the left vein's status from a failed catheter study.
  if (eusField(r, EUS_VALID_KEY) === undefined && at(gradientsOf(r), 'eus') === undefined
    && hvpgNotMeasurable(r) && at(r, 'hvpgReason') !== 'no-accessible-hepatic-vein') return 'no-eus-verdict';
  return 'left-hepatic-vein-shut';
}
export const EUS_REASON_WORDS: Readonly<Record<string, string>> = Object.freeze({
  'no-eus-verdict': 'this record does not confirm access to both veins',
  'left-hepatic-vein-shut': 'the left hepatic vein is blocked',
  'left-portal-vein-shut': 'the left portal vein is blocked',
  'left-veins-shut': 'the left portal or left hepatic vein is blocked',
});
/** "EUS-PPG not measurable: the left hepatic vein is blocked." for a card with room for it; the empty string where the EUS-PPG can be taken. */
export const eusWhy = (r: Rec): string => { const k = eusReason(r); return k ? `EUS-PPG ${NOT_MEASURABLE.toLowerCase()}: ${EUS_REASON_WORDS[k] ?? EUS_REASON_WORDS['left-veins-shut']}.` : ''; };
/** Preserve an engine verdict already present. Older fingerprints always subtracted the pressure nodes,
 *  even when the metrics explicitly refused EUS. Fill that gap from the same patient's metrics only. */
export function carryEus<T extends object>(fp: T, metrics: Rec): T {
  if (at(fp, EUS_VALID_KEY) !== undefined || at(gradientsOf(metrics), 'eus') === undefined) return fp;
  const value = eusValue(metrics);
  return Object.assign(fp, { eus: value, eusValid: value !== null, eusReason: eusReason(metrics) });
}

/** The verdict as a readings map carries it (numbers only), always set so a map merged over an older one never keeps the older 0. */
export const eusValidityReading = (r: Rec): Record<string, number> => ({ [EUS_VALID_KEY]: eusNotMeasurable(r) ? 0 : 1 });

/** Whether the reading `key` of this state cannot be taken (review 28 Nov, pattern 1: every table, tile and card says "Not measurable" for each of them, not only the HVPG). The EUS-PPG has its own verdict. */
export const readingNotMeasurable = (key: string, r: Rec): boolean => (key === 'eus' ? eusNotMeasurable(r) : HV_READINGS.includes(key) && hvpgNotMeasurable(r));
/** The engine's verdict as a readings map carries it (numbers only): { hvpgValid: 0 } when the HVPG cannot be measured, 1 when it can (always set, so a map merged over an
 *  older one never keeps the older state's 0). */
export const validityReading = (r: Rec): Record<string, number> => ({ [HV_VALID_KEY]: hvpgNotMeasurable(r) ? 0 : 1 });

// ---- no HVPG beside a TIPS (owner ruling, 2 Dec 2026, review finding F-17) ---------------------------------------------------------------------------------------------------
// With a stent in (a TIPS or a DIPS) no gradient is called HVPG: the wedged and free hepatic pressures are not what is read, the gradient across the stent is. So wherever a patient has a
// stent, a surface HIDES the HVPG (a tile, a row, a clause, a bracket, a line) and shows the portosystemic gradient (PSG: the portal vein less the IVC, the PPG's own number) with its target,
// under 12 mmHg. One rule, here, next to the blocked-vein rule it mirrors; a surface asks `hvpgBesideStent` of a fingerprint (the stent flows are numbers only for a stent that is in) or
// `stentedBy` of the parameters. tests/hvpg-beside-tips.test.ts holds every surface to it.
// (Which shunts: the engine's one rule, topology.js hvpgBesideShunt and PSG_SHUNTS (engine review H2, his ruling Q2 B, 3 Dec 2026): the TIPS, the DIPS, the portocaval and mesocaval
// shunts and every stent drawn from a portal vessel into a hepatic vein or the cava. A drawn liver stent read "HVPG 2.4 Normal" when this rule knew only the TIPS and the DIPS. The DSRS keeps its HVPG.)
/** Whether the parameters have a shunt in that the HVPG is not read beside. */
export const stentedBy = (params: unknown): boolean => !!params && typeof params === 'object' && (hvpgBesideShunt as (p: unknown) => boolean)(params);
/** Whether a state's fingerprint has one in (the engine's `stentFlow` is a number only then; `tipsFlow` and `dipsFlow` for a state recorded before it). */
export const hvpgBesideStent = (fp: Readonly<Record<string, unknown>> | null | undefined): boolean => !!fp && (fp.stentFlow != null || fp.tipsFlow != null || fp.dipsFlow != null);
/** Whether a frame's metrics have one in (the engine's `stentFlow`, and `tips` and `dips`, are set only then): the same rule for a surface that holds metrics, not the parameters. */
export const stentedMetrics = (m: Readonly<Record<string, unknown>> | null | undefined): boolean => !!m && (m.stentFlow != null || m.tips != null || m.dips != null);
/** The marker in a pane's hidden set (ui/tests/hidden.ts) that says the true HVPG is hidden because a stent is in, so the pane shows the PSG where it would be. */
export const HV_STENTED = 'hvStented';
/** The gradient read across a stent, and the target it is read against. */
export const PSG = Object.freeze({
  name: 'Portosystemic gradient',
  short: 'PSG',
  /** mmHg: the target after a TIPS is a gradient under this. */
  target: cuts.PSG_TARGET as number,
  ok: 'At target',
  over: 'Above target',
  /** What the HVPG's place says in a tile or a row of a patient with a stent: where to look instead. */
  /** The target as every surface says it after the number (a bracket, a row, a figure, a caption): one phrasing (UI review I-02, 4 Dec 2026). */
  tail: `post-TIPS target <${cuts.PSG_TARGET}`,
  instead: 'Use the PSG',
  /** Why a surface that would have shown an HVPG says this instead (a card with room for it). */
  why: 'With a TIPS the HVPG is not read: the gradient across the stent is, and its target is under 12 mmHg.',
});
/** Whether a gradient across the stent is at target. A reading counts as its tile prints it (one decimal). */
export const psgAtTarget = (v: number): boolean => psgSev(v) === 'ok';
/** The PSG's one rating on every surface (ruling Q11: green under 12, red from 12, as the tile prints it; UI review I-01, 4 Dec 2026): the engine's own `psgSev`, never amber. */
export const psgSev = (v: number): 'ok' | 'danger' => cuts.psgSev(v);
/** The same rating as the summary tables and chart marks call it ('ok', 'hi'). */
export const psgRate = (v: number): 'ok' | 'hi' => cuts.psgRate(v);
/** The PSG's one rating word ("At target", "Above target"). */
export const psgWord = (v: number): string => (psgAtTarget(v) ? PSG.ok : PSG.over);

// ---- the two reasons together: a surface that hides the HVPG asks one question ------------------------------------------------------------------------------------------------
/** Whether a state's HVPG is not shown, for either reason: the hepatic vein is blocked (not measurable) or a stent is in (the PSG is read instead). */
export const hvpgGone = (fp: Readonly<Record<string, unknown>> | null | undefined): boolean => hvpgNotMeasurable(fp) || hvpgBesideStent(fp);
/** The word that stands where the HVPG would (a tile, a row, a clause): "Not measurable" for a blocked vein, "Use the PSG" beside a stent, null when the HVPG shows. */
export const hvpgGoneWord = (fp: Readonly<Record<string, unknown>> | null | undefined): string | null => (hvpgNotMeasurable(fp) ? NOT_MEASURABLE : hvpgBesideStent(fp) ? PSG.instead : null);
/** The same for one reading: only the readings taken through the hepatic vein (HV_READINGS) leave; the EUS-PPG on its own verdict, or beside a stent. */
export const readingGone = (key: string, fp: Readonly<Record<string, unknown>> | null | undefined): boolean => (key === 'eus' ? eusNotMeasurable(fp) || hvpgBesideStent(fp) : HV_READINGS.includes(key) && hvpgGone(fp));
export const readingGoneWord = (key: string, fp: Readonly<Record<string, unknown>> | null | undefined): string | null =>
  (key === 'eus' ? (eusNotMeasurable(fp) ? NOT_MEASURABLE : hvpgBesideStent(fp) ? PSG.instead : null) : HV_READINGS.includes(key) ? hvpgGoneWord(fp) : null);
/** The keys a surface that rebuilds a small fingerprint from one reading (a tile of a ladder) carries over so the tile still knows why the HVPG is gone. */
export const goneKeys = (fp: Readonly<Record<string, unknown>> | null | undefined): Record<string, number> | null => {
  if (hvpgNotMeasurable(fp)) return { [HV_VALID_KEY]: 0 };
  if (!hvpgBesideStent(fp)) return null;
  const f = fp!;
  return { ...(f.stentFlow != null ? { stentFlow: Number(f.stentFlow) } : null), ...(f.tipsFlow != null ? { tipsFlow: Number(f.tipsFlow) } : null), ...(f.dipsFlow != null ? { dipsFlow: Number(f.dipsFlow) } : null) };
};
