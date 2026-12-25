import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INK_FS, INK_VS, TOON_FS, TOON_VS, VESSEL_TEXEL } from '../src/scene/materials/shaders.ts';
import { parseGlsl } from './glsl-parse.ts';

// No browser, no GPU: the shaders must parse as GLSL, and the texel layout the engine writes must be the one they read.
// (syntax only; the driver's own compile is checked on the device)
const parse = parseGlsl;

for (const [name, src] of Object.entries({ TOON_VS, TOON_FS, INK_VS, INK_FS })) {
  test(`${name} parses as GLSL`, () => { parse(src.replace(/^\n/, '')); });
}

test('texel layout is documented and the shaders read the same channels', () => {
  assert.deepEqual(Object.values(VESSEL_TEXEL), ['upstreamPressure', 'flow', 'diameter', 'downstreamPressure']);
  assert.match(TOON_VS, /texelFetch\(vdata, tc, 0\)\.b/);
});

test('the band edge is anti-aliased by fwidth, never blurred', () => assert.match(TOON_FS, /fwidth\(q\)/));

test('the ink is pushed out in screen pixels and fades by distance along the flow', () => {
  assert.match(INK_VS, /\* 2\.0 \/ res \* c\.w/);
  assert.match(INK_VS, /smoothstep\(0\.0, max\(limit/);
});

test('the shared parser really parses: bad GLSL throws, so no shader test passes with nothing checked (19 Dec review L-6)', () => {
  assert.throws(() => parseGlsl('void main( { gl_Position = ; }'));
  assert.doesNotThrow(() => parseGlsl('void main() { gl_Position = vec4(0.0); }'));
});
