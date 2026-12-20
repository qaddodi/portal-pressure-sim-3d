// What the Tests devices on the figure are asked to show: the Doppler probe on a vessel, the FibroScan probe on an organ, the endoscope (plain, or the EUS echoendoscope and its needle; banding never changes it).
// A small store the scene reads and the Tests panes (and the cards' buttons) write; nothing here draws. bind-tests.ts keeps `on` in step with the Tests card (open on that instrument).
import { create } from 'zustand';

export type ScopeMode = 'scope' | 'eus' | 'glue';
/** Where the Tests card's scope looks, and so where it stands on the figure: down the esophagus, or turned back on itself in the stomach (Endoscopy tab's Esophagus | Stomach switch). */
export type ScopeSite = 'eso' | 'gas';
export type FibroOrgan = 'liver' | 'spleen';
/** A stent's three places the Doppler samples (topology STENT_SITES keys), or null for the vessel's own gate. */
export type DopplerSeg = 'proximal' | 'mid' | 'distal' | null;

export interface ProbeState {
  /** The ultrasound probe: on a vessel (edge ID), at its gate (a stent's sampled third in `seg`). */
  doppler: { on: boolean; edge: string; seg: DopplerSeg; /** a slide's tool.points: the figure calls out all three of a stent's points (original pinDoppler points) */ points?: boolean };
  /** The FibroScan probe on the skin over an organ. */
  fibro: { on: boolean; organ: FibroOrgan };
  /** The endoscope down the esophagus. `u`: how far in it is, 0 to 1 (unset: all the way to its work place, eased); `needle`: the EUS needle out, 0 to 1 (unset: out in 'eus', away elsewhere); `station`: the EUS-PPG's two stations; `site`: where the plain scope stands, the esophagus's hold or retroflexed in the stomach (the Tests card's own scope only: a slide's placed scope ignores it). */
  endoscope: { on: boolean; mode: ScopeMode; site: ScopeSite; u?: number; needle?: number; station: 'pv' | 'hv'; /** a slide's procedure puts the scope AT its station (it fades in there and fades out where it stands, never travelling along the esophagus): the EVL slides; the Tests card never sets it */ place?: boolean };
  /** The instruments a deck slide has put in its data card (ui/talk/ToolCard.tsx): their devices stand on the figure while the slide is up, whatever the Tests card is doing (bind-tests.ts leaves them be). */
  slide: { doppler: boolean; fibro: boolean; endoscope: boolean };
  /** The Doppler slide asks the figure to call out all three of a stent's points (original `tool.points`, pinDoppler). */
  dopplerPoints: boolean;
  setSlide(p: Partial<ProbeState['slide']>): void;
  setDopplerPoints(on: boolean): void;
  setDoppler(p: Partial<ProbeState['doppler']>): void;
  setFibro(p: Partial<ProbeState['fibro']>): void;
  setEndoscope(p: Partial<ProbeState['endoscope']>): void;
}

export const useProbes = create<ProbeState>((set) => ({
  doppler: { on: false, edge: 'PV_TRUNK', seg: null },
  fibro: { on: false, organ: 'liver' },
  endoscope: { on: false, mode: 'scope', site: 'eso', station: 'pv' },
  slide: { doppler: false, fibro: false, endoscope: false },
  dopplerPoints: false,
  setSlide: (p) => set((s) => ({ slide: { ...s.slide, ...p } })),
  setDopplerPoints: (dopplerPoints) => set({ dopplerPoints }),
  setDoppler: (p) => set((s) => ({ doppler: { ...s.doppler, ...p } })),
  setFibro: (p) => set((s) => ({ fibro: { ...s.fibro, ...p } })),
  setEndoscope: (p) => set((s) => ({ endoscope: { ...s.endoscope, ...p } })),
}));
