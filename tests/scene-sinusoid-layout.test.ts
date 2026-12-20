// The sinusoid's cells, pores, nuclei and canaliculi stand where the original puts them: the values below were read from the original file (sinusoid-gl.js) at b3058ef3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEED, UM, canaliculusAt, cellEdge, cellOf, edgeAt, h1, nucAt, poreAt, poreOpenness } from '../src/scene/sinusoid/layout.ts';
import { createGeom } from '../src/scene/sinusoid/traffic.js';

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('the shared hash and the placements equal the original\'s', () => {
  close(h1(0, 29), 0.6422045826911926); close(h1(5, 71), 0.5854834318161011); close(h1(17, 3), 0.9185378551483154);
  [0.9954320788383484, 27.02842628955841, 46.37658083438873, 70.41881895065308, 97.42042011022568].forEach((v, j) => close(cellEdge(j, SEED.plateUp), v));
  [-2.6489572933523506, 23.930288848978954, 46.568528994707705].forEach((v, j) => close(canaliculusAt(j, SEED.plateDn), v));
  close(nucAt(0, SEED.nucUp), 12.41739547252655); close(nucAt(1, SEED.nucDn), 54.75271391868591);
  const c = cellOf(1, SEED.plateUp);
  close(c.x0, 27.02842628955841); close(c.x1, 46.37658083438873); close(c.nu, 0.5722951889038086); close(c.nv, 0.5778601765632629); close(c.nr, 3.0512488543987275); assert.equal(c.bi, false);
});

test('a sieve plate is five evenly spaced pores that close from the ends in', () => {
  const pores = Array.from({ length: 15 }, (_, j) => poreAt(j, SEED.poreUp));
  assert.deepEqual(pores.map((p) => p?.x ?? null), [null, null, null, 3.5, 4.5, 5.5, 6.5, 7.5, null, null, null, null, null, 13.5, 14.5]);
  const [a, b, c] = [pores[3]!, pores[4]!, pores[5]!];
  close(c.th, 0.25101047158241274);
  assert.ok(c.th < b.th && b.th < a.th, 'the middle pore is the last to close');
  assert.equal(poreOpenness(0.3, 1), 1); assert.equal(poreOpenness(0.3, 0), 0);
});

test('cell borders are tilted and bent lines: neighbours share them, and they sit within the cell pitch', () => {
  for (let j = 0; j < 5; j++) for (const v of [0, UM.hep / 2, UM.hep]) {
    const x = edgeAt(j, SEED.plateUp, v), nx = edgeAt(j + 1, SEED.plateUp, v);
    assert.ok(nx - x > 10 && nx - x < 40, `cell ${j} at depth ${v} is ${(nx - x).toFixed(1)} µm wide`);
  }
});

test('the portal venule\'s inlet is the sinusoid\'s own vessel: its lumen narrows into the venule\'s, Disse takes up the difference, the plates never move', async () => {
  const { INLET, INLET_REST, inletGeom, venuleShare } = await import('../src/scene/sinusoid/inlet.ts');
  const S0 = { lum: 1, pinch: -0.3, col: 0 }, base = createGeom({ S: S0, geo: { xs: -10 }, UM });
  const off = inletGeom(base, { ...INLET_REST }), on = inletGeom(base, { inl: 1, inr: 0.45 });
  const wob = (x: number) => 0.15 * Math.sin(x * 0.11 + 1.3);
  for (let x = -200; x <= 60; x += 0.5) {
    assert.equal(off.halfW(x), base.halfW(x)); assert.equal(off.disseW(x), base.disseW(x));
    assert.ok(Math.abs(on.hepIn(x) - base.hepIn(x)) < 1e-9, `the plate's face stays at ${x}`);
    assert.ok(on.halfW(x) > 2 && on.disseW(x) > 1, `a lumen and a wall at ${x}`);
    if (x >= INLET.xJ) assert.equal(on.halfW(x), base.halfW(x), 'the sinusoid past the junction is its own');
  }
  assert.ok(Math.abs(on.halfW(-120) - INLET.patent - wob(-120)) < 1e-6, 'patent upstream');
  assert.ok(Math.abs(on.halfW(INLET.xN) - INLET.patent * 0.45 - wob(INLET.xN)) < 1e-6, 'narrowed to its share over the stenosis');
  // (no step anywhere along it: the lumen moves less than a tenth of a micrometre per 0.1 µm)
  for (let x = -200; x < 40; x += 0.1) assert.ok(Math.abs(on.halfW(x + 0.1) - on.halfW(x)) < 0.1, `a step at ${x}`);
  assert.ok(venuleShare(-100, { inl: 1 }) === 1 && venuleShare(INLET.xJ, { inl: 1 }) === 0 && venuleShare(-100, INLET_REST) === 0);
});

test('the stream speeds through the inlet\'s narrowing and is where it was outside it: nothing jumps where it can be seen', async () => {
  const { CATCH_UP, INLET, inletAlong } = await import('../src/scene/sinusoid/inlet.ts');
  const along = inletAlong({ inl: 1, inr: 0.45 });
  for (const s of [-300, -200, CATCH_UP[0] - 0.5, INLET.xJ + 1.5, 0, 150]) assert.ok(Math.abs(along(s) - s) < 1e-6, `${s} is where it was`);
  let prev = -Infinity;
  for (let s = -260; s < 0; s += 0.05) { const x = along(s); assert.ok(x > prev, `monotonic at ${s}`); prev = x; }
  // (at the throat the lumen is 0.45 of the venule's: the blood goes about 1 / 0.45 as fast there, and at the venule's own pace upstream of it)
  const pace = (x0: number) => { let lo = -400, hi = 200; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (along(m) < x0) lo = m; else hi = m; } return (along(lo + 0.05) - along(lo - 0.05)) / 0.1; };
  assert.ok(Math.abs(pace(INLET.xN) - 1 / 0.45) < 0.08, `throat pace ${pace(INLET.xN)}`);
  assert.ok(Math.abs(pace(-100) - 1) < 1e-3 && Math.abs(pace(-5) - 1) < 1e-3, 'the venule and the sinusoid at the stream\'s own pace');
  assert.equal(inletAlong({ inl: 0, inr: 1 })(-42), -42);
});
