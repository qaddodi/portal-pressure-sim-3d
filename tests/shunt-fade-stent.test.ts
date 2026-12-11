// An added shunt fades into the veins it joins and carries a black wire stent (Mohammad, 11 Dec: "if a shunt starts from a vessel that's full shown and ends in a vessel that has a
// 50% faded the shunt should ... transition to 50% faded as it traverses"; "mock stents for all those shunts (different than TIPS stents) like black wire stents"; "And surgical
// shunts no stents"). The scene's own tube: its fade runs along it from the opacity of the vein it leaves to that of the vein it joins, as drawn where it lands (custom-course.ts
// landingAlpha); its braid is on from end to end; TIPS, DIPS and the sewn shunts carry none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Vector4 } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { customShuntCourse, landingAlpha } from '../src/scene/circuit/custom-course.ts';
import { CAVA_RECEDE } from '../src/scene/vessels/fades.ts';
import { loadShuntCourses } from '../src/scene/circuit/custom-course.ts';

// (the added shunts' laid courses are a chunk of their own, read in behind the first picture: in before any shunt is laid here)
await loadShuntCourses();

const ctx = (open: Record<string, number>) => ({ ramp: 0, t: 0, body: 1, drawn: () => true, caudPin: false, open });
const v4 = (o: { toon: { uniforms: Record<string, { value: unknown }> } }, k: string): Vector4 => o.toon.uniforms[k]!.value as Vector4;

test('a shunt into the receded cava fades to the cava\'s opacity along its course, carries the wire braid, and TIPS and the sewn shunts carry none', () => {
  const s = new CelScene(), id = 'X_PVH_IVCS', open = { [id]: 10 };
  s.tubes.routeOpen(open);
  for (let i = 0; i < 30; i++) s.tubes.update(50, ctx(open));
  const o = s.tubes.objects.find((x) => x.edge?.id === id)!, c = customShuntCourse(id)!;
  const a0 = landingAlpha(c.hosts[0], c.ends[0]), a1 = landingAlpha(c.hosts[1], c.ends[1]), f = v4(o, 'fadeA');
  assert.ok(a0 > 0.95, `it leaves the portal vein where it is drawn solid (${a0})`);
  assert.ok(Math.abs(a1 - CAVA_RECEDE) < 0.06, `it joins the cava where the cava is drawn receded (${a1})`);
  assert.equal(o.toon.uniforms.fadeMode!.value, 1, 'faded along its length');
  assert.deepEqual([f.x, f.y, f.z, f.w].map((x) => +x.toFixed(4)), [0, 1, +a0.toFixed(4), +a1.toFixed(4)], 'from the one vein\'s opacity to the other\'s');
  const b = v4(o, 'braidU');
  assert.equal(b.x, 1, 'the wire stent is on');
  assert.ok(b.y > 0 && b.y < 0.2 && Math.abs(b.z - (1 - b.y)) < 1e-9, 'from end to end, a little in from each');
  for (const named of ['TIPS', 'DIPS', 'S_PC', 'S_MC', 'S_DSR', 'REX']) {
    const v = s.byEdge.get(named) as { toon?: { uniforms: Record<string, { value: unknown }> } } | undefined;
    assert.ok(v?.toon, `${named} is drawn`);
    assert.equal(v4(v as { toon: { uniforms: Record<string, { value: unknown }> } }, 'braidU').x, 0, `${named} carries no wire stent`);
  }
  s.dispose();
});

test('a shunt between two veins drawn solid is drawn solid along its whole course', () => {
  const s = new CelScene(), id = 'X_PVH_MHV', open = { [id]: 10 };
  s.tubes.routeOpen(open);
  for (let i = 0; i < 30; i++) s.tubes.update(50, ctx(open));
  const o = s.tubes.objects.find((x) => x.edge?.id === id)!, c = customShuntCourse(id)!;
  assert.ok(Math.min(landingAlpha(c.hosts[0], c.ends[0]), landingAlpha(c.hosts[1], c.ends[1])) >= 0.999);
  assert.equal(o.toon.uniforms.fadeMode!.value, 0, 'no fade along it');
  assert.equal(v4(o, 'braidU').x, 1);
  s.dispose();
});
