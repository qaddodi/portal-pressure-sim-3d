// Following the live edge (WS3b, 2 Dec 2026): the clock is held only while the window's right edge is at the newest moment and the model runs; a window on the past stays put; the header
// reading keeps the hidden and stent rules at every scale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followNow, followTol, type FollowIn } from '../src/ui/bigtime/moves.ts';
import { presetView, presetWindow, visitAt, SEC, type PresetView, type Win } from '../src/ui/bigtime/presets.ts';
import { heroOf, hvpgOver, overWords } from '../src/ui/bigtime/hero.ts';
import { HV_STENTED } from '../src/engine/hv-flag.ts';
import type { RecordReader, Band } from '../src/ui/record/index.ts';
import { beatHero } from '../src/ui/tests/slide/beat-hero.ts';

const HEAD = 70 + 600 * SEC, VIEW: PresetView = { head: HEAD, span: [0, HEAD], pin: null };
const base = (o: Partial<FollowIn> = {}): FollowIn => ({ win: [HEAD - 120 * SEC, HEAD], preset: null, head: HEAD, running: true, paused: false, plotW: 900, view: VIEW, ...o });

test('the clock is held only while the window ends at the newest moment and the model runs', () => {
  assert.equal(followNow(base()).hold, true);
  assert.equal(followNow(base({ running: false })).hold, false, 'the model stands still');
  assert.equal(followNow(base({ win: [HEAD - 300 * SEC, HEAD - 60 * SEC] })).hold, false, 'a window on the past');
  assert.equal(followNow(base({ paused: true })).hold, false, 'a hand is on it');
  assert.equal(followNow(base({ win: null })).hold, false, 'the whole stay grows by itself');
  assert.equal(followNow(base({ head: null })).hold, false, 'nothing kept');
});
test('a window on the past is never moved, whatever the head does', () => {
  for (const head of [HEAD, HEAD + 5, HEAD + 1]) {
    const win: [number, number] = [HEAD - 900 * SEC, HEAD - 600 * SEC], r = followNow(base({ win, head }));
    assert.deepEqual(r, { hold: false, win: null });
  }
});
test('following moves the window to the new head, its width kept, and a preset is made again', () => {
  const head = HEAD + 0.1 * SEC, r = followNow(base({ head, view: { ...VIEW, head } }));
  assert.ok(r.hold && r.win);
  assert.ok(Math.abs(r.win![1] - head) < 1e-12 && Math.abs(r.win![1] - r.win![0] - 120 * SEC) < 1e-9);
  // a stay that held less than the preset grows to its length as it runs
  const short: PresetView = { head: 4 * SEC, span: [0, 4 * SEC], pin: null };
  const w0 = presetWindow('10s', short)!, g = followNow(base({ win: w0, preset: '10s', head: 4.1 * SEC, view: { head: 4.1 * SEC, span: [0, 4.1 * SEC], pin: null } }));
  assert.ok(g.hold && g.win && Math.abs(g.win[1] - g.win[0] - 4.1 * SEC) < 1e-9);
});
test('a move under half a pixel is not made', () => {
  const r = followNow(base({ head: HEAD + 1e-9 }));
  assert.equal(r.hold, true); assert.equal(r.win, null);
});
test('the tolerance is two pixels of the window, never under 0.3 s', () => {
  assert.ok(followTol(10 * SEC, 1000) >= 0.3 * SEC && followTol(86400, 1000) === 172.8);
});
test('a visit is found by a moment inside it, and not between two', () => {
  const vs = [{ a: 1, b: 1.1, day: 1 }, { a: 5, b: 5.2, day: 5 }, { a: 9, b: 9.5, day: 9 }];
  assert.equal(visitAt(vs, 5.1), vs[1]); assert.equal(visitAt(vs, 1), vs[0]); assert.equal(visitAt(vs, 9.5), vs[2]);
  assert.equal(visitAt(vs, 3), null); assert.equal(visitAt([], 3), null); assert.equal(visitAt(vs, 0), null); assert.equal(visitAt(vs, 20), null);
});

// the header reading, at every scale
test('a stent in, a blocked vein and an unmeasured HVPG give their words at every window, and no change line', () => {
  const ch = { d: 3, over: overWords([0, 40], false) };
  for (const [flag, k] of [[HV_STENTED, 'PSG'], ['hvBlocked', 'HVPG'], ['trueHVPG', 'HVPG']] as const) {
    const h = heroOf(14, new Set([flag]), null, 6.2, ch);
    assert.equal(h.k, k, flag); assert.equal(h.delta, '', `${flag}: no change line over a hidden reading`);
  }
  assert.equal(heroOf(14, new Set([HV_STENTED]), null, 6.2, ch).num, '6.2');
  assert.equal(heroOf(14, new Set(['hvBlocked']), null, 6.2, ch).num, '—');
  assert.equal(heroOf(14, new Set(['trueHVPG']), null, null, ch).word, 'Not measured');
});
test('the change reads from the window: ▲ or ▼ and the words for how long, Steady under 0.4', () => {
  assert.match(heroOf(14, null, null, null, { d: 2.3, over: 'over the last 2 min' }).delta, /^▲ 2\.3 over the last 2 min$/);
  assert.match(heroOf(9, null, null, null, { d: -1.2, over: 'over 8 min' }).delta, /^▼ 1\.2 over 8 min$/);
  assert.equal(heroOf(9, null, null, null, { d: 0.1, over: 'over 8 min' }).delta, 'Steady over 8 min');
  assert.equal(heroOf(9, null, null, null, null).delta, '');
  assert.equal(overWords([HEAD - 120 * SEC, HEAD], true), 'over the last 2 min');
  assert.equal(overWords([12, 40], false), 'since day 12');
});
test('hvpgOver reads the first and last 3% of the window from the record, and null where nothing is kept', () => {
  const band = (a: number, b: number, bin: number, f: (x: number) => number): Band => {
    const n = Math.max(0, Math.round((b - a) / bin)), x = new Float64Array(n), m = new Float32Array(n);
    for (let i = 0; i < n; i++) { x[i] = a + i * bin; m[i] = f(x[i]!); }
    return { x, lo: m, hi: m, mean: m, n, bin };
  };
  const rec = { band: (_k: string, a: number, b: number, maxBin: number) => band(a, b, Math.min(maxBin, (b - a) / 4 || SEC), (x) => 10 + (x - 70) * 86400 / 60) } as Pick<RecordReader, 'band'>;
  const r = hvpgOver(rec, [70, 70 + 120 * SEC], true);
  assert.ok(r.at != null && r.change.d != null && r.change.d > 0, 'it rose across the window');
  assert.equal(r.change.over, 'over the last 2 min');
  const none = hvpgOver({ band: () => band(0, 0, 1, () => 0) } as Pick<RecordReader, 'band'>, [0, 1], false);
  assert.deepEqual([none.at, none.change.d], [null, null]);
});

// (Over time is gone from Tests, WS6: the slide's beat card writes its header through the Chart's own heroOf, so the two say the same.)
test('the Chart\'s reading says what the beat card\'s says, for every case the rules cover', () => {
  const cases: [number, ReadonlySet<string> | null, number | null, number | null][] = [
    [14.2, null, null, null], [8.1, null, null, null], [NaN, null, null, null], [11, new Set([HV_STENTED]), null, 5.5], [11, new Set([HV_STENTED]), null, 15],
    [11, new Set([HV_STENTED]), null, null], [11, new Set(['hvBlocked']), null, null], [11, new Set(['trueHVPG']), 9.2, null], [11, new Set(['trueHVPG']), null, null],
  ];
  for (const [v, hid, meas, ppg] of cases) {
    const a = heroOf(v, hid, meas, ppg, null), b = beatHero(v, ppg, hid, meas).hero;
    assert.deepEqual({ k: a.k, num: a.num, word: a.word, sev: a.sev }, b, `${v} ${[...(hid ?? [])]}`);
  }
});

// 3 Dec audit #6: "10 s" while the model ran landed on "Back to now". The follow check comes CHECK_MS (150 ms) after the press; at 2x and faster the head has run more than the
// 0.3 s tolerance by then, so the window was read as one on the past. A 10 s or 2 min preset is the live edge by its word and follows whatever the head ran.
test('a 10 s or 2 min preset follows the live edge however far the head ran since the press, at every speed', () => {
  for (const speed of [1, 2, 4, 8, 16, 60]) for (const p of ['10s', '2m'] as const) {
    const len = p === '10s' ? 10 * SEC : 120 * SEC, win: Win = [HEAD - len, HEAD], head = HEAD + speed * 0.15 * SEC;
    const r = followNow(base({ win, preset: p, head, view: presetView([0, HEAD], head), plotW: 340 }));
    assert.ok(r.hold, `${p} at ${speed}x is followed`);
    // (a move under half a pixel is not made: the window then is within half a pixel of the head)
    const w = r.win ?? win, half = len / 340 / 2;
    assert.ok(Math.abs(w[1] - head) <= half + 1e-12 && Math.abs(w[1] - w[0] - len) < 1e-9, `${p} at ${speed}x ends at the head, its length kept`);
  }
  // a window a hand made that the head has left behind is the past, and stays put
  const r = followNow(base({ win: [HEAD - 10 * SEC, HEAD], preset: null, head: HEAD + 4 * 0.15 * SEC, plotW: 340 }));
  assert.equal(r.hold, false);
  // 1 h and 7 days look back from a pin: they follow only while at the head
  assert.equal(followNow(base({ win: [HEAD - 3600 * SEC, HEAD - 1800 * SEC], preset: '1h', plotW: 340 })).hold, false);
});
