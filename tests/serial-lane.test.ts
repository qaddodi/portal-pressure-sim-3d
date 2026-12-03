// Review 3 Dec, item 3: the nightly was red on wall-clock budgets that pass alone (the full run gave four files a shared CPU). Files that judge milliseconds run alone, one at a time, after the parallel pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { testPasses } from '../scripts/serial-lane.mjs';

const lane: string[] = JSON.parse(readFileSync('tests/serial-lane.json', 'utf8')).files;
const all = readdirSync('tests').filter((f) => f.endsWith('.test.ts')).map((f) => `tests/${f}`);

test('every file in the serial lane exists, once', () => {
  assert.ok(lane.length >= 10);
  assert.equal(new Set(lane).size, lane.length, 'no file listed twice');
  for (const f of lane) assert.ok(existsSync(f), `${f} is gone: delete its entry`);
});

test('the parallel pass leaves the lane out, the lane runs one at a time, and every file runs exactly once', () => {
  const [par, ser] = testPasses(all, lane, 8);
  assert.equal(par.concurrency, 8); assert.equal(ser.concurrency, 1);
  assert.ok(par.files.every((f) => !lane.includes(f)));
  assert.deepEqual([...par.files, ...ser.files].sort(), [...all].sort());
  assert.equal(testPasses(all, lane, 1)[0]!.concurrency, 2, 'a one-core machine still runs two at a time');
});
