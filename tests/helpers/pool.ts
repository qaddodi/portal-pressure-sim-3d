// Runs a long test's independent jobs on every core: each worker takes the next job when it is free (docs/ci-gate.md, "Long tests").
import { availableParallelism } from 'node:os';
import { Worker, parentPort } from 'node:worker_threads';

/** The answers in the jobs' own order. A job that throws, or a worker that dies, fails the whole call. */
export async function pooled<J, R>(worker: URL, jobs: readonly J[], size = Math.min(4, availableParallelism())): Promise<R[]> {
  const out = new Array<R>(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, () => new Promise<void>((done, fail) => {
    const w = new Worker(worker);
    let at = -1;
    const give = (): void => { if (next >= jobs.length) { at = -1; void w.terminate(); done(); return; } at = next++; w.postMessage(jobs[at]); };
    w.on('message', (m: R) => { out[at] = m; give(); });
    w.once('error', fail);
    w.once('exit', (code) => { if (at >= 0) fail(new Error(`a test worker stopped with code ${code}`)); });
    give();
  })));
  return out;
}

/** The worker's side: `run` answers one job. */
export function serve<J, R>(run: (job: J) => R | Promise<R>): void {
  parentPort!.on('message', (job: J) => { void (async () => { parentPort!.postMessage(await run(job)); })(); });
}
