#!/usr/bin/env node
// @ts-check

// `npm run repin`: move the engine pin and make again every file the pin feeds, in one command (13 Dec 2026, recs.md section 1 cause A).
// Before this, scripts/sync-engine.mjs printed five commands to remember; two pin moves in a week left records on the engine before. The list of what the pin feeds is
// scripts/pin-derived.mjs; each generator stamps what it made with the engine commit, and tests/pin-stamps.test.ts (node, under a second) fails while any stamp is not the pin.
//
//   npm run repin -- --engine-ref <commit|origin/main> [--engine ../hales-engine] [--allow-unmerged]
//                                  sync the engine to that commit, then make every stale family again (about 15 minutes on a laptop, the departures are most of it)
//   npm run repin                  no ref: make again only what is stale at the pin as it stands (a half-done repin, a merge that took another thread's pin)
//   npm run repin -- --check       write nothing; list every family and its stamp; exit 1 while any is stale
//   npm run repin -- --only histories,case-numbers     just these families (ids in scripts/pin-derived.mjs), stale or not
//   npm run repin -- --all         every family, stale or not (proves a repin at the same pin changes nothing: `git status` stays clean)
//   npm run repin -- --plan        say what would run, run nothing
// After a sync it also prints what the engine moved between the old pin and the new one: the commits, and the readings that changed in the engine's golden table
// (hales-engine test/golden-numbers.json), so the move is read, not just recorded.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DERIVED, ROOT, pinNow, stampOf } from './pin-derived.mjs';

const argv = process.argv.slice(2);
const has = (/** @type {string} */ f) => argv.includes(f);
const arg = (/** @type {string} */ n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const root = ROOT.replace(/\/$/, '');
const short = (/** @type {string | null} */ c) => (c ? c.slice(0, 8) : 'none');
const fmt = (/** @type {number} */ s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);

const only = arg('--only')?.split(',').filter(Boolean);
if (only) for (const id of only) if (!DERIVED.some((d) => d.id === id)) { console.error(`repin: no family called ${id}; the ids are ${DERIVED.map((d) => d.id).join(', ')}`); process.exit(2); }

const table = (/** @type {string} */ pin) => {
  console.log(`engine pin ${short(pin)}`);
  for (const d of DERIVED) {
    const s = stampOf(d);
    console.log(`  ${s === pin ? 'fresh' : 'STALE'}  ${d.id.padEnd(15)} ${short(s)}  ${d.label}`);
  }
};

if (has('--check')) {
  const pin = pinNow();
  table(pin);
  const stale = DERIVED.filter((d) => stampOf(d) !== pin);
  if (stale.length) { console.error(`\n${stale.length} family(ies) were made at another engine: npm run repin`); process.exit(1); }
  console.log('\nevery derived file was made at the pinned engine');
  process.exit(0);
}

// 1. the sync (only when a ref is named: a bare `repin` works on the pin as it stands)
const ref = arg('--engine-ref');
const oldPin = pinNow();
const ledger = () => { try { return JSON.parse(readFileSync(resolve(root, 'src/engine/LEDGER.json'), 'utf8')); } catch { return null; } };
const oldLedger = ledger();
if (ref && !has('--plan')) {
  const pass = ['--engine-ref', ref, ...(arg('--engine') ? ['--engine', /** @type {string} */ (arg('--engine'))] : []), ...(has('--allow-unmerged') ? ['--allow-unmerged'] : []),
    ...(has('--no-fetch') ? ['--no-fetch'] : [])];
  console.log(`\n== sync the engine to ${ref}`);
  const r = spawnSync(process.execPath, [resolve(root, 'scripts/sync-engine.mjs'), ...pass], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) { console.error('repin: the sync failed; nothing was made again'); process.exit(r.status || 1); }
  report(oldPin, pinNow());
  ledgerMoves(oldLedger, ledger());
}

/** The rows whose verdict against their study the move changed. */
function ledgerMoves(/** @type {any} */ was, /** @type {any} */ now) {
  if (!was || !now) { console.log('(no ledger on one side of the move: nothing to compare)'); return; }
  const moved = Object.keys({ ...was.rows, ...now.rows }).filter((id) => was.rows[id] !== now.rows[id]);
  console.log(`\n== against the studies: ${moved.length} row(s) changed verdict`);
  for (const id of moved) console.log(`  ${id}: ${was.rows[id] ?? 'new'} -> ${now.rows[id] ?? 'gone'}${now.binding.includes(id) ? ' (binding)' : ''}`);
}

/** What the engine moved between two pins: its commits and the golden readings that changed (from the engine checkout the sync read). */
function report(/** @type {string} */ from, /** @type {string} */ to) {
  if (from === to) { console.log(`\nthe pin did not move (${short(to)})`); return; }
  const dir = resolve(root, arg('--engine') || '../hales-engine');
  const git = (/** @type {string[]} */ ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 64 << 20 });
  try {
    console.log(`\n== what the engine moved: ${short(from)} -> ${short(to)}`);
    const log = git('log', '--oneline', '--no-merges', `${from}..${to}`).trim().split('\n').filter(Boolean);
    console.log(`${log.length} commit(s):\n${log.slice(0, 25).map((l) => `  ${l}`).join('\n')}${log.length > 25 ? `\n  ... and ${log.length - 25} more` : ''}`);
    const lines = (/** @type {string} */ f) => { try { return git('show', `${from}:${f}`).split('\n'); } catch { return null; } };
    const was = lines('test/golden-numbers.json');
    if (!was) { console.log('the old pin has no readings table (test/golden-numbers.json): the golden hashes alone say what moved'); return; }
    const now = git('show', `${to}:test/golden-numbers.json`).split('\n'), wasSet = new Set(was);
    const moved = now.filter((l) => l.trim() && !wasSet.has(l));
    console.log(`${moved.length} golden case(s) changed their headline readings (new line shown; the old one is in the engine's git history):`);
    console.log(moved.slice(0, 40).map((l) => `  ${l.trim().slice(0, 230)}`).join('\n') + (moved.length > 40 ? `\n  ... and ${moved.length - 40} more` : ''));
  } catch (e) { console.log(`(could not read the engine's history for the report: ${String(/** @type {Error} */ (e).message).split('\n')[0]})`); }
}

// 2. the families
const pin = pinNow();
const wanted = DERIVED.filter((d) => (only ? only.includes(d.id) : has('--all') || stampOf(d) !== pin));
if (!wanted.length) { table(pin); console.log('\nnothing to make again: every derived file was made at the pinned engine (--all makes them anyway)'); process.exit(0); }
console.log(`\n== ${wanted.length} family(ies) to make at engine ${short(pin)}: ${wanted.map((d) => d.id).join(', ')} (about ${fmt(wanted.reduce((n, d) => n + d.seconds, 0))})`);
if (has('--plan')) { for (const d of wanted) console.log(`  node ${d.command.join(' ')}`); process.exit(0); }

const haveWeasy = () => spawnSync('python3', ['-c', 'import weasyprint'], { stdio: 'ignore' }).status === 0;
const noPdf = [];
const done = [];
let failed = null;
for (const d of wanted) {
  let command = d.command;
  // (the tutorial's PDFs need python3 with weasyprint; without it the numbers are still made again and the gap is said at the end, never skipped quietly)
  if (d.id === 'tutorial' && !haveWeasy()) { command = ['scripts/tutorial/data.mjs']; noPdf.push(d.id); }
  const t = Date.now();
  console.log(`\n== ${d.id}: node ${command.join(' ')}`);
  const r = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', ...command.map((c, i) => (i === 0 ? resolve(root, c) : c))], { cwd: root, stdio: 'inherit' });
  const s = (Date.now() - t) / 1000;
  console.log(`== ${d.id}: ${r.status === 0 ? 'ok' : 'FAILED'} (${fmt(s)})`);
  if (r.status !== 0) { failed = d; break; }
  done.push(d.id);
}

// 3. what changed, and whether anything is still stale
console.log('\n== changed files');
const status = execFileSync('git', ['status', '--short', '--', 'src', 'tests', 'tutorial', 'public', 'scripts/tutorial'], { cwd: root, encoding: 'utf8' }).trim();
console.log(status || '  (none: the files were already what this engine gives)');
table(pinNow());
if (failed) {
  console.error(`\nrepin stopped at ${failed.id}; not made: ${wanted.slice(wanted.indexOf(failed) + 1).map((d) => d.id).join(', ') || 'none'}. Fix it, then run npm run repin again (it makes only what is still stale).`);
  process.exit(1);
}
if (noPdf.length) console.error('\nThe tutorial PDFs were NOT rebuilt (python3 has no weasyprint): tests/tutorial.test.ts fails until `npm run tutorial` runs on a machine that has it (pip install weasyprint fonttools brotli). The numbers (tutorial/data.json) are made.');
const stale = DERIVED.filter((d) => stampOf(d) !== pinNow());
if (stale.length) { console.error(`\nstill stale: ${stale.map((d) => d.id).join(', ')}`); process.exit(1); }
console.log('\nrepinned. Read the diff (`git diff --stat`), the printed tokens and the golden readings above, then commit all of it with the pin move, and say in the log what moved.');
