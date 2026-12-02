// THE TUBE'S CUT AT A JUNCTION SKIN HAS AN OVERLAP (2 Dec, Mohammad: thin dark dashes across the vessels at every joint after the 4x multisampled target).
// ROOT CAUSE: the cut is a `discard`, and a discard drops the whole fragment, decided at the pixel's CENTRE. With one sample a pixel that the cut passes through is either the tube's or the skin's, whole; with four, a pixel whose centre
// is past the cut drops the tube's fragment for all four samples, including the ones still on the tube's side, and the skin (which starts exactly at the seam ring) does not cover them: they show what is behind, and the resolve is a
// pixel a quarter dark. THE RULE: wherever one surface hands over to another by a per-fragment discard, the surface that is cut stays drawn past the cut by more than any sample lies from its pixel's centre.
// (1) a raster twin of the rule at the 4-sample pattern, at every angle and offset of the cut; (2) every predicate that cuts the tube for a skin reads the one padded epsilon, none the bare one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VESSEL_FS, SEAM_OVERLAP_PX } from '../src/scene/vessels/shaders.ts';
import { block, shaderText } from './shader-text.ts';

/** The rotated-grid 4x pattern's sample offsets from a pixel's centre (px); WebGL's is the driver's own, so the twin tries the widest one a driver may use (the corners of the pixel, 0.71 px from the centre). */
const PATTERNS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-0.125, -0.375], [0.375, -0.125], [-0.375, 0.125], [0.125, 0.375]],
  [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
];

/** The share of samples (over many pixels straddling a cut at `angle`) that nothing covers: the tube's fragment is kept where its pixel's centre lies before the cut plus `pad`, the skin covers what lies past the cut. */
function uncovered(pad: number, angle: number): number {
  const dx = Math.cos(angle), dy = Math.sin(angle);   // along the vessel; the cut is the line s = 0, s the distance along it
  let lost = 0, total = 0;
  for (let ix = -6; ix <= 6; ix++) for (let iy = -6; iy <= 6; iy++) for (const jx of [0, 0.37]) for (const jy of [0, 0.61]) {
    const cx = ix + jx, cy = iy + jy, centreS = cx * dx + cy * dy;
    for (const pat of PATTERNS) for (const [ox, oy] of pat) {
      const s = (cx + ox) * dx + (cy + oy) * dy;
      // a sample before the cut belongs to the tube (its mesh covers it), and shows only if the pixel's fragment was kept; a sample past the cut belongs to the skin
      total++;
      if (s < 0 && !(centreS < pad)) lost++;
    }
  }
  return lost / total;
}

test('raster twin: with no overlap a multisampled pixel on the cut loses samples; with SEAM_OVERLAP_PX it never does, at any angle of the cut', () => {
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI;
    assert.equal(uncovered(SEAM_OVERLAP_PX, a), 0, `a sample was left uncovered at ${((a * 180) / Math.PI).toFixed(0)} degrees`);
  }
  assert.ok(uncovered(0, 0.3) > 0, 'the twin must show the defect without the overlap (else it proves nothing)');
  assert.ok(SEAM_OVERLAP_PX >= Math.SQRT1_2, 'the overlap must reach past the farthest sample of any pattern (a pixel corner, 0.71 px)');
});

test('every predicate that cuts the tube for a junction skin reads the padded epsilon, none the bare one', () => {
  const fs = shaderText(VESSEL_FS);
  for (const name of ['bool inSkinHole(', 'bool skinPastC(', 'float skinWeldAtC(', 'float skinWeldAt(', 'bool skinPast(']) {
    const f = block(fs, name);
    assert.ok(f.includes('cutEps()'), `${name} must use cutEps()`);
    assert.ok(!/\b2e-5\b|0\.00002/.test(f), `${name} must not carry the bare epsilon`);
  }
  const pad = block(fs, 'float seamPadU(');
  assert.ok(pad.includes(String(SEAM_OVERLAP_PX)) || /1\.5/.test(pad), 'seamPadU must be built from SEAM_OVERLAP_PX');
  assert.ok(pad.includes('dpr'), 'the overlap is in device px: seamPadU must divide by the pixel ratio');
});

/** A translucent tube blends over what is behind it: where the overlap draws the tube AND the skin on the same sample, the sample gets the tube's alpha twice (1 - (1-a)^2), a darker line of `overlapWidth` px across it. */
function doubleBlend(alpha: number): number {
  return 1 - (1 - alpha) * (1 - alpha) - alpha;
}

test('a translucent tube (the cava, a fading vein) gets no overlap: drawn twice it would show a darker line across it at every seam', () => {
  assert.ok(doubleBlend(0.45) > 0.1, 'the twin: a 0.45 alpha tube drawn twice differs visibly from drawn once');
  const pad = block(shaderText(VESSEL_FS), 'float seamPadU(');
  assert.ok(pad.includes('vFade'), 'seamPadU must switch off with the tube fading (vFade)');
  assert.ok(pad.includes('cavaCut'), 'seamPadU must switch off for the translucent cava (cavaCut)');
});
