// The normal liver's connective tissue under a stain (Mohammad, 2 Dec 2026, the stain critique: "thin very slight is OK"): a stained lobule with no fibrosis still shows a slight
// portal tract stroma and a fainter rim at the central vein, the same rule for every stain and state; Gross is unchanged and fibrosis above it is unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STROMA_GROWTH, growGoal, withStroma } from '../src/scene/lobule/growth.ts';
import { CUFF_FULL, VEIN_CUFF_FULL, tractRingG, veinRingG } from '../src/scene/lobule/strands.ts';

const healthy = growGoal({ septU: 0, fibPre: 0, fibPost: 0 });

test('a healthy lobule grows no collagen of its own (the stroma is the stain\'s, not the model\'s)', () => {
  assert.deepEqual(healthy, [0, 0, 0]);
});

test('Gross (no stain) shows nothing extra; a full stain shows the normal stroma at tracts and vein, none in the septa', () => {
  assert.deepEqual(withStroma(healthy, 0), [0, 0, 0]);
  const s = withStroma(healthy, 1);
  assert.equal(s[0], 0, 'no septa in a normal liver');
  assert.ok(s[1] > 0 && s[2] > 0, 'portal tract stroma and a central vein rim');
  assert.ok(s[2] < s[1], 'the central vein rim is fainter than the portal tracts (AASLD: minimal around the central veins)');
});

test('the stroma is slight: its strand rings stay well short of a fibrotic cuff', () => {
  const s = withStroma(healthy, 1);
  assert.ok(tractRingG(s[1], 0) <= 0.3, `tract rings at ${tractRingG(s[1], 0).toFixed(2)}`);
  assert.ok(veinRingG(s[2], 0) <= 0.25, `vein rings at ${veinRingG(s[2], 0).toFixed(2)}`);
  assert.ok(STROMA_GROWTH[1] < CUFF_FULL / 2 && STROMA_GROWTH[2] < VEIN_CUFF_FULL / 2);
});

test('it eases in with the stain and never lowers fibrosis (every state: the larger wins)', () => {
  const half = withStroma(healthy, 0.5), full = withStroma(healthy, 1);
  assert.ok(half[1] > 0 && half[1] < full[1]);
  for (const st of [{ septU: 1, fibPre: 0, fibPost: 0 }, { septU: 0, fibPre: 0.9, fibPost: 0 }, { septU: 0, fibPre: 0, fibPost: 0.8 }, { septU: 0.4, fibPre: 0.3, fibPost: 0.2 }]) {
    const g = growGoal(st);
    for (const k of [0, 0.5, 1]) withStroma(g, k).forEach((v, i) => assert.ok(v >= g[i]!, `channel ${i} never under the model's growth`));
  }
});

import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

test('the Lobule shows it on both collagen layers (the painter\'s and the strands\'), in step with the stain, for every stain', async () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  const u = (l3 as unknown as { marksMat: { uniforms: Record<string, { value: number & { x: number; y: number; z: number } }> } }).marksMat.uniforms;
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  const frame = () => { t += 50; fake += 50; flat.update(t); l3.update(true, 0, t, 1, false); };
  performance.now = () => fake;
  const on = () => (u.uTri!.value as unknown as number);
  try {
    frame();
    const want = withStroma(healthy, 1);
    // (the Trichrome first: in node the strands are not repainted, so a stain comes on from Gross only in the strands' first painting, the Trichrome's; the others cross from it)
    for (const kind of ['trichrome', 'hne', 'reticulin'] as const) {
      flat.setLayers({ trichrome: kind === 'trichrome', hne: kind === 'hne', reticulin: kind === 'reticulin' });
      // (a stain waits for its strands' painting, which may finish off the frame loop: step until it is on, or 200 frames)
      for (let i = 0; i < 200 && !(on() === 1); i++) { frame(); await new Promise((r) => setTimeout(r, 5)); }
      assert.equal(u.uTri!.value, 1, `${kind}: the stain is on`);
      assert.ok(Math.abs(u.uP!.value.y - want[1]) < 1e-9 && Math.abs(u.uP!.value.z - want[2]) < 1e-9, `${kind}: the painter's tract and vein growth are the stroma's`);
      assert.ok(Math.abs(u.uTG!.value - tractRingG(want[1], 0)) < 1e-9 && Math.abs(u.uVG!.value - veinRingG(want[2], 0)) < 1e-9, `${kind}: the strands' rings are the stroma's`);
      assert.equal(u.uP!.value.x, 0, `${kind}: no septa`);
    }
    flat.setLayers({ trichrome: false, hne: false, reticulin: false });
    for (let i = 0; i < 40; i++) frame();
    assert.equal(u.uTG!.value, 0, 'Gross: no stroma'); assert.equal(u.uVG!.value, 0);
  } finally { performance.now = real; }
});
