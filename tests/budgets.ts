// The ceilings the tests tolerate, read from tests/budgets.json (a frozen file: scripts/frozen.mjs, so a number can only go down). A test never declares a ceiling inline; it asks for its own:
//     const { ON_LINE_MAX } = budgets(import.meta.url);          // numbers
//     const LEAD_MAX = budgetTable(import.meta.url, 'LEAD_MAX');  // a table of numbers
// A name the file does not hold throws, so a typo or a removed entry is loud, never an `undefined` that every comparison passes.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

const FILE = new URL('./budgets.json', import.meta.url);
const ROOT = fileURLToPath(new URL('../', import.meta.url));

type Entry = Record<string, number | Record<string, number>>;

/** The repo-relative path of a test file (tests/x.test.ts), from its `import.meta.url`. */
export const testKey = (url: string): string => relative(ROOT, fileURLToPath(url)).split('\\').join('/');

/** The whole file as it stands now (read each time: the guard test reads it after a change). */
export const allBudgets = (): Record<string, Entry | string> => JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Entry | string>;

const entryOf = (url: string): Entry => {
  const e = allBudgets()[testKey(url)];
  if (!e || typeof e === 'string') throw new Error(`tests/budgets.json has no entry for ${testKey(url)}`);
  return e;
};

/** A test file's numeric ceilings. Asking for one the file does not hold throws. */
export function budgets(url: string): Record<string, number> {
  const e = entryOf(url);
  return new Proxy({} as Record<string, number>, {
    get(_, name) {
      if (typeof name !== 'string') return undefined;
      const v = e[name];
      if (typeof v !== 'number') throw new Error(`tests/budgets.json: ${testKey(url)} has no number ${name}`);
      return v;
    },
  });
}

/** A test file's table of ceilings (a number per key). */
export function budgetTable(url: string, name: string): Record<string, number> {
  const v = entryOf(url)[name];
  if (!v || typeof v !== 'object') throw new Error(`tests/budgets.json: ${testKey(url)} has no table ${name}`);
  return v;
}
