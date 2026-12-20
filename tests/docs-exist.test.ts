// R11: the two documents every agent reads first (AGENTS.md, docs/interfaces.md) cannot name a file, a script or a function that is gone. Every backticked path, `npm run` script and identifier in them must exist.
// (Prose, commands with other words, `?flags`, snippets and the fenced code blocks are not checked: only what names one thing in the repo.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const DOCS = ['AGENTS.md', 'docs/interfaces.md'];
const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;

const walk = (dir: string, ext = /\.(ts|tsx|js|mjs|css|json)$/): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'node_modules' || n === 'dist' ? [] : walk(p, ext)) : ext.test(n) ? [p] : []; });
/** Every file name in the repo (a bare `Stage.tsx` in a document means the one file of that name). */
const names = new Set(['src', 'scripts', 'tests', 'docs', 'public', '.github'].flatMap((d) => (existsSync(d) ? walk(d, /./) : [])).map((f) => f.split('/').pop()!));
let corpus = '';
const code = () => (corpus ||= ['src', 'scripts', 'tests'].flatMap((d) => walk(d)).map((f) => readFileSync(f, 'utf8')).join('\n'));

const spans = (text: string): string[] => [...text.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!.trim());
/** A branch (`claude/…`), a remote branch (`origin/main`), a repository (`qaddodi/…`) or a URL path (`/guides/`) is not a file of this repo. */
const elsewhere = (s: string) => /^(claude|codex|qaddodi|dist|origin)\//.test(s) || s.startsWith('/') || s.startsWith('.');   // (a build's output, a file extension)
const isPath = (s: string) => !elsewhere(s) && /^[\w./@*-]+$/.test(s) && (s.includes('/') || /\.(ts|tsx|md|mjs|js|json|css|pdf|html|yml)$/.test(s)) && !/^(https?:|\/\/)/.test(s) && !/^[.\d]+$/.test(s);
// A gitignored path is a generated output (public/baked, the bakes): a fresh clone has none until a bake, so naming one is no stale reference.
// (a `dir/` rule only matches a path git knows is a directory, and a folder that is not there yet is not known: ask with the slash too)
const ignoredOne = (p: string): boolean => { try { execFileSync('git', ['check-ignore', '-q', p], { stdio: 'ignore' }); return true; } catch { return false; } };
const ignored = (p: string): boolean => ignoredOne(p) || ignoredOne(`${p.replace(/\/$/, '')}/`);
const pathExists = (s: string): boolean => {
  if (ignored(s.replace(/^\.\.?\//, ''))) return true;
  if (!s.includes('/') && !s.includes('*')) return names.has(s) || existsSync(s);
  const p = s.replace(/^\.\.?\//, '').replace(/\/$/, '');
  const stem = p.includes('*') ? p.slice(0, p.indexOf('*')).replace(/\/[^/]*$/, '') : p;
  return [stem, join('src', stem), join('src', 'ui', stem), join('src', 'engine', stem), join('docs', stem)].some((c) => c !== '' && existsSync(c));
};
const isIdent = (s: string) => /^(use[A-Z]\w*|[a-z]+[A-Z]\w*|[A-Z][a-z]\w*[A-Z]\w*)(\(\))?$/.test(s) || /^[a-z]\w*\(\)$/.test(s);

for (const doc of DOCS) {
  test(`${doc}: every path, script and identifier it names exists`, () => {
    const missing: string[] = [];
    for (const s of spans(readFileSync(doc, 'utf8'))) {
      const run = s.match(/^npm run ([\w:-]+)/);
      if (run) { if (!scripts[run[1]!]) missing.push(s); continue; }
      const node = s.match(/^node (?:--\S+ )*(\S+)/);
      if (node) { if (!existsSync(node[1]!)) missing.push(s); continue; }
      if (/\s/.test(s)) continue;
      if (isPath(s)) { if (!pathExists(s)) missing.push(s); continue; }
      if (isIdent(s)) { const id = s.replace(/\(\)$/, ''); if (!new RegExp(`\\b${id}\\b`).test(code())) missing.push(s); }
    }
    assert.deepEqual([...new Set(missing)], [], `${doc} names things that are not in the repo: fix the document`);
  });
}

// The handoff log is one file per push (17 Dec 2026, docs/decisions.md): HANDOFF.md takes no line from a push, so two pushes never conflict on it.
import { entryProblems, entries, easternNow, fileName, template, slugOf, NAME } from '../scripts/handoff.mjs';

test('docs/handoff: every entry is named by date and time, titled, says how to test, and is small', () => {
  const names = entries('.');
  assert.ok(names.length >= 14, 'the newest 14 pushes were moved here from HANDOFF.md');
  assert.deepEqual(names.flatMap((n: string) => entryProblems(n, readFileSync(join('docs/handoff', n), 'utf8'))), []);
  assert.deepEqual(readdirSync('docs/handoff').filter((n) => !NAME.test(n)), [], 'only entry files live in docs/handoff');
});

test('docs/handoff: a file made by `npm run handoff -- new` passes, one with a bad name, no title, no test line or a long body fails', () => {
  const now = new Date('2026-12-17T04:31:48Z');   // 11:31 PM on 16 Dec in Eastern
  assert.equal(fileName('Split the handoff log per push!', now), '2026-12-16-2331-split-the-handoff-log-per-push.md');
  assert.match(easternNow(now).human, /^16 Dec 2026 11:31 PM Eastern$/);
  assert.deepEqual(entryProblems(fileName('x y', now), template('x y', now)), []);
  assert.equal(entryProblems('notes.md', '# t\nTo test: x').length, 1);
  assert.equal(entryProblems('2026-12-16-2331-a.md', 'no title\nTo test: x').length, 1);
  assert.equal(entryProblems('2026-12-16-2331-a.md', '# t\nthe fix').length, 1);
  assert.equal(entryProblems('2026-12-16-2331-a.md', `# t\nTo test: x ${'y'.repeat(6000)}`).length, 1);
  assert.equal(slugOf('  A/B: the "log"  '), 'a-b-the-log');
});

test('HANDOFF.md holds no push lines and stays a short read-first page; AGENTS.md tells agents to write a file per push', () => {
  const h = readFileSync('HANDOFF.md', 'utf8');
  assert.deepEqual(h.split('\n').filter((l) => /^- \d{1,2} (Dec|Jan|Nov) /.test(l)), [], 'a push is a file in docs/handoff/, not a line here');
  assert.ok(Buffer.byteLength(h) < 24000, 'HANDOFF.md is rules, state and open questions: move what grew to docs/ or /mnt/project-files/');
  assert.match(h, /docs\/handoff\//);
  assert.match(readFileSync('AGENTS.md', 'utf8'), /adds one file to `docs\/handoff\/`/);
});
