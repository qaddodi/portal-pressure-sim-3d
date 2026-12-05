// A ceiling a test tolerates lives in tests/budgets.json, a frozen file (scripts/frozen.mjs): against the branch this one forks from, no number in it rises. A ceiling written in the test file is a
// number the freeze cannot see, and daab307cf raised three of them (heart-name-beside 11 to 18, labels-everywhere 41/836 to 116/836) to get a red night green. The rule is general, so it is pinned
// across every file under tests/, not on the three that were found: no UPPER_CASE constant named for a ceiling (MAX, CEILING, CAP, BUDGET, LIMIT, PER_SLIDE, BASELINE) is declared there with a number,
// a table of numbers or a literal list of ceilings; it is read from the file with budgets() / budgetTable() (tests/budgets.ts).
// Floors (MIN_...) are not ceilings: a floor that falls is a looser test, but the freeze only holds what may not rise, so they stay where they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FROZEN } from '../scripts/frozen.mjs';
import { allBudgets, budgetTable, budgets } from './budgets.ts';

const CEILING_NAME = /(?:^|_)(?:MAX|CEILING|CAP|BUDGET|LIMIT|PER_SLIDE|BASELINE)(?:_|$)/;

/** The ceilings a source text declares inline: `NAME = 18`, `NAME = -1`, `NAME = (3)`, `NAME = 116 / 836`, `NAME = { a: 1 }`, `NAME = [{ ... max: 0 }]`; a name read from budgets() is not one. */
export function inlineCeilings(text: string): string[] {
  const out: string[] = [];
  text.split('\n').forEach((line, i) => {
    if (!/^\s*(?:export\s+)?(?:const|let|var)\s/.test(line)) return;
    for (const m of line.matchAll(/(?:^|[\s,])([A-Z][A-Z0-9_]*)(?:\s*:\s*[^=]+?)?\s*=\s*(?=(.{0,160}))/g)) {
      const [, name, init] = m as unknown as [string, string, string];
      if (!CEILING_NAME.test(name)) continue;
      const literal = /^[-+]?\(?\s*\d/.test(init)
        || (/^\{/.test(init) && /[\w'"]+\s*:\s*-?\d/.test(init))
        || (/^\[\s*$/.test(init.trim()) && /\bmax:/.test(text.split('\n').slice(i + 1, i + 4).join('\n')))
        || (/^\[/.test(init) && /\bmax:\s*\d/.test(init));
      if (literal) out.push(`${name} = ${init.trim().slice(0, 40)}`);
    }
  });
  return out;
}

const testFiles = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return f === 'fixtures' ? [] : testFiles(p);
  return /\.(?:ts|mts|mjs|js)$/.test(f) ? [p] : [];
});

test('the rule sees an inline ceiling, however it is written, and lets a read one and a floor through', () => {
  for (const bad of ['const ON_LINE_MAX = 18;', 'const A_MAX = 1, B_MAX = 2;', '  const MAX = 0.14;', 'const X_PER_SLIDE = 116 / 836;', 'const LEAD_MAX: Record<string, number> = { cv: 110 };',
    'const STEP_BUDGET_MS = 6;', 'const BOOT_FILES_CEILING = 989;', 'let Y_MAX = -1;', 'const CONTEXT_CAP = (16);', 'const LATE_BASELINE: Record<string, number> = { PV: 0 };',
    'export const TOUCH_LIMIT = 44;', 'const Y_MIN = 30, Y_MAX = 75, FIRST = 0.05;']) assert.ok(inlineCeilings(bad).length >= 1, bad);
  assert.equal(inlineCeilings('const CEILING: { what: string; max: number }[] = [\n  { what: "a", max: 0 },\n];').length, 1, 'a literal table of ceilings');
  for (const ok of ['const ON_LINE_MAX = budgets(import.meta.url).ON_LINE_MAX;', "const LEAD_MAX = budgetTable(import.meta.url, 'LEAD_MAX');", 'const MIN_STEPS = 880;', 'const Y_MIN = 30;',
    'const MAX_STEP = DOF_PASS_PEAK / 5;', '// const ON_LINE_MAX = 18;', 'assert.ok(n <= MAX, `x`);', 'const MAX_W = lookup[3];']) assert.deepEqual(inlineCeilings(ok), [], ok);
});

test('no test file declares a ceiling inline: every one is in tests/budgets.json, which is frozen', () => {
  const found: string[] = [];
  for (const f of testFiles('tests')) {
    if (f === 'tests/budgets-not-inline.test.ts' || f === 'tests/budgets.ts') continue;
    for (const c of inlineCeilings(readFileSync(f, 'utf8'))) found.push(`${f}: ${c}`);
  }
  assert.deepEqual(found, [], `a ceiling declared in a test file is a number scripts/frozen.mjs cannot guard. Put it in tests/budgets.json and read it with budgets(import.meta.url) (tests/budgets.ts); a raise needs the "Allowance-Raise: tests/budgets.json <who decided, why>" trailer`);
});

test('tests/budgets.json is on the frozen list, and every entry belongs to a test file that reads it by that name', () => {
  assert.ok((FROZEN as string[]).includes('tests/budgets.json'), 'scripts/frozen.mjs FROZEN lists tests/budgets.json');
  for (const [file, entry] of Object.entries(allBudgets())) {
    if (file.startsWith('_')) continue;
    const text = readFileSync(file, 'utf8');
    assert.equal(typeof entry, 'object', file);
    for (const [name, v] of Object.entries(entry as Record<string, unknown>)) {
      assert.ok(new RegExp(`\\b${name}\\b`).test(text), `${file} no longer uses ${name}: delete its entry (an entry nobody reads is a number nothing checks)`);
      assert.ok(typeof v === 'number' || (v && typeof v === 'object' && Object.values(v).every((x) => typeof x === 'number')), `${file} ${name} is a number or a table of numbers`);
    }
  }
});

test('a budget a file does not hold throws instead of reading as undefined, and the ratio kept as a number is the one it was', () => {
  assert.throws(() => budgets(import.meta.url).NOT_THERE, /no entry for tests\/budgets-not-inline\.test\.ts/);
  assert.throws(() => budgets(new URL('./heart-name-beside.test.ts', import.meta.url).href).NOT_THERE, /has no number NOT_THERE/);
  assert.throws(() => budgetTable(new URL('./heart-name-beside.test.ts', import.meta.url).href, 'ON_LINE_MAX'), /has no table/);
  // (116 / 836 until 5 Dec, when organ names nobody asked for gave way to the vessel lines, his pick: 0)
  assert.equal(budgets(new URL('./labels-everywhere.test.ts', import.meta.url).href).ORGAN_ON_VESSEL_PER_SLIDE, 0, 'the budget file holds 0 exactly');
});
