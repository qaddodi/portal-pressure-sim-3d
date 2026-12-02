// Perf budget (2 Dec, "Fix low frame rate"): the micro views are built in the background slot (clock/idle.ts, tag `micro`), one small step at a time, between drawn frames. The slot can only
// end a slice BETWEEN steps, so a step that takes 35 ms is a dropped frame (an iPhone 14 fps while the build ran: the ?perf row read "slot:micro 386 slices, worst step 35.0 ms").
// Root cause of the longest ones: the hepatocyte morph's seed-by-seed searches (healthy twin of every cirrhotic seed) and the layout's per-texel passes ran as ONE step each.
// These pin that the cell data's build is cut finely: no step is longer than STEP_CEILING_MS (node, cold JIT: a phone is 2 to 4 times slower, so the old 37 ms step fails it), and it is cut into many steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellDataSteps, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { createShared } from '../src/scene/materials/cel.ts';

/** The longest one step of the cell data's build may take in node. The monolithic morph search it replaces took 37 ms; the cut steps are 8 to 17 ms. */
const STEP_CEILING_MS = 30;
/** Fewest steps the build is cut into (it was 414 with the searches whole; the cut ones add about 70). */
const MIN_STEPS = 450;

test('the hepatocyte cell data is built in many short steps, none over the budget', () => {
  const net = new LobuleView(createShared()).net, box: { data?: CellData } = {};
  const it = cellDataSteps(net, box); const ms: number[] = [];
  for (;;) { const t = performance.now(); const r = it.next(); ms.push(performance.now() - t); if (r.done) break; }
  const worst = Math.max(...ms);
  assert.ok(ms.length >= MIN_STEPS, `${ms.length} steps: the build is cut finely`);
  assert.ok(worst <= STEP_CEILING_MS, `the longest step took ${worst.toFixed(1)} ms (budget ${STEP_CEILING_MS})`);
  assert.ok(box.data!.morph && box.data!.morph.done, 'the morph is whole at the end');
});
