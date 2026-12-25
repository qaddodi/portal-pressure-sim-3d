// Direction A of the Chart rethink (owner, 2 Dec 2026): one clock per view, and one record per line.
// A window inside a bedside visit counts that visit's minutes; any other window is days with each visit a bead where it truly is; never two clocks on one axis.
// Every reading (a lane title under the crosshair, the reading at a line's end) is the line's own: the day points and the bedside record are one series.
import { test } from 'node:test';
import { measure } from '../src/ui/charts/measure.ts';
import assert from 'node:assert/strict';
import { visitWindow } from '../src/ui/bigtime/presets.ts';
import { bigFrame, leadOf, stripFrame, STRIP_MIN_PX, GRIP_W, GRIP_H, type BigIn } from '../src/ui/bigtime/frame.ts';
import { beadRoom, BEAD_HIT_PX, bedsideWord, cursorWord, dayWord, liveReading, viewVisit, viewWord } from '../src/ui/bigtime/view.ts';
import type { Series } from '../src/ui/bigtime/record.ts';
import type { Band, RecordSource, TraceKey, Visit } from '../src/ui/bigtime/reader-types.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const S = 1 / 86400, MIN = 60 * S;
// Mohammad's screenshot: a healthy start (PV 7.9) and Cirrhosis 100% at 2:30 of a 5:10 visit on Day 0; the PV is 30 at the visit's end. The day point of Day 0 was taken before it.
const V0: Visit = { a: 0, b: 310 * S, day: 0 }, V4: Visit = { a: 4, b: 4 + 2 * MIN, day: 4 };
const pvAt = (t: number) => (t < 150 * S ? 7.9 : 7.9 + 22.1 * (1 - Math.exp(-(t - 150 * S) / (30 * S))));
const rec: RecordSource = {
  visits: () => [V0, V4],
  band(key: TraceKey, a: number, b: number, maxBin: number): Band {
    const bin = Math.max(0.1 * S, Math.min(maxBin, S)), n = Math.max(1, Math.floor((b - a) / bin) + 1);
    const x = new Float64Array(n), lo = new Float32Array(n), hi = new Float32Array(n), mean = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = a + i * bin; x[i] = t; const m = t <= V0.b + 1e-9 ? pvAt(t) * (key === 'hvpg' ? 0.85 : 1) : 31; mean[i] = m; lo[i] = m - 0.5; hi[i] = m + 0.5; }
    return { x, lo, hi, mean, n, bin };
  },
  slow: () => null,
};
const days: Series = { x: [0, 1, 2, 3, 4, 5, 6], y: [7.9, 30.4, 30.8, 31, 31.2, 31, 31.1] };
const inp = (o: Partial<BigIn> = {}): BigIn => ({ series: { pv: days }, hvpg: null, on: ['pv'], lines: [], meds: [], full: [0, 6], win: [0, 6], cursor: null, h: 520, rec, ...o });
const words = (f: ReturnType<typeof bigFrame>) => f.frame.shapes.filter((s): s is TextShape => s.k === 'text');
const axisWords = (f: ReturnType<typeof bigFrame>) => words(f).filter((t) => t.y > f.geo.bottom && t.y < f.geo.bottom + 30).map((t) => t.s);

test('the view rule: a window inside a visit is that visit (a hair past its edge too); any other window is days', () => {
  assert.deepEqual(viewVisit([0, V0.b], [V0, V4]), V0);
  assert.deepEqual(viewVisit([60 * S, 120 * S], [V0, V4]), V0);
  assert.deepEqual(viewVisit([0, V0.b * 1.01], [V0, V4]), V0, 'an ease that ends a hair outside stays in minutes');
  assert.equal(viewVisit([0, 1], [V0, V4]), null);
  assert.equal(viewWord([0, V0.b], [V0]), 'Day 0 · at the bedside');
  assert.equal(viewWord([0, 6], [V0]), 'Days 0 to 5');
  assert.equal(dayWord(3.5, 1), 'Day 3 · 12:00');
  assert.equal(dayWord(3.5, 10), 'Day 4');
  assert.equal(dayWord(1 - 1e-8, 1), 'Day 1 · 0:00');
  const [a, b] = beadRoom(100, 100.3);
  assert.ok(b - a >= BEAD_HIT_PX - 1e-9 && a < 100 && b > 100.3);
});

test('inside a visit the axis is that visit\'s own minutes from its start, one scale, no day numbers and no "at the bedside" said along it', () => {
  for (const w of [320, 390, 760, 1340]) {
    const f = bigFrame(inp({ win: [0, V0.b] }), ctxOf('dark', w));
    const ax = axisWords(f);
    assert.ok(ax.length >= 2, `${w}: ticks`);
    for (const s of ax) assert.match(s, /^(0:00|\d+ min|\d+:[0-5]\d)$/, `${w}: "${s}" is minutes of the visit`);
    assert.ok(!words(f).some((t) => /scale$|at the bedside/.test(t.s)), `${w}: no scale words, the visit is not said along the axis`);
    const step = f.geo.X(60 * S) - f.geo.X(0);
    assert.ok(Math.abs(f.geo.X(V0.b) - f.geo.X(V0.b - 60 * S) - step) < 1e-6, 'one scale');
  }
});

test('across the stay the axis is days, each visit a bead where it truly is (a 5 min visit is no wider than its time), its length said where it clears', () => {
  for (const w of [320, 390, 760, 1340]) {
    const f = bigFrame(inp(), ctxOf('light', w));
    const beads = f.frame.shapes.filter((s) => s.k === 'circle' && Math.abs(s.cy - (f.geo.bottom + 0.5)) < 1e-6);
    assert.equal(beads.length, 2, `${w}: a bead for each visit`);
    assert.ok(f.geo.X(V0.b) - f.geo.X(V0.a) < 2, `${w}: the 5 min visit stands at its true width`);
    for (const s of axisWords(f)) assert.match(s, /^(Day \d+|\d+|\d+:00|\d+ min)$/, `${w}: "${s}" is a day, an hour of a day or a visit's length, never a visit's minutes`);
    for (const v of f.geo.visits) assert.ok(v.x1 - v.x0 >= BEAD_HIT_PX - 0.5, `${w}: a bead is a fingertip wide to tap`);
  }
});

test('one record per line: just after the visit the reading is the visit\'s last (29.9), never the day point taken before the change (7.9)', () => {
  const after = V0.b + 10 * S;
  const f = bigFrame(inp({ win: [0, 2], cursor: after }), ctxOf('dark', 760));
  const title = words(f).filter((t) => t.y < f.geo.lanes[0]!.t + 20 && t.y > f.geo.lanes[0]!.t);
  assert.ok(title.some((t) => /^(PV )?29\.9$/.test(t.s)), `the title row reads 29.9 (got ${title.map((t) => t.s).join(' ')})`);
  assert.ok(!title.some((t) => /^(PV )?7\.9$/.test(t.s)));
});

test('with no crosshair the title row reads the window\'s right edge, beside it, inside the card, and agrees with the line\'s end (owner, 3 Dec, S3: the plot runs to the edge, no column of end readings)', () => {
  for (const w of [320, 390, 760, 1340]) {
    const f = bigFrame(inp({ win: [0, V0.b] }), ctxOf('dark', w)), lane = f.geo.lanes[0]!;
    const end = words(f).find((t) => /^(PV )?\d+\.\d$/.test(t.s) && t.y > lane.t && t.y < lane.t + 20);
    assert.ok(end, `${w}: the edge's reading in the title row`);
    assert.match(end!.s, /29\.9$/, `${w}: it reads the line's own end (${end!.s})`);
    assert.ok(end!.x + measure(end!.s, end!.size, 600) <= f.geo.w - 3, `${w}: inside the card`);
    assert.ok(f.geo.R <= 30, `${w}: the plot runs to the card's edge (R ${f.geo.R})`);
  }
});

test('What to graph reads now (owner, 2 Dec: "the numbers on the right should be live"): the end of the line\'s own record, the number the line\'s end says, wherever the crosshair is', () => {
  // a run that ends inside the first visit: the title row at the window's edge and What to graph say the same; with the crosshair at 0:00 What to graph still reads now
  for (const w of [320, 1340]) {
    const lane0 = (f: ReturnType<typeof bigFrame>) => words(f).find((t) => /^(PV )?\d+\.\d$/.test(t.s) && t.y > f.geo.lanes[0]!.t && t.y < f.geo.lanes[0]!.t + 20)!;
    const edge = lane0(bigFrame(inp({ win: [0, V0.b], full: [0, V0.b] }), ctxOf('dark', w)));
    const live = liveReading(rec, [V0, V4], 'pv', days, V0.b)!;
    assert.equal(live.toFixed(1), edge.s.replace(/^PV /, ''), `${w}: What to graph says what the title row says at the edge`);
    const held = lane0(bigFrame(inp({ win: [0, V0.b], full: [0, V0.b], cursor: 0 }), ctxOf('dark', w)));
    assert.notEqual(held.s, edge.s, `${w}: the crosshair's moment is its own reading`);
  }
  assert.equal(liveReading(rec, [V0, V4], 'pv', days, 6), 31.1, 'past the last visit: the last day point');
});

test('a day\'s visits are one clock (owner, 2 Dec: "why is there a blue background"): two visits of Day 0 back to back make a minutes window, untinted, its ticks never repeating a word, its moments counted from the day\'s first visit', () => {
  // a change restarts the model's own time, so the record cuts a new visit; the stay clock runs on
  const A: Visit = { a: 0, b: 64 * S, day: 0 }, B: Visit = { a: 64 * S, b: 128 * S, day: 0 };
  const two = (o: Partial<BigIn> = {}) => inp({ visits: [A, B], full: [0, B.b], win: [0, B.b], ...o });
  assert.deepEqual(viewVisit([0, B.b], [A, B]), { a: 0, b: B.b, day: 0 });
  assert.equal(bedsideWord(100 * S, [A, B]), 'Day 0 · 1:40', 'the second visit\'s moment on the day\'s clock, not from its own start');
  for (const w of [320, 390, 760, 1340]) {
    const c = ctxOf('dark', w), f = bigFrame(two(), c), acc = c.pal.tok('text-2');   // (a stay is the second ink: colour roles round 2, 3 Dec)
    const tint = f.frame.shapes.filter((s) => s.k === 'rect' && Array.isArray(s.fill) && [0, 1, 2].every((i) => Math.abs((s.fill as readonly number[])[i]! - acc[i]!) < 1e-6) && s.h > 40);
    assert.equal(tint.length, 0, `${w}: no visit tint inside the day's own minutes`);
    const old = bigFrame(two({ win: [0, 0.01], full: [0, 6] }), c).frame.shapes.filter((s) => s.k === 'rect' && Array.isArray(s.fill) && [0, 1, 2].every((i) => Math.abs((s.fill as readonly number[])[i]! - acc[i]!) < 1e-6) && s.h > 40);
    assert.equal(old.length, 1, `${w}: on a days window the day's two visits are one tinted stretch`);
    const ax = axisWords(f);
    for (const s of ax) assert.match(s, /^(0:00|\d+ min|\d+:[0-5]\d)$/, `${w}: "${s}" is the day's minutes`);
    assert.equal(new Set(ax).size, ax.length, `${w}: no word twice (${ax.join(' ')})`);
  }
  // a days window shorter than a minute (between visits) says its seconds: never the same word twice
  for (const win of [[2, 2 + 50 * S], [2, 2 + 5 * MIN], [2.5, 2.5 + 2 * MIN]] as [number, number][]) {
    for (const w of [320, 1340]) {
      const ax = axisWords(bigFrame(inp({ visits: [A, B], full: [0, 6], win }), ctxOf('light', w)));
      assert.equal(new Set(ax).size, ax.length, `${w} ${win}: ${ax.join(' ')}`);
    }
  }
});

test('the stay strip is the navigator: a bead for each day at the bedside where it truly is, the same one record as the plot, and a window\'s frame never thinner than STRIP_MIN_PX', () => {
  for (const w of [320, 390, 760, 1340]) {
    const c = ctxOf('light', w), acc = c.pal.tok('text-2');
    const st = stripFrame(inp({ win: [0, 10 * S] }), c, leadOf(w));
    const beads = st.frame.shapes.filter((s) => s.k === 'circle' && s.fill && [0, 1, 2].every((i) => Math.abs((s.fill as readonly number[])[i]! - acc[i]!) < 1e-6));
    assert.equal(beads.length, 2, `${w}: Day 0 and Day 4 at the bedside`);
    const handles = st.frame.shapes.filter((s) => s.k === 'rect' && s.h === GRIP_H).map((s) => (s as { x: number }).x + GRIP_W / 2);
    assert.equal(handles.length, 2);
    assert.ok(handles[1]! - handles[0]! >= STRIP_MIN_PX - 1e-6, `${w}: a 10 s window over six days still shows its frame`);
  }
});

test('a visit opened by a tap on its bead reads in its own minutes: its window\'s air stays inside the view rule', () => {
  for (const v of [V0, V4, { a: 7, b: 7 + 20 * MIN, day: 7 }, { a: 9, b: 9 + 5 * S, day: 9 }]) {
    assert.ok(viewVisit(visitWindow(v), [v]), `${v.day}: a ${Math.round((v.b - v.a) / S)} s visit opens in minutes`);
  }
});

test('the crosshair inside one day says the ticks\' clock and never the day, which the header says (pick 4:2)', () => {
  assert.equal(cursorWord(150 * S, [0, V0.b], [V0], V0.b), '2:30');
  assert.equal(cursorWord(14.5 * S, [10 * S, 20 * S], [V0], 10 * S), '0:14.50', 'ten seconds still read their parts');
  assert.equal(cursorWord(150 * S, [0, 6], [V0, V4], 6), 'Day 0 · 2:30', 'across days the day is needed');
  assert.equal(cursorWord(0.5, [0.2, 0.9], [V0], 0.7), '12:00', 'hours of one day');
});
