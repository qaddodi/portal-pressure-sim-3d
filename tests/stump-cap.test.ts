// A vein divided at surgery ends in a round, tied stump (Mohammad, 22 Nov: "the tie off the portal vein looks bad"): the round end is made of a dozen rings on the vein's own path, the tie is a pale suture and never orange,
// and no flow mark stands in the blind end. Node only.  Run: node --test tests/stump-cap.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIVIDED, PINCH_W, divideOf } from '../src/scene/vessels/divide.ts';
import { REST, STUMP_RING_STEP, bodyTubularOf, coursesOf, denseRingsOf } from '../src/scene/vessels/shape.ts';
import { buildTubes, ringShare } from '../src/scene/vessels/tubes.ts';
import { EDGE_PATH_PLANE } from '../src/scene/vessels/paths.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { tubularFor } from '../src/scene/vessels/tubes.ts';
import { VESSEL_FS, VESSEL_VS } from '../src/scene/vessels/shaders.ts';
import { PROCEDURE_MARKS_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { UNITS_PER_SCENE } from '../src/scene/figure-frame.ts';
import { shaderText } from './shader-text.ts';

test('the vertex stage shapes the cap from the vein\'s own rings, which stay on its path (laying them over the cap along their tangents put them off a bend: a skewed spike)', () => {
  assert.match(shaderText(VESSEL_VS), /swell \*= stumpK\(mix\(uv\.x, 1\.0 - uv\.x, stump\.w\) \* len \* vU, radius \* swell \* vU\)/, 'the arc from the cut end, either end');
  assert.doesNotMatch(VESSEL_VS, /aPos \+= aTan \* \(\(arcB - arcA\)/, 'no ring is moved along its own tangent');
  assert.doesNotMatch(VESSEL_VS, /#define uv uvS/);
});

// (Mohammad, 5 Dec: "dense rings only near the tie". The round end and the tie need rings as close as the splenic stump's, a dozen over its radius; only that stretch is built so: the rest of the vein keeps its usual spacing, so the long coronary
//  vein is not 427 rings end to end)
test('a divided vein is built with dense rings over its stump (round end, tie and a pinch past it) and its usual spacing elsewhere, each ring\'s uv its true share', () => {
  for (const [shunt, vein, end] of DIVIDED) {
    const v = NETWORK_BY_ID.get(vein)!, d = divideOf(shunt, vein)!, dn = denseRingsOf(v)!, R = v.radius * UNITS_PER_SCENE;
    assert.ok(dn && dn.end === end, `${vein}: dense at its cut end`);
    const b = buildTubes(coursesOf(v, REST), bodyTubularOf(v), v.radius), run = b.runs[0]!, uv = b.geometry.getAttribute('uv'), units = b.length * UNITS_PER_SCENE;
    // the rings' shares, from the cut end, in figure units
    const at = Array.from({ length: run.tubular + 1 }, (_, k) => uv.getX(k * 15)).map((u) => (end ? 1 - u : u) * units).sort((a, c) => a - c);
    for (let k = 1; k < at.length; k++) {
      if (at[k]! > d.tie + PINCH_W) break;
      assert.ok(at[k]! - at[k - 1]! <= STUMP_RING_STEP * 1.05, `${vein}: rings ${(at[k]! - at[k - 1]!).toFixed(2)} apart at ${at[k]!.toFixed(1)} from the cut end`);
    }
    assert.ok(R / STUMP_RING_STEP >= 3.5, `${vein}: ${(R / STUMP_RING_STEP).toFixed(1)} rings over the round end (the coronary vein's 3.6, the splenic vein's 7)`);
    assert.ok(d.cut + R < units, `${vein}: the cap lies inside the vein`);
    // the rest keeps the usual spacing: never more rings than the dense stretch and the usual count
    const usual = Math.round(b.length * 30 * 2);   // (room 2, the most any course takes)
    assert.ok(run.tubular <= dn.n + usual, `${vein}: ${run.tubular} rings (dense ${dn.n}, usual ${usual})`);
    // uv.x is the ring's share (monotone, 0 to 1), and the shader's arc is read along it
    for (let k = 1; k <= run.tubular; k++) assert.ok(uv.getX(k * 15) > uv.getX((k - 1) * 15), `${vein}: uv rises`);
    assert.equal(uv.getX(0), 0); assert.ok(Math.abs(uv.getX(run.tubular * 15) - 1) < 1e-6);
  }
  // the coronary vein, long and thin: its stump is dense and the rest is not (5 Dec mock: 427 rings end to end, about 80 this way)
  const lgv = bodyTubularOf(NETWORK_BY_ID.get('LGV_CONF')!)[0]!;
  assert.ok(lgv < 100, `LGV_CONF: ${lgv} rings`);
});

test('ringShare packs n segments over the share d at its end and spreads the rest; evenly spaced without it', () => {
  assert.equal(ringShare(0.3, 10), 0.3);
  const dn = { end: 1 as const, d: 0.1, n: 8 };
  assert.equal(ringShare(0, 10, dn), 0); assert.equal(ringShare(1, 10, dn), 1);
  assert.ok(Math.abs(ringShare(0.2, 10, dn) - 0.9) < 1e-12, 'the last 8 of 10 segments hold the last tenth');
  assert.ok(Math.abs(ringShare(0.1, 10, dn) - 0.45) < 1e-12);
  assert.ok(Math.abs(ringShare(0.8, 10, { ...dn, end: 0 }) - 0.1) < 1e-12, 'mirrored at the start');
});

test('the tie and the running stitch are a pale suture with a dark edge, never orange', () => {
  assert.doesNotMatch(PROCEDURE_MARKS_GLSL, /0\.910, 0\.455, 0\.165|0\.227, 0\.114, 0\.039/, 'the original thread and its brown edge are gone');
  const m = /THREAD = vec3\(([\d.]+), ([\d.]+), ([\d.]+)\)/.exec(PROCEDURE_MARKS_GLSL)!;
  const [r, g, b] = [m[1], m[2], m[3]].map(Number) as [number, number, number];
  assert.ok(r > 0.85 && g > 0.8 && b > 0.7 && r - b < 0.2, `a pale thread, not a colour (${r} ${g} ${b})`);
  assert.match(PROCEDURE_MARKS_GLSL, /c = mix\(c, THREAD, tw \* eK\)/, 'the tie wears it');
  assert.match(PROCEDURE_MARKS_GLSL, /c = mix\(c, THREAD, tw\);/, 'the sewn end wears it');
});

test('no chevron stands in the blind end of a stump, up to a head past the tie, and it eases in with the cut', () => {
  assert.match(VESSEL_FS, /stumpMk = \(stump\.x > 0\.0 && circT < 0\.001\) \? mix\(1\.0, smoothstep\(stump\.y \+ 2\.5/);
  assert.match(VESSEL_FS, /flowHeads\([^;]*markK\([^;]*\) \* stumpMk(?: \* \w+)*, lensHead/, 'the heads');   // (markK's ends are lifted where a skin takes over since 8c46c7bd; the stump's mask still multiplies it, and since 17d68fda so does the end-on fade, `endOn`, after it)
});

test('a divided vein is not cut at the seam of its CUT END, either end: no skin joins its tied end (the skin arm is absent, arm-twins.ts), so the tube draws its own round end', () => {
  assert.match(shaderText(VESSEL_FS), /float skinStartCut\(\) \{ return stump\.x > 0\.0 && stump\.w < 0\.5 \? -1\.0 : skinCut\.x; \}/);
  assert.match(shaderText(VESSEL_FS), /float skinEndCut\(\) \{ return stump\.x > 0\.0 && stump\.w > 0\.5 \? 2\.0 : skinCut\.y; \}/);
  for (const fn of ['skinCutOn', 'skinWeldAt', 'skinPast']) {
    const body = new RegExp(`${fn}\\(\\) \\{[^\\n]*`).exec(VESSEL_FS)![0];
    assert.doesNotMatch(body, /skinCut\.[xy]/, `${fn} reads the seams through skinStartCut and skinEndCut`);
  }
});

test('every stump reading measures from the cut end: the round end, the fade, the tie, the flow marks and the run-on width', () => {
  const FROM_END = /mix\(v?[uU]v\.x, 1\.0 - v?[uU]v\.x, stump\.w\) \* len \* vU/;
  assert.match(shaderText(VESSEL_FS), new RegExp(`float sD = ${FROM_END.source}`), 'the flow marks\' blind end');
  assert.match(shaderText(PROCEDURE_MARKS_GLSL), new RegExp(`float aF = ${FROM_END.source}`), 'the tie');
  assert.match(shaderText(VESSEL_VS), new RegExp(`step\\(stump\\.x, ${FROM_END.source}\\)`), 'the cut stretch is not drawn');
  assert.match(shaderText(VESSEL_VS), /\(1\.0 - stump\.z \* \(1\.0 - stump\.w\)\) \* mateK\.x/, 'a start cut lets go of its run-on');
  assert.match(shaderText(VESSEL_VS), /\(1\.0 - stump\.z \* stump\.w\) \* mateK\.y/, 'a far-end cut lets go of its run-on');
  // (no stump reading is left that measures from the start alone)
  for (const src of [VESSEL_VS, VESSEL_FS]) assert.doesNotMatch(shaderText(src), /stump\.[xy][^;\n]*\bv?[uU]v\.x \* len \* vU/, 'a reading from the start only');
});
