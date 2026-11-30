import test from 'node:test';
import assert from 'node:assert/strict';
import { LOBULE_INK_TONE, MICRO_INK_FS } from '../src/scene/micro3d/cel3d.ts';
import { VESSEL_LINE } from '../src/scene/micro3d/lobule3d.ts';
import { CEL_STYLE } from '../src/scene/cel-style.ts';

test('Lobule vessel ink is bolder than the Anatomy\'s, which is unchanged', () => {
  assert.ok(LOBULE_INK_TONE < CEL_STYLE.TUBE.INK_TONE);
  assert.equal(CEL_STYLE.TUBE.INK_TONE, 0.32);
  assert.ok(VESSEL_LINE >= 2.2);
  assert.ok(MICRO_INK_FS.includes(String(LOBULE_INK_TONE)));
});
