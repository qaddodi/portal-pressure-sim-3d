// The hepatocyte border zoomed out is a weight in CSS px, the same on every screen and every canvas ratio (Mohammad 2 Dec: "too thick when zoomed out ... medium").
// Root cause it pins: the minimum half width was a share of a CANVAS pixel, so when the canvas ratio changed by screen (2x Mac/iPad, 1.5x iPhone) and by
// Figure detail (1x Soft), the same line was 0.85 CSS px on a Mac and 1.13 on an iPhone. The rule: width in CSS px does not depend on the ratio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { MICRO_DPR } from '../src/scene/micro3d/cel3d.ts';
import { CellPlate } from '../src/scene/lobule/hepatocyte-plate.ts';
import { borderHalfPx, BORDER_FAR_HALF_CSS, BORDER_FAR_DL, BORDER_FAR_FROM_CSS, BORDER_FAR_TO_CSS } from '../src/scene/lobule/hepatocytes.ts';
import { ratioLadder } from '../src/scene/quality.ts';

test('far border: the same width on every screen ratio at the same zoom (plate px per CSS px k, so a canvas px is k / ratio)', () => {
  const ratios = [...new Set([1, ...ratioLadder(2), ...ratioLadder(3)])];
  for (const k of [1.6, 2.5, 4, 6, 9]) {
    for (const r of ratios) assert.ok(Math.abs(borderHalfPx(k / r, r) - Math.max(1, BORDER_FAR_HALF_CSS * k)) < 1e-9, `k ${k} ratio ${r}`);
  }
});

test('far border: medium weight, a visible line and not a heavy one, at fit on a phone and a Mac', () => {
  // a full width of 0.6 to 1 CSS px (1.8 to 3 device px on a 3x phone) reads as medium; the old 1.13 CSS px on an iPhone was the "too thick"
  assert.ok(2 * BORDER_FAR_HALF_CSS >= 0.6 && 2 * BORDER_FAR_HALF_CSS <= 1.0, `${2 * BORDER_FAR_HALF_CSS} CSS px`);
  assert.ok(BORDER_FAR_DL >= 0.03 && BORDER_FAR_DL <= 0.07);
  assert.ok(BORDER_FAR_FROM_CSS < BORDER_FAR_TO_CSS);
});

test('the cell plate reads the renderer\'s pixel ratio (the shared MICRO_DPR), so the border follows the canvas ratio', () => {
  const plate = new CellPlate(buildLobule(), 2, { value: 1 }, 0);
  assert.equal(plate.mat.uniforms.uDpr, MICRO_DPR);
  MICRO_DPR.value = 1.5;
  assert.equal(plate.mat.uniforms.uDpr!.value, 1.5);
  plate.dispose();
});
