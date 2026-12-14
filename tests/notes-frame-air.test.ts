// A figure in the printed notes lies whole inside its tile (notes art-direction review item 10, "Hard crops"; design lead, 14 Dec 2026: the rounded tile stays, the framing is the fix, for every close-up
// kind). Framing math only, no render: while the notes draw, the camera frames a shot that is not a whole-figure frame in the room less the fade's width (fit.ts frameInset), so the subject's box plus that
// air lies inside the tile; the catheter's chase is fitted to the same smaller room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBULE_CAMS, lobuleShot, sinusoidShot, unitShot } from '../src/scene/lobule/shots.ts';
import { UNIT_IDS } from '../src/scene/lobule/geometry.ts';
import { airRoom, airSize, notesFrame } from '../src/scene/camera/notes-frame.ts';
import { chaseRoomScale } from '../src/scene/camera/chase.ts';
import { subjectBox, type Room } from '../src/scene/camera/room.ts';
import { SHOTS, type Shot } from '../src/scene/camera/shots.ts';
import { tipCloseShot } from '../src/ui/deck/cath-shot.ts';
import { frameInset } from '../src/ui/deck/figures/fit.ts';
import { fadeInset } from '../src/ui/deck/figures/grow.ts';
import { FEATHER, GRID_W, SEAM } from '../src/ui/deck/figures/wrap.ts';

const ROOMS: Room[] = [[420, 300], [440, 425], [402, 320], [1200, 700], [300, 900], [640, 360], [820, 560]].map(([w, h]) => ({ x: 30, y: 20, w: w!, h: h! }));
/** Every kind of close view the notes print: the body's part shots, the catheter's tip and ostium close-ups, the lobule's stations and units, the sinusoid; and the whole-figure frame, which is left alone. */
const close = (): [string, Shot][] => [
  ...(['route', 'free', 'wedge', 'hvpg', 'pick'] as const).map((k) => [k, SHOTS[k]] as [string, Shot]),
  ...(['tip', 'ostium'] as const).flatMap((m) => { const s = tipCloseShot(m); return s ? [[`close-${m}`, s] as [string, Shot]] : []; }),
  ...LOBULE_CAMS.map((c) => [c, lobuleShot(c)] as [string, Shot]),
  ...UNIT_IDS.map((u) => [`unit-${u}`, unitShot(u)] as [string, Shot]),
  ['sinusoid-wide', sinusoidShot(false, 300)], ['sinusoid-tall', sinusoidShot(true, 300)], ['sinusoid-plain', sinusoidShot()],
];
const on = <T>(run: () => T): T => { notesFrame.inset = frameInset; try { return run(); } finally { notesFrame.inset = null; } };

test('the air is the fade at the frame and a little more', () => {
  for (const r of ROOMS) {
    const k = frameInset(r.w, r.h);
    assert.ok(k >= fadeInset({ w: r.w, h: r.h }, SEAM, GRID_W, FEATHER), 'never less than the fade the names stay out of');
    assert.ok(k < Math.min(r.w, r.h) / 4, `${r.w}x${r.h}: the air leaves most of the tile to the subject`);
  }
});

test('off the notes the room is the room, and a whole-figure frame is framed as it was', () => {
  const r = ROOMS[0]!;
  assert.equal(notesFrame.inset, null, 'the app has no inset');
  assert.equal(airRoom(r, SHOTS.hvpg), r);
  assert.equal(airSize(r), r);
  on(() => {
    assert.equal(airRoom(r, SHOTS.play), r, 'the Fit frame fades at its ends by design');
    assert.ok(SHOTS.play.fill, 'and it says so by its fill');
    assert.equal(airRoom(r, { fill: 0.96 }), r);
  });
});

test('on the notes, any other shot\'s room is shrunk about its middle by the air on every side', () => {
  for (const r of ROOMS) on(() => {
    const k = frameInset(r.w, r.h), a = airRoom(r, SHOTS.hvpg);
    assert.ok(Math.abs(a.x - (r.x + k)) < 1e-9 && Math.abs(a.y - (r.y + k)) < 1e-9 && Math.abs(a.w - (r.w - 2 * k)) < 1e-9 && Math.abs(a.h - (r.h - 2 * k)) < 1e-9, `${r.w}x${r.h}`);
    assert.deepEqual(airSize(r), { w: a.w, h: a.h });
  });
  on(() => { const a = airRoom({ x: 0, y: 0, w: 40, h: 40 }, SHOTS.hvpg); assert.ok(a.w >= 10 && a.h >= 10, 'a tiny stage keeps a frame'); });
});

test('over every kind of close view and every room: the subject plus the air lies inside the tile', () => {
  let n = 0;
  for (const [name, s] of close()) for (const r of ROOMS) {
    const k = frameInset(r.w, r.h), vh = Math.max(r.h, 700);
    on(() => {
      const b = subjectBox(s, airRoom(r, s), vh);
      assert.ok(b.x0 >= r.x + k - 1e-6 && b.y0 >= r.y + k - 1e-6 && b.x1 <= r.x + r.w - k + 1e-6 && b.y1 <= r.y + r.h - k + 1e-6, `${name} in ${r.w}x${r.h}: ${JSON.stringify(b)}`);
    });
    n++;
  }
  assert.ok(n > 150);
});

test('and without the air the app\'s own framing does stand in the fade (the fault this pins)', () => {
  for (const [name, s] of [['lobule', lobuleShot('lobule')], ['hvpg', SHOTS.hvpg], ['free', SHOTS.free]] as const) {
    let into = 0;
    for (const r of ROOMS) {
      const b = subjectBox(s, r, Math.max(r.h, 700)), k = frameInset(r.w, r.h);
      if (b.x0 < r.x + k || b.x1 > r.x + r.w - k || b.y0 < r.y + k || b.y1 > r.y + r.h - k) into++;
    }
    assert.ok(into >= ROOMS.length / 2, `${name}: the app's framing reaches into the notes' fade in most rooms (${into} of ${ROOMS.length})`);
  }
});

test('the catheter\'s chase is fitted to the smaller room, so it stands further back', () => {
  for (const r of ROOMS) on(() => {
    assert.ok(chaseRoomScale(airSize(r), 874) > chaseRoomScale(r, 874), `${r.w}x${r.h}`);
  });
});
