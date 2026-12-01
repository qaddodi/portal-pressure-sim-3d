// The engine side of the curve's and the menu's work: the presenter's ctx.run is the engine's 'sequence' message (kept apart from data.ts so the pure part loads in node).
// It runs on the sweep engines (side-run.ts), never the live one, so a slide's chart never pauses the figure.
import type { RunFn, SlideState } from './data.ts';
import { sideRun } from './side-run.ts';

/** The engine's 'sequence' as the presenter's ctx.run asks it: a missing `from` means the slide's own state. */
export function engineRun(slide: SlideState | null): RunFn {
  return (steps, from) => sideRun(steps, from === undefined ? slide?.base ?? slide?.snap ?? null : from);
}
