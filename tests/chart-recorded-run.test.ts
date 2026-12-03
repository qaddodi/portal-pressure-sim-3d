// The Chart's run is what is recorded and nothing else (WS3b, 2 Dec 2026). Mohammad, Healthy with 0:15 recorded: the Chart showed "Days 2 to 9" of an axis to Day 25, all empty; zooming went toward
// the mouse over empty space and then popped left to the data. Root cause: with one day recorded the run was made 30 days (data.ts), and every clamp, zoom and "All" were on that invented run.
// The rule: the run is the recorded span; zoom, pan, presets and fit never leave it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildData } from '../src/ui/bigtime/data.ts';
import { fullOf, withRecord } from '../src/ui/bigtime/use-data.ts';
import { paceOf } from '../src/ui/bigtime/pace.ts';
import { zoomPaced, panPaced, floorAt } from '../src/ui/bigtime/moves.ts';
import { MIN_WIN, PRESETS, SEC, keyMove, presetRow, presetWindow, type Win } from '../src/ui/bigtime/presets.ts';

const SPAN: Win = [0, 15 * SEC], HEAD = 15 * SEC;
const VISITS = [{ a: 0, b: 15 * SEC, day: 0 }];
const LABELS = () => new Map<string, string>();
const one = buildData({ calm: (k) => (k === 'CONF' || k === 'hvpg' ? { x: [0], mid: [k === 'hvpg' ? 2.2 : 9] } : null), entries: [], labelsOf: LABELS, hidden: null });

test('with 15 s recorded, the run is 15 s: not thirty days, not a day', () => {
  assert.equal(one.short, true);
  const run = fullOf(one.full, SPAN, HEAD);
  assert.deepEqual(run, [0, 15 * SEC]);
  // (nothing kept but the day point: a day, so the axis has a width; and a run just begun is never under the narrowest window)
  assert.deepEqual(fullOf(one.full, null, null), [0, 1]);
  assert.deepEqual(fullOf(one.full, [0, 0.5 * SEC], 0.5 * SEC), [0, MIN_WIN]);
  // a run of many days is the day points' span widened to what is kept
  assert.deepEqual(fullOf([0, 70], [70, 70 + 300 * SEC], 70 + 300 * SEC), [0, 70 + 300 * SEC]);
});
test('every preset, every zoom, pan and key stays inside the 15 s that are recorded', () => {
  const run = fullOf(one.full, SPAN, HEAD), pace = paceOf([0], run, { visits: VISITS, plotW: 900 });
  const inside = (w: Win, m: string) => assert.ok(w[0] >= run[0] - 1e-12 && w[1] <= run[1] + 1e-12 && w[1] - w[0] >= Math.min(MIN_WIN, run[1] - run[0]) - 1e-12, `${m}: ${w} inside ${run}`);
  for (const p of PRESETS) { const w = presetWindow(p.id, { head: HEAD, span: SPAN, pin: 99 }); if (w) inside(w, p.word); }
  for (const start of [run, [5 * SEC, 15 * SEC], [0, 10 * SEC]] as Win[]) {
    for (const at of [start[0], (start[0] + start[1]) / 2, start[1]]) for (const f of [0.1, 0.5, 2, 4, 50]) {
      inside(zoomPaced(start, run, pace, f, at, undefined, floorAt(VISITS, at)), `zoom x${f} at ${at}`);
    }
    for (const by of [-3, -0.1, 0.1, 3]) inside(panPaced(start, run, pace, by), `pan ${by}`);
  }
  // 10 s ends at the live edge, 2 min and 1 h are the whole 15 s (never padded with time that was not kept)
  assert.deepEqual(presetWindow('10s', { head: HEAD, span: SPAN })!.map((v) => Math.round(v * 86400)), [5, 15]);
  assert.deepEqual(presetWindow('2m', { head: HEAD, span: SPAN }), [0, 15 * SEC]);
});
test('the zoom keeps the point under the pointer on the 15 s, down to 2 s, and never pops', () => {
  const run = fullOf(one.full, SPAN, HEAD), pace = paceOf([0], run, { visits: VISITS, plotW: 900 });
  const at = 11 * SEC, fx = (pace.at(at) - pace.at(run[0])) / (pace.at(run[1]) - pace.at(run[0]));
  let w: Win = run, last = w;
  for (let i = 0; i < 12; i++) {
    last = w; w = zoomPaced(w, run, pace, 1.5, at, fx, floorAt(VISITS, at));
    assert.ok(at >= w[0] - 1e-12 && at <= w[1] + 1e-12, `step ${i}: the point stays in the window`);
    // no pop: a step moves the window edges by no more than the step's own width
    assert.ok(Math.abs(w[0] - last[0]) <= (last[1] - last[0]) + 1e-12);
  }
  assert.ok(Math.abs(w[1] - w[0] - MIN_WIN) < 1e-12, 'down to two seconds');
});
test('fit: All is always there, and a key fits everything recorded', () => {
  assert.ok(presetRow(15 * SEC, [0, 5 * SEC], null).some((r) => r.preset === 'all'));
  assert.deepEqual(keyMove('0'), { kind: 'fit' });
  assert.deepEqual(presetRow(15 * SEC, null, null).map((r) => r.word), ['10 s', 'All'], 'a minute not yet recorded is not offered');
});

// 3 Dec chart audit #18: "Only today is recorded. Move the clock on and the lines draw here." stood over a chart drawing 45 s of bedside lines
test('the "only today" hint is said only while nothing draws a line: one day point and no bedside time', () => {
  const d: { empty: boolean; short: boolean; full: [number, number] } = { empty: false, short: true, full: [5, 5] };
  assert.equal(withRecord(d, null, null).short, true, 'one day point, nothing at the bedside');
  assert.equal(withRecord(d, [5, 5 + 45 / 86400], 5 + 45 / 86400).short, false, '45 s at the bedside draw lines');
  assert.equal(withRecord({ ...d, short: false }, null, null).short, false);
});
