// The pixel ratio the figure draws at now: written by the Figure detail effect (Stage.tsx), read by the Canvas as its `dpr`.
// R3F sets the Canvas's `dpr` again on every size change, so the prop must always carry the live ratio or a resize undoes the pixel budget.
let at = 0;
const subs = new Set<() => void>();

/** The ratio the figure draws at now; 0 before the Figure detail effect has set one. */
export const liveDpr = (): number => at;

/** Tells `f` whenever the live ratio changes; returns the way to stop. */
export function onLiveDpr(f: () => void): () => void {
  subs.add(f);
  return () => { subs.delete(f); };
}

export function setLiveDpr(d: number): void {
  if (d === at) return;
  at = d;
  for (const f of [...subs]) f();
}
