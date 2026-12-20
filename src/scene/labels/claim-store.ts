// One store for every room a writer on the figure claims (the callouts, the ©, the chrome, the scope ring, the probe): set, read, listen.
// They were five hand copies that had drifted (19 Dec review C-14: the scope's set told no one, so a layer at rest never heard it move).
import type { Box } from './geometry.ts';

/** A box as a short text, rounded to the pixel: two boxes with the same key are the same room. */
export const boxKey = (b: Box): string => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`;
/** A list of boxes as one key. */
export const boxesKey = (b: readonly Box[]): string => b.map(boxKey).join(';');

export interface ClaimStore<T> {
  /** What is claimed now. */
  readonly now: T;
  /** Takes `next` when its key differs from what is held, and tells every listener; returns whether it changed. */
  put(next: T): boolean;
  subscribe(fn: () => void): () => void;
}

/** A store of `T`, compared by `key` (a change by less than a pixel is no change). */
export function claimStore<T>(first: T, key: (v: T) => string): ClaimStore<T> {
  let held = first, heldKey = key(first);
  const subs = new Set<() => void>();
  return {
    get now() { return held; },
    put(next) {
      const k = key(next);
      if (k === heldKey) return false;
      held = next; heldKey = k;
      for (const f of [...subs]) f();
      return true;
    },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}

/** A store of boxes, the common case. */
export const boxStore = (): ClaimStore<readonly Box[]> => claimStore<readonly Box[]>([], boxesKey);
