// The pre-push gate's pure parts (scripts/gate-lib.mjs, scripts/bake-cache.mjs): the base it judges against, the quarantine file, the chart-data split, the progress line, the record's age, the new-failures diff.
// And the repository's own tests/quarantine.json: it must be valid, so a bad entry stops the gate for everyone at once rather than being read differently by each push.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FILE_LEVEL, failuresOf, runnerArgs, FIXED_SECONDS, INTEGRATION, QUARANTINE_MAX_DAYS, SLOW_LEFT_SECONDS, fileLimit, fitBudget, foldTimings, knownSeconds, lateFrom, leftWhenLate, judgeQuarantine, newFailures, parseRunReport, progressLine, readQuarantine, resolveBase, splitByCharts, stopwatchLines } from '../scripts/gate-lib.mjs';
import { stopwatch } from './timing.ts';
import { cacheDir, wanted } from '../scripts/bake-cache.mjs';
import { checkRelease, checkRoot, manifestVerdict } from '../scripts/release-gate.mjs';
import { MANIFEST_FILE, buildManifest, contentTree, dirtyFiles, judgeManifest } from '../scripts/gate-manifest.mjs';
import { checksNote, gateNote } from '../scripts/preview-live.mjs';
import { affectedBy, buildGraph } from '../scripts/import-graph.mjs';

const entry = (over: Record<string, unknown> = {}) => ({ owner: 'Fix red app tests', why: 'the wording edits of 12 Dec trip the repeats check', since: '2026-12-13', expires: '2026-12-20', tests: [{ name: 'repeats check' }], ...over });
const q = (file: string, e: unknown, today = '2026-12-14') => readQuarantine({ [file]: e }, today, () => true);

test('the base is the integration branch; it is fetched when missing, and never replaced by main', () => {
  assert.deepEqual(resolveBase({ rev: (r: string) => r === `origin/${INTEGRATION}`, fetch: () => assert.fail('no fetch needed') }), { base: `origin/${INTEGRATION}`, problem: null });
  let fetched = 0, have = false;
  const got = resolveBase({ rev: (r: string) => (r === `origin/${INTEGRATION}` ? have : r === 'origin/main'), fetch: () => { fetched++; have = true; return true; } });
  assert.equal(got.base, `origin/${INTEGRATION}`); assert.equal(fetched, 1);
  const none = resolveBase({ rev: (r: string) => r === 'origin/main', fetch: () => false });
  assert.equal(none.base, null, 'origin/main exists but is not a base: it holds only a README');
  assert.match(none.problem!, /git fetch origin claude\/project-thread-ge1swr/);
  assert.match(none.problem!, /never falls back to origin\/main/);
});

test('--base names a ref, and a ref git does not have is a problem, not a silent switch to the default', () => {
  assert.equal(resolveBase({ want: 'abc', rev: (r: string) => r === 'abc', fetch: () => false }).base, 'abc');
  const bad = resolveBase({ want: 'nope', rev: () => false, fetch: () => assert.fail('must not fetch') as never });
  assert.equal(bad.base, null); assert.match(bad.problem!, /nope/);
});

test('a quarantine entry needs an owner, a reason, two days, and at most 14 days; an expired one is an ordinary test again', () => {
  assert.equal(q('tests/x.test.ts', entry()).active.size, 1);
  assert.deepEqual(q('tests/x.test.ts', entry(), '2026-12-21').expired, ['tests/x.test.ts']);
  assert.equal(q('tests/x.test.ts', entry({ expires: '2026-12-20' }), '2026-12-20').active.size, 1, 'the day it expires still counts');
  for (const [what, over] of [['owner', { owner: '' }], ['reason', { why: 'red' }], ['since', { since: 'soon' }], ['expires', { expires: undefined }], ['order', { expires: '2026-12-13' }], ['length', { expires: '2027-01-30' }], ['future since', { since: '2026-12-30', expires: '2027-01-02' }]] as const) {
    assert.equal(q('tests/x.test.ts', entry(over)).problems.length, 1, `${what}`);
  }
  assert.match(q('tests/x.test.ts', entry({ expires: '2027-01-30' })).problems[0], new RegExp(`at most ${QUARANTINE_MAX_DAYS}`));
  assert.equal(q('src/x.ts', entry()).problems.length, 1, 'only test files');
  assert.equal(readQuarantine({ 'tests/gone.test.ts': entry() }, '2026-12-14', () => false).problems.length, 1, 'a file that is gone is a problem: delete the entry');
  assert.equal(readQuarantine({ _note: 'x' }, '2026-12-14', () => true).problems.length, 0);
});

test('a quarantine entry names its red tests (never a whole file), each once, with failure text only when it has some', () => {
  for (const [what, tests] of [['none', undefined], ['empty', []], ['no name', [{ expect: 'x' }]], ['blank name', [{ name: ' ' }]], ['twice', [{ name: 'a' }, { name: 'a' }]], ['blank expect', [{ name: 'a', expect: '' }]]] as const) {
    assert.equal(q('tests/x.test.ts', entry({ tests })).problems.length, 1, what);
  }
  const ok = q('tests/x.test.ts', entry({ tests: ['bare name', { name: 'with text', expect: 'got 2' }, { name: FILE_LEVEL }] }));
  assert.deepEqual(ok.active.get('tests/x.test.ts').tests, [{ name: 'bare name', expect: '' }, { name: 'with text', expect: 'got 2' }, { name: FILE_LEVEL, expect: '' }]);
});

const line = (r: string, name: string, message = '') => JSON.stringify({ r, name, file: 'f', nesting: 0, message });
const judge = (tests: { name: string; expect?: string }[], lines: string[]) => judgeQuarantine({ tests: tests.map((t) => ({ expect: '', ...t })) }, parseRunReport(lines.join('\n')));

test('a quarantined test that fails as named is known; a new failure in the same file, or the named one failing differently, is fresh and blocks', () => {
  const t = [{ name: 'old red', expect: 'expected 3' }];
  assert.deepEqual(judge(t, [line('fail', 'old red', 'it expected 3 got 4'), line('pass', 'other')]).fresh, []);
  assert.deepEqual(judge(t, [line('fail', 'old red', 'it expected 3 got 4'), line('fail', 'brand new red', 'boom')]).fresh.map((f) => f.name), ['brand new red']);
  assert.match(judge(t, [line('fail', 'old red', 'TypeError: x is undefined')]).fresh[0]!.why, /fails differently/);
  assert.deepEqual(judge(t, [line('fail', 'old red', 'it expected\n   3')]).fresh, [], 'line breaks and runs of spaces do not matter');
});

test('a quarantined test that passes now, or that the file no longer reports, is named for the entry to drop', () => {
  const r = judge([{ name: 'fixed' }, { name: 'gone' }, { name: 'still red' }], [line('pass', 'fixed'), line('fail', 'still red', 'x')]);
  assert.deepEqual(r.mended, ['fixed']); assert.deepEqual(r.missing, ['gone']); assert.deepEqual(r.known, ['still red']);
});

test('against a real node --test run through the gate reporter: only the named red is known, the second red in the file blocks, and a whole-file failure is the (file) name', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gate-reporter-')), file = join(dir, 'fx.test.js'), out = join(dir, 'report.jsonl');
  writeFileSync(file, "import { test } from 'node:test'; import assert from 'node:assert/strict';\ntest('green', () => {});\ntest('known red', () => assert.equal(1, 2, 'one is not two'));\ntest('new red', () => assert.fail('a new break'));\ntest.skip('skipped', () => {});\ntest('parent', async (t) => { await t.test('child red', () => assert.fail('inside a subtest')); });\n");
  const run = (f: string) => { writeFileSync(out, ''); const r = spawnSync(process.execPath, [...runnerArgs(false), '--test-reporter=tap', '--test-reporter-destination=stdout', `--test-reporter=${new URL('../scripts/gate-reporter.mjs', import.meta.url).pathname}`, `--test-reporter-destination=${out}`, f], { encoding: 'utf8', maxBuffer: 1 << 26, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'NODE_TEST_CONTEXT')) }); return { code: r.status, seconds: 0, out: r.stdout + r.stderr, report: parseRunReport(readFileSync(out, 'utf8')) }; };
  const report = run(file).report;
  assert.deepEqual(report.passed.sort(), ['green'], 'a skip and a parent that only holds a failed child are neither passes nor failures');
  assert.deepEqual(report.failures.map((f) => f.name).sort(), ['child red', 'known red', 'new red']);
  assert.match(report.failures.find((f) => f.name === 'known red')!.message, /one is not two/);
  const j = judgeQuarantine({ tests: [{ name: 'known red', expect: 'one is not two' }] }, report);
  assert.deepEqual(j.known, ['known red']); assert.deepEqual(j.fresh.map((f) => f.name).sort(), ['child red', 'new red'], 'the quarantined file still fails the gate for what it does not name');
  const crash = join(dir, 'crash.test.js'); writeFileSync(crash, "throw new Error('boom before any test');\n");
  const dead = { failures: failuresOf(run(crash)), passed: [] };
  assert.deepEqual(dead.failures.map((f) => f.name), [FILE_LEVEL], 'a file that dies before any test reports is one failure, named for the file');
  assert.deepEqual(judgeQuarantine({ tests: [{ name: FILE_LEVEL, expect: '' }] }, dead).fresh, [], 'and an entry that names the file covers it');
  const long = join(dir, 'long.test.js'); writeFileSync(long, "import { test } from 'node:test';\nfor (let i = 0; i < 600; i++) test(`t${i} ${'x'.repeat(1500)}`, () => { if (i === 599) throw new Error('last'); });\n");
  const all = run(long).report;
  assert.equal(all.passed.length + all.failures.length, 600, 'no result is lost when the process is made to end');
  const late = join(dir, 'late.test.js'); writeFileSync(late, "import { test } from 'node:test';\ntest('known red', () => { throw new Error('x'); });\nthrow new Error('boom at load');\n");
  assert.ok(failuresOf(run(late)).some((f) => f.name === FILE_LEVEL), 'a crash beside a named red is its own failure');
});

test('the repository\'s own tests/quarantine.json is valid, and every entry still names a test file', () => {
  const file = new URL('./quarantine.json', import.meta.url);
  assert.ok(existsSync(file), 'tests/quarantine.json exists (the gate and AGENTS.md name it)');
  const r = readQuarantine(JSON.parse(readFileSync(file, 'utf8')), new Date().toISOString().slice(0, 10), (f: string) => existsSync(new URL(`../${f}`, import.meta.url)));
  assert.deepEqual(r.problems, []);
});

test('tests that read the baked chart data are found through the import graph, and split from the rest', () => {
  const files = ['tests/baked-decks.ts', 'tests/helper.ts', 'tests/a.test.ts', 'tests/b.test.ts', 'tests/c.test.ts'];
  const text: Record<string, string> = { 'tests/helper.ts': "import { ensureChartsBaked } from './baked-decks.ts';", 'tests/a.test.ts': "import './helper.ts';", 'tests/b.test.ts': "import './baked-decks.ts';", 'tests/c.test.ts': "import './other.ts';" };
  const needs = new Set([...affectedBy(buildGraph(files, (f: string) => text[f] ?? ''), ['tests/baked-decks.ts']).keys()].filter((f: string) => f.endsWith('.test.ts')).map((f: string) => f.replace(/^tests\//, '')));
  assert.deepEqual([...needs].sort(), ['a.test.ts', 'b.test.ts']);
  assert.deepEqual(splitByCharts(['a.test.ts', 'c.test.ts'], needs), { plain: ['c.test.ts'], charts: ['a.test.ts'] });
});

test('the progress line says how far, how long, what runs, and what failed', () => {
  assert.equal(progressLine({ done: 7, total: 120, running: ['a.test.ts', 'b.test.ts'], seconds: 31.4, failed: 0 }), 'pre-push:   7/120 tests done after 31 s; running: a.test.ts, b.test.ts');
  assert.match(progressLine({ done: 1, total: 9, running: ['a', 'b', 'c', 'd', 'e'], seconds: 5, failed: 2 }), /2 FAILED; running: a, b, c, \+2$/);
});

test('new failures: only what was not red before and is not quarantined; fixed and still-red are counted apart', () => {
  const f = (file: string, name: string) => ({ file, name });
  const before = [f('tests/a.test.ts', 'one'), f('tests/b.test.ts', 'two')];
  const now = [f('tests/a.test.ts', 'one'), f('tests/c.test.ts', 'three'), f('tests/q.test.ts', 'four')];
  const d = newFailures(now, before, new Set(['tests/q.test.ts']));
  assert.deepEqual(d.added, [f('tests/c.test.ts', 'three')]);
  assert.deepEqual(d.fixed, [f('tests/b.test.ts', 'two')]);
  assert.deepEqual(d.still, [f('tests/a.test.ts', 'one'), f('tests/q.test.ts', 'four')]);
});

test('the shared chart cache holds only this engine\'s files, and a cache folder is named by the variable or the project folder', () => {
  assert.deepEqual(wanted(['charts-k1-a.json', 'charts-k2-a.json', 'notes-n1-a.json', 'charts-k1-a.json.part', 'README'], ['charts-k1-', 'notes-n1-']), ['charts-k1-a.json', 'notes-n1-a.json']);
  assert.equal(cacheDir({ PPS_BAKE_CACHE: '/x/y' }, () => false), '/x/y/');
  assert.equal(cacheDir({}, () => false), null);
  assert.equal(cacheDir({}, (p: unknown) => p === '/mnt/project-files/'), '/mnt/project-files/bake-cache/');
});

test('an empty cache restores nothing and a missing one is no cache', async () => {
  const { restore } = await import('../scripts/bake-cache.mjs');
  assert.equal(await restore(mkdtempSync(join(tmpdir(), 'bake-cache-'))), 0);
  assert.equal(await restore(null), 0);
});

test('the budget keeps what the change touched, then what names it, then the fast tree-wide tests, and names every file it leaves out', () => {
  const sec: Record<string, number> = { 'mine.test.ts': 80, 'near.test.ts': 10, 'wide1.test.ts': 10, 'wide2.test.ts': 10, 'slow.test.ts': SLOW_LEFT_SECONDS + 1, 'deep.test.ts': 10 };
  const priority = new Map([['mine.test.ts', 0], ['near.test.ts', 1], ['wide1.test.ts', 2], ['wide2.test.ts', 2], ['slow.test.ts', 2], ['deep.test.ts', 4]]);
  const cores = 4, capacity = (200 - FIXED_SECONDS) * (cores - 1) * 0.8;
  assert.equal(capacity, 336);
  const r = fitBudget(priority, (f: string) => sec[f] ?? 5, { cores, budget: 200 });
  assert.deepEqual(r.run, ['mine.test.ts', 'near.test.ts', 'wide1.test.ts', 'wide2.test.ts', 'deep.test.ts']);
  assert.deepEqual(r.left, [{ file: 'slow.test.ts', why: 'slow', seconds: SLOW_LEFT_SECONDS + 1 }]);
  const tight = fitBudget(priority, (f: string) => sec[f] ?? 5, { cores: 2, budget: 100 });
  assert.deepEqual(tight.run.slice(0, 2), ['mine.test.ts', 'near.test.ts'], 'the touched test file and the tests that name a changed file run whatever they cost');
  assert.ok(tight.left.some((l: { why: string }) => l.why === 'budget'), 'what does not fit is named as past the budget');
  assert.equal(fitBudget(priority, (f: string) => sec[f] ?? 5, { cores, budget: 200, deep: true }).left.length, 0, '--deep runs everything');
});

test('a file the slow list declares is planned at its declared seconds, and a late run starts only what the change touched or names', () => {
  // (the server's 21 Dec reds: glsl-compile, declared 190 s, was planned as an unknown 5 s and stopped at 240 s; then 551 files could not end inside the cap)
  const sec = knownSeconds({ 'tests/glsl.test.ts': { seconds: 190, why: 'x' }, 'tests/old.test.ts': { seconds: 90 } }, { 'old.test.ts': 12, 'a.test.ts': 3 }, { 'a.test.ts': 4 });
  assert.deepEqual(sec, { 'glsl.test.ts': 190, 'old.test.ts': 12, 'a.test.ts': 4 }, 'declared, then committed, then seen');
  const priority = new Map([['names.test.ts', 1], ['glsl.test.ts', 1], ['wide.test.ts', 2]]);
  const fit = fitBudget(priority, (f: string) => (sec as Record<string, number>)[f] ?? 5, { cores: 4, budget: 420 });
  assert.deepEqual(fit.left.map((l: { file: string; why: string }) => [l.file, l.why]), [['glsl.test.ts', 'slow']], 'over 45 s: named, not run on a push');
  assert.equal(lateFrom({ budget: 420, cap: 1500, timeout: 240 }), 990, 'the server: two timeouts and a margin before the cap');
  assert.equal(lateFrom({ budget: 300, cap: 540, timeout: 150 }), 300, 'never before the budget');
  assert.equal(fileLimit(240, sec['old.test.ts']), 240); assert.equal(fileLimit(240, 90), 450, 'a file the change touched that is known to be slow gets five times its seconds');
  assert.equal(fileLimit(150, undefined), 150);
  assert.equal(leftWhenLate('wide.test.ts', priority), true);
  assert.equal(leftWhenLate('names.test.ts', priority), false, 'a test that names a changed file still runs');
  assert.equal(leftWhenLate(['wide.test.ts', 'names.test.ts'], priority), false, 'a shared group with one such file runs whole');
  assert.equal(leftWhenLate('unknown.test.ts', priority), true);
});

test('remembered timings move halfway to the new seconds, so one loaded run does not decide', () => {
  assert.deepEqual(foldTimings({ 'a.test.ts': 10 }, { 'a.test.ts': 20, 'b.test.ts': 3.04 }), { 'a.test.ts': 15, 'b.test.ts': 3 });
});

const NOW = { tree: 'tree-a', enginePin: 'pin-a', chartKey: 'key-a' };
const gateRun = (over: Record<string, unknown> = {}) => buildManifest({ tree: 'tree-a', commit: 'c', enginePin: 'pin-a', chartKey: 'key-a', written: 'now', typecheck: true, lint: true, executed: ['tests/a.test.ts', 'tests/b.test.ts'], failed: [], notRun: {}, ...over });

test('the manifest names what the gate checked: the tree, the pin, the key, the files that ran, what failed, the quarantined reds and every NOT RUN list', () => {
  const m = gateRun({ failed: ['tests/c.test.ts::boom'], quarantined: [{ file: 'tests/q.test.ts', tests: ['old red'] }], notRun: { chartData: ['tests/d.test.ts'], slow: [] } });
  assert.deepEqual([m.tree, m.enginePin, m.chartKey, m.result, m.partial], ['tree-a', 'pin-a', 'key-a', 'fail', true]);
  assert.deepEqual(m.tests.executed, ['tests/a.test.ts', 'tests/b.test.ts']); assert.deepEqual(m.tests.failed, ['tests/c.test.ts::boom']); assert.equal(m.tests.quarantined[0]!.tests[0], 'old red');
  assert.equal(gateRun().result, 'pass'); assert.equal(gateRun().partial, false);
  assert.equal(gateRun({ lint: false }).result, 'fail', 'a lint that failed is a failed run');
});

test('an untested tree is reported, not passed off: no manifest says "not verified" and does not block; the owner\'s policy can make it block', () => {
  const v = judgeManifest(null, NOW);
  assert.equal(v.status, 'absent'); assert.deepEqual(v.problems, []); assert.match(v.label, /^not verified/);
  assert.deepEqual(manifestVerdict(null, NOW, {}).problems, []);
  assert.match(manifestVerdict(null, NOW, { requireManifest: true }).problems[0]!, /requires one/);
  assert.equal(judgeManifest({ unreadable: true }, NOW).status, 'unreadable'); assert.equal(judgeManifest({ unreadable: true }, NOW).problems.length, 1);
});

test('a stale manifest blocks: other files, another engine pin or chart key, a dirty working tree, a failed run; a partial one ships and says so', () => {
  assert.deepEqual([judgeManifest(gateRun(), NOW).status, judgeManifest(gateRun(), NOW).problems.length], ['ok', 0]);
  const stale = judgeManifest(gateRun(), { ...NOW, tree: 'tree-b' });
  assert.equal(stale.status, 'stale'); assert.match(stale.problems[0]!, /did not run on these files/); assert.match(stale.label, /^NOT verified/);
  assert.match(judgeManifest(gateRun(), { ...NOW, enginePin: 'pin-b' }).problems[0]!, /engine/);
  assert.match(judgeManifest(gateRun(), { ...NOW, chartKey: 'key-b' }).problems[0]!, /chart key/);
  assert.equal(judgeManifest(gateRun({ dirty: true, dirtyFiles: ['src/x.ts'] }), NOW).status, 'dirty');
  const failed = judgeManifest(gateRun({ failed: ['tests/a.test.ts::red'] }), NOW);
  assert.equal(failed.status, 'failed'); assert.match(failed.problems[0]!, /did not pass: tests\/a.test.ts::red/);
  const part = judgeManifest(gateRun({ notRun: { chartData: ['tests/z.test.ts'] } }), NOW);
  assert.equal(part.status, 'partial'); assert.deepEqual(part.problems, []); assert.match(part.label, /PARTIAL: 1 test file\(s\) not run/);
  assert.match(judgeManifest(gateRun(), NOW).label, /gate ran 2 test file\(s\) on tree tree-a/);
});

test('against a real repository: a manifest for these files ships (also when a release commit adds it), a stale one blocks, none ships as not verified', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-manifest-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (msg: string) => { git('add', '-f', '.'); git('-c', 'user.email=a@b.c', '-c', 'user.name=t', 'commit', '-q', '-m', msg); };
  git("init", "-q", "-b", "main"); writeFileSync(join(dir, 'a'), '1'); commit('one');
  git('checkout', '-q', '-b', INTEGRATION); writeFileSync(join(dir, 'a'), '2'); commit('two');
  git('update-ref', `refs/remotes/origin/${INTEGRATION}`, 'HEAD'); git('checkout', '-q', 'main'); git('merge', '-q', '--ff-only', INTEGRATION);
  const tree = contentTree(`${dir}/`), put = (m: unknown) => writeFileSync(join(dir, MANIFEST_FILE), JSON.stringify(m));
  assert.equal(tree, git('rev-parse', 'HEAD^{tree}'));
  assert.equal(checkRelease(`${dir}/`).tests.status, 'absent'); assert.equal(checkRelease(`${dir}/`).problem, '', 'no manifest: ships, as not verified');
  put(gateRun({ tree })); commit('release manifest');
  assert.notEqual(git('rev-parse', 'HEAD^{tree}'), tree, 'the release commit has another tree than the integration tip');
  assert.equal(contentTree(`${dir}/`), tree, 'but its content tree, without the manifest, is the tip\'s');
  const ok = checkRelease(`${dir}/`);
  assert.equal(ok.problem, '', 'a release commit that only adds the manifest ships'); assert.equal(ok.tests.status, 'ok');
  put(gateRun({ tree: 'some-other-tree' })); commit('stale manifest');
  assert.match(checkRoot(`${dir}/`), /did not run on these files/, 'a manifest made for other files blocks the release');
  put(gateRun({ tree, failed: ['tests/a.test.ts::red'] })); commit('failed manifest');
  assert.match(checkRoot(`${dir}/`), /did not pass/);
  assert.deepEqual(dirtyFiles(`${dir}/`), [], 'the manifest file itself never makes a tree dirty');
  writeFileSync(join(dir, 'a'), 'changed after the gate ran'); assert.deepEqual(dirtyFiles(`${dir}/`), ['a']);
});

test('what a build says of its checks is named, and the live line always says what is known of the tests', () => {
  assert.equal(checksNote({ checks: 'typecheck ok, lint ok, bakes ok', tests: 'not verified: no pre-push manifest for this tree (x)' }), '; tests: not verified: no pre-push manifest for this tree (x)');
  assert.match(checksNote({ checks: 'typecheck 2 errors, lint ok, bakes ok', tests: 'gate ran 4 test file(s)' }), /^; checks: typecheck 2 errors.*; tests: gate ran 4/);
  assert.equal(checksNote({ checks: 'ok' }), '', 'an older build says "checks ok" and nothing of tests');
});

test('a stopwatch miss fails a run by hand and only warns in a gate, where the gate reads the warning back from the report', (t) => {
  const was = process.env.PPS_STOPWATCH, log = console.log, said: string[] = [];
  t.after(() => { console.log = log; if (was === undefined) delete process.env.PPS_STOPWATCH; else process.env.PPS_STOPWATCH = was; });
  delete process.env.PPS_STOPWATCH;
  assert.throws(() => stopwatch(false, '21 ms of 15'), /21 ms of 15/);
  process.env.PPS_STOPWATCH = 'warn';
  console.log = (m: string) => { said.push(m); };
  stopwatch(true, 'never said'); stopwatch(false, '21 ms of 15\nat frame 3');
  console.log = log;
  assert.deepEqual(stopwatchLines(`ok 1 - a\n# ${said[0]}\n${said[0]}\n`), ['21 ms of 15 at frame 3']);
});

test('the live line says what the server gate made of the served commit, so live is never read as checked', () => {
  const at = (state: string, description: string) => gateNote([{ context: 'other', state: 'success' }, { context: 'gate/quality', state, description }]);
  assert.match(at('success', 'complete: 9 test file(s)'), /^gate: green/);
  assert.match(at('failure', 'FAILED: x'), /^gate: RED \(FAILED: x\)/);
  assert.match(at('pending', 'PARTIAL: 2 chart-data'), /^gate: amber/);
  assert.match(gateNote([]), /^gate: no verdict/);
});
