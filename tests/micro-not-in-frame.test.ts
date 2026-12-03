// Perf budget (2 Dec, "Fix low frame rate"): nothing of the Lobule or the Sinusoid is built inside a drawn frame in Anatomy. Root cause of a 187 ms frame in an iPhone's ?perf ("most in camera"):
// the sinusoid's shapes were ready, so `microReady` was true and the frame stepped the 3D Lobule, whose update builds the vessels' meshes AT ONCE when the idle slices have not (218 ms in node).
// The frame now steps the micro parts only when they are primed or a view of them is shown (`microLive`); until then the idle slices (clock/idle.ts, tag `micro`) build them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';

test('a frame in Anatomy never builds the lobule vessels while the idle slices are still at it', () => {
  const scene = new CelScene();
  let at = 1000; const frame = (): number => { const t = performance.now(); scene.update((at += 16)); return performance.now() - t; };
  for (let i = 0; i < 20; i++) frame();
  // (the slices up to and including the sinusoid's shapes: microReady is true, the lobule's vessels are not built yet)
  let guard = 0; while (!scene.microReady && guard++ < 5000) scene.microStep();
  assert.ok(scene.microReady, 'the shapes were prepared');
  const lob = scene.micro!.lobule as unknown as { vesselsBuilt: boolean };
  assert.equal(lob.vesselsBuilt, false, 'the slices have not got to the vessels yet');
  assert.equal(scene.microLive, false, 'the frame does not step the micro parts yet');
  const worst = Math.max(...Array.from({ length: 10 }, frame));
  assert.equal(lob.vesselsBuilt, false, 'a drawn frame did not build the lobule vessels');
  assert.ok(worst < 80, `no frame took ${worst.toFixed(0)} ms (the build inside the frame took 218)`);
  guard = 0; while (!scene.microPrimedNow && guard++ < 5000) scene.microStep();
  assert.equal(scene.microLive, true, 'once primed the frame steps them as before');
  scene.dispose();
});
