// The timeline chart's own state: what is drawn, the days shown, the day the crosshair reads, which side column is up (Story or What to graph). Nothing here is per-frame.
import { create } from 'zustand';
import { MEASURES } from './measures.ts';
import { MIN_WIN, type Preset } from './presets.ts';

export type Panel = 'story' | 'graph';
interface BigState {
  /** a measure by id: drawn (true) or not */
  on: Record<string, boolean>;
  /** medicines (by key) and the learner's changes (by base name) not drawn */
  hidden: ReadonlySet<string>;
  /** Clear all was the last word on the marks: a medicine or change that arrives later is hidden too, until it is shown (`shown`) */
  cleared: boolean;
  /** the marks shown again since Clear all (read only while `cleared`) */
  shown: ReadonlySet<string>;
  /** the stay days shown (stay seconds / 86400); null: the whole run */
  win: readonly [number, number] | null;
  /** the preset the window is (a button pressed, or openChart's); the card turns it into a window once it can read the record, and a hand on the chart sets it back to null */
  preset: Preset | null;
  /** the day the crosshair is on now, and the day it was pinned to (a click, a finger's lift, a card of the Story) */
  cursor: number | null;
  pin: number | null;
  panel: Panel;
  /** the side column was asked for by hand or by openChart (it also opens by itself once something is recorded: TimelineCard.tsx, B2, 11 Dec); until then a desktop's chart takes the whole card */
  side: boolean;
  /** Beats or Mean for windows of two minutes or less: false (the default) draws the beats, true their trailing mean (WS3a, frame.ts, lod.ts MEAN_CHOICE_S) */
  mean: boolean;
  set(p: Partial<Omit<BigState, 'set' | 'toggle' | 'setMarks' | 'setMany' | 'clearAll' | 'usual'>>): void;
  toggle(id: string): void;
  /** a whole section at once: every listed measure drawn (true) or not */
  setMany(ids: readonly string[], on: boolean): void;
  /** a group of marks at once (Medicines, Procedures, Disease changes: owner's pick B, 10 Dec): every listed key drawn (true) or hidden */
  setMarks(keys: readonly string[], show: boolean): void;
  /** nothing drawn: every measure off and every medicine and procedure (`marks`, their keys) hidden, so the learner starts from an empty chart (owner, 2 Dec); the record is untouched */
  clearAll(marks: readonly string[]): void;
  /** back to the usual set: the measures on by default and every mark drawn */
  usual(): void;
}
export const DEFAULT_ON: Record<string, boolean> = Object.fromEntries(MEASURES.map((m) => [m.id, m.on]));
/** whether a mark (a medicine by key, a change by base name) is hidden now: named in `hidden`, or Clear all was the last word and it has not been shown since */
export const markHidden = (s: Pick<BigState, 'hidden' | 'cleared' | 'shown'>, key: string): boolean => s.hidden.has(key) || (s.cleared && !s.shown.has(key));
export const useBig = create<BigState>((set, get) => ({
  on: { ...DEFAULT_ON }, hidden: new Set(), cleared: false, shown: new Set(), win: null, preset: null, cursor: null, pin: null, panel: 'story', side: false, mean: false,
  set: (p) => set(p),
  toggle: (id) => set({ on: { ...get().on, [id]: !get().on[id] } }),
  setMany: (ids, on) => set({ on: { ...get().on, ...Object.fromEntries(ids.map((id) => [id, on])) } }),
  clearAll: (marks) => set({ on: Object.fromEntries(MEASURES.map((m) => [m.id, false])), hidden: new Set(marks), cleared: true, shown: new Set() }),
  usual: () => set({ on: { ...DEFAULT_ON }, hidden: new Set(), cleared: false, shown: new Set() }),
  setMarks: (keys, show) => {
    const h = new Set(get().hidden), sh = new Set(get().shown);
    for (const k of keys) { if (show) { h.delete(k); sh.add(k); } else { h.add(k); sh.delete(k); } }
    set({ hidden: h, shown: sh });
  },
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
