// The calibration number (spike plan, 10 Dec, section E4). The frame budgets are phone ms, and the walk in node holds the same parts to half of them because node "runs about twice a phone";
// that factor was read off two numbers (tamponade 395 against 256, the Doppler 42 against 20 to 30). This measures it: one fixed piece of script work, the kind the figure does (float arithmetic
// over typed arrays, a little allocation), timed on the device in the quiet background and printed in ?perf beside its time in node. The device's time over node's is the factor.
// The kernel never changes: a change makes every printed factor before it meaningless. Pure apart from the job that runs it.
import { whenQuiet } from './idle.ts';

/** The kernel's time in node on the cloud container where it was set (10 Dec 2026, node 22.23, 4 cores, idle: 0.86 to 0.90 ms a run over three processes, after 50 warm runs). */
export const KERNEL_NODE_MS = 0.88;
/**
 * Runs of the kernel in one timed step, and timed steps. A step stays well under the background step cap (one run: about 0.9 ms in node, 2 on a phone). Safari's timer is coarse (1 ms), so
 * the answer is the mean of the steps with the slowest quarter left out (another task that cut in), never the best one: the best of coarse readings is biased low.
 */
export const REPS = 1, STEPS = 24;

/** The fixed work: about 0.9 ms in node. Returns a number so the work cannot be skipped. */
export function kernel(): number {
  const n = 4096;
  const a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = Math.sin(i * 0.01); b[i] = Math.cos(i * 0.013); }
  let acc = 0;
  for (let r = 0; r < 56; r++) {
    for (let i = 1; i < n - 1; i++) {
      const x = a[i - 1]! * 0.25 + a[i]! * 0.5 + a[i + 1]! * 0.25, y = b[i]! + x * 0.1;
      b[i] = Math.sqrt(x * x + y * y) * 0.7;
      acc += b[i]!;
    }
    const v = { x: acc, y: r };   // (a little garbage, as a frame makes)
    acc = v.x * 1e-6 + v.y;
  }
  return acc;
}

/** (where the kernel's answers go, so no run of it can be optimised away) */
export let sink = 0;
/** Times REPS runs of the kernel with `now` (ms); returns ms a run. */
export function timeKernel(now: () => number): number {
  const t0 = now();
  for (let r = 0; r < REPS; r++) sink += kernel();
  return (now() - t0) / REPS;
}


/** The mean of `ms` with the slowest quarter left out. Pure. */
export function trimmedMean(ms: readonly number[]): number {
  const s = [...ms].sort((a, b) => a - b), keep = s.slice(0, Math.max(1, Math.ceil(s.length * 0.75)));
  return keep.reduce((a, b) => a + b, 0) / keep.length;
}
let result: number | null = null;
let started = false;
/** Runs the calibration in the quiet background (STEPS steps of REPS runs each). Once a page. */
export function startCalibration(now: () => number): void {
  if (started) return;
  started = true;
  const times: number[] = [];
  whenQuiet(() => {
    times.push(timeKernel(now));
    if (times.length < STEPS) return false;
    result = trimmedMean(times);
    return true;
  }, { tag: 'calibrate', delayMs: 4000 });
}
/** The kernel's time on this device (ms a run), or null before it has run. */
export const calibrationMs = (): number | null => result;
/** "calibration: the fixed kernel takes 2.10 ms here, 1.00 in node: this device runs node's work 2.1x slower", or a line saying it has not run yet. */
export function calibrationLine(ms: number | null): string {
  if (ms === null) return 'calibration: the fixed kernel has not run yet (it runs in the background a few seconds after the start)';
  const f = ms / KERNEL_NODE_MS;
  return `calibration: the fixed kernel takes ${ms.toFixed(2)} ms here, ${KERNEL_NODE_MS.toFixed(2)} in node: node's ms times ${f.toFixed(1)} is this device's (the walk in node assumes 2.0)`;
}
