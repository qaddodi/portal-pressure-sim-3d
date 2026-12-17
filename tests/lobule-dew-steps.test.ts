// The Lobule's lymph dew is placed in background steps, never in its constructor (the constructor was one background step of 28 to 43 ms in node, 11 of it
// placing the dew's beads: tests/background-step-cap.test.ts "micro: lobule constructor" holds the step's time). The steps lay exactly the beads the one call lays, a tract a step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector2 } from 'three';
import { LobuleDew, lobuleDew } from '../src/scene/lobule/dew.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { lobClipUniforms } from '../src/scene/lobule/plate-gl.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

const make = (lazy: boolean) => new LobuleDew(buildLobule(), 1, 0, 0, { value: 1 }, { value: [] }, lobClipUniforms(), { value: new Vector2(1, 1) }, lazy);
const arrays = (d: LobuleDew) => [d.beads.geometry, d.trails.geometry].flatMap((g) => [
  ...Object.entries(g.attributes).map(([k, a]) => [k, Array.from(a.array as Float32Array)]), ['index', Array.from(g.getIndex()!.array)],
]);

test('placed in steps, the dew is the same beads in the same meshes as placed at once', () => {
  const whole = make(false), steps = make(true);
  assert.equal(steps.placed.length, 0, 'nothing placed while it waits for its steps');
  assert.equal(steps.laid, false);
  let n = 0;
  for (const _ of steps.placeSteps()) n++;
  assert.ok(n >= 12, `a tract a step, each pass (${n} steps)`);
  assert.equal(steps.laid, true);
  assert.deepEqual(steps.placed, lobuleDew(buildLobule()), 'the same beads, try for try');
  assert.deepEqual(steps.placed, whole.placed);
  assert.deepEqual(arrays(steps), arrays(whole), 'the same meshes');
  for (const _ of steps.placeSteps()) assert.fail('placed once');
});

test('the Lobule\'s constructor places no dew: its vessel steps do, before the first frame', () => {
  const shared = createShared(), flat = new LobuleView(shared);
  const l3 = new Lobule3D(flat, shared, true) as unknown as { dew: LobuleDew; buildForTest(look: string): void };
  assert.equal(l3.dew.laid, false, 'the constructor leaves it to the steps');
  l3.buildForTest('light');
  assert.equal(l3.dew.laid, true, 'the vessels\' steps placed it');
  assert.deepEqual(l3.dew.placed, lobuleDew(flat.net));
});
