// The fingers on the phone's picture of the big screen (docs/approved/lecture-remote.md): a tap, a hold that points, a drag that moves the figure, two fingers that turn and zoom it.
// An Apple Pencil always draws. Timers are handed in.
import type { TimerId } from '../../../clock/frame.ts';

/** A still finger lights the spotlight after this (shorter and it is a tap), one that moves this far first is moving the figure, and a held one says where it is this often. */
export const HOLD_MS = 220, SLIDE_PX = 8, REPEAT_MS = 500;   // lint-ok motion-literal: a finger's waits, not a motion

export interface Timers { afterReal(run: () => void, ms: number, tag: string): TimerId; every(run: () => void, ms: number, tag: string): TimerId; cancel(id: TimerId | null): void }
export interface Finger { pointerId: number; clientX: number; clientY: number; pointerType?: string }
/** `n` numbers the hold, so the computer drops a place that arrives after its lift. */
export interface PressHands {
  point(x: number, y: number, n: number): void; lift(n: number): void; tap(x: number, y: number): void
  /** two fingers: the travel they share since the last one, which turns the figure */
  turn(dx: number, dy: number): void
  /** a move or a zoom: its place, how far it moved and how much two fingers spread since the last one (one finger's drag spreads by 1) */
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
  let id: number | null = null, mode: 'wait' | 'point' | 'move' | 'pinch' | 'draw' = 'wait', x = 0, y = 0, x0 = 0, y0 = 0, n = 0, gap = 0, mx = 0, my = 0;
  let wait: TimerId | null = null, repeat: TimerId | null = null;
  /** The second finger of a pinch, where it is. */
  let other: { id: number; x: number; y: number } | null = null;
  // (where each of the two began, by finger, and the travel they have shared so far: what is left of the midpoint's move slides the figure)
  const from = new Map<number, [number, number]>();
  let sx = 0, sy = 0;
  const shared = (p: number, q: number): number => (p * q > 0 ? Math.sign(p) * Math.min(Math.abs(p), Math.abs(q)) : 0);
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
      from.clear(); from.set(id, [x, y]); from.set(other.id, [other.x, other.y]); sx = sy = 0;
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
        const a = from.get(id!)!, b = from.get(other.id)!;
        const tx = shared(x - a[0], other.x - b[0]), ty = shared(y - a[1], other.y - b[1]);
        const dx = cx - mx - (tx - sx), dy = cy - my - (ty - sy);
        if (tx !== sx || ty !== sy) hands.turn(tx - sx, ty - sy);
        if (k !== 1 || dx || dy) hands.two(cx, cy, dx, dy, k);
        sx = tx; sy = ty;
        gap = now; mx = cx; my = cy;
        return;
      }
      if (e.pointerId !== id) return;
      const dx = e.clientX - x, dy = e.clientY - y;
      x = e.clientX; y = e.clientY;
      if (mode === 'draw') hands.ink(x, y, false);
      else if (mode === 'point') place();
      else if (mode === 'move') hands.two(x, y, dx, dy, 1);
      else if (Math.hypot(x - x0, y - y0) > SLIDE_PX) { timers.cancel(wait); mode = 'move'; hands.two(x, y, x - x0, y - y0, 1); }
    },
    up(e: Finger): void {
      if (mode === 'pinch') {
        // (one finger left after a pinch does nothing more: it is neither a tap nor a move)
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
