// The tree-wide checks the pre-push always runs (review 2 Dec, F-04 / REL-05 / ARCH-04).
// The pre-push picks tests by what they import; a test that reads a whole tree (a ratchet, an allow-list, "no raw X anywhere in src") imports nothing a change touches, so it was never picked, and the
// full-run went red on rules a push could have caught in seconds. Those tests are found by reading the repository (`treeWideTests`, scripts/import-graph.mjs), so a new one is covered the day it
// is written, and the pre-push runs all of them every time, except the few that are slow and are named, frozen, in tests/global-slow.json (the full run by hand runs those).
// Pure functions, so tests/global-checks.test.ts pins them.
import { treeWideTests } from './import-graph.mjs';

/** A tree-wide test file that takes longer than this (seconds, alone on a warm checkout) belongs in tests/global-slow.json, which is frozen: it can only shrink. */
export const GLOBAL_SLOW_SECONDS = 20;

/**
 * Splits the tree-wide tests into those the pre-push runs every time and those it leaves to the full run by hand.
 * @param wide  names like `tests/x.test.ts` from `treeWideTests`
 * @param slow  the parsed tests/global-slow.json: { 'tests/x.test.ts': { seconds, why } }
 * @returns an object of run, left and stale: `stale` names entries of the slow list that are not tree-wide tests any more (delete them)
 */
export function splitGlobal(wide, slow) {
  const listed = new Set(Object.keys(slow ?? {}).filter((k) => !k.startsWith('_')));
  const run = wide.filter((t) => !listed.has(t));
  const left = wide.filter((t) => listed.has(t));
  const stale = [...listed].filter((t) => !wide.includes(t));
  return { run, left, stale };
}

/** The same from a file list and a reader (what the pre-push and the tests call). */
export function globalTests(files, read, slow, graph) {
  return splitGlobal(treeWideTests(files, read, graph), slow);
}
