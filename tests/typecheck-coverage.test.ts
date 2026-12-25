// new-feature: scripts/typecheck.mjs (20 Dec audit M2: 22,400 lines of .js under src/ were never type-checked)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { keep, optedIn, unjudged } from '../scripts/typecheck.mjs';
import { budgets } from './budgets.ts';

const { NOCHECK_MAX, JS_NOT_STRICT_MAX } = budgets(import.meta.url);
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  return e.isDirectory() ? (p === join('src', 'engine', 'hales') ? [] : walk(p)) : [p.split('\\').join('/')];
});
const code = walk('src').filter((f) => /\.(ts|tsx|js|mjs)$/.test(f));

test('the checker keeps real errors, of src/ and of scripts/, and drops only the engine copy and the untyped-parameter family of a file that has not opted in', () => {
  const err = (f: string, c: number) => `${f}(1,1): error TS${c}: x`;
  const text: Record<string, string> = { 'src/a.js': 'const a = 1;', 'src/b.js': '// @ts-check\nconst b = 1;', 'scripts/z.mjs': '#!/usr/bin/env node\n// @ts-check\n' };
  const read = (f: string) => text[f] ?? '';
  const lines = [err('src/a.js', 7006), err('src/a.js', 2339), err('src/b.js', 7006), err('src/engine/hales/x.js', 2339), err('src/c.ts', 7006)];
  assert.deepEqual(keep(lines, read), [err('src/a.js', 2339), err('src/b.js', 7006), err('src/c.ts', 7006)]);
  const scripts = [err('scripts/y.mjs', 2339), err('scripts/y.mjs', 7006), err('scripts/z.mjs', 7006), err('scripts/sub/w.mjs', 18047), err('scripts/gen-shunt-courses.mjs', 18047)];
  assert.deepEqual(keep(scripts, read), [scripts[0], scripts[2], scripts[3]], 'a script is judged like a .js file under src/');
  assert.deepEqual(keep([err('src/a.js', 2339), '  Type x is not assignable', err('src/a.js', 7006), '  more'], read), [err('src/a.js', 2339), '  Type x is not assignable'], 'an error\'s own continuation lines go with it');
  assert.deepEqual(unjudged(lines, read), { errors: 1, files: 1 }, 'a clean run says what it left out');
  assert.equal(optedIn('\n// @ts-check\n'), true); assert.equal(optedIn('const x = 1; // @ts-check'), false);
});

test('no file under src/ switches the checker off, and the .js files not yet typed strict only go down in number', () => {
  const nocheck = code.filter((f) => /^\s*\/\/\s*@ts-nocheck\b/m.test(readFileSync(f, 'utf8')));
  assert.ok(nocheck.length <= NOCHECK_MAX, `@ts-nocheck in ${nocheck.join(', ')}: type the file (JSDoc) instead`);
  const loose = code.filter((f) => /\.m?js$/.test(f) && !optedIn(readFileSync(f, 'utf8')));
  assert.ok(loose.length <= JS_NOT_STRICT_MAX, `${loose.length} .js files lack \`// @ts-check\` (ceiling ${JS_NOT_STRICT_MAX}): a new .js file starts with it`);
});

test('the files that decide what an imported or shared deck may carry are checked strict', () => {
  for (const f of ['src/ui/deck/kit/import-safety.js', 'src/ui/deck/kit/share-link.js', 'src/ui/deck/kit/deck-source.js']) assert.equal(optedIn(readFileSync(f, 'utf8')), true, `${f} opts in to the strict check`);
});
