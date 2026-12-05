// The stain asked for that the figure is still getting ready (Mohammad, 4 Dec 2026: "a little loading thing ... while it's loading, cuz it switches but nothing changes for a bit"; 5 Dec:
// "the loading for every stain while it loads instead of being in the pill, make it similar to the loading lobule pill"). The figure waits for the tissue plate painted in that stain's
// colours (a worker, 100 to 300 ms on a phone, longer the first time). The wait is shown by the app's one wait cue (ui/shell/wait-cue.ts, the "Preparing the lobule..." note), never inside
// the stain pill, and the same for every stain: this file is the one place that begins and ends it.
// The Lobule (lobule3d.ts stepStain) is the one writer. Written only when it changes, never per frame.
import { create } from 'zustand';
import { waitCue, type Cue } from '../../ui/shell/wait-cue.ts';
import type { StainKind } from './trichrome.ts';

export const useStainWait = create<{ waiting: StainKind | null }>(() => ({ waiting: null }));

/** The stain the figure is waiting for, or null: a stain is asked (goal), the strands on screen do not wear it yet, and no plate bringing it is crossing in.
 *  Unseen (the Lobule not drawn), nothing waits. */
export function stainWaiting(goal: StainKind | null, strandStain: StainKind, crossingTo: StainKind | null, unseen: boolean): StainKind | null {
  if (unseen || goal === null || strandStain === goal || crossingTo === goal) return null;
  return goal;
}

/** What the cue says it is preparing, for every stain that can wait (Gross never does): "Preparing the H&E stain…". */
export const STAIN_CUE_WHAT: Record<StainKind, string> = { hne: 'the H&E stain', trichrome: 'the trichrome stain', reticulin: 'the reticulin stain' };

// (the cue of the wait now on: the shared note, which shows only when the wait passes its 300 ms and eases out when it ends, so a quick stain shows nothing)
let cue: Cue | null = null;

/** Says what the figure waits for (a write only when it changes) and shows or ends the one wait cue with it. */
export function setStainWaiting(w: StainKind | null): void {
  if (useStainWait.getState().waiting === w) return;
  useStainWait.setState({ waiting: w });
  cue?.(); cue = w === null ? null : waitCue(STAIN_CUE_WHAT[w]);
}
