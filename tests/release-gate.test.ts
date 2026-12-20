// Release gate (19 Dec, owner: "Forget about nightly runs"): main ships what went through the integration branch, whose every push passes the pre-push gate; no test record is read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INTEGRATION, checkRoot, gateProblem } from '../scripts/release-gate.mjs';

test('a commit on the integration branch, or one whose files were a commit of it, ships; anything else does not, with a reason', () => {
  const trees = new Set(['t1', 't2']);
  assert.equal(gateProblem({ onBranch: true, headTree: 'x', trees: null }), '');
  assert.equal(gateProblem({ onBranch: false, headTree: 't2', trees }), '', 'a squash lands the files of a commit the branch had');
  assert.match(gateProblem({ onBranch: false, headTree: 'other', trees }), /never were a commit of claude\/project-thread-ge1swr/);
  assert.match(gateProblem({ onBranch: null, headTree: 't1', trees }), /shallow/);
});

test('against a real repository: fast-forward and squash ship, a commit of other work does not', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-gate-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (file: string, text: string) => { writeFileSync(join(dir, file), text); git('add', '.'); git('-c', 'user.email=a@b.c', '-c', 'user.name=t', 'commit', '-q', '-m', text); };
  git('init', '-q', '-b', 'main'); commit('a', '1');
  git('checkout', '-q', '-b', INTEGRATION); commit('a', '2');
  git('update-ref', `refs/remotes/origin/${INTEGRATION}`, 'HEAD');
  git('checkout', '-q', 'main');
  assert.equal(checkRoot(`${dir}/`), '', 'main behind the branch is on its history: ships');
  git('merge', '-q', '--ff-only', INTEGRATION);
  assert.equal(checkRoot(`${dir}/`), '', 'a fast-forward of main to the integration tip ships');
  git('checkout', '-q', '-b', 'squash', 'HEAD~1'); git('checkout', '-q', INTEGRATION, '--', 'a'); git('-c', 'user.email=a@b.c', '-c', 'user.name=t', 'commit', '-q', '-m', 'squash');
  assert.equal(checkRoot(`${dir}/`), '', 'a squash with the tip\'s files ships');
  commit('b', 'other work');
  assert.match(checkRoot(`${dir}/`), /never were a commit/);
});

test('the build on main runs the gate, the live checkout has its history, nothing reads a test record, and there is no /beta/', () => {
  assert.match(readFileSync('scripts/build.mjs', 'utf8'), /if \(onMain\) \{\n  const gate = checkRelease\(root/);
  const wf = readFileSync('.github/workflows/pages.yml', 'utf8');
  assert.match(wf, /branches: \[main, claude\/project-thread-ge1swr\]/);
  assert.doesNotMatch(wf, /beta/i);
  const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
  assert.equal(scripts.nightly, undefined); assert.equal(scripts['release:check'], undefined);
});

test('deploy lint reports missing base refs and still fails on a genuine lint error', async () => {
  const { deployLint } = await import('../scripts/deploy-lint.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'deploy-lint-'));
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'test');
  const env = { PATH: process.env.PATH };
  const plan = deployLint(dir, env);
  assert.equal(plan.env.PPS_SKIP_GIT, '1');
  assert.equal('PPS_SKIP_GIT' in env, false);
  assert.equal(plan.label(0), 'lint ok (git checks skipped: no base branch)');
  assert.equal(plan.label(1), 'lint failed (git checks skipped: no base branch)');
  for (const branch of ['main', INTEGRATION]) {
    const ref = 'refs/remotes/origin/' + branch;
    git('update-ref', ref, 'HEAD');
    const full = deployLint(dir, plan.env);
    assert.equal(full.env.PPS_SKIP_GIT, undefined);
    assert.equal(full.label(0), 'lint ok');
    assert.equal(full.label(1), 'lint failed');
    git('update-ref', '-d', ref);
  }
});
