// The printed notes' page checks (scripts/notes-proof/checks.ts), each rule over small synthetic pages: the proof (scripts/notes-proof.mjs) runs them on every sheet of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLE_H_MM, HOLE_W_MM, WORD_AIR_MM, afterLast, countIn, figureFaults, holes, initialFaults, inkMask, linesOf, nameInk, nearestInk, rectGap, sums } from '../scripts/notes-proof/checks.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { inkAttr } from '../src/ui/deck/figures/wrap.ts';

test('rule 1: a picture\'s ink is what shows on paper through its alpha, and a word is judged by its distance to the nearest ink', () => {
  // (a 4 x 1 picture: white, a faint grey, a strong red at full alpha, the same red at 3% alpha)
  const px = [255, 255, 255, 255, 250, 250, 250, 255, 200, 20, 20, 255, 200, 20, 20, 8];
  assert.deepEqual([...inkMask(px, 4, 1)], [0, 0, 1, 0]);
  // (a 20 x 20 grid with one ink cell at (10, 10): a word 3 cells to its left is within reach 4; one 6 cells away is not)
  const m = new Uint8Array(400); m[10 * 20 + 10] = 1;
  const s = sums(m, 20, 20);
  assert.equal(countIn(s, 20, 20, 0, 0, 20, 20), 1);
  assert.equal(countIn(s, 20, 20, 0, 0, 10, 20), 0);
  const near = nearestInk(m, s, 20, 20, { x0: 5, y0: 9, x1: 7.5, y1: 12 }, 4);
  assert.ok(near && Math.abs(near.d - 3) < 1e-9 && near.x === 10.5);
  assert.equal(nearestInk(m, s, 20, 20, { x0: 0, y0: 0, x1: 4, y1: 4 }, 4), null);
  assert.equal(rectGap({ x0: 0, y0: 0, x1: 1, y1: 1 }, { x0: 4, y0: 5, x1: 6, y1: 6 }), 5);
  assert.equal(WORD_AIR_MM, 4);
});

test('rule 2: a hole is a paper box of the window\'s size inside the type area; overlapping places merge; what is held is never paper', () => {
  const w = 100, h = 80, paper = new Uint8Array(w * h).fill(1);
  // (text everywhere but a 50 x 20 blank at (20, 30))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(x >= 20 && x < 70 && y >= 30 && y < 50)) paper[y * w + x] = 0;
  const area = { x0: 0, y0: 0, x1: w, y1: h };
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 13 }), [{ x0: 20, y0: 30, x1: 70, y1: 50 }]);
  // (a window wider than the blank finds none; so does one taller)
  assert.deepEqual(holes(paper, w, h, area, { w: 51, h: 13 }), []);
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 21 }), []);
  // (the blank held (after the talk's last block) is no hole)
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 13 }, [{ x0: 0, y0: 40, x1: w, y1: h }]), []);
  // (an L of blanks is two holes' worth of places but one hole, given as its largest rectangle, never the box round the L (which holds words))
  const l = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((y < 20 && x < 90) || (x < 46 && y < 70)) l[y * w + x] = 1;
  assert.deepEqual(holes(l, w, h, area, { w: 45, h: 13 }), [{ x0: 0, y0: 0, x1: 46, y1: 70 }]);
  // (outside the type area is never looked at)
  assert.deepEqual(holes(paper, w, h, { x0: 0, y0: 0, x1: w, y1: 35 }, { w: 45, h: 13 }), []);
  assert.ok(HOLE_W_MM === 45 && HOLE_H_MM > 13 && HOLE_H_MM < 14);
});

test('rule 2: after the talk\'s last block, the room under it and every column to its right is exempt; a short column to its left is not', () => {
  const cols = [{ x0: 0, x1: 90 }, { x0: 96, x1: 186 }];
  // (the last block ends in the right column at 120: the right column below 120 is exempt, the left column, which ends at 60, is not)
  assert.deepEqual(afterLast(cols, [{ x0: 0, y0: 0, x1: 90, y1: 60 }, { x0: 96, y0: 0, x1: 186, y1: 120 }], 250), [{ x0: 96, y0: 120, x1: 186, y1: 250 }]);
  // (it ends in the left column: the left column under it and the whole empty right column)
  assert.deepEqual(afterLast(cols, [{ x0: 0, y0: 0, x1: 90, y1: 60 }], 250), [{ x0: 0, y0: 60, x1: 90, y1: 250 }, { x0: 96, y0: -Infinity, x1: 186, y1: 250 }]);
  assert.deepEqual(afterLast(cols, [], 250), []);
});

test('rule 3: the faults the capture found are read off the figure\'s svg, one each', () => {
  const faults = ['the frame does not fade to paper (3.0% of its edge is tinted)', 'near-black areas'];
  const svg = figureSvg({ stage: { x: 0, y: 0, w: 100, h: 50 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'x', faults });
  assert.deepEqual(figureFaults(svg), ['the frame does not fade to paper (3.0% of its edge is tinted)', 'near-black areas']);
  assert.deepEqual(figureFaults(figureSvg({ stage: { x: 0, y: 0, w: 100, h: 50 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'x' })), []);
});

test('rule 4: the strong-ink cells under a name are counted from the figure\'s ink grid', () => {
  // (a 10 x 10 grid with a vertical stroke down column 4)
  const g = new Uint8Array(100);
  for (let y = 0; y < 10; y++) g[y * 10 + 4] = 1;
  const ink = inkAttr(g, 10, 10);
  assert.deepEqual(nameInk(ink, { x0: 0.3, y0: 0.2, x1: 0.6, y1: 0.4 }), { cells: 2, of: 6 });
  assert.deepEqual(nameInk(ink, { x0: 0.6, y0: 0.2, x1: 0.9, y1: 0.4 }), { cells: 0, of: 6 });
  assert.equal(nameInk(null, { x0: 0, y0: 0, x1: 1, y1: 1 }), null);
});

test('rule 5: an initial needs its three lines beside it, each starting right after the letter', () => {
  const letter = { x0: 10, y0: 20, x1: 20, y1: 33 };
  const line = (i: number, x0: number) => ({ x0, y0: 20 + i * 4.41, x1: 90, y1: 20 + i * 4.41 + 3.5 });
  assert.deepEqual(initialFaults(letter, [line(0, 21.4), line(1, 21.4), line(2, 21.4), line(3, 10)]), []);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 21.4)])[0]!, /only 2 of its 3 lines/);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 27), line(2, 21.4)]).join(' '), /line 2 beside the initial starts 7\.0 mm after/);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 18), line(2, 21.4)]).join(' '), /line 2 beside the initial runs 2\.0 mm into the letter/);
  assert.match(initialFaults(letter, [line(4, 10)])[0]!, /no words beside the initial/);
  // (the rects of one line join; lines come back top to bottom)
  assert.deepEqual(linesOf([{ x0: 30, y0: 10, x1: 40, y1: 13 }, { x0: 0, y0: 0, x1: 20, y1: 3 }, { x0: 10, y0: 10.2, x1: 25, y1: 13.1 }]),
    [{ x0: 0, y0: 0, x1: 20, y1: 3 }, { x0: 10, y0: 10, x1: 40, y1: 13.1 }]);
});
