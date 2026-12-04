// The nightly pushes its record to the integration branch, laid on that branch's newest commit (coordinator, 4 Dec): the branch the night ran on is never
// pulled, a row another night pushed is kept, and a push that loses a race lays the files again on the new tip. Temporary repositories, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RECORD_BRANCH, pushRecord, recordFiles } from '../scripts/nightly-push.mjs';
import { CORE_CHECKS, rowOf } from '../scripts/nightly-record.mjs';

const git = (cwd: string, ...a: string[]) => execFileSync('git', a, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } }).trim();
const allOk = Object.fromEntries(CORE_CHECKS.map((c) => [c.file, { ok: true, seconds: 1 }]));
const rowAt = (commit: string, date: string) => rowOf(allOk, { commit, date, total: 10, failing: 0, minutes: 1, skipped: 0, unexpectedSkipsTotal: 0, unexpectedSkips: [], failures: [] });

function repos() {
  const base = mkdtempSync(join(tmpdir(), 'nightly-push-'));
  const remote = join(base, 'remote.git'), work = join(base, 'work'), other = join(base, 'other');
  git(base, 'init', '-q', '--bare', remote);
  git(base, 'clone', '-q', remote, work);
  writeFileSync(join(work, 'app.txt'), 'app\n');
  writeFileSync(join(work, 'tests-record.json'), JSON.stringify([rowAt('old00000', '2026-12-01T04:00:00Z')]));
  git(work, 'add', '.'); git(work, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base');
  git(work, 'push', '-q', 'origin', `HEAD:refs/heads/${RECORD_BRANCH}`);
  git(work, 'push', '-q', 'origin', 'HEAD:refs/heads/claude/nightly');
  git(base, 'clone', '-q', remote, other);
  return { base, remote, work, other };
}

test('the record goes to the integration branch, on its newest commit, keeping the rows already there; the night branch is untouched', () => {
  const { base, remote, work, other } = repos();
  try {
    // (someone else moved the integration branch since the night started)
    git(other, 'checkout', '-q', RECORD_BRANCH);
    writeFileSync(join(other, 'app.txt'), 'app moved on\n');
    git(other, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'later work');
    git(other, 'push', '-q', 'origin', RECORD_BRANCH);
    const nightBefore = git(remote, 'rev-parse', 'refs/heads/claude/nightly');
    const row = rowAt('new11111', '2026-12-04T04:00:00Z');
    const pushed = pushRecord({ root: work, row, statusText: '{"failing":0}\n', message: 'Nightly GREEN' });
    assert.equal(git(remote, 'rev-parse', `refs/heads/${RECORD_BRANCH}`), pushed);
    assert.equal(git(remote, 'show', `${pushed}:app.txt`), 'app moved on', 'laid on the newest commit, nothing of it undone');
    const rows = JSON.parse(git(remote, 'show', `${pushed}:tests-record.json`));
    assert.deepEqual(rows.map((r: { commit: string }) => r.commit), ['new11111', 'old00000']);
    assert.equal(git(remote, 'show', `${pushed}:tests-status.json`), '{"failing":0}');
    assert.match(git(remote, 'show', `${pushed}:docs/nightly-record.md`), /new11111/);
    assert.equal(git(remote, 'rev-parse', 'refs/heads/claude/nightly'), nightBefore, 'the night branch is neither pulled nor moved nor deleted');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('a push that loses a race fetches again and lays the record on the new tip', () => {
  const { base, remote, work, other } = repos();
  try {
    git(other, 'checkout', '-q', RECORD_BRANCH);
    let raced = false;
    // (the first push is beaten: another commit lands between our fetch and our push)
    const hook = join(remote, 'hooks', 'pre-receive');
    writeFileSync(hook, '#!/bin/sh\nif [ ! -f "$GIT_DIR/raced" ]; then touch "$GIT_DIR/raced"; exit 1; fi\nexit 0\n', { mode: 0o755 });
    const pushed = pushRecord({ root: work, row: rowAt('new22222', '2026-12-04T05:00:00Z'), statusText: '{}\n', message: 'Nightly RED', wait: () => {
      raced = true;
      writeFileSync(join(other, 'app.txt'), 'raced\n');
      git(other, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'race');
      git(other, 'push', '-q', 'origin', RECORD_BRANCH);
    } });
    assert.ok(raced);
    assert.equal(git(remote, 'show', `${pushed}:app.txt`), 'raced');
    assert.equal(git(remote, 'rev-parse', `refs/heads/${RECORD_BRANCH}`), pushed);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('recordFiles adds the night to the branch record and renders the table from it', () => {
  const files = recordFiles([rowAt('a', '2026-12-01T00:00:00Z')], rowAt('b', '2026-12-02T00:00:00Z'), 's\n');
  assert.deepEqual(JSON.parse(files['tests-record.json']).map((r: { commit: string }) => r.commit), ['b', 'a']);
  assert.equal(files['tests-status.json'], 's\n');
  assert.ok(files['docs/nightly-record.md'].includes('**Latest: GREEN** at b'));
});

test('nightly-check pushes through pushRecord and never pulls', () => {
  const src = readFileSync(new URL('../scripts/nightly-check.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('pushRecord('));
  assert.ok(!/git\('pull'/.test(src) && !/'push', 'origin'/.test(src));
});
