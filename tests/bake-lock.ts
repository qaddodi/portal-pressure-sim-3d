// One bake at a time. `ensureChartsBaked` (baked-decks.ts) is called at the top of every test file that reads the decks' baked chart data; node --test starts those files side by side, and on a tree
// whose bake is stale each of them started its own bake of the same decks: 25 files, 25 bakes writing the same files, a 600 s test timing out inside the helper (notes-recorded, 13 Dec batch run).
// The first file to take the lock bakes; the others wait for it and read what it made. The lock is a directory (making one is atomic), kept by the process that holds it.
import { mkdirSync, rmSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const sleepSync = (ms: number): void => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const alive = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };

/** A lock nobody holds any more: its process is gone, or it is older than `staleMs` (a bake that long has failed). */
function stale(dir: string, staleMs: number): boolean {
  try {
    const pid = Number(readFileSync(join(dir, 'pid'), 'utf8'));
    if (Number.isFinite(pid) && pid > 0 && !alive(pid)) return true;
    return Date.now() - statSync(dir).mtimeMs > staleMs;
  } catch { return false; }
}

/** Runs `work` while holding the lock `dir`. While another process holds it, waits (polling `done`: true once what the holder makes is there, then returns without working). */
export function withBakeLock(dir: string, done: () => boolean, work: () => void, opts: { pollMs?: number; staleMs?: number } = {}): void {
  const pollMs = opts.pollMs ?? 1500, staleMs = opts.staleMs ?? 30 * 60_000;
  for (;;) {
    try { mkdirSync(dir); } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      if (stale(dir, staleMs)) { rmSync(dir, { recursive: true, force: true }); continue; }
      sleepSync(pollMs);
      if (done()) return;
      continue;
    }
    try {
      writeFileSync(join(dir, 'pid'), String(process.pid));
      // (another process may have finished the bake between the caller's check and this lock)
      if (!done()) work();
    } finally { rmSync(dir, { recursive: true, force: true }); }
    return;
  }
}
