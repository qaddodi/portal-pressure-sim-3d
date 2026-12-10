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
  'tests/source-grep-allow.json',   // raw regexes over source text, per test file (scripts/source-grep-ratchet.mjs)
  'tests/pop-allow.json',           // nodes that vanish in one frame (tests/no-pop.test.ts)
  'tests/global-slow.json',         // tree-wide test files the pre-push leaves to the nightly because they are slow (scripts/global-checks.mjs)
  'tests/may-skip.json',            // test files that may skip, with the reason (scripts/tests-status.mjs, unexpectedSkips)
  'tests/raw-media-baseline.json',  // raw width, height and orientation media queries per file: the screen's class is data-layout (scripts/raw-media.mjs, tests/layout-class.test.ts)
  'tests/tap-size-baseline.json',   // controls under 44 touch / 36 mouse, and by how much (tests/tap-size.test.ts)
  'scripts/lint-css-shape.json',    // raw px corners and hand-typed shadows per stylesheet (rules raw-radius, raw-shadow: scripts/lint-rules.mjs)
  'tests/important-baseline.json',  // `!important` declarations per stylesheet: a layer decides which rule wins (scripts/css-layers.mjs, tests/css-layers.test.ts; W3, UI audit 2 Dec)
  'tests/unreachable-allow.json',   // files under src/ that src/entry.ts cannot reach and that stay on purpose (scripts/reachability.mjs, the lint's reachability rule; dead-code audit 3 Dec)
  'tests/chosen-paint-allow.json',  // rules that paint a chosen state outside src/ui/surface/ (tests/chosen-paint.test.ts; UI audit 2 Dec)
  'scripts/lint-raw-space.json',    // off-scale px padding, margin and gap per stylesheet (rule raw-space: scripts/css-ratchets.mjs)
  'tests/type-ratchet.json',        // px font sizes, --fs-*/--s-* uses, off-ladder weights and tracking per stylesheet (rule type-ladder; docs/approved/type.md)
  'tests/dup-blocks-baseline.json',  // lines per file inside a code block that also appears elsewhere under src/ (scripts/dup-blocks.mjs; review 3 Dec, CH-10)
  'scripts/lint-js-baseline.json',   // rule hits and long lines per once-skipped file (.js, .copied., .generated.): scripts/lint-rules.mjs legacyFile (review 3 Dec, CH-01)
  'scripts/lint-instrument-prefix.json', // an instrument's class prefixes in stylesheets outside its folder (rule instrument-prefix; docs/approved/instruments-own-look.md)
  'tests/contrast-baseline.json',   // text colours under 4.5:1 on a ground, per look (scripts/contrast-pairs.mjs; review 4 Dec, C-17)
  'tests/budgets.json',            // every ceiling a test tolerates (counts, shares, ms, files, degrees), read by tests through tests/budgets.ts; tests/budgets-not-inline.test.ts fails on one declared inline (review 5 Dec, daab307cf raised three to get green)
  'tests/type-in-code.json',       // off-ladder weights written in code and em font sizes per file (scripts/type-in-code.mjs; review 4 Dec, T-04)
  // (audit 10 Dec, 5.2: five allowances the lint and tests read were not frozen, so a thread could raise them by hand)
  'scripts/lint-allow.json',        // AST rule hits allowed per rule (unsafe-cast, layout-read, raw-time ...: scripts/lint-rules.mjs)
  'scripts/lint-long-lines.json',   // lines over 200 characters per file; a move (lint --rebaseline-long) may shift them between files, so only its TOTAL is frozen (SUM_ONLY)
  'scripts/lint-reduced-motion.json', // Reduce Motion reads allowed per stylesheet (rule reduced-motion)
  'scripts/boot-budget.json',       // wire bytes a first visit downloads (scripts/boot-bytes.mjs): budgetKb only comes down
  'tests/snap-allow.json',          // uniforms switched in one frame in src/scene (Plan 39 G6)
];

/** Frozen files whose per-key counts may move between keys (a file split in parts) as long as their sum does not rise. */
export const SUM_ONLY = new Set(['scripts/lint-long-lines.json']);
const sumOf = (o) => Object.entries(o ?? {}).reduce((s, [k, v]) => s + (k.startsWith('_') || typeof v !== 'number' ? 0 : v), 0);

/** The trailer that lets a frozen file rise. */
export const TRAILER = 'Allowance-Raise';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Every way `after` is above `before`, as plain sentences: a number that rose, a key that is new, a list item that is new. A value that went down or away is fine.
 * (Lists are compared as sets of their items, so reordering is not a raise.)
 */
export function risesOf(before, after, path = '') {
  const out = [];
  const at = (k) => (path ? `${path}.${k}` : k);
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
export function raisedPaths(logText) {
  const out = new Set();
  for (const m of String(logText).matchAll(new RegExp(`^${TRAILER}:\\s*(\\S+)`, 'gm'))) out.add(m[1]);
  return out;
}

/**
 * The problems with the frozen files.
 * @param files   which files to check
 * @param now     (file) => the working copy's text, or null when absent
 * @param then    (file) => the text at the fork point, or null when it was not there (a new file starts its own allowance)
 * @param raised  Set of paths a trailer in the commits since the fork allows to rise
 */
export function frozenProblems(files, now, then, raised = new Set()) {
  const problems = [];
  for (const f of files) {
    const a = now(f), b = then(f);
    if (a == null || b == null || raised.has(f)) continue;
    let after, before;
    try { after = JSON.parse(a); before = JSON.parse(b); } catch { problems.push(`${f}: not valid JSON`); continue; }
    const rises = SUM_ONLY.has(f) ? (sumOf(after) > sumOf(before) ? [`the total rose from ${sumOf(before)} to ${sumOf(after)}`] : []) : risesOf(before, after);
    if (rises.length) problems.push(`${f} is frozen and went up (${rises.length}): ${rises.slice(0, 4).join('; ')}${rises.length > 4 ? '; ...' : ''}. Fix the cause instead; a raise the owner has decided goes in a commit with the trailer "${TRAILER}: ${f} <who decided, why>"`);
  }
  return problems;
}

/** The branch this one forks from, as the pre-push reads it: the integration branch when it is fetched, else main. '' when neither is. */
export function baseRef(root) {
  const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  return ['origin/claude/project-thread-ge1swr', 'origin/main'].find((b) => git('rev-parse', '--verify', '-q', b)) ?? '';
}

/** A check that could not run fails, it never passes quietly (review 3 Dec, CH-04: no base branch or no merge-base used to report no problems, so the freeze stopped nothing on a shallow
 *  or fresh clone). `PPS_SKIP_GIT=1` is the one deliberate way to skip the git-backed checks (a machine with no git history), and the lint says that it skipped them. */
export const skipGit = (env = process.env) => env.PPS_SKIP_GIT === '1';

/** Checks the frozen files in `root` against the fork point with the base branch; returns { problems, base }. With no base branch or no fork point the check could not run: that is a problem
 *  (base ''), unless `PPS_SKIP_GIT=1` (then { problems: [], base: '', skipped: true }). */
export function checkFrozen(root, files = FROZEN, env = process.env) {
  const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch { return null; } };
  const cannot = (why) => (skipGit(env) ? { problems: [], base: '', skipped: true }
    : { problems: [`frozen allowances: the check could not run (${why}); fetch it (git fetch origin claude/project-thread-ge1swr), or set PPS_SKIP_GIT=1 to skip the git checks on purpose`], base: '' });
  const base = baseRef(root);
  if (!base) return cannot('no origin/claude/project-thread-ge1swr or origin/main to compare with');
  const fork = (git('merge-base', base, 'HEAD') ?? '').trim();
  if (!fork) return cannot(`no fork point with ${base} (a shallow clone?)`);
  const raised = raisedPaths(git('log', '--format=%B', `${fork}..HEAD`) ?? '');
  const problems = frozenProblems(files, (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null), (f) => git('show', `${fork}:${f}`), raised);
  return { problems, base };
}
