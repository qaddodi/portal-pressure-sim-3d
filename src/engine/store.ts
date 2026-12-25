// The engine's state as the page sees it.
//  - `useEngine` (zustand): small, slow-changing facts React components read: status, preset, the headline metrics.
//  - `latest`: the newest engine frame, held outside React (the clock's engine phase reads it every frame; nothing re-renders for it).
import { create } from 'zustand';
import type { EngineFrame, Metrics } from './hales/host/protocol.d.ts';
import type { Params } from '../shared/params-type.ts';
import { hvpgNotMeasurable, stentedBy } from './hv-flag.ts';
import { holdMorph, type ShownFrame } from './figure-frame.ts';

export type EngineStatus = 'booting' | 'ready' | 'crashed';

interface EngineState {
  status: EngineStatus;
  presetId: string | null;
  /** headline numbers of the newest frame; changes only when one moves (a card re-renders then, not 10 times a second) */
  hvpg: number | null; whvp: number | null; fhvp: number | null;
  /** portal vein, IVC (suprahepatic) and right atrium pressures, mmHg */
  pv: number | null; ivc: number | null; ra: number | null;
  /** the shown patient's hepatic vein is blocked: the HVPG above cannot be measured (hv-flag.ts), and every card says so in its place */
  hvBlocked: boolean;
  /** the shown patient has a stent in (a TIPS or a DIPS): the HVPG is hidden and the gradient across the stent is shown in its place (hv-flag.ts PSG, F-17) */
  stented: boolean;
  crash: string | null;
  /** the worker went silent while a request waited (EngineClient: no sign of life for STALL_MS); false again at its next message. The waiting requests were rejected. */
  stalled: boolean;
  frames: number;
}

export const useEngine = create<EngineState>(() => ({ status: 'booting', presetId: null, hvpg: null, whvp: null, fhvp: null, pv: null, ivc: null, ra: null, hvBlocked: false, stented: false, crash: null, stalled: false, frames: 0 }));

/** The engine store's only writers (nobody calls `useEngine.setState` outside this file): the boot's three facts and the patient shown. */
export const setPresetId = (presetId: string | null): void => useEngine.setState({ presetId });
export const setCrashed = (crash: string): void => useEngine.setState({ status: 'crashed', crash });
export const setStalled = (stalled: boolean): void => useEngine.setState({ stalled });

export const latest: { frame: ShownFrame | null; version: number } = { frame: null, version: 0 };

/** The healthy patient's reference (node pressures, edge flows, hepatic lymph in mL/min): what flows and congestion are measured against. */
export interface HealthyRef { P: Float64Array | number[]; Q: Float64Array | number[]; hepLymph?: number; /** the healthy patient's bottom-bar readings (pv, whvp, fhvp, ivc, ra): what a station's number is, so its change counts from the same quantity (ui/action/read.ts refStationP) */ bar?: Readonly<Record<string, number>> }
/**
 * Outside React, read in clock systems:
 *  - `reference`: the healthy reference, fetched once at boot (null until then)
 *  - `params`: the patient's parameters, kept from presetLoaded and from every frame that carries them (frames carry them only on a change);
 *    `paramsVersion` counts changes.
 */
export const patient: { reference: HealthyRef | null; params: Params | null; paramsVersion: number } = { reference: null, params: null, paramsVersion: 0 };
/** A new patient was started (a patient switch, a history, a talk's patient, a switch undone): what a reading kept about the one before must not carry over (a smoothed rate, a held number).
 *  `presetStarted` and `putChanges` (ui/action/params.ts) are the only places that say so. */
const patientStartHooks = new Set<() => void>();
export const onPatientStart = (fn: () => void): (() => void) => { patientStartHooks.add(fn); return () => { patientStartHooks.delete(fn); }; };
export const patientStarted = (): void => { for (const fn of patientStartHooks) fn(); };
/** Bumps on every change to the page's parameter copy (and, from the card layer, to the history list), so a card that lists the parameters re-reads. The tick is a
 *  function of the copy: `setParams` is the one place the copy changes, and it tells React, so no path (a slide, a link, a restore, a morph landing, a worker echo) can leave a card stale. */
export const useParamsTick = create<{ tick: number }>(() => ({ tick: 0 }));
/** One more change to the parameter copy (or to the history list): the cards that list the parameters read again. */
export const bumpParamsTick = (): void => useParamsTick.setState((s) => ({ tick: s.tick + 1 }));
export function setParams(params: Params | null | undefined) { if (params == null) return; patient.params = params; patient.paramsVersion++; bumpParamsTick(); }

/** How many `setParams` messages the page has sent to this host. The host counts the ones it has taken and stamps every frame with it (`paramsRev`): a frame stamped with fewer was built
 *  before the host saw the page's latest change, so its `params` are older than the page's copy and are dropped (audit W5: a slider value must never be put back by a frame in flight). */
let sentRev = 0;
export const nextParamsRev = (): number => ++sentRev;
/** A new host starts counting from 0 again. */
export const resetParamsRev = (): void => { sentRev = 0; };
/** Whether a frame's parameters are older than the page's own copy. A frame with no stamp (an older host) is never stale. */
export const staleParams = (f: { paramsRev?: number }): boolean => f.paramsRev !== undefined && f.paramsRev < sentRev;

/** Listeners handed every adopted frame (not just the newest): a trace that records the model's samples must see each frame once. Returns the remover. */
const taps = new Set<(f: ShownFrame) => void>();
/** A component that prints fields of the shown frame re-renders when what it prints changes: `read` turns the newest frame into the string of what it shows (its numbers at their printed
 *  precision), and the component is drawn again only when that string changes. One field's subscription (`useEngine((s) => s.hvpg)`) left a pane printing the PPG, the varices and the
 *  ascites stale whenever the HVPG held still (bug hunt 4 Dec, S-2: a portal vein clot or a paracentesis moves those and not the HVPG). */
export function useShownKey(read: (f: EngineFrame | null) => string): string {
  return useEngine((s) => { void s.frames; return read(latest.frame); });
}
/** A number at a tenth, or '' (for a `useShownKey` reader). */
export const tenthOf = (v: unknown): string => (typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v * 10)) : '');

export function onFrame(fn: (f: ShownFrame) => void): () => void { taps.add(fn); return () => { taps.delete(fn); }; }

/** The newest frame the engine made, whatever the page shows (the shown one is `latest`: Compare's Then view holds a pinned frame there, see `holdFrame`). */
export const live: { frame: ShownFrame | null } = { frame: null };
/** The metrics of the newest frame that was not mid-morph (figure-frame.ts holdMorph); null until one has come. */
let calm: Metrics | null = null;
let held: EngineFrame | null = null;
/** The parameters of the held frame (Compare's Then: the moment's own stent, clot, cirrhosis and spleen), or null while the live moment is shown (or a frame forged from the live model is). */
let heldParams: Params | null = null;
/** Show a pinned frame in place of the live one (Compare > Then), or null to go back to the live model. The headline numbers and the timeline stay live.
 *  `params` are the parameters that frame was made with: the figure, the labels and the Tests panes read them through `shownParams`, so a held frame and its anatomy never disagree
 *  (audit W1). Omit them for a frame forged from the live model (Force-all): it is drawn with the live parameters. */
export function holdFrame(f: EngineFrame | null, params?: Params | null) {
  const was = heldParams;
  held = f;
  heldParams = f && params !== undefined && params !== null ? params : null;
  latest.frame = f ?? live.frame; latest.version++;
  if (was !== heldParams) useParamsTick.setState((s) => ({ tick: s.tick + 1 }));   // (a card that reads the shown parameters reads them again)
}
/** The parameters of the moment that is SHOWN: the held frame's own, else the patient's. Everything that draws or words the figure reads these. The edit paths (`currentParams`, `sendParams`,
 *  `updateParams`) keep reading `patient.params`: an edit is always to the live patient. */
export const shownParams = (): Params | null => heldParams ?? patient.params;
/** Whether a moment other than the live one is on show with its own parameters (Compare's Then). It is for viewing only. */
export const viewingHeld = (): boolean => heldParams !== null;
let leaveHeld: (() => void) | null = null;
/** The owner of the held view (Compare) says how it goes back to Now (eased, as its own switch does). */
export function onLeaveHeld(fn: (() => void) | null): void { leaveHeld = fn; }
/** An edit is about to be made to the live patient: a held moment goes back to Now first, so a card never shows a patient who does not exist. */
export function endHeldView(): void { if (heldParams === null) return; if (leaveHeld) leaveHeld(); else holdFrame(null); }

/** `old`: the frame was built for the patient the page is leaving (a patient switch is asked and not yet answered; EngineClient.switching): its numbers are adopted as the live model's, but
* its parameters never
 *  land, so patient A's parameters cannot replace patient B's after the switch to B (review 3 Dec, item 8). */
export function adoptFrame(raw: EngineFrame, old = false) {
  // (a number a person reads is never a blend of two patients: while the host eases to another one, `metrics` stays the last settled patient's and the live ones are `figureMetrics`, for the figure)
  const hm = holdMorph(raw, calm);
  calm = hm.calm;
  const f = hm.shown;
  live.frame = f;
  if (!held) { latest.frame = f; latest.version++; }
  for (const fn of taps) fn(f);
  if (f.params !== undefined && !old && !staleParams(f)) setParams(f.params as Params);
  const m: Metrics = f.metrics;
  const s = useEngine.getState();
  const r = m as { pv?: number; ivc?: number; ra?: number } & typeof m;
  // ONE change to the store a frame (12-prong review P10-09, 3 Dec): every subscriber's selector runs on each setState, so the four that were made here (headline, blocked, stented, status) and
  // the frame count ran
  // every selector of every card and pane up to five times a frame. The patch carries what moved and the count.
  const patch: Partial<EngineState> = { frames: s.frames + 1 };
  if (s.hvpg !== m.hvpg || s.whvp !== m.whvp || s.fhvp !== m.fhvp || s.pv !== r.pv || s.ivc !== r.ivc || s.ra !== r.ra) {
    Object.assign(patch, { hvpg: m.hvpg, whvp: m.whvp, fhvp: m.fhvp, pv: r.pv ?? null, ivc: r.ivc ?? null, ra: r.ra ?? null });
  }
  // (whether the shown moment's HVPG can be measured, as the engine says it (metrics hvpgValid): the readouts, the dock and the cards say "Not measurable" where the number would be)
  const blocked = hvpgNotMeasurable((latest.frame ?? f).metrics);
  if (s.hvBlocked !== blocked) patch.hvBlocked = blocked;
  const stented = stentedBy(shownParams());
  if (s.stented !== stented) patch.stented = stented;
  if (s.status === 'booting' && s.presetId) patch.status = 'ready';
  useEngine.setState(patch);
}

/**
 * A selector's value worked out once per shown frame (`latest.version`): a selector runs again on any change to the store, and its work (a JSON of the readings) is then done once a frame.
 * Make one per component; the value must depend on the shown frame alone.
 */
export function perShownFrame<T>(): (fn: () => T) => T {
  let at = -1, v: T;
  return (fn) => { if (at !== latest.version) { at = latest.version; v = fn(); } return v; };
}
