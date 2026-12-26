#!/usr/bin/env node
// @ts-check

// Copies hales-engine (core, portal and the simulation host with its typed protocol) into src/engine/hales/ at a pinned commit, and records it
// in src/engine/PINNED.json with a hash of every file. Nothing in the 3D app edits that folder by hand; tests/engine-pinned.test.ts fails when
// a file and its hash disagree. (Until 22 Nov the host, worker-core.js, was copied in; it is the engine's own now: src/host/.)
//
//   node scripts/sync-engine.mjs [--engine <dir>] [--engine-ref <ref>] [--allow-unmerged] [--no-fetch: from a fetch under a day old] [--out <dir>: the tests]
//   npm run repin -- --engine-ref <ref>     does this and then makes every record the new pin changes (scripts/repin.mjs); prefer it
//
// Default: ../hales-engine at origin/main, fetched first. A ref is read straight from git (git show), so the working tree can be dirty or on another branch.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (/** @type {string} */ name, /** @type {string} */ dflt) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : dflt; };
const engineDir = resolve(root, arg('engine', '../hales-engine'));
const git = (/** @type {string} */ dir, /** @type {string[]} */ ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
const fail = (/** @type {string} */ msg) => { console.error(msg); process.exit(1); };
// The pin and its guard read origin/main: a clone last fetched weeks ago pinned an old engine and judged "merged" against an old main (review M-13, 19 Dec 2026).
const FETCH_MAX_AGE_MS = 24 * 3600 * 1000;
const fetchedAt = (/** @type {string} */ dir) => { const f = resolve(dir, git(dir, 'rev-parse', '--git-path', 'FETCH_HEAD').trim()); return existsSync(f) ? statSync(f).mtimeMs : 0; };
if (!process.argv.includes('--no-fetch')) {
  try { git(engineDir, 'fetch', '--quiet', 'origin'); } catch (e) {
    fail(`could not fetch the engine's origin (${String(/** @type {Error & { stderr?: string }} */ (e).stderr ||
      /** @type {Error} */ (e).message).trim().split('\n')[0]}): pass --no-fetch to pin from the last fetch, if it is under a day old.`);
  }
} else if (Date.now() - fetchedAt(engineDir) > FETCH_MAX_AGE_MS) fail(`--no-fetch: the engine clone was last fetched over a day ago; fetch it (git -C ${engineDir} fetch origin) first.`);
const resolveRef = (/** @type {string} */ dir, /** @type {string} */ ref) => git(dir, 'rev-parse', '--verify', `${ref}^{commit}`).trim();
const engineRef = resolveRef(engineDir, arg('engine-ref', 'origin/main'));
// The guard (production review P-40, owner 28 Nov): the app is built from a commit that must be reachable from the engine's main, or a branch clean-up could orphan it. A pin that is not on origin/main is refused;
// `--allow-unmerged` is for an engine fix in flight (merge it to the engine's main before the push is called done; tests/engine-pinned.test.ts does not check this).
const onMain = (/** @type {string} */ dir, /** @type {string} */ ref) => { try { git(dir, 'merge-base', '--is-ancestor', ref, 'origin/main'); return true; } catch { return false; } };
if (!onMain(engineDir, engineRef) && !process.argv.includes('--allow-unmerged')) {
  console.error(`engine ${engineRef.slice(0, 8)} is not on origin/main of the engine: merge it there first (fast-forward origin/main to it), or pass --allow-unmerged for a fix still in flight.`);
  process.exit(1);
}
const remote = (/** @type {string} */ dir) => git(dir, 'remote', 'get-url', 'origin').trim().replace(/^.*github\.com[/:]/, '').replace(/\.git$/, '');

const files = /** @type {Record<string, string>} */ ({});   // path (relative to src/engine) -> text

// Only code is copied; any other file the engine keeps under src/ stops the sync before anything is written (it was skipped without a word, and the copy failed on import).
const paths = git(engineDir, 'ls-tree', '-r', '--name-only', engineRef, 'src').split('\n').filter(Boolean);
const other = paths.filter((p) => !p.endsWith('.js') && !p.endsWith('.d.ts'));
if (other.length) fail(`engine ${engineRef.slice(0, 8)} has files under src/ that are not .js or .d.ts, which this sync does not copy: ${other.join(', ')}. Teach scripts/sync-engine.mjs to copy them first.`);
for (const path of paths) files[`hales/${path.slice('src/'.length)}`] = git(engineDir, 'show', `${engineRef}:${path}`);

// Written into a folder beside the copy and swapped in whole: a failure part way leaves the old copy, never a half-written one.
const out = resolve(root, arg('out', 'src/engine'));
mkdirSync(out, { recursive: true });
const next = join(out, `.hales-next-${process.pid}`), prev = join(out, `.hales-prev-${process.pid}`);
// (a run that died part way left its folders: gone before this one starts, or the lint and the typecheck read a second engine)
for (const d of readdirSync(out)) if (/^\.hales-(next|prev)-/.test(d)) rmSync(join(out, d), { recursive: true, force: true });
const hashes = /** @type {Record<string, string>} */ ({});
for (const [p, text] of Object.entries(files)) {
  const to = join(next, p.slice('hales/'.length));
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  hashes[p] = createHash('sha256').update(text).digest('hex');
}
const pinned = { note: 'Written by scripts/sync-engine.mjs. Do not edit the folders it lists.',
  engine: { repo: remote(engineDir), commit: engineRef }, files: hashes };
writeFileSync(join(next, '.PINNED.json'), `${JSON.stringify(pinned, null, 2)}\n`);
if (existsSync(join(out, 'hales'))) renameSync(join(out, 'hales'), prev);
try { renameSync(next, join(out, 'hales')); } catch (e) { if (existsSync(prev)) renameSync(prev, join(out, 'hales')); throw e; }
renameSync(join(out, 'hales', '.PINNED.json'), join(out, 'PINNED.json'));
rmSync(prev, { recursive: true, force: true });

// The engine's verdicts against the published studies, at the same commit, so the app's gate reads them too (tests/engine-pinned.test.ts).
const read = (/** @type {string} */ f) => { try { return JSON.parse(git(engineDir, 'show', `${engineRef}:validation/${f}`)); } catch { return null; } };
const status = read('status.json'), observations = read('observations.json'), bound = read('bound.json'), concessions = read('concessions.json'), directions = read('directions.json');
const ledgerFile = join(out, 'LEDGER.json');
if (status && observations && bound && concessions && directions) {
  const open = concessions.concessions.filter((/** @type {any} */ c) => c.status === 'open');
  const rowsOf = (/** @type {any[]} */ list) => [...new Set(list.flatMap((c) => c.where?.rows ?? []))].sort();
  writeFileSync(ledgerFile, `${JSON.stringify({ note: 'Written by scripts/sync-engine.mjs: the pinned engine against the published studies. Do not edit.', engine: engineRef,
    binding: observations.rows.filter((/** @type {any} */ r) => r.binding).map((/** @type {any} */ r) => r.id).sort(), everBound: [...bound.rows].sort(),
    nearAccepted: rowsOf(open.filter((/** @type {any} */ c) => c.kind === 'near-accepted')), named: rowsOf(concessions.concessions),
    rows: Object.fromEntries(status.observations.map((/** @type {any} */ o) => [o.id, o.status])),
    directions: Object.fromEntries(directions.cells.filter((/** @type {any} */ c) => c.binding).map((/** @type {any} */ c) => [c.id, status.directions.find((/** @type {any} */ o) => o.id === c.id)?.status ?? 'missing'])) }, null, 1)}\n`);
} else {
  rmSync(ledgerFile, { force: true });
  console.error(`engine ${engineRef.slice(0, 8)} has no validation ledger to read: no ${ledgerFile} was written`);
}
console.log(`engine ${pinned.engine.repo}@${engineRef.slice(0, 8)}: ${Object.keys(files).length} files`);
// (every file the pin feeds is listed in scripts/pin-derived.mjs and made again by one command; tests/pin-stamps.test.ts fails while any stamp is not this pin)
console.log('next: npm run repin (makes again every record the new pin changes: departures, case numbers, histories, fingerprint, tutorial; `npm run repin -- --check` lists them)');
