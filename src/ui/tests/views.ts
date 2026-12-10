// Each Tests tab's inner view (Ascites: Abdomen | Fluid balance, Kidney: Blood | Sodium | Fluid, Doppler's display, IR's Curves sweep), held here and not in the pane.
// A pane unmounts when another tab is picked (and when the card closes), so a view kept in the pane's own useState went back to its first one each time the tab came back
// (Mohammad, 10 Dec: "when i switch a tab ... and come back i wanna be in the tab i was in"). The IR view, the FibroScan organ and the scope's site were already held in stores; these were not.
// Held for the page's life (as the IR view and the FibroScan organ are), not across a reload. A slide's own card keeps its view to itself (`own`), so a slide never moves the Tests card's.
import { useState } from 'react';
import { create } from 'zustand';

interface Views { at: Record<string, string>; set(key: string, v: string): void; }
export const useViews = create<Views>((set) => ({ at: {}, set: (key, v) => set((s) => (s.at[key] === v ? s : { at: { ...s.at, [key]: v } })) }));

/** A pane's inner view, as useState, but remembered under `key` while the pane is away. A remembered view the pane does not offer now reads as `first`, and is kept for when it does. */
export function useView<T extends string>(key: string, first: T, ok: readonly T[], own = false): [T, (v: T) => void] {
  const kept = useViews((s) => s.at[key]);
  const [mine, setMine] = useState<T>(first);
  if (own) return [mine, setMine];
  const v = kept !== undefined && (ok as readonly string[]).includes(kept) ? (kept as T) : first;
  return [v, (x: T) => useViews.getState().set(key, x)];
}
