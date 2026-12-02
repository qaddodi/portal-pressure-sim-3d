// Production review P-01 (owner, 28 Nov): main ships only a commit whose full-suite result is on record and green (scripts/release-gate.mjs; `npm run release:check` writes the record).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gateProblem } from '../scripts/release-gate.mjs';
import { CORE_CHECKS } from '../scripts/nightly-record.mjs';

const core = Object.fromEntries(CORE_CHECKS.map((c) => [c.file, true]));
const ok = { commit: 'abcd1234', total: 5000, failing: 0, core, skipped: 1, unexpectedSkipsTotal: 0, unexpectedSkips: [] };

test('a green record for this commit, or for the commit before the record\'s own, lets main ship', () => {
  assert.equal(gateProblem(ok, 'abcd1234', []), '');
  assert.equal(gateProblem(ok, 'ffff0000', ['tests-status.json']), '', 'the record\'s own commit is the one allowed after the run');
});

test('no record, a red record, an unreadable one or a stale one stops it, each with a reason', () => {
  assert.match(gateProblem(null, 'abcd1234', []), /missing/);
  assert.match(gateProblem({}, 'abcd1234', []), /not a full-suite result/);
  assert.match(gateProblem({ ...ok, failing: 3 }, 'abcd1234', []), /3 failing/);
  assert.match(gateProblem({ ...ok, total: 0 }, 'abcd1234', []), /no tests/);
  assert.match(gateProblem(ok, 'ffff0000', ['src/a.ts', 'tests-status.json']), /1 file\(s\) changed since \(first: src\/a\.ts\)/);
  assert.match(gateProblem(ok, 'ffff0000', null), /shallow/);
});

test('green means the four core checks ran and passed and nothing skipped that may not: a record that cannot say is not a pass (review 2 Dec, F-03, F-06)', () => {
  const { core: _c, ...noCore } = ok;
  assert.match(gateProblem(noCore, 'abcd1234', []), /predates the core-check and skip record/);
  assert.match(gateProblem({ ...ok, core: { ...core, [CORE_CHECKS[1]!.file]: false } }, 'abcd1234', []), /core check did not run and pass.*Nothing outside its card/);
  assert.match(gateProblem({ ...ok, core: {} }, 'abcd1234', []), /core checks did not run and pass/);
  assert.match(gateProblem({ ...ok, unexpectedSkipsTotal: 2, unexpectedSkips: [{ file: 'tests/glsl-compile.test.ts', name: 'x', reason: 'no glslang' }] }, 'abcd1234', []), /2 test\(s\) skipped that may not.*glsl-compile/);
  const { unexpectedSkipsTotal: _u, ...noSkips } = ok;
  assert.match(gateProblem(noSkips as never, 'abcd1234', []), /no skip result/);
  assert.match(gateProblem({ ...ok, unexpectedSkipsTotal: -1 }, 'abcd1234', []), /no skip result/);
  assert.equal(gateProblem({ ...ok, skipped: 3 }, 'abcd1234', []), '', 'a skip the allow-list names does not stop it');
});

test('the nightly\'s own commit (its three record files) is the one commit allowed after the run', () => {
  assert.equal(gateProblem(ok, 'ffff0000', ['tests-status.json', 'tests-record.json', 'docs/nightly-record.md']), '');
});

test('the build on main runs the gate, the live checkout has its history, and there is no /beta/ (owner, 28 Nov: the preview is the beta)', () => {
  assert.match(readFileSync('scripts/build.mjs', 'utf8'), /if \(onMain\) \{ const why = checkRoot\(root\)/);
  const wf = readFileSync('.github/workflows/pages.yml', 'utf8');
  assert.match(wf, /fetch-depth: 0/);
  assert.match(wf, /branches: \[main, claude\/project-thread-ge1swr\]/);
  assert.doesNotMatch(wf, /beta/i);
  assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).scripts['release:check'], 'node scripts/release-check.mjs');
});
