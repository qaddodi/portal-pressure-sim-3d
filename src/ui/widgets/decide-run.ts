// Where the Decide cards' sweeps run (widgets/decide.tsx): on engines of their own (engine/pool.ts enginePool.cards), never the live one, so the figure's clock never pauses
// for a sweep (each step settles the
// model, about 0.4 s of work). A sweep's steps are cut in three runs of neighbouring steps, one per engine, all at once: a run's first step starts from the patient's snapshot as a whole sweep's first
// does, and every step carries its whole change, so the numbers are the same as one chain's (tests/decide-cards.test.ts) and the card fills in about a third of the time.
// The engines start on the first
// sweep (never at boot) and are let go after IDLE_MS with nothing to do.
import { enginePool, type Second } from '../../engine/pool.ts';
import { sequencer } from '../../decks/hp/numbers.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import type { RunFn, State } from '../charts/curve/data.ts';

export const IDLE_MS = 30000;

/** Cuts n steps into at most k runs of neighbours, as even as they come: [start, end) pairs, none empty. */
export function cut(n: number, k: number): [number, number][] {
  const out: [number, number][] = [], m = Math.min(k, n);
  for (let j = 0; j < m; j++) out.push([Math.floor((j * n) / m), Math.floor(((j + 1) * n) / m)]);
  return out;
}

interface Lane { c: Second; queue: Promise<unknown>; busy: number; rest: TimerId | undefined }
let lanes: Lane[] | null = null;
let nextReq = 1;
const lanesOf = (): Lane[] => (lanes ??= enginePool.cards.map((c) => ({ c, queue: Promise.resolve(), busy: 0, rest: undefined })));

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
  const end = () => { if (--l.busy === 0) l.rest = clock.after(() => { if (l.busy === 0) l.c.dispose(); }, IDLE_MS, 'cards-engine-rest'); };
  l.queue = job.then(end, end);
  return job;
}

/** The cards' RunFn (curve/data.ts): a missing `from` is the patient's snapshot; the steps are shared out over the engines and put back in order. */
export function cardsRun(snap: unknown): RunFn {
  return (steps, from) => {
    const base = from === undefined ? snap : from, ls = lanesOf();
    if (!steps.length) return Promise.resolve([]);
    return Promise.all(cut(steps.length, ls.length).map(([a, b], j) => runOn(ls[j]!, steps.slice(a, b), base))).then((parts) => parts.flat(), () => null);
  };
}
