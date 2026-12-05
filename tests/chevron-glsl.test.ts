// THE flow head (blood/chevron-glsl.ts) is the Anatomy's own, word for word, and the Lobule's 3D vessels draw it, dark on the blood (Mohammad, 20 Nov 2026: "chevrons unified ... blood chevrons black").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHEV, CHEVRON_HEAD_GLSL } from '../src/scene/blood/chevron-glsl.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
test('the shared head is the Anatomy\'s chevD and chevHead, word for word', () => {
  const src = norm(readFileSync('src/scene/vessels/shaders.ts', 'utf8'));
  for (const fn of ['float chevD(float u, float ay, float hw) {', 'vec2 chevHead(float u, float ay, float hw, float px, float ring, float rev) {']) assert.ok(src.includes(fn) || /CHEVRON_(HEAD_)?GLSL/.test(src), fn);
  const body = norm(CHEVRON_HEAD_GLSL);
  if (!/CHEVRON_(HEAD_)?GLSL/.test(src)) assert.ok(src.includes(body), 'the same text as vessels/shaders.ts');
});
test('the Lobule\'s 3D vessels draw THE head, the blood\'s near black', () => {
  assert.ok(MICRO_FS.includes('vec2 chevHead('), 'the toon carries the head');
  assert.match(MICRO_FS, /uFlowDark > 0\.5 \? inkH/);
  const lob = readFileSync('src/scene/micro3d/lobule3d.ts', 'utf8');
  for (const p of ['this.sin.an', 'this.inlets', 'this.twigs']) assert.match(lob, new RegExp(`${p.replace(/\./g, '\\.')}\\.setFlow\\([^\\n]*, true, dpr\\);`), p);
});

test('the Lobule\'s heads: PITCH_PX (2D\'s 130) CSS px apart on a zoom lattice, 55 percent of the lumen wide (4 px at least, 60 percent at most), and SEEN at the fit: down to 1.5 CSS px of radius', () => {
  assert.match(MICRO_FS, new RegExp(`${CHEV.PITCH_PX}\\.0 \\* wpc`));
  assert.match(MICRO_FS, /float hw = chevHw\(R, wpc\) \* chevSize\(kp\);/);
  assert.match(MICRO_FS, /smoothstep\(1\.5 \* wpc, 2\.1 \* wpc, R\)/);
  assert.match(MICRO_FS, /chevKeep\(j, n0, lv\)/);
});
