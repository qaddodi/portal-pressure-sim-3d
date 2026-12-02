// The source-grep ratchet (Plan 42, after the 23 stale greps of 22 Nov). A test that matches a regex against SOURCE text (a file read from src/ or scripts/, or a shader string imported as it is written) breaks whenever the text moves into a
// chunk or a macro, and says nothing about behaviour. This counts, per test file, the `assert.match` / `assert.doesNotMatch` calls whose subject is such raw text, and compares them with tests/source-grep-allow.json: a count may fall, never rise,
// and a test file that is not listed may have none. Subjects that are read through tests/shader-text.ts (shaderText, driverText, block) are not raw and are not counted. Prefer a twin or a behaviour check; a lint rule beats a grep.
//   node scripts/source-grep-ratchet.mjs            prints the files above their allowance (exit 1) and the ones below it
//   node scripts/source-grep-ratchet.mjs --update   writes the allowance down to today's counts (it never writes one up)
// FROZEN (2 Dec 2026, review F-04): the allowance is read against the branch this one forks from (scripts/frozen.mjs, run by scripts/lint.mjs and so by the pre-push): a file's count may not rise and a file may not be added,
// whatever this script says. A raise the owner has decided is a commit with an `Allowance-Raise: tests/source-grep-allow.json <who, why>` trailer. The ratchet itself now runs in the lint, so a push that adds a grep fails before it leaves.
// Re-baselined a second time on 27 Nov 2026 (owner chose it on a decision card): threads had added 210 greps over the allowance in 52 test files since 25 Nov, and the allowance was written up to that day's counts by hand. From there it only goes down again.
// Re-baselined once on 25 Nov 2026 (full-suite review, F6): threads had added 559 greps over the allowance in 100 test files since 23 Nov, so the allowance was written up to that day's counts by hand (--update never does). From there it only goes down again; convert greps to behaviour checks and run --update.
// Raised by hand a third time on 2 Dec 2026 (nightly red thread): the 2 Dec work (context menu, presenter, session reload, notes, reticulin, glass and others) added greps in about 30 test files. Convert them to behaviour checks and run --update.
// Raised by hand again on 1 Dec 2026 (nightly red thread): 10 greps in 7 test files that arrived with the 30 Nov work (hepatocytes, collagen, circuit, pwa, card-life, arrival-times, tau bake) and the veil test, which now also checks that only alpha follows the veil. Four others were converted to shaderText and are not counted. Convert the rest to behaviour checks and run --update.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const ALLOW = join(ROOT, 'tests', 'source-grep-allow.json');

const SHADER_NAME = /\b[A-Z][A-Z0-9_]*_(?:FS|VS|GLSL)\b/;
const READS_SOURCE = /readFileSync\([^)]*(?:\.\.\/|\/)?(?:src|scripts)\//;
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/** The raw-source greps of one test file's text: 0 unless the file reads source text or imports a shader string. */
export function countGreps(text) {
  const src = strip(text);
  if (!READS_SOURCE.test(src) && !SHADER_NAME.test(src)) return 0;
  let n = 0;
  for (const m of src.matchAll(/assert\.(?:match|doesNotMatch)\(\s*([^,]+?)\s*,\s*\//g)) if (!/^(?:shaderText|driverText|block)\(/.test(m[1])) n++;
  return n;
}

/** The tests that hold sample sources as strings to prove the rule (and the helper's own): their quoted greps are fixtures, not greps. */
const FIXTURES = new Set(['source-grep-ratchet.test.ts', 'shader-text.test.ts', 'lint-rules.test.ts']);

/** { 'tests/x.test.ts': count } for every test file with at least one. */
export function countAll(root = ROOT) {
  const out = {};
  for (const f of readdirSync(join(root, 'tests')).filter((n) => n.endsWith('.test.ts') && !FIXTURES.has(n)).sort()) {
    const n = countGreps(readFileSync(join(root, 'tests', f), 'utf8'));
    if (n) out[`tests/${f}`] = n;
  }
  return out;
}
export const readAllowance = () => JSON.parse(readFileSync(ALLOW, 'utf8'));

/**
 * The allowance after `--update`: every listed file at the lower of its count today and its allowance, files that are clean now dropped, and a file that is NOT listed left unlisted (it is allowed none,
 * so writing today's count for it would be a raise: 2 Dec 2026, the first `--update` after the review wrote 35 new files in). Only an empty allowance (a first run) takes today's counts.
 */
export function lowerAllowance(now, was) {
  const next = {}, first = Object.keys(was).length === 0;
  for (const f of Object.keys(now).sort()) if (f in was) next[f] = Math.min(now[f], was[f]); else if (first) next[f] = now[f];
  return next;
}

/** The test files above their allowance and the ones below it, as `file: now > allowed` / `file: now < allowed` (a file that is not listed is allowed none). */
export function judgeGreps(now, was) {
  const over = [], under = [];
  for (const f of new Set([...Object.keys(now), ...Object.keys(was)])) { const a = was[f] ?? 0, n = now[f] ?? 0; if (n > a) over.push(`${f}: ${n} > ${a}`); else if (n < a) under.push(`${f}: ${n} < ${a}`); }
  return { over: over.sort(), under: under.sort() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = countAll();
  if (process.argv.includes('--update')) {
    let was = {}; try { was = readAllowance(); } catch { /* (first run: today's counts are the allowance) */ }
    const next = lowerAllowance(now, was);
    writeFileSync(ALLOW, JSON.stringify(next, null, 2) + '\n');
    console.log(`wrote ${Object.keys(next).length} files, ${Object.values(next).reduce((a, b) => a + b, 0)} greps`);
  } else {
    const { over, under } = judgeGreps(now, readAllowance());
    for (const u of under) console.log(`below its allowance (run --update to lower it): ${u}`);
    for (const o of over) console.log(`ABOVE its allowance: ${o}`);
    process.exit(over.length ? 1 : 0);
  }
}
