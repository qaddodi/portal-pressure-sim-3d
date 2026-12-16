// THE SPLEEN GROWS FROM ITS UPPER POLE (Mohammad, 16 Dec, review LOOK-02): its top, lateral wall and back stay where they are and it extends down, toward the midline and forward.
// Before, it was scaled about its centre, so its top rose into the diaphragm as the organ swelled. Sources are in organ-axis.ts growPivot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Group, Vector3 } from 'three';
import { ORGAN_MESHES, setOrganData, organsReady } from '../src/scene/organs/meshes.ts';
import { growPivot, scaleAbout, placedPoint } from '../src/scene/organs/organ-axis.ts';
import { OrganLayer } from '../src/scene/organs/layer.ts';
import { CelScene } from '../src/scene/scene.ts';
import type { CelShared } from '../src/scene/materials/cel.ts';

const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
await organsReady;

/** The spleen's mesh box where a group scaled by k about the pivot draws it. */
function boxAt(k: number): Box3 {
  const g = ORGAN_MESHES['spleen']!(), grp = new Group();
  scaleAbout(grp, growPivot(g), k);
  const pos = g.getAttribute('position'), box = new Box3(), v = new Vector3();
  for (let i = 0; i < pos.count; i++) box.expandByPoint(placedPoint(grp, v.fromBufferAttribute(pos, i), v));
  return box;
}

test('a bigger spleen keeps its top, its lateral wall and its back, and grows down, medially and forward', () => {
  const rest = boxAt(1);
  for (const cm of [14, 16.8, 20, 25]) {
    const k = cm / 11, big = boxAt(k), at = (w: string) => `${cm} cm: ${w}`;
    assert.ok(Math.abs(big.max.y - rest.max.y) < 1e-6, at('the top stays (the old centre scaling raised it)'));
    assert.ok(Math.abs(big.max.x - rest.max.x) < 1e-6, at('the lateral wall (the patient\'s left, +x) stays'));
    assert.ok(Math.abs(big.min.z - rest.min.z) < 1e-6, at('the back stays'));
    assert.ok(big.min.y < rest.min.y - 0.01, at('the lower pole goes down'));
    assert.ok(big.min.x < rest.min.x - 0.01, at('the medial side goes toward the midline'));
    assert.ok(big.max.z > rest.max.z + 0.005, at('the front comes forward'));
    assert.ok(Math.abs((big.max.y - big.min.y) - k * (rest.max.y - rest.min.y)) < 1e-6, at('its length is the reading over the base'));
  }
});

test('a smaller spleen (a shrunken one) draws inside the normal one, its top fixed', () => {
  const rest = boxAt(1), small = boxAt(0.7);
  assert.ok(Math.abs(small.max.y - rest.max.y) < 1e-6 && small.min.y > rest.min.y);
});

test('the organ layer draws the spleen from its upper pole: a big spleen\'s top is where the normal one\'s is', () => {
  const s = new CelScene();
  const o = new OrganLayer((s as unknown as { shared: CelShared }).shared, { liver: ORGAN_MESHES['liver']!, spleen: ORGAN_MESHES['spleen']!, stomach: ORGAN_MESHES['stomach']! });
  // (the body targets the layer reads, with the spleen at the size a cirrhotic patient's length gives: 18 cm over the normal 11)
  const run = (spleenScale: number) => {
    o.setBody({ spleenScale, splenicRx: 0, bleed: { active: false, total: 0 }, cirrhosis: 0, congestion: 0, tint: 0 } as never, true);
    for (let i = 0; i < 80; i++) o.update(1000 + i * 33);
    for (let i = 80; i < 1500 && o.update(1000 + i * 33); i++);
  };
  const top = () => {
    const sp = o.byId.get('spleen')!, pos = sp.toonMesh.geometry.getAttribute('position'), v = new Vector3();
    let m = -Infinity;
    for (let i = 0; i < pos.count; i++) m = Math.max(m, placedPoint(sp.group, v.fromBufferAttribute(pos, i), v).y);
    return m;
  };
  run(1); const was = top();
  run(18 / 11);
  assert.ok(o.byId.get('spleen')!.group.scale.x > 1.5, 'the patient\'s spleen is big');
  assert.ok(Math.abs(top() - was) < 1e-5, `its top stays at ${was.toFixed(4)}, is ${top().toFixed(4)}`);
});
