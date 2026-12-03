// Lobule <-> Sinusoid eases harder than an even glide (Mohammad, 30 Nov 2026: "it seems is a linear motion; it shouldn't be").
// The traced camera on a Mac had log-progress 0.03 0.11 0.22 0.35 0.51 ... (the plain cubic: top speed 1.5 times the average). The inside ease keeps both ends at rest and a clearly bent middle.
// The same ease serves both directions and every screen (rig.goTo judges the move's two ends only); dive-speeds.test.ts flies it on the real scene on a Mac and an iPhone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easeInside, easeCamera } from '../src/scene/camera/rig.ts';

test('the inside ease starts and ends at rest, never goes back, and is symmetric', () => {
  assert.equal(easeInside(0), 0); assert.equal(easeInside(1), 1);
  let prev = 0;
  for (let i = 1; i <= 200; i++) { const k = i / 200, e = easeInside(k); assert.ok(e >= prev, `monotonic at ${k}`); assert.ok(Math.abs(e + easeInside(1 - k) - 1) < 1e-12, `symmetric at ${k}`); prev = e; }
  assert.ok(easeInside(0.001) < 1e-5 && 1 - easeInside(0.999) < 1e-5, 'zero speed at both ends');
});
test('it is bent more than the cubic and less than the quintic: a peak speed of 1.6 to 1.8 times the average, a first tenth under 2.5 %', () => {
  let peak = 0;
  for (let i = 0; i < 1000; i++) peak = Math.max(peak, (easeInside((i + 1) / 1000) - easeInside(i / 1000)) * 1000);
  assert.ok(peak > 1.6 && peak < 1.8, `peak ${peak}`);
  assert.ok(easeInside(0.1) < 0.025 && easeInside(0.1) > easeCamera(0.1), `first tenth ${easeInside(0.1)}`);
  assert.ok(easeInside(0.43) - easeInside(0.2) > 0.2, 'the middle is not squeezed');
});
