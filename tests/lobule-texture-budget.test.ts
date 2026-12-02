// GFX-04 (graphics review, 2 Dec 2026): the Lobule's textures counted per view from the constants the code allocates with, against the repo's own 32 MB budget (64 MB while a crossfade runs).
// The budget is the goal; the ceiling is what the Lobule holds today and only goes down (the strands' raster goes when the septa and fibres become distance fields, GFX-03). Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUDGET_BYTES, CEILING_BYTES, LOBULE_TEXTURES, LOBULE_TEXTURES_BEFORE, MB, VIEWS, lobuleBytes, textureBytes, type LobuleView } from '../src/scene/lobule/texture-budget.ts';

const mb = (b: number): string => (b / MB).toFixed(1);
const src = (p: string): string => readFileSync(p, 'utf8');

test('the review\'s arithmetic: a 2048 plate with mips is 22.4 MB, the strands 44.7, the times 16.8', () => {
  const by = (n: string) => LOBULE_TEXTURES.find((t) => t.name === n)!;
  assert.ok(Math.abs(textureBytes(by('plate')) / MB - 22.4) < 0.05);
  assert.ok(Math.abs(textureBytes(by('strands (look and stain halves)')) / MB - 44.7) < 0.05);
  assert.ok(Math.abs(textureBytes(by('strand arrival times')) / MB - 16.8) < 0.05);
});

test('GPU memory of the Lobule per view, before (80f6f6d8) and now', () => {
  const rows = VIEWS.map((v) => `${v}: ${mb(lobuleBytes(v, LOBULE_TEXTURES_BEFORE, true))} -> ${mb(lobuleBytes(v))} MB (budget ${mb(BUDGET_BYTES[v])})`);
  console.log(`# lobule textures, before -> now: ${rows.join('; ')}`);
  assert.ok(lobuleBytes('fit', LOBULE_TEXTURES_BEFORE, true) > 160 * MB, 'the before is the review\'s ~190 MB class');
  assert.ok(lobuleBytes('fit') < lobuleBytes('fit', LOBULE_TEXTURES_BEFORE, true) - 80 * MB, 'the dead collagen layer and the kept spare are gone');
});

test('no view holds more than its ceiling (the ceiling only goes down)', () => {
  for (const v of VIEWS) assert.ok(lobuleBytes(v) <= CEILING_BYTES[v], `${v}: ${mb(lobuleBytes(v))} MB over ${mb(CEILING_BYTES[v])}`);
  // (the ceiling is tight: within 2 MB of what is held, so a drop is noticed and the ceiling is lowered with it)
  for (const v of VIEWS) assert.ok(CEILING_BYTES[v] - lobuleBytes(v) < 2 * MB, `${v}: lower the ceiling to ${mb(lobuleBytes(v))}`);
  assert.equal(lobuleBytes('away'), 0, 'nothing of the Lobule\'s rasters stays once the camera has left it');
});

test('the budget: 32 MB in every view, 64 MB while a crossfade runs', { todo: 'met when the strands are distance fields (GFX-03a)' }, () => {
  for (const v of VIEWS as readonly LobuleView[]) assert.ok(lobuleBytes(v) <= BUDGET_BYTES[v], `${v}: ${mb(lobuleBytes(v))} MB over the budget ${mb(BUDGET_BYTES[v])}`);
});

test('the table is the code: formats, mips, the twins and the release', () => {
  const l3 = src('src/scene/micro3d/lobule3d.ts'), wk = src('src/scene/lobule/plate-worker.ts');
  // the collagen atlas and its times are not made: the strands replaced them (uStrK was always 1)
  assert.doesNotMatch(l3, /CollagenAtlas|installTau|bakedTauUrl|paintCollagenWorld/);
  assert.doesNotMatch(wk, /paintCollagenWorld|collagenTau|readBakedTau/);
  // the strands keep their mips (they are shown far smaller than they are painted), the times and the windows' strands have none
  assert.match(l3, /private newPlateTexture\(\)[\s\S]{0,200}generateMipmaps = true/);
  assert.match(l3, /installStrandTimes[\s\S]{0,400}generateMipmaps = false/);
  // a spare plate exists only while a plate crosses in: made when it arrives, let go when it has crossed
  assert.match(l3, /const t = this\.texSpare = this\.newPlateTexture\(\)/);
  assert.match(l3, /this\.texSpare = null;\s*\n\s*this\.marksMat\.uniforms\.mapB!\.value = this\.blankColl;[\s\S]{0,200}this\.letGo\(was\)/);
  // the rasters go once the Lobule has been out of sight (a timer: a still view has no frames), and the worker makes them again
  assert.match(l3, /clock\.after\(\(\) => \{ this\.awayTimer = null; this\.releaseRasters\(\); \}, LOBULE_RELEASE_MS/);
  assert.match(l3, /if \(this\.awayTimer\) \{ clock\.cancel\(this\.awayTimer\); this\.awayTimer = null; \}/);
});
