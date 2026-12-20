// Where a time-lapse slide's days end the camera (original presenter.js lapseCam), with no scene in it: planned from the copied slide alone, so a node test reads it.
import type { Shot } from '../../scene/camera/shots.ts';
import { slideShot } from './plan.ts';
import type { CopiedSlide } from './types.ts';

const same = (a: readonly number[], b: readonly number[]) => a.every((v, i) => v === b[i]);
const sameShot = (a: Shot, b: Shot) => a.r === b.r && a.yaw === b.yaw && a.pitch === b.pitch && same(a.target, b.target) && same(a.half, b.half);

/**
 * Where a slide's days end the camera, or null (original lapseCam, and pushTo's own conditions): the slide names `lapse.cam`, is not a visual or a catheter slide (those drive their own
 * camera), is on the anatomy (not the Circuit, not the lobule or sinusoid: a push is a move on the plate), and the framing is not the one it already has.
 */
export function pushShotOf(s: CopiedSlide): Shot | null {
  const cam = (s.lapse as { cam?: unknown } | null | undefined)?.cam;
  if (cam == null || s.visual || s.cath || s.view === 'circuit') return null;
  try {
    // (both through the slide's own pipeline, C-05: the push end keeps the stations the slide labels, and is compared with the shot the slide really lands on, its frame fix and turn included)
    const end = slideShot(s, cam as CopiedSlide['cam']), own = slideShot(s);
    if (end.cam.kind !== 'body' || own.cam.kind !== 'body') return null;
    return sameShot(end.shot, own.shot) ? null : end.shot;
  } catch { return null; }   // (a name neither app has: tests/deck-plan fails it; here the camera simply stays)
}
