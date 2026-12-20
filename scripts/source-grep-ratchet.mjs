// The source-grep ratchet (Plan 42, after the 23 stale greps of 22 Nov). A test that matches a regex against SOURCE text (a file read from src/ or scripts/, or a shader string imported as it is written) breaks whenever
// the source is reformatted, split into a chunk or a macro, and says nothing about behaviour. This counts, per test file, the `assert.match` / `assert.doesNotMatch` calls whose subject is such raw text.
// 13 Dec 2026: the count is no longer kept in tests/source-grep-allow.json (every thread that removed a grep edited that file). A test file may not have more of them than it had at the fork point with the
// integration branch (scripts/fork-counts.mjs, run by scripts/lint.mjs and so by the pre-push), and a new test file may have none. Subjects read through tests/shader-text.ts (shaderText, driverText, block)
// are not raw and are not counted. Prefer a twin or a behaviour check; a lint rule beats both.
//   node scripts/source-grep-ratchet.mjs            prints the test files with more greps than at the fork point (exit 1)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

const SHADER_NAME = /\b[A-Z][A-Z0-9_]*_(?:FS|VS|GLSL)\b/;
const READS_SOURCE = /readFileSync\([^)]*(?:\.\.\/|\/)?(?:src|scripts)\//;
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/** The raw-source greps of one test file's text: 0 unless the file reads source text or imports a shader string. */
export function countGreps(text) {
  const src = strip(text);
  if (!READS_SOURCE.test(src) && !SHADER_NAME.test(src)) return 0;
  let n = 0;
  const assembled = /^(?:shaderText|driverText|block)\(/;
  for (const m of src.matchAll(/assert\.(?:match|doesNotMatch)\(\s*([^,]+?)\s*,\s*\//g)) if (!assembled.test(m[1])) n++;
  // the same grep written as a boolean: assert(src.includes('x')), assert.ok(!src.match(/x/)), assert.ok(/x/.test(src)) (review L-4, 19 Dec)
  for (const m of src.matchAll(/assert(?:\.ok|\.equal|\.strictEqual)?\(\s*!?\s*([^,;]*?)\.(?:includes|match)\(/g)) if (!assembled.test(m[1].trim())) n++;
  n += [...src.matchAll(/assert(?:\.ok)?\(\s*!?\s*\/[^/\n]+\/[a-z]*\.test\(/g)].length;
  return n;
}

/** The code files (.ts .tsx .js .mjs under src/ or scripts/, and sceneSource() calls) a test file reads as text, 20 Dec audit M5: a test checks behaviour, not source text. */
export function countReads(text) {
  const src = strip(text);
  const files = [...src.matchAll(/readFileSync\([^)]*?\b(?:src|scripts)\/[^'"`)]*\.(?:ts|tsx|js|mjs)\b/g)].length;
  return files + [...src.matchAll(/\bsceneSource\(/g)].length;
}

/** The tests that hold sample sources as strings to prove the rule (and the helper's own): their quoted greps are fixtures, not greps. */
const FIXTURES = new Set(['source-grep-ratchet.test.ts', 'shader-text.test.ts', 'lint-rules.test.ts']);
/** A test file whose quoted greps are fixtures (given by repo path, `tests/x.test.ts`). */
export const grepExempt = (p) => FIXTURES.has(p.split('/').pop());

/** { 'tests/x.test.ts': count } for every test file with at least one (`count` is countGreps, or countReads for the reads). */
export function countAll(root = ROOT, count = countGreps) {
  const out = {};
  for (const f of readdirSync(join(root, 'tests')).filter((n) => n.endsWith('.test.ts') && !FIXTURES.has(n)).sort()) {
    const n = count(readFileSync(join(root, 'tests', f), 'utf8'));
    if (n) out[`tests/${f}`] = n;
  }
  return out;
}
/** The test files with more greps than they had at the fork point (`was`; a file not in it had none) and the ones with fewer, as `file: now > was` / `file: now < was`. */
export function judgeGreps(now, was) {
  const over = [], under = [];
  for (const f of new Set([...Object.keys(now), ...Object.keys(was)])) { const a = was[f] ?? 0, n = now[f] ?? 0; if (n > a) over.push(`${f}: ${n} > ${a}`); else if (n < a) under.push(`${f}: ${n} < ${a}`); }
  return { over: over.sort(), under: under.sort() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { forkContext, versus } = await import('./fork-counts.mjs');
  const fk = forkContext(ROOT, ['tests']);
  if (!fk.changed) { console.log(fk.problem ?? 'PPS_SKIP_GIT=1: nothing to compare with'); process.exit(fk.problem ? 1 : 0); }
  const list = [...fk.changed.keys()].filter((f) => /^tests\/[^/]+\.test\.ts$/.test(f) && !grepExempt(f)).map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
  const v = versus(fk, list, (l) => Object.fromEntries(l.map(({ path, text }) => [path, countGreps(text)]).filter(([, n]) => n)));
  const { over, under } = judgeGreps(v.now, v.then);
  for (const u of under) console.log(`fewer than at the fork point: ${u}`);
  for (const o of over) console.log(`MORE than at the fork point: ${o}`);
  const rv = versus(fk, list, (l) => Object.fromEntries(l.map(({ path, text }) => [path, countReads(text)]).filter(([, n]) => n)));
  const reads = judgeGreps(rv.now, rv.then);
  for (const o of reads.over) console.log(`MORE source reads than at the fork point: ${o}`);
  process.exit(over.length || reads.over.length ? 1 : 0);
}
