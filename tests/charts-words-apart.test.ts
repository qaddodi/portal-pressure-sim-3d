// Words of a printed chart are parted where they overlap (words-apart.ts, the one pass in frameSvg; Next bleed Fig. 14 "4.7 mm" over "57%", owner's review of 17 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apartWords, wordBox, APART_LINES } from '../src/ui/charts/words-apart.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const word = (s: string, x: number, y: number, extra: Partial<TextShape> = {}): TextShape => ({ k: 'text', s, x, y, size: 12, weight: 700, color: [0, 0, 0, 1], ...extra });
const overlapping = (a: TextShape, b: TextShape): boolean => {
  const p = wordBox(a)!, q = wordBox(b)!;
  return p.x0 < q.x1 - 0.5 && q.x0 < p.x1 - 0.5 && p.y0 < q.y1 - 0.5 && q.y0 < p.y1 - 0.5;
};

test('two words that overlap are parted by the least step, the one drawn later moving, and nothing else moves', () => {
  const a = word('4.7 mm', 242, 102), b = word('57%', 232, 110, { anchor: 'start' }), far = word('Healthy', 20, 20);
  assert.ok(overlapping(a, b), 'the pair overlaps as given');
  const out = apartWords([a, b, far], 400, 240);
  assert.equal(out[0], a, 'the first word stays');
  assert.equal(out[2], far, 'a word clear of both stays');
  assert.ok(!overlapping(out[0] as TextShape, out[1] as TextShape), 'the pair is parted');
  const moved = out[1] as TextShape;
  assert.ok(Math.hypot(moved.x - b.x, moved.y - b.y) <= APART_LINES * 12, 'by a line or so at most');
});

test('a word is never parted onto a third word or out of the frame, and a pair no step can part is left as set', () => {
  const a = word('HVPG 14', 100, 50), b = word('HVPG 11', 100, 55), above = word('CSPH', 100, 38), below = word('mmHg', 100, 66);
  const out = apartWords([a, b, above, below], 300, 100) as TextShape[];
  for (const o of out.slice(0, 2).concat(out.slice(2))) assert.ok(wordBox(o)!.x0 >= 0 && wordBox(o)!.y1 <= 100);
  const pairs = out.flatMap((p, i) => out.slice(i + 1).map((q) => [p, q] as const));
  const stuck = pairs.filter(([p, q]) => overlapping(p, q));
  // (either every pair is parted or the words the pass could not part stand where the family set them)
  for (const [, q] of stuck) assert.ok([b, above, below].includes(q), 'only an unmoved word may still overlap');
  assert.deepEqual(apartWords([word('a', 10, 10), word('b', 200, 90)], 300, 100).map((q) => (q as TextShape).s), ['a', 'b']);
});

test('a shadow twin, a turned word and a maths word are not judged; no overlap returns the same list', () => {
  const a = word('57%', 50, 50), twin = word('57%', 50, 50), turned = word('mmHg', 52, 52, { rot: -90 }), maths = word('Pc', 52, 52, { font: 'math' });
  const list = [a, twin, turned, maths];
  assert.equal(apartWords(list, 200, 100), list);
});

test('a word is never parted onto an axis or rule it was clear of', () => {
  const axis = { k: 'line', x1: 0, y1: 100, x2: 300, y2: 100, pen: { color: [0, 0, 0, 1], w: 2 } } as const;
  const a = word('HVPG 5 mmHg', 20, 90), b = word('Response', 40, 92);
  const out = apartWords([axis, a, b], 300, 120) as TextShape[];
  const bw = out[2]!;
  const wb = wordBox(bw)!;
  assert.ok(!(wb.y0 < 101 && wb.y1 > 99), 'the parted word does not stand on the axis');
});
