// The one place that decides "this patient's HVPG is not measurable" (owner ruling, 27 Nov 2026, review 3531bdfa W1). Next to the engine client because the page takes its states from the
// engine here: the deck's sequence (decks/hp/numbers.ts), the client's `sequence`, the live fingerprint and the bake (charts/baked/make.ts) each pass a step through `flagStep`.
// @ts-ignore the pinned engine copy is plain JS
import * as cuts from './hales/portal/pressure-cuts.js';
// @ts-ignore the pinned engine copy is plain JS
import { PRESETS, defaultParams } from './hales/portal/scenario.js';
// @ts-ignore the pinned engine copy is plain JS
import { hvpgBesideShunt } from './hales/portal/topology.js';

// The HVPG is taken with a catheter wedged in the right hepatic vein. When that vein is blocked (Budd-Chiari: thrombosed outflow, the engine's `hvBlocked(params)`), no catheter
// reaches the sinusoid and the model's own HVPG (0.3 mmHg: both pressures read upstream of the clot) is a number nobody can measure, so every surface that prints or draws it says
// "Not measurable" instead. The fact is the PATIENT's (their params), never a slide's authored flag (a slide's `cath: 'blocked'` and a table row's `blank` say how the catheter is drawn, and
// cannot know a patient a control, a preset or a treatment made). The fingerprint carries it as `hvBlocked: 1`, put there where the page takes a state from the engine (`flagStep`: the deck's sequence, the
// engine client, the live fingerprint, the bake); a surface asks `hvpgNotMeasurable(fp)`. Absent for a patient whose vein is open, so nothing else changes.
export const NOT_MEASURABLE = cuts.NOT_MEASURABLE as string;
/** The word with its reason, for a card with room for it (a table's screen-reader text, a tile's sub-line). */
export const NOT_MEASURABLE_WHY = cuts.NOT_MEASURABLE_WHY as string;
/** The fingerprint's key for it. */
export const HV_BLOCKED_KEY = 'hvBlocked';
/** Whether a patient's params block the hepatic vein the HVPG is taken in (the engine's own rule: pressure-cuts.js hvBlocked). */
export const hvpgBlockedBy = (params: unknown): boolean => !!params && typeof params === 'object' && !!(cuts.hvBlocked as (p: unknown) => boolean)(params);
/** Whether a state's HVPG cannot be measured: its fingerprint (or a readings record) carries the flag. */
export const hvpgNotMeasurable = (fp: Readonly<Record<string, unknown>> | null | undefined): boolean => !!fp && fp[HV_BLOCKED_KEY] === 1;
/** The readings taken through the blocked hepatic vein: the wedged and free pressures, their gradient, and the EUS-guided gradient (also read across a hepatic vein). */
export const HV_READINGS: readonly string[] = ['hvpg', 'whvp', 'fhvp', 'eus'];
/** Whether the reading `key` of this state cannot be taken (review 28 Nov, pattern 1: every table, tile and card says "Not measurable" for each of them, not only the HVPG). */
export const readingNotMeasurable = (key: string, fp: Readonly<Record<string, unknown>> | null | undefined): boolean => HV_READINGS.includes(key) && hvpgNotMeasurable(fp);
/** `fp` with the flag put in when `params` block the vein (the same object back for a patient whose vein is open: no copy, no new key). */
export function flagFp<T extends object>(fp: T, params: unknown): T {
  return fp && hvpgBlockedBy(params) && !hvpgNotMeasurable(fp as Record<string, unknown>) ? { ...fp, [HV_BLOCKED_KEY]: 1 } : fp;
}
/** An engine step ({ fp, params, start?, before?, … }) with its fingerprint, and the fingerprints of its `start` and `before` states, flagged by their own params. Mutates nothing it was given. */
export function flagStep<T extends { fp?: unknown; params?: unknown; start?: unknown; before?: unknown }>(step: T): T {
  if (!step || typeof step !== 'object') return step;
  type S = { fp?: object; params?: unknown };
  const one = (s: unknown, params: unknown): unknown => (s && typeof s === 'object' && (s as S).fp ? { ...(s as S), fp: flagFp((s as S).fp as object, (s as S).params ?? params) } : s);
  const fp = step.fp && typeof step.fp === 'object' ? flagFp(step.fp, step.params) : step.fp;
  const start = one(step.start, step.params), before = one(step.before, step.params);
  return fp === step.fp && start === step.start && before === step.before ? step : { ...step, fp, ...(step.start !== undefined ? { start } : {}), ...(step.before !== undefined ? { before } : {}) };
}

/** Whether a built-in patient (a preset's id: the menu's patient list and its snapshots) has the hepatic vein blocked, from the preset's own parameters. */
export function presetBlocked(id: string): boolean {
  const d = (PRESETS as { id: string; apply?: (p: unknown) => unknown }[]).find((x) => x.id === id);
  return !!d?.apply && hvpgBlockedBy(d.apply((defaultParams as () => unknown)()));
}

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
/** The same for one reading: only the readings taken through the hepatic vein (HV_READINGS) leave. */
export const readingGone = (key: string, fp: Readonly<Record<string, unknown>> | null | undefined): boolean => HV_READINGS.includes(key) && hvpgGone(fp);
export const readingGoneWord = (key: string, fp: Readonly<Record<string, unknown>> | null | undefined): string | null => (HV_READINGS.includes(key) ? hvpgGoneWord(fp) : null);
/** The keys a surface that rebuilds a small fingerprint from one reading (a tile of a ladder) carries over so the tile still knows why the HVPG is gone. */
export const goneKeys = (fp: Readonly<Record<string, unknown>> | null | undefined): Record<string, number> | null => {
  if (hvpgNotMeasurable(fp)) return { [HV_BLOCKED_KEY]: 1 };
  if (!hvpgBesideStent(fp)) return null;
  const f = fp!;
  return { ...(f.stentFlow != null ? { stentFlow: Number(f.stentFlow) } : null), ...(f.tipsFlow != null ? { tipsFlow: Number(f.tipsFlow) } : null), ...(f.dipsFlow != null ? { dipsFlow: Number(f.dipsFlow) } : null) };
};
