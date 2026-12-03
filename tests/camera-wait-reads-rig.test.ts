// Camera audit D1 (3 Dec): the talk's procedure link waited a typed 1250 ms for a dive the rig runs in about 1.5 s, so the lobule's layers and the wedge's wash came on before the camera landed.
// Root cause: a copy of a camera time typed where it is waited on. Rule: whatever waits for the camera reads the rig's own time left (`msLeft`, sceneApi.cameraMsLeft), and no file under src/ui types a dive or glide time of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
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

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
}

test('nothing under src/ui types a dive time of its own: it reads the camera', () => {
  const bad = files('src/ui').filter((f) => /\bconst\s+DIVE_MS\s*=\s*\d/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(bad, []);
  const link = readFileSync('src/ui/deck/procs-link.ts', 'utf8');
  assert.match(link, /clock\.after\(apply, sceneApi\.cameraMsLeft\)/, 'the layers wait for the dive to land');
  assert.match(link, /sceneApi\.setWash\(true, clock\.now\(\) \+ \(dived \? sceneApi\.cameraMsLeft : 0\)\)/, 'the wash counts from the landing');
});
