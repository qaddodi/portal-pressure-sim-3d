// The release gate (19 Dec, owner: "Forget about nightly runs"). `main` ships only what went through the integration branch, and every push to that branch passes the blocking
// pre-push gate (`npm run pre-push`, scripts/pre-push.mjs). So the build on main (scripts/build.mjs) refuses a commit whose files never were a tip of the integration branch's
// history: the commit itself is on it (a fast-forward), or its tree is the tree of one that is (a squash, or a merge that added nothing). It reads no test record.
import { execFileSync } from 'node:child_process';

export const INTEGRATION = 'claude/project-thread-ge1swr';
const REF = `refs/remotes/origin/${INTEGRATION}`;

/** Why this commit may not ship, or '' when it may. `onBranch` says HEAD is an ancestor of the integration tip (null: git cannot say); `trees` is every tree the integration branch has had; `headTree` is HEAD's. */
export function gateProblem({ onBranch, headTree, trees }) {
  if (onBranch === true) return '';
  if (onBranch === null || !headTree || !trees) return `this checkout cannot compare HEAD with ${INTEGRATION} (a shallow clone, or the branch could not be fetched)`;
  if (trees.has(headTree)) return '';
  return `HEAD's files never were a commit of ${INTEGRATION}, where every push passes the pre-push gate (merge the integration branch into main, never other work)`;
}

/** Reads git in `root` (fetching the integration branch first); returns the problem or ''. */
export function checkRoot(root) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trim();
  try { git('fetch', '--quiet', 'origin', `+${INTEGRATION}:${REF}`); } catch { /* (a checkout that already has the ref is judged as it stands) */ }
  let onBranch = null, headTree = '', trees = null;
  try {
    headTree = git('rev-parse', 'HEAD^{tree}');
    try { git('merge-base', '--is-ancestor', 'HEAD', REF); onBranch = true; } catch (e) { onBranch = e?.status === 1 ? false : null; }
    if (onBranch === false) trees = new Set(git('log', REF, '--format=%T').split('\n').filter(Boolean));
  } catch { onBranch = null; }
  return gateProblem({ onBranch, headTree, trees });
}
