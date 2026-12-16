// A test that walks the talks must say how many it walked (tests/walk-count.ts; review 16 Dec TEST-01 rule 2). The files still without a count are named in tests/walk-count-baseline.json, which only shrinks (scripts/frozen.mjs):
// add the count to a file and delete its name; a NEW walking test without one fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { walksWithoutCount } from './walk-count.ts';

test('every test that walks decks asserts how many it walked, except the named ones that are being fixed', () => {
  const files = readdirSync('tests').filter((f) => f.endsWith('.test.ts'));
  const bare = files.filter((f) => walksWithoutCount(readFileSync(`tests/${f}`, 'utf8'))).map((f) => `tests/${f}`).sort();
  const known = JSON.parse(readFileSync('tests/walk-count-baseline.json', 'utf8')).files as string[];
  assert.ok(files.length > 1500, `${files.length} test files looked at`);
  assert.deepEqual(bare.filter((f) => !known.includes(f)), [], 'a walking test with no count: assert how many decks, slides or beats it walked (assert.ok(looked > N, ...)) so it cannot pass having judged nothing');
  assert.deepEqual(known.filter((f) => !bare.includes(f)), [], 'these now assert a count (or no longer walk): delete them from tests/walk-count-baseline.json');
});
