// Review 13 Dec (the iPhone capture, Landmark trials 7, Albumin 4, Recompensation 8, Two inflows 6) and his pick "crop to the room": with both cards up on a 440 x 736 phone the room is 100 to 190 px
// tall, and the whole-figure frame was fitted by its height, a small island with 60% of the width empty. On a narrow room it now fills the room's width and is cut at the top and the foot, down to
// TORSO_CROP of the torso's height (shots.ts `crop`); a Mac or an iPad is untouched, and a station a slide keeps still stands inside the room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { talkWholeShot } from '../src/decks/hp/cams.ts';
import { fitWith } from '../src/scene/camera/whole.ts';
import { FOV, TORSO_CROP, NARROW_ROOM, framedHalf, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, keepDistance, FILL } from '../src/scene/camera/room.ts';

const TAN = Math.tan((FOV * Math.PI) / 360), VH = 736;
const whole = talkWholeShot(), uncropped: Shot = { ...whole, crop: undefined };
const px = (s: Shot, room: { w: number; h: number }) => VH / (2 * TAN) / effectiveDistance(s, room, VH, room.w);
const fill = whole.fill ?? FILL;

test('a talk\'s whole-figure frame carries the crop, and the ascites frame keeps it', () => {
  assert.equal(whole.crop, TORSO_CROP);
  assert.equal(fitWith(whole, 6000).crop, TORSO_CROP, 'water does not drop it');
});

test('on a short narrow room the figure fills the width and is cut to the room; it never shows under the crop share of the torso', () => {
  const [hw, hh] = whole.halfNarrow!;
  for (const h of [97, 130, 181, 250]) {
    const room = { w: 440, h };
    const k = px(whole, room), widthFit = (room.w * fill) / (2 * hw), heightFit = (room.h * fill) / (2 * hh);
    assert.ok(k >= heightFit * 0.999, `${h}: never smaller than the old fit (${k.toFixed(1)} vs ${heightFit.toFixed(1)})`);
    assert.ok(k <= widthFit * 1.001 || k <= (room.h * fill) / (2 * hh * TORSO_CROP) * 1.001, `${h}: never wider than the room`);
    const shown = (room.h * fill) / (2 * hh * k);
    assert.ok(shown >= TORSO_CROP - 1e-6, `${h}: ${(shown * 100).toFixed(0)}% of the torso shown`);
    if (h <= 181) assert.ok(k > heightFit * 1.25, `${h}: drawn at least 1.25x larger than the island (${(k / heightFit).toFixed(2)}x)`);
  }
  const tiny = px(whole, { w: 440, h: 97 }), want = (97 * fill) / (2 * whole.halfNarrow![1] * TORSO_CROP);
  assert.ok(Math.abs(tiny - want) / want < 0.01, `a 97 px room shows exactly the crop share (${tiny.toFixed(1)} vs ${want.toFixed(1)})`);
});

test('a Mac, an iPad and a room that is not narrow are fitted as before', () => {
  for (const room of [{ w: 923, h: 892 }, { w: 700, h: 600 }, { w: NARROW_ROOM, h: 200 }]) {
    assert.equal(effectiveDistance(whole, room, VH, room.w), effectiveDistance(uncropped, room, VH, room.w), `${room.w} x ${room.h}`);
    assert.deepEqual(framedHalf(whole, room.w), framedHalf(uncropped, room.w));
  }
});

test('a station the slide keeps still stands inside the room, so a named part is never what is cut', () => {
  const room = { w: 440, h: 181 };
  // a point at the foot of the torso, well outside the cropped band
  const foot = whole.target[1] - whole.halfNarrow![1] * 0.9;
  const kept: Shot = { ...whole, keep: [[whole.target[0], foot]] };
  const d = effectiveDistance(kept, room, VH, room.w);
  assert.ok(d >= keepDistance(kept, room, VH) - 1e-9, 'pulled back to hold it');
  assert.ok(px(kept, room) < px(whole, room), 'smaller than the unkept crop');
});
