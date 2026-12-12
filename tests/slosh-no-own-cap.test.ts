// His 12 Dec runs: TIPS candidacy 7 and 12, Budd-Chiari 10, Next bleed 10, HVPG 15, Hyperdynamic 7 and Outflow 10 waited 400 to 800 ms on "disease: unnamed". The ascites pool's slosh
// stepped at most 0.1 s of its spring a frame whatever the frame's motion, so at a capture's 100x a pool that had just moved settled over many real frames. The frame's motion
// is already held by the clock's one stall rule (f.motionDt): the slosh keeps no cap of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sloshStep } from '../src/scene/disease/ascites-pool.ts';

test('a slosh given a long frame of motion settles in that frame', () => {
  const s = { x: 0.6, v: 0.2 };
  sloshStep(s, 0, 8);
  assert.deepEqual([s.x, s.v], [0, 0], 'eight seconds of a damped spring is at rest');
});

test('a 60 Hz frame still moves it a 60th of a second', () => {
  const a = { x: 0.6, v: 0 }, b = { x: 0.6, v: 0 };
  sloshStep(a, 0, 1 / 60); sloshStep(b, 0, 0.1);
  assert.ok(a.x !== 0.6 && Math.abs(a.x - 0.6) < Math.abs(b.x - 0.6), 'a short frame moves it less than a long one');
});
