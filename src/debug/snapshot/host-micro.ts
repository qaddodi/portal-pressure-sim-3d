// The snapshot host's steps for the Lobule and the Sinusoid (microscopy). Their parts are made once per page, in slices, in the background slot and in the plate, weld and ink workers; on a software
// renderer that is minutes, so this kind of target has a deadline of its own and says what it is on while it waits (`cel.microWhat`), reaching the log the runner keeps with a failure. An error the
// scene throws while it waits ends the wait at once with its stack, never after the deadline. A revisit of a built view is fast and takes the ordinary deadline.
import { clock } from '../../clock/frame.ts';
import { cel, sceneApi } from '../../scene/api.ts';
import { useShell } from '../../ui/shell/store.ts';
import { goToView } from '../../ui/shell/view-actions.ts';
import { setStainPick } from '../../ui/shell/figure-switch.ts';
import { until } from '../../ui/debug/audit/capture-settle.ts';
import { lookCapture } from '../../scene/gl/look-hook.ts';
import { afterReal, note } from './host-lib.ts';
import { SnapshotError, type MicroTarget } from './types.ts';
import type { Req } from './coordinator.ts';

/** First build of the parts on a page: the longest the wait may take (real ms). */
export const MICRO_COLD_MS = 15 * 60 * 1000;
/** After the parts are built the view still lays its pictures up in bands and paints its strands again (finite, but about 100 slow frames on a software renderer): the quiet wait for it. */
export const MICRO_QUIET_MS = 3 * 60 * 1000;
/** A page whose parts are built already: a visit is a view change and a few frames. */
export const MICRO_WARM_MS = 60000;
/** (the Lobule's own parts are all its picture needs: the sinusoid's shapes are made later, in a quiet slot, and the Sinusoid view asks for them itself) */
export const microWarm = (view: MicroTarget['view'] = 'lobule'): boolean => cel.primedFor(view);
export const microDeadline = (view: MicroTarget['view'] = 'lobule'): number => (microWarm(view) ? MICRO_WARM_MS : MICRO_COLD_MS);

/** Rejects with the page's own error (message and stack) the moment the scene throws, until the request ends. */
function errorWatch(r: Req): Promise<never> {
  return new Promise<never>((_, no) => {
    const fail = (why: string, stack: string): void => { note(why); no(new SnapshotError('scene-error', 'ui', stack.split('\n').slice(0, 8).join('\n'))); };
    const onErr = (e: ErrorEvent): void => { fail(`uncaught error: ${e.message}`, `${e.message}${e.error?.stack ? `\n${String(e.error.stack)}` : ''}`); };
    const onRej = (e: PromiseRejectionEvent): void => { const m = String((e.reason as Error)?.stack ?? e.reason); fail(`unhandled rejection: ${m.split('\n')[0]}`, m); };
    window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
    r.onEnd(() => { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); });
  });
}

/** The view asked for, the parts made, the "Preparing…" cue gone and a figure drawn in the view: with a log line each time the preparation's stage changes. */
export async function showMicro(t: MicroTarget, r: Req): Promise<void> {
  const warm = microWarm(t.view);
  note(`${warm ? 'warm' : 'first'} visit: ${t.view} asked (stage: ${cel.microWhat || 'not started'})`);
  setStainPick(t.stain);
  const failed = errorWatch(r);
  failed.catch(() => undefined);
  // (urgent: a person is about to look, so the weld plan is wanted now and the job is rushed; the background slot being shut does not hold a rushed job)
  sceneApi.prepareMicro();
  if (useShell.getState().view !== t.view && !goToView(t.view)) throw new SnapshotError('view-refused', 'ui', `the ${t.view} view is not drawn yet`);
  let last = '';
  const stage = clock.every(() => {
    const w = cel.primedFor(t.view) ? 'primed' : cel.microWhat || 'not started';
    if (w !== last) { last = w; note(`stage: ${w}${document.querySelector('.sh-waitcue') ? ' (cue up)' : ''}`); }
  }, 250);
  r.onEnd(() => { clock.cancel(stage); });
  const d0 = lookCapture.draws;
  try {
    await Promise.race([failed, until(() => useShell.getState().view === t.view && cel.primedFor(t.view) && !document.querySelector('.sh-waitcue'), microDeadline())]);
  } finally { clock.cancel(stage); }
  if (!r.live()) return;
  if (useShell.getState().view !== t.view) throw new SnapshotError('view-refused', 'ui', `the page stayed on ${useShell.getState().view}`);
  if (!cel.primedFor(t.view) || document.querySelector('.sh-waitcue')) {
    const cue = document.querySelector('.sh-waitcue') ? ', its "Preparing" cue is up' : '';
    throw new SnapshotError('micro-not-ready', 'ui', `the ${t.view} was still being made (${cel.microWhat || 'not started'}${cue})`);
  }
  note(`primed; cue gone; draws since the visit began: ${lookCapture.draws - d0}`);
  void afterReal;
}

/** The record the commit checks: the view, the patient, the parts primed, no cue. */
export function finishMicro(t: MicroTarget): void {
  if (useShell.getState().view !== t.view) throw new SnapshotError('wrong-view', 'commit', `asked for ${t.view}, the page shows ${useShell.getState().view}`);
  if (!cel.primedFor(t.view)) throw new SnapshotError('micro-not-ready', 'commit', `the ${t.view} is not primed (${cel.microWhat || 'not started'})`);
  if (document.querySelector('.sh-waitcue')) throw new SnapshotError('micro-not-ready', 'commit', 'a "Preparing…" cue is up');
}
