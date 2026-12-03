// How often a live Chart redraws (owner, 2 Dec: "how fast is the chart updating? it seems slow"): it was a fixed 4 a second, so a 10 s window's newest end jumped about 25 px.
// Now it redraws when the newest moment has moved a pixel, between a 30 Hz frame and the 4 a second the readings need, with the window slid to the record's head each time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_FAST_MS, LIVE_SLOW_MS, liveEvery, liveWin } from '../src/ui/bigtime/view.ts';

const S = 1 / 86400;

test('a live chart redraws when its newest moment has moved a pixel: at most a 30 Hz frame, at least 4 a second, at every width', () => {
  for (const px of [260, 358, 700, 1000, 1340]) {
    for (const span of [2 * S, 10 * S, 60 * S, 120 * S, 3600 * S, 7, 120]) {
      const ms = liveEvery(span, px), perPx = (span / S) * 1000 / px;
      assert.ok(ms >= LIVE_FAST_MS && ms <= LIVE_SLOW_MS, `${px} px, ${span / S} s: ${ms} ms`);
      assert.ok(ms <= Math.max(LIVE_FAST_MS, perPx) + 1e-9, `${px} px, ${span / S} s: the line end never moves more than a pixel between two draws while a frame can keep up`);
    }
  }
  assert.equal(liveEvery(10 * S, 1000), LIVE_FAST_MS, 'a 10 s window is drawn every frame (30 a second)');
  assert.equal(Math.round(liveEvery(120 * S, 1000)), 120, 'a 2 min window when it has moved a pixel');
  assert.ok(LIVE_SLOW_MS <= 250, 'the readings at the line ends change at least 4 times a second');
});

test('a live redraw draws the window slid to the record\'s head, and the whole run grows to it; a window behind the head is left where it is', () => {
  assert.deepEqual(liveWin([10 * S, 20 * S], [0, 20 * S], 21 * S, false).win.map((x) => Math.round(x / S)), [11, 21]);
  assert.deepEqual(liveWin([0, 20 * S], [0, 20 * S], 21 * S, true).win.map((x) => Math.round(x / S)), [0, 21], 'All grows');
  assert.equal(Math.round(liveWin([10 * S, 20 * S], [0, 20 * S], 21 * S, false).full[1] / S), 21);
  assert.deepEqual(liveWin([10 * S, 20 * S], [0, 30 * S], 15 * S, false).win, [10 * S, 20 * S], 'no head past the window: nothing moves');
  assert.deepEqual(liveWin([10 * S, 20 * S], [0, 20 * S], null, false).win, [10 * S, 20 * S]);
});

// 3 Dec chart audit #17: lanes popped (the plot was drawn with glide off for every change); it now crossfades exactly when its lanes change
test('the plot glides on a change of lanes (a line on or off, a bar or a change hidden) and on nothing else', async () => {
  const { laneKey } = await import('../src/ui/bigtime/view.ts');
  const a = laneKey(['pv', 'hvpg'], new Set(['Carvedilol', 'TIPS']));
  assert.equal(a, laneKey(['pv', 'hvpg'], new Set(['TIPS', 'Carvedilol'])), 'the same lanes in another order of hiding');
  assert.notEqual(a, laneKey(['pv'], new Set(['Carvedilol', 'TIPS'])), 'a line off');
  assert.notEqual(a, laneKey(['pv', 'hvpg'], new Set(['TIPS'])), 'a bar shown');
  assert.notEqual(laneKey([], new Set()), laneKey(['pv'], new Set()), 'Clear all and back');
});
