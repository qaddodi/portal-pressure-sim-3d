// @ts-check

// Frozen allowances (review 2 Dec, F-04: the source-grep allowance was raised by hand three times, 2,097 -> 2,662, and a ratchet that is raised when it blocks stops nothing).
// A frozen file is an allowance that may only go DOWN: against the version on the branch this one forked from, no number rises, no key and no list item is added. The check reads git's own record,
// not a number kept beside the file, because a number kept beside it can be edited in the same commit. Pure functions here, so tests/frozen.test.ts pins them; scripts/lint.mjs runs them (so the pre-push sees them).
//
// The one way up is a commit trailer that names the file and the reason, written when the owner has decided it (a raise needs the same decision as a release):
//     Allowance-Raise: tests/source-grep-allow.json  owner decided on 2 Dec 2026: <why>
// The trailer exempts that one file for that commit range and shows in `git log`, so a raise is a deliberate, findable act and never an accident of a thread that was blocked.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The allowances that may only go down. Each is read as JSON; `_note` keys and a top-level `why` (prose) are ignored. */
export const FROZEN = [
  'tests/pop-allow.json',           // nodes that vanish in one frame (tests/no-pop.test.ts)
  'tests/global-slow.json',         // tree-wide test files the pre-push leaves to the full run by hand because they are slow (scripts/global-checks.mjs)
  'tests/may-skip.json',            // test files that may skip, with the reason (scripts/tests-status.mjs, unexpectedSkips)
  'tests/tap-size-baseline.json',   // controls under 44 touch / 36 mouse, and by how much (tests/tap-size.test.ts)
  'tests/tap-measured.json',        // the same, as rendered hit boxes, per kind of screen (scripts/layout-check.mjs)
  'tests/unreachable-allow.json',   // files under src/ that src/entry.ts cannot reach and that stay on purpose (scripts/reachability.mjs, the lint's reachability rule; dead-code audit 3 Dec)
  'tests/contrast-baseline.json',   // text colours under 4.5:1 on a ground, per look (scripts/contrast-pairs.mjs; review 4 Dec, C-17)
  'tests/contrast-quarantine.json', // text colours the contrast walk read for the first time on 16 Dec and the inks it cannot judge, with an owner (scripts/contrast-pairs.mjs judgeContrast; review COL-03)
  'tests/card-words-ceiling.json',  // the most running words a slide's card carries (tests/card-words.ts); only comes down
  'tests/walk-count-baseline.json', // test files that walk decks without asserting how many (tests/walk-count.ts); names only leave
  'tests/budgets.json',            // every ceiling a test tolerates (counts, shares, ms, files, degrees), read by tests through tests/budgets.ts; tests/budgets-not-inline.test.ts fails on one declared inline (review 5 Dec, daab307cf raised three to get green)
  // (audit 10 Dec, 5.2: allowances the lint and tests read were not frozen, so a thread could raise them by hand; lint-allow.json and lint-long-lines.json left on 13 Dec: the lint now judges the lines a branch changes, scripts/touched-lines.mjs)
  'scripts/boot-budget.json',       // wire bytes a first visit downloads (scripts/boot-bytes.mjs): budgetKb only comes down
  'tests/notes-hole-ceiling.json',  // holes a talk's real Letter pages may hold, per talk (tests/notes-real-blank.test.ts, the hard blank gate, owner 16 Dec; measured on real renders since 19 Dec)
  'tests/snap-allow.json',
  'tests/held-files.json',          // files from before the cut, held per file at their fork-point lint hits (scripts/lint-rules.mjs legacyFile); names only leave          // uniforms switched in one
];

/** @typedef {(file: string) => string | null | undefined} Read */

/** The trailer that lets a frozen file rise. */
export const TRAILER = 'Allowance-Raise';

/** @returns {v is Record<string, unknown>} */
const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Every way `after` is above `before`, as plain sentences: a number that rose, a key that is new, a list item that is new. A value that went down or away is fine.
 * (Lists are compared as sets of their items, so reordering is not a raise.)
 */
export function risesOf(/** @type {unknown} */ before, /** @type {unknown} */ after, path = '') {
  const out = /** @type {string[]} */ ([]);
  const at = (/** @type {string} */ k) => (path ? `${path}.${k}` : k);
  if (isObj(after)) {
    for (const k of Object.keys(after)) {
      if (k.startsWith('_') || (path === '' && k === 'why')) continue;   // (prose: a `_note`, and the `why` map that gives each listed file its reason)
      if (!isObj(before) || !(k in before)) { out.push(`${at(k)} is new`); continue; }
      out.push(...risesOf(before[k], after[k], at(k)));
    }
    return out;
  }
  if (Array.isArray(after)) {
    const was = new Set((Array.isArray(before) ? before : []).map((x) => JSON.stringify(x)));
    for (const x of after) if (!was.has(JSON.stringify(x))) out.push(`${path || 'list'} gained ${JSON.stringify(x).slice(0, 120)}`);
    return out;
  }
  if (typeof after === 'number' && typeof before === 'number' && after > before) out.push(`${path} rose from ${before} to ${after}`);
  else if (typeof after === 'number' && typeof before !== 'number') out.push(`${path} is new`);
  return out;
}

/** The repo-relative paths a log's `Allowance-Raise:` trailers name (the text is `git log --format=%B base..HEAD`). */
export function raisedPaths(/** @type {unknown} */ logText) {
  const out = /** @type {Set<string>} */ (new Set());
  for (const m of String(logText).matchAll(new RegExp(`^${TRAILER}:\\s*(\\S+)`, 'gm'))) out.add(m[1]);
  return out;
}

/**
 * The problems with the frozen files.
 * @param {string[]} files   which files to check
 * @param {Read} now     (file) => the working copy's text, or null when absent
 * @param {Read} then    (file) => the text at the fork point, or null when it was not there (a new file starts its own allowance)
 * @param {Set<string>} [raised]  Set of paths a trailer in the commits since the fork allows to rise
 */
export function frozenProblems(files, now, then, raised = new Set()) {
  const problems = /** @type {string[]} */ ([]);
  for (const f of files) {
    const a = now(f), b = then(f);
    if (a == null || b == null || raised.has(f)) continue;
    let after, before;
    try { after = JSON.parse(a); before = JSON.parse(b); } catch { problems.push(`${f}: not valid JSON`); continue; }
    const rises = risesOf(before, after);
    if (rises.length) problems.push(`${f} is frozen and went up (${rises.length}): ${rises.slice(0, 4).join('; ')}${rises.length > 4 ? '; ...' : ''}. Fix the cause instead; a raise the owner has decided goes in a commit with the trailer "${TRAILER}: ${f} <who decided, why>"`);
  }
  return problems;
}

/** The branch this one forks from, as the pre-push reads it: the integration branch when it is fetched, else main. '' when neither is. */
export function baseRef(/** @type {string} */ root) {
  const git = (/** @type {string[]} */ ...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  return ['origin/claude/project-thread-ge1swr', 'origin/main'].find((b) => git('rev-parse', '--verify', '-q', b)) ?? '';
}

/** A check that could not run fails, it never passes quietly (review 3 Dec, CH-04: no base branch or no merge-base used to report no problems, so the freeze stopped nothing on a shallow
 *  or fresh clone). `PPS_SKIP_GIT=1` is the one deliberate way to skip the git-backed checks (a machine with no git history), and the lint says that it skipped them. */
export const skipGit = (env = process.env) => env.PPS_SKIP_GIT === '1';

/** Checks the frozen files in `root` against the fork point with the base branch; returns { problems, base }. With no base branch or no fork point the check could not run: that is a problem
 *  (base ''), unless `PPS_SKIP_GIT=1` (then { problems: [], base: '', skipped: true }). */
export function checkFrozen(/** @type {string} */ root, files = FROZEN, env = process.env) {
  const git = (/** @type {string[]} */ ...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch { return null;
    } };
  const cannot = (/** @type {string} */ why) => (skipGit(env) ? { problems: [], base: '', skipped: true }
    : { problems: [`frozen allowances: the check could not run (${why}); fetch it (git fetch origin claude/project-thread-ge1swr), or set PPS_SKIP_GIT=1 to skip the git checks on purpose`], base: '' });
  const base = baseRef(root);
  if (!base) return cannot('no origin/claude/project-thread-ge1swr or origin/main to compare with');
  const fork = (git('merge-base', base, 'HEAD') ?? '').trim();
  if (!fork) return cannot(`no fork point with ${base} (a shallow clone?)`);
  const raised = raisedPaths(git('log', '--format=%B', `${fork}..HEAD`) ?? '');
  const problems = frozenProblems(files, (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null), (f) => git('show', `${fork}:${f}`), raised);
  return { problems, base };
}
