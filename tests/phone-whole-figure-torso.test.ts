// Capture review 94f3447 S4 (his pick, 4 Dec 2026: "frame the slide's organ"; the coordinator: as a rule for every whole figure): the whole figure runs from the heart to the colon, 0.6 wide
// for its height, and the band a phone's cards leave is wider than that, so every whole-figure slide (Hyperdynamic 5, Albumin 4, Ascites 7, Circuit 2, ...) drew it about 220 px wide with
// empty sides. Framing rule F7 allows a phone-only variant for a tall subject: on a narrow room a talk's whole-figure frame holds the torso organs (liver, stomach, spleen, kidney, duodenum),
// the ascites' water with them, and a labelled heart or atrium still pulls it out (the kept points). A Mac and an iPad keep the whole figure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { talkWholeShot } from '../src/decks/hp/cams.ts';
import { fitWith } from '../src/scene/camera/whole.ts';
import { FOV, TORSO_NAMES, NARROW_ROOM, halfFor, viewReach } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { boxOfNames } from '../src/scene/anatomy/source.ts';
import { planLayout, figureAspect, type Need } from '../src/ui/layout/plan.ts';

const TAN = Math.tan((FOV * Math.PI) / 360);
const whole = talkWholeShot();
const torso = boxOfNames(TORSO_NAMES, true).box!;

test('a talk\'s whole-figure frame carries a phone frame that holds the torso organs and is smaller than the whole figure\'s', () => {
  assert.ok(whole.halfNarrow, 'a phone frame');
  const reach = viewReach(torso, whole);
  assert.ok(whole.halfNarrow![0] >= reach[0] - 1e-9 && whole.halfNarrow![1] >= reach[1] - 1e-9, 'it holds the torso organs');
  assert.ok(whole.halfNarrow![1] < whole.half[1] * 0.7, `shorter than the whole figure (${whole.halfNarrow![1].toFixed(2)} of ${whole.half[1].toFixed(2)})`);
  assert.deepEqual(halfFor(whole, 1440), whole.half, 'a Mac keeps the whole figure');
  assert.deepEqual(halfFor(whole, 820), whole.half, 'an iPad keeps the whole figure');
  assert.deepEqual(halfFor(whole, NARROW_ROOM - 1), whole.halfNarrow, 'a phone takes the torso');
});

test('on an iPhone the whole figure is drawn at least 1.25 times larger than the whole-figure frame drew it, and its room is chosen for the torso\'s shape', () => {
  for (const vp of [{ w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } }]) {
    const needs: Need[] = [{ id: 'teach', slot: 'words', h: 300 }];
    const now = planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, whole)).free, before = planLayout(vp, needs, 'words', 0, false, figureAspect('body', vp, { half: whole.half })).free;
    const px = (half: [number, number], room: { w: number; h: number }) => vp.h / (2 * TAN) / effectiveDistance({ ...whole, half, halfNarrow: undefined }, room, vp.h, vp.w);
    const k = px(whole.halfNarrow!, now) / px(whole.half, before);
    assert.ok(k >= 1.25, `${vp.w}: ${k.toFixed(2)}x`);
    assert.ok(figureAspect('body', vp, whole) > 0.9, 'the room is wide enough for the torso');
  }
});

test('with ascites the phone frame holds the water too, about the new middle', () => {
  const dry = fitWith(whole, 0), wet = fitWith(whole, 6000);
  assert.deepEqual(dry.halfNarrow, whole.halfNarrow, 'no water: the torso\'s');
  assert.ok(wet.halfNarrow && wet.halfNarrow[1] >= whole.halfNarrow![1] - 1e-9, 'the water never shrinks the frame');
  assert.ok(wet.halfNarrow![1] <= wet.half[1] + 1e-9, 'and it is never taller than the whole figure\'s with the water');
});
