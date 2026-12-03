// Sites 9 (capture 127c8584, iPhone): "Right atrium 19.7 +16.2 vs healthy" ran past the screen's edge and "RHV" stood over it: the box was 121 px wide for 215 px of words. The unit rule solves again with only the
// bare forms (the key says the unit), and a placement's `form` indexes those; it was read in the station's full list, where index 0 is the whole form, so the label drew its badge in a box laid out without it.
// A label that draws a badge stands in a box as wide as the whole form, on every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { roomWith } from '../src/ui/tests/place.ts';
import { freeRoom, layoutClass } from '../src/ui/shell/room.ts';

const SCREENS = [
  ['phone 402', { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['phone 440', { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['ipad', { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, true],
  ['mac', { w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, false],
] as const;

test('a label that draws its change badge has a box as wide as its whole form, with the key naming the unit', () => {
  let drawn = 0;
  for (const [name, vp, thumb] of SCREENS) {
    const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;
    const room = roomWith(freeRoom(vp, layoutClass(thumb)), null);
    const rig = new CameraRig('play', room); rig.resize(vp.w, vp.h); rig.goTo('play', room, 0, 0); rig.update(0);
    let t = 1000;
    const deps = {
      now: () => t, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => ({ x0: 0, y0: 0, x1: vp.w, y1: vp.h }), view: () => ({ x0: 0, y0: 56, x1: vp.w, y1: vp.h }),
      vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure, pressure: () => 20, reading: () => null, cathere: () => 0, level: () => 'all', drawn: () => true,
      extras: () => ({ ...NO_EXTRAS, number: '19.7', unit: 'mmHg', delta: '+16.2 vs healthy', up: true }),
    } as unknown as LabelDeps;
    const ctl = new LabelController(deps);
    ctl.setState({ ...NO_STATE, organNames: true, key: 'pressure', presenting: true, named: new Set(['RA', 'RHV', 'IVCS', 'SIN_R', 'CONF']), shown: new Set(['RA', 'RHV', 'IVCS', 'SIN_R', 'CONF']) });
    for (let i = 0; i < 160; i++) { t += 16; ctl.tick(); }
    for (const d of ctl.out) {
      if (!d.delta || d.ghost) continue;
      drawn++;
      const need = measure(`${d.word} 00.0 ${d.delta}`, 11, 500);
      assert.ok(d.w >= need * 0.8, `${name}: ${d.id} draws "${d.delta}" in a box ${d.w} px wide for ${Math.round(need)} px of words`);
    }
  }
  assert.ok(drawn > 0, 'some label drew a badge');
});
