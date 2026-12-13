// The reading card holds the clock only while its procedure moves (13 Dec, Mohammad's brief of 05980cbe: HVPG 9 stops each waited 3 x 1.5 s on "moving: reading-tool" at a landed step).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readingMoving } from '../src/ui/talk/reading-plan.ts';

test('a step that has landed asks for no frames; a moving step and a Play run do', () => {
  assert.equal(readingMoving(true, { moving: false }), false);
  assert.equal(readingMoving(true, { moving: true }), true);
  assert.equal(readingMoving(true, null), true);
  assert.equal(readingMoving(false, { moving: true }), false);
  assert.equal(readingMoving(false, null), false);
});

