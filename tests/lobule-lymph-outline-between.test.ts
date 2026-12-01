import test from 'node:test';
import { shaderText } from './shader-text.ts';
import assert from 'node:assert/strict';
import { LYMPH_ORDER, BILE_ORDER } from '../src/scene/micro3d/lobule3d.ts';
import { MICRO_VS, MICRO_INK_VS } from '../src/scene/micro3d/cel3d.ts';

// the dark line between a sinusoid and its lymph channel (Mohammad 30 Nov 2026): the lymph is drawn after the bile and before the vessels, writing no depth, and stands a screen-space gap out from the wall
test('lymph channels lie under the vessels\' outline and stand out from the wall', () => {
  assert.ok(LYMPH_ORDER > BILE_ORDER && LYMPH_ORDER < -1);
  for (const vs of [shaderText(MICRO_VS), shaderText(MICRO_INK_VS)]) assert.match(vs, /uHugGap/);
});
