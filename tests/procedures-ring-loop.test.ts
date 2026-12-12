// The HVPG catheter held in a reading's ring (a deck slide: "FHVP recorded with the tip free") pulses its ring for as long as it stands: a loop, no change a still picture waits for.
// The snapshot's still check lets it run (src/debug/snapshot/host-lib.ts asleep, `cel.procs.loopOnly`), as it does the probes' tap and the micro's traffic. Before, the slide waited out
// two 400 ms sleep checks on it (his 12 Dec 9d9eba9a run, HVPG 3: "scene systems moving: procedures"). A catheter still moving is never a loop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';

test('a held catheter whose only motion is its ring pulsing is a loop; nothing held is not', () => {
  const sc = new CelScene();
  let now = 1000;
  const frame = (): boolean => { now += 16; return sc.procs.update(now); };
  for (let i = 0; i < 5; i++) frame();
  assert.equal(sc.procs.loopOnly, false, 'nothing held: no loop');
  sc.procs.showHvpgState(1, 0, 'free', now, 0);
  let moving = false;
  for (let i = 0; i < 5; i++) moving = frame();
  assert.ok(moving, 'the ring pulses: frames are wanted');
  assert.equal(sc.procs.loopOnly, true, 'and that pulse is all that moves');
  sc.procs.showHvpgState(0, 0, null, now, 0);
  for (let i = 0; i < 5; i++) frame();
  assert.equal(sc.procs.loopOnly, false, 'taken off: no loop');
  sc.dispose();
});
