// An organ's caption on the printed figure stands on its own organ (design lead, 15 Dec 2026, the render at 6b1eeecc4: KIDNEY on the left gastric vein, on the small bowel 120 px below the
// unnamed kidney and on the stomach and spleen's edge; LIVER's leader on a portal vein branch; RIGHT ATRIUM on the IVC; STOMACH on the splenic vein's end). The screen sets an organ's caption
// at a fixed spot, often beside its organ (organ-screen.ts); while the notes take their pictures (notesNames.on) the caption stands centred on its organ's middle as the camera sees it
// now, its anchor there, and is left out where a nearer organ covers that point (organPaperAt). The screen's own places are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { LabelController, NO_STATE, type LabelDeps, type LabelState } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { notesNames } from '../src/scene/labels/notes-names.ts';
import { silhouettes, onOrgan, organOfName, organPaperAt } from '../src/scene/labels/organ-screen.ts';
import { x3, y3 } from '../src/scene/figure-frame.ts';
import { roomWith } from '../src/ui/tests/place.ts';
import { freeRoom, layoutClass } from '../src/ui/shell/room.ts';

const SCREENS = [
  ['phone 402', { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['ipad', { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, true],
  ['mac', { w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, false],
] as const;

function organDraws(vp: (typeof SCREENS)[number][1], thumb: boolean, paper: boolean, states: Partial<LabelState>[] = [{ organNames: true }]) {
  const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;
  const room = roomWith(freeRoom(vp, layoutClass(thumb)), null);
  const rig = new CameraRig('play', room); rig.resize(vp.w, vp.h); rig.goTo('play', room, 0, 0); rig.update(0);
  let t = 1000;
  const deps = {
    now: () => t, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => ({ x0: 0, y0: 0, x1: vp.w, y1: vp.h }),
    view: () => ({ x0: 0, y0: 56, x1: vp.w, y1: vp.h }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure, pressure: () => 20, reading: () => null,
    cathere: () => 0, level: () => 'all', drawn: () => true, extras: () => ({ ...NO_EXTRAS }),
  } as unknown as LabelDeps;
  notesNames.on = paper;
  try {
    const ctl = new LabelController(deps);
    for (const st of states) {
      ctl.setState({ ...NO_STATE, ...st });
      for (let i = 0; i < 200; i++) { t += 16; ctl.tick(); }
    }
    const v = new Vector3(), to = (x: number, y: number, z: number): [number, number] => { const p = rig.project(v.set(x3(x), y3(y), z), { x: 0, y: 0 }); return [p.x, p.y]; };
    return { draws: ctl.out.filter((d) => d.id.startsWith('organ:') && d.alpha > 0 && !d.ghost), sil: silhouettes(to), order: ctl.out.filter((d) => d.kind === 'station' && !d.ghost).map((d) => d.id.startsWith('organ:')) };
  } finally { notesNames.on = false; }
}

test('on paper every organ caption is centred on a point inside its own organ\'s silhouette as the camera sees it, and one whose middle a nearer organ covers is left out', () => {
  let judged = 0;
  for (const [name, vp, thumb] of SCREENS) {
    const { draws, sil } = organDraws(vp, thumb, true);
    for (const d of draws) {
      const word = d.word.replace(/\s+/g, ' ').trim(), cap = word.charAt(0) + word.slice(1).toLowerCase();
      const organ = organOfName(cap);
      if (!organ) continue;
      assert.ok(d.anchor && onOrgan(sil, organ, d.anchor.x, d.anchor.y), `${name}: ${word}'s anchor lies on its own organ`);
      assert.ok(Math.abs(d.x + d.w / 2 - d.anchor!.x) < 0.01 && Math.abs(d.y + d.h / 2 - d.anchor!.y) < 0.01, `${name}: ${word} stands centred on it`);
      assert.equal(organPaperAt(cap, sil)!.hidden, false, `${name}: ${word} is not drawn where its organ is covered`);
      judged++;
    }
    for (const n of ['Kidney']) if (organPaperAt(n, sil)?.hidden) assert.ok(!draws.some((d) => d.word.toLowerCase().startsWith(n.toLowerCase())), `${name}: ${n} is left out, its middle covered`);
  }
  assert.ok(judged >= 9, `${judged} captions judged`);
});

test('the screen keeps its places: with the notes off no caption moves to its organ\'s middle', () => {
  const [, vp, thumb] = SCREENS[2]!;
  const on = organDraws(vp, thumb, true), off = organDraws(vp, thumb, false);
  const moved = off.draws.filter((d) => { const p = on.draws.find((q) => q.id === d.id); return !p || Math.hypot(p.x - d.x, p.y - d.y) > 1; });
  assert.ok(moved.length > 0, 'the paper places differ from the screen\'s');
  assert.ok(off.draws.length >= on.draws.length, 'the screen leaves no caption out for the paper\'s rule');
});

// (a name drawn takes its room from every name drawn after it: controller.ts drawOut)
test('on paper the pressure sites take their room before the organs\' captions, though the captions were on the figure first (22 Dec: "Varices 0.6" was missing under RIGHT ATRIUM)', () => {
  const shown = new Set(['VAR', 'RA', 'LGV', 'PV', 'SMV', 'SV']);
  for (const [name, vp, thumb] of SCREENS) {
    const { order } = organDraws(vp, thumb, true, [{ organNames: true }, { shown, organNames: true }]);
    assert.ok(order.includes(true) && order.includes(false), `${name}: both kinds are drawn`);
    assert.ok(order.lastIndexOf(false) < order.indexOf(true), `${name}: an organ's caption is drawn before a pressure site`);
  }
});
