// @ts-check

// The release gate (19 Dec, owner: "Forget about nightly runs"). `main` ships only what went through the integration branch, and every push to that branch passes the blocking
// pre-push gate (`npm run pre-push`, scripts/pre-push.mjs). So the build on main (scripts/build.mjs) refuses a commit whose files never were a tip of the integration branch's
// history: the commit itself is on it (a fast-forward), or its tree is the tree of one that is. It also judges the gate's own manifest when the commit carries one (scripts/gate-manifest.mjs).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { MANIFEST_FILE, contentTree, judgeManifest } from './gate-manifest.mjs';

/** @typedef {Parameters<typeof judgeManifest>} Judged */

export const INTEGRATION = 'claude/project-thread-ge1swr';
const REF = `refs/remotes/origin/${INTEGRATION}`;

/** Why this commit may not ship, or '' when it may. `onBranch` says HEAD is an ancestor of the integration tip (null: git cannot say); `trees` is every tree the integration branch has had; `headTree` is HEAD's. */
export function gateProblem(/** @type {{ onBranch: boolean | null, headTree: string, trees: Set<string> | null }} */ { onBranch, headTree, trees }) {
  if (onBranch === true) return '';
  if (onBranch === null || !headTree || !trees) return `this checkout cannot compare HEAD with ${INTEGRATION} (a shallow clone, or the branch could not be fetched)`;
  if (trees.has(headTree)) return '';
  return `HEAD's files never were a commit of ${INTEGRATION}, where every push passes the pre-push gate (merge the integration branch into main, never other work)`;
}

/** The owner's release policy (scripts/release-policy.json): `requireManifest` true refuses a release with no gate manifest; absent or false, it ships and says "not verified". */
export const policyOf = (/** @type {string} */ root) => { try { return JSON.parse(readFileSync(`${root}scripts/release-policy.json`, 'utf8')); } catch { return {}; } };

/** The manifest at `root`, null when there is none, `{ unreadable: true }` when it cannot be parsed. */
export function readManifest(/** @type {string} */ root) {
  const file = `${root}${MANIFEST_FILE}`;
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return { unreadable: true }; }
}

/** What the manifest says about this checkout: judged against the content tree, the engine pin and the chart key `now` names (see judgeManifest); `policy.requireManifest` makes an absent one a problem. */
export function manifestVerdict(/** @type {Judged[0]} */ manifest, /** @type {Judged[1]} */ now, policy = /** @type {{ requireManifest?: boolean }} */ ({})) {
  const v = judgeManifest(manifest, now);
  if (v.status === 'absent' && policy.requireManifest) return { ...v, problems: [`no ${MANIFEST_FILE} for this tree, and scripts/release-policy.json requires one (run \`npm run pre-push\` on it and add the file with \`git add -f\`)`] };
  return v;
}

/** Reads git in `root` (fetching the integration branch first); returns { problem, tests }: why this commit may not ship ('' when it may) and what the manifest says of its tests.
 *  The tree compared is the CONTENT tree (the manifest file left out), so a release commit that adds the manifest still names the files the integration branch had. */
export function checkRelease(/** @type {string} */ root, { chartKey = '' } = {}) {
  const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trim();
  try { git('fetch', '--quiet', 'origin', `+${INTEGRATION}:${REF}`); } catch { /* (a checkout that already has the ref is judged as it stands) */ }
  let onBranch = null, headTree = '', trees = /** @type {Set<string> | null} */ (null);
  try {
    headTree = contentTree(root) || git('rev-parse', 'HEAD^{tree}');
    try { git('merge-base', '--is-ancestor', 'HEAD', REF); onBranch = true; } catch (e) { onBranch = /** @type {{ status?: number } | null} */ (e)?.status === 1 ? false : null; }
    if (onBranch === false) trees = new Set(git('log', REF, '--format=%T').split('\n').filter(Boolean));
  } catch { onBranch = null; }
  const history = gateProblem({ onBranch, headTree, trees });
  let enginePin = '';
  try { enginePin = JSON.parse(readFileSync(`${root}src/engine/PINNED.json`, 'utf8')).engine?.commit ?? ''; } catch { /* (no pin file: the pin is not compared) */ }
  const tests = manifestVerdict(readManifest(root), { tree: headTree, enginePin, chartKey }, policyOf(root));
  return { problem: history || tests.problems[0] || '', tests };
}

/** The problem alone, or ''. @param {string} root @param {Parameters<typeof checkRelease>[1]} [opts] */
export const checkRoot = (root, opts) => checkRelease(root, opts).problem;
