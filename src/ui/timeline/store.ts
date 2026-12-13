// What the History list and the play bar read of the timeline. The timeline itself (model.ts) lives outside React; this store only counts its changes
// (`rev`) and holds the few facts a control shows, so a row re-renders when the history changes and never on a frame.
import { create } from 'zustand';

export interface TimelineView { rev: number; count: number; canUndo: boolean; canRedo: boolean }
export const useTimeline = create<TimelineView>(() => ({ rev: 0, count: 0, canUndo: false, canRedo: false }));
/** The store's only writer: the timeline says it changed (the revision rises by one, the facts a control shows are read again). */
export const publishTimeline = (facts: Omit<TimelineView, 'rev'>): void => useTimeline.setState((s) => ({ rev: s.rev + 1, ...facts }));
