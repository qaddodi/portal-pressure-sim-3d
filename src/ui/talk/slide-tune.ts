// The settings a slide card's back has set (docs/approved/card-edit.md): one slide's, kept while that slide is up and gone with it. Not the widget cards' kept ones (widgets/store.ts).
import { create } from 'zustand';
import type { Tunes } from '../widgets/store.ts';
import type { CardId } from '../widgets/catalogue-list.ts';

/** The slide tool kinds that have a back, and the widget card whose back each one wears. */
export const SLIDE_BACK: Readonly<Record<string, CardId>> = { doppler: 'doppler', lumen: 'lumen', fibroscan: 'fibroscan', scope: 'endoscopy', wall: 'endoscopy' };

/** What the slide itself says, to start a back from (so it never shows a choice the card is not showing). */
export function slideDefaults(tool: Record<string, unknown> | undefined): Partial<Tunes> {
  const t = tool ?? {};
  return {
    lumen: { vessel: typeof t.vessel === 'string' && t.vessel ? t.vessel : 'PV_TRUNK' },
    fibroscan: { organ: t.organ === 'spleen' ? 'spleen' : 'liver' },
    endoscopy: { view: t.kind === 'wall' ? 'wall' : 'scope' },
  };
}


interface SlideTune {
  key: string;
  tunes: Tunes;
  set<K extends keyof Tunes>(key: string, id: K, t: NonNullable<Tunes[K]>): void;
  reset(key: string): void;
}
export const useSlideTune = create<SlideTune>((set, get) => ({
  key: '', tunes: {},
  set: (key, id, t) => { const s = get(); set({ key, tunes: { ...(s.key === key ? s.tunes : {}), [id]: t } }); },
  reset: (key) => { if (get().key === key) set({ key: '', tunes: {} }); },
}));
