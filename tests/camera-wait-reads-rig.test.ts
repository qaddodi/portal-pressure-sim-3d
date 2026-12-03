// Camera audit D1 (3 Dec): the talk's procedure link waited a typed 1250 ms for a dive the rig runs in about 1.5 s, so the lobule's layers and the wedge's wash came on before the camera landed.
// Root cause: a copy of a camera time typed where it is waited on. Rule: whatever waits for the camera reads the rig's own time left (`msLeft`, sceneApi.cameraMsLeft), and every
// move's time comes from the one timing table by kind (D4: slide-time.ts MoveKind, rig.moveMs); the lint rule `camera-time-copy` holds the callers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CameraRig } from '../src/scene/camera/rig.ts';

const room = { x: 0, y: 0, w: 1440, h: 900 };

test('the rig says how long its move still has to run, and 0 once it has landed', () => {
  const rig = new CameraRig('route', room); rig.resize(room.w, room.h); rig.goTo('route', room, 0, 0); rig.update(0);
  assert.equal(rig.msLeft, 0, 'still');
  const ms = 1500;
  rig.goTo('title', room, 1000, ms);
  let t = 1000; rig.update(t);
  assert.ok(Math.abs(rig.msLeft - ms) <= 20, `a move starts with its whole time left (${rig.msLeft} of ${ms})`);
  for (let i = 0; i < 30; i++) { t += 16; rig.update(t); }
  assert.ok(Math.abs(rig.msLeft - (ms - 480)) <= 40, `then counts down with the move (${rig.msLeft})`);
  for (let i = 0; i < 400 && rig.isMoving; i++) { t += 16; rig.update(t); }
  assert.equal(rig.isMoving, false); assert.equal(rig.msLeft, 0, 'landed');
});

test('the one timing table: a guided move takes a slide\'s time for its reach, the hand\'s is quicker, and a procedure\'s step waits for its own glide', () => {
  const rig = new CameraRig('route', room); rig.resize(room.w, room.h); rig.goTo('route', room, 0, 0); rig.update(0);
  for (const name of ['title', 'free', 'pick', 'wedge'] as const) {
    const g = rig.moveMs('guided', name), h = rig.moveMs('hand', name);
    assert.equal(g, rig.slideMs(name)); assert.equal(h, rig.reachMs(name));
    assert.ok(g >= 800 && g <= 1400, `${name}: guided ${g} ms`); assert.ok(h >= 480 && h <= 900 && h <= g, `${name}: hand ${h} ms`);
  }
  // (the lint rule camera-time-copy holds the callers: no number given to sceneApi.goTo, no typed DIVE_MS)
});
