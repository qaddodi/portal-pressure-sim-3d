// A geometry filled the first time its part is shown is primed by the warm-up with an EMPTY position attribute (materials/warm.ts primeForCompile), so
// "has a position attribute" never means "is built". Root cause of 8 Dec (Mohammad: "Still can't see unfocused ones in voronoi"): the Voronoi cells asked
// exactly that, the primed attribute said yes, and the cells were never built, so nothing was drawn round the lobule in focus. The one test is
// geometryFilled (scene/geometry-filled.ts); this checks it and the Voronoi cells after a warm-up as the app does it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute, Scene } from 'three';
import { geometryFilled } from '../src/scene/geometry-filled.ts';
import { primeForCompile } from '../src/scene/materials/warm.ts';
import { VORONOI_MS, voronoiField } from '../src/scene/lobule/field.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';

test('a primed empty geometry is not filled; a geometry with vertices is', () => {
  const g = new BufferGeometry();
  assert.equal(geometryFilled(g), false);
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(0), 3));
  assert.equal(geometryFilled(g), false, 'the warm-up\'s empty attribute is not a built geometry');
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(9), 3));
  assert.equal(geometryFilled(g), true);
});

test('after the warm-up primes the lobule, picking Voronoi still builds and draws the cells', () => {
  const v = new LobuleView({} as never, { canvas: () => null });
  const scene = new Scene(); scene.add(v.group);
  try {
    assert.ok(primeForCompile(scene) > 0, 'the warm-up primed the lobule\'s empty geometries, the cells\' among them');
    const vor = (v.field as unknown as { voronoi: { geometry: BufferGeometry; visible: boolean } }).voronoi;
    let now = 0;
    v.setVisible(true); v.update(0);
    v.setUnit('voronoi');
    for (let t = 0; t < VORONOI_MS + 100; t += 16) { now += 16; v.update(now); }
    assert.equal(vor.visible, true);
    const want = voronoiField().getAttribute('position').count;
    assert.ok(want > 0);
    assert.equal(vor.geometry.getAttribute('position').count, want, 'the cells are built: every vertex of voronoiField, none missing');
    assert.ok(vor.geometry.getAttribute('aReg') && vor.geometry.getAttribute('aEdge'), 'with the tissue places and the outline');
  } finally { v.dispose(); }
});
