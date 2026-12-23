// Perf budget (2 Dec, "Fix low frame rate"): the micro views are built in the background slot (clock/idle.ts, tag `micro`), one small step at a time, between drawn frames. The slot can only
// end a slice BETWEEN steps, so a step that takes 35 ms is a dropped frame (an iPhone 14 fps while the build ran: the ?perf row read "slot:micro 386 slices, worst step 35.0 ms").
// Root cause of the longest ones: the hepatocyte morph's seed-by-seed searches (healthy twin of every cirrhotic seed) and the layout's per-texel passes ran as ONE step each.
// These pin that the cell data's build is cut finely: no step is longer than STEP_CEILING_MS (node, cold JIT: a phone is 2 to 4 times slower, so the old 37 ms step fails it), and it is cut into many steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellDataSteps, stepsFor, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { budgets } from './budgets.ts';
import { steady, stepTimes, stopwatch } from './timing.ts';

/** The longest one step of the cell data's build may take in node. The monolithic morph search it replaces took 37 ms; the cut steps are 8 to 17 ms. */
const STEP_CEILING_MS = budgets(import.meta.url).STEP_CEILING_MS;
/** Fewest steps the build is cut into (it was 414 with the searches whole; the cut ones add about 70; 3 Dec, the passes that still ran 9 to 14 ms in one step cut finer: about 920). */
const MIN_STEPS = 880;

test('the hepatocyte cell data is built in many short steps, none over the budget', () => {
  // (a run over the budget is measured again, fresh, before the test fails: tests/timing.ts)
  const run = () => {
    const net = new LobuleView(createShared()).net, box: { data?: CellData } = {};
    const it = cellDataSteps(net, box);
    return { ms: stepTimes(() => !it.next().done), box };
  };
  const { ms, box } = steady(run, (r) => Math.max(...r.ms) <= STEP_CEILING_MS, (r) => Math.max(...r.ms));
  const worst = Math.max(...ms);
  assert.ok(ms.length >= MIN_STEPS, `${ms.length} steps: the build is cut finely`);
  stopwatch(worst <= STEP_CEILING_MS, `the longest step took ${worst.toFixed(1)} ms (budget ${STEP_CEILING_MS})`);
  assert.ok(box.data!.morph && box.data!.morph.done, 'the morph is whole at the end');
});

// (3 Dec, iPhone ?perf "lobule tiles" up to 18 ms in node: the plate's 6 ms slice started a step at 5.9 ms and ran a whole step past its budget)
test('a slice of the cell build ends before a step would take it past its budget', () => {
  // (a fake clock: each step costs 2.5 ms, one in five 4 ms)
  let t = 0, k = 0;
  const gen = (function* (): Generator<void> { for (let i = 0; i < 200; i++) { t += i % 5 === 4 ? 4 : 2.5; k++; yield; } })();
  const seen = { longest: 0 }, slices: number[] = [];
  for (let done = false; !done;) { const t0 = t; done = stepsFor(gen, 6, () => t, seen); slices.push(t - t0); }
  assert.equal(k, 200, 'every step ran');
  stopwatch(Math.max(...slices.slice(1)) <= 6, `no slice past the first ran over 6 ms once a step's length was known (${Math.max(...slices)})`);
  let whole = false; const g2 = (function* (): Generator<void> { for (let i = 0; i < 50; i++) yield; })();
  whole = stepsFor(g2, 1e9, () => 0);
  assert.ok(whole, 'an unbounded budget runs the build to its end in one call (finishMorph)');
});
