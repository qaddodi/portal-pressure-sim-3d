// The Chart's moves through time (WS3b, 2 Dec 2026): each preset's window is what its word says, zoom and pan never leave [2 s, the whole stay], and openChart sets what it is asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, SEC, MIN_WIN, presetRow, presetView, presetWindow, presetOf, visitWindow, atHead, toHead, keyMove, type Preset, type PresetView, type Win } from '../src/ui/bigtime/presets.ts';
import { zoomed, slid } from '../src/ui/bigtime/store.ts';
import { openPatch } from '../src/ui/bigtime/open.ts';
import { BT, spanWord } from '../src/ui/bigtime/words.ts';

const near = (a: number, b: number, m = '') => assert.ok(Math.abs(a - b) < 1e-9, `${m} ${a} vs ${b}`);
// a fake record: a stay of 40 days and 5 minutes of bedside time on the last day
const VIEW: PresetView = { head: 40 + 300 * SEC, span: [0, 40 + 300 * SEC], pin: null };
const STAYS: readonly Win[] = [[0, 40 + 300 * SEC], [0, 3 * SEC], [0, 3600 * SEC], [12, 12.5], [0, 400]];

test('each preset\'s window is as long as its word says and ends at now (or at the pinned moment for 1 h and Days)', () => {
  const WORD: Record<Preset, number | null> = { '10s': 10 * SEC, '2m': 120 * SEC, '1h': 3600 * SEC, days: 7, all: null };
  for (const span of STAYS) for (const p of PRESETS) {
    const v: PresetView = { head: span[1], span, pin: null }, w = presetWindow(p.id, v), want = WORD[p.id];
    if (want == null) { assert.equal(w, null, `${p.word}: the whole stay`); continue; }
    assert.ok(w, p.word);
    near(w![1], span[1], `${p.word} ends at now`);
    near(w![1] - w![0], Math.min(want, span[1] - span[0]), `${p.word} is ${p.word} long (or the whole stay when less is kept)`);
    assert.ok(w![0] >= span[0] - 1e-12, `${p.word} starts inside the stay`);
  }
});
test('1 h and Days end at the pinned moment; 10 s and 2 min still end at now', () => {
  const v: PresetView = { ...VIEW, pin: 20 };
  near(presetWindow('1h', v)![1], 20); near(presetWindow('days', v)![1], 20);
  near(presetWindow('10s', v)![1], VIEW.head!); near(presetWindow('2m', v)![1], VIEW.head!);
  near(presetWindow('days', { ...VIEW, pin: 999 })![1], VIEW.head!, 'a pin outside the stay is ignored');
});
test('nothing kept: every preset is the whole stay', () => { for (const p of PRESETS) assert.equal(presetWindow(p.id, { head: null, span: null }), null); });
test('a window that is a preset reads back as it; one a hand made does not', () => {
  for (const p of PRESETS) assert.equal(presetOf(presetWindow(p.id, VIEW), VIEW), p.id);
  assert.equal(presetOf([VIEW.head! - 33 * SEC, VIEW.head!], VIEW), null);
});
test('zoomed and slid never leave [2 s, the whole stay], at any factor, anywhere', () => {
  for (const full of STAYS as readonly Win[]) {
    const w = full[1] - full[0];
    for (const f of [1e-9, 0.01, 0.5, 1, 2, 4, 1e3, 1e9]) for (const k of [0, 0.3, 1]) for (const start of [[full[0], full[1]], [full[1] - w / 3, full[1]], [full[0], full[0] + w / 7]] as Win[]) {
      const at = start[0] + (start[1] - start[0]) * k, z = zoomed(start, full, f, at);
      assert.ok(z[0] >= full[0] - 1e-12 && z[1] <= full[1] + 1e-12, `inside ${full} at x${f}: ${z}`);
      assert.ok(z[1] - z[0] >= Math.min(MIN_WIN, w) - 1e-12 && z[1] - z[0] <= w + 1e-12, `width ${z[1] - z[0]} between 2 s and the stay`);
    }
    for (const a of [-1e6, -5, 0, w / 2, w * 3, 1e6]) { const s = slid([a, a + w / 4], full); assert.ok(s[0] >= full[0] - 1e-12 && s[1] <= full[1] + 1e-12 && Math.abs(s[1] - s[0] - w / 4) < 1e-9); }
  }
  assert.equal(MIN_WIN, 2 / 86400);
});
test('zooming in 4x at a point keeps that point where it was on the window', () => {
  const full: Win = [0, 40], win: Win = [10, 30], at = 25, z = zoomed(win, full, 4, at);
  near((at - z[0]) / (z[1] - z[0]), (at - win[0]) / (win[1] - win[0]));
  near(z[1] - z[0], 5);
});
test('a visit\'s window holds it with a little air and is never under 2 s', () => {
  const w = visitWindow({ a: 10, b: 10 + 480 * SEC });
  assert.ok(w[0] < 10 && w[1] > 10 + 480 * SEC);
  assert.ok(visitWindow({ a: 3, b: 3 }).every(Number.isFinite) && visitWindow({ a: 3, b: 3 })[1] - visitWindow({ a: 3, b: 3 })[0] >= MIN_WIN);
});
test('"at the live edge" is a window whose right edge is at the newest moment, within a pixel', () => {
  assert.ok(atHead([1, 2], 2, 0) && atHead([1, 1.9999], 2, 0.001) && !atHead([1, 1.5], 2, 0.001) && !atHead([1, 2], null, 1));
  assert.deepEqual(toHead([1, 2], 5), [4, 5]);
});
test('keys: arrows pan, + and - zoom, End is now, Home the start, others nothing', () => {
  assert.deepEqual(keyMove('ArrowLeft'), { kind: 'pan', by: -0.1 });
  assert.deepEqual(keyMove('ArrowRight', true), { kind: 'pan', by: 1 });
  assert.deepEqual(keyMove('+'), { kind: 'zoom', factor: 2 });
  assert.deepEqual(keyMove('-'), { kind: 'zoom', factor: 0.5 });
  assert.deepEqual(keyMove('End'), { kind: 'now' });
  assert.equal(keyMove('x'), null);
});
test('openChart sets the side, the window or the preset, and a window drops a preset', () => {
  assert.deepEqual(openPatch({ side: 'story' }), { panel: 'story', side: true });
  assert.deepEqual(openPatch({ preset: '2m' }), { preset: '2m', win: null });
  assert.deepEqual(openPatch({ win: [3, 4], preset: '2m' }), { win: [3, 4], preset: null });
  assert.deepEqual(openPatch(), {});
});
test('the words: how long a stretch is, and the window in words', () => {
  assert.deepEqual([10, 120, 3600, 4800, 86400 * 3].map((s) => spanWord(s * SEC)), ['10 s', '2 min', '1 h', '1 h 20 min', '3 days']);
  assert.equal(spanWord(8 * 60 * SEC), '8 min');
  assert.equal(BT.range(12, 40), 'Days 12 to 40');
  assert.equal(BT.range(12 + 10 * SEC, 12 + 130 * SEC), 'Day 12 · 2 min');
  assert.deepEqual(PRESETS.map((p) => p.word), ['10 s', '2 min', '1 h', '7 days', 'All']);
});

test('the preset row: only the scales that are recorded, All always, and exactly one word chosen at every window', () => {
  const words = (r: ReturnType<typeof presetRow>) => r.map((x) => x.word);
  assert.deepEqual(words(presetRow(3 * 60 * SEC, null, null)), ['10 s', '2 min', 'All'], 'three minutes in');
  assert.deepEqual(words(presetRow(null, null, null)), ['All'], 'nothing kept');
  assert.deepEqual(words(presetRow(70, null, null)), ['10 s', '2 min', '1 h', '7 days', 'All']);
  // every stay length x every way a window can be made: one word is on, and it is the right one
  for (const len of [0, 5 * SEC, 3 * 60 * SEC, 3600 * SEC, 2, 7, 70, 400]) {
    const wins: (Win | null)[] = [null, [0, len], [len * 0.5, len], [Math.max(0, len - 40 * SEC), len], [len / 3, len / 3 + 2 * SEC]];
    const presets: (Preset | null)[] = [null, ...PRESETS.map((p) => p.id)];
    for (const w of wins) for (const p of presets) {
      const row = presetRow(len, w, w ? null : p);
      assert.equal(row.filter((x) => x.on).length, 1, `len ${len} win ${w} preset ${p}: ${JSON.stringify(row)}`);
      assert.ok(row.some((x) => x.preset === 'all'), 'All is always there');
      // (every word is a number and a unit, or All)
      for (const x of row) assert.ok(x.word === 'All' || /^\d+(\.\d)? (s|min|h|days?)( \d+ (s|min))?$/.test(x.word), x.word);
    }
  }
});
test('a window a hand made shows its own length in its place, and a window as long as the stay is All', () => {
  const r = presetRow(70, [60, 60 + 40 * SEC], null);
  assert.deepEqual(r.map((x) => x.word), ['10 s', '40 s', '2 min', '1 h', '7 days', 'All']);
  assert.equal(r.find((x) => x.on)!.word, '40 s');
  assert.equal(presetRow(70, [0, 70], null).find((x) => x.on)!.preset, 'all');
  assert.equal(presetRow(70, [60, 61], '2m').find((x) => x.on)!.preset, '2m', 'a preset asked for stays chosen');
});

// 3 Dec audit #5: the presets read the bedside record's minutes (`chartRecord.span()`), so a 120-day course offered only "10 s · All"
test('a long run with a few minutes at the bedside offers every scale it holds, each as long as its word', () => {
  const head = 120 + 300 * SEC, run: Win = [0, head - 2 * SEC], v = presetView(run, head);
  assert.deepEqual(presetRow(v.span![1] - v.span![0], null, 'all').map((r) => r.word), ['10 s', '2 min', '1 h', '7 days', 'All']);
  near(v.span![1], head, 'the run reaches the live edge, so a following preset never lags it');
  const days = presetWindow('days', v)!, hour = presetWindow('1h', v)!;
  near(days[1], head); near(days[1] - days[0], 7, '7 days is seven days of the run, not the bedside minutes');
  near(hour[1] - hour[0], 3600 * SEC);
  // with nothing at the bedside the live edge is the run's end
  assert.equal(presetView([0, 30], null).head, 30);
  // a run of 3 days offers no "7 days"; one of 5 minutes no "1 h"
  assert.deepEqual(presetRow(3, null, 'all').map((r) => r.word), ['10 s', '2 min', '1 h', 'All']);
  assert.deepEqual(presetRow(300 * SEC, null, 'all').map((r) => r.word), ['10 s', '2 min', 'All']);
});
