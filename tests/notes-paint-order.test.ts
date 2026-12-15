// The painter of the notes' PDF paints in the order CSS paints, and prints a soft hyphen only where the line broke. Both were wrong on Mohammad's iPhone capture of The portal circulation (15 Dec 2026):
//  - a plate's drop cap is a positioned ::before of the plate's words, and the plate's figure (z-index -1, later in the page) is drawn from its own paper-white picture: painted in the page's order
//    the figure covered the "P" and only a dash above the figure's top edge showed;
//  - Safari gives a soft hyphen that did not break a box with width, and a hyphen was drawn on it across "hyper-tension" in the middle of a line.
// The rules are general (every plate in every talk, every soft hyphen), so they are held on the pure functions the painter calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { softHyphen, stackLayer, stackOrder } from '../src/ui/deck/notes-paint.ts';

const piece = (name: string, position: string, zIndex: string, at: number) => ({ name, ...stackLayer(position, zIndex), at });
const order = (ps: ReturnType<typeof piece>[]): string[] => stackOrder(ps).map((p) => p.name);

test('a figure laid under its plate\'s words by a negative z-index is drawn before them, though it comes later in the page, and a positioned drop cap is drawn over the words', () => {
  // (.plate: its words block first, then the figure with z-index -1; inside the words block the drop cap is a positioned ::before)
  assert.deepEqual(order([piece('words', 'static', 'auto', 0), piece('figure', 'absolute', '-1', 1)]), ['figure', 'words']);
  assert.deepEqual(order([piece('dropcap ::before', 'absolute', 'auto', -1), piece('text', 'static', 'auto', 0), piece('para', 'static', 'auto', 1)]), ['text', 'para', 'dropcap ::before'],
    'a positioned piece with z-index auto is over the in-flow words even when it comes first in the page');
});

test('the order between equals is the page\'s; z-indexes order the rest; a box that is not positioned has no z-index', () => {
  assert.deepEqual(order([piece('b', 'static', '5', 1), piece('a', 'static', 'auto', 0)]), ['a', 'b'], 'static ignores z-index');
  assert.deepEqual(order([piece('z2', 'relative', '2', 0), piece('z1', 'relative', '1', 1), piece('auto', 'relative', 'auto', 2), piece('n2', 'absolute', '-2', 3), piece('n1', 'absolute', '-1', 4), piece('flow', 'static', 'auto', 5)]),
    ['n2', 'n1', 'flow', 'auto', 'z1', 'z2']);
  assert.deepEqual(order([piece('late', 'absolute', '0', 9), piece('early', 'absolute', 'auto', 2)]), ['early', 'late']);
});

const box = (left: number, top: number, width: number) => ({ left, right: left + width, top, height: 14 });

test('a soft hyphen prints nothing where the line did not break, whatever width the browser gives it, and where it broke the hyphen follows the letter before it', () => {
  const before = box(100, 50, 8), same = box(108, 50, 5), nextSameLine = box(113, 50, 8), nextLine = box(40, 66, 8);
  assert.equal(softHyphen(before, box(108, 50, 0), nextSameLine), null, 'Chromium: no width, no break');
  assert.equal(softHyphen(before, same, nextSameLine), null, 'Safari: a width, still no break: nothing, not a mark across the word');
  assert.equal(softHyphen(before, same, undefined), null, 'the last letter of its text, no line after it');
  assert.deepEqual(softHyphen(before, same, nextLine), { x: 108 }, 'the line broke at it: the hyphen sits at the end of the letter before it');
  assert.deepEqual(softHyphen(box(200, 20, 8), same, nextLine), { x: 108 }, 'a letter before it on another line does not move the hyphen');
  assert.deepEqual(softHyphen(undefined, same, nextLine), { x: 108 }, 'no letter before it: its own place');
});
