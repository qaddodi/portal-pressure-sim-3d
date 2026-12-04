// UI review 4 Dec, B-03: a step's number, and a callout's fallback places (stepSpot, freeSpot), priced their leaders for cards, words and leaders but never for the vessels they cross, though the
// callouts' main sweep did. Now every placer prices them: a clear route wins, and only where none exists does a leader cross a vessel (HUMANIZED-DESIGN section 6: leaders never cross).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeSpot, placeStep, stepSpot } from '../src/scene/labels/figure-cards.ts';
import { segsCross } from '../src/scene/labels/geometry.ts';

const view = { x0: 0, y0: 0, x1: 400, y1: 400 };
type Seg = [number, number, number, number];
/** A vessel running just north-east of the point: the step's first direction (NE) crosses it. */
const vessel: Seg = [200, 185, 225, 210];
const crossings = (g: Seg) => (segsCross(g, vessel) ? 1 : 0);
const leadOfCircle = (b: { x0: number; y0: number; x1: number; y1: number }, x: number, y: number): Seg => {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = (b.x1 - b.x0) / 2, d = Math.hypot(x - cx, y - cy);
  return [cx + ((x - cx) / d) * r, cy + ((y - cy) / d) * r, x, y];
};

test('a step\'s number takes a direction whose leader crosses no vessel', () => {
  const it = { id: 's', x: 200, y: 200, w: 20, h: 20, near: 30 };
  const was = placeStep(it, view, [], []), now = placeStep(it, view, [], [], [], crossings);
  assert.equal(crossings(leadOfCircle(was.box, 200, 200)), 1, 'unpriced, it took NE across the vessel');
  assert.equal(crossings(leadOfCircle(now.box, 200, 200)), 0, 'priced, it goes round');
});

test('the fallback searches take the nearest place whose leader crosses no vessel, and a crossing one only where none is clear', () => {
  const it = { id: 's', x: 200, y: 200, w: 20, h: 20, near: 30 };
  const s = stepSpot(it, view, [], [], [], 140, crossings)!;
  assert.equal(crossings(leadOfCircle(s.box, 200, 200)), 0);
  const all = () => 1;   // (every route crosses: it still stands)
  assert.ok(stepSpot(it, view, [], [], [], 140, all), 'never left out for it');
  const card = { id: 'c', x: 200, y: 200, w: 60, h: 16 };
  assert.ok(freeSpot(card, view, [], [], [], crossings), 'a callout\'s free place');
  assert.ok(freeSpot(card, view, [], [], [], all), 'and with no clear route, the near one');
});
