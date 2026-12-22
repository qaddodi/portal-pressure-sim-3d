// One finger on the phone's picture of the big screen (docs/approved/lecture-remote.md): let go at once it is a tap, held or slid it points. The timers are handed in.
import type { TimerId } from '../../../clock/frame.ts';

/** A still finger lights the spotlight after this (shorter and it is a tap), a finger that moves this far lights it at once, and a held one says where it is this often. */
export const HOLD_MS = 220, SLIDE_PX = 8, REPEAT_MS = 500;   // lint-ok motion-literal: a finger's waits, not a motion

export interface Timers { afterReal(run: () => void, ms: number, tag: string): TimerId; every(run: () => void, ms: number, tag: string): TimerId; cancel(id: TimerId | null): void }
export interface Finger { pointerId: number; clientX: number; clientY: number }
/** `n` numbers the hold, so the computer drops a place that arrives after its lift. */
export interface PressHands { point(x: number, y: number, n: number): void; lift(n: number): void; tap(x: number, y: number): void }

/** Counted over the page's life, not one picture's: the computer remembers the last hold it saw lifted. */
let holds = 0;

export function createPress(hands: PressHands, timers: Timers) {
  // (`id` is null for no finger, never a number of its own: iPhone Safari numbers its touches with large negatives)
  let id: number | null = null, on = false, x = 0, y = 0, x0 = 0, y0 = 0, n = 0, wait: TimerId | null = null, repeat: TimerId | null = null;
  const place = (): void => hands.point(x, y, n);
  const start = (): void => {
    if (on || id === null) return;
    timers.cancel(wait);
    on = true; n = ++holds;
    place();
    // (a finger held still sends nothing of itself, and the computer lets go of a silent point)
    repeat = timers.every(place, REPEAT_MS, 'remote-point');
  };
  const end = (): void => {
    timers.cancel(wait); timers.cancel(repeat);
    if (on) hands.lift(n);
    on = false; id = null;
  };
  return {
    /** True when this finger is the one now followed (a second finger is not). */
    down(e: Finger): boolean {
      if (id !== null) return false;
      id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY;
      wait = timers.afterReal(start, HOLD_MS, 'remote-point');
      return true;
    },
    move(e: Finger): void {
      if (e.pointerId !== id) return;
      x = e.clientX; y = e.clientY;
      if (on) place();
      else if (Math.hypot(x - x0, y - y0) > SLIDE_PX) start();
    },
    up(e: Finger): void {
      if (e.pointerId !== id) return;
      const tapped = !on;
      end();
      if (tapped) hands.tap(x0, y0);
    },
    /** The press is over without the finger's lift being a tap (the system took it, the screen went black, the page is leaving). */
    cancel: end,
  };
}
