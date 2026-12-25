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
let started = false, running = false;
/** A run again this often, so a phone that slows as it warms shows it; the report keeps the first and the latest few. */
export const AGAIN_MS = 60_000, KEPT = 8;
const history: (readonly [number, number])[] = [];
/** Runs the calibration in the quiet background (STEPS steps of REPS runs each), then again every AGAIN_MS through `every`. Started once a page. */
export function startCalibration(now: () => number, every?: (run: () => void, ms: number) => void): void {
  if (started) return;
  started = true;
  const run = (delayMs: number): void => {
    if (running) return;
    running = true;
    const times: number[] = [];
    whenQuiet(() => {
      times.push(timeKernel(now));
      if (times.length < STEPS) return false;
      running = false;
      keep(now, trimmedMean(times));
      return true;
    // (a patient who never stops moving must not stop the readings: they are what tells a warm phone apart)
    }, { tag: 'calibrate', delayMs, maxWaitMs: 10_000 });
  };
  run(4000);
  every?.(() => run(0), AGAIN_MS);
}
function keep(now: () => number, ms: number): void {
  result = ms;
  history.push([Math.round(now() / 1000), ms]);
  if (history.length > KEPT) history.splice(1, 1);
}
const NOW_WARM = 3, NOW_MS = 30, NOW_RUNS = 100;
/** One reading at once (about 30 ms), for a report opened or copied: the quiet background may not have had a turn, and a slowed phone shows at that moment. */
export function calibrateNow(now: () => number): number {
  for (let r = 0; r < NOW_WARM; r++) sink += kernel();
  const t0 = now();
  let runs = 0;
  do { sink += kernel(); runs++; } while (now() - t0 < NOW_MS && runs < NOW_RUNS);
  const ms = (now() - t0) / runs;
  keep(now, ms);
  return ms;
}
/** The kernel's time on this device (ms a run), or null before it has run. */
export const calibrationMs = (): number | null => result;
/** The readings through the session, [seconds since the page began, ms a run]. */
export const calibrationHistory = (): readonly (readonly [number, number])[] => history;
/** One line once there are two readings: "calibration through the session (ms at seconds): 0.28 at 6, 0.39 at 186 (...)". */
export function historyLine(h: readonly (readonly [number, number])[]): string {
  if (h.length < 2) return '';
  const rows = h.map(([at, ms]) => `${ms.toFixed(2)} at ${at}`).join(', ');
  return `calibration through the session (ms at seconds): ${rows} (a rise is the phone slowing its processor: heat or Low Power Mode, not the app)`;
}
/** "calibration: the fixed kernel takes 2.10 ms here, 1.00 in node: this device runs node's work 2.1x slower", or a line saying it has not run yet. */
export function calibrationLine(ms: number | null): string {
  if (ms === null) return 'calibration: the fixed kernel has not run yet (it runs in the background a few seconds after the start)';
  const f = ms / KERNEL_NODE_MS;
  return `calibration: the fixed kernel takes ${ms.toFixed(2)} ms here, ${KERNEL_NODE_MS.toFixed(2)} in node: node's ms times ${f.toFixed(1)} is this device's (the walk in node assumes 2.0)`;
}
