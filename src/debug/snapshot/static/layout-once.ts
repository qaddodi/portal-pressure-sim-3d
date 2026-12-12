// The static layout solve (part 2 of the StaticSlideRenderer, docs/snapshot.md "Static method"): the cards' keep-out claims and the figure's names are put to a fixed point in a bounded
// number of passes, none of which waits on a page timer. Before, the settle step of the snapshot host waited for the frames to place things: the chrome claims are read 260 ms of page time
// after a change (chrome-claims-writer.ts `later`), and the names are placed by LabelLayer's tags phase over several frames (a placement is a job that takes a frame's share, a name
// then fades in), looked at up to 14 times with a real pause and a wait for the loop to sleep between looks (host.ts settle), and the coordinator repeats settle, commit and quiet.
// What one pass here does: put the claims to what is painted now (`chromeClaims.rereadNow`, no 260 ms), mark the names' placement stale (`freshPlacement`: the controller solves
// again in its next tags phase, whole, in one share with no budget), finish the CSS transitions that end (a card's glide), ask one frame of the page (no figure draw) and read the result.
// It is a fixed point when the names' reading and the claims' boxes are the same two passes running and no painted chip is missing from the claims. Opt-in: `staticLayout.on` is false
// until the static method switches it on, so every other method waits as it did.
import { clock } from '../../../clock/frame.ts';
import { chromeClaims } from '../../../scene/labels/chrome-claims.ts';
import { freshPlacement, setLabelsShare } from '../../../scene/labels/ride.ts';
import { setCoveredLook } from '../../../boot/ready.ts';
import { readUiWalls } from '../../../scene/circuit/ui-walls.ts';
import { speedAnimations } from '../../../ui/debug/audit/speed.ts';
import { labelsKey, boxKey, staleWalls, note, SPEED } from '../host-lib.ts';
import type { Req } from '../coordinator.ts';
import { fixedPoint, type FixedPointResult } from './fixed-point.ts';

/** The module flag: off by default, so the host's settle and quiet are what they were. The static method sets it for its run (`setStaticLayout`) and puts it back. */
export const staticLayout = { on: false };
export const setStaticLayout = (on: boolean): void => { staticLayout.on = on; };
export const staticLayoutOn = (): boolean => staticLayout.on;

/** The most passes one solve takes. A placement is whole in one pass (no frame budget) and a name is fully in at once under the covered look, so 2 passes read a fixed point
 *  (the second equal to the first); the rest is room for a name whose box was measured only after its first place (a font, a form that widens). */
export const LAYOUT_MAX_PASSES = 6;

/** What the layout is, as one string: every name (opacity, place, size, words), the chrome's keep-out boxes and the painted chips that are not in them. */
export const layoutReading = (): string => `${labelsKey()}|${chromeClaims.boxes.map(boxKey).join(';')}|${staleWalls().length}`;

/** The CSS transitions and animations that have an end (a card's glide, a name's fade) are put at their end now; one that never ends (a loop) is left. */
export function finishCssNow(doc: Document = document): void {
  try {
    for (const a of doc.getAnimations()) {
      const end = a.effect?.getComputedTiming().endTime;
      if (typeof end === 'number' && Number.isFinite(end)) a.finish();
    }
  } catch { /* an animation that will not finish: left to run */ }
}

/** One page frame with no figure draw, and nothing else: the next tags phase (where LabelLayer places the names), or the end of the request. The frame is asked, never waited for on a timer. */
const oneFrame = (r: Req, tag: string): Promise<void> => new Promise((ok) => {
  const off = clock.on('tags', () => { off(); ok(); }, 99, { name: 'snapshot-layout-once' });
  r.onEnd(() => { off(); ok(); });
  clock.invalidate(tag, { draws: 'dom' });
});

/** The layout solve of a slide's cards and names: the names' placement made whole, the chrome's claims read at once, passes repeated to a fixed point (at most LAYOUT_MAX_PASSES).
 *  Resolves with the passes taken (frames of the page, not of the figure) and the real ms it took; says in the request's log what moved. Throws nothing: a layout that did not settle
 *  is reported by `converged`, and the host's own checks (stale chips, names still changing) still run after it. */
export async function solveLayoutOnce(r: Req): Promise<{ frames: number; ms: number; converged: boolean; why: string }> {
  const t0 = clock.nowReal();
  // (no person sees this page: the names are solved whole and come in at once, as the covered look does behind the loading cover; put back when the request ends)
  setCoveredLook(true); setLabelsShare(600000);
  let undo = freshPlacement();
  r.onEnd(() => { undo(); setCoveredLook(false); setLabelsShare(0); });
  const res: FixedPointResult = await fixedPoint(async (i) => {
    if (!r.live()) return 'cancelled';
    // (the chips as painted now, not as they were 260 ms after the last change)
    chromeClaims.rereadNow();
    finishCssNow(); speedAnimations(document, SPEED);
    // (a new placement pass: the controller marks its names stale and solves them again from the scene as it stands)
    if (i > 0) { undo(); undo = freshPlacement(); }
    await oneFrame(r, `snapshot-layout-${i}`);
    return layoutReading();
  }, {
    max: LAYOUT_MAX_PASSES,
    calm: 2,
    // (a painted chip the claims do not hold is not a fixed point: the claims are read again in the next pass)
    why: () => (staleWalls().length ? `${staleWalls().length} painted chip(s) are not in the keep-out list` : ''),
  });
  const ms = Math.round(clock.nowReal() - t0);
  note(`layout once: ${res.converged ? 'fixed point' : `not a fixed point (${res.why})`} in ${res.steps} pass(es), ${ms} ms; walls ${readUiWalls().length}`);
  return { frames: res.steps, ms, converged: res.converged, why: res.why };
}
