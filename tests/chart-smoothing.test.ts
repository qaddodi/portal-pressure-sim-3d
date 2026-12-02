// One continuous smoothing model (WS3a, owner 2 Dec: "when I'm zooming in the chart", "the smoothing is not the best", pick D on mock chart-smoothing).
// The general rules pinned here, over a synthetic visit with the record's four tiers (4 ms, 0.1 s, 1 s, 1 min): the line is a function of seconds-per-pixel alone, so
//   - nothing steps while the window grows (the value under one fixed moment moves a little for a little zoom, across every tier switch),
//   - no beat ripple is left in the mean, and the beats rise out of it smoothly,
//   - the envelope keeps every trough and peak, a line is never more than two points a pixel, the ends are the stretch's own,
//   - a bedside visit is ONE axis piece however many day pieces it crosses (no repeated label), event labels stay in the top quarter, no dot where the data has stopped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detailOf, meanWeight, meanWidthS, secPerPx, smoothBand, BEAT_FULL_PX, BEAT_NONE_PX, BEAT_S, BREATH_S, SMOOTH_MIN_S, boxMean, type BandIn } from '../src/ui/bigtime/smooth.ts';
import { paceOf, visitPieces } from '../src/ui/bigtime/pace.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { MEASURES } from '../src/ui/bigtime/measures.ts';
import type { Series } from '../src/ui/bigtime/record.ts';
import type { RecordSource, Visit } from '../src/ui/bigtime/reader-types.ts';
import type { MarkLine } from '../src/ui/bigtime/marks.ts';
import { ctxOf } from './charts-helpers.ts';
import type { CircleShape, TextShape } from '../src/ui/charts/scene.ts';

const S = 1 / 86400;
/** a visit's pressure: beats at 75 a minute (amp 5), a breath every 4.3 s (1.6), slow drift; `beats`, `breath` and `drift` false leave each out */
function visit(lenS: number, o: { beats?: boolean; breath?: boolean; drift?: boolean } = {}) {
  const dt = 0.004, n = Math.floor(lenS / dt), y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i * dt, ph = (t * 1.25) % 1;
    const pulse = o.beats === false ? 0 : 5 * Math.exp(-(((ph - 0.14) / 0.09) ** 2)) + 2 * Math.exp(-(((ph - 0.42) / 0.12) ** 2));
    y[i] = 9 + (o.breath === false ? 0 : 1.6 * Math.sin((2 * Math.PI * t) / 4.3)) + (o.drift === false ? 0 : 2 * Math.sin((t / lenS) * 3)) + pulse;
  }
  const tiers = [0.004, 0.1, 1, 60].map((binS) => {
    const per = Math.max(1, Math.round(binS / dt)), m = Math.ceil(n / per), lo = new Float32Array(m), hi = new Float32Array(m), mean = new Float32Array(m);
    for (let k = 0; k < m; k++) {
      let a = Infinity, b = -Infinity, sm = 0, c = 0;
      for (let i = k * per; i < Math.min(n, (k + 1) * per); i++) { const q = y[i]!; if (q < a) a = q; if (q > b) b = q; sm += q; c++; }
      lo[k] = a; hi[k] = b; mean[k] = sm / c;
    }
    return { bin: binS * S, lo, hi, mean };
  });
  /** the band of [a, b] (days from the visit's start) from the coarsest tier at or under `maxBin`, or from tier `force` */
  const band = (a: number, b: number, maxBin: number, force?: number): BandIn => {
    let t = tiers[0]!;
    if (force != null) t = tiers[force]!; else for (const q of tiers) if (q.bin <= maxBin + 1e-15) t = q;
    const i0 = Math.max(0, Math.floor(a / t.bin)), i1 = Math.min(t.mean.length, Math.ceil(b / t.bin));
    const x: number[] = [], lo: number[] = [], hi: number[] = [], mean: number[] = [];
    for (let i = i0; i < i1; i++) { x.push(i * t.bin); lo.push(t.lo[i]!); hi.push(t.hi[i]!); mean.push(t.mean[i]!); }
    return { x, lo, hi, mean, n: x.length, bin: t.bin };
  };
  return { y, n, lenS, band };
}
const V = visit(300), PX = 800;
/** a window of `w` seconds centred on `c`, as the frame reads it: the record is read half the mean's width past each edge, and what is smoothed is the whole of it */
const FLAT = visit(300, { drift: false });
const win = (c: number, w: number, force?: number, rec = V) => {
  const a = Math.max(0, c - w / 2) * S, b = Math.min(V.lenS, c + w / 2) * S, spp = secPerPx(b - a, PX), pad = meanWidthS(spp, 1) * S / 2;
  return { sm: smoothBand(rec.band(Math.max(0, a - pad), Math.min(rec.lenS * S, b + pad), (b - a) / PX * 0.5, force), spp), spp, a, b };
};
/** the value of a smoothed curve at a moment (days), by the line between its points */
const at = (x: number[], y: number[], t: number): number => { let j = 0; while (j < x.length - 2 && x[j + 1]! < t) j++; const f = (t - x[j]!) / (x[j + 1]! - x[j]! || 1); return y[j]! + (y[j + 1]! - y[j]!) * Math.min(1, Math.max(0, f)); };

test('the rules of the model: beats fade in between 4 and 10 px a beat, the mean is never narrower than two breaths and never narrows as the pixel grows, Mean eases out by four minutes', () => {
  assert.equal(detailOf(BEAT_S / BEAT_FULL_PX), 1); assert.equal(detailOf(BEAT_S / BEAT_FULL_PX / 4), 1);
  assert.equal(detailOf(BEAT_S / BEAT_NONE_PX), 0); assert.equal(detailOf(5), 0);
  let prev = 1;
  for (let spp = 0.01; spp < 3; spp *= 1.02) { const d = detailOf(spp); assert.ok(d <= prev + 1e-12, 'more time a pixel never draws more of the beats'); prev = d; }
  assert.ok(meanWidthS(0.001) >= SMOOTH_MIN_S - 1e-12 && SMOOTH_MIN_S >= 2 * BREATH_S - 1e-12);
  let w = 0;
  for (let spp = 0.001; spp < 50; spp *= 1.02) { const x = meanWidthS(spp, 1); assert.ok(x >= w - 1e-12); w = x; }
  assert.equal(meanWeight(false, 10), 0); assert.equal(meanWeight(true, 120), 1); assert.equal(meanWeight(true, 240), 0);
  assert.ok(meanWeight(true, 180) > 0 && meanWeight(true, 180) < 1);
  assert.deepEqual(boxMean([5, 5, 5, 5], 3).map((v) => +v.toFixed(9)), [5, 5, 5, 5]);
});

test('nothing steps while the window grows: the line under one fixed moment moves by a little for a little zoom, across every tier switch', () => {
  // the window grows 1% at a time from 10 s to the whole 300 s visit, always centred on the same moment
  for (const t of [100, 150, 200]) {
    let pm = NaN, pl = NaN, worstM = 0, worstL = 0;
    for (let w = 10; w <= 300; w *= 1.01) {
      const { sm } = win(150, w), x = sm.x, tt = (V.lenS * 0 + t) * S;
      // (a moment well inside the window: the window's own edges are not a fixed moment)
      if (Math.abs(t - 150) > 0.35 * w) continue;
      const m = at(x, sm.mean, tt), l = at(x, sm.line, tt);
      if (!Number.isNaN(pm)) { worstM = Math.max(worstM, Math.abs(m - pm)); worstL = Math.max(worstL, Math.abs(l - pl)); }
      pm = m; pl = l;
    }
    // (a lane 20 mmHg tall: 1% of zoom moves the mean by under a quarter of a percent of it; the bucket model it replaces jumped by half a unit)
    assert.ok(worstM < 0.05, `t=${t}: the mean jumps ${worstM.toFixed(3)} mmHg for 1% of zoom`);
    assert.ok(worstL < 0.08, `t=${t}: the line jumps ${worstL.toFixed(3)} mmHg for 1% of zoom`);
  }
});

test('the same moment from two tiers draws the same mean: a tier switch changes nothing but the noise under a pixel', () => {
  // at 2 s a pixel both the 0.1 s and the 1 s tier fit under a half-pixel column
  const a = win(150, 1600, 1).sm, b = win(150, 1600, 2).sm;
  for (const t of [80, 120, 150, 180, 220]) assert.ok(Math.abs(at(a.x, a.mean, t * S) - at(b.x, b.mean, t * S)) < 0.1, `t=${t}`);
});

test('no beat ripple is left in the mean once a pixel holds under 4 px a beat: no periodic bucket scallop, at any zoom', () => {
  const B = visit(300, { breath: false });
  for (const spp of [0.2, 0.3, 0.5, 1, 2, 5]) {
    const w = spp * PX, a = Math.max(0, 150 - w / 2) * S, b = Math.min(300, 150 + w / 2) * S;
    const sm = smoothBand(B.band(a, b, (b - a) / PX * 0.5), secPerPx(b - a, PX));
    // drop the ends (the window's own edges) and look at the swing of what is left: the beat is 5 mmHg tall, the drift is slow
    const k = Math.max(2, Math.floor(sm.mean.length * 0.1)), mid = sm.mean.slice(k, sm.mean.length - k);
    // second differences measure a ripple the slow drift does not have
    let ripple = 0;
    for (let i = 1; i < mid.length - 1; i++) ripple = Math.max(ripple, Math.abs(mid[i + 1]! - 2 * mid[i]! + mid[i - 1]!));
    assert.ok(ripple < 0.05, `${spp} s a pixel: the mean ripples ${ripple.toFixed(3)} mmHg a point (second difference)`);
  }
});

test('the mean carries no breath: the line is the readout (a mean over whole breaths) at every zoom, not a wave that zig-zags with breathing', () => {
  for (const w of [10, 40, 120, 300]) {
    // a visit of beats and breath with no drift: the mean is flat, whatever is left is the breath (which alone swings 3.2 mmHg)
    const { sm, a, b } = win(150, w, undefined, FLAT), // (a visit's own two ends have no record beyond them: four seconds in from them is as far as the mean can be read)
    y = sm.mean.filter((_, i) => sm.x[i]! >= Math.max(a, 4 * S) && sm.x[i]! <= Math.min(b, (FLAT.lenS - 4) * S));
    assert.ok(Math.max(...y) - Math.min(...y) < 0.25, `${w} s: the mean still swings ${(Math.max(...y) - Math.min(...y)).toFixed(2)} mmHg with the breath`);
  }
});

test('the beats rise out of the mean: at 10 px a beat the line is the record, under 4 px it is the mean, between it is part of each', () => {
  const full = win(150, 40).sm, none = win(150, 600).sm, mid = win(150, 100).sm;
  assert.equal(full.detail, 1); assert.equal(none.detail, 0);
  assert.ok(mid.detail > 0 && mid.detail < 1, `100 s is ${mid.detail.toFixed(2)} of the beats`);
  for (let i = 0; i < none.x.length; i++) assert.ok(Math.abs(none.line[i]! - none.mean[i]!) < 1e-9, 'under 4 px a beat the line is the mean');
  // the line's swing grows with the detail: 40 s (all the beats) swings more than 100 s (some) more than 600 s (none)
  const swing = (s: { line: number[] }) => { const m = s.line.slice(10, -10); return Math.max(...m) - Math.min(...m); };
  assert.ok(swing(full) > swing(mid) && swing(mid) > swing(none) - 1e-9, `${swing(full).toFixed(1)} > ${swing(mid).toFixed(1)} > ${swing(none).toFixed(1)}`);
});

test('the envelope keeps every trough and peak, a line is never more than two points a pixel, and it runs the whole stretch', () => {
  const lo0 = Math.min(...V.y), hi0 = Math.max(...V.y);
  for (const w of [10, 40, 120, 300]) {
    const a = 0, b = Math.min(V.lenS, w) * S, band = V.band(a, b, (b - a) / PX * 0.5), sm = smoothBand(band, secPerPx(b - a, PX));
    assert.ok(sm.x.length <= 2 * PX + 2, `${w} s: ${sm.x.length} points over ${PX} px`);
    assert.equal(sm.x[0], band.x[0]); assert.ok(Math.abs(sm.x[sm.x.length - 1]! - (band.x[band.n - 1]! + band.bin)) < 1e-12);
    for (const v of [...sm.line, ...sm.lo, ...sm.hi]) assert.ok(Number.isFinite(v));
    for (let i = 0; i < sm.x.length; i++) assert.ok(sm.lo[i]! <= sm.line[i]! + 1e-9 && sm.hi[i]! >= sm.line[i]! - 1e-9, 'the line is inside its band');
    if (w === 300) assert.ok(Math.min(...sm.lo) <= lo0 + 1e-6 && Math.max(...sm.hi) >= hi0 - 1e-6, 'no trough or peak is lost');
  }
});

// ── the frame: a bedside visit is one piece, labels stay up, no dot past the data ──
const MIN = 60 * S, VIS = (a: number, len: number, day: number): Visit => ({ a, b: a + len, day });
test('a bedside visit is ONE axis piece however many day pieces it crosses, so its label is said once and its slope is one scale', () => {
  const days = [20, 20.1, 20.2, 20.3, 25, 25.01, 25.02, 25.03, 25.04];
  for (const vs of [[VIS(20.15, 0.4, 20)], [VIS(20.25, 5 * MIN, 20), VIS(24.9, 0.3, 24)], [VIS(19, 7, 19)], [VIS(20.31, 2 * MIN, 20), VIS(25.025, 10 * MIN, 25)]]) {
    const pace = paceOf(days, [0, 60], { visits: vs, plotW: 800 }), vp = visitPieces(pace);
    assert.equal(vp.length, vs.length, `${vs.length} visits make ${vp.length} pieces`);
    // the pieces are in order, touch, and cover the run
    for (let i = 1; i < pace.pieces.length; i++) assert.ok(Math.abs(pace.pieces[i]!.a - pace.pieces[i - 1]!.b) < 1e-9, 'pieces touch');
    assert.equal(pace.pieces[0]!.a, 0); assert.equal(pace.pieces[pace.pieces.length - 1]!.b, 60);
    // inside one visit the scale is one number
    for (const p of vp) assert.ok(Number.isFinite(p.w) && p.w > 0);
  }
});

const SERIES = (last: number): Record<string, Series> => Object.fromEntries(MEASURES.map((m) => [m.id, { x: Array.from({ length: last + 1 }, (_, i) => i), y: Array.from({ length: last + 1 }, () => 8) }]));
const base = (o: Partial<BigIn> = {}): BigIn => ({ series: SERIES(60), hvpg: null, on: ['pv', 'wedge', 'hv'], lines: [], meds: [], full: [0, 120], win: [0, 120], cursor: null, h: 760, ...o });
test('the crosshair has no dot and no reading where a line has stopped (past its last day)', () => {
  const dots = (cursor: number) => bigFrame(base({ cursor }), ctxOf('light', 1024)).frame.shapes.filter((s): s is CircleShape => s.k === 'circle' && s.r === 3.8).length;
  assert.ok(dots(30) >= 3, 'inside the data each lane shows its dot');
  assert.equal(dots(90), 0, 'past the data: none');
  assert.equal(dots(60), 3, 'at the last day: still there');
});

test('event labels never stand taller than a quarter of the card, and a crowd keeps every line', () => {
  const crowd: MarkLine[] = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, day: i * 2, at: i * 2 + 0.2, label: `Event number ${i + 1} with a long name`, tone: i % 2 ? 'change' : 'danger', kind: i % 2 ? 'change' : 'event' }));
  for (const [dev, w, h] of [['desktop', 1024, 760], ['desktop', 1340, 500], ['tablet-portrait', 700, 900]] as const) {
    const { frame } = bigFrame(base({ lines: crowd, h }), ctxOf('light', w, dev));
    const ys = frame.shapes.filter((s): s is TextShape => s.k === 'text' && !s.rot && /^Event number/.test(s.s)).map((s) => s.y);
    assert.ok(ys.length >= 2, `${dev} ${w}: some labels are said`);
    assert.ok(Math.max(...ys) <= h * 0.3, `${dev} ${w}: labels reach ${Math.max(...ys).toFixed(0)} px of a card ${h} px tall`);
    assert.ok(frame.shapes.filter((s) => s.k === 'line').length >= 40, `${dev} ${w}: every event keeps its line`);
  }
});

test('a visit says its length once: the labels along the axis are never repeated for one visit', () => {
  const rec: RecordSource = { visits: () => [VIS(20.25, 5 * MIN, 20)], band: () => ({ x: [], lo: [], hi: [], mean: [], n: 0, bin: 1 }) as never, slow: () => null as never };
  const lines: MarkLine[] = [{ id: 1, day: 20, at: 20.1, label: 'A', tone: 'change', kind: 'change' }, { id: 2, day: 20, at: 20.35, label: 'B', tone: 'danger', kind: 'event' }];
  const { frame } = bigFrame(base({ rec, lines, win: [0, 120] }), ctxOf('light', 1024));
  const said = frame.shapes.filter((s): s is TextShape => s.k === 'text' && /5 min/.test(s.s));
  assert.ok(said.length <= 1, `"5 min" is said ${said.length} times`);
});
