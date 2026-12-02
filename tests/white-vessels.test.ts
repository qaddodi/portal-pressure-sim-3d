// White vessels under every stain (Mohammad picked mock B "White", 2 Dec 2026; docs/approved/white-vessels.md): the one rule for H&E, the Trichrome and the Reticulin is that every lumen
// is pale and empty with a dark wall line; only Gross keeps the live vessel colours. The shader, the neighbours' tile and the wall ink read the same rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stainVessels, STAIN_KINDS, WALL_INK, wallInkRgb, RET_HEX } from '../src/scene/lobule/trichrome.ts';
import { MICRO_FS, retUniforms } from '../src/scene/micro3d/cel3d.ts';

const live = { cv: '#3F7FCB', pv: '#B8326F', art: '#C91F36', duct: '#7C8040' };

test('every stain draws every vessel as the pale lumen; Gross keeps the live colours', () => {
  assert.deepEqual(stainVessels(null, live), live);
  for (const k of STAIN_KINDS) {
    const v = stainVessels(k, live);
    assert.deepEqual(Object.values(v), [RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen, RET_HEX.lumen], `${k}: all four vessel kinds`);
  }
});

test('each stain has a dark wall line of its own, and the Reticulin\'s stays its black silver', () => {
  assert.deepEqual(Object.keys(WALL_INK).sort(), [...STAIN_KINDS].sort());
  assert.equal(WALL_INK.reticulin, RET_HEX.fibre);
  for (const k of STAIN_KINDS) {
    const [r, g, b] = wallInkRgb(k);
    assert.ok(0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35, `${k}: the wall line is dark (luma)`);
  }
});

test('the vessel shader: the pale lumen is the stain\'s amount for every stain, the black line only the Reticulin\'s share', () => {
  const u = retUniforms();
  assert.equal(u.uRetLine.value, 0, 'no black line until the Reticulin asks for it');
  assert.match(MICRO_FS, /uniform float uRetLine;/);
  assert.match(MICRO_FS, /\* uRetLine\);/, 'the line is scaled by the Reticulin\'s share');
  assert.match(MICRO_FS, /c = mix\(c, r, uRet\);/, 'the lumen follows the stain\'s amount, not the Reticulin\'s share');
});
