// The card's round picture waits for the figure's scope (owner, 2 Dec 2026: "put some generic loading or something instead of the view until the scope is in position"), and the figure pans to the J once.
// The rule is one function (scope-state.ts waitingFor) every view reads: the picture of a site waits while the scope has not got there, never for a slide's card or a view on its way out, and gives up after WAIT_GIVE_UP_MS.
// The pan's point is fixed: the same from the first frame of the trip to the last, and inside the placed stomach's reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { EndoScope, workD, scopeWay, wayReady } from '../src/scene/devices/probes/scope.ts';
import { waitingFor, WAIT_GIVE_UP_MS } from '../src/ui/tests/endo/scope-state.ts';
import { y3 } from '../src/scene/frame2d.ts';

test('the picture of a site waits until the scope stands there', () => {
  assert.equal(waitingFor('gas', 'eso', false, false), true, 'asked for the stomach, the scope still in the esophagus');
  assert.equal(waitingFor('gas', null, false, false), true, 'on the way');
  assert.equal(waitingFor('gas', 'gas', false, false), false, 'arrived');
  assert.equal(waitingFor('eso', 'gas', false, false), true, 'asked for the esophagus, the scope still turned back');
  assert.equal(waitingFor('eso', null, false, false), true);
  assert.equal(waitingFor('eso', 'eso', false, false), false);
});

test('a slide\'s card and a view on its way out never wait, and a wait gives up', () => {
  for (const placed of ['eso', 'gas', null] as const) for (const site of ['eso', 'gas'] as const) assert.equal(waitingFor(site, placed, true, false), false, `off: ${site} / ${placed}`);
  assert.equal(waitingFor('gas', null, false, true), false, 'gave up: the picture comes back');
  assert.ok(WAIT_GIVE_UP_MS >= 4000 && WAIT_GIVE_UP_MS <= 6000, 'long enough for the trip (under 3.2 s), short enough that a stuck scope is not a blank card');
});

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
  // below the cardia (2D y 250) and above the stomach's lowest margin, to the stomach's side of the esophagus
  assert.ok(a!.y < y3(250) && a!.y > y3(400), `the point lies in the stomach's height band (${a!.y})`);
});
