// Perf budget (2 Dec, "Fix low frame rate"): nothing of the Lobule or the Sinusoid is built inside a drawn frame in Anatomy. Root cause of a 187 ms frame in an iPhone's ?perf ("most in camera"):
// the sinusoid's shapes were ready, so `microReady` was true and the frame stepped the 3D Lobule, whose update builds the vessels' meshes AT ONCE when the idle slices have not (218 ms in node).
// The frame now steps the micro parts only when they are primed or a view of them is shown (`microLive`); until then the idle slices (clock/idle.ts, tag `micro`) build them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { steady, timeOf, stopwatch } from './timing.ts';

test('a frame in Anatomy never builds the lobule vessels while the idle slices are still at it', () => {
  const scene = new CelScene();
  let at = 1000; const frame = (): number => timeOf(() => scene.update((at += 16)));
  for (let i = 0; i < 20; i++) frame();
  // (the slices up to the first plate asked, the Lobule's own parts coming first since 9 Dec: both views are made, the lobule's vessels are not built yet)
  let guard = 0; while (!scene.plateAsked && guard++ < 5000) scene.microStep();
  assert.ok(scene.micro && scene.plateAsked, 'the views were made');
  const lob = scene.micro!.lobule as unknown as { vesselsBuilt: boolean };
  assert.equal(lob.vesselsBuilt, false, 'the slices have not got to the vessels yet');
  assert.equal(scene.microLive, false, 'the frame does not step the micro parts yet');
  // (ten frames whose worst is over the ceiling are drawn again before the test fails: tests/timing.ts)
  const worst = steady(() => Math.max(...Array.from({ length: 10 }, frame)), (w) => w < 80, (w) => w);
  assert.equal(lob.vesselsBuilt, false, 'a drawn frame did not build the lobule vessels');
  stopwatch(worst < 80, `no frame took ${worst.toFixed(0)} ms (the build inside the frame took 218)`);
  guard = 0; while (!scene.microPrimedNow && guard++ < 5000) scene.microStep();
  assert.equal(scene.microLive, true, 'once primed the frame steps them as before');
  scene.dispose();
});

test('the Lobule\'s strand lines program is handed to the scene to compile in the background the moment its mesh exists (it is not in the boot warm-up and not yet in the scene graph, 192 ms on its first draw in an iPhone\'s ?perf)', async () => {
  const scene = new CelScene();
  const got: { name: string; mat: string }[] = [];
  scene.onLateProgram = (o) => { const m = o as unknown as { name: string; material: { name: string } }; got.push({ name: m.name, mat: m.material.name }); };
  let guard = 0; while (!scene.microPrimedNow && guard++ < 5000) scene.microStep();
  // (no worker or canvas in node, so the lines are handed in as the worker hands them: two empty arrays)
  (scene.micro!.lobule as unknown as { installLines(b: { data: Float32Array; index: Uint32Array }): void }).installLines({ data: new Float32Array(0), index: new Uint32Array(0) });
  for (let i = 0; i < 50 && !got.length; i++) await new Promise((r) => setImmediate(r));
  assert.deepEqual(got, [{ name: 'lobule3d/strand-lines', mat: 'lobule strand lines' }]);
  scene.dispose();
});
