// The Blood menu's choices (main.js bloodItems): the moving blood (chevrons, all or the key routes only) and what the
// figure shows beside it (pressure values, potential collaterals, organ names). Kept in localStorage like the other settings. The words are
// app's (tests/blood-options.test.ts finds each in main.js when PPS_2D_REPO is set).
import { create } from 'zustand';
import { STORAGE_PREFIX } from '../../state/storage-scope.ts';

export interface BloodChoice {
  /** Moving blood: chevrons that point the way blood moves in each vessel, orange where the flow is reversed */
  chevrons: boolean;
  /** Key chevrons only: just the main routes, not every vessel (always while presenting) */
  keyChevrons: boolean;
  /** Pressure values: the number beside each vessel's name */
  chips: boolean;
  /** Potential collaterals: dotted routes that open with pressure */
  collaterals: boolean;
  /** Organ names: the caption on each organ */
  labels: boolean;
}
// Flow arrows start on the main routes (owner, 1 Dec 2026 3:28 PM ET: "just keep main routes as default, and move the selection to settings"; docs/approved/show-menu.md)
export const BLOOD_DEFAULT: Readonly<BloodChoice> = { chevrons: true, keyChevrons: true, chips: true, collaterals: false, labels: true };

const KEY = `${STORAGE_PREFIX}blood`;
function load(): BloodChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<BloodChoice> | null;
    if (raw && typeof raw === 'object') {
      const kept = { ...BLOOD_DEFAULT, ...Object.fromEntries(Object.entries(raw).filter(([k, v]) => k in BLOOD_DEFAULT && typeof v === 'boolean')) };
      // (a choice saved before the Main routes default: the flow arrows start on Main routes once; a choice made in Settings since is kept)
      return (raw as { flowMain?: unknown }).flowMain === true ? kept : { ...kept, chevrons: true, keyChevrons: true };
    }
  } catch { /* storage unavailable or not JSON */ }
  return { ...BLOOD_DEFAULT };
}

interface BloodState extends BloodChoice {
  set(patch: Partial<BloodChoice>): void;
  /** The same change for this visit only: nothing is saved (a capture page's flow arrows; the viewer's own saved Blood choices are not touched). */
  setUnsaved(patch: Partial<BloodChoice>): void;
}
export const useBlood = create<BloodState>((set, get) => ({
  ...load(),
  set(patch) {
    set(patch);
    const { chevrons, keyChevrons, chips, collaterals, labels } = get();
    try { localStorage.setItem(KEY, JSON.stringify({ chevrons, keyChevrons, chips, collaterals, labels, flowMain: true })); } catch { /* storage unavailable */ }
  },
  setUnsaved: (patch) => set(patch),
}));
