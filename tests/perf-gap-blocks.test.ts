// 8 Dec, Mac Safari ?perf at 18d710eb: eleven slow frames with 230 to 450 ms gaps after 8 to 19 ms of work were all filed under "waited on gpu/compositor", and the same report said
// "long tasks: not measured". Root cause: a long gap after short work was labelled GPU by elimination, while the page's own 4 ms block timer (clock/blocks.ts), the one thing that can tell
// a held main thread from a GPU wait on Safari, was started by the ?perf URL only; Settings > Diagnostics (the same report, Copy all) never started it. Now Diagnostics starts it (watchForReport), and the report
// says on each gap line whether a block over 50 ms overlapped it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as lt from '../src/boot/longtasks.ts';
import { watchForReport } from '../src/ui/perf/mount.ts';
import { perfReport } from '../src/ui/perf/report.ts';

const phases = { engine: 0, tween: 3, camera: 1, render: 6, tags: 1 };
const frame = (n: number, realAt: number, gap: number) => ({ frame: n, at: realAt, ms: 11, gap, real: { at: realAt, gap }, phases, tags: ['profile'], bound: 'gpu/compositor' as const });
const ctx = (longTasks?: { measured: boolean; total: number; rows: { at: number; ms: number; what: string }[] }) => ({
  ua: 'x', dpr: 2, size: '1920x1173', look: 'black', hash: 'h',
  ...(longTasks ? { boot: { stamps: {}, late: { total: 0, rows: [] }, longTasks, slots: [] } } : {}),
});
const stats = (slow: ReturnType<typeof frame>[]) => ({ framesDrawn: 9, windowFrames: 9, p50: 4, p95: 8, max: 13, slow, awake: false, holds: [], boundCpu: 0, boundGpu: slow.length });

test('a gap with a main-thread block in it names the block; a gap with none says so; with the timer off nothing is claimed', () => {
  const slow = [frame(1077, 10_000, 453), frame(1147, 12_000, 304)];
  const on = perfReport(stats(slow), ctx({ measured: true, total: 1, rows: [{ at: 9_650, ms: 380, what: 'frame:render · engine:frame@+2' }] }));
  assert.match(on, /#1077 .*the main thread was held 380 ms during frame:render/);
  assert.match(on, /#1147 .*no main-thread block over 50 ms in this gap/);
  assert.match(on, /of the 2 listed gaps filed under it, 1 held the main thread over 50 ms, named on their lines, and 1 did not/);
  const off = perfReport(stats(slow), ctx({ measured: false, total: 0, rows: [] }));
  assert.doesNotMatch(off, /main thread was held|no main-thread block over/);
  assert.match(off, /block timer is off here/);
});

test('the report\'s own entry (Settings > Diagnostics) starts the block timer, so the long-task line is measured', () => {
  lt.resetLongTasks();
  assert.equal(lt.longTaskDigest().measured, false);
  assert.equal(watchForReport(), true);
  assert.equal(lt.longTaskDigest().measured, true);
  assert.equal(lt.longTaskDigest().by, 'timer');
  lt.resetLongTasks();
});

test('a gap the page spent in the background says so, and is not counted as a held thread', () => {
  const slow = [frame(1692, 35_000, 25_721)];
  const r = perfReport(stats(slow), ctx({ measured: true, total: 0, rows: [{ at: 10_000, ms: 25_000, what: 'background' }, { at: 9_300, ms: 25_000, what: 'background' }] }));
  assert.match(r, /the page was in the background for/);
  assert.doesNotMatch(r, /main thread was held/);
});
