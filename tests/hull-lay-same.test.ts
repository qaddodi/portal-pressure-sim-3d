// The pool's hull as laid (HullLayout.lay) is pinned: the same vertices, distances and slopes for the same cavity and level. `lay` runs on every frame the pool's level changes, so it was made
// cheaper without changing a number (17 Dec: the nearest wall segment of the vertex before it is tried first, and a segment whose box lies farther is skipped unread, tests/frame-cost-walk.test.ts),
// and this holds that: the digest below is of the arrays the GPU reads (position, depth, wall distance, slope, share of reach) at 35 levels and cavities, made by the plain scan before the change.
// A deliberate change to how the pool looks changes the digest: say so in the commit, and write the new one here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { HullLayout } from '../src/scene/disease/ascites-hull.ts';
import { polyOf } from '../src/scene/disease/ascites-pool.ts';
import { fluidBase } from '../src/scene/disease/copied/fluid-step.js';

const DIGEST = '36048dc442c90008';

test('the hull lays the same vertices as the plain scan did, at 35 levels and cavities', () => {
  const h = createHash('sha256'), hull = new HullLayout();
  for (const step of [3, 20, 40, 55, 68]) for (const H of [10, 20, 35, 50, 70, 90, 110]) {
    const poly = polyOf(step);
    let ymin = Infinity; for (const q of poly) ymin = Math.min(ymin, q[1]);
    hull.lay(poly, (x) => Math.max(fluidBase(x, H), ymin));
    for (const a of [hull.pos, hull.aD, hull.aW, hull.aG, hull.aE]) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    h.update(String([hull.radius, hull.half, hull.wallN]));
  }
  assert.equal(h.digest('hex').slice(0, 16), DIGEST);
});
