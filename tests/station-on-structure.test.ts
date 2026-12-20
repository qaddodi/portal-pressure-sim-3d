// A station's dot stands on its own structure (design lead, 15 Dec 2026, the notes render at 6b1eeecc4, N2: "Right atrium 15" hung on the cava with the heart beside it, so it read as the IVC's
// name and "IVC 13" under it as the atrium's; hvpg Fig 16, where-resistance Fig 5, sites Fig 12). The original app lights the right atrium as the heart (TARGETS organ 'heart', no vessel); its
// topology node is where the cava ends, on the cava's line at the heart's left edge. A point station lit as an organ and no vessel stands on that organ's front face, clear of every vessel
// drawn over it, on the screen and on paper, on every screen size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { notesNames } from '../src/scene/labels/notes-names.ts';
import { STATIONS, seenAt, nodeAt } from '../src/scene/labels/stations.ts';
import { TARGETS_FIG } from '../src/scene/labels/figure-targets.ts';
import { silhouettes, onOrgan } from '../src/scene/labels/organ-screen.ts';
import { stationDot } from '../src/decks/hp/cams.ts';
import { x3, y3 } from '../src/scene/figure-frame.ts';
import { MAPPED } from '../src/scene/vessels/network.ts';
import { REST, coursesOf } from '../src/scene/vessels/shape.ts';
import { roomWith } from '../src/ui/tests/place.ts';
import { freeRoom, layoutClass } from '../src/ui/shell/room.ts';

const SCREENS = [
  ['phone 402', { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, true],
  ['ipad', { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, true],
  ['mac', { w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, false],
] as const;

const organLit = STATIONS.filter((s) => {
  const t = (TARGETS_FIG as Record<string, { edges?: readonly string[]; organ?: string }>)[s.id];
  return s.kind === 'point' && !!t?.organ && !t.edges?.length;
});

test('a point station the original app lights as an organ stands on that organ\'s front face, with no vessel drawn over its dot', () => {
  assert.ok(organLit.some((s) => s.id === 'RA'), 'the right atrium is lit as the heart');
  const v = new Vector3();
  for (const s of organLit) {
    s.at(0.5, v);
    // (seenAt with no host of its own and no radius: 0 when an always-drawn vessel's tube covers the point in the front view)
    assert.ok(seenAt('', 0, v.x, v.y, v.z) > 0, `${s.id}'s dot is on its organ, not under a vessel (the cava ran over the atrium's node)`);
  }
});

function draws(vp: (typeof SCREENS)[number][1], thumb: boolean, paper: boolean) {
  const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => t.length * size * 0.56 + track * t.length;
  const room = roomWith(freeRoom(vp, layoutClass(thumb)), null);
  const rig = new CameraRig('play', room); rig.resize(vp.w, vp.h); rig.goTo('play', room, 0, 0); rig.update(0);
  let t = 1000;
  const deps = {
    now: () => t, project: (p: Vector3, o: { x: number; y: number }) => rig.project(p, o), cameraMoving: () => rig.isMoving, free: () => ({ x0: 0, y0: 0, x1: vp.w, y1: vp.h }),
    view: () => ({ x0: 0, y0: 56, x1: vp.w, y1: vp.h }), vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure, pressure: () => 15, reading: () => null,
    cathere: () => 0, level: () => 'all', drawn: () => true, extras: () => ({ ...NO_EXTRAS }),
  } as unknown as LabelDeps;
  notesNames.on = paper;
  try {
    const ctl = new LabelController(deps);
    ctl.setState({ ...NO_STATE, named: new Set(organLit.map((s) => s.id).concat('IVCS')) });
    for (let i = 0; i < 200; i++) { t += 16; ctl.tick(); }
    const v = new Vector3(), to = (x: number, y: number, z: number): [number, number] => { const p = rig.project(v.set(x3(x), y3(y), z), { x: 0, y: 0 }); return [p.x, p.y]; };
    // (the screen distance from a point to the nearest always-drawn vessel's tube wall: negative inside a tube)
    const tubes = MAPPED.filter((m) => m.kind !== 'collateral' && m.kind !== 'shunt').map((m) => ({ r: m.radius, pts: coursesOf(m, REST)[0]!.pts }));
    const px = (q: readonly number[]) => { const a = rig.project(v.set(q[0]!, q[1]!, q[2]!), { x: 0, y: 0 }), b = rig.project(v.set(q[0]! + 1, q[1]!, q[2]!), { x: 0, y: 0 }); return { x: a.x, y: a.y, k: b.x - a.x }; };
    const offTube = (x: number, y: number) => Math.min(...tubes.flatMap((tb) => tb.pts.map((q) => { const p = px(q); return Math.hypot(p.x - x, p.y - y) - tb.r * Math.abs(p.k); })));
    return { out: ctl.out.filter((d) => d.alpha > 0 && !d.ghost), sil: silhouettes(to), offTube };
  } finally { notesNames.on = false; }
}

test('the right atrium\'s name points at the heart, not at the cava, on every screen and on paper', () => {
  let judged = 0;
  for (const [name, vp, thumb] of SCREENS) for (const paper of [false, true]) {
    const { out, sil, offTube } = draws(vp, thumb, paper);
    for (const s of organLit) {
      const d = out.find((q) => q.id === s.id);
      assert.ok(d?.anchor, `${name}${paper ? ' paper' : ''}: ${s.id} is named`);
      const organ = (TARGETS_FIG as Record<string, { organ?: string }>)[s.id]!.organ!;
      assert.ok(onOrgan(sil, organ, d.anchor.x, d.anchor.y), `${name}${paper ? ' paper' : ''}: ${s.id}'s anchor lies on the ${organ}`);
      assert.ok(offTube(d.anchor.x, d.anchor.y) > 0, `${name}${paper ? ' paper' : ''}: ${s.id}'s anchor is on no vessel's tube`);
      judged++;
    }
  }
  assert.ok(judged >= 6, `${judged} judged`);
});

// A name moved onto its organ moves no slide frame: the frame keeps the node (9019a51d3 shifted figures 24 px).
test('the frame holds the atrium node, not the name on the heart', () => {
  const st = STATIONS.find((s) => s.id === 'RA')!, dot = st.at(st.u0, new Vector3()), node = nodeAt('RA');
  assert.ok(Math.hypot(dot.x - node[0], dot.y - node[1], dot.z - node[2]) > 0.02);
  assert.deepEqual(stationDot('RA'), [...node]);
  for (const s of STATIONS.filter((x) => !x.frameAt)) {
    const d = stationDot(s.id), v = s.at(s.u0, new Vector3());
    if (d) assert.deepEqual(d, [v.x, v.y, v.z], s.id);
  }
});
