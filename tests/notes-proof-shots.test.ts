// The proof's page harness files each drawn figure under the ask it was drawn for, also when the talk is walked in two parts (the Mac-size figures, then the wide ones), each counted from 0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeShots } from '../scripts/notes-proof/shot-map.mjs';

test('a wide talk\'s pictures are filed by their part, never by position in the frame', () => {
  const asks = [{ block: 'a' }, { block: 'wide1' }, { block: 'b' }, { block: 'wide2' }, { block: 'c' }];
  const parts = [asks.filter((x) => !x.block.startsWith('wide')), asks.filter((x) => x.block.startsWith('wide'))];
  const seq = [{ part: 0, i: 0, svg: 'A' }, { part: 0, i: 1, svg: 'B' }, { part: 0, i: 2, svg: null }, { part: 1, i: 0, svg: 'W1' }, { part: 1, i: 1, svg: 'W2' }];
  const got = placeShots(seq, parts);
  assert.deepEqual(got, { a: 'A', b: 'B', wide1: 'W1', wide2: 'W2' });
  assert.equal(Object.hasOwn(got, 'c'), false, 'a figure that failed to draw has no picture, and takes none of another\'s');
});

test('a picture that names its block is filed there, whatever the numbering of the two lists', () => {
  const parts = [[{ block: 'tap' }, { block: 'tap#2' }, { block: 'terli' }]];
  const seq = [{ part: 0, i: 0, block: 'tap', svg: 'T' }, { part: 0, i: 1, block: 'terli', svg: 'L' }];
  assert.deepEqual(placeShots(seq, parts), { tap: 'T', terli: 'L' });
});
