// One table for a reading's name, scale and rating (3 Dec 2026, learner-language review: the slides, Tests and the charts each kept a copy, and a falling blood pressure read Falling on a slide and Normal in Tests).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as one from '../src/ui/deck/from2d/table-marks.js';
import * as tests from '../src/ui/tests/copied/table-marks.copied.js';
import { TILE } from '../src/ui/charts/tiles.generated.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const walk = (d: string, out: string[] = []): string[] => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'engine') walk(p, out); } else out.push(p); } return out; };

test('Tests and the charts read the slides\' table, not a copy of it', () => {
  assert.equal(tests.RATE, one.RATE); assert.equal(tests.SCALE, one.SCALE); assert.equal(tests.TILE, one.TILE);
  assert.equal(TILE, one.TILE as unknown);
});

test('no second file defines a reading table', () => {
  const homes = walk(join(ROOT, 'src')).filter((f) => /\.(js|ts)$/.test(f) && /export const (RATE|SCALE)\b/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(homes.map((f) => f.slice(ROOT.length)), ['src/ui/deck/from2d/table-marks.js']);
});

test('a falling blood pressure rates the same on every surface: Falling under 80 when it fell 5 or more, Low under the kidney cut, Normal otherwise', () => {
  const R = one.RATE as unknown as Record<string, (v: number, f: object) => readonly [string, string]>;
  assert.equal(R.map!(75, { sbp: 110, mapFrom: 85 })[1], 'Falling');
  assert.equal(R.map!(75, { sbp: 110, mapFrom: 78 })[1], 'Normal');
  assert.equal(R.map!(75, { sbp: 110 })[1], 'Normal');
  assert.equal(R.map!(60, { sbp: 100, mapFrom: 90 })[1], 'Low');
});

test('Tests hands the rating the pinned moment, so it says Falling too', async () => {
  const { vitalRateOpts } = await import('../src/ui/tests/readouts-model.ts');
  const def = { id: 'map', s: () => 1, d: 0, v: (m: { map: number }) => m.map };
  assert.deepEqual(vitalRateOpts(def as never, 110, { map: 88 } as never), { sbp: 110, mapFrom: 88 });
  assert.deepEqual(vitalRateOpts(def as never, 110, null), { sbp: 110 });
});
