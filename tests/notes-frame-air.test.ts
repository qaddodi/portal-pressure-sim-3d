// A lobule or sinusoid figure in the printed notes lies whole inside its tile (notes art-direction review item 10, "Hard crops"; design lead, 14 Dec 2026: the rounded tile stays, the framing is the
// fix). Framing math only, no render: while the notes draw, the camera frames a micro shot in the room less the fade's width (fit.ts frameInset), so the subject's box plus that air lies inside the tile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBULE_CAMS, lobuleShot, sinusoidShot, unitShot } from '../src/scene/lobule/shots.ts';
import { UNIT_IDS } from '../src/scene/lobule/geometry.ts';
import { airRoom, notesFrame } from '../src/scene/camera/notes-frame.ts';
import { subjectBox, type Room } from '../src/scene/camera/room.ts';
import { frameInset } from '../src/ui/deck/figures/fit.ts';
import { fadeInset } from '../src/ui/deck/figures/grow.ts';
import { FEATHER, GRID_W, SEAM } from '../src/ui/deck/figures/wrap.ts';
import type { Shot } from '../src/scene/camera/shots.ts';

const ROOMS: Room[] = [[420, 300], [440, 425], [402, 320], [1200, 700], [300, 900], [640, 360], [820, 560]].map(([w, h]) => ({ x: 30, y: 20, w: w!, h: h! }));
const shots = (): [string, Shot][] => [
  ...LOBULE_CAMS.map((c) => [c, lobuleShot(c)] as [string, Shot]),
  ...UNIT_IDS.map((u) => [`unit-${u}`, unitShot(u)] as [string, Shot]),
  ['sinusoid-wide', sinusoidShot(false, 300)], ['sinusoid-tall', sinusoidShot(true, 300)], ['sinusoid-plain', sinusoidShot()],
];
const off = <T>(on: () => T): T => { notesFrame.inset = frameInset; try { return on(); } finally { notesFrame.inset = null; } };

test('the air is the fade at the frame and a little more', () => {
  for (const r of ROOMS) {
    const k = frameInset(r.w, r.h);
    assert.ok(k >= fadeInset({ w: r.w, h: r.h }, SEAM, GRID_W, FEATHER), 'never less than the fade the names stay out of');
    assert.ok(k < Math.min(r.w, r.h) / 4, `${r.w}x${r.h}: the air leaves most of the tile to the subject`);
  }
});

test('off the notes, and for any shot that is not a micro one, the room is the room', () => {
  const r = ROOMS[0]!;
  assert.equal(notesFrame.inset, null, 'the app has no inset');
  assert.equal(airRoom(r, true), r);
  off(() => { assert.equal(airRoom(r, undefined), r, 'a body shot is framed as it was'); assert.equal(airRoom(r, false), r); });
});

test('on the notes, a micro shot\'s room is shrunk about its middle by the air on every side', () => {
  for (const r of ROOMS) off(() => {
    const k = frameInset(r.w, r.h), a = airRoom(r, true);
    assert.ok(Math.abs(a.x - (r.x + k)) < 1e-9 && Math.abs(a.y - (r.y + k)) < 1e-9 && Math.abs(a.w - (r.w - 2 * k)) < 1e-9 && Math.abs(a.h - (r.h - 2 * k)) < 1e-9, `${r.w}x${r.h}`);
  });
  off(() => { const a = airRoom({ x: 0, y: 0, w: 40, h: 40 }, true); assert.ok(a.w >= 10 && a.h >= 10, 'a tiny stage keeps a frame'); });
});

test('every shot of the lobule module is a micro shot (none can escape the air)', () => {
  for (const [name, s] of shots()) assert.equal(s.micro, true, name);
});

test('over every lobule, unit and sinusoid shot and every room: the subject plus the air lies inside the tile', () => {
  let n = 0;
  for (const [name, s] of shots()) for (const r of ROOMS) {
    const k = frameInset(r.w, r.h), vh = Math.max(r.h, 700);
    off(() => {
      const b = subjectBox(s, airRoom(r, s.micro), vh);
      assert.ok(b.x0 >= r.x + k - 1e-6 && b.y0 >= r.y + k - 1e-6 && b.x1 <= r.x + r.w - k + 1e-6 && b.y1 <= r.y + r.h - k + 1e-6, `${name} in ${r.w}x${r.h}: ${JSON.stringify(b)}`);
    });
    n++;
  }
  assert.ok(n > 100);
});

test('and without the air the whole lobule does reach into the fade (the fault this pins)', () => {
  let into = 0;
  for (const r of ROOMS) {
    const b = subjectBox(lobuleShot('lobule'), r, Math.max(r.h, 700)), k = frameInset(r.w, r.h);
    if (b.x0 < r.x + k || b.x1 > r.x + r.w - k || b.y0 < r.y + k || b.y1 > r.y + r.h - k) into++;
  }
  assert.equal(into, ROOMS.length, 'in every room the app\'s own framing stands in the notes\' fade');
});
