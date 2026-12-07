// "Should also label both, not just the right sided one" (owner, 7 Dec, on the Rex bypass capture): the split orbit's organ names stood on the page's figure only, because the one label controller projects
// through the page's camera. The twin has a controller of its own now (labels/LabelLayer.tsx), through the twin's camera and kept to the left half. Pinned: for any shot of a twin slide, a controller per
// camera names the same organs on its own figure, each inside its own half and none across the cut; and the layer wires them (twin first, so the page's keep-out is the one the probe reads).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
import { halveRoom } from '../src/scene/twin/region.ts';
import { splitShot, switchPlace, splitNameBoxes, SWITCH_H, SWITCH_W } from '../src/scene/twin/fit.ts';
import { OVERLAY } from '../src/decks/overlay.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import type { Shot } from '../src/scene/camera/shots.ts';

const SCREENS = [
  { name: 'Mac', vw: 1440, vh: 900, room: { x: 525, y: 0, w: 590, h: 820 } },
  { name: 'iPad', vw: 1180, vh: 820, room: { x: 470, y: 50, w: 690, h: 700 } },
  { name: 'iPhone', vw: 393, vh: 852, room: { x: 0, y: 60, w: 393, h: 430 } },
] as const;
const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;
const ORGANS = STATIONS.filter((s) => s.kind === 'organ').map((s) => s.id);

test('each figure of the split orbit names its organs through its own camera, inside its own half, none across the cut', async () => {
  const deck = (await loadBuiltin('meso-rex'))!;
  const shot = splitShot(deck.slides.find((s) => s.id === 'months')!.scene!.shot as Shot);
  for (const sc of SCREENS) {
    const halves = halveRoom(sc.room), cut = halves.main.x;
    const vp = { w: sc.vw, h: sc.vh, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
    const run = (room: typeof halves.twin) => {
      const rig = new CameraRig('play', room); rig.resize(sc.vw, sc.vh); rig.goTo(shot, room, 0, 0); rig.update(0);
      let t = 1000;
      const half = { x0: room.x, y0: Math.max(56, room.y), x1: room.x + room.w, y1: room.y + room.h };
      const d = {
        now: () => t, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => false,
        free: () => ({ x0: room.x, y0: room.y, x1: room.x + room.w, y1: room.y + room.h }), view: () => half, vp: () => vp, reversed: () => false, words: () => null,
        blockers: () => [], measure, pressure: () => null, reading: () => null, level: () => 'all', cathere: () => 0,
      } as unknown as LabelDeps;
      const ctl = new LabelController(d);
      ctl.setState({ ...NO_STATE, organNames: true, presenting: true, shown: new Set(ORGANS) });
      for (let i = 0; i < 200; i++) { t += 16; ctl.tick(); }
      return { out: ctl.out.filter((o) => o.kind === 'station' && !o.ghost), half };
    };
    const left = run(halves.twin), right = run(halves.main);
    assert.ok(left.out.length >= 4, `${sc.name}: the twin names its organs (${left.out.length})`);
    assert.deepEqual(left.out.map((o) => o.id).sort(), right.out.map((o) => o.id).sort(), `${sc.name}: both figures name the same organs`);
    for (const o of left.out) assert.ok(o.x >= left.half.x0 - 0.5 && o.x + o.w <= Math.min(left.half.x1, cut) + 0.5, `${sc.name}: ${o.id} of the twin stands in the left half (${o.x.toFixed(0)}..${(o.x + o.w).toFixed(0)}, cut ${cut})`);
    for (const o of right.out) assert.ok(o.x >= right.half.x0 - 0.5 && o.x + o.w <= right.half.x1 + 0.5, `${sc.name}: ${o.id} of the page stands in the right half`);
  }
});

test('the label layer gives the twin a controller of its own, kept to the left half, and the page\'s to the right, with the twin ticked first', () => {
  const src = readFileSync('src/scene/labels/LabelLayer.tsx', 'utf8');
  assert.match(src, /const twinCtl = new LabelController\(twinDeps\)/);
  assert.match(src, /project: \(p, out\) => twinRig\(\)\?\.project\(p, out\)/, 'through the twin\'s camera');
  assert.match(src, /free: \(\) => inHalf\(rectToBox\(ui\.getState\(\)\.boxes\.free\), 'main'\)/, 'the page keeps to the right half');
  assert.match(src, /free: \(\) => inHalf\(rectToBox\(ui\.getState\(\)\.boxes\.free\), 'twin'\)/, 'the twin to the left');
  assert.ok(src.indexOf('twinWant = twinCtl.tick()') < src.indexOf('ctl.tick() || cardFrames'), 'the twin ticks first: the page writes the shared key keep-out last');
  assert.match(src, /key: null, presenting: l\.presenting/, 'no key and no card on the twin');
});

test('the switch of the turn by hand stands at the cut, clear of both titles and inside the room, on every screen and for every twin slide', () => {
  for (const [id, slide] of Object.entries(OVERLAY).filter(([, o]) => o.split) as [string, { split: { against: string; againstNote?: string; label: string; labelNote?: string } }][]) {
    for (const sc of SCREENS) {
      const halves = halveRoom(sc.room), cut = halves.main.x;
      const title = { left: slide.split.against, right: slide.split.label, leftNote: slide.split.againstNote, rightNote: slide.split.labelNote, lx: halves.twin.x + halves.twin.w / 2, ly: sc.room.y + 80, rx: halves.main.x + halves.main.w / 2, ry: sc.room.y + 80 };
      const at = switchPlace(title, cut, sc.room.y);
      assert.equal(at.cx, cut);
      const boxes = splitNameBoxes({ on: true, ...title, ...at });
      assert.equal(boxes.length, 3, 'two titles and the switch');
      const [a, b, s] = boxes as [typeof boxes[0], typeof boxes[0], typeof boxes[0]];
      const hit = (p: typeof a, q: typeof a) => p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1;
      assert.ok(!hit(s, a) && !hit(s, b), `${id} ${sc.name}: the switch stands clear of both titles`);
      assert.ok(s.y1 - s.y0 === SWITCH_H && s.x1 - s.x0 === SWITCH_W && at.cy >= sc.room.y, `${id} ${sc.name}: a full touch target, not above the room`);
    }
  }
});
