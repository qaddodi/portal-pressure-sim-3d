// @ts-check

// The lines this branch adds or changes (13 Dec 2026). The lint used to keep two counter files in the repo (lint-allow.json, lint-long-lines.json): every thread that lowered a count
// edited the same file, so parallel pushes conflicted. The rule is now "a line you add or change must pass": the old hits are tolerated where they stand, and nothing is stored.
// A line that has a good reason to break a rule carries `lint-ok <rule>: <why>` itself, on the line or on the line above.
import { forkPoint } from './fork-counts.mjs';

/** @typedef {import('./fork-counts.mjs').Found} Found */
/** @typedef {Map<string, Set<number> | null>} Lines */

/** @typedef {{ touched: Lines | null, problem?: string, skipped?: boolean, base?: string, fork?: string }} Touched */

/** Parse `git diff -U0` text into { path: Set of new line numbers }. Pure, so tests/touched-lines.test.ts pins it. */
export function parseDiff(/** @type {unknown} */ text) {
  const out = /** @type {Map<string, Set<number> | null>} */ (new Map());
  let path = null;
  for (const l of String(text).split('\n')) {
    if (l.startsWith('+++ ')) { path = l.startsWith('+++ b/') ? l.slice(6) : null; if (path && !out.has(path)) out.set(path, new Set()); continue; }
    const m = path && l.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
    if (!m) continue;
    const start = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
    for (let i = 0; i < n; i++) /** @type {Set<number>} */ (out.get(/** @type {string} */ (path))).add(start + i);
  }
  return out;
}

/** True when line `n` (1-based) of `lines` or the line above it says `lint-ok <rule>`. */
export function lintOk(/** @type {string[]} */ lines, /** @type {number} */ n, /** @type {string} */ rule) {
  const re = new RegExp(`lint-ok:?\\s+${rule}\\b`);
  return [lines[n - 1], lines[n - 2]].some((l) => l != null && re.test(l));
}

/**
 * The lines the working tree adds or changes against the fork point with the integration branch (committed, staged, unstaged and untracked files; `paths` limits where git looks).
 * Returns { touched: Map<path, Set<line>>, base } or { touched: null, problem } when it cannot be known (no base branch, a shallow clone): that is a problem, never a quiet pass,
 * unless `PPS_SKIP_GIT=1` (then { touched: null, skipped: true }). @returns {Touched} */
export function touchedLines(/** @type {string} */ root, paths = ['src'], env = process.env) {
  const fp = forkPoint(root, env);
  if (fp.skipped) return { touched: null, skipped: true };
  if (fp.problem) return { touched: null, problem: fp.problem.replace('the file versions at the fork point could not be read', 'the lines you changed could not be found') };
  const diff = /** @type {Found} */ (fp).git('diff', '-U0', '--no-color', '--no-ext-diff', '-M', '-C', /** @type {Found} */ (fp).fork, '--', ...paths);
  if (diff == null) return { touched: null, problem: 'the lines you changed could not be found (git diff failed)' };
  const touched = parseDiff(diff);
  for (const f of (/** @type {Found} */ (fp).git('ls-files', '-z', '--others', '--exclude-standard', '--', ...paths) ?? '').split('\0').filter(Boolean)) touched.set(f, null);
    // (a new file: every line is yours)
  return { touched, base: /** @type {Found} */ (fp).base, fork: /** @type {Found} */ (fp).fork };
}

/** Is line `n` of `path` one the branch adds or changes? A new file (null) is all added. */
export const isTouched = (/** @type {Lines} */ touched, /** @type {string} */ path, /** @type {number} */ n) => { if (!touched.has(path)) return false;
  const s = /** @type {Set<number> | null} */ (touched.get(path)); return s === null || s.has(n); };
