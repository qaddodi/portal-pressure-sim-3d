// The stay record's visits, and how it behaves when History goes back, redoes, something new is done, or a new patient begins: as the Days list does (feed.ts keepDaysTo / dropFuture / replay).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StayRecord } from '../src/ui/record/record.ts';
import { CHANNELS } from '../src/ui/record/record.ts';
import { feedRun, sig, DAY, DT } from './record-fixture.ts';

test('a visit is a bedside stretch: the day changing, a jump, or the disease clock ends one and the next sample begins another', () => {
  const rec = new StayRecord();
  feedRun(rec, 100, 30);
  feedRun(rec, 130, 20);                                  // (the same stretch going on)
  assert.equal(rec.visits().length, 1);
  feedRun(rec, 2 * DAY, 60, { day: 2, jump: true });      // (+2 days)
  feedRun(rec, 9 * DAY + 5, 10, { day: 9 });              // (the day changed with no jump: still a new visit)
  const v = rec.visits();
  assert.equal(v.length, 3);
  assert.deepEqual(v.map((x) => x.day), [0, 2, 9]);
  assert.ok(Math.abs(v[0]!.a * DAY - 100) < 0.01 && Math.abs(v[0]!.b * DAY - 150) < 0.02);
  assert.ok(Math.abs((v[1]!.b - v[1]!.a) * DAY - 60) < 0.02);
  for (let i = 1; i < v.length; i++) assert.ok(v[i]!.a > v[i - 1]!.b, 'oldest first, none overlapping');
  assert.ok(Math.abs(rec.head()! * DAY - (9 * DAY + 15)) < 0.02);
  assert.deepEqual([rec.span()![0] * DAY | 0, Math.round(rec.span()![1] * DAY)], [100, 9 * DAY + 15]);
  // the disease clock running (a frame with no bedside samples) ends the visit too
  rec.adopt({ clockS: 9 * DAY + 100, day: 9, t: 2000, gen: 1, clock: 'disease' }, null, null);
  feedRun(rec, 12 * DAY, 5, { day: 12 });
  assert.equal(rec.visits().length, 4);
});

test('a frame that eases the model to another patient (morphing) records nothing', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 5);
  const n = rec.raw.len;
  rec.adopt({ clockS: 6, day: 0, t: 1006, gen: 1, clock: 'hemo', morphing: true }, { t: [1006], ...Object.fromEntries(CHANNELS.map((c) => [c, [1]])) }, null);
  assert.equal(rec.raw.len, n);
});

test('going back keeps the past, reports where the future begins, and a day passing or something new done drops it', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 600);
  feedRun(rec, 2 * DAY, 300, { day: 2, jump: true });
  assert.equal(rec.futureFrom(), null);
  const at = 300 / DAY;
  rec.restart(at, 2);                                      // (History went back to second 300 of the first visit)
  const f = rec.futureFrom()!;
  assert.ok(f * DAY >= 299 && f * DAY <= 361, `the future begins at the go-back's own minute: ${f * DAY}`);
  const sp = rec.span()!;
  assert.ok(sp[1] * DAY <= 300.01 && sp[1] * DAY >= 299.9, `the past ends at the moment: ${sp[1] * DAY}`);
  assert.equal(rec.visits().length, 1);
  assert.ok(rec.visits()[0]!.b * DAY <= 300.01);
  assert.equal(rec.band('CONF', 0, 2.1 * DAY / DAY, 1000 / DAY).n >= 1, true);
  assert.equal(rec.beats(300.5 / DAY, 3 * DAY / DAY).length, 0, 'no beat of the future is kept in the past');
  assert.ok(rec.beats(100 / DAY, 300 / DAY).length > 100);
  // (watching the restored moment goes on from it, with the future kept)
  feedRun(rec, 300, 20, { gen: 2 });
  assert.ok(rec.futureFrom() != null, 'watching the moment is not doing something new');
  assert.ok(Math.abs(rec.head()! * DAY - 320) < 0.02);
  rec.dropFuture();                                         // (an action, or the day moving on)
  assert.equal(rec.futureFrom(), null);
});

test('Redo brings the later course back: the minute bins and visits after the moment', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 600);
  feedRun(rec, 2 * DAY, 300, { day: 2, jump: true });
  const before = rec.band('CONF', 0, 3 * DAY / DAY, 60 / DAY);
  rec.restart(300 / DAY, 2);
  assert.equal(rec.visits().length, 1);
  rec.restart(2 * DAY / DAY + 299 / DAY, 3);               // (Redo to the later entry)
  assert.equal(rec.visits().length, 2, 'both visits are the past again');
  assert.deepEqual(rec.visits().map((v) => v.day), [0, 2]);
  const after = rec.band('CONF', 0, 3, 60 / DAY);
  assert.ok(after.n >= before.n - 2, `the minute bins are back: ${after.n} of ${before.n}`);
  const sp = rec.span()!;
  assert.ok(sp[1] * DAY > 2 * DAY + 290, `the span reaches the later moment: ${sp[1] * DAY}`);
});

test('a new patient (no moment to keep) starts the record over', () => {
  const rec = new StayRecord();
  feedRun(rec, 0, 100, { extras: true });
  rec.restart(null, 5);
  assert.equal(rec.span(), null);
  assert.equal(rec.head(), null);
  assert.equal(rec.visits().length, 0);
  assert.equal(rec.futureFrom(), null);
  assert.equal(rec.band('CONF', 0, 1, 1 / DAY).n, 0);
  assert.equal(rec.slow('hr', 0, 1, 1 / DAY), null);
  // a frame of another generation does the same, with nobody asking
  feedRun(rec, 0, 10, { gen: 5 });
  assert.equal(rec.visits().length, 1);
  feedRun(rec, 0, 10, { gen: 6 });
  assert.equal(rec.visits().length, 1);
  assert.ok(rec.head()! * DAY < 10.02);
});

test('time that goes back with no restart drops what was kept after it', () => {
  const rec = new StayRecord();
  feedRun(rec, 1000, 60);
  feedRun(rec, 500, 20, { jump: true });
  assert.equal(rec.visits().length, 1, 'the later stretch was the old course\'s');
  assert.ok(Math.abs(rec.visits()[0]!.a * DAY - 500) < 0.01);
  assert.ok(Math.abs(rec.head()! * DAY - 520) < 0.02);
});

test('the engine\'s history laid in before a visit equals the same run laid in order', () => {
  const live = new StayRecord(), whole = new StayRecord();
  // the history: model seconds 1000..1014, the live run from model second 1014 (stay second = model second - 1000 + 500)
  const hs = (from: number, n: number) => {
    const S0 = from;
    const cols: Record<string, number[]> = { t: [] };
    for (const c of CHANNELS) cols[c] = [];
    for (let i = 0; i < n; i++) { const s = from + i * DT; cols.t!.push(1000 + (s - S0)); CHANNELS.forEach((c, ci) => cols[c]!.push(sig(ci, s))); }
    return cols;
  };
  const nh = Math.round(14 / DT);
  // (an offset that puts no sample on a bin's edge, where a last-digit difference in the sum would decide which bin it is in)
  const S0 = 500.0013;
  feedRun(whole, S0, 14 + 30);
  feedRun(live, S0 + 14, 30, { t0: 1014 });
  assert.equal(live.prepend(hs(S0, nh)), true);
  live.endVisit(); whole.endVisit();
  const sa = live.span()!, sb = whole.span()!;
  assert.ok(Math.abs(sa[0] - sb[0]) < 1e-9 && Math.abs(sa[1] - sb[1]) < 1e-9, 'the record starts where the history does');
  assert.equal(live.visits().length, 1);
  assert.ok(Math.abs(live.visits()[0]!.a * DAY - S0) < 0.01);
  for (const w of [0.1, 1, 60]) {
    const a = live.band('CONF', 500 / DAY, 544 / DAY, w / DAY), b = whole.band('CONF', 500 / DAY, 544 / DAY, w / DAY);
    assert.equal(a.n, b.n, `${w} s: the same bins`);
    for (let i = 0; i < a.n; i++) {
      assert.ok(Math.abs(a.x[i]! - b.x[i]!) < 1e-9, 'x');
      assert.ok(Math.abs(a.lo[i]! - b.lo[i]!) < 1e-3 && Math.abs(a.hi[i]! - b.hi[i]!) < 1e-3 && Math.abs(a.mean[i]! - b.mean[i]!) < 1e-3, `${w} s bin ${i}`);
    }
  }
  // no visit running: nothing to lay a history before
  assert.equal(new StayRecord().prepend(hs(500, 10)), false);
});
