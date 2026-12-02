// What the Endoscopy tab is doing, for the scene's devices (the endoscope and the EUS needle: src/scene/devices). Written by the pane, read by anyone; it holds no picture.
//   active   the tab is on screen (its pane is mounted)
//   bands    the band count the model had at the last frame the pane saw
//   eus      the EUS-PPG measurement: 'idle', 'run' (the needle is working), 'hold' (the result is held a few seconds); `step` the step on show (-1 none)
//   tap      where the learner asked the scope to look (the Esophagus | Stomach switch, or the fundal varices' Endoscope button), with the model's state it was asked under (gastric.ts siteKey):
//            it holds until that state changes (a new patient, a bleed starting or stopping), then the model's own choice (gastric.ts siteOf) is back. A key of null is taken at the next look.
//   site     the site on show (written by the pane), for the figure's scope
//   placed   where the figure's scope has got to (written by the scene's devices, probes/layer.ts): the pane's round picture waits for it
import { create } from 'zustand';
import type { ScopeSite } from './gastric.ts';


/** The longest the picture waits (ms): a scope that never arrives (a stalled clock, a figure that is off) must not leave the card blank, so the picture comes back. */
export const WAIT_GIVE_UP_MS = 5000;

/** Whether the picture of `site` waits: the scope has not got there (`placed` is the site it stands at, null on the way), and it is the live card's own picture. */
export const waitingFor = (site: ScopeSite, placed: ScopeSite | null, off: boolean, gaveUp: boolean): boolean => !off && !gaveUp && placed !== site;

export type EusPhase = 'idle' | 'run' | 'hold';

export interface ScopeState {
  active: boolean;
  bands: number;
  eus: EusPhase;
  step: number;
  tap: { site: ScopeSite; key: string | null } | null;
  site: ScopeSite;
  /** where the figure's scope has got to (written by the scene's devices): the site once it stands there, null while it travels; the card's round picture waits for it */
  placed: ScopeSite | null;
  setActive(on: boolean): void;
  setBands(n: number): void;
  setEus(phase: EusPhase, step?: number): void;
  /** the learner asks for a site (key null: under whatever the model's state is when the pane next looks) */
  askSite(site: ScopeSite, key?: string | null): void;
  setSite(site: ScopeSite): void;
  setPlaced(placed: ScopeSite | null): void;
}

export const useScope = create<ScopeState>((set, get) => ({
  active: false, bands: 0, eus: 'idle', step: -1, tap: null, site: 'eso', placed: 'eso',
  setActive: (active) => set({ active }),
  setBands: (bands) => { if (get().bands !== bands) set({ bands }); },
  setEus: (eus, step = -1) => set({ eus, step }),
  askSite: (site, key = null) => set({ tap: { site, key } }),
  setSite: (site) => { if (get().site !== site) set({ site }); },
  setPlaced: (placed) => { if (get().placed !== placed) set({ placed }); },
}));
