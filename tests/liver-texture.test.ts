// The cirrhotic liver's surface (liver-texture.ts): cel15, the one look since the rejected ones and their `?liver` flag were deleted (4 Dec 2026, UI review F-18).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bake, surfaceAt, noduleBumpAt, domeAt, TEX_PH, TEX_PW } from '../src/scene/organs/liver-texture.ts';
import { organColour, LIVER_TOKENS, PLAIN, rgbOf } from '../src/scene/organs/organ-look.ts';

test('the cirrhotic surface is bounded, has no wall or line, and round domes that reach their height', () => {
  let sep = 0, domeMax = 0;
  for (let y = 200; y < 480; y += 3) for (let x = 330; x < 880; x += 3) {
    const s = surfaceAt(x, y);
    for (const v of [s.sep, s.dome, s.tone]) assert.ok(v >= 0 && v <= 1, `${v}`);
    assert.ok(s.light >= -1 && s.light <= 1);
    sep += s.sep; domeMax = Math.max(domeMax, s.dome);
  }
  assert.equal(sep, 0);
  assert.ok(domeMax > 0.95);
  assert.ok(noduleBumpAt(500, 300) >= 0 && domeAt(500, 300) >= 0);
});
test('it is not a grid: the nodules of two rows do not line up', () => {
  const tops = (y: number) => { const r: number[] = []; for (let x = 330; x < 880; x++) r.push(surfaceAt(x, y).dome); return r.map((v, i) => (v > 0.5 && (r[i - 1] ?? 0) <= 0.5 ? i : -1)).filter((i) => i >= 0); };
  assert.notDeepEqual(tops(300).slice(0, 6).map((v) => v % 40), tops(323).slice(0, 6).map((v) => v % 40));
});
test('bake fills the whole texture with the dome light', () => {
  const t = bake();
  assert.equal(t.length, TEX_PW * TEX_PH, 'one channel, the light (the septum and tone are constants in the shader, 10 Dec)');
  let lo = 255, hi = 0; for (let i = 0; i < t.length; i += 31) { lo = Math.min(lo, t[i]!); hi = Math.max(hi, t[i]!); }
  assert.ok(hi - lo > 100, `the light spans the bands (${lo}..${hi})`);
});
test('the rejected liver looks are gone: one look, no flag to reach another', async () => {
  const T = await import('../src/scene/organs/liver-texture.ts');
  const { FLAGS } = await import('../src/ui/debug/flags.ts');
  for (const k of ['CELS', 'DEFAULT_CEL', 'fieldSurface', 'softField', 'celSurface']) assert.equal(k in T, false, `liver-texture.ts still exports ${k}`);
  assert.equal(T.celLook(), T.CEL, 'every reader gets the one look');
  assert.equal(T.CEL.colour, '#B07A45');
  assert.equal(FLAGS.some((f) => f.id === 'liver'), false, 'no ?liver flag to reach a rejected look');
});
test('a fully congested liver takes the original dusk (0.44 of the maroon in Light), never more', () => {
  const base = rgbOf('#B07868'), k = { plate: rgbOf('#F0EBE0'), dark: false, bleed: rgbOf('#8E1A20'), bg: rgbOf('#F0EBE0') };
  const full = organColour(base, { ...PLAIN, congestion: 1.6 }, k), half = organColour(base, { ...PLAIN, congestion: 0.5 }, k);
  const t = LIVER_TOKENS.light, want = base.map((b, i) => b + (t.cong[i]! - b) * t.congA);
  full.forEach((v, i) => assert.ok(Math.abs(v - want[i]!) < 1e-9, `channel ${i}`));
  assert.deepEqual(full, half.map((_, i) => full[i]!));
});
