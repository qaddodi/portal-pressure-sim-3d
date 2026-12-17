// Portal and Acinus fade and blur what lies outside them (Mohammad 8 Dec 2026, slide 4: "for the lobule highlighting, should probably fade the parts outside the triangle ...
// more faded or blurred too? both", "same for acinus"; docs/approved/lobule-units.md). Every sharp part of the lobule leaves the outside of the unit as the unit's ink comes in,
// so the blurred, quieted field under it is what shows there; the unit's own edge stays its one crisp line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOB_CLIP_FS_GLSL, UNIT_CLIPS, unitShape } from '../src/scene/lobule/geometry.ts';
import { LOBULE_PLATE_FS, LOBULE_PLATE_VS, LOBULE_SCAR_VS } from '../src/scene/lobule/plate.ts';
import { lobClipUniforms } from '../src/scene/lobule/plate-gl.ts';
import { CELLS_FS, CELLS_VS } from '../src/scene/lobule/hepatocytes.ts';
import { STRAND_LINES_FS, STRAND_LINES_VS } from '../src/scene/lobule/strands.ts';
import { MICRO_FS, MICRO_INK_FS, MICRO_INK_VS, MICRO_VS } from '../src/scene/micro3d/cel3d.ts';
import { UnitInk } from '../src/scene/lobule/mark.ts';
import { LOBULE_R } from '../src/scene/lobule/shots.ts';

test('Portal and Acinus clip; the Classic lobule and the Voronoi cell are the lobule itself and leave nothing out', () => {
  assert.deepEqual([...UNIT_CLIPS].sort(), ['acinus', 'portal']);
});

test('every sharp part of the lobule leaves the outside of the unit: the vessels and cells, their ink, the plates, the cell plate and the fibres', () => {
  for (const [name, fs] of [['micro toon', MICRO_FS], ['micro ink', MICRO_INK_FS], ['plate', LOBULE_PLATE_FS], ['cells', CELLS_FS], ['strand lines', STRAND_LINES_FS]] as const) {
    assert.ok(fs.includes(LOB_CLIP_FS_GLSL), `${name}: the clip is declared`);
    const main = fs.slice(fs.lastIndexOf('void main()'));
    assert.ok(main.includes('if (lobClipped()) discard;'), `${name}: the clip is applied`);
    // (after the dissolve, so every derivative is still read first: tests/no-derivative-after-discard.test.ts)
    assert.ok(main.indexOf('if (fadedOut()) discard;') < main.indexOf('if (lobClipped()) discard;'), `${name}: after the dissolve`);
  }
  for (const [name, vs] of [['micro toon', MICRO_VS], ['micro ink', MICRO_INK_VS], ['plate', LOBULE_PLATE_VS], ['scar', LOBULE_SCAR_VS], ['cells', CELLS_VS], ['strand lines', STRAND_LINES_VS]] as const) {
    assert.ok(vs.includes('vLobP = '), `${name}: hands its place on the plate to the fragment`);
  }
});

test('the clip eases in and out with the unit\'s ink, holds the unit\'s own corners, and crosses from one unit to the next with nothing popping', () => {
  const clip = lobClipUniforms(), ink = new UnitInk(LOBULE_R, { value: 1 }, { value: 2 }, clip), N = clip.uClipN.value;
  try {
    ink.show(unitShape('portal')); ink.step(16);
    assert.equal(N.y, 3); assert.ok(N.w > 0 && N.w < 0.5, `eases in (${N.w})`);
    unitShape('portal').poly.forEach((p, i) => assert.deepEqual([clip.uClipB.value[i]!.x, clip.uClipB.value[i]!.y], [p[0], p[1]]));
    for (let t = 0; t < 2000; t += 16) ink.step(16);
    assert.equal(N.w, 1);
    ink.show(unitShape('acinus')); ink.step(16);
    assert.equal(N.x, 3); assert.equal(N.y, unitShape('acinus').poly.length);
    assert.ok(N.z > 0.5 && N.w > 0 && N.w < 0.5, `crosses over (${N.z}, ${N.w})`);
    for (let t = 0; t < 2000; t += 16) ink.step(16);
    ink.show(unitShape('classic')); ink.step(16);
    assert.ok(N.z > 0.5 && Number(N.w) === 0, 'the Classic lobule clips nothing; the Acinus lets go eased');
    for (let t = 0; t < 2000; t += 16) ink.step(16);
    assert.equal(N.z + N.w, 0);
  } finally { ink.dispose(); }
});
