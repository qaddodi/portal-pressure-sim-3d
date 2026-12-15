// Long work cut into short turns (Print notes, owner 15 Dec 2026: "the app freezes while the printing is preparing?").
// A page made in a frame of the app's own origin runs on the app's one main thread: its layout, its drawing and its writing were each one long task (the Lobule's sheets 50 s in one,
// every page's drawing half a second in one), and the app could not draw or hear a tap until each had ended. Work that cannot leave the main thread (it reads the page's layout) asks
// `turn.due()` between its small steps and, when its turn is spent, awaits `turn.rest()`: a task of its own after the ones waiting (clock/idle.ts nextTask), so the app's frames and taps
// run between two turns. A turn is TURN_MS of real time, never page time: the audit's speed mode must not lengthen a held page.
import { clock } from './frame.ts';
import { nextTask } from './idle.ts';
import { STEP_CAP_MS } from './budget.ts';

/** The most real time, ms, that long work keeps the main thread before it rests: the background slot's step cap (clock/budget.ts), so a turn of this work holds the page no longer than
 *  any other background step. */
export const TURN_MS = STEP_CAP_MS;

/** One piece of long work's turns. `due()` is cheap (one clock read): ask it as often as there is a step to take. */
export interface Turn {
  /** True when this turn has run its TURN_MS: rest before the next step. */
  due(): boolean;
  /** Lets the page have the main thread (a task of its own), then starts a new turn. */
  rest(): Promise<void>;
  /** Rests only when the turn is spent. */
  give(): Promise<void> | null;
  /** The longest turn so far, ms of real time (what a test holds to the cap). */
  readonly longest: number;
  /** Turns taken. */
  readonly turns: number;
}

/** A new piece of long work's turns. `now` and `next` are the clock's real time and its next task (stand-ins in the tests). */
export function turns(o: { ms?: number; now?: () => number; next?: () => Promise<void> } = {}): Turn {
  const ms = o.ms ?? TURN_MS, now = o.now ?? (() => clock.nowReal()), next = o.next ?? nextTask;
  let start = now(), longest = 0, count = 1;
  const due = (): boolean => now() - start >= ms;
  const rest = async (): Promise<void> => {
    longest = Math.max(longest, now() - start);
    await next();
    start = now(); count++;
  };
  return {
    due, rest,
    give: () => (due() ? rest() : null),
    get longest() { return Math.max(longest, now() - start); },
    get turns() { return count; },
  };
}

/** Runs a walk written as a generator (each `yield` is a point where it may rest) to its end in turns. */
export async function inTurns<T>(walk: Generator<unknown, T, void>, turn: Turn): Promise<T> {
  for (;;) {
    const r = walk.next();
    if (r.done) return r.value;
    if (turn.due()) await turn.rest();
  }
}
