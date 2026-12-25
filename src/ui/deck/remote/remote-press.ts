// The fingers on the phone's picture of the big screen (docs/approved/lecture-remote.md): a tap, a hold that points, a drag that turns, two fingers that zoom and slide.
// An Apple Pencil always draws. Timers are handed in.
import type { TimerId } from '../../../clock/frame.ts';

/** A still finger lights the spotlight after this (shorter and it is a tap), one that moves this far first is turning the figure, and a held one says where it is this often. */
export const HOLD_MS = 220, SLIDE_PX = 8, REPEAT_MS = 500;   // lint-ok motion-literal: a finger's waits, not a motion

export interface Timers { afterReal(run: () => void, ms: number, tag: string): TimerId; every(run: () => void, ms: number, tag: string): TimerId; cancel(id: TimerId | null): void }
export interface Finger { pointerId: number; clientX: number; clientY: number; pointerType?: string }
/** `n` numbers the hold, so the computer drops a place that arrives after its lift. */
export interface PressHands {
  point(x: number, y: number, n: number): void; lift(n: number): void; tap(x: number, y: number): void
  /** a drag, by the px it moved since the last one */
  turn(dx: number, dy: number): void
  /** two fingers: the place midway between them, how far it moved and how much they spread since the last one */
  two(x: number, y: number, dx: number, dy: number, k: number): void
  /** with the pen out, one finger only draws */
  pen(): boolean; ink(x: number, y: number, start: boolean): void
  /** a Pencil touched the picture: the pen comes out */
  stylus(): void
}

/** Counted over the page's life, not one picture's: the computer remembers the last hold it saw lifted. */
let holds = 0;

export function createPress(hands: PressHands, timers: Timers) {
  // (`id` is null for no finger, never a number of its own: iPhone Safari numbers its touches with large negatives)
  let id: number | null = null, mode: 'wait' | 'point' | 'turn' | 'pinch' | 'draw' = 'wait', x = 0, y = 0, x0 = 0, y0 = 0, n = 0, gap = 0, mx = 0, my = 0;
  let wait: TimerId | null = null, repeat: TimerId | null = null;
  /** The second finger of a pinch, where it is. */
  let other: { id: number; x: number; y: number } | null = null;
  // (once a Pencil has touched, a finger never draws: the palm resting beside it leaves no mark)
  let pencil = false, byPencil = false;
  const place = (): void => hands.point(x, y, n);
  const start = (): void => {
    if (mode !== 'wait' || id === null) return;
    timers.cancel(wait);
    mode = 'point'; n = ++holds;
    place();
    // (a finger held still sends nothing of itself, and the computer lets go of a silent point)
    repeat = timers.every(place, REPEAT_MS, 'remote-point');
  };
  const rest = (): void => {
    timers.cancel(wait); timers.cancel(repeat);
    if (mode === 'point') hands.lift(n);
  };
  const end = (): void => { rest(); mode = 'wait'; id = null; other = null; };
  return {
    /** True when this finger is now followed (a third is not). */
    down(e: Finger): boolean {
      if (e.pointerType === 'pen') {
        if (mode === 'draw' && byPencil && id !== null) return false;
        // (whatever a finger or palm was doing stops: the Pencil takes the picture)
        end(); pencil = byPencil = true;
        id = e.pointerId; x = e.clientX; y = e.clientY; mode = 'draw';
        hands.stylus(); hands.ink(x, y, true);
        return true;
      }
      if (id === null) {
        if (hands.pen() && pencil) return false;
        id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; byPencil = false;
        if (hands.pen()) { mode = 'draw'; hands.ink(x, y, true); return true; }
        mode = 'wait';
        wait = timers.afterReal(start, HOLD_MS, 'remote-point');
        return true;
      }
      if (other || mode === 'draw') return false;
      rest();
      mode = 'pinch'; other = { id: e.pointerId, x: e.clientX, y: e.clientY };
      gap = Math.hypot(x - other.x, y - other.y); mx = (x + other.x) / 2; my = (y + other.y) / 2;
      return true;
    },
    move(e: Finger): void {
      if (mode === 'pinch') {
        if (other && e.pointerId === other.id) { other.x = e.clientX; other.y = e.clientY; }
        else if (e.pointerId === id) { x = e.clientX; y = e.clientY; }
        else return;
        if (!other) return;
        const now = Math.hypot(x - other.x, y - other.y), cx = (x + other.x) / 2, cy = (y + other.y) / 2;
        const k = gap > 0 && now > 0 ? now / gap : 1;
        if (k !== 1 || cx !== mx || cy !== my) hands.two(cx, cy, cx - mx, cy - my, k);
        gap = now; mx = cx; my = cy;
        return;
      }
      if (e.pointerId !== id) return;
      const dx = e.clientX - x, dy = e.clientY - y;
      x = e.clientX; y = e.clientY;
      if (mode === 'draw') hands.ink(x, y, false);
      else if (mode === 'point') place();
      else if (mode === 'turn') hands.turn(dx, dy);
      else if (Math.hypot(x - x0, y - y0) > SLIDE_PX) { timers.cancel(wait); mode = 'turn'; hands.turn(x - x0, y - y0); }
    },
    up(e: Finger): void {
      if (mode === 'pinch') {
        // (one finger left after a pinch does nothing more: it is neither a tap nor a turn)
        if (other && e.pointerId === other.id) other = null;
        else if (e.pointerId === id) { if (other) { id = other.id; x = other.x; y = other.y; other = null; } else end(); }
        return;
      }
      if (e.pointerId !== id) return;
      const tapped = mode === 'wait';
      end();
      if (tapped) hands.tap(x0, y0);
    },
    /** The press is over without any lift being a tap (the system took it, the screen went black, the page is leaving). */
    cancel: end,
  };
}
