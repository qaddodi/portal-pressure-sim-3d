// Sites 9 (capture 127c8584, iPhone): "Right atrium 19.7 +16.2 vs healthy" ran past the screen's edge and "RHV" stood over it: the box was 121 px wide for 215 px of words. The unit rule solves again with only the
// bare forms (the key says the unit), and a placement's `form` indexes those; it was read in the station's full list, where index 0 is the whole form, so the label drew its badge in a box laid out without it.
// A label that draws a badge stands in a box as wide as the whole form, on every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { LS, fontPx } from '../src/scene/labels/type.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { roomWith } from '../src/ui/tests/place.ts';
import { freeRoom, layoutClass } from '../src/ui/shell/room.ts';

const SCREENS = [
  ['phone 402', { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['phone 440', { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['ipad', { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, true],
  ['mac', { w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, false],
] as const;

type Drawn = { screen: string; vp: { w: number; h: number }; measure: LabelDeps['measure']; out: LabelController['out'] };
/** The labels of five stations that say `extras`, settled on every screen; `bypass`: with every collateral and shunt drawn. */
function settled(extras: object, bypass: boolean): Drawn[] {
  const got: Drawn[] = [];
  for (const [name, vp, thumb] of SCREENS) {
    const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;
    const room = roomWith(freeRoom(vp, layoutClass(thumb)), null);
    const rig = new CameraRig('play', room); rig.resize(vp.w, vp.h); rig.goTo('play', room, 0, 0); rig.update(0);
    let t = 1000;
    const deps = {
      now: () => t, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => ({ x0: 0, y0: 0, x1: vp.w, y1: vp.h }), view: () => ({ x0: 0, y0: 56, x1: vp.w, y1: vp.h }),
      vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure, pressure: () => 20, reading: () => null, cathere: () => 0, level: () => 'all', drawn: (v: { kind: string }) => bypass || (v.kind !== 'collateral' && v.kind !== 'shunt'),
      extras: () => ({ ...NO_EXTRAS, ...extras }),
    } as unknown as LabelDeps;
    const ctl = new LabelController(deps);
    ctl.setState({ ...NO_STATE, organNames: true, key: 'pressure', presenting: true, named: new Set(['RA', 'RHV', 'IVCS', 'SIN_R', 'CONF']), shown: new Set(['RA', 'RHV', 'IVCS', 'SIN_R', 'CONF']) });
    for (let i = 0; i < 160; i++) { t += 16; ctl.tick(); }
    got.push({ screen: name, vp, measure, out: ctl.out });
  }
  return got;
}

test('a label that draws its change badge has a box as wide as its whole form, with the key naming the unit', () => {
  let drawn = 0;
  for (const { screen, measure, out } of settled({ number: '19.7', unit: 'mmHg', delta: '+16.2 vs healthy', up: true }, true)) for (const d of out) {
    if (!d.delta || d.ghost) continue;
    drawn++;
    const need = measure(`${d.word} 00.0 ${d.delta}`, 11, 500);
    assert.ok(d.w >= need * 0.8, `${screen}: ${d.id} draws "${d.delta}" in a box ${d.w} px wide for ${Math.round(need)} px of words`);
  }
  assert.ok(drawn > 0, 'some label drew a badge');
});

test('a label that compares stands on two lines, the name over both readings, in a box that holds both and never beside a badge', () => {
  let drawn = 0;
  for (const { screen, vp, measure, out } of settled({ number: '22.8', unit: 'mmHg', delta: '+16.2 vs healthy', up: true, was: '25.5' }, false)) for (const d of out) {
    if (d.ghost || d.kind !== 'station' || !d.word.includes('\n')) continue;
    drawn++;
    const [name, was] = d.word.split('\n') as [string, string], px = fontPx(LS.NAME.size, vp);
    assert.equal(was, '25.5 to', `${screen}: ${d.id}`);
    assert.equal(d.delta || '', '', `${screen}: ${d.id} says the change once`);
    assert.ok(d.w >= Math.max(measure(name, px, LS.NAME.weight), measure('00.0 to 00.0', px, LS.NAME.weight)), `${screen}: ${d.id} box ${d.w} px wide`);
    assert.ok(d.h >= 2 * px * LS.LINE_H, `${screen}: ${d.id} box ${d.h} px tall`);
  }
  assert.ok(drawn >= 8, `the readings compared on the screens (${drawn})`);
});
