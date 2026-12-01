// A virtual clock for a run timed by the wall that must take no real time and come out the same every build (the lecture notes' procedure graphs, ui/charts/baked/notes-make.ts).
// It stands in for performance.now and setInterval for the length of the run and puts them back after; it lives here because only src/clock/ touches the page's timers (tests/one-time.test.ts).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The worker's own clock on a virtual one, for a run of the live model that is timed by the wall (a procedure's graph: the frames after a change are posted every 99 ms of the clock the page's
 * worker keeps, and its easing is in the wall's milliseconds). The core's interval is driven by hand, 33 ms a tick, so the run is the same
 *  every build and takes no real time; the clock is put back after. */
export async function onVirtualClock<T>(fn: (advance: (ms: number) => Promise<void>) => Promise<T>): Promise<T> {
  const g = globalThis as Any, perf = g.performance, was = { now: perf.now, si: g.setInterval, ci: g.clearInterval };
  let now = 0, id = 1;
  const timers = new Map<number, { fn: () => void; ms: number; at: number }>();
  perf.now = () => now;
  g.setInterval = (f: () => void, ms: number) => { const k = id++; timers.set(k, { fn: f, ms, at: now + ms }); return k; };
  g.clearInterval = (k: number) => { timers.delete(k); };
  try {
    return await fn(async (ms) => {
      for (const end = now + ms; now < end;) {
        now += 33;
        for (const t of [...timers.values()]) if (now >= t.at) { t.at += t.ms; t.fn(); }
        for (let i = 0; i < 4; i++) await Promise.resolve();   // (the core's queue of messages: a setParams sent in a tick is taken before the next)
      }
    });
  } finally { perf.now = was.now; g.setInterval = was.si; g.clearInterval = was.ci; }
}
