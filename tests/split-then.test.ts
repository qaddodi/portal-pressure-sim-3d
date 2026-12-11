// "Then and now" on the split orbit (owner, 3 Dec; docs/approved/split-orbit.md): Meso-Rex 8 beside Meso-Rex 1 and Cause treated 3 beside Cause treated 1. Pins that the left figure is the
// named slide's recorded state, that the names are the slides' own words standing over their own figures, that each half holds its whole figure (no cut down the middle) and Meso-Rex 8 its
// whole spleen, and that a split with no `with` is the healthy liver as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import { OVERLAY } from '../src/decks/overlay.ts';
import { splitOf, type SplitSlide } from '../src/decks/split-slides.ts';
import type { Shot } from '../src/scene/camera/shots.ts';
import { FOV, viewAxes } from '../src/scene/camera/shots.ts';
import { effectiveDistance, type Room } from '../src/scene/camera/room.ts';
import { boxOfNames, VISIBLE_FIGURE_NAMES, type Box3 } from '../src/scene/anatomy/source.ts';
import { halveRoom } from '../src/scene/twin/region.ts';
import { splitShot, nameOver, frameTop, figureTop, titleHeight, splitNameBoxes, NAME_GAP, NAME_LINE, NAME_EDGE, SWEEP_DEG } from '../src/scene/twin/fit.ts';
import { thenPatient, splitThen } from '../src/ui/deck/split-then.ts';
import { healthyFrame } from '../src/scene/twin/twin.ts';
import { resultsOf } from './helpers-deck-chain.ts';
import { CelScene } from '../src/scene/scene.ts';
import { bindSplit, leaveSplit, splitEnterNow, splitGoTo, splitShotFor, splitTwinPatient, useSplitUi } from '../src/scene/twin/split.ts';

const PAIRS = [
  { deck: 'meso-rex', slide: 'months', with: 'child', n: 8, mock: true },
  { deck: 'cause-treated', slide: 'year2', with: 'before', n: 3, mock: true },
  // (8 Dec, the ascites talk: schistosomiasis beside cirrhosis; its whole-figure shot never overhung a half, so it is not one of the 3 Dec mock's two defects)
  { deck: 'ascites', slide: 'where-fig', with: 'where', n: 7, mock: false },
] as const;

/** Rooms the cards leave on the owner's three screens (CSS px: the viewport, then the free room), cards on the left on the larger two, at the foot on the phone. */
const SCREENS: readonly { name: string; vw: number; vh: number; room: Room }[] = [
  { name: 'Mac', vw: 1440, vh: 900, room: { x: 525, y: 0, w: 590, h: 820 } },
  { name: 'iPad', vw: 1180, vh: 820, room: { x: 470, y: 50, w: 690, h: 700 } },
  { name: 'iPhone', vw: 393, vh: 852, room: { x: 0, y: 60, w: 393, h: 430 } },
];

async function slideOf(deckId: string, id: string) {
  const d = (await loadBuiltin(deckId))!;
  const s = d.slides.find((x) => x.id === id);
  assert.ok(s, `${deckId} has a slide ${id}`);
  return s!;
}
const shotOf = async (deckId: string, id: string): Promise<Shot> => {
  const s = await slideOf(deckId, id);
  assert.ok(s.scene?.shot && typeof s.scene.shot !== 'string', `${deckId}/${id} has its own shot`);
  return s.scene!.shot as Shot;
};

/** Where a box's corners land across the screen (CSS px), the shot fitted into `room` as the camera fits it at rest, turned `dyaw`: its left and right, top and bottom. */
function onScreen(b: Box3, shot: Shot, room: Room, vw: number, vh: number, dyaw = 0): { l: number; r: number; t: number; b: number } {
  const d = effectiveDistance(shot, room, vh, vw), per = vh / (2 * Math.tan((FOV * Math.PI) / 360));
  const yaw = shot.yaw + dyaw, p = shot.pitch, { right, up } = viewAxes(yaw, p);
  const back = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)];
  const eye = shot.target.map((v, i) => v + back[i]! * d);
  const cx = room.x + room.w / 2, cy = room.y + room.h / 2;
  let l = Infinity, r = -Infinity, t = Infinity, bt = -Infinity;
  for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) {
    const q = [x - eye[0]!, y - eye[1]!, z - eye[2]!];
    const depth = -(q[0]! * back[0]! + q[1]! * back[1]! + q[2]! * back[2]!);
    const sx = cx + (per * (q[0]! * right[0] + q[1]! * right[1] + q[2]! * right[2])) / depth;
    const sy = cy - (per * (q[0]! * up[0] + q[1]! * up[1] + q[2]! * up[2])) / depth;
    l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); bt = Math.max(bt, sy);
  }
  return { l, r, t, b: bt };
}
const DRAWN = boxOfNames(VISIBLE_FIGURE_NAMES, true).box!;

test('the then-and-now slides ask for the split with the earlier slide, and no other slide asks for one', async () => {
  assert.deepEqual(Object.entries(OVERLAY).filter(([, o]) => o.split).map(([k]) => k).sort(), PAIRS.map((p) => `${p.deck}/${p.slide}`).sort());
  for (const p of PAIRS) {
    const s = await slideOf(p.deck, p.slide);
    const sp = splitOf(s);
    assert.ok(sp, `${p.deck}/${p.slide} asks for the split`);
    assert.equal(sp!.with, p.with);
    const ids = copiedOf(p.deck)!.slides.map((x) => x.id);
    assert.equal(ids.indexOf(p.slide) + 1, p.n, `${p.deck}/${p.slide} is slide ${p.n}`);
    assert.ok(ids.indexOf(p.with) >= 0 && ids.indexOf(p.with) < ids.indexOf(p.slide), `${p.with} is an earlier slide of ${p.deck}`);
  }
});

test('the names are the slides\' own words: the earlier slide\'s over the left figure, this slide\'s over the right', async () => {
  const words = async (deckId: string, id: string) => {
    const s = await slideOf(deckId, id);
    return [s.title, s.kicker, s.lapse?.to, s.lapse?.from].filter((x): x is string => typeof x === 'string').join(' | ').toLowerCase();
  };
  for (const p of PAIRS) {
    const sp = OVERLAY[`${p.deck}/${p.slide}`]!.split as SplitSlide;
    assert.ok((await words(p.deck, p.with)).includes(sp.against.toLowerCase()), `"${sp.against}" is in ${p.deck}/${p.with}'s words`);
    assert.ok((await words(p.deck, p.slide)).includes(sp.label.toLowerCase()), `"${sp.label}" is in ${p.deck}/${p.slide}'s words`);
    assert.ok(sp.against.length <= 24 && sp.label.length <= 24, 'short enough to stand over a half on a phone');
  }
});

test('the left figure is the named slide\'s recorded state, every number the record\'s own', async () => {
  for (const p of PAIRS) {
    const d = copiedOf(p.deck)!, i = d.slides.findIndex((s) => s.id === p.with);
    const results = await resultsOf(d, i);
    const rec = results[i] as { fp: Record<string, unknown> & { at: { P: ArrayLike<number>; Q: ArrayLike<number>; D: ArrayLike<number> } }; params: unknown };
    const then = thenPatient(p.deck, p.with, results as never);
    assert.ok(then, `${p.deck}/${p.with}: a patient from its record`);
    assert.equal(then!.key, `${p.deck}/${p.with}`);
    assert.deepEqual(Array.from(then!.frame.P), Array.from(Float32Array.from(rec.fp.at.P)), 'pressures');
    assert.deepEqual(Array.from(then!.frame.Q), Array.from(Float32Array.from(rec.fp.at.Q)), 'flows');
    assert.deepEqual(Array.from(then!.frame.D), Array.from(Float32Array.from(rec.fp.at.D)), 'widths');
    assert.equal(then!.frame.metrics.hvpg, rec.fp.hvpg);
    assert.equal((then!.frame.metrics.varix as { d?: number }).d, rec.fp.varix);
    assert.equal(then!.params, rec.params, 'the slide\'s own parameters (its disease drawn)');
    assert.equal(thenPatient(p.deck, p.with, results as never), then, 'asked again, the same patient');
    // (the then slide is a sick patient: not the healthy liver)
    assert.ok((rec.fp.hvpg as number) > 0 || (rec.fp.ppg as number) > 5);
  }
});

test('the twin shows that patient, and a split with no `with` is the healthy liver as before', () => {
  const z = new Array(400).fill(0);
  assert.equal(splitThen('meso-rex', { label: 'A', against: 'B' }), null, 'no `with`: the healthy liver');
  assert.equal(splitThen('meso-rex', { label: 'A', against: 'B', with: 'child' }, ), splitThen('meso-rex', { label: 'A', against: 'B', with: 'child' }));
  try {
    const page = new CelScene();
    bindSplit({ scene: page, stage: () => ({ w: 1440, h: 900 }), look: () => 'light', phone: () => false });
    splitGoTo('play', { x: 300, y: 0, w: 600, h: 800 }, 0);
    // healthy: the profile's own frame, no parameters
    splitEnterNow({ P: z, Q: z, D: z.map(() => 1) }, { left: 'Healthy', right: 'Schistosomiasis' });
    const h = splitTwinPatient()!;
    assert.deepEqual(Array.from(h.frame!.D), Array.from(healthyFrame({ P: z, Q: z, D: z.map(() => 1) }).D));
    assert.equal(h.params, null);
    leaveSplit();
    // then and now: the earlier slide's frame and parameters
    const frame = healthyFrame({ P: z.map(() => 7), Q: z, D: z.map(() => 2) }), params = { cirrhosis: 0.5 };
    splitGoTo('play', { x: 300, y: 0, w: 600, h: 800 }, 0);
    splitEnterNow({ P: z, Q: z, D: z }, { left: 'Before', right: 'After', then: { key: 'x/y', frame, params } });
    const t = splitTwinPatient()!;
    assert.equal(t.frame, frame); assert.equal(t.params, params);
    assert.equal(useSplitUi.getState().left, 'Before');
    leaveSplit();
    assert.equal(splitTwinPatient(), null);
    assert.equal(splitShotFor('play'), 'play', 'with no twin the page keeps the slide\'s own shot');
  } finally { leaveSplit(); bindSplit(null); }
});

test('each half holds its whole figure: neither reaches the cut, at the front and through the turn, on Mac, iPad and iPhone', async () => {
  const turn = (SWEEP_DEG * Math.PI) / 180;
  for (const p of PAIRS) {
    const shot = await shotOf(p.deck, p.slide);
    const half = splitShot(shot);
    for (const sc of SCREENS) {
      const r = halveRoom(sc.room), cut = r.main.x;
      for (const dyaw of [0, -turn, turn]) {
        const left = onScreen(DRAWN, half, r.twin, sc.vw, sc.vh, dyaw), right = onScreen(DRAWN, half, r.main, sc.vw, sc.vh, dyaw);
        assert.ok(left.r <= cut + 0.5, `${p.deck}/${p.slide} ${sc.name} turn ${dyaw.toFixed(2)}: the left figure reaches ${(left.r - cut).toFixed(1)} px past the cut`);
        assert.ok(right.l >= cut - 0.5, `${p.deck}/${p.slide} ${sc.name} turn ${dyaw.toFixed(2)}: the right figure reaches ${(cut - right.l).toFixed(1)} px past the cut`);
      }
      // (the subject itself, the slide's own frame, stands whole inside each half)
      const sub: Box3 = [shot.target[0] - shot.half[0], shot.target[1] - shot.half[1], shot.target[2], shot.target[0] + shot.half[0], shot.target[1] + shot.half[1], shot.target[2]];
      for (const room of [r.twin, r.main]) {
        const s = onScreen(sub, half, room, sc.vw, sc.vh);
        assert.ok(s.l >= room.x - 0.5 && s.r <= room.x + room.w + 0.5 && s.t >= room.y - 0.5 && s.b <= room.y + room.h + 0.5, `${p.deck}/${p.slide} ${sc.name}: the subject leaves its half`);
      }
    }
    // the defect pinned: the slide's own shot in a half let the figure cross the cut, where the other half's region sliced it (3 Dec mock, Mac: the liver)
    if (!p.mock) continue;
    const r = halveRoom(SCREENS[0]!.room), own = (room: Room) => onScreen(DRAWN, shot, room, 1440, 900);
    assert.ok(own(r.main).l < r.main.x || own(r.twin).r > r.main.x, `${p.deck}/${p.slide}: the slide's own shot overhangs its half (the cut the mock showed)`);
  }
});

test('Meso-Rex 8 holds the whole spleen in both halves', async () => {
  const shot = splitShot(await shotOf('meso-rex', 'months'));
  const spleen = boxOfNames(['spleen'], true).box!;
  for (const sc of SCREENS) {
    const r = halveRoom(sc.room);
    for (const [name, room] of [['left', r.twin], ['right', r.main]] as const) {
      const s = onScreen(spleen, shot, room, sc.vw, sc.vh);
      assert.ok(s.l >= room.x - 0.5 && s.r <= room.x + room.w + 0.5 && s.t >= room.y - 0.5 && s.b <= room.y + room.h + 0.5,
        `${sc.name} ${name}: the spleen stands ${s.l.toFixed(0)}..${s.r.toFixed(0)} x ${s.t.toFixed(0)}..${s.b.toFixed(0)} in a room ${room.x}..${room.x + room.w} x ${room.y}..${room.y + room.h}`);
    }
  }
});

test('each title stands over its own figure, its foot a gap above the top of what is drawn, never above the room', async () => {
  for (const p of PAIRS) {
    const shot = splitShot(await shotOf(p.deck, p.slide));
    for (const sc of SCREENS) {
      const r = halveRoom(sc.room);
      for (const room of [r.twin, r.main]) {
        for (const h of [NAME_LINE, titleHeight('a line')]) {
          const at = nameOver(shot, room, sc.vw, sc.vh, h), top = Math.min(frameTop(shot, room, sc.vw, sc.vh), figureTop(shot, room, sc.vw, sc.vh));
          assert.equal(at.x, room.x + room.w / 2, 'centred over its own half');
          assert.ok(at.x > room.x && at.x < room.x + room.w);
          assert.ok(at.y >= room.y + NAME_EDGE, 'never above the room');
          assert.ok(at.y + h <= top + 0.5 || at.y === room.y + NAME_EDGE, `${p.deck} ${sc.name}: the title stands clear of its figure`);
          // (close over it: the gap, or the room's top when the figure reaches it)
          if (at.y > room.y + NAME_EDGE) assert.ok(Math.abs(top - (at.y + h) - NAME_GAP) < 0.5, `${p.deck} ${sc.name}: ${(top - at.y - h).toFixed(1)} px over the figure`);
        }
      }
      const a = nameOver(shot, r.twin, sc.vw, sc.vh), b = nameOver(shot, r.main, sc.vw, sc.vh);
      assert.ok(a.x < r.main.x && b.x > r.main.x, 'the left name over the left figure, the right over the right');
    }
  }
});

// The defect pinned (7 Dec, the owner's capture of Meso-Rex 8): the title stood on the shot's frame top, which holds the slide's subject, so it floated beside the right atrium. It must stand above the
// DRAWN figure's top, at the front and at both ends of the turn, on every screen and for every twin slide.
test('a title is never over the figure it names: it stands above the top of every drawn organ, front and turned', async () => {
  const h = titleHeight('a line');
  for (const p of PAIRS) {
    const shot = splitShot(await shotOf(p.deck, p.slide));
    for (const sc of SCREENS) {
      const r = halveRoom(sc.room);
      for (const room of [r.twin, r.main]) {
        const at = nameOver(shot, room, sc.vw, sc.vh, h);
        if (at.y === room.y + NAME_EDGE) continue;   // (the figure reaches the room's top: the title stays in the room)
        for (const dy of [0, -(SWEEP_DEG * Math.PI) / 180, (SWEEP_DEG * Math.PI) / 180]) {
          const t = onScreen(DRAWN, shot, room, sc.vw, sc.vh, dy).t;
          assert.ok(at.y + h <= t + 0.5, `${p.deck} ${sc.name}: the title ends at ${(at.y + h).toFixed(0)}, the figure starts at ${t.toFixed(0)} (turned ${dy.toFixed(2)})`);
        }
      }
    }
  }
});

test('every twin slide carries a plain line under each name, and the claim boxes grow to hold it', () => {
  for (const p of PAIRS) {
    const sp = OVERLAY[`${p.deck}/${p.slide}`]!.split!;
    assert.ok(sp.againstNote && sp.labelNote, `${p.deck}/${p.slide}: a plain line under both names`);
    assert.ok(sp.againstNote!.length <= 32 && sp.labelNote!.length <= 32, 'a line, not a sentence');
  }
  const base = { on: true, left: 'Chronic PVT', right: 'Months later', lx: 300, ly: 100, rx: 900, ry: 100 };
  const one = splitNameBoxes(base), two = splitNameBoxes({ ...base, leftNote: 'Before the bypass', rightNote: 'After the Rex bypass' });
  assert.ok(two[0]!.y1 - two[0]!.y0 > one[0]!.y1 - one[0]!.y0, 'the box holds the line too');
  assert.ok(two[1]!.x1 - two[1]!.x0 > one[1]!.x1 - one[1]!.x0, 'and the wider of the two');
});
