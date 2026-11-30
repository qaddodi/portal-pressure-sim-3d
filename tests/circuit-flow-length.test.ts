// Mohammad, 30 Nov: "the chevrons elongate and deform with the elongation of blood vessels" (Circuit view, portal hypertension). ROOT CAUSE: a vessel's `len` uniform had two writers, the Circuit view (body length eased to the map course's) and the shape
// (a collateral or shunt reshaped or blended to its live shape: its BODY length). The shape wrote last, so on the map the flow marks and the round ends were laid over the body length, 2 to 24 times shorter than the map course (C7 17x, C5 12x, S_DSR 24x):
// heads stretched with the vessel. Now one writer (VesselObject.writeLen). This pins it for EVERY vessel with a map course: whatever the shape does, at the Circuit `len` is the map course's length, and mid-change it lies between the two.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { COURSES } from '../src/scene/circuit/course.ts';
import type { ShapeTracks } from '../src/scene/vessels/shape-track.ts';
import type { VesselObject } from '../src/scene/vessels/vessel-object.ts';
import type { ShapeState } from '../src/scene/vessels/shape.ts';

type Item = { v: { id: string }; obj: VesselObject; shown: number; spread: number; strandsOn: boolean; state: ShapeState };

test('on the map every vessel\'s length is its map course\'s, after any reshape or blend of its shape; mid-change it is between the two courses', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'mesh2' });
  try {
    const inside = scene as unknown as { shapes: ShapeTracks };
    const items = (inside.shapes as unknown as { items: Item[] }).items;
    scene.circuit.snap(true, false);
    scene.circuit.update(0);
    for (const it of items) { it.shown = 1; it.spread = 1; it.strandsOn = true; it.state = { ...it.state, wig: 6, spr: 1.6, bead: 0.3 } as ShapeState; }
    for (let f = 0; f < 200; f++) { if (!inside.shapes.step(16) && f > 3) break; }
    let checked = 0, shapeMoved = 0;
    const all = scene.vessels as VesselObject[];
    for (const o of all) {
      const id = o.edge?.id ?? '', g = COURSES.get(id); if (!g) continue;
      const len = o.toon.uniforms.len!.value as number;
      assert.ok(Math.abs(len - g.lenC) < 1e-6, `${id}: len ${len} on the map, its map course is ${g.lenC}`);
      checked++; if (Math.abs(g.lenC - g.lenA) > 0.2 * g.lenA) shapeMoved++;
    }
    assert.ok(checked >= 30 && shapeMoved >= 10, `${checked} vessels checked, ${shapeMoved} whose two courses differ by over 20 percent`);
    scene.circuit.snap(false, false); scene.circuit.update(0);
    for (const o of all) { const g = COURSES.get(o.edge?.id ?? ''); if (g) assert.ok(Math.abs((o.toon.uniforms.len!.value as number) - g.lenC) > 1e-9 || Math.abs(g.lenC - g.lenA) < 1e-9, `${o.edge?.id} is back on its body length`); }
  } finally { scene.dispose(); setSmoothJoins(was); }
});
