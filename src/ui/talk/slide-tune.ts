// The settings a slide card's back has set (docs/approved/card-edit.md): one slide's, kept while that slide is up and gone with it. Not the widget cards' kept ones (widgets/store.ts).
import { create } from 'zustand';
import type { Tunes } from '../widgets/store.ts';
import type { DopMode } from '../tests/doppler/model.ts';
import type { CardId } from '../widgets/catalogue-list.ts';

/** The slide tool kinds that have a back, and the widget card whose back each one wears. */
export const SLIDE_BACK: Readonly<Record<string, CardId>> = { doppler: 'doppler', lumen: 'lumen', fibroscan: 'fibroscan', scope: 'endoscopy', wall: 'endoscopy' };

// Whether this slide's own tool offers the choice its kind's back holds (card-edit.md, Fable rec 26/57: the button only where the slide already offered the choice). A back must never let
// a slide's card stop showing that slide's values, so: the Doppler's display, window and flow only change how the same reading is drawn (every Doppler slide but the EUS one, whose scope is the
// probe); the cross-section's vessel is offered unless the slide names its own place (`name`, `site`) or a before-and-after (`was`); FibroScan's organ only on a slide whose tiles name both the
// liver's and the spleen's stiffness; the scope's view never (no slide shows both the scope and the wall; each has its own slide).
export function slideOffers(kind: string | null | undefined, tool: Record<string, unknown> | undefined, tiles: unknown): boolean {
  const t = tool ?? {};
  switch (kind) {
    case 'doppler': return t.probe !== 'scope';
    case 'lumen': return t.name == null && t.site == null && t.was == null;
    case 'fibroscan': return Array.isArray(tiles) && tiles.includes('lsm') && tiles.includes('ssm');
    default: return false;
  }
}

/** What the slide itself says, to start a back from (so it never shows a choice the card is not showing). */
export function slideDefaults(tool: Record<string, unknown> | undefined): Partial<Tunes> {
  const t = tool ?? {};
  const mode: DopMode = t.mode === 'color' || t.mode === 'colour' || t.mode === 'velocity' ? 'velocity' : t.mode === 'variance' ? 'variance' : 'spectrum';
  return {
    doppler: { mode, invert: false, sweep: 3 },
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
