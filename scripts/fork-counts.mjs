// @ts-check

// Ratchets without a stored number (13 Dec 2026). A ratchet used to keep a per-file count in a JSON file that every thread lowered, so parallel pushes conflicted on it. The same rule, "a file may not
// gain a hit", is judged here against the file as it was at the fork point with the integration branch (`git merge-base`): the old version is the allowance, and git already stores it. Only the files
// this branch changed are looked at, so it is fast, and nothing is written. A new file is judged against nothing (it starts clean); a renamed file against its old name.
//   const fk = forkContext(root);                       // { fork, changed } or { problem } / { skipped }
//   const { now, then } = versus(fk, files, countFiles);   // countFiles(list of { path, text }) -> { [path]: whatever the ratchet's judge reads }
//   judgeX(now, then).over                              // the ratchet's own judge, with `then` as its allowance
import { execFileSync } from 'node:child_process';
import { baseRef, skipGit } from './frozen.mjs';

/** @typedef {(...a: string[]) => string | null} Git */
/** @typedef {{ path: string, text: string }} SourceFile */

/** @typedef {{ fork: string, base: string, git: Git, skipped?: undefined, problem?: undefined }} Found */
/** @typedef {Found | { fork?: undefined, skipped: true, problem?: undefined } | { fork?: undefined, skipped?: undefined, problem: string }} ForkPoint */

/** @typedef {{ fork: string, base: string, changed: Map<string, string | null>, root: string, skipped?: undefined, problem?: undefined }} ForkContext */
/** @typedef {ForkContext | { changed?: undefined, fork?: string, base?: string, skipped?: boolean, problem?: string }} Fork */

/** The fork point with the integration branch, or why it is not known. Same rule as the frozen check: unknown is a problem, never a quiet pass, unless PPS_SKIP_GIT=1. */
/** @returns {ForkPoint} */
export function forkPoint(/** @type {string} */ root, env = process.env) {
  const git = (/** @type {string[]} */ ...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }); } catch { return null;
    } };
  const cannot = (/** @type {string} */ why) => /** @type {ForkPoint} */ (skipGit(env) ? { skipped: true } : {
    problem: `the file versions at the fork point could not be read (${why}); fetch it (git fetch origin claude/project-thread-ge1swr), or set PPS_SKIP_GIT=1 to skip the git checks on purpose` });
  const base = baseRef(root);
  if (!base) return cannot('no origin/claude/project-thread-ge1swr or origin/main to compare with');
  const fork = (git('merge-base', base, 'HEAD') ?? '').trim();
  if (!fork) return cannot(`no fork point with ${base} (a shallow clone?)`);
  return { fork, base, git };
}

/** The files this branch changed (committed, staged, unstaged, untracked) under `paths`: Map(new path -> old path at the fork, or null for a new file). */
export function changedMap(/** @type {string} */ root, /** @type {Found} */ fp, /** @type {string[]} */ paths) {
  const out = /** @type {Map<string, string | null>} */ (new Map());
  const diff = fp.git('diff', '--name-status', '-M', '-z', '--no-ext-diff', fp.fork, '--', ...paths);
  if (diff == null) return null;
  const parts = diff.split('\0');
  for (let i = 0; i < parts.length;) {
    const s = parts[i++];
    if (!s) continue;
    if (s[0] === 'R' || s[0] === 'C') { const from = parts[i++], to = parts[i++]; out.set(to, s[0] === 'R' ? from : null); }
    else { const p = parts[i++]; if (s[0] === 'A') out.set(p, null); else if (s[0] !== 'D') out.set(p, p); }
  }
  for (const f of (fp.git('ls-files', '-z', '--others', '--exclude-standard', '--', ...paths) ?? '').split('\0').filter(Boolean)) out.set(f, null);
  return out;
}

/** The text of each path at the fork point (null when it was not there), read with one `git cat-file --batch`. */
export function forkTexts(/** @type {string} */ root, /** @type {string} */ fork, /** @type {string[]} */ paths) {
  const out = /** @type {Map<string, string | null>} */ (new Map());
  if (!paths.length) return out;
  const buf = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: paths.map((p) => `${fork}:${p}\n`).join(''), maxBuffer: 1 << 29 });
  let at = 0;
  for (const p of paths) {
    const nl = buf.indexOf(10, at);
    const head = buf.toString('utf8', at, nl);
    at = nl + 1;
    if (/ missing$/.test(head)) { out.set(p, null); continue; }
    const size = Number(head.split(' ')[2]);
    out.set(p, buf.toString('utf8', at, at + size));
    at += size + 1;
  }
  return out;
}

/** What a ratchet needs: the changed files under `paths`, and the way to read an old version. */
/** @returns {Fork} */
export function forkContext(/** @type {string} */ root, paths = ['src', 'tests', 'scripts'], env = process.env) {
  const fp = forkPoint(root, env);
  if (!fp.fork) return fp;
  const changed = changedMap(root, fp, paths);
  if (!changed) return fp.skipped ? fp : { problem: 'git diff failed' };
  return { fork: fp.fork, base: fp.base, changed, root };
}

/**
 * Count the ratchet over the changed files now and over their versions at the fork point: { now, then }, both keyed by the current path. `files` is [{ path, text }] (every file the ratchet may judge,
 * or just the changed ones); `countFiles(list)` is the ratchet's own counting function. With no fork context both are empty, and the caller reports fk.problem.
 * @template T */
export function versus(/** @type {Fork} */ fk, /** @type {SourceFile[]} */ files, /** @type {(list: SourceFile[]) => T} */ countFiles) {
  if (!fk.changed) return { now: /** @type {T} */ ({}), then: /** @type {T} */ ({}) };
  const mine = files.filter((f) => fk.changed.has(f.path));
  const olds = forkTexts(fk.root, fk.fork, /** @type {string[]} */ ([...new Set(mine.map((f) => fk.changed.get(f.path)).filter(Boolean))]));
  const before = /** @type {SourceFile[]} */ (mine.map((f) => ({ path: f.path, text: olds.get(/** @type {string} */ (fk.changed.get(f.path))) })).filter((f) => f.text != null));
  return { now: countFiles(mine), then: countFiles(before) };
}

/** Every file under `prefix` at the fork point, as { path, text } (for a check that needs the whole old tree, like duplicate blocks). */
export function forkTree(/** @type {ForkContext} */ fk, /** @type {string} */ prefix, /** @type {(path: string) => boolean} */ keep = () => true) {
  const names = execFileSync('git', ['ls-tree', '-r', '--name-only', '-z', fk.fork, '--', prefix], { cwd: fk.root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((p) => p && keep(p));
  const texts = forkTexts(fk.root, fk.fork, names);
  return /** @type {SourceFile[]} */ (names.map((path) => ({ path, text: texts.get(path) })).filter((f) => f.text != null));
}
