import { create } from 'zustand';
import { engine, latest, useEngine, tenthOf } from '../../engine/index.ts';
import { useParamsTick } from '../../engine/store.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { D_SURFACE } from '../motion.ts';
import { useShell } from '../shell/store.ts';
import { announce } from '../timeline/announce.ts';
import { stentedBy } from '../../engine/hv-flag.ts';
import { patient } from '../../engine/store.ts';
import { asPsg, type Explanation } from './model.ts';

interface WhyState {
  metric: string | null; state: 'loading' | 'ready' | 'failed'; result: Explanation | null;
  /** the patient has moved since this answer: it stays, faded, until the new one lands */
  stale: boolean;
}
export const useWhy = create<WhyState>(() => ({ metric: null, state: 'loading', result: null, stale: false }));

/** How long the patient must hold still before Why? is asked again (a slider's drag asks once, at its end): the surfaces' own time, so it lands with them. */
export const WHY_REASK_MS = D_SURFACE;

let asked = 0;
/** Ask the worker why `metric` is what it is; the answer replaces the one on show (a newer ask wins). */
async function ask(metric: string): Promise<void> {
  const n = ++asked;
  try {
    const { result } = (await engine().request({ type: 'explain', metric })) as unknown as { result?: Explanation };
    if (n !== asked || useWhy.getState().metric !== metric) return;
    if (!result) { useWhy.setState({ state: 'failed', stale: false }); return; }
    const said = stentedBy(patient.params) ? asPsg(result) : result;
    const first = useWhy.getState().state !== 'ready';
    useWhy.setState({ state: 'ready', result: said, stale: false });
    if (first) announce(`${said.label}. ${said.sentence}`);
  } catch {
    if (n === asked && useWhy.getState().metric === metric) useWhy.setState({ state: 'failed', stale: false });
  }
}

// While Why? is open it follows the patient (bug hunt 4 Dec, S-3: it was one answer for the moment it was opened, and stood under the live readout after a drug, a slider or another
// patient): the settings, the patient, or the explained number at its printed tenth changing fades the answer and asks again once they have held still WHY_REASK_MS.
let offWatch: (() => void) | null = null, timer: TimerId | null = null;
const metricNow = (metric: string): string => tenthOf((latest.frame?.metrics as Record<string, unknown> | undefined)?.[metric]);
function watch(metric: string): void {
  stopWatch();   // (also drops a re-ask the last metric left waiting: its ask would overtake this one's and leave "Calculating" up; 19 Dec review E-6)
  let sig = metricNow(metric);
  const moved = (): void => {
    if (useWhy.getState().metric !== metric) return;
    if (useWhy.getState().state === 'ready') useWhy.setState({ stale: true });
    if (timer != null) clock.cancel(timer);
    timer = clock.after(() => { timer = null; void ask(metric); }, WHY_REASK_MS, 'why-reask');
  };
  const offP = useParamsTick.subscribe(moved);
  const offE = useEngine.subscribe((s, p) => {
    if (s.presetId !== p.presetId) { moved(); return; }
    if (s.frames === p.frames) return;
    const now = metricNow(metric);
    if (now !== sig) { sig = now; moved(); }
  });
  const offS = useShell.subscribe((s) => { if (!s.panels.why) stopWatch(); });
  offWatch = () => { offP(); offE(); offS(); };
}
function stopWatch(): void { offWatch?.(); offWatch = null; if (timer != null) clock.cancel(timer); timer = null; }

/** Open Why? for a metric (a readout's "Why?" link). The same metric again closes it. The answer comes from the worker's `explain`, and is asked again while open. */
export async function openWhy(metric: string): Promise<void> {
  const sh = useShell.getState();
  if (sh.panels.why && useWhy.getState().metric === metric) { sh.closePanel('why'); return; }
  useWhy.setState({ metric, state: 'loading', result: null, stale: false });
  sh.open('why');
  watch(metric);
  await ask(metric);
}
