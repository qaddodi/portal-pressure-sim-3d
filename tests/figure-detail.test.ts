// Figure detail and the pixel ratio the figure draws at (scene/quality.ts, GFX-02). The rule these tests pin: the canvas is stretched onto the screen by a WHOLE number, so no ink line is resampled
// (a 1.5x canvas on a 2x Mac, a 2x canvas on a 3x iPhone, are stretched 1.33 and 1.5 and every edge blurs); the steps aim at rungs of the screen's own ladder; a governor notch is one rung down it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureDpr, ratioLadder, stepRung, MAX_FIGURE_DPR, MAX_BUFFER_PIXELS } from '../src/scene/quality.ts';
import { FIGURE_DETAIL } from '../src/state/settings.ts';

const STEPS = FIGURE_DETAIL.map((_, i) => i);
const stretch = (device: number, dpr: number) => device / dpr;
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;

test('the ladder is the ratios the screen divides by a whole number, 1x up to 2x', () => {
  assert.deepEqual(ratioLadder(1), [1]);
  assert.deepEqual(ratioLadder(2), [1, 2]);
  assert.deepEqual(ratioLadder(3), [1, 1.5]);
  assert.deepEqual(ratioLadder(4), [1, 4 / 3, 2]);
  assert.deepEqual(ratioLadder(1.5), [1, 1.5], 'a 150% Windows screen: its own ratio, and the floor');
  assert.deepEqual(ratioLadder(0.75), [1], 'a zoomed-out page never draws under 1x');
});

test('every ratio the figure ever draws at stretches onto the screen by a whole number, whatever the step, gesture, governor notch, lite mode or window (1x is the floor where the screen divides by none)', () => {
  const windows = [0, 390 * 844, 1440 * 900, 1920 * 1080, 3440 * 1440, 3840 * 2160, 7680 * 4320];
  for (const device of [1, 1.25, 1.5, 2, 2.5, 3, 4]) for (const detail of [-3, ...STEPS, 9]) for (const sharp of [true, false]) for (const moving of [true, false]) for (const lite of [false, true]) for (const px of windows) for (const drop of [0, 1, 2, 5]) {
    const d = figureDpr(detail, sharp, moving, device, lite, px, drop);
    const what = `device ${device}x, step ${detail}, sharp ${sharp}, moving ${moving}, lite ${lite}, window ${px}, drop ${drop} -> ${d}`;
    assert.ok(d >= 1 && d <= MAX_FIGURE_DPR + 1e-9, `in range: ${what}`);
    assert.ok(d === 1 || whole(stretch(device, d)), `a whole-number stretch: ${what}`);
    if (px > 0) assert.ok(d === 1 || px * d * d <= MAX_BUFFER_PIXELS * (1 + 1e-9), `inside the pixel budget: ${what}`);
  }
});

test('on the devices that matter the steps are Soft 1x, Standard 2x and Sharp 2x on a 2x Mac or iPad, and Soft 1x, Standard 1.5x and Sharp 1.5x on a 3x iPhone; a 1x screen is 1x throughout', () => {
  assert.deepEqual(STEPS.map((d) => figureDpr(d, true, false, 2)), [1, 2, 2]);
  assert.deepEqual(STEPS.map((d) => figureDpr(d, true, false, 3)), [1, 1.5, 1.5]);
  assert.deepEqual(STEPS.map((d) => figureDpr(d, true, false, 1)), [1, 1, 1]);
  assert.deepEqual(FIGURE_DETAIL.map((s) => s.aim), ['floor', 'default', 'top']);
  assert.equal(stepRung('default', [1, 2]), 2, 'a tie between 1x and 2x goes up');
  assert.equal(stepRung('default', [1, 1.5]), 1.5);
});

test('the figure is never drawn above 2x, whatever the screen', () => {
  assert.equal(MAX_FIGURE_DPR, 2);
  for (const ratio of [1, 1.25, 1.5, 2, 3, 4, 5]) for (const d of STEPS) for (const sharp of [true, false]) for (const moving of [true, false]) assert.ok(figureDpr(d, sharp, moving, ratio) <= 2);
});

test('Sharp while moving off draws at 1x while a gesture or a camera move runs, sharp again once it settles', () => {
  assert.equal(figureDpr(2, false, true, 2), 1);
  assert.equal(figureDpr(2, false, false, 2), 2);
  assert.equal(figureDpr(2, true, true, 2), 2);
  assert.equal(figureDpr(2, false, true, 3), 1);
});

test('a bad detail index falls back into range', () => {
  assert.equal(figureDpr(-4, true, false, 2), 1);
  assert.equal(figureDpr(9, true, false, 3), 1.5);
});

test('a governor notch is one rung down this screen\'s ladder and always changes the picture, never below 1x', () => {
  const at = (device: number, detail: number, drop: number) => figureDpr(detail, true, false, device, false, 0, drop);
  assert.deepEqual([0, 1, 2].map((n) => at(2, 2, n)), [2, 1, 1], '2x Mac on Sharp: 2x, then 1x (a notch never lands on the rung it left)');
  assert.deepEqual([0, 1, 2].map((n) => at(2, 1, n)), [2, 1, 1]);
  assert.deepEqual([0, 1, 2].map((n) => at(3, 2, n)), [1.5, 1, 1], 'a 3x iPhone');
  assert.deepEqual([0, 1, 2].map((n) => at(4, 2, n)), [2, 4 / 3, 1]);
  assert.equal(at(2, 0, 2), 1);
});

test('the lite figure draws at 1x', () => {
  for (const device of [1, 2, 3]) assert.equal(figureDpr(2, true, false, device, true), 1);
});
