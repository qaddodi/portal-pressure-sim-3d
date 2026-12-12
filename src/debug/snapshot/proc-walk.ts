// The snapshot host's walk through a slide's procedure (docs/snapshot.md, "Procedure steps"), pure of the page: which key to press next, from what the procedure's card says (ui/deck/procs-state.ts)
// and whether its figure has stopped moving. The procedure is guided by Next (ui/deck/procs-link.ts): the first Next puts the catheter in to step 1's stop, each Next after it plays one step,
// and the Next after the last leaves the slide. A picture "at the end of step k" is the page as it stands once the figure has landed on step k's stop and nothing moves, which is where a person's
// Next leaves it. A Node test drives it (tests/snapshot-proc-walk.test.ts).

/** What the page says of the procedure now. */
export interface ProcView {
  /** the card's phase (procs-state.ts): 'idle' cannot play on this patient, 'wait' not started or between the run and its reading, 'play' a step is the one aimed at, 'done' played through */
  phase: 'idle' | 'wait' | 'play' | 'done';
  /** the steps the card lists (the reading after the run counts) */
  steps: number;
  /** the step the figure is on (-1 none yet) and the one Next navigated to (the ring) */
  at: number;
  ring: number;
  /** why it cannot play on this patient ('' it can) */
  why: string;
  /** the figure's sequence is still running to its stop */
  moving: boolean;
}

export type ProcMove =
  | { act: 'arrived' }
  /** the step is not there yet: look again when the page changes */
  | { act: 'wait'; why: string }
  | { act: 'press' }
  /** the slide has gone past the step (or played through): it is left and landed again, before its procedure */
  | { act: 'restart'; why: string }
  | { act: 'refuse'; code: string; why: string };

/** The last step the figure has been sent to (-1: none, the slide as it landed). */
export function reached(v: ProcView): number {
  if (v.phase === 'done') return v.steps - 1;
  if (v.phase === 'play') return v.ring;
  return v.at;
}

/** Whether the figure stands on the step it was sent to, nothing moving. */
export function settled(v: ProcView): boolean {
  if (v.moving) return false;
  if (v.phase === 'play') return v.at === v.ring;
  return true;
}

/** What to do next to stand at the end of step `want` (0 the first). */
export function nextMove(v: ProcView, want: number): ProcMove {
  if (v.steps <= 0) return { act: 'refuse', code: 'no-procedure', why: 'the slide has no procedure steps on its card' };
  if (want < 0 || want >= v.steps) return { act: 'refuse', code: 'bad-step', why: `the procedure has ${v.steps} step(s); step ${want + 1} is not one` };
  if (v.phase === 'idle' || (v.why && v.phase === 'wait' && v.at < 0)) return { act: 'refuse', code: 'procedure-cannot-play', why: v.why || 'the procedure cannot play on this patient' };
  const at = reached(v);
  if (at > want) return { act: 'restart', why: `the procedure stands at step ${at + 1}, past step ${want + 1}` };
  if (v.phase === 'done' && at < want) return { act: 'restart', why: 'the procedure is played through' };
  if (at === want) return settled(v) ? { act: 'arrived' } : { act: 'wait', why: `step ${want + 1} is still playing` };
  return settled(v) ? { act: 'press' } : { act: 'wait', why: `step ${at + 1} is still playing` };
}
