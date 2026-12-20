// The dock's arrangement on a phone held sideways, as the page measured it (use-dock-fit.ts); room.ts publishes its bounds for the sheets and the camera. Null off that screen.
import { create } from 'zustand';
import type { DockPlan } from './dock-fit.ts';

export const useDockPlan = create<{ plan: DockPlan | null; set(p: DockPlan | null): void }>((set) => ({
  plan: null,
  set: (p) => set((s) => (same(s.plan, p) ? s : { plan: p })),
}));
const same = (a: DockPlan | null, b: DockPlan | null): boolean => a === b || (!!a && !!b && JSON.stringify(a) === JSON.stringify(b));
