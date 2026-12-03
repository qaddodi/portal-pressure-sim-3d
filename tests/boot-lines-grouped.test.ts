// The frame breakdown's background-slot rows: a tag that ran as many small jobs (the instruments' ladder, one a rung) is ONE row, so the panel is not a page of identical zero rows (2 Dec, iPhone ?perf).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootLines } from '../src/boot/boot-lines.ts';

test('slot rows of one tag are one row with the jobs counted and the worst step kept', () => {
  const row = (tag: string, steps: number, ms: number, worst: number) => ({ tag, slices: 1, steps, totalMs: ms, worstStepMs: worst, done: true });
  const lines = bootLines({ stamps: {}, firstByte: 0, late: { total: 0, rows: [] }, longTasks: { measured: true, by: 'timer', total: 0, rows: [] },
    slots: [row('ladder', 1, 2, 2), row('micro', 9, 40, 12), row('ladder', 1, 1, 7), row('ladder', 1, 0, 0)], parallelCompile: true } as never);
  const ladder = lines.filter((l) => l.startsWith('  slot:ladder'));
  assert.equal(ladder.length, 1);
  assert.match(ladder[0]!, /3 jobs, 3 slices, 3 steps, 3\.0 ms in all, worst step 7\.0 ms/);
  assert.equal(lines.filter((l) => l.startsWith('  slot:micro')).length, 1);
});
