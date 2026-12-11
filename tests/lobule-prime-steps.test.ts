// The Lobule's background build in steps a phone can take between two frames (11 Dec; iPhone ?perf at 6425ffe6 "slot:micro worst step 32 ms (lobule vessels)", the step walk
// tests/background-step-cap.test.ts). Each root cause pinned here fails on the code before it:
//  1. the bile channels were laid in one unpaced loop (19 000 of the build meter in one step, 8 to 15 ms in node), and a tube vertex's colour place, ink radius, flow and place
//     across were not on the meter, so a step of 4 000 ran 4.5 to 9 ms in node: the channels are paced and the tube vertices metered as what they cost (TUBE_EXTRA);
//  2. the cells' geometry was built in one step (6 to 7 ms in node): it is built in steps into a geometry of its own and laid on the cells' at once, so no frame draws half of it.
// The bytes are the same as before (the vessels' 24 geometries and colour numbers, the tiles, nuclei, map grid and seed table: digests on the old and new code when this was written).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';
import { STEP_WORK, meshWork } from '../src/scene/micro3d/cel3d.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const made = (): any => { const sc = new CelScene(); return new Lobule3D(sc.lobule, sc.shared, true); };

test('every step of the lobule\'s vessel build is at most two steps of the build meter', () => {
  const l = made();
  let worst = 0, steps = 0;
  for (let go = true; go;) { const m = meshWork.n; go = l.prepareVessels(); worst = Math.max(worst, meshWork.n - m); steps++; }
  assert.ok(steps > 100, `${steps} steps`);
  assert.ok(worst <= 2 * STEP_WORK, `the biggest step took ${Math.round(worst)} of the meter, a step is ${STEP_WORK}`);
});

test('the priming builds the cells\' geometry in steps and lays it on the cells\' whole, in one step', async () => {
  const l = made();
  while (l.prepareVessels());
  const pos = () => l.cells.geometry.getAttribute('position');
  let building = 0, changed = 0, last = pos(), n = 0;
  while (!l.primeCells()) {
    if (l.cellBuild) building++;
    if (pos() !== last) { changed++; last = pos(); }
    if (++n > 100000) assert.fail('the priming never ended');
    await new Promise((r) => setImmediate(r));
  }
  assert.ok(building >= 2, `the cells' geometry took ${building} steps`);
  assert.equal(changed, 1, 'the cells\' positions were laid on once, whole');
  assert.ok(pos().count > 10_000, 'every cell');
});
