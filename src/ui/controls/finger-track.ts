// A finger on a slider's track: the one row's touch (controls/SliderRow.tsx). Kept in its own file so node reads it without the row's JSX.
import { dotAtValue, grabOffset, gripReach, valueAtX, type Range, type ScrubHands } from '../surface/gesture.ts';

/** A finger on a slider's track (07 interactions I-05, 3 Dec 2026; docs/approved/sliders.md "the whole 44 px row height to press"). A native range moves on iOS only from its
 *  28 px thumb; here a finger or a pen anywhere on the track's 44 px box sets the value from where it lands (or takes the dot where it is, within gripReach) and follows
 *  it until it lets go, through the one press-and-drag of a track (surface/gesture.ts scrub). A mouse keeps the browser's own range. */
export interface FingerTrack {
  /** The track's box and its thumb's width (CSS --tw), or null when it is not laid out. */
  box(): { left: number; width: number; thumb: number } | null;
  range(): Range;
  /** The value shown now. */
  value(): number;
  /** The track is not the slider's now (− and + lie over it). */
  off(): boolean;
  start(): void;
  move(v: number): void;
  end(): void;
}
export function fingerHands(t: FingerTrack): ScrubHands {
  let off = 0, last = NaN;
  const go = (x: number) => {
    const b = t.box();
    if (!b) return;
    const v = valueAtX(x - off, b.left, b.width, b.thumb, t.range());
    if (v !== last) { last = v; t.move(v); }
  };
  return {
    down(e) {
      if (e.pointerType === 'mouse' || t.off()) return false;
      const b = t.box();
      if (!b) return false;
      const r = t.range();
      off = grabOffset(e.clientX, dotAtValue(t.value(), b.left, b.width, b.thumb, r), gripReach(e.pointerType));
      last = t.value();
      t.start();
      go(e.clientX);
    },
    move(e) { go(e.clientX); },
    up() { t.end(); },
  };
}
