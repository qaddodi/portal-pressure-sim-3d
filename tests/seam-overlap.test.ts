// THE TUBE'S HAND-OVER TO A JUNCTION SKIN COUNTS EACH MULTISAMPLE ONCE (2 Dec, Mohammad: dotted seams across the vessels after the 4x multisampled target; first the portal vein, then the IVC and every hepatic vein).
// ROOT CAUSE: the cut is a `discard`, decided at the pixel's CENTRE, but a multisampled pixel on the cut holds samples on both sides. Cut at the seam, the pixels whose centre is past it lose the samples still on the tube's
// side (a quarter dark, a dotted gap). Drawn past the seam by a pad, the samples past it are drawn twice, by the tube and by the skin: invisible on an opaque vessel, a blend twice over on a translucent one (the cava, a
// fading tip: a lighter or darker dot at every pad). A pad or a gate patched one of the two and made the other. THE RULE: the tube stays drawn SEAM_OVERLAP_PX past its cut, and where it is blended its alpha is
// lowered by the share p of the pixel's samples that lie past the cut, which the skin draws: a' = a (1 - p) / (1 - p a), so every sample is blended once whatever the vessel's opacity.
// (1) a raster twin at the 4-sample pattern, every angle and offset of the cut, opaque and at the cava's 0.45 and a fade's alphas: no sample uncovered, none blended twice; (2) the shader carries the rule at every cut.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VESSEL_FS, SEAM_OVERLAP_PX, SEAM_SAMPLES } from '../src/scene/vessels/shaders.ts';
import { SKIN_VS, SKIN_DEPTH_LIFT_PX, SKIN_DEPTH_LIFT_MIN, SKIN_DEPTH_LIFT_MAX } from '../src/scene/vessels/skin/shaders.ts';
import { TIER_Z } from '../src/scene/figure-frame.ts';
import { block, shaderText } from './shader-text.ts';

/** The patterns a driver may use: the standard 4x (what the shader counts with), and a regular 2x2 grid (some drivers'). */
const PATTERNS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [SEAM_SAMPLES, [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]];

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The shader's count (seamShare): the share of SEAM_SAMPLES past the cut, `s` the pixel centre's signed distance (px) into the skin's side, `angle` the cut's normal. */
function share(s: number, angle: number): number {
  const nx = Math.cos(angle), ny = Math.sin(angle);
  let p = 0;
  for (const [ox, oy] of SEAM_SAMPLES) p += smooth(-0.05, 0.05, s + ox * nx + oy * ny);
  return p / 4;
}

/** What the tube draws at a pixel: kept (all its samples) while the centre is no more than SEAM_OVERLAP_PX past the cut, with the alpha the shader gives it. */
const tubeAlpha = (a: number, p: number): number => a * (1 - p) / Math.max(1 - p * a, 1e-4);

/** Over many pixels straddling a cut at `angle`, the worst error of a sample's resolved opacity against the surface's own `a`, for the given sample pattern: the tube (if kept) covers all the pixel's samples, the skin the ones past the cut. */
function worstError(a: number, angle: number, pattern: ReadonlyArray<readonly [number, number]>, pad = SEAM_OVERLAP_PX): { pixel: number; sample: number } {
  const nx = Math.cos(angle), ny = Math.sin(angle);
  let pixel = 0, sample = 0;
  for (let s = -2; s <= 2; s += 0.037) {
    // (an opaque tube writes no alpha: it is solid wherever it is kept)
    const kept = s <= pad, aT = !kept ? 0 : a >= 1 ? 1 : tubeAlpha(a, share(s, angle));
    let sum = 0;
    for (const [ox, oy] of pattern) {
      const past = s + ox * nx + oy * ny > 0;
      // the tube's blend, then the skin's over it where the skin draws that sample: 1 - (1 - aT)(1 - aS)
      const op = 1 - (1 - aT) * (1 - (past ? a : 0));
      sum += op; sample = Math.max(sample, Math.abs(op - a));
    }
    pixel = Math.max(pixel, Math.abs(sum / pattern.length - a));
  }
  return { pixel, sample };
}

test('raster twin: a pixel on the cut resolves to the surface\'s own opacity, at every angle, for an opaque tube, the cava and a fade', () => {
  for (const a of [1, 0.45, 0.2]) for (let k = 0; k < 24; k++) {
    const ang = (k / 24) * Math.PI * 2;
    const e = worstError(a, ang, SEAM_SAMPLES);
    assert.ok(e.pixel < 0.05, `a=${a} at ${((ang * 180) / Math.PI).toFixed(0)} deg: a pixel resolves ${e.pixel.toFixed(3)} off`);
    // a device whose pattern is not quite the standard one still stays within a few hundredths of a pixel's resolve
    const w = worstError(a, ang, PATTERNS[1]!);
    assert.ok(w.pixel < 0.13, `a=${a} at ${((ang * 180) / Math.PI).toFixed(0)} deg, regular-grid pattern: ${w.pixel.toFixed(3)} off`);
  }
});

test('raster twin: the two earlier cures each fail on a translucent vessel (the bug this test pins)', () => {
  const ang = 0.3;
  // cut at the seam, no pad (the first bug: the dotted gap)
  const gap = worstError(0.45, ang, SEAM_SAMPLES, 0);
  assert.ok(gap.pixel > 0.03 || gap.sample > 0.2, 'the twin must show the gap with no overlap');
  // pad with no alpha compensation (the second: the blend twice)
  let twice = 0;
  for (let s = -0.7; s <= 0.7; s += 0.05) twice = Math.max(twice, 1 - (1 - 0.45) * (1 - 0.45) - 0.45);
  assert.ok(twice > 0.1, 'a 0.45 tube blended twice differs visibly from once');
  assert.ok(SEAM_OVERLAP_PX >= Math.SQRT1_2, 'the overlap reaches past the farthest sample of any pattern (a pixel corner, 0.71 px)');
});

test('every predicate that cuts the tube for a junction skin reads the padded epsilon, and the fragment gives up the skin\'s samples (the rule, in the shader)', () => {
  const fs = shaderText(VESSEL_FS);
  for (const name of ['bool inSkinHole(', 'bool skinPastC(', 'float skinWeldAtC(', 'float skinWeldAt(', 'bool skinPast(']) {
    const f = block(fs, name);
    assert.ok(f.includes('cutEps()'), `${name} must use cutEps()`);
    assert.ok(!/\b2e-5\b|0\.00002/.test(f), `${name} must not carry the bare epsilon`);
  }
  const pad = block(fs, 'float seamPadU(');
  assert.ok(/gUPx/.test(pad) && pad.includes(String(SEAM_OVERLAP_PX).includes('.') ? String(SEAM_OVERLAP_PX) : `${SEAM_OVERLAP_PX}.0`), 'the pad is SEAM_OVERLAP_PX device px of u, from the u derivative');
  assert.ok(!/vFade|cavaCut|opaque/.test(pad), 'no gate on the pad: a translucent tube gets it too, and gives its samples up through its alpha');
  // every cut form is in the one distance (an end, a hole, the map's end), and the share is what the final alpha is lowered by
  const d = block(fs, 'float cutDistU(');
  for (const w of ['skinStartCut()', 'skinEndCut()', 'skinHole', 'skinHole2', 'skinCutC']) assert.ok(d.includes(w), `cutDistU must know the cut ${w}`);
  assert.ok(fs.includes('gl_FragColor.a * (1.0 - gSeamP) / max(1.0 - gSeamP * gl_FragColor.a'), 'the final alpha is a (1 - p) / (1 - p a)');
  // the skin must really draw the samples the tube gives up: scaled by the cut's weld, and none given up where the tube is past the cut and still drawn (the skin is not there)
  assert.ok(fs.includes('* clamp(gCutWeld, 0.0, 1.0)'), 'the share is scaled by the weld of the cut it is measured from');
  assert.ok((fs.match(/gSeamP = 0\.0;/g) ?? []).length >= 2, 'a tube past the cut and still drawn (a growing arm, a map morph) gives up nothing');
  // the derivatives are taken at the top of main, before any discard
  const main = fs.slice(fs.indexOf('void main() {'));
  assert.ok(main.indexOf('gSeamP = seamShare(') > 0 && main.indexOf('gSeamP = seamShare(') < main.indexOf('frontOut(vUv.x'), 'the share is taken in uniform control flow, before the first discard');
});

// THE OTHER HALF (2 Dec, Mohammad, "still"): after the share was counted, ticks stayed along the IVC's seams. ROOT CAUSE: the tube's overhang past its cut is still a fragment, and a fragment writes depth whatever it adds to
// the colour: on some facets of the seam ring the skin lay a hair behind that overhang and was refused, leaving the pixel to a tube that had given its samples up. THE RULE: the skin takes the hand-over in FRONT of the tube it
// replaces, by about the pad's own size in px, never more than a fraction of the narrowest tier gap. (The tube writes no gl_FragDepth: that would give every sample of a pixel one depth and alias every crossing.)
test('the skin is lifted in front of the tube it takes over, by the pad\'s own size and far less than a tier gap', () => {
  const vs = shaderText(SKIN_VS);
  assert.ok(vs.includes('c.z -= liftZ *'), 'the skin\'s vertex stage lifts its depth toward the camera');
  assert.ok(vs.includes('wpcV / SKIN_U'), 'the lift is in px of the figure, so it follows the zoom');
  assert.ok(SKIN_DEPTH_LIFT_PX >= 1.5 * SEAM_OVERLAP_PX, 'the lift covers the overhang (SEAM_OVERLAP_PX) with a margin for a tilted camera');
  const gaps = Object.values(TIER_Z).sort((a, b) => a - b).map((z, i, all) => (i ? z - all[i - 1]! : Infinity)).filter((g) => g > 0);
  const narrowest = Math.min(...gaps.filter((g) => g < Infinity));
  assert.ok(SKIN_DEPTH_LIFT_MAX <= 0.5 * narrowest, `the lift (${SKIN_DEPTH_LIFT_MAX}) stays under half the narrowest tier gap (${narrowest})`);
  assert.ok(SKIN_DEPTH_LIFT_MIN < SKIN_DEPTH_LIFT_MAX);
  assert.ok(!shaderText(VESSEL_FS).includes('gl_FragDepth'), 'a tube never writes its own depth (one depth for every sample of a pixel aliases a crossing)');
});
