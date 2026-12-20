// The typecheck (`npm run typecheck`): one tsc run with checkJs on (tsconfig.check.json), then only the errors that are ours to fix are kept.
// A .js without `// @ts-check` is judged on all but the "implicitly any" family; src/engine/hales and scripts/*.mjs are not judged (tests/typecheck-coverage.test.ts holds the count).

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tsc = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));

/** The "implicitly has an any type" family: what an untyped parameter or variable produces. */
export const IMPLICIT_ANY = new Set([7005, 7006, 7008, 7010, 7011, 7015, 7016, 7019, 7022, 7023, 7024, 7031, 7034, 7053]);
/** Whether a file opts in to full strictness: `// @ts-check` in its first five lines. */
export const optedIn = (text) => text.split('\n', 5).some((l) => /^\/\/\s*@ts-check\b/.test(l));

/** Keep the errors of one tsc run that are ours to fix. `read(file)` returns the file's text. */
export function keep(lines, read) {
  const out = []; let on = true;
  for (const l of lines) {
    const m = /^(.+?)\((\d+),(\d+)\): error TS(\d+):/.exec(l);
    if (m) {
      const [, file, , , code] = m;
      const js = /\.m?js$/.test(file);
      if (file.startsWith('src/engine/hales/')) on = false;
      else if (js && !file.startsWith('src/')) on = false;
      else on = !(js && IMPLICIT_ANY.has(Number(code)) && !optedIn(read(file)));
    } else if (!/^\s/.test(l)) on = true;   // (a line that starts with a space goes with the error above it)
    if (on) out.push(l);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let out = '';
  const c = spawn(process.execPath, [tsc, '--noEmit', '--pretty', 'false', '-p', 'tsconfig.check.json'], { cwd: root });
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { out += d; });
  c.once('error', (e) => { console.log(`typecheck: ${e.message}`); process.exit(1); });
  c.once('close', (status) => {
    const cache = new Map();
    const read = (f) => { if (!cache.has(f)) { try { cache.set(f, readFileSync(root + f, 'utf8')); } catch { cache.set(f, ''); } } return cache.get(f); };
    const lines = keep(out.split('\n').filter((l) => l.trim()), read);
    if (lines.length) console.log(lines.join('\n'));
    // a crash of tsc itself (a bad status and no error line at all) must not pass as clean
    const crashed = status !== 0 && !/error TS\d+/.test(out);
    if (crashed) console.log(`typecheck: tsc stopped without an error line (status ${status})\n${out.slice(0, 400)}`);
    process.exit(lines.some((l) => /error TS\d+/.test(l)) || crashed ? 1 : 0);
  });
}
