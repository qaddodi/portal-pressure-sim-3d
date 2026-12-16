// A letter of the printed notes' PDF is drawn in the box the page gave it (notes-paint.ts lettersOf, capture-dom.ts). A letter that opens a line no space broke (after a soft hyphen the
// line broke at, or a hyphen) starts at a place that is both the end of the line before and the start of its own, and its one-letter range gives a caret's box at the line before's end
// ahead of its own: drawn in the first box, Sites p6 printed "hepatom-egaly" with the next line opening on a blank (14 Dec). The rule, for every letter of every talk: the box with width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glyphRect } from '../src/ui/layout-snap.ts';

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });

test('a letter that opens a line after a break no space made is drawn in its own box on that line, never the caret\'s box at the line before\'s end', () => {
  // ("m" of "hepato­megaly": a hair at the end of line 1, then its own box at the start of line 2)
  const caret = box(212, 100, 0, 14), own = box(40, 116, 9, 14);
  assert.equal(glyphRect([caret, own], false), own);
  // (the same whatever order the browser gives them in, and a letter in the middle of a line keeps its one box)
  assert.equal(glyphRect([own, caret], false), own);
  assert.equal(glyphRect([own], false), own);
});

test('a soft hyphen keeps the first box with any size: none wide where the line did not break, the hyphen\'s where it did; a letter with no box is not drawn', () => {
  const hair = box(120, 100, 0, 14), hyphen = box(212, 100, 5, 14);
  assert.equal(glyphRect([hair], true), hair);
  assert.equal(glyphRect([hyphen], true), hyphen);
  assert.equal(glyphRect([box(0, 0, 0, 0)], false), undefined);
  assert.equal(glyphRect([], false), undefined);
});

test('a letter after a soft hyphen the line broke at is drawn in its own box on the later line, not in the hyphen\'s box that ends the line before (Varices p4 printed "transj-" and "ugular")', () => {
  // (Chromium's one-letter range of the "j" of "trans\u00adjugular": the hyphen the first line ended with, 5.2 wide, then the letter's own box on the next line)
  const hyphenBox = box(606.7, 3461.4, 5.2, 14), own = box(288.7, 3479, 3.8, 14);
  assert.equal(glyphRect([hyphenBox, own], false), own);
  assert.equal(glyphRect([own, hyphenBox], false), own, 'whatever order the browser gives them in');
  assert.equal(glyphRect([box(606.7, 3461.4, 0, 14), hyphenBox, own], false), own);
});
