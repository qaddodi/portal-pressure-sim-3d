// The lines this branch adds or changes (13 Dec 2026). The lint used to keep two counter files in the repo (lint-allow.json, lint-long-lines.json): every thread that lowered a count
// edited the same file, so parallel pushes conflicted. The rule is now "a line you add or change must pass": the old hits are tolerated where they stand, and nothing is stored.
// A line that has a good reason to break a rule carries `lint-ok <rule>: <why>` itself, on the line or on the line above.
import { execFileSync } from 'node:child_process';
import { baseRef, skipGit } from './frozen.mjs';

/** Parse `git diff -U0` text into { path: Set of new line numbers }. Pure, so tests/touched-lines.test.ts pins it. */
export function parseDiff(text) {
  const out = new Map();
  let path = null;
  for (const l of String(text).split('\n')) {
    if (l.startsWith('+++ ')) { path = l.startsWith('+++ b/') ? l.slice(6) : null; if (path && !out.has(path)) out.set(path, new Set()); continue; }
    const m = path && l.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
    if (!m) continue;
    const start = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
    for (let i = 0; i < n; i++) out.get(path).add(start + i);
  }
  return out;
}

/** True when line `n` (1-based) of `lines` or the line above it says `lint-ok <rule>`. */
export function lintOk(lines, n, rule) {
  const re = new RegExp(`lint-ok:?\\s+${rule}\\b`);
  return [lines[n - 1], lines[n - 2]].some((l) => l != null && re.test(l));
}

/**
 * The lines the working tree adds or changes against the fork point with the integration branch (committed, staged, unstaged and untracked files; `paths` limits where git looks).
 * Returns { touched: Map<path, Set<line>>, base } or { touched: null, problem } when it cannot be known (no base branch, a shallow clone): that is a problem, never a quiet pass,
 * unless `PPS_SKIP_GIT=1` (then { touched: null, skipped: true }).
 */
export function touchedLines(root, paths = ['src'], env = process.env) {
  const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }); } catch { return null; } };
  const cannot = (why) => (skipGit(env) ? { touched: null, skipped: true } : { touched: null, problem: `the lines you changed could not be found (${why}); fetch it (git fetch origin claude/project-thread-ge1swr), or set PPS_SKIP_GIT=1 to skip the git checks on purpose` });
  const base = baseRef(root);
  if (!base) return cannot('no origin/claude/project-thread-ge1swr or origin/main to compare with');
  const fork = (git('merge-base', base, 'HEAD') ?? '').trim();
  if (!fork) return cannot(`no fork point with ${base} (a shallow clone?)`);
  const diff = git('diff', '-U0', '--no-color', '--no-ext-diff', '-M', fork, '--', ...paths);
  if (diff == null) return cannot('git diff failed');
  const touched = parseDiff(diff);
  for (const f of (git('ls-files', '-z', '--others', '--exclude-standard', '--', ...paths) ?? '').split('\0').filter(Boolean)) touched.set(f, null);   // (a new file: every line is yours)
  return { touched, base, fork };
}

/** Is line `n` of `path` one the branch adds or changes? A new file (null) is all added. */
export const isTouched = (touched, path, n) => { if (!touched.has(path)) return false; const s = touched.get(path); return s === null || s.has(n); };
