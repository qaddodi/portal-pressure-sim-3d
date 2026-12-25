#!/usr/bin/env node
// @ts-check

// The push check (13 Dec, review recs.md cause B). Since 22 Dec a push runs the SHORT check and the server gate runs the rest (owner's card "All four"). It always ends, always says where it is.
//   npm run pre-push              the typecheck, the lint, the test files you changed, the quickest that name a changed file (90 s) and a trial build
//   npm run pre-push -- --full    the tests that import what you changed, the sweeps, the fast tree-wide checks and the speed guard, as the server gate runs them
//   npm run pre-push -- --deep    also the tests that reach a change through many files, past the time budget; --all, the whole suite (slow: not in a thread)
//   npm run pre-push -- --bake    bake the chart data first when it is stale (about 8 minutes cold; the shared cache, scripts/bake-cache.mjs, usually makes it seconds)
//   --base <ref> or PPS_BASE      judge the push against this ref instead of origin/claude/project-thread-ge1swr
//   --budget <s> (300)            the time the gate aims for: a run over it says so and names the slowest files
//   --cap <s> (540)               the longest it may run: past it, every running test is stopped and the gate FAILS (a gate that cannot finish is a bug to fix, never a wait)
//   --test-timeout <s> (150)      one test file longer than this is stopped and counts as failed. --shard <i/N>: a server runner's share, with what a local push leaves out for time
//   npm run hooks                 installs it as the repo's git pre-push hook (git config core.hooksPath .githooks)
// What it never does: fall back to `main` (it holds only a README, so every file would count as changed), print nothing for minutes, or skip a test without naming it.
// A red that is not yours goes in tests/quarantine.json (owner, reason, 14-day expiry, the red tests' NAMES): the gate runs the file and fails on any failure the entry does not name. Every run writes release-manifest.json.
// A test is "about" a changed file when it IMPORTS it, at any depth (scripts/import-graph.mjs, scripts/pre-push-select.mjs); a changed test file always runs. The tree-wide tests (ratchets, allow-lists, "no raw X in src") import nothing
// a change touches, so they are found by reading the repository (scripts/global-checks.mjs) and run every time, except the slow ones named, frozen, in tests/global-slow.json. A change also runs the tests it can AFFECT (tests/area-sweeps.json).
// The tests that read the baked chart data run only when that data is current: when it is stale they are NAMED as not run (a cold bake is 8 minutes, and 37 of them baking at once is what made this gate look hung on 13 Dec).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { testPasses } from './serial-lane.mjs';
import { DEEP_BUDGET_SECONDS, SHORT_DIRECT_SECONDS, SLOW_WARN_SECONDS, addSweeps, areaSweeps, longestFirst, selectWithDepth, shareGroups, sharedSweeps, shortRun, withinBudget } from './pre-push-select.mjs';
import { affectedBy, buildGraph } from './import-graph.mjs';
import { globalTests } from './global-checks.mjs';
import { FILE_LEVEL, failuresOf, fileLimit, fitBudget, foldTimings, knownSeconds, lateFrom, leftWhenLate, judgeQuarantine, parseRunReport, progressLine, readQuarantine, resolveBase, runnerArgs, splitByCharts, stopwatchLines, unexpectedSkip } from './gate-lib.mjs';
import { MANIFEST_FILE, buildManifest, contentTree, dirtyFiles } from './gate-manifest.mjs';
import { cacheDir, restore, save } from './bake-cache.mjs';
import { CORE_CHECKS } from './core-checks.mjs';
import { gateResult, knownRedLine, partialBanner, quarantineFiles, reconcileRecord } from './gate-result.mjs';
import { GIANT_SECONDS, alwaysOnServer, chartRoots, parseShard, planId, serverFor, shardFiles } from './gate-shard.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2);
const flag = (/** @type {string} */ n) => argv.includes(n);
/** @type {<T>(n: string, d: T) => string | T} */
const value = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const BUDGET = Number(value('--budget', 300)), CAP = Number(value('--cap', 540)), TEST_TIMEOUT = Number(value('--test-timeout', 150));
const shard = value('--shard', '') ? parseShard(value('--shard', '')) : null;
const t0 = Date.now();
const secs = () => (Date.now() - t0) / 1000;
const say = (/** @type {string} */ m) => console.log(`[${secs().toFixed(0).padStart(3)} s] ${m}`);
/** @type {(m: string | null | undefined, code?: number) => never} */
const die = (m, code = 2) => { console.error(`pre-push: ${m}`); process.exit(code); };
if (value('--shard', '') && !shard) die(`--shard ${value('--shard', '')} is not i/N with i from 1 to N`);
/** git, or the gate stops and says why: an answer the gate could not get is never read as "nothing changed". */
const git = (/** @type {string[]} */ ...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) {
  return die(`git ${a.join(' ')} failed: ${String(/** @type {Error & { stderr?: string }} */ (e).stderr || /** @type {Error} */ (e).message).trim().split('\n')[0]}`);
} };
const gitOk = (/** @type {string[]} */ ...a) => { try { execFileSync('git', a, { cwd: root, stdio: 'ignore' }); return true; } catch { return false; } };
const read = (/** @type {string} */ f) => { try { return readFileSync(`${root}${f}`, 'utf8'); } catch { return ''; } };
const json = (/** @type {string} */ f, /** @type {any} */ d) => { try { return JSON.parse(readFileSync(`${root}${f}`, 'utf8')); } catch { return d; } };

// (a server share is never short: it is where everything the short check leaves out runs)
const short = !shard && !['--full', '--deep', '--all', '--bake'].some(flag);
const SHORT_FILE_SECONDS = 120;
/** A changed file that can change what a browser shows. */
const ON_SCREEN = /^(src\/|public\/|index\.html|vite\.config|package-lock\.json|scripts\/browser-)/;

// the hard cap: nothing waits forever (children are killed with it)
const running = new Set();
const cap = setTimeout(() => { console.error(`\npre-push: FAILED: still running after ${CAP} s (--cap). Running now: ${[...running].map((r) => r.label).join(', ') || 'nothing'}. A gate that cannot finish is itself the bug.`); for (const r of running) r.kill(); process.exit(1); }, CAP * 1000);
cap.unref();

/** @typedef {{ limit?: number, env?: Record<string, string>, inherit?: boolean }} NodeOpts */
/** @typedef {{ code: number | null, out: string, seconds: number, timedOut: boolean }} Ran */

/** Runs node on args; resolves { code, out, seconds, timedOut }. A child that outlives `limit` seconds is stopped (SIGKILL) and counts as failed. */
/** @returns {Promise<Ran>} */
function node(/** @type {string} */ label, /** @type {string[]} */ args, /** @type {NodeOpts} */ { limit = 0, env = {}, inherit = false } = {}) {
  return new Promise((done) => {
    const t = Date.now(); let out = '', timedOut = false;
    const c = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
    const handle = { label, kill: () => c.kill('SIGKILL') };
    running.add(handle);
    const timer = limit ? setTimeout(() => { timedOut = true; c.kill('SIGKILL'); }, limit * 1000) : null;
    if (!inherit) { /** @type {import('node:stream').Readable} */ (c.stdout).on('data', (d) => { out += d; }); /** @type {import('node:stream').Readable} */ (c.stderr).on('data', (d) => { out += d;
      }); }
    c.once('close', (code) => { clearTimeout(timer ?? undefined); running.delete(handle); done({ code: timedOut ? 124 : code, out, seconds: (Date.now() - t) / 1000, timedOut }); });
  });
}
const step = async (/** @type {string} */ label, /** @type {string[]} */ args, /** @type {NodeOpts} */ opts = {}) => { const r = await node(label, args, { inherit: true, ...opts });
  say(`${r.code === 0 ? 'ok  ' : 'FAIL'} ${label} (${r.seconds.toFixed(1)} s)`); return r.code === 0; };

// ---- the base: the integration branch, fetched if need be; never main
const want = value('--base', process.env.PPS_BASE ?? '');
const { base, problem } = resolveBase({ want, rev: (r) => gitOk('rev-parse', '--verify', '-q', `${r}^{commit}`), fetch: () => gitOk('fetch', '-q', 'origin', 'claude/project-thread-ge1swr') });
if (!base) die(problem);
const fork = git('merge-base', base, 'HEAD');
const changed = [...new Set([...git('diff', '--name-only', fork).split('\n'), ...git('ls-files', '-o', '--exclude-standard').split('\n')])].filter(Boolean);
const files = git('ls-files', '-co', '--exclude-standard').split('\n').filter(Boolean);
// (the rulebook lives on the integration branch: a long-lived branch is told when its copy is behind)
const staleRules = git('diff', '--name-only', fork, base, '--', 'AGENTS.md', 'HANDOFF.md').split('\n').filter(Boolean);
if (staleRules.length) say(`pre-push: ${staleRules.join(' and ')} changed on the integration branch since you branched: read the new copy (git show ${base}:${staleRules[0]})`);
const all = flag('--all'), deepFlag = flag('--deep');
const tests = readdirSync(`${root}tests`).filter((f) => f.endsWith('.test.ts'));

// ---- the quarantine
/** @typedef {{ owner: string, expires: string, tests: { name: string }[] }} Quarantine */
const today = new Date().toISOString().slice(0, 10);
const quarantine = readQuarantine(json('tests/quarantine.json', {}), today, (f) => existsSync(`${root}${f}`));
if (quarantine.problems.length) die(`tests/quarantine.json is not valid:\n  ${quarantine.problems.join('\n  ')}`);
const quarantined = new Set([...quarantine.active.keys()].map((f) => f.replace(/^tests\//, '')));
const named = (/** @type {Quarantine} */ e) => e.tests.map((t) => (t.name === FILE_LEVEL ? 'the file itself' : `"${t.name.length > 60 ? `${t.name.slice(0, 57)}...` : t.name}"`)).join(', ');

// ---- what runs
// (a deleted file stays in the graph, so the tests that still name it run)
const graph = all ? null : buildGraph([...new Set([...files, ...changed])], read);
// seconds per test file: the committed few (tests/timings.json, 93 of 1,700 files) and what earlier gate runs saw (a file beside the shared chart cache, else the temp folder)
const seenFile = `${cacheDir() ?? `${tmpdir()}/`}gate-timings.json`;
const seen = (() => { try { return JSON.parse(readFileSync(seenFile, 'utf8')); } catch { return {}; } })();
const slowList = json('tests/global-slow.json', {});
const timings = knownSeconds(slowList, json('tests/timings.json', {}), seen);
const depths = all ? new Map(tests.map((t) => [t, 0])) : selectWithDepth(changed, tests, (t) => read(`tests/${t}`), graph);
// (short: the test files this change touched, then the quickest of those that name a changed file)
const direct = short ? shortRun(depths, timings, Math.max(1, cpus().length - 1)) : null;
if (direct) { depths.clear(); for (const [t, d] of direct.run) depths.set(t, d); }
// (and a changed file that takes minutes waits for the server too)
const longLeft = short ? [...depths.keys()].filter((t) => (timings[t] ?? 0) > SHORT_FILE_SECONDS) : [];
for (const t of longLeft) depths.delete(t);
if (flag('--core') && !all) for (const c of CORE_CHECKS) { const t = c.file.replace(/^tests\//, ''); if (tests.includes(t)) depths.set(t, 0); }
if (shard) for (const t of tests.filter((t) => alwaysOnServer(t) || serverFor(t, changed))) depths.set(t, 0);
const areas = json('tests/area-sweeps.json', { sweeps: [], maxSeconds: 60 });
const sweeps = all || short ? new Map() : areaSweeps(changed, tests, /** @type {Map<string, Set<string>>} */ (graph), areas);
const swept = all ? { first: new Set(), slow: [] } : addSweeps(depths, sweeps, timings, deepFlag || shard ? Infinity : areas.maxSeconds);
const shared = sharedSweeps(sweeps, areas);
const plan = deepFlag || all ? { run: [...depths.keys()], left: [] } : withinBudget(depths, timings, cpus().length, DEEP_BUDGET_SECONDS, swept.first);
const wide = /** @type {{ run: string[], left: string[], stale: string[] }} */ (all || short ? { run: [], left: [], stale: [] } : globalTests(files, read, slowList, graph));
const treeLeft = shard ? [] : wide.left;
const globalRun = (shard ? [...wide.run, ...wide.left] : wide.run).map((f) => f.replace(/^tests\//, ''));
const alsoGlobal = globalRun.filter((t) => !plan.run.includes(t));
// what runs inside the budget: a test file the change touched always; then those that name a changed file; the fast tree-wide ones; the sweeps; the deeper ones. A file over 45 s and what does not fit are NAMED, never dropped quietly.
const priority = new Map();
for (const f of globalRun) priority.set(f, 2);
for (const f of plan.run) priority.set(f, depths.get(f) === 0 ? 0 : (depths.get(f) ?? 9) <= 1 ? 1 : swept.first.has(f) ? 3 : 4);
const fit = fitBudget(priority, (/** @type {string} */ f) => timings[f] ?? 5, { cores: cpus().length, budget: BUDGET, deep: deepFlag || all || !!shard });
// (a shard's share is cut from the planned list by the seconds the server's runners were seen to take; those seconds only balance, they never choose what runs)
const lane = /** @type {string[]} */ (json('tests/serial-lane.json', { files: [] }).files).map((f) => f.replace(/^tests\//, ''));
const balance = shard ? json('tests/shard-seconds.json', {}) : {};
const giants = shard ? fit.run.filter((f) => priority.get(f) !== 0 && (balance[f] ?? 0) > GIANT_SECONDS) : [];
const listed = fit.run.filter((f) => !giants.includes(f));
let mine = shard ? shardFiles(listed, shard, { seconds: (/** @type {string} */ f) => balance[f] ?? timings[f] ?? 5, lane: new Set(lane) }) : listed;
const took = shard ? { ...shard, plan: planId(listed), planned: listed.length, files: [...mine] } : null;
// the tests that read the baked chart data, found through the import graph
const needCharts = new Set(graph ? [...affectedBy(graph, chartRoots(shard)).keys()].filter((f) => /^tests\/[^/]+\.test\.ts$/.test(f)).map((f) => f.replace(/^tests\//, '')) : tests.filter((t) => /baked-decks/.test(read(`tests/${t}`))));

const reach = [...depths.values()].filter((d) => d > 1).length;
if (short) say('pre-push: the short check (typecheck, lint, content check, the test files you changed, the quickest that name a changed file, a trial build). The server gate runs the rest after the push: read gate/quality on your commit. `--full` runs it here.');
if (direct?.left.length) say(`pre-push: NOT RUN here, ${direct.left.length} test file(s) that name a changed file, past the ${SHORT_DIRECT_SECONDS} s the short check gives them (the server gate runs them): ${direct.left.slice(0, 8).join(', ')}${direct.left.length > 8 ? ', ...' : ''}`);
say(`pre-push: ${changed.length} changed file(s) against ${base} (fork ${fork.slice(0, 9)}); ${all ? 'the whole suite' : `${plan.run.length} test file(s) about them (${reach} reach a changed file through other files)`}`);
if (longLeft.length) say(`pre-push: NOT RUN here, changed but over ${SHORT_FILE_SECONDS} s (the server gate runs it): ${longLeft.join(', ')}`);
if (!short) say(`pre-push: ${globalRun.length} tree-wide test file(s) run every time (${alsoGlobal.length} not about your change)${treeLeft.length ? `; ${treeLeft.length} slow one(s) not run here (tests/global-slow.json): ${treeLeft.map((f) => f.replace(/^tests\//, '')).join(', ')}` : ''}`);
if (wide.stale.length) console.warn(`pre-push: tests/global-slow.json names ${wide.stale.join(', ')}, which ${wide.stale.length > 1 ? 'are' : 'is'} not a tree-wide test any more: delete the entr${wide.stale.length > 1 ? 'ies' : 'y'}`);
if (sweeps.size) say(`pre-push: ${sweeps.size} sweep test file(s) for what the change can affect (${[...new Set([...sweeps.values()].flat())].join(', ')}; tests/area-sweeps.json)${swept.slow.length ? `; NOT RUN here, over ${areas.maxSeconds} s alone (\`--deep\` runs them): ${swept.slow.join(', ')}` : ''}`);
if (plan.left.length) say(`pre-push: NOT RUN here, ${plan.left.length} test file(s) that reach the change deeper than the ${DEEP_BUDGET_SECONDS} s budget allows (\`--deep\` runs them): ${plan.left.slice(0, 8).join(', ')}${plan.left.length > 8 ? ', ...' : ''}`);
if (fit.left.length) say(`pre-push: NOT RUN here, ${fit.left.length} test file(s) not run on a push (\`--deep\` runs them): ${fit.left.filter((l) => l.why === 'slow').length ? `over 45 s each: ${fit.left.filter((l) => l.why === 'slow').map((l) => `${l.file} (${l.seconds.toFixed(0)} s)`).join(', ')}` : ''}${fit.left.some((l) => l.why === 'budget') ? `; past the ${BUDGET} s budget: ${fit.left.filter((l) => l.why === 'budget').map((l) => l.file).join(', ')}` : ''}`);
if (shard) say(`pre-push: shard ${shard.index} of ${shard.count}: ${mine.length} of the ${listed.length} planned test file(s)${giants.length ? `; NOT RUN, over ${GIANT_SECONDS} s alone: ${giants.join(', ')}` : ''}`);
else say(`pre-push: ${mine.length} test file(s) will run, about ${fit.estimate} s on ${cpus().length} cores beside the typecheck and the lint`);
if (quarantine.active.size) say(`pre-push: ${quarantine.active.size} quarantined test file(s) (tests/quarantine.json): they run, and the red tests they name do not fail the gate (any other failure in them does). ${[...quarantine.active].map(([f, e]) => `${f.replace(/^tests\//, '')}: ${named(e)} (${e.owner}, to ${e.expires})`).join('; ')}`);
const knownRedList = knownRedLine(reconcileRecord(json('tests-status.json', null), quarantineFiles(quarantine.active)));
if (knownRedList) say(`pre-push: known red, one list (tests/quarantine.json): ${knownRedList}`);
if (quarantine.expired.length) say(`pre-push: quarantine EXPIRED, these are ordinary tests again: ${quarantine.expired.map((f) => f.replace(/^tests\//, '')).join(', ')}. Fix them, or write a new \`since\` and a reason.`);

// ---- the typecheck and the lint start at once (one core each); then the bakes the tests lay in
const checkNames = !shard || shard.index === 1 ? ['typecheck', 'lint', 'content-check'] : [];
const checks = Promise.all(checkNames.map((n) => step(n, [`scripts/${n}.mjs`])));
// The tests build a CelScene, which lays the baked skins in instead of meshing them live, and tests/baked-patients.test.ts reads the patients bake, which is gitignored and made at build
// (20 Dec 2026). Each bake skips itself on its signature, so this is 0 s unless what it is made from changed: a fresh container, or the engine pin moving.
if (mine.length) await Promise.all(['bake-skins', 'bake-welds', 'bake-organs', 'bake-patients'].map((b) => step(b, [`scripts/${b}.mjs`])));

// ---- the chart data: restored from the shared cache, the stale decks baked within a budget, and the tests that read it run only when it is current
let chartsOk = true;
const chartTests = mine.filter((f) => needCharts.has(f));
const MAX_QUICK_DECKS = 6;   // (a few stale decks, a wording change of your own, bake in a minute or two; the others' changes are the shared cache's to bake)
let staleDecks = 0;
if (chartTests.length) {
  /** Says how many decks' chart data is missing or for other words (0 = current), straight from `bake-charts --check`. */
  const stale = async () => { const r = await node('charts check', ['scripts/bake-charts.mjs', '--check'], { limit: 60 }); return r.code === 0 ? 0 : Number(/(\d+) deck/.exec(r.out)?.[1] ?? 99); };
  staleDecks = await stale();
  if (staleDecks) {
    const n = await restore(cacheDir());
    if (n) { say(`pre-push: ${n} baked chart file(s) restored from the shared cache (${cacheDir()})`); staleDecks = await stale(); }
  }
  if (staleDecks && !short && (staleDecks <= MAX_QUICK_DECKS || flag('--bake'))) {
    say(`pre-push: baking ${staleDecks} stale deck(s) of chart data${staleDecks > MAX_QUICK_DECKS ? ' (all that are stale: about 8 minutes cold)' : ' (about a minute or two)'}`);
    await step('bake-charts', ['scripts/bake-charts.mjs']);
    staleDecks = await stale();
    // (what was baked is kept in the shared cache: the next push, here or in another container, starts from it)
    const saved = await save(cacheDir()); if (saved) say(`pre-push: ${saved} baked chart file(s) saved to the shared cache`);
  }
  chartsOk = staleDecks === 0;
}
const { plain, charts } = splitByCharts(mine, needCharts);
const notRunCharts = chartsOk ? [] : charts;
if (!chartsOk) { mine = plain; say(`pre-push: NOT RUN, ${notRunCharts.length} test file(s) that read the baked chart data: ${staleDecks} deck(s) of it are stale (other threads' wording, or a fresh container) and baking that many takes minutes. \`npm run pre-push -- --bake\` bakes them and runs these tests; \`node scripts/bake-cache.mjs refresh\` does it once for everyone through the shared cache. ${notRunCharts.slice(0, 6).join(', ')}${notRunCharts.length > 6 ? ', ...' : ''}`); }

// ---- the tests
const maySkip = json('tests/may-skip.json', {});
/** One `node --test` run; a run that passed but skipped a test its file may not skip is a FAILED run (a gate that skips did not run: review 16 Dec TEST-05, scripts/gate-lib.mjs skipsIn).
 *  The TAP text stays on stdout for people; the gate reporter writes one line per test to a file, which says WHICH tests failed (quarantine entries match by name). */
let reportSeq = 0;
const nodeTest = async (/** @type {string[]} */ fs, /** @type {boolean} */ sharedRun) => {
  const reportFile = `${tmpdir()}/pps-gate-${process.pid}-${reportSeq++}.jsonl`;
  const args = [...runnerArgs(sharedRun), '--test-reporter=tap', '--test-reporter-destination=stdout',
    `--test-reporter=${root}scripts/gate-reporter.mjs`, `--test-reporter-destination=${reportFile}`, ...fs.map((f) => `tests/${f}`)];
  const limit = sharedRun ? TEST_TIMEOUT * 2 : fileLimit(TEST_TIMEOUT, Math.max(timings[fs[0]] ?? 0, balance[fs[0]] ?? 0));
  const r = await node(fs.length > 1 ? `${fs.length} sweep files` : fs[0], args, { limit, env: { PPS_BAKE_NO_AUTO: '1', PPS_STOPWATCH: process.env.PPS_STOPWATCH ?? 'warn' } });
  for (const line of stopwatchLines(r.out)) stopwatch.add(`${fs.length > 1 ? 'shared run' : fs[0]}: ${line}`);
  const report = parseRunReport((() => { try { return readFileSync(reportFile, 'utf8'); } catch { return ''; } })());
  rmSync(reportFile, { force: true });
  const why = r.code === 0 ? unexpectedSkip(r.out, fs.map((f) => `tests/${f}`), maySkip) : null;
  return { ...r, code: why ? 1 : r.code, out: why ? `${r.out}\n${why}` : r.out, report };
};
const failed = /** @type {string[]} */ ([]), failedQuarantined = /** @type {string[]} */ ([]), slow = /** @type {string[]} */ ([]), passedQuarantined = /** @type {string[]} */ ([]),
  observed = /** @type {Record<string, number>} */ ({}), ran = /** @type {Set<string>} */ (new Set()), failedNames = /** @type {string[]} */ ([]),
  knownRedTests = /** @type {{ file: string, tests: unknown }[]} */ ([]), mendedNames = /** @type {string[]} */ ([]);
let doneCount = 0, total = 0;
const stopwatch = new Set();
const late = /** @type {string[]} */ ([]), LATE = deepFlag || all ? Infinity : lateFrom({ budget: BUDGET, cap: CAP, timeout: TEST_TIMEOUT });
const live = new Set();
const beat = setInterval(() => { if (total) say(progressLine({ done: doneCount, total, running: [...live], seconds: secs(), failed: failed.length })); }, 15000);
beat.unref();
const report = (/** @type {string} */ f, /** @type {Awaited<ReturnType<typeof nodeTest>>} */ r) => {
  doneCount++; ran.add(f);
  observed[f] = Math.round(r.seconds * 10) / 10;
  const q = quarantine.active.get(`tests/${f}`);
  const fails = r.code === 0 ? [] : failuresOf(r);
  // a quarantined file's red counts only where the entry names the test (and its failure text); anything else in it is a new failure
  const judged = q && fails.length ? judgeQuarantine(q, { failures: fails, passed: r.report.passed }) : null;
  const fresh = r.code === 0 ? [] : judged ? judged.fresh : fails.map((x) => ({ name: x.name, why: '' }));
  const mark = r.code === 0 ? 'ok  ' : fresh.length ? 'FAIL' : 'KNOWN';
  console.log(`${mark} ${f} (${r.seconds.toFixed(1)} s)${r.timedOut ? ` TIMED OUT after ${Math.round(r.seconds)} s` : ''}${q ? ` [quarantined: ${q.owner}]` : ''}`);
  if (r.code !== 0) {
    for (const x of fresh) failedNames.push(`${f}::${x.name}`);
    if (fresh.length) {
      failed.push(f + (r.timedOut ? ' (timed out)' : ''));
      if (q) console.log(`pre-push: ${f} is quarantined, but ${fresh.length} failure(s) in it are not what the entry names: ${fresh.map((x) => `"${x.name}"${x.why ? ` (${x.why})` : ''}`).join('; ')}`);
      console.log(r.out.split('\n').slice(-60).join('\n'));
    } else {
      failedQuarantined.push(f);
      // (a known red is read where it ran: its numbers differ by machine, and the entry's owner needs the runner's)
      console.log(r.out.split('\n').slice(-40).join('\n'));
    }
    if (judged) { knownRedTests.push({ file: `tests/${f}`, tests: judged.known }); for (const n of judged.mended) mendedNames.push(`${f}: ${n}`); }
    if (judged?.missing.length) console.warn(`pre-push: tests/quarantine.json names test(s) ${f} did not report: ${judged.missing.join('; ')} (renamed or deleted: fix the entry)`);
  } else if (q) passedQuarantined.push(f);
  if (r.seconds > SLOW_WARN_SECONDS) slow.push(`${f} ${r.seconds.toFixed(0)} s`);
};
// (a server runner knows the long files by the seconds runners took, so it starts them first)
const known = shard ? { ...timings, ...balance } : timings;
/** Runs the files, the longest first, on every core; the `sharedSet` files (the area sweeps) run as one group per core in shared processes, a group that fails runs each file alone again, and only a file that fails alone fails the push. */
async function runTests(/** @type {string[]} */ fs, /** @type {number} */ lanes, /** @type {Set<string>} */ sharedSet) {
  const sharedFiles = fs.filter((f) => sharedSet.has(f));
  const groups = shareGroups(sharedFiles, known, Math.min(lanes, Math.max(1, Math.ceil(sharedFiles.length / 2))));
  const cost = (/** @type {string | string[]} */ u) => (Array.isArray(u) ? u : [u]).reduce((s, f) => s + (known[f] ?? 5), 0);
  const queue = [...groups.map((g) => (g.length > 1 ? g : g[0])), ...longestFirst(fs.filter((f) => !sharedSet.has(f)), known)].sort((a, b) => cost(b) - cost(a));
  total += fs.length;
  const one = async (/** @type {string} */ f) => { live.add(f); report(f, await nodeTest([f], false)); live.delete(f); };
  const group = async (/** @type {string[]} */ g) => {
    g.forEach((f) => live.add(f));
    const r = await nodeTest(g, true);
    g.forEach((f) => live.delete(f));
    if (r.code === 0) { for (const f of g) { doneCount++; ran.add(f); console.log(`ok   ${f} (shared run)`); } say(`ok   ${g.length} sweep files in one process (${r.seconds.toFixed(1)} s)`); return; }
    say('pre-push: the shared run failed; each of its files runs alone to say which fail on their own');
    const before = failed.length + failedQuarantined.length;
    for (const f of g) await one(f);
    if (failed.length + failedQuarantined.length === before) console.warn(`WARNING: ${g.join(', ')} fail together in one process and pass alone: one of them leaves state behind (a store, a cache, a timer) that the next reads; fix that test`);
  };
  await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      // (a machine slower than the timings know: past LATE the run starts only what the change touched or names; the rest is named, and the gate ends inside its cap. The server's 21 Dec runs did not.)
      if (secs() > LATE && leftWhenLate(u, priority)) { const fs = Array.isArray(u) ? u : [u]; late.push(...fs); total -= fs.length; continue; }
      await (Array.isArray(u) ? group(u) : one(u));
    }
  }));
}
// The files that judge a wall-clock budget (tests/serial-lane.json) run ALONE after the rest, as the full run does (scripts/serial-lane.mjs): beside the typecheck, the lint and every other core's test they failed on load, not on code.
const passes = testPasses(mine.map((f) => `tests/${f}`), lane.map((f) => `tests/${f}`), cpus().length);
for (const p of passes) if (p.files.length) { if (p.concurrency === 1) await checks; await runTests(p.files.map((f) => f.replace(/^tests\//, '')), p.concurrency, p.concurrency === 1 ? new Set() : shared); }
clearInterval(beat);
if (late.length) say(`pre-push: NOT RUN here, ${late.length} test file(s) not started after ${LATE} s on this machine (none is a file the change touched or names; \`--deep\` runs them): ${late.slice(0, 12).join(', ')}${late.length > 12 ? ', ...' : ''}`);
try {
  const fresh = foldTimings(seen, observed);
  mkdirSync(seenFile.replace(/[^/]+$/, ''), { recursive: true });
  writeFileSync(`${seenFile}.part`, `${JSON.stringify(fresh, null, 1)}\n`); renameSync(`${seenFile}.part`, seenFile);
} catch { /* the memory of timings is a convenience: a folder that cannot be written is no failure */ }
const checkResults = await checks;
const [typecheckOk, lintOk] = checkResults;   // (undefined on a shard that runs neither)
const total_s = secs();
// The trial build (short only): what the deploy would fail on, a push learns here.
if (short) { checkNames.push('build'); checkResults.push(await step('trial build', ['scripts/build.mjs'], { env: { PPS_BAKES_ELSEWHERE: '1', VITE_CHANNEL: 'preview', VITE_BUILD: 'local@check' } })); }
// The app that build made, opened in a real browser with the figure drawn (scripts/browser-check.mjs): only a change that can reach the screen, under its own limit.
if (short && checkResults.at(-1) && changed.some((f) => ON_SCREEN.test(f))) {
  clearTimeout(cap);
  const r = await node('browser check', ['scripts/browser-check.mjs', '--quick', '--cap', '360'], { inherit: true, limit: 420 });
  if (r.code === 2) say('pre-push: NOT RUN, the browser check could not start here (above). The server gate runs it after the push: read gate/quality.');
  else { say(`${r.code === 0 ? 'ok  ' : 'FAIL'} browser check (${r.seconds.toFixed(1)} s)`); checkNames.push('browser'); checkResults.push(r.code === 0); }
}
// The speed guard (docs/speed-guard.md) runs last, so nothing else is timing beside it, under its own limit and not the tests' cap; on the server it is shard 1's.
if (!short && (!shard || shard.index === 1)) { clearTimeout(cap); checkNames.push('speed'); checkResults.push(await step('speed guard', ['scripts/speed-guard.mjs', '--base', fork], { limit: 900 })); }
const checksOk = checkResults.every(Boolean);
// What this run checked and did not, for whoever releases it (scripts/gate-manifest.mjs, judged by scripts/release-gate.mjs). Written whether the run passed or not; a failed one says so.
const notRun = { chartData: notRunCharts, budget: [...fit.left.filter((l) => l.why === 'budget').map((l) => l.file), ...late], slow: [...fit.left.filter((l) => l.why === 'slow').map((l) => l.file), ...giants], deeper: plan.left, sweepsSlow: swept.slow, treeWideSlow: treeLeft.map((f) => f.replace(/^tests\//, '')), server: short ? tests.filter((t) => !ran.has(t)) : [] };
const partial = Object.values(notRun).some((l) => l.length);
// (a shard is a part of a run, so it writes no manifest: the verdict judges the parts together)
if (!shard) try {
  const dirty = dirtyFiles(root);
  const chartKey = await import('../src/ui/charts/baked/key.ts').then((m) => String(m.engineKey()), () => '');
  const manifest = buildManifest({ tree: contentTree(root), commit: gitOk('rev-parse', '--verify', '-q', 'HEAD') ? git('rev-parse', 'HEAD') : '', branch: gitOk('rev-parse', '--abbrev-ref', 'HEAD') ? git('rev-parse', '--abbrev-ref', 'HEAD') : '',
    dirty: dirty === null || dirty.length > 0, dirtyFiles: dirty ?? ['(git could not say)'], enginePin: json('src/engine/PINNED.json', {}).engine?.commit ?? '', chartKey, base, fork, written: new Date().toISOString(), node: process.version,
    scope: all ? 'all' : deepFlag ? 'deep' : short ? 'short' : 'changed', typecheck: typecheckOk, lint: lintOk, executed: [...ran].map((f) => `tests/${f}`), failed: failedNames, quarantined: knownRedTests, quarantinedPassing: [...passedQuarantined.map((f) => `tests/${f}`), ...mendedNames], notRun, partial });
  writeFileSync(`${root}${MANIFEST_FILE}.part`, `${JSON.stringify(manifest, null, 1)}\n`); renameSync(`${root}${MANIFEST_FILE}.part`, `${root}${MANIFEST_FILE}`);
  say(`pre-push: wrote ${MANIFEST_FILE} (tree ${manifest.tree.slice(0, 9)}, ${manifest.tests.executed.length} test file(s) run, ${manifest.result}${partial ? ', PARTIAL' : ''}${manifest.dirty ? ', DIRTY working tree' : ''})`);
} catch (e) { console.warn(`pre-push: the manifest could not be written (${/** @type {Error} */ (e).message}); a release of this tree will say its tests are not verified`); }
say(`${failed.length ? 'FAIL' : 'ok  '} tests: ${ran.size} run, ${failed.length} failed${failedQuarantined.length ? `, ${failedQuarantined.length} known red (quarantined)` : ''}${notRunCharts.length ? `, ${notRunCharts.length} not run (chart data stale)` : ''} (${total_s.toFixed(0)} s wall)`);
if (slow.length) console.warn(`WARNING: a test file over ${SLOW_WARN_SECONDS} s is a test to fix (build once, share the scene, lay in the baked plan): ${slow.join(', ')}`);
if (passedQuarantined.length) console.warn(`pre-push: these quarantined tests PASS now: delete their entries from tests/quarantine.json: ${passedQuarantined.join(', ')}`);
if (mendedNames.length) console.warn(`pre-push: these quarantined tests PASS now: delete them from their entries in tests/quarantine.json: ${mendedNames.join('; ')}`);
if (total_s > BUDGET) console.warn(`pre-push: over the ${BUDGET} s budget (${total_s.toFixed(0)} s). The slowest: ${slow.join(', ') || 'no single file; the typecheck, lint and bakes ran first'}. Speed it up or move a slow tree-wide test to tests/global-slow.json's list of things to fix.`);
const slowLeft = [...fit.left.filter((l) => l.why === 'slow').map((l) => l.file), ...giants], budgetLeft = fit.left.filter((l) => l.why === 'budget').map((l) => l.file);
const result = gateResult({
  ok: checksOk && !failed.length, failed, failedQuarantined, passedQuarantined, quarantineExpired: quarantine.expired, base, fork, changed: changed.length, ran: ran.size, seconds: total_s,
  checks: Object.fromEntries(checkNames.map((n, i) => [n, checkResults[i]])), staleDecks, stopwatch: [...stopwatch],
  notRun: { charts: notRunCharts, late, deep: plan.left, slow: slowLeft, budget: budgetLeft, sweeps: swept.slow, treeWide: treeLeft },
});
if (stopwatch.size) console.warn(`pre-push: ${stopwatch.size} stopwatch warning(s), none of them fails the check:\n  ${[...stopwatch].join('\n  ')}`);
if (result.partial) console.error(`\n${partialBanner(result)}\n`);
if (value('--json', '')) writeFileSync(value('--json', ''), `${JSON.stringify(took ? { ...result, shard: took } : result, null, 1)}\n`);
if (!checksOk || failed.length || (flag('--strict') && result.partial)) {
  console.error(`pre-push: FAILED${failed.length ? `: ${failed.join(', ')}` : ''}${checksOk ? '' : ' (the typecheck, the lint, the build or the speed guard, above)'}${flag('--strict') && result.partial ? ' (--strict: PARTIAL is a failure)' : ''}. Fix it and push again. Never push past the gate: a red that is not yours and cannot be fixed now goes in tests/quarantine.json with an owner and an expiry, so it is named, owned and ends.`);
  process.exit(1);
}
say(short ? 'pre-push: ok (the short check). The server gate runs the rest: read gate/quality on your commit, and fix or revert a red.' : `pre-push: ok${partial ? ` (PARTIAL: ${Object.values(notRun).reduce((n, l) => n + l.length, 0)} test file(s) not run, named above${notRunCharts.length ? `; ${notRunCharts.length} of them read stale chart data` : ''})` : ''}`);
process.exit(0);
