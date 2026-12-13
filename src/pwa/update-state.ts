// Whether a newer build than the one this page runs is out (set by src/pwa/update.ts; read by the build pill, which then says so where nobody can miss it).
import { create } from 'zustand';

interface UpdateState {
  /** the newer build's short commit ('' when only the worker said so and the commit is not known), or null when this page is the newest */
  commit: string | null;
  found: (commit: string) => void;
  /** this page is the newest again (a capture page that must not show the pill) */
  clear: () => void;
}
export const useUpdate = create<UpdateState>((set) => ({
  commit: null,
  found: (commit) => set({ commit }),
  clear: () => set({ commit: null }),
}));
