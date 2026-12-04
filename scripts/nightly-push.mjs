// The nightly's push (coordinator, 4 Dec): the night's record goes to the integration branch, never to the branch the night ran on.
// The old step pulled and pushed claude/nightly, a branch nobody else moves; it went stale and the pull conflicted. Now the three record files are
// laid on the integration branch's newest commit with git plumbing (a temporary index: the working tree and the branch the night ran on are not touched),
// the night's row added to THAT branch's tests-record.json (so a row another night pushed is kept), and pushed as a fast-forward. A push that loses a race
// fetches again and lays the files again, up to four times. No branch is deleted.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addRow, renderRecord } from './nightly-record.mjs';

/** The branch the record is pushed to: the integration branch, which publishes the preview (AGENTS.md). */
export const RECORD_BRANCH = 'claude/project-thread-ge1swr';
/** The files the night writes, as paths in the repository. */
export const RECORD_FILES = ['tests-status.json', 'tests-record.json', 'docs/nightly-record.md'];

/** The three files' text for a night, laid on a branch whose record is `theirRows` (pure). */
export function recordFiles(theirRows, row, statusText) {
  const rows = addRow(Array.isArray(theirRows) ? theirRows : [], row);
  return { 'tests-status.json': statusText, 'tests-record.json': `${JSON.stringify(rows, null, 2)}\n`, 'docs/nightly-record.md': renderRecord(rows) };
}

/**
 * Push the night to `branch` on `remote`: fetch it, write the three files on its tip in a commit of their own, push that commit as a fast-forward.
 * Returns the pushed commit. Throws after `tries` lost races.
 */
export function pushRecord({ root, row, statusText, message, remote = 'origin', branch = RECORD_BRANCH, tries = 4, wait = () => {} }) {
  const git = (args, opts = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', ...opts }).trim();
  let last;
  for (let i = 0; i < tries; i++) {
    git(['fetch', remote, branch]);
    const tip = git(['rev-parse', 'FETCH_HEAD']);
    let theirs = [];
    try { theirs = JSON.parse(git(['show', `${tip}:tests-record.json`])); } catch { /* (no record on the branch yet: the night's row is the first) */ }
    const files = recordFiles(theirs, row, statusText);
    const dir = mkdtempSync(join(tmpdir(), 'nightly-index-'));
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };
    try {
      git(['read-tree', tip], { env });
      for (const [path, text] of Object.entries(files)) {
        const blob = git(['hash-object', '-w', '--stdin'], { input: text });
        git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], { env });
      }
      const tree = git(['write-tree'], { env });
      if (tree === git(['rev-parse', `${tip}^{tree}`])) return tip;
      const commit = git(['commit-tree', tree, '-p', tip, '-m', message]);
      try { git(['push', remote, `${commit}:refs/heads/${branch}`], { stdio: ['pipe', 'pipe', 'pipe'] }); return commit; }
      catch (e) { last = e; wait(i); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  throw new Error(`the record could not be pushed to ${branch} after ${tries} tries: ${String(last?.stderr ?? last?.message ?? last).trim()}`);
}
