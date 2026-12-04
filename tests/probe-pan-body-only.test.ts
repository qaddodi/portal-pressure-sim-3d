// A probe moves the figure only on the body (Mohammad, 4 Dec 2026: "why does the pan camera shift when I switch from esophagus to stomach in scope?", then "unify it").
// Root cause: the free-play camera (Shell.tsx useFreeCamera) panned the figure toward the Tests probe's point in every view. In the Lobule and the Sinusoid the camera stands inside the liver,
// so the scope's stomach point is behind it: projected, it lands tens of thousands of px off screen and the pan hits its 40 % cap (765 px on a 1912 px Mac), the lobule shoved under the card.
// One rule now for every probe (scope, Doppler, FibroScan): place.ts probePans, read by the shell; off the body the shift is zero, and a shift brought from the body goes home.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { EndoScope, workD, scopeWay } from '../src/scene/devices/probes/scope.ts';
import { lobuleShot, type LobuleCam } from '../src/scene/lobule/shots.ts';
import { FOV } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { probePans, probeShift, PROBE_SHIFT_MAX } from '../src/ui/tests/place.ts';

const SCREENS = [
  { name: 'Mac', w: 1912, h: 1037 }, { name: 'iPad', w: 1180, h: 820 },
  { name: 'iPhone 18 Pro', w: 402, h: 874 }, { name: 'iPhone 18 Pro Max', w: 440, h: 956 },
] as const;

test('only the body lets a probe move the figure: Lobule, Sinusoid, Circuit and mid-flight do not', () => {
  assert.equal(probePans('anatomic'), true);
  for (const v of ['lobule', 'sinusoid', 'circuit', null]) assert.equal(probePans(v), false, String(v));
});

test('inside the liver the stomach point is behind the camera on every screen: a pan read from it is nonsense, and with the gate the shift is zero', async () => {
  const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  await organsReady;
  const sc = new EndoScope(createShared()); workD('scope', 'pv', scopeWay());
  const p = sc.retroFocus(new Vector3())!;
  assert.ok(p, 'the stomach is placed');
  for (const vp of SCREENS) for (const cam of ['lobule', 'sinusoid'] as LobuleCam[]) {
    const room = { x: 0, y: 0, w: vp.w * 0.65, h: vp.h * 0.8 }, shot = lobuleShot(cam), D = effectiveDistance(shot, room, vp.h, vp.w);
    const c = new PerspectiveCamera(FOV, vp.w / vp.h, D / 100, 100), t = new Vector3(...(shot.target as [number, number, number]));
    c.position.copy(t).add(new Vector3(0, 0, D)); c.lookAt(t); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const ahead = p.clone().applyMatrix4(c.matrixWorldInverse).z < 0;
    assert.equal(ahead, false, `${vp.name} ${cam}: the stomach is behind the camera`);
    // what the shell would have done with it, and what it does now
    const q = p.clone().project(c), at = { x: (q.x + 1) / 2 * vp.w, y: (1 - q.y) / 2 * vp.h };
    const base = { x: 0, y: 0, w: vp.w, h: vp.h }, place = { kind: 'side' as const, rect: { x: vp.w * 0.7, y: 40, w: vp.w * 0.29, h: vp.h * 0.8 } } as never;
    const was = probeShift(base, place, at, { x: 0, y: 0 });
    assert.ok(Math.abs(was.x) > 0.3 * PROBE_SHIFT_MAX * vp.w, `${vp.name} ${cam}: the old pan was large (${was.x.toFixed(0)} px)`);
    const now = probeShift(base, place, probePans(cam) ? at : null, { x: 0, y: 0 });
    assert.deepEqual(now, { x: 0, y: 0 });
  }
});
