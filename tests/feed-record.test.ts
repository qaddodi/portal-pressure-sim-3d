// The record the beat card and the vitals card read (feed.ts), and the shared readers moved out of the Over time pane (charts/trace-shared.ts): what the feed keeps, bins and finds as beats;
// a clock that was set; a time-lapse; the 150 s kept; the head's lag; the beats' own series; the freewheel. (Over time left the Tests card; the Chart's own tests are tests/bigtime*.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SampleFeed, record, CHANNELS, BIN_S, KEYS, headOf } from '../src/ui/tests/feed.ts';
import { hvpgWordOf, sevTok, seriesOf, TRACES, LAG_S } from '../src/ui/charts/trace-shared.ts';

/** A run of samples at 100 Hz from t0: a beat of 0.8 s, pressures round their levels. */
function run(t0: number, secs: number, hv = 11): Record<string, number[]> {
  const o: Record<string, number[]> = { t: [] }; for (const k of CHANNELS) o[k] = [];
  for (let i = 0; i < secs * 100; i++) {
    const t = t0 + i / 100, ph = (t / 0.8) % 1, b = Math.sin(2 * Math.PI * ph);
    o.t!.push(t); o.ph!.push(ph);
    const lv: Record<string, number> = { CONF: 18, whvp: 20, RHV: 20 - hv, RA: 4, IVCS: 5, VAR: 14, SV: 17, SMV: 15, hvpg: hv };
    for (const k of CHANNELS) if (k === 'ph') continue; else if (k in lv) o[k]!.push(lv[k]! + (k === 'hvpg' ? 0 : b));
    else o[k]!.push(0);
  }
  return o;
}
const filled = (secs = 130, hv = 11) => { const f = new SampleFeed(); f.adopt({ jump: false, samples: run(0, secs, hv) }); return f; };
const asRec = (f: SampleFeed) => ({ t: f.t, ch: f.ch, beats: f.beat.times });
const KEYS_FOR_TEST = [...KEYS];

test('the feed keeps what it is given, bins it by quarter seconds and finds the beats', () => {
  const f = filled(10);
  assert.equal(f.n, 1000);
  assert.equal(f.binT.length, 40);
  assert.equal(f.binT[1]! - f.binT[0]!, BIN_S);
  assert.ok(f.bin.CONF.hi[3]! > f.bin.CONF.lo[3]!, 'a bin keeps its trough and its peak');
  assert.ok(Math.abs(f.bin.hvpg.mean[3]! - 11) < 1e-9);
  assert.ok(f.beat.times.length >= 11 && f.beat.times.length <= 13, `${f.beat.times.length} beats in 10 s at 0.8 s`);
});

test('a clock that was set (a step back, a gap past half a second) moves the trace on from where it stood; a new patient starts the record again', () => {
  const f = filled(5);
  f.adopt({ jump: false, samples: run(5.01, 1) }); assert.equal(f.n, 600, 'the next frame joins');
  assert.equal(f.off, 0);
  f.adopt({ jump: false, samples: run(20, 1) });
  assert.equal(f.n, 700, 'a gap of 14 s is a clock that was set: the trace goes on, its time moved up to meet the record');
  assert.ok(Math.abs(f.off - (-14 + 0.01 + 0)) < 0.05, `the model's time plus ${f.off} is the trace's`);
  assert.ok(f.t.every((t, i) => i === 0 || t > f.t[i - 1]!), 'the record stays in time order');
  const last = f.last;
  f.adopt({ jump: false, samples: run(3, 1) });
  assert.equal(f.n, 800, 'going back is the same: the trace does not start over');
  assert.ok(f.t[700]! > last, 'and the new samples follow the old');
  f.adopt({ jump: true, samples: run(4, 1) }); assert.equal(f.n, 100, 'a jump (a new patient) starts again and takes the frame');
  assert.equal(f.binT.length, 4); assert.equal(f.off, 0);
});

test('a time-lapse sends no samples: the trace keeps what it had and the days are recorded', () => {
  const f = filled(5);
  f.adopt({ jump: false, clock: 'disease', day: 1, metrics: { hvpg: 11, pv: 18, whvp: 20, fhvp: 9, ra: 4, ivc: 5, sv: 17 }, samples: run(5.01, 1) });
  assert.equal(f.n, 500, 'a disease-clock frame adds no beat');
  assert.equal(f.days.length, 1);
});

test('the record keeps 150 s and no more', () => {
  const f = new SampleFeed();
  for (let t = 0; t < 400; t += 10) f.adopt({ jump: false, samples: run(t, 10) });
  assert.ok(f.last - f.t[0]! < 165 && f.last - f.t[0]! > 140, `${f.last - f.t[0]!} s kept`);
  assert.equal(f.t.length, f.ch.CONF.length); assert.equal(f.t.length, f.ch.hvpg.length);
  assert.ok(f.binT[0]! > f.t[0]! - 1);
});

test('the HVPG reads as its band word and severity; the head runs a little behind the newest sample and never past the lag', () => {
  assert.equal(hvpgWordOf(11), 'CSPH'); assert.equal(hvpgWordOf(13), 'CSPH · bleed risk'); assert.equal(hvpgWordOf(2), 'Normal');
  assert.equal(sevTok(11), 'danger'); assert.equal(sevTok(2), 'ok');
  assert.equal(LAG_S, 0.12);
  assert.equal(headOf(100, 0, 50, true, 1), 100 - 0.12 + 0.05);
  assert.equal(headOf(100, 0, 5000, true, 1), 100, 'after the lag the head waits for the next frame');
  assert.equal(headOf(100, 0, 50, false, 1), 100, 'a paused model stands still');
  assert.equal(headOf(NaN, 0, 0, true, 1), 0);
});

test('every trace the feed keeps is a channel of its own, and the record names each one it draws', () => {
  for (const t of TRACES) assert.ok((CHANNELS as readonly string[]).includes(t.id), t.id);
  assert.deepEqual([...KEYS], [...TRACES.map((t) => t.id), 'hvpg']);
});

test('a thin window reads the nearest samples, thinned to what the line can show', () => {
  const s = seriesOf(asRec(filled()), 'CONF', 120, 130, 100);
  assert.ok(s.x.length <= 260 && s.x.length >= 40, `${s.x.length} points, about two to a pixel`);
  assert.ok(s.x[0]! <= 120.05 && s.x[s.x.length - 1]! >= 129.9);
  assert.equal(record.t.length, 0, 'the app\'s own record starts empty');
});

test('the freewheel replays the last beat while the model stands still, and the live samples take the sweep on', () => {
  const f = filled(20);
  const n0 = f.n, last = f.last;
  const m = (k: string) => (k === 'hvpg' ? 11 : NaN);
  const lv = KEYS_FOR_TEST.map(m);
  const smp = f.wheel.advance(1000, f.fine as never, f.beat.times, f.last, f.last, 0.12, 75, 0.3, 4, lv as never);
  assert.ok(smp, 'a beat is laid');
  f.layWheel(smp as never);
  assert.ok(f.n > n0 && f.last > last, 'the record runs on');
  assert.ok(f.wheel.on && f.wheel.laid);
  f.adopt({ jump: false, samples: run(last + 0.01, 1) });
  assert.ok(!f.wheel.on, 'live samples land the freewheel');
  assert.ok(f.off !== 0, 'and their time is moved to follow the sweep');
  assert.ok(f.t.every((t, i) => i === 0 || t > f.t[i - 1]!), 'in order');
});
