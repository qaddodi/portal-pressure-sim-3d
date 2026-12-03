// A label solve spread over frames. The solver (solver.ts solveSteps) ends a step after each label's try;
// this takes steps until a frame's share of time is spent and gives the answer when the last is done.
// The answer is the one `solve` gives (the same steps, run in pieces): only when it arrives changes. A frame always takes at least one step.
import { clock } from '../../clock/frame.ts';

/** What one frame spends on a label solve before it leaves the rest to the next (the shape tracks' too, vessels/shape-track.ts: the render needs most of a frame on a phone). */
export const SOLVE_BUDGET_MS = 3;

export class SolveJob<T> {
  private readonly steps: Generator<void, T, void>;
  /** How many steps it took in all (the tests count them). */
  count = 0;
  /** How many frames' shares it took. */
  frames = 0;
  constructor(steps: Generator<void, T, void>) { this.steps = steps; }

  /** This frame's share: the answer when the job is done, null while it is not. `now` is the clock's (a test gives its own). */
  run(budgetMs: number = SOLVE_BUDGET_MS, now: () => number = () => clock.now()): T | null {
    const end = now() + budgetMs;
    this.frames++;
    do {
      const r = this.steps.next();
      this.count++;
      if (r.done) return r.value;
    } while (now() < end);
    return null;
  }
}
