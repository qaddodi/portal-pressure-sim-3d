// Each history or tutorial patient starts in its own model. Keep the results in source order even when a long course finishes last.
import { availableParallelism } from 'node:os';
import { Worker, parentPort, workerData } from 'node:worker_threads';

if (workerData?.repin === import.meta.url) {
  const port = /** @type {import('node:worker_threads').MessagePort} */ (parentPort);
  port.on('message', async (job) => {
    const mod = await import(workerData.module);
    port.postMessage(await mod[workerData.fn](job));
  });
}

export async function patientRuns(module, fn, jobs, label) {
  const results = new Array(jobs.length);
  const workers = [];
  let next = 0, finished = 0;
  const start = () => /** @type {Promise<void>} */ (new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { repin: import.meta.url, module, fn } });
    workers.push(w);
    let index;
    const send = () => {
      if (next >= jobs.length) { resolve(); return; }
      index = next++;
      w.postMessage(jobs[index]);
    };
    w.on('error', reject);
    w.on('exit', (code) => reject(new Error(`${label} worker exited before completing its jobs (${code})`)));
    w.on('message', (answer) => {
      results[index] = answer;
      console.log(`${label} ${++finished}/${jobs.length}`);
      send();
    });
    send();
  }));
  try {
    await Promise.all(Array.from({ length: Math.min(4, availableParallelism(), jobs.length) }, start));
    return results;
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
}
