#!/usr/bin/env node
// The local, nightly-style report of NEW failures only (13 Dec, review recs.md cause B: a night that lists 26 known reds every time is read by no one). No Actions, no browser.
//   node scripts/new-failures.mjs            compares tests-status.json (the last full run) with the record before it (tests-record.json): what turned red, what was fixed, what is still red; exit 1 when something is new
//   node scripts/new-failures.mjs --run      runs the whole suite first (scripts/tests-daily.mjs: every test file, up to 3 hours, never in a push thread; run it on a Mac or in one scheduled task), then the same comparison;
//                                            tests-status.json is put back as it was afterwards unless --keep (the nightly, scripts/nightly-check.mjs, is the one that commits the record)
//   node scripts/new-failures.mjs --since <file.json>   compare against another status file instead of the last record
// A test file listed in tests/quarantine.json counts as known: it is shown, not reported as new. Always prints the age of the last nightly record: past two days it is an ALARM, because nobody is watching the suite.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { newFailures, newestFirst, readQuarantine, recordAge } from './gate-lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const json = (f) => JSON.parse(readFileSync(f.startsWith('/') ? f : `${root}${f}`, 'utf8'));
const jsonOr = (f, d) => { try { return json(f); } catch { return d; } };

if (args.includes('--run')) {
  console.log('new-failures: running the whole suite (up to 3 hours)...');
  const r = spawnSync(process.execPath, [`${root}scripts/tests-daily.mjs`], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0 && r.status !== 1) { console.error('new-failures: the full run did not finish; nothing to compare'); process.exit(2); }
}

const rows = jsonOr('tests-record.json', []);
const age = recordAge(rows, Date.now());
console.log(`record: ${age.text}`);

const now = jsonOr('tests-status.json', null);
if (!now) { console.error('new-failures: no tests-status.json (run with --run)'); process.exit(2); }
const sinceFile = args.includes('--since') ? args[args.indexOf('--since') + 1] : '';
// the baseline: the record's newest row that is for another run than the status file, unless a file is named
const before = sinceFile ? json(sinceFile) : newestFirst(rows).find((r) => r.commit !== now.commit || r.date !== now.date) ?? { failures: [] };
const q = readQuarantine(jsonOr('tests/quarantine.json', {}), new Date().toISOString().slice(0, 10), () => true).active;
const known = new Set(q.keys());
const d = newFailures(now.failures ?? [], before.failures ?? [], known);
const line = (f) => `  ${f.file}${f.line ? `:${f.line}` : ''}  ${f.name}`;
console.log(`full run at ${now.commit} (${now.date?.slice(0, 10)}): ${now.failuresTotal ?? (now.failures ?? []).length} failing of ${now.total}; compared with ${before.commit ?? 'nothing'} (${before.date?.slice(0, 10) ?? 'no earlier record'})`);
console.log(`NEW ${d.added.length}${d.added.length ? ':' : ''}`); for (const f of d.added) console.log(line(f));
console.log(`FIXED ${d.fixed.length}${d.fixed.length ? ':' : ''}`); for (const f of d.fixed) console.log(line(f));
console.log(`still red ${d.still.length}${d.still.some((f) => known.has(f.file)) ? ` (${d.still.filter((f) => known.has(f.file)).length} quarantined)` : ''}: not listed again`);
if (args.includes('--run') && !args.includes('--keep')) { try { execFileSync('git', ['checkout', '--', 'tests-status.json'], { cwd: root }); } catch { /* an untracked status file stays */ } }
process.exit(d.added.length ? 1 : 0);
