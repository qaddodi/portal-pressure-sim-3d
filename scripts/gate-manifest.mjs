// What the pre-push gate checked (scripts/pre-push.mjs writes release-manifest.json; scripts/release-gate.mjs and scripts/build.mjs judge it): the content tree, pin, chart key, tests run, reds, NOT RUN.
// Never part of a push (it names a tree it would be in); a release commit adds it with `git add -f` (docs/release.md). No manifest means "not verified", never "ok".
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const MANIFEST_FILE = 'release-manifest.json';
export const MANIFEST_SCHEMA = 1;

/** The manifest of one gate run. `i` is what the gate knows at its end; nothing here reads the disk or git. */
export function buildManifest(i) {
  const failed = i.failed ?? [], notRun = i.notRun ?? {};
  const partial = Object.values(notRun).some((l) => l.length) || !!i.partial;
  return {
    schema: MANIFEST_SCHEMA,
    tree: i.tree, commit: i.commit, branch: i.branch ?? '', dirty: !!i.dirty, dirtyFiles: (i.dirtyFiles ?? []).slice(0, 20),
    enginePin: i.enginePin ?? '', chartKey: i.chartKey ?? '',
    base: i.base ?? '', fork: i.fork ?? '', written: i.written, node: i.node ?? '', scope: i.scope ?? 'changed',
    checks: { typecheck: i.typecheck ? 'ok' : 'failed', lint: i.lint ? 'ok' : 'failed' },
    tests: { executed: [...(i.executed ?? [])].sort(), failed, quarantined: i.quarantined ?? [], quarantinedPassing: i.quarantinedPassing ?? [] },
    notRun, partial,
    result: i.typecheck && i.lint && !failed.length ? 'pass' : 'fail',
  };
}

/** What a manifest (null: none; `{ unreadable }`: not parseable) says of the tree `now` ({ tree, enginePin, chartKey }): `problems` block a release, `label` is build-info's `tests` line, never a bare "ok". */
export function judgeManifest(m, now) {
  if (!m) return { status: 'absent', problems: [], label: 'not verified: no pre-push manifest for this tree (the typecheck, lint and bakes above are all that was checked)' };
  if (m.unreadable || m.schema !== MANIFEST_SCHEMA || typeof m.tree !== 'string') return { status: 'unreadable', problems: [`${MANIFEST_FILE} is not a schema ${MANIFEST_SCHEMA} manifest`], label: 'not verified: the manifest could not be read' };
  const short = (t) => String(t).slice(0, 9), problems = [];
  if (m.tree !== now.tree) problems.push(`the manifest is for tree ${short(m.tree)}, this is tree ${short(now.tree)}: the gate did not run on these files (stale)`);
  if (m.enginePin && now.enginePin && m.enginePin !== now.enginePin) problems.push(`the manifest was made at engine ${short(m.enginePin)}, the pin is ${short(now.enginePin)} (stale)`);
  if (m.chartKey && now.chartKey && m.chartKey !== now.chartKey) problems.push(`the manifest was made at chart key ${m.chartKey}, this is ${now.chartKey} (stale)`);
  const stale = problems.length > 0;
  if (m.dirty) problems.push(`the gate ran on a working tree that differed from its commit (${(m.dirtyFiles ?? []).slice(0, 3).join(', ') || 'changed files'}): what it tested is not what is committed`);
  if (m.result !== 'pass' || (m.tests?.failed ?? []).length || m.checks?.typecheck !== 'ok' || m.checks?.lint !== 'ok') problems.push(`the gate did not pass${(m.tests?.failed ?? []).length ? `: ${m.tests.failed.slice(0, 3).join(', ')}` : ''}`);
  const n = (m.tests?.executed ?? []).length, known = (m.tests?.quarantined ?? []).length;
  const notRun = Object.values(m.notRun ?? {}).reduce((s, l) => s + l.length, 0);
  const said = `gate ran ${n} test file(s) on tree ${short(m.tree)} (${m.scope}), ${(m.tests?.failed ?? []).length} failed${known ? `, ${known} known red quarantined` : ''}${m.partial ? `, PARTIAL: ${notRun} test file(s) not run` : ''}`;
  if (problems.length) return { status: stale ? 'stale' : m.dirty ? 'dirty' : 'failed', problems, label: `NOT verified: ${problems[0]}` };
  return { status: m.partial ? 'partial' : 'ok', problems: [], label: said };
}

const gitIn = (root, args, env) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, ...env }, maxBuffer: 1 << 26 }).trimEnd();

/** HEAD's tree with the manifest file taken out (made in a throwaway index; nothing in the checkout or its real index moves). '' when git cannot say. */
export function contentTree(root) {
  try {
    const tree = gitIn(root, ['rev-parse', 'HEAD^{tree}']);
    if (!gitIn(root, ['ls-tree', 'HEAD', '--', MANIFEST_FILE])) return tree;
    const dir = mkdtempSync(join(tmpdir(), 'pps-index-'));
    try {
      const env = { GIT_INDEX_FILE: join(dir, 'index') };
      gitIn(root, ['read-tree', 'HEAD'], env); gitIn(root, ['update-index', '--force-remove', MANIFEST_FILE], env);
      return gitIn(root, ['write-tree'], env);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  } catch { return ''; }
}

/** The files that differ from HEAD (changed, staged or untracked and not ignored), the manifest itself left out. [] for a clean checkout; null when git cannot say. */
export function dirtyFiles(root) {
  try { return gitIn(root, ['status', '--porcelain', '--untracked-files=normal']).split('\n').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== MANIFEST_FILE); } catch { return null; }
}
