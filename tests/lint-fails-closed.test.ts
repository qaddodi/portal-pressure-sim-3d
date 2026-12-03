import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// Review 3 Dec, CH-04: the lint's git-backed checks (conflict markers, big files, reachability, the frozen allowances) each sat in a `catch {}`, so a machine where git could not run passed them
// all without a word. Now a check that cannot run is a problem; PPS_SKIP_GIT=1 is the one deliberate skip, and the lint prints which checks it skipped.
const lint = (env: Record<string, string>) => spawnSync(process.execPath, ['scripts/lint.mjs'], { encoding: 'utf8', env: { ...env, PATH: '/nonexistent-no-git' } });

test('with no git, the lint fails and names every check that could not run', () => {
  const r = lint({});
  assert.notEqual(r.status, 0, 'a lint whose checks could not run does not pass');
  for (const check of ['tracked files', 'big files', 'reachability', 'frozen allowances']) assert.ok(r.stderr.includes(`${check}`) && r.stderr.includes('could not run'), `${check} is named (${r.stderr.slice(0, 400)})`);
});

test('PPS_SKIP_GIT=1 skips them on purpose and says which', () => {
  const r = lint({ PPS_SKIP_GIT: '1' });
  assert.ok(!r.stderr.includes('could not run'), r.stderr.slice(0, 400));
  assert.ok(r.stdout.includes('these checks did not run') && r.stdout.includes('frozen allowances') && r.stdout.includes('reachability'), r.stdout.slice(0, 400));
});
