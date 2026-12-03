#!/usr/bin/env node
// The one full test run a day (W6, 25 Nov review). The `tests` job in .github/workflows/pages.yml runs it (owner allowed Actions for this run only, 25 Nov); the count is in the job's log;
// by hand, run it where the suite has room: a Mac, or one scheduled cloud thread.
//
//   node scripts/tests-daily.mjs            run every test file, write tests-status.json (commit, day, total, failing, minutes, and the NAMES of the failing tests), and print them in the log
//   node scripts/tests-daily.mjs --push     the same, then commit that one file and push it to the branch you are on
//
// The result is a plain file at the repo root (the build does not read it; the preview pill never shows it). Typecheck and lint are not repeated here (the build runs both on every deploy).
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MAX_FAILURES, createTapReader, failureLines, skipLines, skipReport, testsNote } from './tests-status.mjs';
import { testPasses } from './serial-lane.mjs';
import { CORE_CHECKS } from './nightly-record.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const started = Date.now();
await new Promise((done) => spawn(process.execPath, [fileURLToPath(new URL('./ensure-baked.mjs', import.meta.url))], { cwd: root, stdio: 'inherit' }).once('close', done));
// the output is read as it arrives and only the FAILING tests are kept (C1, 27 Nov review: it used to keep all of it, print a count and lose the names)
// (a second reporter writes what each file did, skips included: TAP names no file for a passing or a skipped test, scripts/tests-reporter.mjs)
const scratch = mkdtempSync(join(tmpdir(), 'tests-daily-'));
// Two passes (review 3 Dec, item 3): every file that judges a wall-clock budget (tests/serial-lane.json) runs ALONE after the rest, one at a time, so a shared CPU cannot stall a timed batch; the rest run in parallel.
const lane = JSON.parse(readFileSync(`${root}tests/serial-lane.json`, 'utf8')).files;
const all = readdirSync(`${root}tests`).filter((f) => f.endsWith('.test.ts')).map((f) => `tests/${f}`).sort();
const passes = testPasses(all, lane, cpus().length);
const counts = { total: 0, failing: 0 }, failures = [], filesMerged = { files: {} };
let noSummary = false, noReport = false;
for (const [n, pass] of passes.entries()) {
  const reader = createTapReader(root), fileReport = join(scratch, `files${n}.json`);
  console.log(`-- ${pass.name}: ${pass.files.length} files, ${pass.concurrency} at a time`);
  const run = spawn(process.execPath, ['--test', '--test-force-exit', '--test-reporter=tap', '--test-reporter-destination=stdout', `--test-reporter=${fileURLToPath(new URL('./tests-reporter.mjs', import.meta.url))}`, `--test-reporter-destination=${fileReport}`, `--test-concurrency=${pass.concurrency}`, ...pass.files], { cwd: root });
  run.stdout.on('data', (d) => reader.write(d.toString()));
  run.stderr.on('data', (d) => process.stderr.write(d));
  await new Promise((done) => run.once('close', done));
  const r = reader.end();
  if (!r.summary) { noSummary = true; break; }
  counts.total += r.summary.total; counts.failing += r.summary.failing; failures.push(...r.failures);
  try { Object.assign(filesMerged.files, JSON.parse(readFileSync(fileReport, 'utf8')).files); } catch { noReport = true; }
}
if (noSummary) { console.error('the run printed no summary (killed?); tests-status.json is left as it was'); process.exit(1); }
// what each file did: a skip that tests/may-skip.json does not list is UNEXPECTED, and the four core checks must each have run and passed
const fileJson = noReport ? null : filesMerged;
rmSync(scratch, { recursive: true, force: true });
const maySkip = JSON.parse(readFileSync(`${root}tests/may-skip.json`, 'utf8'));
const skips = skipReport(fileJson, root, maySkip, CORE_CHECKS.map((c) => c.file));
if (!fileJson) console.error('the per-file report was not written: skips and the core checks cannot be told (recorded as unexpected)');
// `failing` is node's count (a failing file and its parent suite count too); `failures` names the tests themselves, first MAX_FAILURES, and `failuresTotal` says how many there were
const status = {
  commit: git('rev-parse', '--short=8', 'HEAD'), date: new Date().toISOString(), total: counts.total, failing: counts.failing, minutes: Math.round((Date.now() - started) / 60000),
  failuresTotal: failures.length, failures: failures.slice(0, MAX_FAILURES),
  // no per-file report: nothing can be vouched for, so a gate reads it as a skipped must-run (unexpectedSkipsTotal -1) and no core check as having run
  skipped: fileJson ? skips.skipped : 0, skips: fileJson ? skips.skips : [], unexpectedSkipsTotal: fileJson ? skips.unexpectedSkipsTotal : -1, unexpectedSkips: fileJson ? skips.unexpectedSkips : [],
  core: fileJson ? skips.core : Object.fromEntries(CORE_CHECKS.map((c) => [c.file, false])),
};
writeFileSync(`${root}tests-status.json`, `${JSON.stringify(status, null, 2)}\n`);
console.log(`${testsNote(status)} of ${status.total} (${status.minutes} min) at ${status.commit}`);
// the names go in the job's log, not only in the file: a run that nobody commits (the Actions job) is read there
if (failures.length) console.log(failureLines(failures).join('\n'));
else if (counts.failing) console.log(`${counts.failing} failing by node's count, but no test could be named from the output (the count is all there is)`);
if (status.unexpectedSkips.length) console.log(`${status.unexpectedSkipsTotal} unexpected skip(s): a test that skips is a gate that did not run (tests/may-skip.json lists the ones that may)\n${skipLines(status.unexpectedSkips).join('\n')}`);
if (process.argv.includes('--push')) {
  git('add', 'tests-status.json');
  git('commit', '-m', `Full suite: ${status.failing} failing of ${status.total} at ${status.commit}`, '--', 'tests-status.json');
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  try { git('pull', '--rebase', 'origin', branch); } catch { /* (a new branch has nothing to pull) */ }
  git('push', 'origin', branch);
}
