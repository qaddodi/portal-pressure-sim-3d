// The nightly record's pure parts: one row a night, green only when the four core checks passed and the full suite had 0 failing; a second run of the same night replaces the first; the table says what failed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORE_CHECKS, KEEP_ROWS, addRow, easternOf, renderRecord, rowOf } from '../scripts/nightly-record.mjs';

const allOk = Object.fromEntries(CORE_CHECKS.map((c) => [c.file, { ok: true, seconds: 3 }]));
const status = (failing: number, commit = 'abc12345', date = '2026-11-29T04:10:00Z') => ({ commit, date, total: 1200, failing, minutes: 41, skipped: 1, unexpectedSkipsTotal: 0, unexpectedSkips: [], failures: failing ? [{ file: 'tests/x.test.ts', line: 7, name: 'a > b' }] : [] });

test('a night is green only when every core check passed and the full suite had 0 failing', () => {
  assert.equal(rowOf(allOk, status(0)).result, 'green');
  assert.equal(rowOf(allOk, status(2)).result, 'red');
  assert.equal(rowOf({ ...allOk, [CORE_CHECKS[2]!.file]: { ok: false, seconds: 1 } }, status(0)).result, 'red', 'a core check that failed makes the night red');
  assert.equal(rowOf({}, status(0)).result, 'red', 'no core result is no pass');
  assert.equal(rowOf(allOk, null as never).result, 'red', 'no full-suite result is no pass');
});

test('a night with a skip the allow-list does not name is red, and so is one that cannot say (a gate that skipped did not run)', () => {
  const skipped = { ...status(0), skipped: 2, unexpectedSkipsTotal: 1, unexpectedSkips: [{ file: 'tests/glsl-compile.test.ts', name: 'vessel compiles', reason: 'glslang is not installed' }] };
  const row = rowOf(allOk, skipped);
  assert.equal(row.result, 'red');
  assert.equal(row.unexpectedSkips, 1);
  const { skipped: _s, unexpectedSkipsTotal: _u, unexpectedSkips: _l, ...old } = status(0);
  assert.equal(rowOf(allOk, old).result, 'red', 'a status that records no skips vouches for nothing');
  const md = renderRecord([row]);
  assert.ok(md.includes('1 UNEXPECTED'), md);
  const at = md.indexOf('Skipped in the latest night, and not allowed to (1)');
  assert.ok(at >= 0 && md.indexOf('tests/glsl-compile.test.ts', at) > at && md.indexOf('glslang is not installed', at) > at, md);
  assert.ok(renderRecord([rowOf(allOk, status(0))]).includes('| 1 |\n'), 'an allowed skip is counted and not a failure');
});

test('the record keeps the newest first, one row for a night and a commit, and at most KEEP_ROWS', () => {
  let rows = addRow([], rowOf(allOk, status(0, 'aaa11111', '2026-11-28T04:00:00Z')));
  rows = addRow(rows, rowOf(allOk, status(1, 'bbb22222', '2026-11-29T04:00:00Z')));
  rows = addRow(rows, rowOf(allOk, status(0, 'bbb22222', '2026-11-29T07:00:00Z')));
  assert.deepEqual(rows.map((r) => `${r.commit} ${r.result}`), ['bbb22222 green', 'aaa11111 green'], 'the second run of the night replaced the first');
  for (let i = 0; i < KEEP_ROWS + 10; i++) rows = addRow(rows, rowOf(allOk, status(0, `c${String(i).padStart(7, '0')}`, new Date(Date.UTC(2026, 0, 1 + i)).toISOString())));
  assert.equal(rows.length, KEEP_ROWS);
});

test('the table names the result, the four checks, the full suite and what failed; times are Eastern', () => {
  const md = renderRecord(addRow([], rowOf({ ...allOk, [CORE_CHECKS[0]!.file]: { ok: false, seconds: 1 } }, status(3))));
  assert.match(md, /\*\*Latest: RED\*\*/);
  for (const c of CORE_CHECKS) assert.ok(md.includes(c.name), c.name);
  assert.match(md, /\| FAIL \| pass \| pass \| pass \| 3 failing of 1200 \(41 min\) \|/);
  assert.match(md, /`tests\/x\.test\.ts:7`  a > b/);
  assert.equal(easternOf('2026-11-29T04:10:00Z'), '28 Nov 11:10 PM');
  assert.match(renderRecord([]), /No night has run yet/);
});

test('npm run nightly is the one command, it never uses Actions, a browser or a GPU, and release:check is untouched', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts.nightly, 'node scripts/nightly-check.mjs');
  assert.equal(pkg.scripts['release:check'], 'node scripts/release-check.mjs');
  const src = readFileSync('scripts/nightly-check.mjs', 'utf8');
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /playwright|puppeteer|chromium|layout-check|\.github|gh workflow/);
});
