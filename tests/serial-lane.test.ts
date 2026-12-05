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

// (root-cause audit, 5 Dec 2026: lane files still failed in pre-push and passed alone, because a cloud container shares its host's CPU. A lane file judges its
// time through tests/timing.ts, which measures a run over its budget again, fresh, before failing. The files below still time by hand; the list only shrinks.)
const TIMES_BY_HAND = ['tests/ascites-hull.test.ts', 'tests/boot-work-budget.test.ts', 'tests/labels-solve-sliced.test.ts', 'tests/liver-nod-texture-sliced.test.ts',
  'tests/lobule-ease-no-rebuild.test.ts', 'tests/lobule-first-plate-off-page.test.ts', 'tests/micro-not-in-frame.test.ts', 'tests/organ-depth.test.ts', 'tests/skin-mesh.test.ts',
  'tests/slide-change-repeat-step.test.ts', 'tests/tamponade-soft-balloon.test.ts', 'tests/skin-baked.test.ts'];
test('every file in the serial lane times through tests/timing.ts, beyond the ones still to move', () => {
  const by = lane.filter((f) => !readFileSync(f, 'utf8').includes("from './timing.ts'"));
  assert.deepEqual(by.filter((f) => !TIMES_BY_HAND.includes(f)), [], 'a timed test measures through tests/timing.ts (steady), so a stalled CPU is measured again before it fails');
  assert.deepEqual(TIMES_BY_HAND.filter((f) => !by.includes(f)), [], 'a file now times through tests/timing.ts: take it off the list');
});
