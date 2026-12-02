// The release gate (production review P-01, owner 28 Nov: "Both"). `main` ships only a commit whose full test run is on record: tests-status.json, written by
// scripts/tests-daily.mjs, committed by `npm run release:check`, naming the commit it ran on and a count of failing tests of 0. The build on main (scripts/build.mjs) refuses
// to ship without it. The file's own commit is the one commit allowed after the run (it cannot name itself), so the gate accepts HEAD when nothing but the record's own files changed since.
// A record is a pass only when (review 2 Dec, F-03, F-06): the full suite had 0 failing, each of the four core checks ran and passed (a record with no per-check result is not a pass), and no test
// SKIPPED that tests/may-skip.json does not allow (a gate that skipped did not run). A record from before skips were recorded names neither, so it does not open the gate: run `npm run release:check` again.
/** The files a record's own commit may change (the nightly commits all three; release:check only the first). */
export const RECORD_FILES = ['tests-status.json', 'tests-record.json', 'docs/nightly-record.md'];
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { CORE_CHECKS } from './nightly-record.mjs';

/** Why this status does not allow a release, or '' when it does. `changed` is the list of files that differ between status.commit and HEAD, or null when git cannot say. */
export function gateProblem(status, head, changed) {
  if (!status || typeof status !== 'object') return 'tests-status.json is missing: run `npm run release:check` and commit its result';
  if (!Number.isInteger(status.failing) || !Number.isInteger(status.total) || typeof status.commit !== 'string') return 'tests-status.json is not a full-suite result';
  if (status.failing !== 0) return `the full suite had ${status.failing} failing at ${status.commit}`;
  if (status.total < 1) return 'tests-status.json records no tests';
  const core = status.core && typeof status.core === 'object' ? status.core : null;
  if (!core) return 'tests-status.json predates the core-check and skip record: run `npm run release:check` again';
  const notCore = CORE_CHECKS.filter((c) => core[c.file] !== true);
  if (notCore.length) return `core check${notCore.length > 1 ? 's' : ''} did not run and pass at ${status.commit}: ${notCore.map((c) => c.name).join(', ')}`;
  if (status.unexpectedSkipsTotal !== 0) return status.unexpectedSkipsTotal > 0 ? `${status.unexpectedSkipsTotal} test(s) skipped that may not (a gate that skips did not run): ${(status.unexpectedSkips ?? []).slice(0, 3).map((k) => k.file).join(', ')}` : 'tests-status.json records no skip result: run `npm run release:check` again';
  if (head.startsWith(status.commit) || status.commit.startsWith(head)) return '';
  if (changed === null) return `tests-status.json names ${status.commit}, which this checkout cannot compare with ${head} (a shallow clone?)`;
  const other = changed.filter((f) => !RECORD_FILES.includes(f));
  return other.length ? `the full suite ran at ${status.commit}, and ${other.length} file(s) changed since (first: ${other[0]}): run \`npm run release:check\` again` : '';
}

/** Reads the status file and git in `root`; returns the problem or ''. */
export function checkRoot(root) {
  const file = `${root}tests-status.json`;
  let status = null;
  if (existsSync(file)) { try { status = JSON.parse(readFileSync(file, 'utf8')); } catch { status = {}; } }
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  let head = '', changed = null;
  try { head = git('rev-parse', '--short=8', 'HEAD'); } catch { head = ''; }
  if (status?.commit) { try { changed = git('diff', '--name-only', status.commit, 'HEAD').split('\n').filter(Boolean); } catch { changed = null; } }
  return gateProblem(status, head, changed);
}
