// The Chart draws every time scale (WS3a, docs/approved/chart-timescale.md). The general rules, pinned with a fake record:
// every moment maps to x and back on an axis with bedside visits; a visit is never a sliver on the whole stay; no two words along the axis touch, at every preset and every width;
// a line never draws more than two points a pixel; every lane chosen keeps its floor at every preset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paceOf, visitPieces, VISIT_MIN_PX } from '../src/ui/bigtime/pace.ts';
import { capPoints, clockWord, lengthWord, maxBinFor, meanChoice, placeWords, ticksOf, TICK_STEPS_S, type AxisWord } from '../src/ui/bigtime/lod.ts';
import { BEAD_HIT_PX } from '../src/ui/bigtime/view.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { MEASURES, TRACE_KEY_OF } from '../src/ui/bigtime/measures.ts';
import { fullOf } from '../src/ui/bigtime/use-data.ts';
import { tickStep, type Series } from '../src/ui/bigtime/record.ts';
import type { Band, RecordSource, TraceKey, Visit } from '../src/ui/bigtime/reader-types.ts';
import type { MarkLine } from '../src/ui/bigtime/marks.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { ctxOf } from './charts-helpers.ts';
import type { PathShape, TextShape } from '../src/ui/charts/scene.ts';

const S = 1 / 86400, MIN = 60 * S;
const VISITS: Visit[] = [{ a: 0, b: 5 * MIN, day: 0 }, { a: 20, b: 20 + 3 * MIN, day: 20 }, { a: 64.0003, b: 64.0003 + 12 * MIN, day: 64 }, { a: 70.5, b: 70.5 + 20 * MIN, day: 70 }, { a: 119.9, b: 119.9 + 2 * MIN, day: 119 }];
const HEAD = VISITS[3]!.b;

/** a fake record: the tiers of the plan (4 ms raw, 0.1 s, 1 s, 1 min); a band is made from the coarsest tier whose bin fits `maxBin`, with a beat in it (period 0.8 s) so a coarse bin's trough and peak differ from its mean */
const TIERS = [0.004, 0.1, 1, 60].map((s) => s * S);
const wave = (t: number) => Math.sin((t / (0.8 * S)) * Math.PI * 2);
const fake: RecordSource = {
  visits: () => VISITS,
  beats: (a, b) => Float64Array.from(BEATS.filter((t) => t >= a && t <= b)),
  hr: () => 75,
  band(key: TraceKey, a: number, b: number, maxBin: number): Band {
    const bin = [...TIERS].reverse().find((t) => t <= maxBin + 1e-15) ?? TIERS[0]!;
    const n = Math.max(0, Math.floor((b - a) / bin) + 1), x = new Float64Array(n), lo = new Float32Array(n), hi = new Float32Array(n), mean = new Float32Array(n);
    const amp = bin <= 0.004 * S + 1e-15 ? 0 : Math.min(3, bin / (0.4 * S) * 3), base = key === 'hvpg' ? 12 : 10;
    for (let i = 0; i < n; i++) { x[i] = a + i * bin; const m = base + 2 * (bin < 0.2 * S ? wave(x[i]!) : 0); mean[i] = m; lo[i] = m - amp; hi[i] = m + amp; }
    return { x, lo, hi, mean, n, bin };
  },
  slow(_key: string, a: number, b: number, maxBin: number) {
    const bin = [...TIERS].reverse().find((t) => t <= maxBin + 1e-15 && t >= S) ?? S, n = Math.floor((b - a) / bin) + 1;
    return { x: Array.from({ length: n }, (_, i) => a + i * bin), y: Array.from({ length: n }, () => 1.5) };
  },
};
const day = (n: number, f: (d: number) => number): Series => ({ x: Array.from({ length: n }, (_, i) => i), y: Array.from({ length: n }, (_, i) => f(i)) });
const SERIES: Record<string, Series> = Object.fromEntries(MEASURES.map((m) => [m.id, day(121, (d) => (m.id === 'shunt' ? 0.2 + d / 600 : m.id === 'he' || m.id === 'habr' ? 0.3 : 6 + d / 30))]));
const LINES: MarkLine[] = [{ id: 1, day: 20, at: 20, label: 'Carvedilol', tone: 'change', kind: 'change' }, { id: 2, day: 64, at: 64, label: 'Variceal bleed', tone: 'danger', kind: 'event' }, { id: 3, day: 70.5, at: 70.5, label: 'TIPS 8 mm', tone: 'change', kind: 'change' }];
const BEATS = Array.from({ length: 80 }, (_, i) => HEAD - 70 * S + i * 0.8 * S);
const ALL = MEASURES.map((m) => m.id);
const inp = (o: Partial<BigIn> = {}): BigIn => ({ series: SERIES, hvpg: SERIES.hvpg ?? null, on: ['pv', 'wedge', 'hv', 'hvpg', 'asc', 'shunt'], lines: LINES, meds: [], full: [0, 120], win: [0, 120], cursor: null, h: 760, rec: fake, ...o });
/** the five presets and a few more windows: where each ends is the live edge (the head), "Days" a week of days, "All" the whole stay */
const WINDOWS: Record<string, [number, number]> = {
  '10 s': [HEAD - 10 * S, HEAD], '2 min': [HEAD - 120 * S, HEAD], '1 h': [HEAD - 3600 * S, HEAD], Days: [62, 72], All: [0, 120],
  'one visit': [VISITS[2]!.a, VISITS[2]!.b], '2 s': [HEAD - 2 * S, HEAD], 'a day': [64, 65], 'ten days': [60, 70],
};
const WIDTHS = [320, 375, 430, 560, 760, 1024, 1340];

test('the axis with visits: every moment maps to x and back, in order, at every width and visit count', () => {
  for (const plotW of [260, 400, 800, 1300]) {
    for (let k = 0; k <= VISITS.length; k++) {
      const vs = VISITS.slice(0, k), pace = paceOf([20, 64, 70.5], [0, 120], { visits: vs, plotW });
      let prev = -Infinity;
      for (const d of [0, 1e-5, 0.003, 0.0035, 0.5, 19.99, 20, 20 + 1 * MIN, 20.2, 63.9, 64.0003 + 6 * MIN, 64.5, 70.5 + 10 * MIN, 99, 119.95, 120]) {
        const p = pace.at(d);
        assert.ok(p > prev || d === 0, `monotonic at ${d}`);
        prev = p;
        assert.ok(Math.abs(pace.day(p) - d) < 1e-7, `${d} maps to ${p} and back to ${pace.day(p)} (k=${k}, ${plotW} px)`);
      }
      assert.equal(visitPieces(pace).length, k);
      if (k > 0) assert.equal(pace.flat, false);
    }
  }
});

test('a bedside visit is never a sliver on the whole stay: at least 36 px, at every width, whatever its length', () => {
  for (const plotW of [260, 330, 500, 800, 1300]) {
    const pace = paceOf([20, 64, 70.5], [0, 120], { visits: VISITS, plotW });
    const total = pace.at(120) - pace.at(0);
    for (const pc of visitPieces(pace)) {
      const px = ((pc.b - pc.a) * pc.w) / total * plotW;
      assert.ok(px >= Math.min(VISIT_MIN_PX, 0.6 * plotW / VISITS.length) - 0.5, `${plotW} px: a ${((pc.b - pc.a) * 1440).toFixed(1)} min visit is ${px.toFixed(1)} px`);
    }
  }
  // no visits: the axis is exactly the day axis it was
  const a = paceOf([20, 64, 70.5], [0, 120]), b = paceOf([20, 64, 70.5], [0, 120], { visits: [], plotW: 500 });
  assert.deepEqual(a.pieces, b.pieces);
});

test('the time ticks: seconds, minutes, hours in the plan\'s steps, then day numbers; a visit counts its own time', () => {
  assert.deepEqual(TICK_STEPS_S, [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200]);
  const v: Visit = { a: 70, b: 70 + 8 * MIN, day: 70 };
  // (whole minutes in words from two minutes of window up: his pick 4:2, 21 Dec)
  assert.deepEqual(ticksOf(70, 70 + 8 * MIN, 800, 60, v, tickStep).map((t) => t.word), ['0:00', '1 min', '2 min', '3 min', '4 min', '5 min', '6 min', '7 min', '8 min']);
  // a tick between two minutes is a mark with no word
  const three = ticksOf(70, 70 + 3 * MIN, 800, 60, v, tickStep).map((t) => t.word);
  assert.ok(three.includes(''), 'marks between the minutes');
  assert.deepEqual(three.filter(Boolean), ['0:00', '1 min', '2 min', '3 min']);
  // a days window inside one day reads the same minutes, and never names the day
  assert.deepEqual(ticksOf(0, 3 * MIN, 800, 120, null, tickStep).map((t) => t.word).filter(Boolean), ['0:00', '1 min', '2 min', '3 min']);
  // ten seconds across 800 px: a tick a second, counted from the visit's start (mock 1, section 4)
  assert.deepEqual(ticksOf(70 + 310 * S, 70 + 320 * S, 800, 60, v, tickStep).map((t) => t.word), ['5:10', '5:11', '5:12', '5:13', '5:14', '5:15', '5:16', '5:17', '5:18', '5:19', '5:20']);
  // narrower, the step grows through the plan's ladder
  assert.ok(ticksOf(70 + 310 * S, 70 + 320 * S, 200, 60, v, tickStep).length <= 4);
  assert.deepEqual(ticksOf(0, 120, 800, 44, null, tickStep).slice(0, 3).map((t) => t.word), ['Day 0', '10', '20'], 'the first day tick says what the numbers are');
  // (a tick a float's width short of a whole minute carries into the minute, never "0:02:60")
  for (let from = 100; from < 7300; from += 60) for (const day of [0, 3]) for (const span of [20, 90, 200]) {
    const a = day + from * S, words = ticksOf(a, a + span * S, 800, 60, null, tickStep).map((t) => t.word);
    assert.ok(words.every((w) => !/:60/.test(w)), `${day}/${from}/${span}: ${words.join(' ')}`);
  }
  assert.equal(clockWord(314.62, 2), '5:14.62'); assert.equal(clockWord(3725), '1:02:05');
  assert.equal(lengthWord(8 * MIN), '8 min'); assert.equal(lengthWord(45 * S), '45 s'); assert.equal(lengthWord(80 * MIN), '1 h 20 min');
});

test('level of detail: the coarsest tier under half a pixel; Beats or Mean for two minutes and less', () => {
  assert.equal(maxBinFor(1, 1000), 0.0005);
  assert.ok(meanChoice(120 * S) && !meanChoice(121 * S));
});

test('a line is never more than two points a pixel, and the peak of a pixel survives', () => {
  const pts: number[] = [];
  for (let i = 0; i < 5000; i++) pts.push(i / 5, i === 2500 ? -50 : Math.sin(i));
  const cp = capPoints(pts, 1000);
  assert.ok(cp.length / 2 <= 2000);
  assert.ok(cp.some((v, i) => i % 2 === 1 && v === -50), 'the lowest point is kept');
  assert.equal(capPoints([0, 0, 1, 1], 100).length, 4);
});

test('words along the axis never touch: placed by priority, each clear of the last', () => {
  const ws: AxisWord[] = [10, 20, 28, 90].map((x, i) => ({ x, s: String(i), w: 20, prio: 3, weight: 400, kind: 'tick' }));
  const placed = placeWords(ws);
  for (const a of placed) for (const b of placed) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 + 8 - 1e-9);
  assert.ok(placed.some((w) => w.x === 90));
});

const axisWords = (f: { shapes: readonly unknown[] }, bottom: number): TextShape[] =>
  (f.shapes as TextShape[]).filter((s) => s.k === 'text' && !s.rot && s.y >= bottom + 15 && s.y <= bottom + 22);

test('every preset and every width: no two words along the axis touch, no line over two points a pixel, every lane keeps its floor', () => {
  for (const [name, win] of Object.entries(WINDOWS)) {
    for (const w of WIDTHS) {
      for (const [on, h] of [[['pv', 'wedge', 'hv', 'hvpg', 'asc', 'shunt'], 760], [ALL, 760], [ALL, 420]] as const) {
        for (const cursor of [null, (win[0] + win[1]) / 2]) {
          const { frame, geo } = bigFrame(inp({ win, on, h, cursor }), ctxOf('light', w));
          const at = `${name} @ ${w} px, ${on.length} on, h ${h}${cursor == null ? '' : ', cursor'}`;
          const words = axisWords(frame, geo.bottom);
          const spans = words.map((t) => { const m = measure(t.s, t.size, t.weight ?? 400), x0 = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - m : t.x - m / 2; return [x0, x0 + m, t.s] as const; }).sort((p, q) => p[0] - q[0]);
          for (let i = 1; i < spans.length; i++) assert.ok(spans[i]![0] >= spans[i - 1]![1] - 0.01, `${at}: "${spans[i - 1]![2]}" touches "${spans[i]![2]}"`);
          for (const t of words) assert.ok(t.x >= 0 && t.x <= frame.w, `${at}: "${t.s}" is outside the box`);
          const plotW = geo.w - geo.L - geo.R;
          for (const p of frame.shapes.filter((s): s is PathShape => s.k === 'path')) assert.ok(p.pts.length / 2 <= 2 * plotW + 2, `${at}: a line of ${p.pts.length / 2} points over ${plotW} px`);
          assert.ok(geo.lanes.length >= 1, at);
          for (const l of geo.lanes) assert.ok(l.h >= 34 - 1e-6, `${at}: lane ${l.id} is ${l.h.toFixed(1)} px, under its 34 px floor`);
          for (const t of frame.shapes.filter((s): s is TextShape => s.k === 'text')) assert.ok(t.size >= 12, `${at}: "${t.s}" under 12 px`);
        }
      }
    }
  }
});

test('the axis answers x and back through the frame, with visits in it', () => {
  const { geo } = bigFrame(inp(), ctxOf('light', 760));
  for (const d of [0, 0.002, 5, 20.0005, 64.0004, 70.5 + 3 * MIN, 100, 119.9 + MIN]) {
    assert.ok(Math.abs(geo.dayAt(geo.X(d)) - d) < 1e-6, `day ${d}`);
  }
  assert.equal(geo.visits.length, VISITS.length);
  // (direction A: a visit stands at its true width on a days window; a thin one answers a tap about its bead)
  for (const v of geo.visits) assert.ok(v.x1 - v.x0 >= BEAD_HIT_PX - 0.5);
});

test('one visit at 10 s: no EKG lane (owner, 2 Dec: "no need for EKG graph on chart"), the pressures first; at the whole stay each visit is a bead on the axis, and its length is said where it clears the words beside it', () => {
  const ten = bigFrame(inp({ win: WINDOWS['10 s']! }), ctxOf('light', 1024));
  assert.equal(ten.geo.lanes[0]!.id, 'p');
  assert.ok(!ten.frame.shapes.some((s) => s.k === 'text' && /EKG/.test(s.s)));
  const all = bigFrame(inp(), ctxOf('light', 1024));
  const words = all.frame.shapes.filter((s): s is TextShape => s.k === 'text').map((t) => t.s);
  const beads = all.frame.shapes.filter((s) => s.k === 'circle' && Math.abs(s.cy - (all.geo.bottom + 0.5)) < 1e-6);
  assert.equal(beads.length, VISITS.length, 'a bead on the axis for every visit');
  assert.ok(['5 min', '3 min', '12 min', '20 min', '2 min'].filter((w) => words.includes(w)).length >= 3, 'the lengths said where they clear');
  const one = bigFrame(inp({ win: [VISITS[0]!.a, VISITS[0]!.b] }), ctxOf('light', 1024));
  assert.ok(one.frame.shapes.some((s) => s.k === 'band'), 'inside a visit its pressures are a band with the mean through it');
});

test('no record, no visits: the frame is what it was (the days only)', () => {
  const { geo } = bigFrame(inp({ rec: null, visits: [] }), ctxOf('light', 760));
  assert.equal(geo.visits.length, 0);
  assert.equal(visitPieces(geo.pace).length, 0);
});

test('the pressure measures are the record\'s traces; the rest are slow', () => {
  assert.deepEqual(Object.keys(TRACE_KEY_OF).sort(), ['hv', 'hvpg', 'ivc', 'pv', 'ra', 'sv', 'smv', 'var', 'wedge'].sort());
  for (const id of Object.keys(TRACE_KEY_OF)) assert.ok(MEASURES.some((m) => m.id === id));
});

test('the run reaches the record\'s live edge: Now and the short presets can end there', () => {
  assert.deepEqual(fullOf([0, 120], null, null), [0, 120]);
  assert.deepEqual(fullOf([0, 120], [0, 120.004], 120.0039), [0, 120.004]);
  assert.deepEqual(fullOf([5, 120], [2, 119], 120.5), [2, 120.5]);
});

test('the hand-over inside a visit: the HVPG is read up to the stent\'s second, the PSG from it on', () => {
  const stentAt = VISITS[3]!.a + 10 * MIN, calls: string[] = [];
  const spy: RecordSource = {
    visits: fake.visits,
    band: (k, a, b, m) => { if (k === 'hvpg') calls.push(`hvpg ${a} ${b}`); return fake.band(k, a, b, m); },
    slow: (k, a, b, m) => { if (k === 'ppg') calls.push(`ppg ${a} ${b}`); return fake.slow(k, a, b, m); },
  };
  bigFrame(inp({ rec: spy, win: [VISITS[3]!.a, VISITS[3]!.b], stentAt, stentDay: Math.floor(stentAt), on: ['pv', 'hvpg'] }), ctxOf('light', 1024));
  const hv = calls.filter((c) => c.startsWith('hvpg')).map((c) => c.split(' ').map(Number)), pp = calls.filter((c) => c.startsWith('ppg')).map((c) => c.split(' ').map(Number));
  assert.ok(hv.length && hv.every((c) => c[2]! <= stentAt + 1e-12), 'no HVPG at or after the stent');
  assert.ok(pp.length && pp.every((c) => c[1]! >= stentAt - 1e-12), 'no PSG before the stent');
});

test('no EKG on the Chart at any window or width (owner, 2 Dec), though the record keeps its beats', () => {
  for (const win of Object.values(WINDOWS)) for (const w of [320, 390, 760, 1340]) {
    const f = bigFrame(inp({ win: win! }), ctxOf('light', w));
    assert.ok(!f.frame.shapes.some((s) => s.k === 'text' && /EKG/.test(s.s)), `${w}: no EKG title`);
    assert.ok(!f.geo.lanes.some((l) => (l.id as string) === 'ekg'), `${w}: no EKG lane`);
  }
});

test('one fit rule: at every size and every type size, lane titles (names and readings), event labels and lane numbers stay inside the card', () => {
  for (const device of ['phone-portrait', 'tablet-portrait', 'desktop'] as const) {
    for (const w of [320, 343, 430, 560, 700, 1024, 1340]) {
      for (const cursor of [null, 64.0005]) {
        const { frame } = bigFrame(inp({ on: ALL, cursor, win: [0, 120], lines: [...LINES, { id: 9, day: 100, at: 100, label: 'Tricuspid repair and heart failure treatment', tone: 'change', kind: 'change' }] }), ctxOf('light', w, device));
        for (const t of frame.shapes.filter((s): s is TextShape => s.k === 'text' && !s.rot)) {
          const m = measure(t.s, t.size, t.weight ?? 500), x0 = t.anchor === 'end' ? t.x - m : t.anchor === 'middle' ? t.x - m / 2 : t.x;
          assert.ok(x0 >= -0.5 && x0 + m <= frame.w + 0.5, `${device} ${w}${cursor == null ? '' : ' cursor'}: "${t.s}" runs ${Math.max(-x0, x0 + m - frame.w).toFixed(1)} px outside the card`);
          assert.ok(t.y - 0.864 * t.size >= -0.5, `${device} ${w}: "${t.s}" rises above the card`);
        }
      }
    }
  }
});
