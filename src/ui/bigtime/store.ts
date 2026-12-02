// The timeline chart's own state: what is drawn, the days shown, the day the crosshair reads, which side column is up. Nothing here is per-frame.
import { create } from 'zustand';
import { MEASURES } from './measures.ts';
import { MIN_WIN, type Preset } from './presets.ts';

// ('story' is the side column's list under its new name, 2 Dec: 'happened' stays until the one-home thread retires What happened)
export type Panel = 'graph' | 'story' | 'happened';
interface BigState {
  /** a measure by id: drawn (true) or not */
  on: Record<string, boolean>;
  /** medicines (by key) and procedures (by base name) not drawn */
  hidden: ReadonlySet<string>;
  /** the stay days shown (stay seconds / 86400); null: the whole run */
  win: readonly [number, number] | null;
  /** the preset the window is (a button pressed, or openChart's); the card turns it into a window once it can read the record, and a hand on the chart sets it back to null */
  preset: Preset | null;
  /** the day the crosshair is on now, and the day it was pinned to (a click, a finger's lift, a row of What happened) */
  cursor: number | null;
  pin: number | null;
  panel: Panel;
  /** Beats or Mean for windows of two minutes or less: false (the default) draws the beats, true their trailing mean (WS3a, frame.ts, lod.ts MEAN_CHOICE_S) */
  mean: boolean;
  /** a phone: the side column is raised as a sheet over the chart */
  raised: boolean;
  /** the row of What happened that is open (an entry id) */
  row: number | null;
  /** the page of What happened (-1: the newest, followed as rows come) */
  page: number;
  set(p: Partial<Omit<BigState, 'set' | 'toggle' | 'toggleMark' | 'setMany'>>): void;
  toggle(id: string): void;
  /** a whole section at once: every listed measure drawn (true) or not */
  setMany(ids: readonly string[], on: boolean): void;
  toggleMark(key: string): void;
}
export const DEFAULT_ON: Record<string, boolean> = Object.fromEntries(MEASURES.map((m) => [m.id, m.on]));
export const useBig = create<BigState>((set, get) => ({
  on: { ...DEFAULT_ON }, hidden: new Set(), win: null, preset: null, cursor: null, pin: null, panel: 'graph', mean: false, raised: false, row: null, page: -1,
  set: (p) => set(p),
  toggle: (id) => set({ on: { ...get().on, [id]: !get().on[id] } }),
  setMany: (ids, on) => set({ on: { ...get().on, ...Object.fromEntries(ids.map((id) => [id, on])) } }),
  toggleMark: (key) => { const h = new Set(get().hidden); if (h.has(key)) h.delete(key); else h.add(key); set({ hidden: h }); },
}));

/** the window a zoom leaves: `factor` > 1 shows less time, about `at`; kept inside the run and never narrower than `min` stay days (2 s) or wider than the whole run */
export function zoomed(win: readonly [number, number], full: readonly [number, number], factor: number, at: number, min = MIN_WIN): [number, number] {
  const w = Math.max(Math.min(min, full[1] - full[0]), Math.min(full[1] - full[0], (win[1] - win[0]) / factor));
  const k = (at - win[0]) / Math.max(1e-9, win[1] - win[0]);
  return slid([at - k * w, at - k * w + w], full);
}
/** a window moved inside the run, its width kept */
export function slid(win: readonly [number, number], full: readonly [number, number]): [number, number] {
  const w = Math.min(win[1] - win[0], full[1] - full[0]);
  const a = Math.max(full[0], Math.min(full[1] - w, win[0]));
  return [a, a + w];
}
