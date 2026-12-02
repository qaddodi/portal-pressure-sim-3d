// The scope's rim (owner, 2 Dec 2026: "the outer rim of the render seems glitched, like the border is intermittent"). The field's shader was cut at 1.02 of its radius, past the bezel ring's outer edge
// on a large scope, so a thin hard-edged band of pink showed outside the ring and came and went along it. Root cause: three drawers (the field's cut, the clip, the ring) each kept their own circle.
// The rule: one circle (scope-geometry.ts); the field is cut on the ring's centre line, inside the ring's body at every size and pixel ratio, in every look; nothing is drawn past the ring's hairline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scopeCircle, fieldAgainstRing, FIELD_CUT, BEZEL_INSET } from '../src/ui/tests/endo/scope-geometry.ts';
import { endoShaderSource } from '../src/ui/tests/endo/endo-under.ts';
import { scopeFrame } from '../src/ui/tests/endo/frame.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SIZES = [70, 100, 150, 220, 300, 390, 480, 520, 640, 800, 1024];
const RATIOS = [1, 1.25, 1.5, 2, 3];

test('the field is cut under the ring, never past it: every size, every pixel ratio, light and dark', () => {
  assert.ok(FIELD_CUT <= 1, 'the cut is the ring\'s centre line at most');
  for (const size of SIZES) for (const k of RATIOS) for (const dark of [false, true]) {
    const pw = Math.round(size * k), g = fieldAgainstRing(pw, size, dark);
    assert.ok(g.cutMax <= g.ringOuter, `${size}px @${k}x ${dark ? 'dark' : 'light'}: the field (${g.cutMax.toFixed(2)}) stands past the ring's outer edge (${g.ringOuter.toFixed(2)})`);
    assert.ok(g.cutMin >= g.ringInner, `${size}px @${k}x ${dark ? 'dark' : 'light'}: the field (${g.cutMin.toFixed(2)}) stops short of the ring's inner edge (${g.ringInner.toFixed(2)}): a gap`);
  }
});

test('the old cut (1.02) stood past the ring on a large scope: the rule would have caught it', () => {
  const size = 480, k = 2, pw = size * k, g = fieldAgainstRing(pw, size, true), side = pw - 8 * k;
  assert.ok(1.02 * side / 2 > g.ringOuter, 'at 480 px a 2 % overshoot is wider than the ring\'s half');
});

test('the shader is cut at the shared constant, with no second number of its own', () => {
  const fs = endoShaderSource();
  assert.match(fs, new RegExp(`if \\(rho > ${FIELD_CUT.toFixed(3)}\\)`));
  assert.ok(!/1\.02/.test(fs), 'no leftover 1.02 cut');
  const copied = read('src/ui/tests/copied/endo-shader.copied.js');
  assert.ok(!/rho > 1\.02/.test(copied));
});

test('the clip, the ring and the hairline are the one circle, and nothing is drawn past the box', () => {
  for (const size of SIZES) for (const dark of [false, true]) {
    const c = scopeCircle(size, dark);
    assert.equal(c.R, size / 2 - BEZEL_INSET);
    assert.ok(c.reach <= size / 2, `${size}px: the ring${dark ? ' and its hairline' : ''} fit the box`);
    const pal = { dark, tok: () => [0.3, 0.3, 0.3, 1] } as never;
    const f = scopeFrame({ field: {} as never, over: { balloon: 0, jet: 0, pool: 0, seconds: 0, tearGrow: 0 } }, size, pal);
    const clip = f.shapes.find((s) => s.k === 'clip') as { x: number; w: number; r: number };
    const rings = f.shapes.filter((s) => s.k === 'circle' && (s as { pen?: unknown }).pen) as { cx: number; cy: number; r: number; pen: { w: number } }[];
    assert.equal(clip.r, c.R, 'the clip is the lumen\'s circle');
    assert.equal(clip.x, c.cx - c.R);
    assert.equal(rings[0]!.r, c.R, 'the ring is centred on it');
    assert.equal(rings[0]!.pen.w, c.ringW);
    assert.equal(rings.length, dark ? 2 : 1);
    if (dark) assert.ok(rings[1]!.r + rings[1]!.pen.w / 2 <= c.reach + 1e-9 && rings[1]!.r - rings[1]!.pen.w / 2 >= c.outer - 1e-9, 'the hairline lies just outside the ring');
  }
});

test('no scope drawer keeps a circle of its own', () => {
  for (const f of ['src/ui/tests/endo/frame.ts', 'src/ui/tests/endo/endo-under.ts']) {
    const src = read(f);
    assert.ok(!/size \/ 2 - 4/.test(src) && !/round\(4 \* k\)/.test(src) && !/8 \* k/.test(src), `${f} takes the circle from scope-geometry.ts`);
  }
});
