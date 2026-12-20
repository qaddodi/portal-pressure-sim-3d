// Quiet depth on a turn: face on the picture is the original; turned, the organs' wash eases toward the page by up to a quarter (visual review, better than the original 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quietOf, QUIET_WASH, QUIET_STEPS } from '../src/scene/camera/quiet.ts';
import { organColour, PLAIN, type OrganInks } from '../src/scene/organs/organ-look.ts';
import { sceneSource } from './helpers/scene-source.ts';

const rad = (d: number) => (d * Math.PI) / 180;
const K: OrganInks = { plate: [1, 1, 1], dark: false, bleed: [0.5, 0, 0], bg: [1, 1, 1] };

test('nothing up to 8 degrees, full at 25, smooth between, the same either way', () => {
  assert.equal(quietOf(0), 0); assert.equal(quietOf(rad(8)), 0); assert.equal(quietOf(rad(-5)), 0);
  assert.equal(quietOf(rad(25)), 1); assert.equal(quietOf(rad(-25)), 1);
  const mid = quietOf(rad(16.5));
  assert.ok(mid > 0.4 && mid < 0.6, String(mid));
  let was = 0;
  for (let d = 0; d <= 25; d += 0.5) { const q = quietOf(rad(d)); assert.ok(q >= was); was = q; }
  assert.ok(Number.isInteger(quietOf(rad(13)) * QUIET_STEPS), 'in steps, so a drag does not repaint every frame');
});

test('the organs\' wash does not change on a turn (owner, 20 Nov: "when I move the camera the organs become really dark"); if the wash is ever brought back it goes toward the plate by a quarter at most', () => {
  assert.equal(QUIET_WASH, 0, 'an organ\'s tone is the look\'s and never the camera\'s');
  assert.ok(QUIET_WASH >= 0 && QUIET_WASH <= 0.25);
  const base: [number, number, number] = [0.2, 0.2, 0.2];
  assert.deepEqual(organColour(base, { ...PLAIN, quiet: 0 }, K), base);
  // the formula still follows QUIET_WASH (so a value above 0 would be felt), and at 0 every quiet gives the face-on colour
  const full = organColour(base, { ...PLAIN, quiet: 1 }, K), half = organColour(base, { ...PLAIN, quiet: 0.5 }, K);
  assert.ok(Math.abs(full[0] - (0.2 + 0.8 * QUIET_WASH)) < 1e-9, String(full[0]));
  assert.ok(half[0] >= base[0] && half[0] <= full[0]);
  assert.deepEqual(full, base); assert.deepEqual(half, base);
});

test('the scene feeds the organ layer from the orbit', () => {
  const sc = sceneSource();
  assert.match(sc, /const quiet = quietOf\(this\.rig\.orbitAngle\)/);
  assert.match(sc, /organs\.setQuiet\(quiet\)/);
  assert.match(sc, /for \(const o of this\.back\) o\.setQuiet\(quiet\)/);   // (the back tier of the vessels takes the same value)
});
