// How wide an EMBOLIZED vessel is drawn while it thins (docs/approved/embolized-vessel.md). The model closes an occluded collateral at once (its diameter is 0 the frame the procedure applies it);
// what is drawn eases from the width it had to the thinnest the width rule allows (diameter 0: the vessel shader's own floor), and back when the occlusion is undone, so the width never snaps.
// Pure and tiny, like tract-override.ts: the vessel-data texture (vessel-data.ts) reads it, the scene (vessels/embolized-tracks.ts) writes it.
interface Ease { /** 0 as it was, 1 as thin as it goes */ k: number; /** the vessel is embolized now (it is going to 1) */ goal: boolean }
const m = new Map<string, Ease>();
let version = 0;
/** Where vessel `id` stands: `k` of the way to the thinnest width, `goal` whether it is going there (false: it is coming back). k 0 and no goal lets it go. */
export function setEmbolWidth(id: string, k: number, goal: boolean): void {
  const e = m.get(id);
  if (!e) { if (k <= 0 && !goal) return; m.set(id, { k, goal }); version++; return; }
  if (e.k === k && e.goal === goal) return;
  e.k = k; e.goal = goal;
  if (k <= 0 && !goal) m.delete(id);
  version++;
}
/** Bumps whenever any width moved (the vessel texture refills when it does). */
export const embolWidthVersion = (): number => version;
export const hasEmbolWidth = (): boolean => m.size > 0;
export const embolWidthIds = (): IterableIterator<[string, Ease]> => m.entries();
/** The diameter drawn (mm): `d` the model's now, `open` the one the vessel last had while open. Going to thin it is `open` shrinking to 0 (the thinnest); coming back it is the model's open `d` growing from 0. */
export function embolDrawnD(d: number, open: number, e: Ease): number {
  if (e.k >= 1) return e.goal ? d : 0;
  return (e.goal ? open : d) * (1 - e.k);
}
