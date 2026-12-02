// The stay record's tiers (src/ui/record): a bin made by cascading finer bins equals the bin made straight from the raw samples; a read never returns more bins than the window and the
// width asked for allow; every ring stays under its cap; six hours of samples fit under 9 MB; the slow measures kept are exactly the keys the Chart's day lanes read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StayRecord } from '../src/ui/record/record.ts';
import { TRACE_KEYS, SLOW_KEYS, RAW_CAP, T0_CAP, T1_CAP, T2_CAP } from '../src/ui/record/record.ts';
import { feedRun, DAY, DT } from './record-fixture.ts';
import { dayExtras } from '../src/ui/bigtime/day-keys.ts';
import { NODES } from '../src/engine/hales/portal/topology.js';
import type { TraceKey } from '../src/ui/record/types.ts';

const band = (rec: StayRecord, key: TraceKey, a: number, b: number, bin: number) => rec.band(key, a / DAY, b / DAY, bin / DAY);

test('a bin made by cascading equals the same bin made straight from raw (trough, peak, mean) at every tier', () => {
  const rec = new StayRecord(), keep = { ch: 'CONF', xs: [] as number[], vs: [] as number[] };
  feedRun(rec, 5000, 200, {}, keep);
  rec.endVisit();   // (seal what is filling)
  for (const [w, label] of [[0.1, '0.1 s'], [1, '1 s'], [60, '1 min']] as const) {
    const b = band(rec, 'CONF', 5000, 5200, w);
    assert.ok(b.n > 2, label);
    assert.ok(Math.abs(b.bin * DAY - w) < 1e-6, `${label}: a native bin of the tier, not a regrouped one (${b.bin * DAY})`);
    for (let i = 0; i < b.n; i++) {
      // (the tier's own grid: a sample belongs to bin floor(second / width), exactly as the record decides it)
      const ix = Math.round(b.x[i]! * DAY / w), vals: number[] = [];
      for (let q = 0; q < keep.xs.length; q++) if (Math.floor(keep.xs[q]! / w) === ix) vals.push(keep.vs[q]!);
      assert.ok(vals.length, `${label} bin ${i} has samples`);
      const lo = Math.min(...vals), hi = Math.max(...vals), mean = vals.reduce((a, c) => a + c, 0) / vals.length;
      // (a bin the visit cut across holds only part of its cell: the first and the last are checked for what they hold, never against a whole cell)
      const tol = 2e-4 * Math.max(1, Math.abs(hi));
      assert.ok(Math.abs(b.lo[i]! - lo) < tol, `${label} bin ${i}: trough ${b.lo[i]} vs ${lo}`);
      assert.ok(Math.abs(b.hi[i]! - hi) < tol, `${label} bin ${i}: peak ${b.hi[i]} vs ${hi}`);
      assert.ok(Math.abs(b.mean[i]! - mean) < tol, `${label} bin ${i}: mean ${b.mean[i]} vs ${mean}`);
    }
  }
});

test('raw samples come back as bins with the trough, the peak and the mean the same', () => {
  const rec = new StayRecord();
  feedRun(rec, 100, 20);
  const b = band(rec, 'whvp', 105, 108, 0.001);
  assert.ok(b.n > 600 && b.n < 800, `${b.n}`);
  for (let i = 0; i < b.n; i++) { assert.equal(b.lo[i], b.hi[i]); assert.equal(b.lo[i], b.mean[i]); }
  assert.ok(Math.abs(b.bin * DAY - DT) < 1e-9);
});

test('a read never returns more bins than (b - a) / maxBin + 2, for every key, window and width', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 600, { extras: true });
  feedRun(rec, 3 * DAY, 400, { day: 3, jump: true, extras: true });
  feedRun(rec, 40 * DAY, 100, { day: 40, jump: true });
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const windows: [number, number][] = [[0, 41 * DAY], [0, 700], [3 * DAY, 3 * DAY + 400], [3 * DAY + 100, 3 * DAY + 110], [200, 203], [10, 11], [0, 3 * DAY]];
  for (let i = 0; i < 40; i++) { const a = rnd() * 40 * DAY, w = 10 ** (rnd() * 6); windows.push([a, a + w]); }
  let checked = 0;
  for (const [a, b] of windows) for (const bin of [0.002, 0.004, 0.03, 0.1, 0.37, 1, 8, 60, 600, 3600]) for (const key of TRACE_KEYS) {
    const r = band(rec, key, a, b, bin);
    assert.ok(r.n <= (b - a) / bin + 2 + 1e-9, `${key} [${a}, ${b}] bin ${bin}: ${r.n} bins`);
    assert.equal(r.x.length, r.n);
    for (let q = 1; q < r.n; q++) assert.ok(r.x[q]! > r.x[q - 1]!, 'in order');
    checked++;
  }
  assert.ok(checked > 2000);
  // (and a window where nothing was kept is an empty read, not a throw)
  assert.equal(band(rec, 'CONF', 20 * DAY, 21 * DAY, 60).n, 0);
});

test('a window the finer tier has let go is read from the coarser one that still has it', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 3 * 3600);   // 3 h: the 0.1 s tier holds only the last 30 min
  const old = band(rec, 'CONF', 0, 600, 0.1);
  assert.ok(old.n > 5, 'the first ten minutes are there');
  assert.ok(old.bin * DAY >= 1 - 1e-9, `at the 1 s tier or coarser, not nothing: ${old.bin * DAY}`);
  const recent = band(rec, 'CONF', 3 * 3600 - 60, 3 * 3600, 0.1);
  assert.ok(Math.abs(recent.bin * DAY - 0.1) < 1e-6, 'the last minute is at 0.1 s');
});

test('every tier stays under its cap however long the run', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 2400);   // 40 min: past the 0.1 s tier's 30
  assert.equal(rec.raw.len, RAW_CAP, 'raw: 150 s');
  assert.ok(rec.t0.len <= T0_CAP && rec.t0.len > T0_CAP - 5, `0.1 s: ${rec.t0.len}`);
  assert.ok(rec.t1.len <= T1_CAP && rec.t1.len > 2300, `1 s: ${rec.t1.len}`);
  assert.ok(rec.t2.len <= T2_CAP && rec.t2.len >= 39, `1 min: ${rec.t2.len}`);
  const sp = rec.span()!;
  assert.ok(sp[0] < 1 / DAY && sp[1] > 2399 / DAY, 'the span is the whole run, held by the coarse tier');
});

test('six hours of samples hold under 9 MB, and so does every ring full', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 6 * 3600, { extras: true });
  assert.ok(rec.bytes < 9_000_000, `6 h: ${rec.bytes} bytes`);
  assert.ok(StayRecord.maxBytes < 9_000_000, `every ring full: ${StayRecord.maxBytes} bytes`);
  assert.ok(rec.t1.len >= T1_CAP - 1, 'the 1 s tier holds the six hours (the bin that is filling is not yet in the ring)');
  assert.equal(rec.visits().length, 1);
});

test('the slow measures kept at second resolution are exactly the keys the Chart reads from a day (day-keys.ts)', () => {
  const P = new Float32Array(NODES.length).fill(6);
  const metrics = {
    ascites: { volume: 1500 }, shuntFraction: 0.2, co: 5, ppg: 12, lsm: 9, ssm: 30, spleen: { length: 13, platelets: 90 }, portalIn: 1.1, liverPerfPct: 80, map: 80, rpp: 60, hr: 70,
    varix: { d: 4 }, heRisk: { index: 0.2 }, habr: 1,
  };
  const keys = Object.keys(dayExtras({ metrics, Pf: P })).sort();
  assert.deepEqual([...SLOW_KEYS].sort(), keys, 'a key the day lanes can draw is kept at second resolution, and no other');
});

test('the slow measures come back inside a visit as a series in stay days', () => {
  const rec = new StayRecord();
  feedRun(rec, 1000, 300, { extras: true });
  rec.endVisit();
  const s = rec.slow('hr', 1000 / DAY, 1300 / DAY, 1 / DAY)!;
  assert.ok(s && s.x.length > 250 && s.x.length <= 302, `${s?.x.length}`);
  assert.ok(s.y.every((v) => Math.abs(v - 70) < 1e-4));
  assert.ok(Math.abs(s.x[0]! * DAY - 1000) < 2 && Math.abs(s.x[s.x.length - 1]! * DAY - 1299) < 2);
  const coarse = rec.slow('asc', 1000 / DAY, 1300 / DAY, 60 / DAY)!;
  assert.ok(coarse.x.length <= 300 / 60 + 2, `${coarse.x.length}`);
  assert.equal(rec.slow('nope', 0, 1, 0.1), null);
  assert.equal(rec.slow('hr', 5, 6, 0.1), null, 'no data there: none, not zero');
});

test('the beats are the moments the heart phase wrapped, in stay days, for the window asked; the heart rate is the newest frame\'s', () => {
  const rec = new StayRecord();
  assert.equal(rec.hr(), null);
  feedRun(rec, 100, 20, { extras: true });
  const b = rec.beats(100 / DAY, 120 / DAY);
  assert.ok(b.length >= 23 && b.length <= 25, `${b.length} beats in 20 s at 1.2 a second`);
  for (let i = 1; i < b.length; i++) assert.ok(Math.abs((b[i]! - b[i - 1]!) * DAY - 1 / 1.2) < 0.01, 'a beat every 0.83 s');
  assert.equal(rec.beats(110 / DAY, 112 / DAY).length >= 2 && rec.beats(110 / DAY, 112 / DAY).length <= 3, true);
  assert.equal(rec.beats(0, 50 / DAY).length, 0);
  assert.equal(rec.hr(), 70);
  rec.restart(null, 9);
  assert.equal(rec.beats(0, 1).length, 0);
  assert.equal(rec.hr(), null);
});
