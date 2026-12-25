// The figure pans to the J once when the scope goes to the Stomach. (The card's round picture used to wait for the scope with a loader, owner 2 Dec 2026; Mohammad, 3 Dec 2026: "no need to
// wait for scope to be in position to render the image": the picture shows at once, and tests/endo-no-wait.test.ts holds that.)
// The pan's point is fixed: the same from the first frame of the trip to the last, and inside the placed stomach's reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { EndoScope, workD, scopeWay, wayReady } from '../src/scene/devices/probes/scope.ts';
import { y3 } from '../src/scene/figure-frame.ts';

test('the pan\'s focus on the Stomach site is one fixed point, inside the stomach\'s reach, the same however far the scope has got', async () => {
  const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  await organsReady;
  const sc = new EndoScope(createShared()), hold = workD('scope', 'pv', scopeWay());
  assert.ok(wayReady());
  const a = sc.retroFocus(new Vector3());
  assert.ok(a, 'there is a focus once the stomach is placed');
  let now = 0;
  const go = (site: 'eso' | 'gas', n: number) => { for (let i = 0; i < n; i++) { now += 16; sc.update(16, true, 'scope', 'pv', undefined, undefined, null, now, false, site, false); } };
  go('eso', 400); go('gas', 20);
  const b = sc.retroFocus(new Vector3());
  assert.ok(a!.distanceTo(b!) < 1e-9, 'the same point mid-trip');
  assert.ok(sc.d > hold, 'the scope is on its way');
  // below the cardia (plane y 250) and above the stomach's lowest margin, to the stomach's side of the esophagus
  assert.ok(a!.y < y3(250) && a!.y > y3(400), `the point lies in the stomach's height band (${a!.y})`);
});
