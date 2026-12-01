// The gallery's section (Cards or Readings) and the readings pinned over the Mac's left column (readings-list.ts), kept on this device, one set for every patient. Its own store,
// read in with the widget cards' screen part, so the boot never loads it (tests/boot-entry.test.ts).
import { create } from 'zustand';
import { STORAGE_PREFIX } from '../../state/settings.ts';
import { MAX_READINGS, isReading, toggleReading, type ReadingKey } from './readings-list.ts';

/** The gallery's two sections, the words in its head (never a fifth tab: a raised control holds four parts at most). */
export type Section = 'cards' | 'readings';

const KEY = `${STORAGE_PREFIX}widgets.readings.v1`;
function load(): ReadingKey[] {
  try { const o: unknown = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(o) ? o.filter(isReading).slice(0, MAX_READINGS) : []; } catch { return []; }
}
function save(ks: readonly ReadingKey[]) { try { localStorage.setItem(KEY, JSON.stringify(ks)); } catch { /* kept for this visit */ } }

interface ReadingsStore {
  section: Section;
  /** the readings pinned at the top of the Mac's left column, in the order pinned */
  readings: ReadingKey[];
  setSection(s: Section): void;
  /** pin or take off; `max`: the most this screen holds (readings-list.ts maxReadings) */
  toggleReading(k: ReadingKey, max: number): void;
  /** the reading flying from the gallery to its place in the column (rec 82): its tile there stands unseen until the still lands on it */
  landing: ReadingKey | null;
  /** the reading that came into the column under a still: it does not rise in again */
  landed: ReadingKey | null;
}
export const useReadings = create<ReadingsStore>((set, get) => ({
  section: 'cards',
  readings: load(),
  landing: null,
  landed: null,
  setSection: (section) => set({ section }),
  toggleReading: (k, max) => { const readings = toggleReading(get().readings, k, max); save(readings); set({ readings }); },
}));
