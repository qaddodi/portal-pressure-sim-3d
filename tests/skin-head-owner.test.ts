// Mohammad, 20 Nov: "a chevron cut in two at the fork". A head is drawn in its arm's frame; it used to be weighted by the arm's mesh weight AT THE PIXEL, so where the skin's ownership changes across a head the head was sliced along the line.
// Root fix: a head belongs WHOLE to the arm that owns its centre (skinOwner at the point of the arm's axis at the head's arc), within the arm's own cylinder. Away from junctions nothing changes: a plain tube draws exactly
// what it drew (chevOne's output is untouched; the centre arc is only a side output), and a skin never multiplies a head by the pixel's weight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKIN_FS } from '../src/scene/vessels/skin/shaders.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { FLOW_MARKS_GLSL, CHEV_ONE_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { block, shaderText } from './shader-text.ts';

const body = (src: string, name: string): string => {
  const at = src.indexOf(name);
  assert.ok(at >= 0, `${name} found`);
  let depth = 0, i = src.indexOf('{', at);
  const start = i;
  for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}' && --depth === 0) break; }
  return src.slice(start, i + 1);
};

test('plain tubes are unchanged: the tube shader never reads the head-centre arc or the skin owner', () => {
  const own = VESSEL_FS.split(CHEV_ONE_GLSL).join('').split(FLOW_MARKS_GLSL).join('');   // (the shared code is the one place that touches it)
  assert.ok(!/chevCentreArc|skinOwner/.test(own), 'the tube draws heads exactly as before');
  // chevOne's return value is the same expression as before; the centre arc is a side output written once
  const one = body(CHEV_ONE_GLSL, 'vec2 chevOne(');
  assert.equal((one.match(/chevCentreArc\s*=/g) ?? []).length, 1);
  assert.match(one, /chevCentreArc = sc;/);
});

test('flowHeads hands back the centre arc of the head it drew (blended with the chain exactly as the heads are)', () => {
  const fh = body(FLOW_MARKS_GLSL, 'vec4 flowHeads(');
  assert.match(fh, /chevCentreArc = c4\.w >= 1\.0 \? chevCentreArc : mix\(scOwn, chevCentreArc, c4\.w\)/);
});

test('a skin draws every head whole by the owner of its centre, inside the arm\'s cylinder, and never weights it by the pixel\'s own weight', () => {
  const main = body(SKIN_FS, 'void main(');
  // (the owner is asked inside the head, by chevOwn, from the arm main sets: the arm's seam, its direction, its arc and radius, and the skin's k)
  assert.match(main, /gOwnOn = abs\(armArc\[i\]\.y\) > 0\.5; gOwnArm = i; gOwnSeam = armAxisP\[i \* [0-9]+ \+ 2\]\.xyz; gOwnDir = tJA\[i\]; gOwnArc = armArc\[i\]\.xy; gOwnR = rOwn; gOwnK = kPx;/);
  assert.match(block(shaderText(SKIN_FS), 'float chevOwn(float sc) {'), /skinOwner\(gOwnArm, gOwnSeam \+ gOwnDir \* \(\(sc - gOwnArc\.x\) \/ \(gOwnArc\.y \* SKIN_U\)\), gOwnK\)/);
  assert.match(main, /1\.0 - smoothstep\([0-9.]+, [0-9.]+, latK\)/);
  assert.ok(!/headAcc \+= wI \*/.test(main), 'no head is scaled by its pixel\'s weight any more (that is what sliced it)');
  // an arm is not skipped for a small weight before its heads: an arm that owns a head's centre still draws it
  const heads = main.slice(0, main.indexOf('THE CLOT'));
  assert.ok(heads.includes('flowHeads(') && !heads.includes('if (wI < 0.004'));
});

test('the owner is a sharpened softmax of the arms\' distances in px, each over the sum (the weights add to 1)', () => {
  const own = body(SKIN_FS, 'float skinOwner(');
  assert.match(own, /exp\(-[0-9.]+ \* \(d\[k\] - lo\) \/ max\(kPx, 1e-3\)\)/);
  assert.match(own, /return mine \/ max\(sum, 1e-6\)/);
});

test('?joins=noheads still removes the heads from a skin', () => {
  const main = body(SKIN_FS, 'void main(');
  const at = main.indexOf('#ifndef SKIN_NOHEADS');
  assert.ok(at >= 0 && main.indexOf('headAcc += hI', at) > at && main.indexOf('#endif', at) > main.indexOf('headAcc += hI', at));
});

test('a head is whole or gone: its owner share is sharpened (the two arms still sum to 1) and its lateral gate closes at the head\'s own reach (smeared blobs in a fork\'s crotch, 21 Nov)', async () => {
  const m = await import('../src/scene/vessels/skin/shaders.ts');
  assert.ok(m.SKIN_HEAD_GATE_TO <= 1.0 && m.SKIN_HEAD_GATE_TO < m.SKIN_HEAD_LAT_FROM, 'no head past the wall of its own cylinder');
  const main = body(m.SKIN_FS, 'void main(');
  assert.match(block(shaderText(m.SKIN_FS), 'float chevOwn(float sc) {'), /return max\(smoothstep\([0-9.]+, [0-9.]+, share\), tubeSide\);/);
  assert.ok(!/ownH|hI \*= gate \*/.test(main), 'a head is never multiplied by a share any more');
  assert.match(block(shaderText(m.SKIN_FS), 'void main('), /if \(gate > 0\.0 && abs\(armArc\[i\]\.y\) > 0\.5\) hI \*= gate;/);
});

// Mohammad, 24 Nov: "chevrons hide under the joins, in every lens". Rendered (software GL, Pressure lens, the portal confluence): with the skins on, the heads along the bent trunks were pale ghosts; with ?joins=old they were whole.
// Root cause: the head's lateral gate measured the pixel's distance to the STRAIGHT line through the seam, which a bending vessel leaves within a radius or two, so the gate half-closed on a head standing mid-lumen. A head's owner
// share was also a third at a three-way fillet. Now the gate reads the pixel's lateral from the arm's live axis chain (skinArmLat) and the owner is the winner of the arms' shares.
test('a head\'s place across is measured from the SAME straight axis as its arc (one square frame), never from the nearest bent segment (25 Nov: heads sheared to slivers, turned and popped at the hepatic veins\' join)', () => {
  const main = body(SKIN_FS, 'void main(');
  const at = main.indexOf('flowHeads(');
  const gate = main.slice(at, main.indexOf('hI = vec4(0.0);', at));
  assert.match(main, /float latH = latA\[i\];/);
  assert.match(main, /latA\[i\] = dot\(relH, sideA\[i\]\) \* SKIN_U \/ max\(armArc\[i\]\.w \* swAt\(i\), 1e-4\);/);
  assert.match(main, /relH = mat3\(modelViewMatrix\) \* \(vPos - armAxisP\[i \* \$\{SKIN_AXIS_PTS\} \+ 2\]\.xyz\)|relH = mat3\(modelViewMatrix\) \* \(vPos - armAxisP\[i \* [0-9]+ \+ 2\]\.xyz\)/);
  assert.match(gate, /float latK = abs\(latH\);/);
  assert.ok(!/skinArmLat\(gl_FragCoord\.xy, i, swAt\(i\), rPxH\)/.test(main), 'no nearest-segment lateral on a head');
});

// Mohammad, 24 Nov (build 4f3b63d3, iPhone): half a chevron at the left gastric vein's mouth and a faded one on the portal vein under the bifurcation. Rendered (software GL, dark look, Healthy): the tube draws a head up to its seam,
// the skin finished it only when its arm OWNED the place the head's centre would be in the skin, and at a mouth that place is as near the trunk's wall as the vein's own, so the head was cut at the seam or drawn a ghost.
test('a head centred on the tube\'s side of the seam is finished by the skin whoever owns the place; only a head well inside the skin goes by the owner', async () => {
  const m = await import('../src/scene/vessels/skin/shaders.ts');
  const main = body(m.SKIN_FS, 'void main(');
  const own = block(shaderText(m.SKIN_FS), 'float chevOwn(float sc) {');
  assert.match(own, /float aIn = \(sc - gOwnArc\.x\) \* gOwnArc\.y \/ max\(gOwnR, 1e-4\);/);
  assert.match(own, /if \(tubeSide >= 1\.0\) return 1\.0;/);
  assert.match(own, /, tubeSide\);/);
  assert.ok(m.SKIN_HEAD_TUBE_SIDE > 0 && m.SKIN_HEAD_TUBE_SIDE <= 1.0, 'the tube\'s side ends where a head\'s tail stops reaching the tube (about 0.7 radii past the seam): further in, two arms\' heads would pile up at a node');
  assert.ok(m.SKIN_HEAD_SHARP >= 2 && m.SKIN_HEAD_SHARP <= 8, 'soft enough that a head\'s share moves over a few px of its travel');
  assert.ok(!/step\(0\.5, smoothstep/.test(main) && !/ownH = max\(step\(/.test(main), 'no hard cut of a head\'s ownership: it flickered at every join');
});

// Mohammad, 24 Nov: a pale head on the portal vein under the hepatic artery's leader (render, arm-coloured: drawn by the arm that owns the place, faded by the wall rule). Numbers: the skin's radius at a pixel (vR) blends the arms'
// radii and can exceed the arm's own lumen near a node; a head sized by it (half width 0.55 of vR) was wider than the lumen, reached the wall (the wall rule starts at 0.90 of the way to the ink) and was faded to a ghost.
test('a skin\'s head is sized by its arm\'s own live radius, one size for the whole head (never by the pixel\'s blended radius, which also changed the head\'s shape pixel to pixel)', () => {
  const main = body(SKIN_FS, 'void main(');
  assert.match(main, /float vRH = rOwn \* swAt\(i\);/);
  assert.match(main, /flowHeads\(clamp\(latH, -1\.0, 1\.0\), awLat\[i\], sHa\[i\], Lw, vRH, wpcM,/);
});

// Mohammad, 24 Nov: chevrons flicker at joins. The ownership weights are the sharpened shares over their sum: they add to 1 everywhere, so a head handed between arms never dips.
test('the arms\' head ownership weights sum to 1 at every distance, and change smoothly', async () => {
  const m = await import('../src/scene/vessels/skin/shaders.ts');
  const f = body(m.SKIN_FS, 'float skinOwner(');
  assert.match(f, /return mine \/ max\(sum, 1e-6\);/);
  assert.ok(!/\bstep\(/.test(f), 'no hard cut');
  let worst = 0, jump = 0, prev = NaN;
  for (let x = -3; x <= 3; x += 0.01) {
    const d = [0, 0.5 + x, 1.5 - x, 2], w = d.map((v) => Math.exp(-m.SKIN_HEAD_SHARP * (v - Math.min(...d)) / 4));
    const S = w.reduce((a, b) => a + b, 0), own = w.map((v) => v / S), sum = own.reduce((a, b) => a + b, 0);
    worst = Math.max(worst, Math.abs(sum - 1));
    if (!Number.isNaN(prev)) jump = Math.max(jump, Math.abs(own[1] - prev));
    prev = own[1];
  }
  assert.ok(worst < 1e-9, 'sum is 1');
  assert.ok(jump < 0.2, 'no jump per step: ' + jump);
});

// Mohammad's 2 Dec capture (4 Dec review, item 2): a faint ghost star at the node of every fork. Root cause: an arm drew a head at its SHARE of the head's centre (softmax over the sum: 1/n at a tie), so at a tie two or three arms each drew half or a third of a head along their own
// axes, a pale star. The general rule, over every set of arm distances: at most ONE arm draws a head, a head nobody clearly wins is drawn by nobody, and the winner's head leaves the way a head leaves the lattice (shrinking, never a translucent copy).
import { SKIN_HEAD_OWN_FROM, SKIN_HEAD_OWN_TO, SKIN_HEAD_SHARP, skinHeadKeepJs } from '../src/scene/vessels/skin/shaders.ts';
const shares = (d: number[], k: number): number[] => { const lo = Math.min(...d), w = d.map((v) => Math.exp(-SKIN_HEAD_SHARP * (v - lo) / k)), S = w.reduce((a, b) => a + b, 0); return w.map((v) => v / S); };

test('at most one arm draws a head, whole to the winner, and nobody draws one where no arm wins (no half or third of a head from each arm)', () => {
  assert.ok(SKIN_HEAD_OWN_FROM >= 0.5, 'two arms cannot both be over a half: a head has one owner at most');
  let seed = 7; const rnd = (): number => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (let t = 0; t < 4000; t++) {
    const n = 2 + Math.floor(rnd() * 4), k = 4 + rnd() * 60;
    const d = Array.from({ length: n }, () => (rnd() - 0.4) * 3 * k);
    const keeps = shares(d, k).map(skinHeadKeepJs);
    assert.ok(keeps.filter((v) => v > 0).length <= 1, `arms ${d.map((v) => v.toFixed(1))}: two arms draw a head`);
    assert.ok(keeps.reduce((a, b) => a + b, 0) <= 1 + 1e-12, 'the arms keep at most one head between them');
  }
  // a tie of two arms, or of three: nobody draws it (the faint star was every arm's half or third of the head)
  for (const n of [2, 3, 4]) assert.deepEqual(shares(Array(n).fill(-9), 20).map(skinHeadKeepJs), Array(n).fill(0), `${n} arms tied`);
  // a clear winner draws it whole; deep inside one arm nothing else is near
  assert.equal(skinHeadKeepJs(1), 1); assert.equal(skinHeadKeepJs(SKIN_HEAD_OWN_TO), 1); assert.equal(skinHeadKeepJs(SKIN_HEAD_OWN_FROM), 0); assert.equal(skinHeadKeepJs(1 / 3), 0);
  assert.ok(shares([-16, 14], 12).map(skinHeadKeepJs)[0] === 1, 'a head well inside one arm, a radius from the other, is whole');
});

test('a head carried across a fork shrinks away and a new one grows in beyond, smoothly: no jump per device pixel, and no pixel where two arms draw one', () => {
  const k = 12;   // (the skin's blend width in device px at a vein of 8 css px radius on a 2x screen, about)
  let prev = NaN, jump = 0, gap = 0;
  for (let x = -60; x <= 60; x += 0.25) {
    // the head's centre moves along the trunk's axis: its distance to the trunk's own tube stays -R, the branch's grows from -R at the node to +60 px away
    const dTrunk = -16, dBranch = -16 + Math.max(0, x) * 0.7 + Math.max(0, -x) * 0.7;
    const [a, b] = shares([dTrunk, dBranch], k).map(skinHeadKeepJs);
    assert.ok(a === 0 || b === 0, `x ${x}: both arms draw`);
    if (a === 0 && b === 0) gap += 0.25;
    if (!Number.isNaN(prev)) jump = Math.max(jump, Math.abs(a - prev));
    prev = a;
  }
  assert.ok(jump < 0.35, `the trunk's head changes by ${jump.toFixed(2)} per quarter device px`);
  assert.ok(gap <= 8, `no head for ${gap} px of the trunk at the node: a head's length at most`);
});

test('a head no arm owns is shrunk by the rule of a head leaving the lattice (chevSize and chevAlpha over the owner share), never multiplied into a translucent copy', async () => {
  const { CHEV_ONE_GLSL: one } = await import('../src/scene/vessels/glsl-shared.ts');
  assert.match(block(shaderText(one), 'vec2 chevOne('), /float own = chevOwn\(sc\);\s*if \(own < 1\.0\) \{ kp = min\(kp, own\); hw = chevHw\(R, wpc\) \* chevSize\(kp\);/);
  assert.match(block(shaderText(one), 'vec2 chevOne('), /\* chevAlpha\(kp\);/, 'the head\'s opacity is chevAlpha of the same keep: opaque until the last of it');
  // a plain tube owns every head it draws: the stub is 1, so a tube's heads are the pixels they were
  const { CHEV_OWN_PLAIN_GLSL } = await import('../src/scene/vessels/glsl-shared.ts');
  assert.match(CHEV_OWN_PLAIN_GLSL, /return 1\.0;/);
  assert.ok(VESSEL_FS.includes(CHEV_OWN_PLAIN_GLSL) && !SKIN_FS.includes(CHEV_OWN_PLAIN_GLSL), 'the tube has the stub, the skin its own chevOwn');
});
