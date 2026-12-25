// Reachability (dead-code audit 3 Dec 2026, root cause 1): "does the app still use this?". A code file under src/ that src/entry.ts cannot reach, by imports, dynamic imports and `new URL('./x', import.meta.url)`, is
// dead to the app even if a test or a script still imports it (a test that imports a file kept it alive when its screen was removed, and nothing asked). The files that are unreachable on purpose are listed
// in tests/unreachable-allow.json (a frozen list: it may only lose names, scripts/frozen.mjs); a new one fails the lint. Pure functions here, so tests/reachability.test.ts pins them; scripts/lint.mjs runs them.
//   node scripts/reachability.mjs            lists the unreachable files and who imports each (tests, scripts, other dead files)
//   node scripts/reachability.mjs --write    writes today's list to tests/unreachable-allow.json (only ever done on a day the list shrinks)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOTS = ['src/entry.ts'];
export const ALLOW_PATH = 'tests/unreachable-allow.json';
const CODE = /\.(tsx?|jsx?|mjs)$/;
/** The folders that are not the app's own code: the vendored engine (never hand-edited) and type files. */
const EXEMPT = (f) => f.startsWith('src/engine/') || f.endsWith('.d.ts');

/** Comments that begin a line (the same rule as scripts/import-graph.mjs: a `/*` inside a string must not swallow the imports under it). */
const strip = (t) => t.replace(/^[ \t]*\/\/.*$/gm, '').replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '');
const dirOf = (f) => f.slice(0, f.lastIndexOf('/'));
function norm(p) { const out = []; for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); } return out.join('/'); }

/** Every module specifier a file's text names: static and dynamic imports, re-exports, `new URL('./x', import.meta.url)`. */
export function specifiersOf(text) {
  const t = strip(text), out = new Set();
  for (const m of t.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|new\s+URL\s*\(\s*)(['"`])([^'"`$]+)\1/g)) out.add(m[2]);
  return out;
}

/** The file a specifier written in `from` means, or null (a package, a virtual module, a file that is not tracked). */
export function resolveSpec(spec, from, known) {
  if (!spec.startsWith('.')) return null;
  const base = norm(`${dirOf(from)}/${spec}`);
  const tries = [base, base.replace(/\.js$/, '.ts'), base.replace(/\.js$/, '.tsx'), `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}/index.ts`, `${base}/index.tsx`];
  return tries.find((t) => known.has(t)) ?? null;
}

/** @param files tracked repo paths; @param read (path) => text. @returns reached (a Set), dead (string[], sorted), importers (Map<dead file, string[]>) */
export function reachability(/** @type {string[]} */ files, /** @type {(f: string) => string} */ read, roots = ROOTS) {
  const known = new Set(files), code = files.filter((f) => CODE.test(f));
  const edges = /** @type {Map<string, string[]>} */ (new Map(code.map((f) => [f, [...specifiersOf(read(f))].map((s) => resolveSpec(s, f, known)).filter(Boolean)])));
  const reached = new Set(roots.filter((r) => known.has(r))), stack = [...reached];
  while (stack.length) for (const n of edges.get(/** @type {string} */ (stack.pop())) ?? []) if (!reached.has(n)) { reached.add(n); stack.push(n); }
  const dead = code.filter((f) => f.startsWith('src/') && !EXEMPT(f) && !reached.has(f)).sort();
  const importers = new Map(dead.map((d) => [d, /** @type {string[]} */ ([])]));
  for (const [f, tos] of edges) for (const t of tos) if (importers.has(t) && f !== t) /** @type {string[]} */ (importers.get(t)).push(f);
  return { reached, dead, importers };
}

/** Compare against the allowance: new = unreachable and not listed (fails); stale = listed but now reachable or gone (a prompt to drop it). */
export function judge(dead, allowed) {
  const ok = new Set(allowed), now = new Set(dead);
  return { fresh: dead.filter((d) => !ok.has(d)), stale: allowed.filter((a) => !now.has(a)) };
}

export function readAllowed(root) {
  const p = `${root}/${ALLOW_PATH}`;
  return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')).files ?? []) : [];
}

export function trackedFiles(root) {
  return execFileSync('git', ['ls-files', '-z', 'src'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter((f) => f && existsSync(`${root}/${f}`));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
  const files = trackedFiles(root), r = reachability(files, (f) => readFileSync(`${root}/${f}`, 'utf8'));
  if (process.argv.includes('--write')) {
    const why = 'Files under src/ that src/entry.ts cannot reach and that stay on purpose (a test seam, a debug page, the parity scaffolding). Frozen: it may only lose names (scripts/frozen.mjs). A new unreachable file fails the lint: wire it in, or delete it.';
    writeFileSync(`${root}/${ALLOW_PATH}`, `${JSON.stringify({ why, files: r.dead }, null, 1)}\n`);
    console.log(`wrote ${r.dead.length} files to ${ALLOW_PATH}`);
  } else {
    console.log(`${r.dead.length} of ${files.filter((f) => CODE.test(f) && f.startsWith('src/')).length} src code files are not reachable from ${ROOTS.join(', ')}`);
    for (const d of r.dead) console.log(d, '<-', /** @type {string[]} */ (r.importers.get(d)).slice(0, 3).join(', ') || '(nothing)');
  }
}
