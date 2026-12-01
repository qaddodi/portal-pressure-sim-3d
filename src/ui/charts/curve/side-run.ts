// Where a curve's or a menu's steps run, slide card and gallery card alike: on engines of their own (engine/pool.ts enginePool.sweeps), never the live one, so the
// figure's clock never pauses for a sweep (each step settles the model, about 0.4 s of work). A chain is cut in up to three runs, one per engine, all at once, but
// only where a step starts again from the start state (`restart`) and so owes nothing to the step before: each run then gives the same numbers, to the last bit, as
// the one chain the page ran before and the bake runs (charts/baked/make.ts; tests/side-run.test.ts). A chain with no such step (a course's days, a sweep whose points
// follow on) runs whole on one engine. The engines start on the first sweep (never at boot) and are let go after IDLE_MS with nothing to do. A phone runs one sweep engine, never three
// (Fable second card review, rec 62: three more engines beside the live one and the figure is the memory that gets an iPhone's page reloaded, and the app must never reload): every
// run then goes, one after the other, to that one engine, and gives the same numbers.
import { enginePool, type Second } from '../../../engine/pool.ts';
import { sequencer } from '../../../decks/hp/numbers.ts';
import { clock, type TimerId } from '../../../clock/frame.ts';
import type { State } from './data.ts';
import { useUi } from '../../ui-store.ts';
import { isPhone, type DeviceClass } from '../../layout/device.ts';

export const IDLE_MS = 60000;

type Step = { restart?: unknown; preset?: unknown; restoreStep?: unknown } | null | undefined;
/** Where a chain may be cut: a step that starts again from the start state. A preset on such a step starts from a fresh engine in a chain but from the start state at the head of a
 *  run, so with a start state it is no cut; a chain that reuses an earlier step's state (`restoreStep`) is never cut. */
export function cutsOf(steps: readonly unknown[], base: unknown): number[] {
  const ss = steps as readonly Step[];
  if (ss.some((s) => s?.restoreStep != null)) return [];
  const out: number[] = [];
  for (let i = 1; i < ss.length; i++) if (ss[i]?.restart && (!ss[i]?.preset || base == null)) out.push(i);
  return out;
}
/** The chain cut in at most k runs, [start, end) pairs as even as its cuts allow, none empty. */
export function pieces(steps: readonly unknown[], base: unknown, k: number): [number, number][] {
  const n = steps.length, can = cutsOf(steps, base), at: number[] = [];
  for (let j = 1; j < k; j++) {
    const want = (j * n) / k;
    let best: number | null = null;
    for (const c of can) if (c > (at.at(-1) ?? 0) && (best == null || Math.abs(c - want) < Math.abs(best - want))) best = c;
    if (best != null && !at.includes(best)) at.push(best);
  }
  at.sort((a, b) => a - b);
  const edges = [0, ...at, n];
  return edges.slice(1).map((e, j) => [edges[j]!, e] as [number, number]).filter(([a, b]) => b > a);
}

interface Lane { c: Second; queue: Promise<unknown>; busy: number; rest: TimerId | undefined }
let lanes: Lane[] | null = null;
let nextReq = 1;
const lanesOf = (): Lane[] => (lanes ??= enginePool.sweeps.map((c) => ({ c, queue: Promise.resolve(), busy: 0, rest: undefined })));
const quietest = (ls: Lane[]): Lane => ls.reduce((a, b) => (b.busy < a.busy ? b : a));
/** How many sweep engines this screen runs: one on a phone, all three elsewhere (rec 62). */
export const sweepEnginesFor = (device: DeviceClass): number => (isPhone(device) ? 1 : enginePool.sweeps.length);

/** One run on one engine, after what it is already doing: every step's state, in order. */
function runOn(l: Lane, steps: unknown[], base: unknown): Promise<State[]> {
  l.busy++; clock.cancel(l.rest); l.rest = undefined;
  const job = l.queue.then(async () => {
    const reqId = nextReq++, seq = sequencer(reqId);
    l.c.subscribe((m) => seq.message(m as Parameters<typeof seq.message>[0])); // (lives for the page) the engine's one callback; the next run on it replaces it
    l.c.post({ type: 'sequence', steps, reqId, ...(base ? { base } : {}) });
    try { await seq.done; } finally { l.c.idle(); }
    return steps.map((_, i) => seq.results[i]! as unknown as State);
  });
  const end = () => { if (--l.busy === 0) l.rest = clock.after(() => { if (l.busy === 0) l.c.dispose(); }, IDLE_MS, 'sweep-engine-rest'); };
  l.queue = job.then(end, end);
  return job;
}

/** A chain of steps from `base` (null or undefined: a fresh model) on the sweep engines: every step's state in order, or null when the engine failed. */
export function sideRun(steps: unknown[], base: unknown): Promise<State[] | null> {
  if (!steps.length) return Promise.resolve([]);
  const ls = lanesOf().slice(0, sweepEnginesFor(useUi.getState().device)), ps = pieces(steps, base, ls.length);
  // (the busiest engines get the later runs: a lone run goes to the quietest)
  const order = [...ls].sort((a, b) => a.busy - b.busy);
  return Promise.all(ps.map(([a, b], j) => runOn(ps.length === 1 ? quietest(ls) : order[j]!, steps.slice(a, b), base))).then((parts) => parts.flat(), () => null);
}
