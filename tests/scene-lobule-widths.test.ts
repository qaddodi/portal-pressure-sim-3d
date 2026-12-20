// The lobule's vessel widths (visual review, 19 Nov: the sinusoids were 1.5 to 1.9 times too wide, the cords of cells between them slivers). The numbers are recorded here as this app's own baseline
// (the original app is retired); the shading's three tones and line are held in scene-lobule-shading.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule, RS0, SIN_NARROW } from '../src/scene/lobule/geometry.ts';
import { AN_K, DISC_R, DUCT_R, IN_R, LT_R, RS_N, TW_R, inletRadius, sinRadius, twigR } from '../src/scene/lobule/widths.ts';
import { flareAt, sinK } from '../src/scene/lobule/kit/lobule-mouths.generated.js';
import { LOBULE_R } from '../src/scene/lobule/shots.ts';

test('a healthy sinusoid is the original\'s: rs0 = 0.0085 of the lobule radius, drawn at SIN_NARROW (0.75) of it, widening 1 to 1.3 toward the vein', () => {
  assert.equal(RS0, 0.0085);
  assert.equal(SIN_NARROW, 0.75);
  assert.equal(buildLobule().rs0, 0.0085);
  assert.ok(Math.abs(RS_N - 0.0085 * 0.75) < 1e-12);
  assert.ok(Math.abs(sinRadius('s0', 1) - RS_N) < 1e-4, 'portal end: the plain width');
  assert.ok(Math.abs(sinRadius('s1', 0.07) - RS_N * 1.3) < 1e-9, 'at the vein: 1.3 times');
  assert.ok(sinRadius('s2', 0.07) > sinRadius('s1', 0.07), 'a generation-2 sinusoid opens like a trumpet into the vein');
  assert.ok(Math.abs(sinRadius('an', 0.5) - RS_N * 0.68) < 1e-12);
  // and never the old 0.0095 R (1.5 times the original at the portal end)
  assert.ok(sinRadius('s0', 1) * LOBULE_R < 0.0095 * LOBULE_R * 0.7);
});

test('the end-on vessels, inlets, twig and lymphatic are the original\'s radii', () => {
  assert.deepEqual({ ...DISC_R }, { pv: 0.042, cv: 0.07, ha: 0.0115, bd: 0.0145, lv: 0.016 });
  assert.deepEqual([...IN_R], [0.015, 0.009]);
  assert.equal(LT_R, 0.0075);
  assert.equal(DUCT_R, RS0 * 0.31, 'the lymph tube is a thin ductule (Mohammad 20 Nov 2026: thin, a fixed small width), about 0.0026');
  assert.equal(AN_K, 0.68);
  assert.deepEqual({ ...TW_R }, { base: 0.0026, leave: 0.62, join: 0.55 });
  assert.ok(Math.abs(inletRadius(0, 40, 0) - 0.015 * flareAt(-0.042, 0.015)) < 1e-12);
  assert.ok(inletRadius(39, 40, 0.5) < 0.0091, 'a long way out the inlet has tapered to 0.009');
  assert.ok(twigR(0, RS_N) > twigR(0.5, RS_N) && twigR(1, RS_N) > twigR(0.5, RS_N), 'the twig leaves wide, thins to its thread and opens into its sinusoid');
});
