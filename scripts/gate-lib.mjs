// The pure parts of the pre-push gate (scripts/pre-push.mjs), so tests/pre-push-gate.test.ts pins them: the base the push is judged against, the quarantine file, the tests that need the chart bake,
// the progress line. Nothing here touches git, the disk or the clock on its own: the caller passes them in.

/** An integration branch that is not fetched is a problem to fix, never a reason to judge the push against `main` (which holds only a README): `base` is null then and `problem` says what to run. */
export const INTEGRATION = 'claude/project-thread-ge1swr';

/**
 * Picks the ref the push is judged against.
 * @param {{ want?: string, rev: (ref: string) => boolean, fetch: () => boolean }} io  `rev(ref)` says whether the ref exists; `fetch()` fetches the integration branch and says whether it worked
 * @returns {{ base: string | null, problem: string | null }}
 */
export function resolveBase({ want = '', rev, fetch }) {
  if (want) return rev(want) ? { base: want, problem: null } : { base: null, problem: `--base ${want} (or PPS_BASE) names a ref git does not have` };
  const ref = `origin/${INTEGRATION}`;
  if (rev(ref)) return { base: ref, problem: null };
  if (fetch() && rev(ref)) return { base: ref, problem: null };
  return { base: null, problem: `${ref} is not here and could not be fetched: run \`git fetch origin ${INTEGRATION}\`, or name a ref with --base <ref>. The gate never falls back to origin/main (it holds only a README, so every file would count as changed).` };
}

/** The longest a quarantine entry may last from the day it was written. A longer wait is a renewal, and a renewal is a new `since`, so it shows in git. */
export const QUARANTINE_MAX_DAYS = 14;
const DAY = 86400000;
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** The name a quarantine entry gives to a failure of the whole file (a timeout, a crash before any test reported, an unexpected skip): it covers nothing a single test reports. */
export const FILE_LEVEL = '(file)';

/**
 * Reads tests/quarantine.json: known-red tests per file, with an owner, a reason, the days it runs and `tests` (`{ name, expect? }`: the exact test name and text its failure must contain).
 * @param {Record<string, any>} q  the parsed file (keys starting with `_` are notes)
 * @param {string} today  `YYYY-MM-DD`
 * @param {(file: string) => boolean} exists  whether the test file is in the repository
 * @returns {{ active: Map<string, any>, expired: string[], problems: string[] }}  `active` is honoured by the gate; `expired` entries are ordinary tests again; `problems` fail the gate
 */
export function readQuarantine(q, today, exists) {
  const active = new Map(), expired = [], problems = [];
  for (const [file, e] of Object.entries(q ?? {})) {
    if (file.startsWith('_')) continue;
    const bad = (why) => problems.push(`${file}: ${why}`);
    if (!/^tests\/[^/]+\.test\.ts$/.test(file)) { bad('the key must be a test file, tests/<name>.test.ts'); continue; }
    if (!exists(file)) { bad('no such test file (delete the entry)'); continue; }
    if (!e || typeof e.owner !== 'string' || !e.owner.trim()) { bad('needs an owner (a thread title or a person)'); continue; }
    if (typeof e.why !== 'string' || e.why.trim().length < 10) { bad('needs a reason in a sentence (what is red and why it is not fixed now)'); continue; }
    if (!isDay(e.since) || !isDay(e.expires)) { bad('`since` and `expires` are days, YYYY-MM-DD'); continue; }
    const span = (Date.parse(`${e.expires}T00:00:00Z`) - Date.parse(`${e.since}T00:00:00Z`)) / DAY;
    if (span <= 0) { bad('`expires` must be after `since`'); continue; }
    if (span > QUARANTINE_MAX_DAYS) { bad(`lasts ${span} days; at most ${QUARANTINE_MAX_DAYS} from \`since\` (to renew, write a new \`since\` and say why)`); continue; }
    if (e.since > today) { bad('`since` is in the future'); continue; }
    const tests = namedTests(e.tests);
    if (typeof tests === 'string') { bad(tests); continue; }
    if (e.expires < today) expired.push(file); else active.set(file, { ...e, tests });
  }
  return { active, expired, problems };
}

/** The `tests` of a quarantine entry as `{ name, expect }` rows, or the sentence that says what is wrong with them. */
function namedTests(list) {
  if (!Array.isArray(list) || !list.length) return `needs \`tests\`: the names of the tests that are red (a whole file is never quarantined; \`${FILE_LEVEL}\` names a file that times out or crashes)`;
  const rows = [], seen = new Set();
  for (const t of list) {
    const row = typeof t === 'string' ? { name: t } : t;
    if (!row || typeof row.name !== 'string' || !row.name.trim()) return 'every entry of `tests` needs a `name` (the test\'s exact name)';
    if (row.expect !== undefined && (typeof row.expect !== 'string' || !row.expect.trim())) return `\`expect\` of "${row.name}" must be text its failure message contains`;
    if (seen.has(row.name)) return `"${row.name}" is named twice`;
    seen.add(row.name); rows.push({ name: row.name, expect: row.expect ?? '' });
  }
  return rows;
}

/** How the gate starts node on test files. One file runs as itself: under `--test` a child that is force-exited loses the end of its report (22 Dec). A shared sweep runs in one process. */
export const runnerArgs = (shared) => [...(shared ? ['--test', '--experimental-test-isolation=none'] : []), '--test-force-exit'];

/** The failures of a run that did not pass: the tests the reporter named, and the file itself when they are not the whole story (a failed test exits 1; any other code is a crash). */
export function failuresOf(r) {
  const list = [...r.report.failures];
  if (r.timedOut) list.push({ name: FILE_LEVEL, message: `timed out after ${Math.round(r.seconds)} s` });
  else if (!list.length || r.code !== 1) list.push({ name: FILE_LEVEL, message: r.out.trim().split('\n').slice(-6).join(' ').slice(-600) });
  return list;
}

/** Parses the gate reporter's lines (scripts/gate-reporter.mjs) of one run: `failures` and `passed` are `{ name, message }` / names. A line that is not JSON is ignored. */
export function parseRunReport(text) {
  const failures = [], passed = [];
  for (const line of String(text ?? '').split('\n')) {
    let r; try { r = JSON.parse(line); } catch { continue; }
    if (!r || typeof r.name !== 'string') continue;
    // (a file that dies before any test reports is one failure named for the file itself)
    if (r.r === 'fail') failures.push({ name: r.file && r.name === r.file ? FILE_LEVEL : r.name, message: String(r.message ?? '') }); else if (r.r === 'pass') passed.push(r.name);
  }
  return { failures, passed };
}

/** What an entry covers of one run: a failure is `known` only when a listed test of that name fails with its `expect` text; `fresh` fails the gate; `mended` passes now; `missing` was not reported. */
export function judgeQuarantine(entry, run) {
  const flat = (s) => String(s).replace(/\s+/g, ' ');
  const known = [], fresh = [];
  for (const f of run.failures) {
    const t = entry.tests.find((x) => x.name === f.name);
    if (!t) fresh.push({ name: f.name, why: 'a test the quarantine does not name' });
    else if (t.expect && !flat(f.message).includes(flat(t.expect))) fresh.push({ name: f.name, why: `it fails differently than the entry expects ("${t.expect}")` });
    else known.push(f.name);
  }
  const failing = new Set(run.failures.map((f) => f.name)), passing = new Set(run.passed);
  return { known, fresh, mended: entry.tests.filter((t) => passing.has(t.name)).map((t) => t.name), missing: entry.tests.filter((t) => !failing.has(t.name) && !passing.has(t.name) && t.name !== FILE_LEVEL).map((t) => t.name) };
}

/**
 * Splits test files by whether they read the baked chart data (they call `ensureChartsBaked`, which starts a cold bake of every deck, about 8 minutes on 4 cores, when the files are stale: 37 of them did so
 * at once on 13 Dec and the pre-push looked hung). `needs` is the set of test files that reach tests/baked-decks.ts through the import graph.
 */
export function splitByCharts(files, needs) {
  return { plain: files.filter((f) => !needs.has(f)), charts: files.filter((f) => needs.has(f)) };
}

/** One progress line for a run of many files: how many are done, which are running, how long it has been. */
export function progressLine({ done, total, running, seconds, failed }) {
  const names = running.slice(0, 3).join(', ') + (running.length > 3 ? `, +${running.length - 3}` : '');
  return `pre-push: ${String(done).padStart(String(total).length)}/${total} tests done after ${Math.round(seconds)} s${failed ? `, ${failed} FAILED` : ''}${running.length ? `; running: ${names}` : ''}`;
}

/** The record's rows, newest first whatever order the file keeps them in. */
export const newestFirst = (rows) => [...(rows ?? [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));

/** The failures of a run that are not already known: `now` and `before` are lists of { file, name }; `known` is a set of test files whose red is accepted, or a function `(failure) => boolean` (the quarantine, by test name). */
export function newFailures(now, before, known = new Set()) {
  const isKnown = typeof known === 'function' ? known : (f) => known.has(f.file);
  const key = (f) => `${f.file}::${f.name}`;
  const was = new Set(before.map(key)), is = new Set(now.map(key));
  return {
    added: now.filter((f) => !was.has(key(f)) && !isKnown(f)),
    fixed: before.filter((f) => !is.has(key(f))),
    still: now.filter((f) => was.has(key(f)) || isKnown(f)),
  };
}

/** A test file whose recorded seconds are over this is left to a full run by hand (scripts/tests-daily.mjs) unless it is a test file the change itself touched (`--deep` runs it): the review's own rule, "a slow test is the bug". */
export const SLOW_LEFT_SECONDS = 45;
/** Seconds the typecheck, lint and bakes take beside the tests (they run on their own cores first). */
export const FIXED_SECONDS = 60;

/**
 * Chooses which test files the gate runs inside its time budget, and names what it leaves out and why.
 * @param {Map<string, number>} priority  0 = a test file the change touched (always runs), 1 = names a changed file, 2 = a fast tree-wide test, 3 = a sweep for what the change can affect, 4 = reaches the change deeper
 * @param {(f: string) => number} seconds  recorded seconds of a file (CPU, beside other files: a little high, on purpose)
 * @param {{ cores: number, budget: number, deep?: boolean }} o
 * @returns {{ run: string[], left: { file: string, why: 'slow' | 'budget', seconds: number }[], estimate: number }}  `estimate` is the wall seconds the tests are expected to take
 */
export function fitBudget(priority, seconds, { cores, budget, deep = false }) {
  // (0.8: the seconds on record are alone or lightly loaded, and a run of 327 files took 301 s against an estimate of 239)
  const capacity = Math.max(30, budget - FIXED_SECONDS) * Math.max(1, cores - 1) * 0.8;
  const order = [...priority].sort((a, b) => a[1] - b[1] || seconds(a[0]) - seconds(b[0]) || (a[0] < b[0] ? -1 : 1));
  const run = [], left = /** @type {{ file: string, why: 'slow' | 'budget', seconds: number }[]} */ ([]);
  let used = 0;
  for (const [file, p] of order) {
    const s = seconds(file);
    if (p === 0 || deep) { run.push(file); used += s; continue; }
    if (s > SLOW_LEFT_SECONDS) { left.push({ file, why: 'slow', seconds: s }); continue; }
    if (p === 1) { run.push(file); used += s; continue; }   // (a test that names a changed file runs whatever the budget says, as it always did)
    if (used + s > capacity) { left.push({ file, why: 'budget', seconds: s }); continue; }
    run.push(file); used += s;
  }
  return { run, left, estimate: Math.round(used / Math.max(1, cores - 1)) };
}

/** The seconds a file is known to take: what the slow list declares (tests/global-slow.json), then the committed timings, then what earlier runs saw. A file the repository itself calls slow was
 *  planned as an unknown 5 s on a machine with no memory (the server's runner), run, and stopped at the timeout: the gate's first red of 21 Dec, glsl-compile at 240 s. */
export const knownSeconds = (slowList, committed, seen) =>
  ({ ...Object.fromEntries(Object.entries(slowList ?? {}).filter(([, v]) => v?.seconds > 0).map(([f, v]) => [f.replace(/^tests\//, ''), v.seconds])), ...committed, ...seen });

/** A file's own time limit: the run's, or five times the seconds it is known to take (the server's runner, three files beside it: shader-bindings, declared 90 s, had printed nothing at 240 s). */
export const fileLimit = (timeout, seconds) => Math.max(timeout, 5 * (seconds ?? 0));
/** The second after which the run starts only what the change touched or names (priority 0 and 1): late enough to use the time, early enough that what runs then ends before the cap. */
export const lateFrom = ({ budget, cap, timeout }) => Math.max(budget, cap - 2 * timeout - 30);
/** Whether a unit of the queue (a file, or a group of sweep files run in one process) may be left out once the run is late: no file in it is one the change touched or names. */
export const leftWhenLate = (unit, priority) => (Array.isArray(unit) ? unit : [unit]).every((f) => (priority.get(f) ?? 9) > 1);

/** Folds this run's seconds into the remembered ones (halfway, so one loaded run does not decide). */
export function foldTimings(before, now) {
  const out = { ...before };
  for (const [f, s] of Object.entries(now)) out[f] = before[f] === undefined ? Math.round(s * 10) / 10 : Math.round(((before[f] + s) / 2) * 10) / 10;
  return out;
}

/**
 * The tests a `node --test` run skipped, read from its TAP output (the form node prints into a pipe: `ok 3 - name # SKIP reason`, and the summary line `# skipped 3`). A gate that skips did not run
 * what it is named for (review 2 Dec F-06; 16 Dec TEST-05: only a full run turned a skip red, and none ran), so the pre-push gate reads this after every file and fails on a skip the file is not allowed.
 * A `todo` is not a skip (it is a test that says it is not met yet, and still runs).
 * @param {string} out  the run's stdout and stderr
 * @returns {{ count: number, names: string[] }}  `count` is the larger of the named lines and the summary's number, so a skip nested under a name the pattern misses still counts
 */
export function skipsIn(out) {
  const names = [...out.matchAll(/^[ \t]*ok \d+ - (.*?) # SKIP\b[ \t]*(.*)$/gim)].map((m) => (m[2] ? `${m[1]} (${m[2].trim()})` : m[1]));
  const summary = [...out.matchAll(/^# skipped (\d+)\s*$/gm)].reduce((s, m) => s + Number(m[1]), 0);
  return { count: Math.max(names.length, summary), names };
}

/**
 * Whether a run's skips are allowed: a single test file may skip only when tests/may-skip.json names it (a key starting with `_` is prose); a group of files run in one process is judged file by file when it is run alone.
 * @param {string} out  the run's output
 * @param {string[]} files  the test files the run was given, `tests/x.test.ts`
 * @param {Record<string, unknown>} maySkip  the parsed tests/may-skip.json
 * @returns {string | null}  the sentence that fails the gate, or null
 */
export function unexpectedSkip(out, files, maySkip) {
  const { count, names } = skipsIn(out);
  if (!count) return null;
  const may = new Set(Object.keys(maySkip ?? {}).filter((k) => !k.startsWith('_')));
  if (files.length === 1 && may.has(files[0])) return null;
  if (files.length > 1 && files.every((f) => may.has(f))) return null;
  return `UNEXPECTED SKIP: ${count} test(s) did not run${names.length ? ` (${names.slice(0, 3).join('; ')}${names.length > 3 ? '; ...' : ''})` : ''}; a gate that skips did not run. Only the files in tests/may-skip.json may skip; fix what the skip waits for (a missing parser, a bake that did not run)`;
}

/** The warnings a run's stopwatch tests printed (tests/timing.ts `stopwatch`), each once, without TAP's own marks. */
export const stopwatchLines = (out) => [...new Set([...String(out).matchAll(/^[#\s]*STOPWATCH: (.+)$/gm)].map((m) => m[1].trim().slice(0, 300)))];
