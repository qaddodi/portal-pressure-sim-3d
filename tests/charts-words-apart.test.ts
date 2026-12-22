// Words of a printed chart are parted where they overlap (words-apart.ts, the one pass in frameSvg; Next bleed Fig. 14 "4.7 mm" over "57%", owner's review of 17 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apartWords, wordBox, APART_LINES } from '../src/ui/charts/words-apart.ts';
import type { Shape, TextShape } from '../src/ui/charts/scene.ts';
import { offStrokes, struck, strokesOf, WORD_SPACE } from '../src/ui/charts/words-off-strokes.ts';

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

test('a word an event line runs through is stepped clear of it, a haloed axis number on a gridline stays, and nothing struck returns the same list', () => {
  const dash = { k: 'line', x1: 100, y1: 10, x2: 100, y2: 110, pen: { color: [0, 0, 0, 1], w: 1.5, dash: [4, 3] } } as const;
  const fasting = word('1.2 L/min', 85, 60), clear = word('Healthy', 10, 20);
  const list: Shape[] = [dash, fasting, clear];
  const out = offStrokes(list, 300, 120) as TextShape[];
  assert.ok(struck(fasting, wordBox(fasting)!, strokesOf(list), false), 'the line runs through it as given');
  assert.ok(!struck(out[1]!, wordBox(out[1]!)!, strokesOf(list), false), 'and not once moved');
  assert.equal(out[2], clear, 'a word clear of every line stays');
  const grid = { k: 'line', x1: 0, y1: 50, x2: 300, y2: 50, pen: { color: [0, 0, 0, 0.2], w: 1 } } as const;
  const tick = word('20', 30, 54, { halo: { color: [1, 1, 1, 1], w: 3 } });
  const keep: Shape[] = [grid, tick];
  assert.equal(offStrokes(keep, 300, 120), keep, 'a haloed axis number on a gridline is let off');
  const curve = { k: 'path', pts: [0, 90, 80, 80, 160, 70], pen: { color: [1, 0, 0, 1], w: 2.5 } } as const;
  const on = word('57%', 70, 84), moved = offStrokes([curve, on], 300, 120)[1] as TextShape;
  assert.ok(!struck(moved, wordBox(moved)!, strokesOf([curve]), false), 'a word on a data line is set off it');
});

test('a word within two pixels of a dot or an arrowhead, or of a dashed line it does not stand on, is given room; a dot with air round it is left', () => {
  const dot = { k: 'circle', cx: 60, cy: 52, r: 4, fill: [0, 0, 0, 1] } as const;
  const near = word('57%', 62, 50), far = word('57%', 62, 30);
  const out = offStrokes([dot, near], 300, 120)[1] as TextShape;
  assert.ok(!struck(out, wordBox(out)!, strokesOf([dot]), false), 'set clear of the dot');
  const keep: Shape[] = [dot, far];
  assert.equal(offStrokes(keep, 300, 120), keep, 'a word with air round the dot stays');
  const dashed = { k: 'line', x1: 0, y1: 60, x2: 300, y2: 60, pen: { color: [0, 0, 0, 1], w: 1.5, dash: [4, 3] } } as const;
  const grazing = word('57%', 100, 62.5), moved = offStrokes([dashed, grazing], 300, 120)[1] as TextShape;
  assert.ok(!struck(moved, wordBox(moved)!, strokesOf([dashed]), false), 'a word whose foot touches a dashed line is lifted off it');
});

test('a threshold name in a gap too small for it keeps to its own line, never over another colour\'s line, and a long line that ends in a word still strikes it', () => {
  const pen = (c: readonly [number, number, number, number]) => ({ color: c, w: 2.4, dash: [6, 4] });
  const red = [0.62, 0.22, 0.15, 1] as const, green = [0.05, 0.5, 0.35, 1] as const;
  const up = { k: 'line', x1: 32, y1: 40, x2: 300, y2: 40, pen: pen(green) } as const, low = { k: 'line', x1: 32, y1: 55, x2: 300, y2: 55, pen: pen(red) } as const;
  const ten = word('10', 36, 50, { size: 13.6, color: red, halo: { color: [1, 1, 1, 1], w: 3 } });
  const out = offStrokes([up, low, ten], 320, 140, true)[2] as TextShape;
  assert.ok(out.y > 55, 'set below its own red line, not hopped above the green');
  assert.ok(!struck(out, wordBox(out)!, strokesOf([up, low]), true), 'clear of both');
  const edge = word('10', 20, 55, { size: 13.6 });
  assert.ok(struck(edge, wordBox(edge)!, strokesOf([low]), false), 'a long rule that starts inside the word strikes it');
});

test('a word is kept off a data line\'s whole stroke, stays on its side of it, and is never set against a number so the two read as one', () => {
  const line = (y: number) => ({ k: 'path', pts: [116, y, 141, y, 167, y], pen: { color: [1, 0, 0, 1], w: 2.25 } }) as const;
  // (prehepatic's "clot": a gridline pushed it down, its foot onto the WHVP line's stroke, in a band under 18 px tall)
  const grid = { k: 'line', x1: 53, y1: 134.18, x2: 310, y2: 134.18, pen: { color: [0, 0, 0, 0.2], w: 1 } } as const;
  const up = line(130.06), low = line(147.76), clot = word('clot', 141.2, 143.4, { size: 13.6, weight: 600, anchor: 'middle' });
  const out = offStrokes([grid, up, low, clot], 420, 329)[3] as TextShape, box = wordBox(out)!;
  assert.ok(box.y0 >= 130.06 + 1.1 && box.y1 <= 147.76 - 1.1, `off both strokes, inside its own band: ${box.y0} to ${box.y1}`);
  // (Next bleed: the dot's name "4" stepped right, up to "4.6 mm", and printed "44.6 mm")
  const dot = { k: 'circle', cx: 93, cy: 58, r: 6, fill: [0, 0, 0, 1] } as const, four = word('4', 96, 60), value = word('4.6 mm', 112, 60);
  const moved = offStrokes([dot, four, value], 300, 120)[1] as TextShape, a = wordBox(moved)!, b = wordBox(value)!;
  assert.ok(!struck(moved, a, strokesOf([dot]), false), 'clear of its dot');
  const sameLine = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 6;
  assert.ok(!sameLine || Math.max(b.x0 - a.x1, a.x0 - b.x1) >= WORD_SPACE * 12, 'a space or a line away from the number');
});
