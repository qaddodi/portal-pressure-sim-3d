// The page's side of the procedure walk (proc-walk.ts has the rule): a picture "at the end of step k" is reached by pressing the talk's own Next, as a person does, until the procedure's card says
// step k is the one the figure stands on and the figure's sequence has stopped at its stop. Every press is the presenter's `move('next')`, which the procedure link takes first (ui/deck/proc-step.ts);
// a Next the link would not take (the procedure cannot play on this patient, the figure is not on the body) would LEAVE the slide, so it is refused by name before it is pressed.
import { useUi } from '../../ui/ui-store.ts';
import { useProc } from '../../ui/deck/procs-state.ts';
import { procCanStep } from '../../ui/deck/proc-step.ts';
import { viewAt } from '../../ui/deck/presenter-machine.ts';
import { sceneApi } from '../../scene/api.ts';
import { clock } from '../../clock/frame.ts';
import { untilReal, note } from './host-lib.ts';
import { tagged } from './pos-trace.ts';
import { nextMove, reached, settled, type ProcView } from './proc-walk.ts';
import { SnapshotError } from './types.ts';
import type { Req } from './coordinator.ts';

/** The longest the walk waits for one step's figure to land on its stop, ms of real time (the sequence runs at the page's fast time; a step is a few seconds of its own). */
const STEP_WAIT_MS = 60000;
/** The longest after a press that the walk waits for the procedure's card to answer it (the press has reached the link), ms of real time. */
const PRESS_WAIT_MS = 2500;

/** What the page says of the procedure now. */
export function procView(): ProcView {
  const p = useProc.getState();
  return { phase: p.phase, steps: p.steps.length, at: p.at, ring: p.ring, why: p.why, moving: !!sceneApi.procedure.driven?.moving };
}
const viewKey = (v: ProcView): string => `${v.phase}/${v.at}/${v.ring}/${v.moving ? 1 : 0}/${v.why}`;

/** The slide's procedure card, once the procedure link has put it up for this slide: false when the slide has no procedure. */
export async function procUp(slideKey: string, r: Req): Promise<boolean> {
  await untilReal(r, () => useProc.getState().key === slideKey && useProc.getState().steps.length > 0, 10000);
  return useProc.getState().key === slideKey && useProc.getState().steps.length > 0;
}

/** Presses Next until the figure stands at the end of step `want` (0 the first). 'arrived', or 'restart' when the slide stands past the step (the caller lands it again, before its procedure). */
export async function walkToStep(want: number, stop: number, beat: number, slideKey: string, r: Req): Promise<'arrived' | 'restart'> {
  if (!(await procUp(slideKey, r))) {
    if (!r.live()) return 'arrived';
    throw new SnapshotError('no-procedure', 'model', `the slide ${slideKey} has no procedure card, so it has no step ${want + 1}`);
  }
  const ui = useUi.getState;
  const t0 = clock.nowReal();
  for (let n = 0; n < 200 && r.live(); n++) {
    const v = procView(), m = nextMove(v, want);
    if (m.act === 'arrived') { note(`procedure: at the end of step ${want + 1} of ${v.steps} (${Math.round(clock.nowReal() - t0)} ms)`); return 'arrived'; }
    if (m.act === 'restart') { note(`procedure: ${m.why}: the slide is landed again`); return 'restart'; }
    if (m.act === 'refuse') throw new SnapshotError(m.code, 'model', m.why);
    if (m.act === 'wait') {
      // (the figure runs to the stop on the page's own frames; the card answers as it goes)
      const was = viewKey(v);
      await untilReal(r, () => viewKey(procView()) !== was, STEP_WAIT_MS);
      if (r.live() && viewKey(procView()) === was) throw new SnapshotError('step-stuck', 'model', `the procedure stood at "${m.why}" for ${STEP_WAIT_MS / 1000} s without changing`);
      continue;
    }
    // press: a Next the link would not take leaves the slide, so it is not pressed
    const here = ui().pos;
    if (here.stop !== stop || here.beat !== beat) throw new SnapshotError('wrong-beat', 'model', `the talk stands at ${here.stop}.${here.beat}, not ${stop}.${beat}, before step ${want + 1}`);
    const st = ui().stops, vw = st.length ? viewAt(st, here) : null;
    if ((vw?.scene?.view ?? 'body') !== 'body') throw new SnapshotError('procedure-off-body', 'model', `the slide's figure is not on the body (${vw?.scene?.view}), where the procedure plays`);
    if (!procCanStep(1)) throw new SnapshotError('procedure-will-not-step', 'model', `the procedure link would not take the Next before step ${want + 1} (it would leave the slide)`);
    const was = viewKey(v);
    note(`procedure: Next (the figure stands at step ${reached(v) + 1}, ${settled(v) ? 'still' : 'moving'}; going to step ${want + 1})`);
    const moved = tagged('walk step', () => ui().move('next'));
    if (!moved) throw new SnapshotError('procedure-ended', 'model', `Next did nothing before step ${want + 1}`);
    const after = ui().pos;
    if (after.stop !== stop || after.beat !== beat) throw new SnapshotError('procedure-left-slide', 'model', `the Next before step ${want + 1} moved the talk to ${after.stop}.${after.beat}`);
    await untilReal(r, () => viewKey(procView()) !== was, PRESS_WAIT_MS);
  }
  if (!r.live()) return 'arrived';
  throw new SnapshotError('step-stuck', 'model', `step ${want + 1} was not reached in 200 looks`);
}

/** The commit's own check: the procedure stands at the end of step `want` now, nothing moving. Throws `step-not-reached` naming what it stands at. */
export function checkStepReached(want: number): void {
  const v = procView(), m = nextMove(v, want);
  if (m.act === 'arrived') return;
  const why = m.act === 'wait' || m.act === 'restart' || m.act === 'refuse' ? m.why : m.act;
  const at = `phase ${v.phase}, step ${v.at + 1}, ring ${v.ring + 1}, ${v.moving ? 'moving' : 'still'}`;
  throw new SnapshotError('step-not-reached', 'commit', `the procedure is not at the end of step ${want + 1}: ${why} (${at})`);
}
