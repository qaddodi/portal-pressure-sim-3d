#!/usr/bin/env node
// `npm run nightly` (the ten-out-of-ten plan, move 4): the nightly node-only check, run by one scheduled task, never in a push thread and never on Actions.
// It runs the four core checks (every talk since the freeze was lifted on 1 Dec: no size change, nothing outside its card, every tube smooth, nothing asks unprompted), then the whole suite exactly as `npm run release:check` does
// (scripts/tests-daily.mjs, no browser, no GPU), then records the night, GREEN or RED: tests-status.json (what the release gate reads), tests-record.json (every night) and docs/nightly-record.md (the table).
// release:check refuses to record a red run; this records both, because "is it green" must always have an answer. A red night exits 1 after it has been committed and pushed.
//
//   node scripts/nightly-check.mjs                 run, record, commit; push the record to the integration branch
//   node scripts/nightly-check.mjs --no-push       run, record and commit; push nothing
//   node scripts/nightly-check.mjs --preflight    check the tools only (node, node_modules, the WebAssembly glslang, git); exit 2 with a line each when one is missing
//   node scripts/nightly-check.mjs --core-only     the four core checks only, printed; records nothing (for a thread that wants to know now)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CORE_CHECKS, addRow, renderRecord, rowOf } from './nightly-record.mjs';
import { preflight } from './nightly-preflight.mjs';
import { RECORD_BRANCH, pushRecord } from './nightly-push.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const args = new Set(process.argv.slice(2));

// (the tools first: a night on a machine that lacks one is not a night, and nothing is recorded)
const missing = await preflight({ root });
if (missing.length) { console.error(`the nightly cannot run here; nothing recorded:\n${missing.map((m) => `  - ${m}`).join('\n')}`); process.exit(2); }
if (args.has('--preflight')) { console.log('preflight: every tool the night needs is here'); process.exit(0); }

const core = {};
for (const c of CORE_CHECKS) {
  const t = Date.now();
  const r = spawnSync(process.execPath, ['--test', '--test-force-exit', c.file], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  core[c.file] = { ok: r.status === 0, seconds: Math.round((Date.now() - t) / 1000) };
  console.log(`${core[c.file].ok ? 'pass' : 'FAIL'}  ${c.name} (${c.file}, ${core[c.file].seconds} s)`);
  if (!core[c.file].ok) console.log(String(r.stdout).split('\n').filter((l) => /^\s*(not ok|error:|\+ |- )/.test(l)).slice(0, 30).join('\n'));
}
if (args.has('--core-only')) process.exit(CORE_CHECKS.every((c) => core[c.file].ok) ? 0 : 1);

if (git('status', '--porcelain', '--', '.', ':!tests-status.json', ':!tests-record.json', ':!docs/nightly-record.md')) { console.error('nightly needs a clean tree: the record names a commit.'); process.exit(1); }
const run = spawnSync(process.execPath, [fileURLToPath(new URL('./tests-daily.mjs', import.meta.url))], { cwd: root, stdio: 'inherit' });
if (run.status !== 0) { console.error('the full run did not finish; nothing recorded'); process.exit(1); }
// (the full run baked every deck's chart data: keep it in the shared cache, so the pre-push of every thread finds it current, scripts/bake-cache.mjs)
try { const { save } = await import('./bake-cache.mjs'); console.log(`baked chart data: ${await save()} file(s) saved to the shared cache`); } catch (e) { console.warn(`the chart cache was not saved: ${e.message}`); }
const status = JSON.parse(readFileSync(`${root}tests-status.json`, 'utf8'));
const row = rowOf(core, status);
const rows = addRow(existsSync(`${root}tests-record.json`) ? JSON.parse(readFileSync(`${root}tests-record.json`, 'utf8')) : [], row);
writeFileSync(`${root}tests-record.json`, `${JSON.stringify(rows, null, 2)}\n`);
writeFileSync(`${root}docs/nightly-record.md`, renderRecord(rows));
git('add', 'tests-status.json', 'tests-record.json', 'docs/nightly-record.md');
git('commit', '-m', `Nightly ${row.result.toUpperCase()}: ${row.failing} failing of ${row.total}, core checks ${CORE_CHECKS.filter((c) => row.core[c.file]).length} of ${CORE_CHECKS.length}, at ${row.commit}`, '--', 'tests-status.json', 'tests-record.json', 'docs/nightly-record.md');
// (the record goes to the integration branch, laid on its newest commit: the branch the night ran on is never pulled, so it cannot go stale and conflict; nightly-push.mjs)
if (!args.has('--no-push')) {
  const message = `Nightly ${row.result.toUpperCase()}: ${row.failing} failing of ${row.total}, at ${row.commit}`;
  const pushed = pushRecord({ root, row, statusText: readFileSync(`${root}tests-status.json`, 'utf8'), message });
  console.log(`record pushed to ${RECORD_BRANCH} as ${pushed.slice(0, 9)}`);
}
console.log(`${row.result.toUpperCase()}: ${row.failing} failing of ${row.total} (full suite), core checks ${CORE_CHECKS.filter((c) => row.core[c.file]).length} of ${CORE_CHECKS.length}, at ${row.commit}`);
process.exit(row.result === 'green' ? 0 : 1);
