// Zoom, pinch, pan and keys on the paced axis (WS3b, 2 Dec 2026). Mohammad: "when I'm zooming in the chart it zooms into empty area". Root cause: the zoom kept the anchor's place in DAYS while the
// pointer is on the PACED axis (a bedside visit is a 36 px piece of a few minutes among days), so each step slid the window off the visit onto days that hold no seconds. The rule, for every
// gesture: the point under the pointer stays under it, the window stays inside the recorded run, and it never goes finer than the record holds there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paceOf } from '../src/ui/bigtime/pace.ts';
import { zoomPaced, panPaced, toHeadPaced, floorAt, DAY_FLOOR, LINEAR, type Axis } from '../src/ui/bigtime/moves.ts';
import { MIN_WIN, SEC, visitAt, type Win } from '../src/ui/bigtime/presets.ts';

// a 120-day stay with three bedside visits (5, 8 and 3 minutes), the way Mohammad's chart looks on the whole stay
const FULL: Win = [0, 70 + 180 * SEC];
const VISITS = [{ a: 0, b: 300 * SEC, day: 0 }, { a: 12, b: 12 + 480 * SEC, day: 12 }, { a: 70, b: 70 + 180 * SEC, day: 70 }];
const PLOT = 900;
const PACE = paceOf([0, 12, 40, 70], FULL, { visits: VISITS, plotW: PLOT });
const AXES: [string, Axis][] = [['paced', PACE], ['linear', LINEAR]];
const frac = (axis: Axis, w: Win, day: number) => (axis.at(day) - axis.at(w[0])) / (axis.at(w[1]) - axis.at(w[0]));

test('zooming in at a point keeps that point under the pointer, step after step, on the paced axis', () => {
  for (const [name, axis] of AXES) for (const v of VISITS) for (const k of [0.1, 0.5, 0.9]) {
    let w: Win = FULL;
    const anchor = v.a + (v.b - v.a) * k;
    // the pointer stays where it first was on screen: the anchor's fraction of the whole stay's width
    const fx = frac(axis, FULL, anchor);
    for (let i = 0; i < 40; i++) {
      w = zoomPaced(w, FULL, axis, 1.5, anchor, fx, floorAt(VISITS, anchor));
      assert.ok(anchor >= w[0] - 1e-12 && anchor <= w[1] + 1e-12, `${name}: step ${i}: the point is in the window`);
      if (w[1] - w[0] > 2 * MIN_WIN) near(frac(axis, w, anchor), fx, `${name} visit ${v.day} step ${i}: under the pointer`, 1e-6, w, FULL);
    }
    // zoomed all the way in at a visit, the window holds the visit's seconds, not the days around it
    assert.ok(visitAt(VISITS, (w[0] + w[1]) / 2), `${name}: the window is inside the visit`);
  }
});
function near(a: number, b: number, m: string, tol = 1e-9, w?: Win, full?: Win) {
  // (at the run's ends the window is held inside it and the point may shift: that is the only exception)
  if (w && full && (w[0] <= full[0] + 1e-12 || w[1] >= full[1] - 1e-12)) return;
  assert.ok(Math.abs(a - b) < tol, `${m}: ${a} vs ${b}`);
}
test('the old way (anchor kept in days) moves the point off the pointer; the paced way does not (the regression)', () => {
  // a pointer on the day-12 visit: its place among the DAYS (12 of 70) is not its place on the PACED axis, where the visit is a piece of its own
  const anchor = 12 + 240 * SEC, fx = frac(PACE, FULL, anchor);
  let paced: Win = FULL, old: Win = FULL;
  for (let i = 0; i < 6; i++) {
    paced = zoomPaced(paced, FULL, PACE, 1.5, anchor, fx, MIN_WIN);
    const k = (anchor - old[0]) / (old[1] - old[0]), w = (old[1] - old[0]) / 1.5;
    old = [anchor - k * w, anchor - k * w + w];
  }
  assert.ok(Math.abs(frac(PACE, old, anchor) - fx) > 0.05, `the old way left the point ${Math.abs(frac(PACE, old, anchor) - fx).toFixed(2)} of the screen from the pointer`);
  near(frac(PACE, paced, anchor), fx, 'paced: the point stays under the pointer', 1e-6);
});
test('a zoom never leaves the run, never narrows under the floor, never widens when zooming in or narrows when zooming out', () => {
  for (const [name, axis] of AXES) {
    for (const start of [FULL, [10, 20], [11.9, 12.1], [70 - 1, 70 + 100 * SEC], [12, 12 + 400 * SEC]] as Win[]) {
      for (const anchor of [start[0], (start[0] + start[1]) / 2, start[1], 12 + 200 * SEC, 33]) {
        if (anchor < start[0] || anchor > start[1]) continue;
        for (const f of [0.05, 0.5, 1, 1.01, 2, 4, 50, 1e6]) {
          const fl = floorAt(VISITS, anchor), z = zoomPaced(start, FULL, axis, f, anchor, undefined, fl), wd = z[1] - z[0], w0 = start[1] - start[0];
          const m = `${name} ${start} @${anchor} x${f} -> ${z}`;
          assert.ok(z[0] >= FULL[0] - 1e-12 && z[1] <= FULL[1] + 1e-12, `${m}: inside the run`);
          assert.ok(wd <= FULL[1] - FULL[0] + 1e-9, `${m}: not wider than the run`);
          if (f > 1) assert.ok(wd <= w0 + 1e-9 && wd >= Math.min(fl, w0, FULL[1] - FULL[0]) - 1e-9, `${m}: zooming in: not wider than before, not under the floor`);
          if (f < 1) assert.ok(wd >= w0 - 1e-9, `${m}: zooming out never narrows`);
        }
      }
    }
  }
});
test('where the record holds only days, a zoom stops at a day; inside a visit it goes to 2 s', () => {
  assert.equal(floorAt(VISITS, 33), DAY_FLOOR);
  assert.equal(floorAt(VISITS, 12 + 60 * SEC), MIN_WIN);
  let w: Win = FULL;
  for (let i = 0; i < 60; i++) w = zoomPaced(w, FULL, PACE, 2, 33, frac(PACE, FULL, 33), floorAt(VISITS, 33));
  assert.ok(w[1] - w[0] >= DAY_FLOOR - 1e-9, 'no seconds-wide window on days that hold none');
  let v: Win = FULL;
  for (let i = 0; i < 60; i++) v = zoomPaced(v, FULL, PACE, 2, 12 + 60 * SEC, frac(PACE, FULL, 12 + 60 * SEC), floorAt(VISITS, 12 + 60 * SEC));
  assert.ok(Math.abs(v[1] - v[0] - MIN_WIN) < 1e-12 && visitAt(VISITS, v[0]) && visitAt(VISITS, v[1]), 'two seconds inside the visit');
});
test('two fingers: the day under the old midpoint ends under the new one, and a pure move pans without zooming', () => {
  const w: Win = [11.9, 12.1], anchor = 12 + 100 * SEC;
  for (const fxNow of [0.2, 0.5, 0.8]) {
    const z = zoomPaced(w, FULL, PACE, 1, anchor, fxNow, MIN_WIN);
    near(frac(PACE, z, anchor), fxNow, 'the point follows the fingers');
    near(PACE.at(z[1]) - PACE.at(z[0]), PACE.at(w[1]) - PACE.at(w[0]), 'a pure move keeps the paced width');
  }
});
test('a pan keeps its paced width and stays inside the run; Now ends at the head with the width kept', () => {
  for (const [name, axis] of AXES) for (const w of [[11.9, 12.1], [30, 60], [70 - 0.2, 70 + 100 * SEC]] as Win[]) for (const by of [-5, -0.1, 0.1, 1, 9]) {
    const p = panPaced(w, FULL, axis, by);
    assert.ok(p[0] >= FULL[0] - 1e-12 && p[1] <= FULL[1] + 1e-12, `${name}: inside the run`);
    near(axis.at(p[1]) - axis.at(p[0]), axis.at(w[1]) - axis.at(w[0]), `${name}: paced width kept`, 1e-6);
  }
  const head = 70 + 150 * SEC, n = toHeadPaced([70 - 0.5, 70 - 0.4], head, PACE, FULL);
  near(n[1], head, 'ends at the head'); near(PACE.at(n[1]) - PACE.at(n[0]), PACE.at(70 - 0.4) - PACE.at(70 - 0.5), 'paced width kept', 1e-6);
});
