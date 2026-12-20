// The readouts hidden right now (original store.js hiddenNow): a set a view hides and, in Explore, the true HVPG (the wedged and free hepatic vein pressures with it) while it cannot be
// shown. The the original app first hid the HVPG until the catheter procedure had measured it; on 11 Nov 2026 the Always show HVPG setting was removed and the HVPG always shows
// (store.js `showHvpg`, now fixed true), so what is left hidden in Explore is a Budd-Chiari patient's: the hepatic veins take no catheter (the engine's metrics hvpgValid false), so the true HVPG
// stays unmeasured whatever else is set, on a slide too (27 Nov: "Not measurable" on every surface; the set then also holds HV_BLOCKED, so a pane says
// "Not measurable", not "Not measured"). A Presenter slide otherwise shows the figures as they are. Every Tests pane reads this one set (the Pressure chart and its three figures, the Readouts, the
// Trials card and the beat card of a slide), so they say "not measured" together.
import { hvpgNotMeasurable, stentedBy, HV_STENTED } from '../../engine/hv-flag.ts';
import { create } from 'zustand';
import { useShell } from '../shell/store.ts';
import { useEngine, shownParams, latest } from '../../engine/index.ts';
import { talkOn, useTalkOn } from '../../state/deck.ts';

/** What the HVPG procedure measured for this patient (original store.js lastHVPG, hvpgMeasured: set when the measurement finishes, cleared when a new patient is loaded). */
export interface Measured { fhvp: number; whvp: number; hvpg: number }
export const useMeasured = create<{ hvpgMeasured: boolean; lastHVPG: Measured | null; mark(r: Measured): void; clear(): void }>((set) => ({
  hvpgMeasured: false, lastHVPG: null,
  mark: (r) => set({ hvpgMeasured: true, lastHVPG: { fhvp: r.fhvp, whvp: r.whvp, hvpg: r.hvpg } }),
  clear: () => set({ hvpgMeasured: false, lastHVPG: null }),
}));
// a new patient is a new measurement (original main.js: presetId, lastHVPG: null, hvpgMeasured: false)
useEngine.subscribe((s, p) => { if (s.presetId !== p.presetId) useMeasured.getState().clear(); });

const blocked = { params: null as unknown, stent: false };
const whyHidden = (params: unknown, read: object | null | undefined): 'blocked' | 'stented' | null => {
  if (blocked.params !== params) { blocked.params = params; blocked.stent = stentedBy(params); }
  return hvpgNotMeasurable(read) ? 'blocked' : blocked.stent ? 'stented' : null;
};
const cache = { base: undefined as ReadonlySet<string> | null | undefined, nm: null as ReadonlySet<string> | null, st: null as ReadonlySet<string> | null };
/** The marker in the hidden set that says WHY the true HVPG is hidden: its hepatic vein is blocked, so it cannot be measured (the panes then read "Not measurable" where the number would be). */
export const HV_BLOCKED = 'hvBlocked';
// (the other reason, F-17, owner 2 Dec: a stent is in, so no HVPG is shown beside it and the panes show the gradient across the stent, the PSG, where it would be: HV_STENTED, hv-flag.ts)
export { HV_STENTED };

export interface HiddenIn {
  /** the view's own hidden set (original st.hiddenReadouts) */
  base?: ReadonlySet<string> | null;
  /** a Presenter slide or the tour is up (original mode !== 'explore' || presenting) */
  presenting?: boolean;
  /** the HVPG procedure has run for this patient (original st.hvpgMeasured) */
  measured?: boolean;
  /** the patient's parameters (whether a stent is in) */
  params: unknown;
  /** the engine's record of the same moment (its metrics or fingerprint): whether its HVPG can be measured is the engine's hvpgValid, never worked out here */
  read?: object | null;
}

/** original hiddenNow: the set of readouts hidden now, or null for none. */
export function hiddenOf({ base = null, presenting = false, measured = false, params, read = null }: HiddenIn): ReadonlySet<string> | null {
  const why = whyHidden(params, read);
  if (base?.has('trueHVPG') && !why) return base;
  if (!why) return base;   // (original store.js `showHvpg`: the HVPG shows without having been measured)
  // (a blocked hepatic vein, or a stent in, hides the true HVPG whatever else is set, a slide included, and says why)
  if (cache.base !== base) { cache.base = base; cache.nm = null; cache.st = null; }
  if (why === 'blocked') return cache.nm ??= new Set([...(base ?? []), 'trueHVPG', HV_BLOCKED]);
  return cache.st ??= new Set([...(base ?? []), 'trueHVPG', HV_STENTED]);
}

/** The set for the patient now on show (outside React). */
export const hiddenNow = (): ReadonlySet<string> | null =>
  hiddenOf({ presenting: talkOn(), measured: useMeasured.getState().hvpgMeasured, params: shownParams(), read: latest.frame?.metrics });
/** The same, as a hook: a pane re-renders when the patient or the mode changes. */
export function useHidden(): ReadonlySet<string> | null {
  useEngine((s) => s.presetId); useEngine((s) => s.hvBlocked); useTalkOn(); useMeasured((s) => s.hvpgMeasured);
  return hiddenNow();
}

/** The note under the IR pane's buttons (original hvpg-proc.js paintSide): in Explore it says whether the HVPG readouts are hidden until measured; on a slide, that they are the tile's. */
export function hvpgNote(presenting: boolean, _measured: boolean): string {
  if (presenting) return 'The same numbers as the HVPG tile.';
  return 'The HVPG readouts are always shown.';
}
