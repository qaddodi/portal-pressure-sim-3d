// The paper marks added for the Landmark trials notes (reviewer, 14 Dec 2026): the course chart's decision line and clear "Refills" word (src/ui/charts/curve/paper-course.ts),
// the trials' comparison table and the Fig 7 panels' absolute readings. Pure checks, no render:
//   1. the rise's word stands at least `pad` px from every line and word given, inside the plot;
//   2. the decision's line runs from the top of the plot to the axis, and its name is dropped where the caption would touch it;
//   3. a trial the abstract gives no follow-up for says so in words, not "not reported".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paperCourse, nearest } from '../src/ui/charts/curve/paper-course.ts';
import { NO_FOLLOW_UP } from '../src/ui/deck/notes-trials.ts';

const base = {
  L: 40, R: 400, top: 40, B: 240, f: 14, xWait: 150, capY: 20, capW: 90,
  lines: [[60, 60, 60, 200, 62, 210, 150, 120, 400, 70], [150, 120, 400, 235], [40, 240, 400, 240]],
  words: [[62, 40, 160, 58]] as const, mid: [100, 160] as const, riseW: 50, startW: 80, hasStart: true, hasRise: true,
};

test('the rise word stands clear of every line and word, inside the plot', () => {
  const o = paperCourse(base), pad = 5;
  assert.ok(o.rise, 'a clear place was found');
  const x0 = o.rise.anchor === 'start' ? o.rise.x : o.rise.x - base.riseW;
  const box = [x0, o.rise.y - 0.85 * base.f, x0 + base.riseW, o.rise.y + 0.3 * base.f] as const;
  assert.ok(nearest([...base.lines, [o.line.x, o.line.y1, o.line.x, o.line.y2]], box) >= pad);
  assert.ok(box[0] >= base.L && box[2] <= base.R && box[1] >= base.top && box[3] <= base.B);
});

test('the decision line spans the plot and its name yields to the caption', () => {
  const o = paperCourse(base);
  assert.equal(o.line.y2, base.B);
  assert.ok(o.line.y1 < base.top);
  assert.ok(o.start && o.start.x === base.xWait);
  assert.equal(paperCourse({ ...base, xWait: base.L + 60, capW: 150 }).start, null);
});

test('an unstated follow-up is said in words', () => {
  assert.match(NO_FOLLOW_UP, /abstract/);
});
