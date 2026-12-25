// First opens never cost a frame (owner, 10 Dec: fix the spikes "everywhere once and for good"). A spike the iPhone's ?perf found one at a time
// (the Doppler's 42 ms "camera: scene probes", a procedure's first play) was always the same kind: something the figure makes the first time it is asked for, made inside that frame. This walk asks
// for every one of them on a phone-size scene, the way a person does (every device on, every procedure played, the Circuit), after the quiet background has made what it makes ahead
// (scene/prepare.ts), and holds every frame of every first open to one budget. A new device, procedure or lazy cache that costs a frame fails here, by name, before it reaches a phone.
// The engine's frames are walked too, after it: each new frame of numbers on a real patient, and a patient change and back.
// The scene's first frames (under the splash) are left out: nothing is on screen then. Run: node --test tests/first-open-spikes.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { budgets } from './budgets.ts';
import { steadyAsync, stopwatch } from './timing.ts';
import type { Walk } from './first-open-walk.ts';

const { FIRST_OPEN_FRAME_MAX_MS, IDLE_STEP_MAX_MS } = budgets(import.meta.url);
const run = promisify(execFile);
// (each try is a fresh process: a first open is cold only once in a process, so a run over its budget on a busy CPU is measured again cold, tests/timing.ts)
const cold = async (): Promise<Walk> => {
  const { stdout } = await run(process.execPath, [fileURLToPath(new URL('./first-open-walk.ts', import.meta.url)), String(FIRST_OPEN_FRAME_MAX_MS), String(IDLE_STEP_MAX_MS)], { maxBuffer: 1 << 24 });
  return JSON.parse(stdout.trim().split('\n').pop()!) as Walk;
};

test('every first open of a device, a procedure and a view stays inside a frame once the background has made what it makes ahead', { timeout: 300_000 }, async () => {
  const w = await steadyAsync(cold, (r) => r.over.length + r.slowSteps.length + r.modelOver.length === 0, (r) => r.over.length + r.slowSteps.length + r.modelOver.length);
  if (process.env.SPIKES_LOG) console.log([...w.worst, `engine frames: worst ${w.modelWorst}`, ...w.glideOver].join('\n'));
  assert.equal(w.pending, 0, 'the background queue ran out');
  assert.ok(w.made >= 8, `the background made ${w.made} catheters ahead`);
  assert.equal(w.after, w.made, 'a procedure made its catheter in a frame: it is not among the ones made ahead (ProcedureLayer.prepareJobs)');
  stopwatch(w.slowSteps.length === 0, `a step of the quiet background over ${IDLE_STEP_MAX_MS} ms holds the page between two frames: make it in steps (prepare.ts stepsOf)` + `: ${w.slowSteps.join('; ')}`);
  stopwatch(w.modelOver.length === 0, `a new frame of the engine's numbers over ${FIRST_OPEN_FRAME_MAX_MS} ms with everything made ahead (Stage.tsx 'vessel data': cel.dataChanged): a device made ahead and parked must not work on each frame` + `: ${w.modelOver.join('; ')}`);
  stopwatch(w.over.length === 0, `a first open over ${FIRST_OPEN_FRAME_MAX_MS} ms of the figure's own work in node (about twice that on an iPhone): make what it makes ahead (scene/prepare.ts)` + `: ${w.over.join('; ')}`);
});
