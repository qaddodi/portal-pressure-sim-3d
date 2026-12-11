// The 3 Dec external review, camera holds and one whole-figure frame (reviews/2026-12-03-twelve-prong verified/03-camera.md, C-02, C-03, C-07, C-08, C-15, C-20). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { CameraRig } from '../src/scene/camera/rig.ts';
import { SHOTS, type Shot } from '../src/scene/camera/shots.ts';
import { frameReach } from '../src/scene/camera/slide-time.ts';
import { camPlan, FRAME_FIXES } from '../src/decks/hp/cams.ts';
import { HOLD } from '../src/decks/overlay/frames.ts';
import { titleShot } from '../src/decks/hvpg.ts';

const room = { x: 0, y: 0, w: 1440, h: 900 };
const decks = (await Promise.all((UI.decks as readonly { id: string }[]).map((d) => loadBuiltin(d.id)))).filter((d) => !!d);
const held = Object.entries(FRAME_FIXES).filter(([, f]) => f.cam === HOLD).map(([k]) => k);
const landed = (shot: Shot, reduce = false): CameraRig => {
  const rig = new CameraRig(shot, room, reduce); rig.resize(room.w, room.h); rig.goTo(shot, room, 0, 0); rig.update(0);
  return rig;
};

test('C-02, C-20: Next onto a held slide does not move the camera: the hold copies the slide before\'s frame, turn and view, and the rig flies nothing to the same picture', () => {
  // (7 since 11 Dec 2026: TIPS complete's price slide, one of the holds, is taught in TIPS candidacy only)
  assert.ok(held.length >= 7, `the held slides (${held.length})`);
  for (const k of held) {
    const [id, slide] = k.split('/') as [string, string];
    const deck = decks.find((d) => d.id === id)!, i = deck.slides.findIndex((s) => s.id === slide);
    const a = deck.slides[i - 1]!.scene!, b = deck.slides[i]!.scene!;
    assert.equal(b.view, a.view, `${k}: the view of the slide before`);
    assert.ok(b.shot.yaw === a.shot.yaw && b.shot.pitch === a.shot.pitch, `${k}: the turn of the slide before`);
    const rig = landed(a.shot);
    rig.goTo(b.shot, room, rig.moveMs('guided', b.shot), 1000); rig.update(1016);
    assert.equal(rig.isMoving, false, `${k}: the camera holds still`);
    assert.equal(rig.msLeft, 0, `${k}: nothing to wait for`);
  }
});

test('C-02: the same picture is held only when the viewer\'s turn is home; a different picture still flies', () => {
  const rig = landed(SHOTS.play);
  rig.goTo({ ...SHOTS.play, target: [...SHOTS.play.target] }, room, 900, 1000); rig.update(1016);
  assert.equal(rig.isMoving, false, 'a copy of the same frame: no move');
  rig.goTo(SHOTS.free, room, 900, 2000); rig.update(2016);
  assert.ok(rig.isMoving && rig.msLeft > 0, 'another frame: a move');
});

test('C-08: the reach counts the height as well as the width: a pure height zoom or a vertical pan is a move, timed and never held', () => {
  const a = { target: [0, 0, 0] as [number, number, number], half: [1, 1] as [number, number] };
  assert.ok(Math.abs(frameReach(a, { ...a, half: [1, 2] }) - 0.5) < 1e-9, 'a doubling of the height is half a screen');
  assert.ok(Math.abs(frameReach(a, { ...a, half: [2, 1] }) - 0.5) < 1e-9, 'as a doubling of the width is');
  assert.ok(Math.abs(frameReach(a, { target: [0, 1, 0], half: [1, 1] }) - 0.5) < 1e-9, 'a pan of half the height is half a screen');
  assert.ok(Math.abs(frameReach(a, { target: [1, 0, 0], half: [1, 1] }) - 0.5) < 1e-9, 'as a pan of half the width is');
});

test('C-15: under Reduce Motion the rig\'s time left is what a procedure waits for (the shortened move, never the unreduced glide)', () => {
  const rig = landed(SHOTS.play, true), ms = rig.moveMs('guided', 'free');
  rig.goTo('free', room, ms, 1000); rig.update(1000);
  assert.ok(rig.msLeft < ms, `the reduced move (${rig.msLeft} ms) is shorter than the glide (${ms} ms)`);
  let t = 1000; for (let i = 0; i < 100 && rig.isMoving; i++) { t += 16; rig.update(t); }
  assert.equal(rig.msLeft, 0, 'and then nothing is left');
});

test('C-07: the title, every fit slide and every summary table stand on one whole-figure frame, the same object; no separate title shot', () => {
  const whole = (camPlan('fit') as { shot: Shot }).shot;
  assert.equal(titleShot(), whole, 'the title is the talk\'s whole figure');
  assert.equal('title' in SHOTS, false, 'no SHOTS.title');
  let n = 0;
  for (const deck of decks) for (const s of deck.slides) if (s.visual === 'table') { n++; assert.ok(frameReach(s.scene!.shot, whole) < 1e-9, `${deck.id}/${s.id}`); }
  assert.ok(n > 30, `the summary tables (${n})`);
});
