// The head's outline is the same weight on every screen (4 Dec review, item 4). Root cause of the mismatch: the ring was RING_PX x px, where px is the arc under one DEVICE pixel (the derivative of the arc), so a head's outline was one device pixel: half a CSS px on
// a 2x Mac, a third on a 3x iPhone and a whole CSS px on a 1x screen, against a head that is sized in CSS px. The outline is now a length in CSS px (CHEV.RING_CSS, 0.5: a device pixel on a 2x screen, the weight the owner has been judging on his Mac) and is never thinner
// than one device pixel (CHEV.RING_MIN_DEV: a line cannot be drawn finer than the screen). The edge ramp stays in device px (it is the antialiasing, a property of the pixels). One function, chevRing, read by every site that draws a head.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHEV, CHEVRON_GLSL, chevRingJs } from '../src/scene/blood/chevron-glsl.ts';
import { CHEV_ONE_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { SKIN_FS } from '../src/scene/vessels/skin/shaders.ts';
import { shaderText } from './shader-text.ts';

test('the outline is the same width in CSS px on a 2x and a 3x screen, and never under one device pixel (a 1x screen draws a whole CSS px: the finest a line can be)', () => {
  const wpc = 3.7;   // (figure units under one CSS px: any, the rule is in CSS px)
  const cssRing = (dpr: number): number => chevRingJs(wpc, wpc / dpr) / wpc;
  assert.equal(cssRing(2), CHEV.RING_CSS, '2x: half a CSS px, the weight judged so far');
  assert.equal(cssRing(3), CHEV.RING_CSS, '3x: the same CSS width, not a third of it');
  assert.equal(cssRing(1), CHEV.RING_MIN_DEV, '1x: one device pixel is the floor');
  for (const dpr of [1, 1.5, 2, 2.5, 3, 4]) {
    const px = wpc / dpr;
    assert.ok(chevRingJs(wpc, px) >= CHEV.RING_MIN_DEV * px - 1e-12, `${dpr}x: never thinner than a device pixel`);
    if (dpr >= 1 / CHEV.RING_CSS) assert.ok(Math.abs(cssRing(dpr) - CHEV.RING_CSS) < 1e-12, `${dpr}x: a CSS length from here up`);
  }
  // the old rule, for the record: a device pixel at every ratio, which is 0.33 CSS px on a 3x screen
  assert.ok(Math.abs(1 / 3 - CHEV.RING_CSS) > 0.15, 'the 3x outline was a third of a CSS px');
});

test('every site that draws a head asks chevRing for the width of its outline, from its own CSS px (wpc), and none types a width of its own', () => {
  assert.match(shaderText(CHEVRON_GLSL), new RegExp(`float chevRing\\(float wpc, float px\\) \\{ return max\\(${CHEV.RING_CSS} \\* wpc, ${CHEV.RING_MIN_DEV}\\.0 \\* px\\); \\}`));
  assert.match(shaderText(CHEV_ONE_GLSL), /chevHead\(dir \* x, abs\(across\) \* R, hw, px, chevRing\(wpc, px\), rv\)/, 'the Anatomy\'s tubes and the junction skins (one chevOne)');
  assert.match(shaderText(MICRO_FS), /chevHead\([^;]*chevRing\(wpc, pxA\)/, 'the lobule\'s and the sinusoid\'s tubes (their pxA is the arc under a device pixel and wpc = pxA x dpr, a CSS px)');
  for (const [name, src] of [['VESSEL_FS', VESSEL_FS], ['SKIN_FS', SKIN_FS], ['MICRO_FS', MICRO_FS]] as const) {
    const calls = src.match(/chevHead\(/g) ?? [];
    const withRing = src.match(/chevHead\([^;]*chevRing\(/g) ?? [];
    // (the definition is `vec2 chevHead(float ...`: it has no chevRing call in its parameter list, and is the one call that does not)
    assert.equal(withRing.length, calls.length - 1, `${name}: every call of chevHead passes chevRing(...) (and the one definition does not)`);
  }
  assert.doesNotMatch(shaderText(CHEVRON_GLSL), /RING_PX|\bfloat rw = [0-9.]+ \* px/, 'no ring typed in device px');
});
