// Mohammad 30 Nov: "we're getting too quickly to the last stage of the fibrosis visuals and the slider after half of it does nothing" and "[the septa] are F3 and show up at 20%".
// Root cause: the zone sliders run linearly x1 to x80 but every visual read ln(resistance) (tract area 98 % of final at 10 % of the slider, the sinusoid's lining whole at 30 %), the tracts' painted area is whole by growth 0.65,
// and cirrhosis's septa were 75 % drawn at 20 %. The stage now follows the slider's position and the area, not the growth, is put on the slider. Judged on the painter's node twin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rasterCtx } from './helpers/raster-ctx.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { PLATE_BOX, PLATE_S, plateShape } from '../src/scene/lobule/plate.ts';
import { collagenInput, paintCollagenWorld } from '../src/scene/lobule/collagen-paint.ts';
import { collagenTau } from '../src/scene/lobule/collagen-tau.ts';
import { tractReveal } from './helpers/tract-front.ts';
import { SEPTA_AREA, TRACT_AREA, front, growGoal, septaGrowth, septaStrength } from '../src/scene/lobule/growth.ts';
import { cirrhosisStages, sliderStage } from '../src/scene/lobule/model.ts';
import { lookColours } from '../src/scene/lobule/lz-colours.ts';
import { useTokens } from '../src/scene/lobule/from2d/lobule-paint.generated.js';
import { DISC_R } from '../src/scene/lobule/widths.ts';

const net = buildLobule(), shape = { ...plateShape(net), cells: [] };
const look = 'dark' as never, L = lookColours(look);
useTokens((n: string, a?: number | string) => L.tk(n, a));
const N = 300, B = PLATE_BOX * PLATE_S, sc = N / (2 * B), cv = DISC_R.cv;
const tau = collagenTau(shape, cv * PLATE_S, N, B), tractAt = tractReveal(N, B);
const lT = (() => { const r = rasterCtx(N); paintCollagenWorld(r.ctx, N, sc, -B, -B, collagenInput(shape, cv, look), 'tracts'); return r; })();
const lS = (() => { const r = rasterCtx(N); paintCollagenWorld(r.ctx, N, sc, -B, -B, collagenInput(shape, cv, look), 'septa'); return r; })();
const tractArea = (p: number): number => { let t = 0; for (let i = 0; i < N * N; i++) t += lT.alpha[i]! * tractAt(i, p); return t; };
const septaArea = (p: number): number => { let s = 0; for (let i = 0; i < N * N; i++) s += lS.alpha[i]! * front(tau[4 * i]!, p) * septaStrength(p); return s; };

test('the measured area tables (growth.ts) are what the painters show, within 0.04', () => {
  const tFull = tractArea(1), sFull = septaArea(1);
  for (let k = 0; k <= 20; k += 2) {
    const p = k / 20;
    assert.ok(Math.abs(tractArea(p) / tFull - TRACT_AREA[k]!) <= 0.04, `tracts at p ${p}: ${(tractArea(p) / tFull).toFixed(3)} vs ${TRACT_AREA[k]}`);
    assert.ok(Math.abs(septaArea(p) / sFull - SEPTA_AREA[k]!) <= 0.04, `septa at p ${p}: ${(septaArea(p) / sFull).toFixed(3)} vs ${SEPTA_AREA[k]}`);
  }
  for (const T of [TRACT_AREA, SEPTA_AREA]) for (let k = 1; k < T.length; k++) assert.ok(T[k]! > T[k - 1]! || (k === 1 && T[0] === 0), 'strictly rising, so every stage has a growth');
});

test('Fibrosis · portal tract: its collagen area rises by at least 5 % of the final in every 10 % of the slider, and is whole at the top', () => {
  const full = tractArea(growGoal({ septU: 0, fibPre: 1, fibPost: 0 })[1]!);
  let last = 0; const row: string[] = [];
  for (let s = 10; s <= 100; s += 10) {
    const v = 1 + 79 * s / 100, a = tractArea(growGoal({ septU: 0, fibPre: sliderStage(v), fibPost: 0 })[1]!) / full;
    row.push(`${s}%:${(a * 100).toFixed(0)}`);
    assert.ok(a - last >= 0.05, `${s} %: area ${a.toFixed(3)} after ${last.toFixed(3)} (${row.join(' ')})`); last = a;
  }
  console.log(`# tract area % of final by slider %: ${row.join(' ')}`);
  assert.ok(last > 0.99);
  assert.ok(tractArea(growGoal({ septU: 0, fibPre: sliderStage(1 + 79 * 0.2), fibPost: 0 })[1]!) / full < 0.4, 'portal fibrosis is not F3 at 20 % (under 40 % of its final area)');
});

test('Fibrosis · central vein and sinusoids: the stage rises in every 10 % of the slider (no 10 % step under 0.05) and reaches 1 at the top', () => {
  for (let s = 10; s <= 100; s += 10) assert.ok(sliderStage(1 + 79 * s / 100) - sliderStage(1 + 79 * (s - 10) / 100) >= 0.05, `${s} %`);
  assert.equal(sliderStage(80), 1); assert.equal(sliderStage(1), 0);
});

test('Cirrhosis: the septa are a strand at 10 %, under a fifth of their area at 20 % (not F3), about a third at the compensated tick, whole at the decompensated tick; the tracts and vein stay under them', () => {
  const area = (c: number): number => septaArea(septaGrowth(cirrhosisStages(c).septU)) / septaArea(1);
  const row = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.85, 1].map((c) => `${Math.round(c * 100)}%:${(area(c) * 100).toFixed(0)}`);
  console.log(`# septa area % of final by cirrhosis %: ${row.join(' ')}`);
  assert.ok(area(0.1) < 0.1 && area(0.2) < 0.2, row.join(' '));
  assert.ok(Math.abs(area(0.4) - 0.32) < 0.06 && area(0.85) > 0.97, row.join(' '));
  let last = 0; for (let c = 0.05; c <= 0.851; c += 0.05) { const a = area(c); assert.ok(a > last, `rising at ${c}`); last = a; }
  for (const c of [0.2, 0.4, 0.6, 0.85, 1]) { const cs = cirrhosisStages(c), g = growGoal({ septU: cs.septU, fibPre: cs.pre, fibPost: cs.post }); assert.ok(g[0] > Math.max(g[1], g[2]) + 0.08, `septa lead at ${c}: ${g.map((x) => x.toFixed(2))}`); }
});

test('Cirrhosis alone at its end: tracts and vein are as they were (growth 0.12 and 0.11 after the septas yield), and the cells\' nodular layout still reads septU 0.55 to 0.85 (the presets stay nodular)', () => {
  const cs = cirrhosisStages(1), g = growGoal({ septU: cs.septU, fibPre: cs.pre, fibPost: cs.post });
  assert.ok(Math.abs(g[1]! - 0.12) < 0.02 && Math.abs(g[2]! - 0.11) < 0.02, g.join());
  assert.equal(cirrhosisStages(0.6).septU, (0.6 / 0.85) ** 0.7);
});
