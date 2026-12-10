// Frozen allowances (scripts/frozen.mjs, review 2 Dec, F-04): an allowance that was raised by hand three times stopped nothing. Against the branch this one forks from, no number rises, no key and no
// list item is added; only a commit trailer that names the file lets one rise. The comparison is pure, so it is pinned here on plain JSON; the git side is pinned on a throwaway repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { FROZEN, SUM_ONLY, TRAILER, checkFrozen, frozenProblems, raisedPaths, risesOf } from '../scripts/frozen.mjs';

test('a number that rose, a key that is new and a list item that is new are rises; going down, away or reordering are not', () => {
  assert.deepEqual(risesOf({ a: 3, b: 1 }, { a: 3, b: 1 }), []);
  assert.deepEqual(risesOf({ a: 3 }, { a: 2 }), [], 'lower is the point');
  assert.deepEqual(risesOf({ a: 3, b: 1 }, { a: 3 }), [], 'a key that went away is fine');
  assert.deepEqual(risesOf({ a: 3 }, { a: 4 }), ['a rose from 3 to 4']);
  assert.deepEqual(risesOf({ a: 3 }, { a: 3, b: 0 }), ['b is new'], 'a new key is a rise even at zero: an unlisted test file is allowed none');
  assert.deepEqual(risesOf({ code: { x: 2 } }, { code: { x: 2, y: 1 } }), ['code.y is new']);
  assert.deepEqual(risesOf({ code: { x: 2 } }, { code: { x: 3 } }), ['code.x rose from 2 to 3']);
  assert.deepEqual(risesOf({ list: ['a', 'b'] }, { list: ['b', 'a'] }), []);
  assert.deepEqual(risesOf({ list: ['a'] }, { list: ['a', 'b'] }), ['list gained "b"']);
  assert.deepEqual(risesOf({ code: {}, why: { 'a.css': 'because' } }, { code: {}, why: { 'a.css': 'because', 'b.css': 'because too' } }), [], 'the why map is prose too: a reason added for a listed file is not a raise');
  assert.deepEqual(risesOf({ _note: 'old words' }, { _note: 'new words', a: 1 }), ['a is new'], 'prose under a key that starts with _ is not an allowance');
  assert.deepEqual(risesOf({ 'tests/csp.test.ts': 'dist' }, { 'tests/csp.test.ts': 'dist', 'tests/new.test.ts': 'a reason' }), ['tests/new.test.ts is new'], 'a new entry is a rise, whatever it holds');
});

test('frozenProblems names the file and the way out; a trailer for that file lets it rise, one for another does not; a file with no earlier version starts its own allowance', () => {
  const files = ['a.json', 'b.json', 'c.json'];
  const now = (f: string) => ({ 'a.json': '{"x":5}', 'b.json': '{"y":2}', 'c.json': '{"z":1}' } as Record<string, string>)[f]!;
  const then = (f: string) => ({ 'a.json': '{"x":4}', 'b.json': '{"y":2}', 'c.json': null } as Record<string, string | null>)[f] ?? null;
  const p = frozenProblems(files, now, then);
  assert.equal(p.length, 1);
  assert.ok(p[0]!.startsWith('a.json is frozen and went up (1): x rose from 4 to 5.') && p[0]!.includes('Allowance-Raise: a.json'), p[0]);
  assert.deepEqual(frozenProblems(files, now, then, new Set(['a.json'])), []);
  assert.equal(frozenProblems(files, now, then, new Set(['b.json'])).length, 1);
  assert.equal(frozenProblems(['a.json'], () => '{nope', () => '{}')[0], 'a.json: not valid JSON');
});

test('the trailer is read from a log: one path per line, and the reason after it is free text', () => {
  const log = `Fix a thing\n\nBody.\n${TRAILER}: tests/source-grep-allow.json owner decided on 2 Dec: the pre-push never ran it\n\nOther commit\n${TRAILER}: tests/pop-allow.json  because\nNot a trailer: ${TRAILER}: tests/x.json\n`;
  assert.deepEqual([...raisedPaths(log)].sort(), ['tests/pop-allow.json', 'tests/source-grep-allow.json']);
  assert.equal(raisedPaths('nothing here').size, 0);
});

test('the frozen files are the grep allowance, the pop allowance and the two lists the pre-push and the nightly lean on, and every one exists and is valid JSON', () => {
  assert.deepEqual([...FROZEN].sort(), ['scripts/boot-budget.json', 'scripts/lint-allow.json', 'scripts/lint-css-shape.json', 'scripts/lint-instrument-prefix.json', 'scripts/lint-js-baseline.json', 'scripts/lint-long-lines.json', 'scripts/lint-raw-space.json', 'scripts/lint-reduced-motion.json', 'tests/budgets.json', 'tests/chosen-paint-allow.json', 'tests/contrast-baseline.json', 'tests/dup-blocks-baseline.json', 'tests/global-slow.json', 'tests/important-baseline.json', 'tests/may-skip.json', 'tests/pop-allow.json', 'tests/raw-media-baseline.json', 'tests/snap-allow.json', 'tests/source-grep-allow.json', 'tests/tap-size-baseline.json', 'tests/type-in-code.json', 'tests/type-ratchet.json', 'tests/unreachable-allow.json']);
  for (const f of FROZEN) assert.doesNotThrow(() => JSON.parse(readFileSync(f, 'utf8')), f);
});

test('the long-line allowance is frozen by its total: a move between files passes, a rise in the total does not (audit 10 Dec, 5.2)', () => {
  const f = 'scripts/lint-long-lines.json';
  assert.ok(SUM_ONLY.has(f));
  const was = JSON.stringify({ 'src/a.ts': 4 });
  const check = (now: object) => frozenProblems([f], () => JSON.stringify(now), () => was);
  assert.deepEqual(check({ 'src/a.ts': 1, 'src/a-part.ts': 3 }), [], 'a file split in parts');
  assert.equal(check({ 'src/a.ts': 4, 'src/b.ts': 1 }).length, 1, 'a new long line');
  assert.equal(frozenProblems(['scripts/lint-allow.json'], () => JSON.stringify({ 'unsafe-cast': 308 }), () => JSON.stringify({ 'unsafe-cast': 307 })).length, 1, 'lint-allow is frozen per rule');
});

test('on a real repository: a raise is caught against the fork point, a trailer in the commits since lets it through, a drop is fine', () => {
  const dir = mkdtempSync(`${tmpdir()}/frozen-`);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '-b', 'main'); git('config', 'user.email', 't@t'); git('config', 'user.name', 't'); git('config', 'commit.gpgsign', 'false');
  mkdirSync(`${dir}/tests`);
  const put = (n: number) => writeFileSync(`${dir}/tests/source-grep-allow.json`, JSON.stringify({ 'tests/a.test.ts': n }));
  put(4); git('add', '.'); git('commit', '-qm', 'base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('checkout', '-qb', 'work');
  const only = ['tests/source-grep-allow.json'];
  assert.deepEqual(checkFrozen(dir, only).problems, [], 'unchanged');
  put(3); assert.deepEqual(checkFrozen(dir, only).problems, [], 'a drop');
  put(5); const raised = checkFrozen(dir, only);
  assert.equal(raised.base, 'origin/main'); assert.equal(raised.problems.length, 1, 'a raise, even before it is committed');
  git('add', '.'); git('commit', '-qm', 'raise it');
  assert.equal(checkFrozen(dir, only).problems.length, 1, 'committed without the trailer');
  put(5); git('commit', '-q', '--allow-empty', '-m', `raise it, decided\n\n${TRAILER}: tests/source-grep-allow.json owner, 2 Dec`);
  assert.deepEqual(checkFrozen(dir, only).problems, [], 'with the trailer in a commit since the fork');
  const lone = mkdtempSync(`${tmpdir()}/frozen-none-`);
  execFileSync('git', ['init', '-q'], { cwd: lone });
  // (review 3 Dec, CH-04: a check that could not run fails closed; PPS_SKIP_GIT=1 is the one deliberate skip)
  const none = checkFrozen(lone, only, {});
  assert.equal(none.base, ''); assert.equal(none.problems.length, 1, 'nothing to compare with is a problem, never a pass');
  assert.ok(none.problems[0]!.includes('could not run'));
  assert.deepEqual(checkFrozen(lone, only, { PPS_SKIP_GIT: '1' }), { problems: [], base: '', skipped: true }, 'skipped only on purpose');
});

test('the lint runs the freeze and the grep ratchet, so the pre-push sees them', () => {
  const lint = readFileSync('scripts/lint.mjs', 'utf8');
  assert.ok(lint.includes("import { checkFrozen, skipGit } from './frozen.mjs'") && lint.includes('checkFrozen(root)'));
  assert.ok(lint.includes('judgeGreps(countAll(root), readAllowance())'));
});
