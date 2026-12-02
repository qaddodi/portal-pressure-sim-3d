// The feed writes every adopted frame into the stay record (src/ui/record) and keeps its own API: the traces the Over time pane draws are all kept at every scale, a patient begins the record again,
// History going back keeps the past and the future, a jump of the same patient goes on in a new visit.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SampleFeed, CHANNELS, KEEP_S, type FeedFrame } from '../src/ui/tests/feed.ts';
import { TRACES } from '../src/ui/charts/trace-shared.ts';
import { chartRecord } from '../src/ui/record/record.ts';
import { TRACE_KEYS, CHANNELS as REC_CHANNELS, RAW_KEEP_S } from '../src/ui/record/record.ts';

const DAY = 86400;
beforeEach(() => chartRecord.clearAll());

/** an engine frame of `n` samples ending at model time `t` */
function frame(t: number, n: number, o: { day?: number; gen?: number; jump?: boolean; clock?: string } = {}): FeedFrame {
  const samples: Record<string, number[]> = { t: [] };
  for (const c of CHANNELS) samples[c] = [];
  for (let i = 0; i < n; i++) { const s = t - (n - 1 - i) * 0.004; samples.t!.push(s); CHANNELS.forEach((c, ci) => samples[c]!.push(20 + ci + Math.sin(s * 7))); }
  return { samples, day: o.day ?? 0, gen: o.gen ?? 1, jump: !!o.jump, clock: o.clock ?? 'hemo', t, metrics: { hvpg: 12 } } as unknown as FeedFrame;
}
function run(feed: SampleFeed, from: number, secs: number, o: Parameters<typeof frame>[2] = {}) {
  for (let t = from, first = true; t < from + secs; t += 0.016, first = false) feed.adopt(frame(t + 0.016, 4, { ...o, jump: first && !!o.jump }), 0);
}

test('every trace the feed kept is kept at every scale, and the two lists of channels are one', () => {
  assert.deepEqual([...TRACES.map((t) => t.id), 'hvpg'].sort(), [...TRACE_KEYS].sort(), 'a trace the Over time pane draws is a key of the stay record');
  assert.deepEqual([...CHANNELS], [...REC_CHANNELS]);
  assert.equal(KEEP_S, RAW_KEEP_S);
});

test('frames the feed adopts are in the stay record, with the model\'s own time as the stay second in a visit', () => {
  const feed = new SampleFeed();
  run(feed, 10, 5);
  assert.equal(chartRecord.visits().length, 1);
  assert.ok(chartRecord.band('CONF', 0, 100 / DAY, 1 / DAY).n >= 4, 'the seconds are there');
  assert.ok(chartRecord.head()! > 0);
  assert.ok(feed.n > 1000, 'and the feed still keeps its own samples for the panes that read them');
});

test('a jump of the same patient goes on in a new visit; a new patient (gen) starts the record over; going back keeps the past', () => {
  const feed = new SampleFeed();
  // (the engine's first frame of a patient is a jump)
  run(feed, 10, 5, { gen: 1, jump: true });
  run(feed, 20, 5, { gen: 1, day: 9, jump: true });
  assert.equal(chartRecord.visits().length, 2, 'the same patient, some days on');
  assert.deepEqual(chartRecord.visits().map((v) => v.day), [0, 9]);
  // History goes back to day 0 (the entry has no moment of its own: the whole day is the past), the model is restored under a new generation
  feed.keepDaysTo(0);
  run(feed, 30, 3, { gen: 2, day: 0, jump: true });
  assert.ok(chartRecord.futureFrom() != null, 'the later course is the future');
  assert.equal(chartRecord.visits()[0]!.day, 0);
  feed.dropFuture();
  assert.equal(chartRecord.futureFrom(), null, 'something new done there drops it, as for the days');
  // a patient with no moment to go back to
  run(feed, 40, 3, { gen: 3, day: 0, jump: true });
  assert.equal(chartRecord.visits().length, 1);
  assert.equal(chartRecord.futureFrom(), null);
});

test('the engine\'s history laid before the feed\'s own is in the record too', async () => {
  const feed = new SampleFeed();
  run(feed, 100, 4);
  const first = chartRecord.visits()[0]!.a;
  const hist = frame(100, 3000).samples as Record<string, number[]>;   // (model seconds 88 .. 100 less a few frames)
  assert.equal(chartRecord.prepend(hist), true);
  assert.ok(chartRecord.visits()[0]!.a < first - 5 / DAY, 'the visit begins where the history does');
});
