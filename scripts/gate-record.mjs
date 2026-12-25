// Main ships only code the server gate (gate.yml, scripts/ci-gate.mjs) judged complete and green: its `gate/quality` commit status, on HEAD or on an integration commit with the same code.
import { createHash } from 'node:crypto';
import { CONTEXT, isComplete } from './gate-result.mjs';

/** Paths that change no code a build is made from: a push that touches only these runs no gate and is judged by the commit before it (the same list as pages.yml's paths-ignore). */
export const NOTES = [/^docs\//, /^HANDOFF\.md$/, /^AGENTS\.md$/, /^CLAUDE\.md$/, /^README\.md$/, /^tests-status\.json$/];
export const isNote = (path) => NOTES.some((r) => r.test(path));

/** One hash of every tracked file that is not a note: equal for two commits exactly when they would build the same site. `lsTree` is `git ls-tree -r <rev>` output. */
export function codeTree(lsTree) {
  const h = createHash('sha1');
  for (const line of lsTree.split('\n').filter(Boolean)) { const path = line.slice(line.indexOf('\t') + 1); if (!isNote(path)) h.update(`${line}\n`); }
  return h.digest('hex');
}

/** Why this code has no complete server gate record, or ''. `same`: HEAD, then integration commits with its code; `statusOf(sha)`: the `gate/quality` status, null for none, a throw when unreachable. */
export async function recordProblem({ head, same, statusOf }) {
  let seen = '';
  for (const sha of same.slice(0, 12)) {
    let st;
    try { st = await statusOf(sha); } catch (/** @type {any} */ e) { return `the server gate record could not be read (${String(e?.message ?? e).split('\n')[0]}); main never ships on a guess`; }
    if (isComplete(st)) return '';
    if (st && !seen) seen = `${sha.slice(0, 9)}: ${st.state}, ${st.description}`;
  }
  return seen
    ? `no complete green server gate for HEAD's code (${seen}). Wait for the Gate run to finish, or re-run it once the chart bake lands (Actions > Gate > Run workflow on the integration branch)`
    : `the server gate (${CONTEXT}) never judged HEAD's code (${head.slice(0, 9)}): push it through the integration branch and let the Gate run finish`;
}

/** The GitHub reader: the newest `gate/quality` status of a commit, from the repository's statuses (token and repository from the Actions environment). */
export function githubStatusOf({ repo, token, fetchFn = fetch }) {
  return async (sha) => {
    const r = await fetchFn(`https://api.github.com/repos/${repo}/commits/${sha}/statuses?per_page=100`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'gate-record' } });
    if (!r.ok) throw new Error(`GitHub answered ${r.status} for the statuses of ${sha.slice(0, 9)}`);
    return (await r.json()).find((s) => s.context === CONTEXT) ?? null;
  };
}

/** HEAD, then the integration commits (newest first, 60 at most) whose code is HEAD's. Reads git in `root`; the fetch of the integration branch is release-gate's. */
export function sameCode(root, ref, git) {
  const mine = codeTree(git('ls-tree', '-r', 'HEAD'));
  const head = git('rev-parse', 'HEAD');
  const same = [head];
  for (const sha of git('rev-list', '--first-parent', '-n', '60', ref).split('\n').filter(Boolean)) {
    if (sha !== head && codeTree(git('ls-tree', '-r', sha)) === mine) same.push(sha);
  }
  return same;
}
