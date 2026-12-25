// @ts-check

// Which test files the pre-push runs, and in which order (Plan 50). Pure functions, so tests/pre-push-select.test.ts pins them.
//
// A test is "about" a changed file when it IMPORTS (or reads) it, at ANY depth (C1, 27 Nov review): `scripts/import-graph.mjs` reads every file's paths and the test runs when anything it names,
// or anything those name in turn, changed. (Before, only a test that named the changed file ITSELF ran: a change to `whole-pieces.ts` skipped the tests of `placed-network.ts`, which imports it.)
// The path match below, which needs an extension and a closing quote so `plate.ts` is not `plate-worker.ts`, stays as well, for a file the graph cannot see (one just deleted). A changed test file always runs.
// The shared shader files keep the wide net (a bare substring), because their gates matter: one edit to them can break any look.

import { affectedBy } from './import-graph.mjs';

/** @typedef {(name: string) => string} Read */
/** @typedef {Record<string, number>} Timings */

/** Files whose change runs every test that mentions them at all, however it is written. */
export const WIDE = [/(^|\/)cel-glsl\.ts$/, /(^|\/)materials\/shaders\.ts$/, /(^|\/)vessels\/shaders\.ts$/];
export const SECONDS_UNKNOWN = 8;   // (no entry in tests/timings.json: the mean of 1,649 files the gate had timed, 25 Dec)
export const SLOW_WARN_SECONDS = 30;

const stem = (/** @type {string} */ f) => f.replace(/\.(tsx?|mjs|js)$/, '');
const escapeRe = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The pattern an import of this changed file matches: `src/scene/lobule/plate` followed by an extension and a closing quote or backtick. */
export function importPattern(/** @type {string} */ changedFile) {
  return new RegExp(`${escapeRe(stem(changedFile))}\\.(ts|tsx|mjs|js)['"\`]`);
}

/** Tests at this graph distance or nearer always run (1 = the test names the changed file itself, which is all the old rule ran). */
export const ALWAYS_DEPTH = 1;
/** The estimated seconds of wall time the deeper tests may add before the rest are left to the daily run (`--deep` lifts it). */
export const DEEP_BUDGET_SECONDS = 150;

/** Wall seconds the short check spends on the tests that name a changed file, and the longest one it takes. */
export const SHORT_DIRECT_SECONDS = 90;
export const SHORT_DIRECT_FILE_SECONDS = 45;

/** The short check's tests: every changed test file, then those that name a changed file, quickest first, inside the budget; `left` names the rest.
 *  @param {Map<string, number>} depths @param {Record<string, number>} timings @param {number} lanes @returns {{ run: Map<string, number>, left: string[] }} */
export function shortRun(depths, timings, lanes, budget = SHORT_DIRECT_SECONDS) {
  const sec = (/** @type {string} */ f) => timings[f] ?? SECONDS_UNKNOWN;
  const run = new Map([...depths].filter(([, d]) => d === 0)), left = [];
  let used = 0;
  for (const [f] of [...depths].filter(([, d]) => d === ALWAYS_DEPTH).sort((a, b) => sec(a[0]) - sec(b[0]) || (a[0] < b[0] ? -1 : 1))) {
    if (sec(f) > SHORT_DIRECT_FILE_SECONDS || (used + sec(f)) / Math.max(1, lanes) > budget) left.push(f);
    else { run.set(f, ALWAYS_DEPTH); used += sec(f); }
  }
  return { run, left };
}

/** Tests that load the whole app shell in node: a file any distance down can stop it loading, so they run whenever the change reaches them at all. */
export const ANY_DEPTH = ['app-boundary.test.ts'];

/**
 * Every test about what changed, with its distance: 0 for a test that changed itself, 1 for one that names a changed file, 2 and more for one that reaches it through other files.
 * @param {string[]} changed  repo-relative paths that differ from the base
 * @param {string[]} tests    the names of the files in tests/ (`x.test.ts`)
 * @param {Read} read     (name) => the text of tests/<name>
 * @param {Map<string, Set<string>> | null} [graph]  optional: the import graph (`buildGraph`)
 * @returns {Map<string, number>} test file name, distance
 */
export function selectWithDepth(changed, tests, read, graph = null) {
  const chosen = new Map(changed.filter((f) => /^tests\/.+\.test\.ts$/.test(f) && tests.includes(f.slice(6))).map((f) => [f.slice(6), 0]));
  if (graph) for (const [f, d] of affectedBy(graph, changed)) if (/^tests\/[^/]+\.test\.ts$/.test(f) && tests.includes(f.slice(6)) && !chosen.has(f.slice(6))) chosen.set(f.slice(6), d);
  for (const t of ANY_DEPTH) if ((chosen.get(t) ?? 0) > ALWAYS_DEPTH) chosen.set(t, ALWAYS_DEPTH);
  const srcs = changed.filter((f) => /^(src|scripts)\//.test(f));
  if (!srcs.length) return chosen;
  const narrow = srcs.filter((f) => !WIDE.some((w) => w.test(f))).map(importPattern);
  const wide = srcs.filter((f) => WIDE.some((w) => w.test(f))).map(stem);
  for (const t of tests) {
    if (chosen.has(t)) continue;
    const text = read(t);
    if (narrow.some((re) => re.test(text)) || wide.some((s) => text.includes(s))) chosen.set(t, 1);
  }
  return chosen;
}

/**
 * The sorted names of the test files about what changed, at any depth (see `selectWithDepth`).
 * @param {Map<string, Set<string>> | null} [graph]
 */
export function selectTests(/** @type {string[]} */ changed, /** @type {string[]} */ tests, /** @type {Read} */ read, graph = null) {
  return [...selectWithDepth(changed, tests, read, graph).keys()].sort();
}

/**
 * Which of the selected tests run now. The near ones (ALWAYS_DEPTH or closer) always run; then the area sweeps in `first` (tests/area-sweeps.json), then the other deeper ones nearest first, while their own estimated wall time
 * (sum of seconds over the cores) stays inside `budget`; the rest are returned as `left` so the push can say so out loud, never silently.
 * @param {Map<string, number>} depths  test name, distance from selectWithDepth
 */
export function withinBudget(depths, /** @type {Timings} */ timings, /** @type {number} */ lanes, budget = DEEP_BUDGET_SECONDS, first = /** @type {Set<string>} */ (new Set())) {
  const sec = (/** @type {string} */ f) => timings[f] ?? SECONDS_UNKNOWN;
  // the near ones, then the area sweeps (`first`: what the change can affect), then the rest nearest first
  const tier = (/** @type {[string, number]} */ [f, d]) => (d <= ALWAYS_DEPTH ? 0 : first.has(f) ? 1 : 2);
  const order = [...depths].sort((a, b) => tier(a) - tier(b) || a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  const run = /** @type {string[]} */ ([]), left = /** @type {string[]} */ ([]);
  let deep = 0, total = 0;   // (the near tests are not counted against the budget: they run whatever they cost)
  for (const [f, d] of order) {
    if (d <= ALWAYS_DEPTH) { run.push(f); total += sec(f); continue; }
    if ((deep + sec(f)) / Math.max(1, lanes) <= budget) { run.push(f); deep += sec(f); total += sec(f); } else left.push(f);
  }
  return { run, left, estimateSeconds: Math.round(total / Math.max(1, lanes)) };
}

/** Longest first by the recorded seconds, so the slowest file starts at once and the run ends when it does, not after it. Ties and unknowns by name. */
export function longestFirst(/** @type {string[]} */ files, /** @type {Timings} */ timings) {
  const sec = (/** @type {string} */ f) => timings[f] ?? SECONDS_UNKNOWN;
  return [...files].sort((a, b) => sec(b) - sec(a) || (a < b ? -1 : 1));
}

/**
 * The tests a change runs by WHAT IT CAN AFFECT (tests/area-sweeps.json, 5 Dec): a sweep walks every slide of every talk, or every sheet, through one helper, so it reaches a deck, camera or label file only
 * 3 to 5 files deep and the depth budget above left it to the full run by hand (7 of 7 recorded nights red; on 5 Dec a deck wording change broke title-two-lines and notes-live-numbers, a camera change the label
 * sweeps, and the pre-push ran none of them). A changed file under a sweep's `when` prefix runs every test that names one of its `anchors` directly (an edge in the import graph, so a new sweep test joins by
 * importing the helper; a changed anchor itself runs its tests through the graph already).
 * @param {string[]} changed  repo-relative paths that differ from the base
 * @param {string[]} tests    the names of the files in tests/
 * @param {Map<string, Set<string>>} graph  the import graph (`buildGraph`)
 * @param {{ sweeps: { name: string, when: string[], anchors: string[] }[] }} config  tests/area-sweeps.json
 * @returns {Map<string, string[]>} test file name, the names of the sweeps it runs for
 */
export function areaSweeps(changed, tests, graph, config) {
  const out = /** @type {Map<string, string[]>} */ (new Map()), have = new Set(tests);
  for (const s of config.sweeps) {
    if (!changed.some((f) => s.when.some((w) => f.startsWith(w)))) continue;
    for (const [from, deps] of graph) {
      const m = /^tests\/([^/]+\.test\.ts)$/.exec(from);
      if (!m || !have.has(m[1]) || !s.anchors.some((a) => deps.has(a))) continue;
      if (!out.has(m[1])) out.set(m[1], []);
      /** @type {string[]} */ (out.get(m[1])).push(s.name);
    }
  }
  return out;
}

/**
 * Adds the area sweeps to the selection, AHEAD of the other deep tests: `first` goes to `withinBudget`, so the sweeps take the deep budget's seconds before the tests that only happen to import
 * the change from far off (the push costs what it cost; it spends the time on the tests most likely to break). A member over `maxSeconds` alone (tests/timings.json) is returned in `slow` so the
 * push names it (the full run by hand still runs it; make it faster and it runs here again). A member the graph puts at distance 0 or 1 is left as it is: it runs whatever it costs, as before.
 * @param {Map<string, number>} depths  from selectWithDepth (changed in place: a member the graph does not reach is added at distance ALWAYS_DEPTH + 1)
 * @param {Map<string, string[]>} sweeps  test, sweep names from areaSweeps
 * @returns {{ first: Set<string>, slow: string[] }}
 */
export function addSweeps(depths, sweeps, /** @type {Timings} */ timings, /** @type {number} */ maxSeconds) {
  const first = /** @type {Set<string>} */ (new Set()), slow = /** @type {string[]} */ ([]);
  for (const t of [...sweeps.keys()].sort()) {
    if ((depths.get(t) ?? Infinity) <= ALWAYS_DEPTH) continue;
    if ((timings[t] ?? SECONDS_UNKNOWN) > maxSeconds) { slow.push(t); depths.delete(t); continue; }
    if (!depths.has(t)) depths.set(t, ALWAYS_DEPTH + 1);
    first.add(t);
  }
  return { first, slow };
}

/** The test files of the triggered sweeps that may run in shared processes: every sweep that selected the file says `shared` (tests/area-sweeps.json). */
export function sharedSweeps(/** @type {Map<string, string[]>} */ sweeps, /** @type {{ sweeps: { name: string, shared?: boolean }[] }} */ config) {
  const shared = new Set(config.sweeps.filter((s) => s.shared).map((s) => s.name));
  return new Set([...sweeps].filter(([, names]) => names.every((n) => shared.has(n))).map(([t]) => t));
}

/**
 * Splits test files into `lanes` groups of about equal seconds (the longest first, each into the lightest group), for running each group in ONE process (`--experimental-test-isolation=none`): the
 * decks, the slide figures and the scene a sweep builds are then built once per group, not once per file (the 10 label sweeps, 5 Dec: 130 s of CPU one per process, 64 s in one shared process; the
 * deck walks only 128 s to 103 s, and two of them read state another left behind, so only a sweep marked `shared` runs this way).
 * @returns string[][] (no empty groups)
 */
export function shareGroups(/** @type {string[]} */ files, /** @type {Timings} */ timings, /** @type {number} */ lanes) {
  const groups = Array.from({ length: Math.max(1, lanes) }, () => ({ s: 0, files: /** @type {string[]} */ ([]) }));
  for (const f of longestFirst(files, timings)) { const g = groups.reduce((a, b) => (b.s < a.s ? b : a)); g.files.push(f); g.s += timings[f] ?? SECONDS_UNKNOWN; }
  return groups.filter((g) => g.files.length).map((g) => g.files);
}
