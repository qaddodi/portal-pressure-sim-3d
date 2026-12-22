// The junction skin's shaders (src/scene/vessels/skin/shaders.ts, rebuild-3d/junction-skin-spec.md WP3): what can be held without a GPU. The glslang compile of both programs is in tests/glsl-compile.test.ts
// (the skin is registered in src/debug/gl-registry.ts); the position, colour and ink agreement with the tubes at a seam is WP6 (tests/skin-agreement.test.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKIN_ARMS, SKIN_FIGURE_UNITS, SKIN_FS, SKIN_SEAM_PAD_PX, SKIN_VS } from '../src/scene/vessels/skin/shaders.ts';
import { VESSEL_VS } from '../src/scene/vessels/shaders.ts';
import { SWELL_OF_GLSL, LENS_OF_AT_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { ES3_FLOOR, budget, declarations, lateMaterialProgram } from '../src/debug/gl-programs.ts';
import { rawPrograms } from '../src/debug/gl-registry.ts';
import { Matrix4, PerspectiveCamera, Vector3, Vector4 } from 'three';
import { projectAxes } from '../src/scene/vessels/skin/axis-place.ts';
import { FINE, fineInto } from '../src/scene/vessels/skin/fine-axis.ts';
import { block, driverText, shaderText } from './shader-text.ts';

const program = lateMaterialProgram('skin', SKIN_VS, SKIN_FS);
const FIBRO = '';
/** The fragment stage as the driver sees it, with the program's own defines (a skin's diagnostics are defines: skin-object.ts skinDefines). */
const fsWith = (...defs: string[]): string => driverText(defs.map((d) => `#define ${d} 1\n`).join('') + SKIN_FS);
/** An assertion on the body of the fragment stage's main(). */
const inMain = (re: RegExp, msg?: string): void => assert.match(block(driverText(SKIN_FS), 'void main()'), re, msg);

test('the skin takes its swell and its lens colour from the tube\'s own GLSL (the shared chunks), never a copy', () => {
  const swell = block(shaderText(SWELL_OF_GLSL), 'float swellOf'), lens = block(shaderText(LENS_OF_AT_GLSL), 'vec4 lensOfAt');
  assert.ok(swell && lens, 'the shared chunks define both functions');
  assert.equal(block(shaderText(SKIN_VS), 'float swellOf'), swell, 'the skin\'s swellOf is the shared one, as the driver sees it');
  assert.equal(block(shaderText(SKIN_FS), 'vec4 lensOfAt'), lens, 'the skin\'s lensOfAt is the shared one, as the driver sees it');
});

test('the figure\'s units in a scene unit are the vessel\'s own (vU on the body)', () => {
  // the vessel's vU at circShare 0 (the body) is the first argument of its mix(): the skin's ink and width rules are in the same units
  const onBody = /\bvU = mix\(([\d.]+), 1\.0 \/ CIRC_MAPK, circShare\)/.exec(shaderText(VESSEL_VS));
  assert.ok(onBody, 'the vessel sets vU by the body\'s units and the map\'s');
  assert.equal(Number(onBody![1]), SKIN_FIGURE_UNITS);
});

test('the varyings stay within 12 vec4s (an iPhone must have room: the floor is 15 and three adds none; vPos places each arm\'s arc)', () => {
  const b = budget(program);
  assert.ok(b.varyings <= 12, `${b.varyings} varying vectors`);
  const names = declarations(SKIN_VS).filter((d) => d.storage === 'varying').map((d) => d.name).sort();
  assert.deepEqual(names, ['vCenW', 'vFadeA', 'vFadeB', 'vN', 'vPos', 'vRest', 'vSwell', 'vSwell2', 'vV', 'vW', 'vWeight', 'vWeight2'], 'the vertex stage hands the fragment stage exactly these');
  const fs = declarations(SKIN_FS).filter((d) => d.storage === 'varying').map((d) => d.name).sort();
  assert.deepEqual(fs, names, 'the fragment stage declares the same varyings');
});

test('the skin asks no more of the GPU than the floor, and the fragment stage leaves room for the tubes\' shared lens uniforms', () => {
  const b = budget(program);
  for (const k of Object.keys(ES3_FLOOR) as Array<keyof typeof ES3_FLOOR>) assert.ok(b[k] <= ES3_FLOOR[k], `${k}: ${b[k]} of ${ES3_FLOOR[k]}`);
  assert.ok(b.fragmentUniformVectors <= 200, `${b.fragmentUniformVectors} fragment uniform vectors: a junction must stay a light program, and leave the ES3 floor (224) some room`);
});

test('the per-arm uniforms are the spec\'s section 3 names, with its sizes', () => {
  const u = new Map(declarations(SKIN_FS).filter((d) => d.storage === 'uniform').map((d) => [d.name, d]));
  const want: Array<[string, string, number]> = [
    ['armData', 'vec4', SKIN_ARMS], ['armAF', 'vec4', SKIN_ARMS], ['axFine', 'vec4', SKIN_ARMS * FINE], ['axPx', 'vec4', SKIN_ARMS * FINE / 2], ['skinKW', 'vec4', 1],
  ];
  for (const [name, type, n] of want) {
    const d = u.get(name);
    assert.ok(d, `${name} is declared in SKIN_FS`);
    assert.equal(d!.type, type, name);
    assert.equal(d!.array, n, name);
  }
  const v = new Map(declarations(SKIN_VS).filter((d) => d.storage === 'uniform').map((d) => [d.name, d]));
  assert.equal(v.get('armData')?.array, SKIN_ARMS, 'the vertex stage reads the arms\' data texels');
  assert.equal(v.get('armAF')?.array, SKIN_ARMS, 'and their highlight');
});

test('the vertex attributes are the spec\'s (cen, weight, restR, sagK) on top of three\'s position and normal, and no growth second shape any more (spec 10.2: 6 with position and normal, inside the 16 every WebGL2 device has)', () => {
  const a = declarations(SKIN_VS).filter((d) => d.storage === 'attribute').map((d) => `${d.type} ${d.name}`).sort();
  // (the flow rank, skin-rank.ts: the body's skin leaves as its own tubes do) and, placed only, one more, the tube share by rows from the seam (exact-normal.ts tubeShareOf), which ends the placed skins' dark crotch shade
  assert.deepEqual(a, ['float restR', 'float sagK', 'vec2 weight2', 'vec3 cen', 'vec4 weight', 'float tubeShare', 'float skinRank'].sort());
    assert.ok(a.length + 2 <= 16, `${a.length} attributes + position + normal`);
});

test('the skin draws the tubes\' flow marks, once per arm, with the tubes\' own code (tests/skin-marks.test.ts holds the rest)', () => {
  const fs = fsWith();
  for (const fn of ['chevOne', 'flowHeads']) assert.ok(block(fs, new RegExp(`\\b\\w+ ${fn}\\(`)), `${fn} is defined in the skin's fragment stage`);
  const u = new Set(declarations(SKIN_FS).filter((d) => d.storage === 'uniform').map((d) => d.name));
  for (const name of ['streamTex', 'chainTex', 'armArc']) assert.ok(u.has(name), `${name} is a uniform of the skin`);
});

test('the skin is back-face culled in the fragment stage like the tube, and fades out on the Circuit', () => {
  inMain(/if \(!gl_FrontFacing\) discard;/);
  assert.ok(!fsWith().includes('gl_FragDepth'), 'and the plain program paints no dropped pixel');
  // (by the vertex's own share of the change, not the whole change's: tests/skin-rank.test.ts)
  inMain(/smoothstep\(0\.0, 0\.05, ownShare\)/);
});

test('the skin\'s program is registered for the compile check and the ?gl page', () => {
  assert.ok(rawPrograms(FIBRO).some((p) => p.name === 'skin'), 'rawPrograms lists the skin');
});

test('?joins=debug paints each pixel the skin would drop, in the colour of its reason (red back face, cyan presence dither, yellow no alpha, magenta past the ink band), and the plain program is the same without it', async () => {
  const { joinsMode, skinDebugOn } = await import('../src/scene/vessels/skin/joins-mode.ts');
  assert.equal(skinDebugOn('?joins=debug'), true); assert.equal(skinDebugOn('?joins=old'), false); assert.equal(skinDebugOn(''), false);
  assert.equal(joinsMode('?joins=debug'), 'mesh2', 'debug builds every skin');
  const dbg = fsWith('SKIN_DEBUG'), plain = fsWith();
  for (const [why, col] of [['!gl_FrontFacing', '1.0, 0.0, 0.0'], ['alpha < 0.004', '1.0, 1.0, 0.0'], ['sdPx > inkDev + 0.5 + seamPad', '1.0, 0.0, 1.0']] as const) {
    assert.ok(dbg.includes(`if (${why}) { gl_FragColor = vec4(${col}, 1.0); gl_FragDepth = min(gl_FragCoord.z + 0.002, 1.0); return; }`), why);
  }
  assert.ok(dbg.includes('vec4(0.0, 1.0, 1.0, 1.0); gl_FragDepth'), 'the presence dither is cyan; a painted pixel is pushed a little behind, so a real surface in front of it hides it and only a true hole shows its colour');
  const painted = (t: string): number => t.split('gl_FragDepth = min(gl_FragCoord.z + 0.002, 1.0); return;').length - 1;
  assert.equal(painted(dbg), 4, 'four reasons are painted'); assert.equal(painted(plain), 0, 'and the plain program paints none');
});

// Specks of any colour on the junction skins, gone with ?joins=nomarks (Mohammad, 20 Nov): the flow marks read a NaN. A welded skin's interpolated normal (or eye vector) can come to nothing at a crease and normalize() of
// nothing is NaN; a fetch past the route table's width is undefined. Every one is checked before use, and the marks' sums are held inside 0 .. 1.
test('the skin\'s flow marks can read no NaN: normal and eye vector length-checked, across clamped, route edges in range, mark sums clamped', () => {
  assert.doesNotMatch(block(driverText(SKIN_FS), 'void main()'), /normalize\(vN\)|normalize\(vV\)/, 'no unguarded normalize of an interpolated vector');
  inMain(/vec3 n = nLen > 1e-5 \? vN \/ nLen : vec3\(0\.0, 0\.0, 1\.0\);/);
  inMain(/acA\[i\] = clamp\(dot\(n, /);
  inMain(/headAcc = clamp\(headAcc, 0\.0, 1\.0\);/);
});

// THE SPECKS ALONG THE WALLS (Mohammad, 20 Nov: black on the black background, brown on the liver, in rows at every junction): holes, not marks. The outline's band trimmed a pixel or two of the seam's silhouette, which
// the cut tube past the seam no longer covers. Root cause: the band decided at the seam where the tube's exact polygon should. Invariant: on a seam (one arm's weight near 1) the band is padded.
test('the outline band is padded on a seam so it never trims the silhouette of the cut tube', () => {
  const pad = /float seamPad = ([\d.]+) \* dpr \* smoothstep\(0\.75, 0\.97, wMax\);/.exec(driverText(SKIN_FS));
  assert.ok(pad, 'the band is padded by the seam weight\'s ramp');
  assert.equal(Number(pad![1]), SKIN_SEAM_PAD_PX, 'by the constant the skin\'s spec names');
  inMain(/if \(sdPx > inkDev \+ 0\.5 \+ seamPad\) discard;/);
  inMain(/float wMax = 0\.0;\n\s+for \(int i = 0; i < 6; i\+\+\) wMax = max\(wMax, rawW\(i\) \* keepOf\(i\)\);/);
});

test('?joins=noheads and ?joins=nomarks are diagnostics that leave out the chevrons or all the marks', async () => {
  const { skinLeaveOut } = await import('../src/scene/vessels/skin/joins-mode.ts');
  assert.equal(skinLeaveOut('?joins=noheads'), 'heads');
  assert.equal(skinLeaveOut('?joins=nomarks'), 'marks');
  const heads = (t: string): boolean => /\bvec4 hI = flowHeads\(/.test(t);
  assert.ok(heads(fsWith()), 'by default the arms draw their heads');
  assert.ok(!heads(fsWith('SKIN_NOHEADS')), 'with noheads they do not');
  assert.ok(fsWith('SKIN_NOHEADS').includes('headAcc'), 'and the rest of the marks stay');
  assert.ok(!fsWith('SKIN_NOMARKS').includes('headAcc'), 'nomarks leaves out all of them');
});

test('the arms\' axis points are worked out and placed once a draw (SkinObject.place), not in the pixel stage: a phone\'s chip slows sharply on them there', () => {
  const cam = new PerspectiveCamera(40, 1.5, 0.1, 50); cam.position.set(0.4, 0.2, 6); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const world = new Matrix4().makeRotationY(0.3).setPosition(0.1, -0.2, 0.3), vecs = (n: number): Vector4[] => Array.from({ length: n }, () => new Vector4());
  const fine = vecs(FINE), px = vecs(FINE / 2), row = new Vector4();
  fineInto({ pts: [[0, 0, 0], [0.1, 0.3, 0], [0.4, 0.5, 0.1], [0.8, 0.6, 0.2]], radii: [0.1, 0.1, 0.12, 0.12] }, 0, fine);
  projectAxes(fine, 1, world, cam, 900, 600, px, row);
  fine.forEach((p, k) => {
    const q = new Vector3(p.x, p.y, p.z).applyMatrix4(world), depth = -q.clone().applyMatrix4(cam.matrixWorldInverse).z, n = q.project(cam), o = px[k >> 1]!;
    assert.ok(Math.abs((k & 1 ? o.z : o.x) - (n.x * 0.5 + 0.5) * 900) < 1e-6 && Math.abs((k & 1 ? o.w : o.y) - (n.y * 0.5 + 0.5) * 600) < 1e-6, `point ${k} stands where the camera puts it`);
    assert.ok(Math.abs(row.x * p.x + row.y * p.y + row.z * p.z + row.w - depth) < 1e-6, `and its depth is read from the row, point ${k}`);
  });
});
