// @ts-check

/// <reference path="./page-globals.d.ts" />

// The typecheck (`npm run typecheck`): one tsc run with checkJs on (tsconfig.check.json), then only the errors that are ours to fix are kept.
// A .js or a script's .mjs without `// @ts-check` is judged on all but the "implicitly any" family; src/engine/hales is not judged (tests/typecheck-coverage.test.ts).

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tsc = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));

/** The "implicitly has an any type" family: what an untyped parameter or variable produces. */
export const IMPLICIT_ANY = new Set([7005, 7006, 7008, 7010, 7011, 7015, 7016, 7019, 7022, 7023, 7024, 7031, 7034, 7053]);
/** Whether a file opts in to full strictness: `// @ts-check` in its first five lines. */
export const optedIn = (/** @type {string} */ text) => text.split('\n', 5).some((l) => /^\/\/\s*@ts-check\b/.test(l));

/** Its bytes are part of the signature of a committed table (shunt-courses-lib.mjs): annotating it means making the table again. */
const STAMPED = new Set(['scripts/gen-shunt-courses.mjs']);

/** Keep the errors of one tsc run that are ours to fix. `read(file)` returns the file's text. */
export function keep(/** @type {string[]} */ lines, /** @type {(file: string) => string} */ read) {
  const out = /** @type {string[]} */ ([]); let on = true;
  for (const l of lines) {
    const m = /^(.+?)\((\d+),(\d+)\): error TS(\d+):/.exec(l);
    if (m) {
      const [, file, , , code] = m;
      const js = /\.m?js$/.test(file);
      if (file.startsWith('src/engine/hales/')) on = false;
      else if (js && !/^(src|scripts)\//.test(file)) on = false;
      else if (code === '18047' && STAMPED.has(file)) on = false;
      else on = !(js && IMPLICIT_ANY.has(Number(code)) && !optedIn(read(file)));
    } else if (!/^\s/.test(l)) on = true;   // (a line that starts with a space goes with the error above it)
    if (on) out.push(l);
  }
  return out;
}

/** What a clean run did not look at: the dropped untyped-parameter errors and the files they are in. */
export function unjudged(/** @type {string[]} */ lines, /** @type {(file: string) => string} */ read) {
  const files = new Set(); let errors = 0;
  for (const l of lines) {
    const m = /^(.+?)\((\d+),(\d+)\): error TS(\d+):/.exec(l);
    if (!m || m[1].startsWith('src/engine/hales/') || !/\.m?js$/.test(m[1]) || !IMPLICIT_ANY.has(Number(m[4])) || optedIn(read(m[1]))) continue;
    files.add(m[1]); errors++;
  }
  return { errors, files: files.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let out = '';
  const c = spawn(process.execPath, [tsc, '--noEmit', '--pretty', 'false', '-p', 'tsconfig.check.json'], { cwd: root });
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { out += d; });
  c.once('error', (e) => { console.log(`typecheck: ${e.message}`); process.exit(1); });
  c.once('close', (status) => {
    const cache = new Map();
    const read = (/** @type {string} */ f) => { if (!cache.has(f)) { try { cache.set(f, readFileSync(root + f, 'utf8')); } catch { cache.set(f, ''); } } return cache.get(f); };
    const lines = keep(out.split('\n').filter((l) => l.trim()), read);
    if (lines.length) console.log(lines.join('\n'));
    const skipped = unjudged(out.split('\n'), read);
    if (skipped.errors) console.log(`typecheck: not judged: ${skipped.errors} untyped-parameter errors in ${skipped.files} .js and script files without // @ts-check`);
    // a crash of tsc itself (a bad status and no error line at all) must not pass as clean
    const crashed = status !== 0 && !/error TS\d+/.test(out);
    if (crashed) console.log(`typecheck: tsc stopped without an error line (status ${status})\n${out.slice(0, 400)}`);
    process.exit(lines.some((l) => /error TS\d+/.test(l)) || crashed ? 1 : 0);
  });
}
