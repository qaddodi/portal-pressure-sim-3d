#!/usr/bin/env node
// The local, full-run report of NEW failures only (13 Dec, review recs.md cause B: a night that lists 26 known reds every time is read by no one). No Actions, no browser.
//   node scripts/new-failures.mjs            compares tests-status.json (the last full run) with the version of it before: what turned red, what was fixed, what is still red; exit 1 when something is new
//   node scripts/new-failures.mjs --run      runs the whole suite first (scripts/tests-daily.mjs: every test file, up to 3 hours, never in a push thread; run it by hand on a Mac), then the same comparison;
//                                            tests-status.json is put back as it was afterwards unless --keep
//   node scripts/new-failures.mjs --since <file.json>   compare against another status file instead
// A test file listed in tests/quarantine.json counts as known: it is shown, not reported as new.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { newFailures, readQuarantine } from './gate-lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const json = (f) => JSON.parse(readFileSync(f.startsWith('/') ? f : `${root}${f}`, 'utf8'));
const jsonOr = (f, d) => { try { return json(f); } catch { return d; } };

if (args.includes('--run')) {
  console.log('new-failures: running the whole suite (up to 3 hours)...');
  const r = spawnSync(process.execPath, [`${root}scripts/tests-daily.mjs`], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0 && r.status !== 1) { console.error('new-failures: the full run did not finish; nothing to compare'); process.exit(2); }
}

const now = jsonOr('tests-status.json', null);
if (!now) { console.error('new-failures: no tests-status.json (run with --run)'); process.exit(2); }
const sinceFile = args.includes('--since') ? args[args.indexOf('--since') + 1] : '';
// the baseline: the committed version of tests-status.json when the file on disk differs from it (a run just made it), else the version before that, unless a file is named
const gitStatus = (...a) => { try { return JSON.parse(execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 })); } catch { return null; } };
const logged = (() => { try { return execFileSync('git', ['log', '--format=%H', '-n', '2', '--', 'tests-status.json'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return []; } })();
const atHead = gitStatus('show', 'HEAD:tests-status.json');
const same = atHead && atHead.commit === now.commit && atHead.date === now.date;
const before = sinceFile ? json(sinceFile) : (same ? (logged[1] && gitStatus('show', `${logged[1]}:tests-status.json`)) : atHead) ?? { failures: [] };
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
