// Timed tests measure a fresh run again before they fail (root-cause audit, 5 Dec 2026): micro-step-budget and the other files of the serial lane failed in
// pre-push and passed alone. The serial lane already runs them one at a time, but a cloud container shares its host's CPU, so a step can stall on a CPU that
// was taken from it, not on its own work. A wall-clock budget judges the code only when the time is the code's: so a run that is over its budget is run
// again, fresh, up to `tries` times, and the test judges the best run. The first run is the cold one, so a test that passes cold is judged exactly as before;
// a real regression is over the budget on every run and still fails. Every file in tests/serial-lane.json times through here (tests/serial-lane.test.ts).
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

/** Runs `measure` (a whole, fresh measurement) until `ok` holds, at most `tries` times; returns the first run that is ok, else the run with the lowest `score`. */
export function steady<T>(measure: () => T, ok: (t: T) => boolean, score: (t: T) => number, tries = 3): T {
  let best: T | undefined, bestScore = Infinity;
  for (let i = 0; i < tries; i++) {
    const t = measure();
    if (ok(t)) return t;
    const s = score(t);
    if (s < bestScore) { best = t; bestScore = s; }
  }
  return best as T;
}

/** The milliseconds each call of `step` took, until it says it is done (`step` returns true while there is more). */
export function stepTimes(step: () => boolean): number[] {
  const ms: number[] = [];
  for (;;) { const t = performance.now(); const more = step(); ms.push(performance.now() - t); if (!more) return ms; }
}

/** The wall milliseconds of one call. */
export function timeOf(fn: () => void): number {
  const t = performance.now(); fn(); return performance.now() - t;
}

/** `steady` for a measurement that awaits. */
export async function steadyAsync<T>(measure: () => Promise<T>, ok: (t: T) => boolean, score: (t: T) => number, tries = 3): Promise<T> {
  let best: T | undefined, bestScore = Infinity;
  for (let i = 0; i < tries; i++) {
    const t = await measure();
    if (ok(t)) return t;
    const s = score(t);
    if (s < bestScore) { best = t; bestScore = s; }
  }
  return best as T;
}

/** A part over its ceiling: its name, and the line that says by how much. */
export interface Over { key: string; line: string }

/**
 * Walk up to `tries` times in fresh processes and keep only what is over in EVERY walk: a part the code made slow is slow each time, one a neighbour on the CPU or a garbage
 * collection made slow once is not (11 Dec: beside other tests the frame walk failed on a different part each run, and passed alone). Stops at the first walk with nothing over.
 * The lines are the last walk's.
 */
export async function overInEveryWalk<T>(walk: () => Promise<T>, over: (t: T) => Over[], tries = 3): Promise<{ last: T; over: string[] }> {
  let keep: Map<string, string> | null = null, last: T | undefined;
  for (let i = 0; i < tries; i++) {
    last = await walk();
    const now = new Map(over(last).map((o) => [o.key, o.line]));
    keep = keep ? new Map([...now].filter(([k]) => keep!.has(k))) : now;
    if (!keep.size) break;
  }
  return { last: last!, over: [...keep!.values()] };
}

/** The line a stopwatch warning starts with, so the gate can list them (scripts/gate-lib.mjs stopwatchLines). */
export const STOPWATCH = 'STOPWATCH:';
// (owner, 22 Dec: stopwatch tests warn instead of failing the check, PPS_STOPWATCH=warn in both gates; a run by hand still fails)
export function stopwatch(ok: boolean, line: string): void {
  if (ok) return;
  if (process.env.PPS_STOPWATCH !== 'warn') assert.fail(line);
  console.log(`${STOPWATCH} ${line.replaceAll('\n', ' ')}`);
}
