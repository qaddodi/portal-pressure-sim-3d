// The scene's frame as a list of systems (R6), all run in order (never `a() || b()`); the strongest answer sets the frame's ask and pace.
// Each says HOW it moves, so no motion is asked at the display's rate by default, and whether it leaves the organ pass alone.

// 'loop' never ends and no picture waits for it: the clock's ambient pace. 'fast-loop' is one at MICRO_AMBIENT_FPS, so its drops and
// waves do not step. 'change' is on its way somewhere (an ease, a build, a dive): the display's rate.
export type Motion = 'rest' | 'loop' | 'fast-loop' | 'change';
const RANK: Record<Motion, number> = { rest: 0, loop: 1, 'fast-loop': 2, change: 3 };
/** The one of two answers that asks more of the clock. */
export const stronger = (a: Motion, b: Motion): Motion => (RANK[b] > RANK[a] ? b : a);
/** A system with no loop of its own: whatever moves in it is on its way somewhere. */
export const changing = (moving: boolean): Motion => (moving ? 'change' : 'rest');
/** A system whose motion is, at times, only its loop: `loopOnly` says so of this frame's. */
export const motionOf = (moving: boolean, loopOnly: boolean, loop: 'loop' | 'fast-loop'): Motion => (!moving ? 'rest' : loopOnly ? loop : 'change');

export interface FrameSystem<C> {
  readonly id: string;
  step(ctx: C): Motion;
  /** whether what it moved this frame leaves the organ pass's picture as it was (organ-still.ts): the kept picture stands only when every mover says so */
  sparesOrgans(): boolean;
}

/** What the scene's systems hand each other within one frame (the time, and what an earlier system worked out that a later one needs). */
export interface FrameCtx {
  /** page time of this frame, ms */
  now: number;
  /** ms since the last scene update (at most 100) */
  dt: number;
}

/**
 * Runs every system once, in order. Returns the strongest motion among them; `movers` (when given) is filled with the ids of the ones that move
 * (?perf names them: a figure that never rests is found by name).
 */
export function runSystems<C>(systems: readonly FrameSystem<C>[], ctx: C, totals: Record<string, number>, now: () => number, movers?: string[]): Motion {
  let motion: Motion = 'rest';
  if (movers) movers.length = 0;
  for (const s of systems) {
    const t0 = now();
    const m = s.step(ctx);
    if (m !== 'rest') { motion = stronger(motion, m); movers?.push(s.id); }
    totals[s.id] = (totals[s.id] ?? 0) + (now() - t0);
  }
  return motion;
}

/** What each system cost since the last read of `totals` (ms, only those that cost anything), and `was` moves on to now: one frame's share of the running totals, for ?perf. */
export function partsSince(totals: Readonly<Record<string, number>>, was: Map<string, number>): [string, number][] {
  const out: [string, number][] = [];
  for (const k in totals) { const v = totals[k]!, d = v - (was.get(k) ?? 0); if (d > 0) out.push([k, d]); was.set(k, v); }
  return out;
}
