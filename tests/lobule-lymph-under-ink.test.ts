// A sinusoid's outline is never covered by the lymph channel that hugs it (Mohammad, 30 Nov 2026: "I don't see the outline between vessel and lymph vessel"). The outline's hull stands at the
// sinusoid's silhouette height OVER_Z (the rim keeps its true depth, MICRO_INK_VS) and the lymph channels draw after the sinusoids with a depth test, so a channel whose top stands above
// OVER_Z paints over the outline wherever the two overlap on screen (the outline is 2 CSS px, the channel hugs the wall). Measured on the built geometry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { BufferAttribute } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D, OVER_Z } from '../src/scene/micro3d/lobule3d.ts';

test('the top of every lymph channel stands below the sinusoids\' silhouette height, so their outline draws over it', () => {
  const l3 = new Lobule3D(new LobuleView(createShared()), createShared());
  l3.buildForTest('light');
  const top = (name: string): number => {
    const part = l3.partsForTest.find((p) => p.toonMesh.name === name)!;
    assert.ok(part, name);
    const pos = (part.geometry.getAttribute('position') as BufferAttribute).array;
    let hi = -Infinity; for (let i = 2; i < pos.length; i += 3) hi = Math.max(hi, pos[i]!);
    return hi;
  };
  const channel = top('lobule3d/lymph-channels');
  assert.ok(channel < OVER_Z - 0.001, `lymph channel top ${channel.toFixed(4)} against the sinusoids' silhouette ${OVER_Z.toFixed(4)}`);
  // the sinusoid's own tube reaches this height at its equator, where its outline is
  for (const n of ['lobule3d/sinusoids-0', 'lobule3d/sinusoids-1', 'lobule3d/sinusoids-2']) assert.ok(top(n) > OVER_Z, `${n} rises above its silhouette`);
});
