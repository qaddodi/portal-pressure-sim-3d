// Lobule, Mac, 30 Nov: names placed while the plate was small were carried to the full-size plate and kept, stacked on each other, with the ones that found no room still gone.
// Carried words that lie on each other do not fit, so they are placed again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxesFit } from '../src/scene/labels/ride.ts';

test('carried words that lie on each other do not fit', () => {
  const ride = (x: number, y: number, o = { x: 0, y: 0 }) => { o.x = x; o.y = y; return o; };
  const a = { ax: 100, ay: 100, dx: 0, dy: 0, w: 80, h: 16 }, b = { ax: 140, ay: 104, dx: 0, dy: 0, w: 80, h: 16 };
  assert.equal(boxesFit([a, b], ride, { x0: 0, y0: 0, x1: 1000, y1: 1000 }, []), false);
  assert.equal(boxesFit([a, { ...b, ax: 300 }], ride, { x0: 0, y0: 0, x1: 1000, y1: 1000 }, []), true);
});
