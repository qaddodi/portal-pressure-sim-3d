// scripts/touched-lines.mjs (13 Dec 2026): the lint judges the lines a branch adds or changes, so no counter file is kept (lint-allow.json and lint-long-lines.json made every pair of parallel pushes conflict).
// The diff reading is pinned on plain text; the git side on a throwaway repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isTouched, lintOk, parseDiff, touchedLines } from '../scripts/touched-lines.mjs';

test('a -U0 diff gives the new line numbers of every hunk, one file at a time', () => {
  const diff = ['diff --git a/src/a.ts b/src/a.ts', '--- a/src/a.ts', '+++ b/src/a.ts', '@@ -3,2 +3,3 @@ x', '+a', '+b', '+c', '@@ -10 +12 @@', '+d', '@@ -20,2 +21,0 @@', '-gone', '-gone',
    'diff --git a/src/b.ts b/src/b.ts', '--- /dev/null', '+++ b/src/b.ts', '@@ -0,0 +1,2 @@', '+x', '+y', 'diff --git a/src/c.ts b/src/c.ts', '--- a/src/c.ts', '+++ /dev/null', '@@ -1 +0,0 @@', '-z'].join('\n');
  const t = parseDiff(diff) as Map<string, Set<number>>;
  assert.deepEqual([...t.get('src/a.ts')!].sort((a, b) => a - b), [3, 4, 5, 12], 'a pure deletion adds no line');
  assert.deepEqual([...t.get('src/b.ts')!], [1, 2]);
  assert.equal(t.has('src/c.ts'), false, 'a deleted file has nothing to judge');
  assert.equal(isTouched(t, 'src/a.ts', 4), true);
  assert.equal(isTouched(t, 'src/a.ts', 6), false);
  assert.equal(isTouched(t, 'src/other.ts', 1), false);
});

test('lint-ok names the rule, on the line or on the line above', () => {
  const lines = ['a', '// lint-ok long-line: a URL', 'b', 'c // lint-ok unsafe-cast: why'];
  assert.equal(lintOk(lines, 3, 'long-line'), true);
  assert.equal(lintOk(lines, 3, 'unsafe-cast'), false, 'another rule is not excused');
  assert.equal(lintOk(lines, 4, 'unsafe-cast'), true);
  assert.equal(lintOk(lines, 1, 'long-line'), false);
});

test('on a real repository: only what the branch added or changed since the fork point is touched, and an unknown base is a problem unless PPS_SKIP_GIT=1', () => {
  const dir = mkdtempSync(`${tmpdir()}/touched-`);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '-b', 'main'); git('config', 'user.email', 't@t'); git('config', 'user.name', 't'); git('config', 'commit.gpgsign', 'false');
  mkdirSync(`${dir}/src`);
  writeFileSync(`${dir}/src/a.ts`, 'one\ntwo\nthree\n');
  git('add', '.'); git('commit', '-qm', 'base');
  assert.ok((touchedLines(dir, ['src'], {}) as { problem?: string }).problem, 'no origin branch to compare with is a problem');
  assert.equal((touchedLines(dir, ['src'], { PPS_SKIP_GIT: '1' }) as { skipped?: boolean }).skipped, true);
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('checkout', '-qb', 'work');
  writeFileSync(`${dir}/src/a.ts`, 'one\nTWO\nthree\nfour\n');
  git('commit', '-qam', 'edit');
  writeFileSync(`${dir}/src/new.ts`, 'n\n');
  writeFileSync(`${dir}/src/a.ts`, 'one\nTWO\nthree\nfour\nfive\n');
  const { touched } = touchedLines(dir, ['src'], {}) as { touched: Map<string, Set<number> | null> };
  assert.deepEqual([...touched.get('src/a.ts')!].sort(), [2, 4, 5], 'committed and uncommitted changes, not the line that stayed');
  assert.equal(touched.get('src/new.ts'), null, 'an untracked file is all yours');
  assert.equal(isTouched(touched, 'src/new.ts', 99), true);
});
