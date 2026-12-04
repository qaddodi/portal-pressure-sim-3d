// UI review 4 Dec, B-04: a ring's or a pair's run from its words to its ring was drawn but never claimed, so a later callout's leader, and a name's, could cross it. Its run is a leader now (ringLeadOf),
// kept for the later callouts (placeCards) and published with the steps' and marks' leaders for the names (calloutClaims.leads).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ringLeadOf } from '../src/scene/labels/figure-cards.ts';

test('a ring\'s run is a leader from its words to the ring\'s edge; none where the words stand on the ring', () => {
  const g = ringLeadOf({ x: 100, y: 100, w: 60, h: 16, ring: 10 }, { x0: 70, y0: 40 })!;
  assert.ok(g, 'a run');
  assert.ok(Math.abs(Math.hypot(g[2] - 100, g[3] - 100) - 10) < 0.01, 'it ends on the ring\'s edge');
  assert.ok(g[1] <= 56 + 0.01, 'it starts at the words');
  assert.equal(ringLeadOf({ x: 100, y: 100, w: 60, h: 16, ring: 10 }, { x0: 70, y0: 92 }), null);
});
