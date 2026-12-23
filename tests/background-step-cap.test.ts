// No background step holds the page (spike plan, 10 Dec, guard G2). A step of a background job is one task between two frames, so a long one is a held page whatever the job is: the
// tamponade line ran as one 395 ms step on an iPhone, the micro build 32 ms, each catheter 18 to 23 in node. Those were found one at a time, each guarded alone. Here every job of the
// page's one background slot that node can run is started the way the app starts it and run to its end in a fresh process (tests/background-steps-walk.ts), and EVERY step is held to the
// step cap (clock/budget.ts STEP_CAP_MS, halved for node). Every job is registered (clock/jobs.ts: the slot's tag is typed by it), and one that cannot run in node says why there, so a job is
// never left out of this walk by oversight. Where a step is still over the cap today, its measured ceiling is in tests/budgets.json (STEP_MAX_MS, by job and step): those only go down, and
// the goal is none. Run: node --test tests/background-step-cap.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { budgetTable } from './budgets.ts';
import { JOBS, type JobEntry } from '../src/clock/jobs.ts';
import { nodeMs, STEP_CAP_MS } from '../src/clock/budget.ts';
import { bakedFirst, busyWords, loadFactor } from './walk-load.ts';
import { overInEveryWalk, type Over, stopwatch } from './timing.ts';
import type { StepsWalk } from './background-steps-walk.ts';

const CEILING = budgetTable(import.meta.url, 'STEP_MAX_MS');
const cap = nodeMs(STEP_CAP_MS);
const run = promisify(execFile);
const cold = async (): Promise<StepsWalk> => {
  const { stdout } = await run(process.execPath, [fileURLToPath(new URL('./background-steps-walk.ts', import.meta.url))], { maxBuffer: 1 << 26, timeout: 300_000 });
  return JSON.parse(stdout.trim().split('\n').pop()!) as StepsWalk;
};

/** A step's name: the job's tag and what it said it was doing, cut at a comma (a label may carry a number: "lobule first frame, most in hepatocytes 9 ms"). */
export const stepKey = (tag: string, what: string): string => {
  const w = what.split(',')[0]!.trim();
  return w === tag || !w ? tag : `${tag}: ${w}`;
};
/** Every step over its ceiling: the cap, or the step's own measured ceiling where it has one, held at the machine's load while the walk ran (tests/walk-load.ts). */
export function overCeiling(w: StepsWalk): Over[] {
  const out: Over[] = [], load = loadFactor(w.load);
  for (const s of w.stats) {
    for (const [what, ms] of Object.entries(s.overBy ?? {})) {
      const key = stepKey(s.tag, what), ceil = (CEILING[key] ?? cap) * load;
      if (ms > ceil) out.push({ key, line: `${key}: ${ms.toFixed(1)} ms (ceiling ${ceil.toFixed(1)} at load ${load.toFixed(2)})` });
    }
  }
  return out;
}

test('every background job is registered, and every one node can run runs to its end', { timeout: 900_000 }, async () => {
  await bakedFirst();
  const { last: w, over } = await overInEveryWalk(cold, overCeiling);
  if (process.env.STEPS_LOG) for (const s of w.stats) console.log(s.tag, s.steps, s.worstStepMs.toFixed(1), JSON.stringify(s.overBy));
  assert.equal(w.pending, 0, 'every job finished');
  const ran = new Set(w.stats.map((s) => s.tag));
  for (const t of ran) assert.ok(t in JOBS, `job ${t} is not in clock/jobs.ts`);
  const missing = (Object.entries(JOBS) as [string, JobEntry][]).filter(([t, e]) => e.notInNode === null && !ran.has(t)).map(([t]) => t);
  assert.deepEqual(missing, [], 'a job marked as runnable in node did not run in the walk: start it in tests/background-steps-walk.ts, or say in clock/jobs.ts why it cannot run in node');
  for (const s of w.stats) assert.ok(s.done, `${s.tag} finished`);
  stopwatch(over.length === 0, `a background step over ${cap} ms in node, in every walk (${STEP_CAP_MS} on a phone) holds the page between two frames: make it in smaller steps (scene/prepare.ts stepsOf)${busyWords(w.load)}` + `: ${over.join('; ')}`);
  // (a ceiling for a step that is now under the cap is stale: take it out, the cap holds it from here)
  const seen = new Set(w.stats.flatMap((s) => Object.keys(s.overBy ?? {}).map((what) => stepKey(s.tag, what))));
  const stale = Object.keys(CEILING).filter((k) => !seen.has(k));
  if (stale.length) console.log(`under the cap now, so their ceilings in tests/budgets.json can go: ${stale.join(', ')}`);
});
