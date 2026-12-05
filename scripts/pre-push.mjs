#!/usr/bin/env node
// The local pre-push check (no GitHub workflow, no Actions minutes): the typecheck, the lint, and ONLY the tests about what you changed. Under 2 minutes (Plan 50).
//   npm run pre-push            checks against origin/claude/project-thread-ge1swr (or main when that is not fetched)
//   npm run pre-push -- --deep  also the tests that reach a change through many files, past the time budget (slow: not in the cloud)
//   npm run pre-push -- --all   also the whole suite (slow: not in the cloud)
// Every run also holds the tree-wide tests (see below) and the lint's tree-wide rules (the grep ratchet and the frozen allowances, scripts/lint.mjs).
//   npm run test:time <files>   times those test files alone and records the seconds in tests/timings.json (the order below follows it)
//   npm run hooks               installs it as the repo's git pre-push hook (git config core.hooksPath .githooks)
// The tree-wide tests (the ones that read a whole tree: ratchets, allow-lists, "no raw X in src") import nothing a change touches, so selecting by what changed can never pick them; they are found by reading the repository and
// ALWAYS run, except the few slow ones named in tests/global-slow.json (the nightly runs those). Review 2 Dec, F-04 / REL-05: 239 greps reached the branch because no push ever ran the ratchet.
// A test is "about" a changed file when it IMPORTS it, at any depth (scripts/import-graph.mjs, scripts/pre-push-select.mjs); a changed test file always runs. The tests run on every core, the longest first, and each file's seconds are printed:
// a file over 30 s is named in a warning, because a test that slow is itself the bug (fix it: build once, share the scene, lay in the baked plan).
// A test is ALSO about a change by WHAT IT CAN AFFECT (tests/area-sweeps.json, 5 Dec): a change under src/decks or src/clinical runs the deck walks, one under src/scene/camera, src/scene/labels or
// src/ui/layout the label and sheet sweeps, however deep the import graph puts them (all seven recorded nights were red; on 5 Dec a deck wording change and a camera change broke walks and sweeps
// the depth budget had left out). Those sweeps run in shared processes, one per core, so each process builds the decks, the slide figures and the scene once for all its files.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { testPasses } from './serial-lane.mjs';
import { DEEP_BUDGET_SECONDS, SLOW_WARN_SECONDS, addSweeps, areaSweeps, longestFirst, selectWithDepth, shareGroups, sharedSweeps, withinBudget } from './pre-push-select.mjs';
import { buildGraph } from './import-graph.mjs';
import { globalTests } from './global-checks.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(); } catch { return ''; } };
const step = (label, args) => new Promise((done) => { const t = Date.now(); const c = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' }); c.once('close', (code) => { console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${label} (${((Date.now() - t) / 1000).toFixed(1)} s)`); done(code === 0); }); });

const base = ['origin/claude/project-thread-ge1swr', 'origin/main'].find((b) => git('rev-parse', '--verify', '-q', b));
const changed = base ? [...new Set([...git('diff', '--name-only', `${git('merge-base', base, 'HEAD') || base}`, 'HEAD').split('\n'), ...git('diff', '--name-only').split('\n')])].filter(Boolean) : [];
const tests = readdirSync(`${root}tests`).filter((f) => f.endsWith('.test.ts'));
const all = process.argv.includes('--all');
// the import graph over every tracked or new file: a test runs when anything it names, at any depth, changed (C1)
const files = git('ls-files', '-co', '--exclude-standard').split('\n').filter(Boolean);
const graph = all ? null : buildGraph(files, (f) => { try { return readFileSync(`${root}${f}`, 'utf8'); } catch { return ''; } });
const timings = existsSync(`${root}tests/timings.json`) ? JSON.parse(readFileSync(`${root}tests/timings.json`, 'utf8')) : {};
const depths = all ? new Map(tests.map((t) => [t, 0])) : selectWithDepth(changed, tests, (t) => readFileSync(`${root}tests/${t}`, 'utf8'), graph);
// the area sweeps: what the change can affect, not only what imports it (tests/area-sweeps.json); they take the deep budget first, and one over the config's seconds alone is named
const areas = JSON.parse(readFileSync(`${root}tests/area-sweeps.json`, 'utf8'));
const sweeps = all ? new Map() : areaSweeps(changed, tests, graph, areas);
const swept = all ? { first: new Set(), slow: [] } : addSweeps(depths, sweeps, timings, process.argv.includes('--deep') ? Infinity : areas.maxSeconds);
const shared = sharedSweeps(sweeps, areas);
// the near tests always run; the deeper ones nearest first while they fit the time budget (`--deep` lifts it); what is left over is named below, never dropped quietly
const plan = process.argv.includes('--deep') || all ? { run: [...depths.keys()], left: [] } : withinBudget(depths, timings, cpus().length, DEEP_BUDGET_SECONDS, swept.first);
// the tree-wide tests, every time (the whole-suite run already holds them)
const slowList = existsSync(`${root}tests/global-slow.json`) ? JSON.parse(readFileSync(`${root}tests/global-slow.json`, 'utf8')) : {};
const wide = all ? { run: [], left: [], stale: [] } : globalTests(files, (f) => { try { return readFileSync(`${root}${f}`, 'utf8'); } catch { return ''; } }, slowList, graph);
const globalRun = wide.run.map((f) => f.replace(/^tests\//, ''));
const alsoGlobal = globalRun.filter((t) => !plan.run.includes(t));
const mine = [...plan.run, ...alsoGlobal];

const reach = [...depths.values()].filter((d) => d > 1).length;
console.log(`pre-push: ${changed.length} changed file(s) against ${base ?? '(no base fetched)'}; ${all ? 'the whole suite' : `${plan.run.length} test file(s) about them (${reach} reach a changed file through other files)`}`);
console.log(`pre-push: ${globalRun.length} tree-wide test file(s) run every time (${alsoGlobal.length} of them not about your change)${wide.left.length ? `; ${wide.left.length} slow one(s) left to the nightly (tests/global-slow.json): ${wide.left.map((f) => f.replace(/^tests\//, '')).join(', ')}` : ''}`);
if (wide.stale.length) console.warn(`pre-push: tests/global-slow.json names ${wide.stale.join(', ')}, which ${wide.stale.length > 1 ? 'are' : 'is'} not a tree-wide test any more: delete the entr${wide.stale.length > 1 ? 'ies' : 'y'}`);
if (sweeps.size) console.log(`pre-push: ${sweeps.size} sweep test file(s) for what the change can affect (${[...new Set([...sweeps.values()].flat())].join(', ')}; tests/area-sweeps.json), ${swept.first.size} of them ahead of the other deep tests${plan.left.filter((t) => swept.first.has(t)).length ? ` (${plan.left.filter((t) => swept.first.has(t)).length} past the budget, named below)` : ''}${shared.size ? `, ${shared.size} in shared processes` : ''}${swept.slow.length ? `; NOT RUN here, over ${areas.maxSeconds} s alone (the nightly runs them; make them faster and they run here): ${swept.slow.join(', ')}` : ''}`);
if (plan.left.length) console.log(`pre-push: NOT RUN here, ${plan.left.length} test file(s) that reach the change deeper than the ${DEEP_BUDGET_SECONDS} s budget allows (the daily full run names any that fail); \`npm run pre-push -- --deep\` runs them: ${plan.left.slice(0, 8).join(', ')}${plan.left.length > 8 ? ', ...' : ''}`);
const t0 = Date.now();
// the typecheck and the lint start with the tests: they are a few seconds and use one core each
const checks = Promise.all([step('typecheck', ['node_modules/typescript/lib/tsc.js', '--noEmit']), step('lint', ['scripts/lint.mjs'])]);

/** Runs node's test runner on these files in one process (`shared`: one module cache, so what one file builds the next reuses) or one file alone; resolves to { code, out, seconds }. */
const nodeTest = (files, shared) => new Promise((done) => {
  const t = Date.now(); let out = '';
  const c = spawn(process.execPath, ['--test', '--test-force-exit', ...(shared ? ['--experimental-test-isolation=none'] : []), ...files.map((f) => `tests/${f}`)], { cwd: root });
  c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  c.once('close', (code) => done({ code, out, seconds: (Date.now() - t) / 1000 }));
});

/** Runs the test files, the longest first, on every core but one's worth of headroom; prints each file's seconds and the output of a failing one. The `shared` files (the area sweeps) run as one
 *  group per core in shared processes; a group that fails runs each of its files alone again, and only a file that fails alone fails the push (a red that comes only from sharing is named, not hidden). */
async function runTests(files, lanes = Math.max(1, cpus().length), shared = new Set()) {
  const groups = shareGroups(files.filter((f) => shared.has(f)), timings, Math.min(lanes, Math.max(1, Math.ceil(files.filter((f) => shared.has(f)).length / 2))));
  const queue = [...groups.map((g) => (g.length > 1 ? g : g[0])), ...longestFirst(files.filter((f) => !shared.has(f)), timings)].sort((a, b) => cost(b) - cost(a)), failed = [], slow = [];
  function cost(u) { return (Array.isArray(u) ? u : [u]).reduce((s, f) => s + (timings[f] ?? 5), 0); }
  const one = async (f) => {
    const r = await nodeTest([f], false);
    console.log(`${r.code === 0 ? 'ok  ' : 'FAIL'} ${f} (${r.seconds.toFixed(1)} s)`);
    if (r.code !== 0) { failed.push(f); console.log(r.out.split('\n').slice(-60).join('\n')); }
    if (r.seconds > SLOW_WARN_SECONDS) slow.push(`${f} ${r.seconds.toFixed(0)} s`);
  };
  const group = async (g) => {
    const r = await nodeTest(g, true);
    console.log(`${r.code === 0 ? 'ok  ' : 'FAIL'} ${g.length} sweep files in one process (${r.seconds.toFixed(1)} s): ${g.join(', ')}`);
    if (r.code === 0) return;
    console.log('pre-push: the shared run failed; each of its files runs alone to say which fail on their own');
    const before = failed.length;
    for (const f of g) await one(f);
    if (failed.length === before) console.warn(`WARNING: ${g.join(', ')} fail together in one process and pass alone: one of them leaves state behind (a store, a cache, a timer) that the next reads; fix that test`);
  };
  await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, async () => { for (let u = queue.shift(); u; u = queue.shift()) await (Array.isArray(u) ? group(u) : one(u)); }));
  if (slow.length) console.warn(`WARNING: a test file over ${SLOW_WARN_SECONDS} s is a test to fix (build once, share the scene, lay in the baked plan): ${slow.join(', ')}`);
  return failed.length === 0;
}
// The tests build a CelScene, which lays the baked skins in (and the weld plan, the organs) instead of meshing them live: without the files one `new CelScene()` is 30 s of CPU and micro-slices alone took 347 s.
// Each bake skips itself when its signature says nothing it is made from changed, so this is 0 s except the first time in a fresh container (about 35 s, beside the typecheck and the lint).
// (The charts' bake, 3 minutes cold, is the deploy's job and not needed here: the tests that read it bake what they need.)
if (mine.length) await Promise.all(['bake-skins', 'bake-welds', 'bake-organs'].map((b) => step(b, [`scripts/${b}.mjs`])));
// The files that judge a wall-clock budget (tests/serial-lane.json) run ALONE after the rest, as the daily run does (scripts/serial-lane.mjs): beside the typecheck, the lint and every other
// core's test they failed on load, not on code (micro-step-budget, 4 Dec).
const lane = JSON.parse(readFileSync(`${root}tests/serial-lane.json`, 'utf8')).files.map((f) => f.replace(/^tests\//, ''));
const passes = testPasses(mine.map((f) => `tests/${f}`), lane.map((f) => `tests/${f}`), cpus().length);
let testsOk = true;
for (const p of passes) if (p.files.length) { if (p.concurrency === 1) await checks; testsOk = (await runTests(p.files.map((f) => f.replace(/^tests\//, '')), p.concurrency, p.concurrency === 1 ? new Set() : shared)) && testsOk; }
if (mine.length) console.log(`${testsOk ? 'ok  ' : 'FAIL'} tests (${mine.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s wall)`);
const ok = (await checks).every(Boolean) && testsOk;
if (!ok) { console.error('pre-push: something failed; fix it, or push with --no-verify when the preview cannot wait (the deploy stamps the result on the pill anyway)'); process.exit(1); }
console.log(`pre-push: ok (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
