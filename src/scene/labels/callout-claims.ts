// The room the figure's callouts (a slide's marks, sites, steps, calipers and brackets: figure-cards.ts) have taken, as boxes in canvas px. Every other writer on the
// figure keeps off them: the anatomy's station names already do (their blockers); the Circuit's captions read the same list here, so a callout never lies on a caption.
// Callouts place first (they stand at a point the slide names), the captions stand round them.
import type { Box } from './geometry.ts';
import { boxesKey, claimStore } from './claim-store.ts';

/** A callout's leader on the canvas, [x0, y0, x1, y1]. */
export type Lead = readonly [number, number, number, number];
export const leadKey = (l: readonly Lead[]): string => l.map((x) => x.map(Math.round).join(',')).join(';');
interface Held { boxes: readonly Box[]; rings: readonly Box[]; leads: readonly Lead[] }
const store = claimStore<Held>({ boxes: [], rings: [], leads: [] }, (h) => `${boxesKey(h.boxes)}|${boxesKey(h.rings)}|${leadKey(h.leads)}`);

export const calloutClaims = {
  /** The boxes the callouts stand in now. */
  get boxes(): readonly Box[] { return store.now.boxes; },
  /**
   * The room each ring callout's ring has taken (a square round the ring): a wall for a name's BOX like every box above, but kept apart because the dots of what the ring
   * names stand INSIDE it by design (the portal tract's venule, arteriole and ductule under "Resistance"). A writer hands these to the solver as `encircled`, never as
   * `blockers`: a dot under a blocker has nothing to label and its name is hidden, which made the tract's names vanish the moment the callout's claim arrived (27 Nov).
   */
  get rings(): readonly Box[] { return store.now.rings; },
  /** The leaders the callouts draw (a step's number to each vessel it numbers, a mark's words to its point): a name never stands across one (the solver's `leads`). */
  get leads(): readonly Lead[] { return store.now.leads; },
  /** Written by the callouts' solve; a change tells the listeners (the captions place again at rest). */
  set(next: readonly Box[], ringRooms: readonly Box[] = [], lines: readonly Lead[] = []): void {
    store.put({ boxes: next.slice(), rings: ringRooms.slice(), leads: lines.slice() });
  },
  subscribe: store.subscribe,
};
