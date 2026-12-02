// Following the live edge (WS3b, 2 Dec 2026): the clock is held only while the window's right edge is at the newest moment and the model runs; a window on the past stays put; the header
// reading keeps the hidden and stent rules at every scale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followNow, followTol, twoFinger, type FollowIn } from '../src/ui/bigtime/moves.ts';
import { presetWindow, visitAt, SEC, type PresetView } from '../src/ui/bigtime/presets.ts';
import { heroOf, hvpgOver, overWords } from '../src/ui/bigtime/hero.ts';
import { HV_STENTED } from '../src/engine/hv-flag.ts';
import type { RecordReader, Band } from '../src/ui/record/index.ts';
import { heroOf as overTimeHero } from '../src/ui/tests/trace/live.ts';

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
test('two fingers zoom about the day under them and pan with them, inside [2 s, the stay]', () => {
  const full: [number, number] = [0, 40];
  const z = twoFinger([10, 30], full, 2, 20, 0);
  assert.deepEqual(z.map((v) => +v.toFixed(6)), [15, 25]);
  const pan = twoFinger([10, 30], full, 1, 20, 4);
  assert.deepEqual(pan, [14, 34]);
  for (const f of [1e-9, 1e9]) for (const sh of [-1e9, 1e9]) { const w = twoFinger([10, 30], full, f, 20, sh); assert.ok(w[0] >= 0 && w[1] <= 40 && w[1] - w[0] >= 2 * SEC - 1e-12); }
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

// (Over time keeps its own copy of the reading's words until it leaves Tests, which deletes live.ts: the boot file budget does not allow the Tests pane to pull the Chart's files in. Until then the two must say the same.)
test('the Chart\'s reading says what Over time\'s says, for every case the rules cover', () => {
  const cases: [number, ReadonlySet<string> | null, number | null, number | null][] = [
    [14.2, null, null, null], [8.1, null, null, null], [NaN, null, null, null], [11, new Set([HV_STENTED]), null, 5.5], [11, new Set([HV_STENTED]), null, 15],
    [11, new Set([HV_STENTED]), null, null], [11, new Set(['hvBlocked']), null, null], [11, new Set(['trueHVPG']), 9.2, null], [11, new Set(['trueHVPG']), null, null],
  ];
  for (const [v, hid, meas, ppg] of cases) {
    const a = heroOf(v, hid, meas, ppg, null), b = overTimeHero(v, 'beats', hid, meas, ppg);
    assert.deepEqual({ ...a, delta: '', dir: '' }, { ...b, delta: '', dir: '' }, `${v} ${[...(hid ?? [])]}`);
  }
});
