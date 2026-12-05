// The stain asked for that the figure is still getting ready (Mohammad, 4 Dec 2026: "a little loading thing on the stain pill selected one while it's loading, cuz it switches but nothing
// changes for a bit"). The pill marks its choice at once; the figure waits for the tissue plate painted in that stain's colours (a worker, 100 to 300 ms on a phone, longer the first time).
// The Lobule (lobule3d.ts stepStain) is the one writer; the stain pill (TopBar.tsx StainPill) reads it. Written only when it changes, never per frame.
import { create } from 'zustand';
import type { StainKind } from './trichrome.ts';

export const useStainWait = create<{ waiting: StainKind | null }>(() => ({ waiting: null }));

/** The stain the figure is waiting for, or null: a stain is asked (goal), the strands on screen do not wear it yet, and no plate bringing it is crossing in.
 *  Unseen (the Lobule not drawn), nothing waits. */
export function stainWaiting(goal: StainKind | null, strandStain: StainKind, crossingTo: StainKind | null, unseen: boolean): StainKind | null {
  if (unseen || goal === null || strandStain === goal || crossingTo === goal) return null;
  return goal;
}

/** Says what the figure waits for (a write only when it changes). */
export function setStainWaiting(w: StainKind | null): void {
  if (useStainWait.getState().waiting !== w) useStainWait.setState({ waiting: w });
}
